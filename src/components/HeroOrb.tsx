import { useEffect, useRef } from 'react';

/**
 * HeroOrb — a glowing 3D wire globe with pulsing nodes and an orbiting ring, drawn on a 2D canvas
 * with its own perspective maths (no WebGL, no three.js, ~0 KB of dependencies).
 * It follows the pointer, pauses when off-screen or in a background tab, and draws one still frame for reduced motion.
 * Usage: <HeroOrb className="h-72 w-72" />
 */
type Props = { className?: string; color?: string; accent?: string };

export default function HeroOrb({ className = '', color = '#B8003F', accent = '#F2A93B' }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const g = cv.getContext('2d'); if (!g) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t0 = performance.now();
    let w = 0, h = 0, raf = 0, visible = true;
    let yaw = 0.6, pitch = -0.35, ty = 0, tp = 0;
    const nodes = Array.from({ length: 46 }, (_, i) => { const k = (i + 0.5) / 46, th = Math.acos(1 - 2 * k), ph = Math.PI * (1 + Math.sqrt(5)) * i; return { th, ph, o: Math.random() * 6.28 }; });

    const size = () => { const r = cv.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2); w = r.width; h = r.height; cv.width = Math.round(w * d); cv.height = Math.round(h * d); g.setTransform(d, 0, 0, d, 0, 0); };
    const ro = new ResizeObserver(() => { size(); if (reduce) draw(0); }); ro.observe(cv); size();

    // 3D point -> screen, with yaw (Y axis) then pitch (X axis) and a soft perspective.
    const proj = (x: number, y: number, z: number, R: number) => {
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const x1 = x * cy + z * sy, z1 = -x * sy + z * cy, y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp, f = 1 / (1 - z2 * 0.28);
      return { x: w / 2 + x1 * R * f, y: h / 2 + y2 * R * f, z: z2 };
    };
    const rgba = (hex: string, a: number) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };

    const draw = (t: number) => {
      g.clearRect(0, 0, w, h);
      const R = Math.min(w, h) * 0.36;
      const glow = g.createRadialGradient(w / 2, h / 2, R * 0.2, w / 2, h / 2, R * 1.7);
      glow.addColorStop(0, rgba(color, 0.22)); glow.addColorStop(0.6, rgba(accent, 0.07)); glow.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = glow; g.fillRect(0, 0, w, h);
      // body shade
      const body = g.createRadialGradient(w / 2 - R * 0.3, h / 2 - R * 0.35, R * 0.1, w / 2, h / 2, R * 1.05);
      body.addColorStop(0, rgba('#ffffff', 0.55)); body.addColorStop(0.55, rgba(color, 0.12)); body.addColorStop(1, rgba(color, 0.28));
      g.fillStyle = body; g.beginPath(); g.arc(w / 2, h / 2, R, 0, 6.2832); g.fill();
      // wires: latitude rings + meridians, back faces fainter than front
      g.lineWidth = 1;
      const seg = 48;
      const wire = (fn: (u: number) => [number, number, number]) => {
        let prev = proj(...fn(0), R);
        for (let i = 1; i <= seg; i++) { const p = proj(...fn(i / seg), R), a = 0.1 + ((p.z + prev.z) / 2 + 1) * 0.28; g.strokeStyle = rgba(color, a); g.beginPath(); g.moveTo(prev.x, prev.y); g.lineTo(p.x, p.y); g.stroke(); prev = p; }
      };
      for (let k = 1; k < 7; k++) { const la = -Math.PI / 2 + (k / 7) * Math.PI; wire((u) => [Math.cos(la) * Math.cos(u * 6.2832), Math.sin(la), Math.cos(la) * Math.sin(u * 6.2832)]); }
      for (let k = 0; k < 10; k++) { const lo = (k / 10) * Math.PI; wire((u) => [Math.cos(u * 6.2832) * Math.cos(lo), Math.sin(u * 6.2832), Math.cos(u * 6.2832) * Math.sin(lo)]); }
      // orbit ring with satellites
      const ringAt = (u: number): [number, number, number] => [Math.cos(u) * 1.35, Math.sin(u) * 0.28, Math.sin(u) * 1.35];
      g.lineWidth = 1.4; let pr = proj(...ringAt(0), R);
      for (let i = 1; i <= 80; i++) { const p = proj(...ringAt((i / 80) * 6.2832), R); g.strokeStyle = rgba(accent, 0.18 + ((p.z + 1.4) / 2.8) * 0.55); g.beginPath(); g.moveTo(pr.x, pr.y); g.lineTo(p.x, p.y); g.stroke(); pr = p; }
      for (let s = 0; s < 3; s++) { const p = proj(...ringAt(t * 0.5 + s * 2.094), R), r = 3 + (p.z + 1.4) * 1.6; g.fillStyle = rgba(accent, 0.95); g.shadowColor = accent; g.shadowBlur = 14; g.beginPath(); g.arc(p.x, p.y, r, 0, 6.2832); g.fill(); g.shadowBlur = 0; }
      // pulsing nodes
      nodes.forEach((n) => {
        const p = proj(Math.sin(n.th) * Math.cos(n.ph), Math.cos(n.th), Math.sin(n.th) * Math.sin(n.ph), R);
        if (p.z < -0.15) return;
        const pulse = 0.5 + 0.5 * Math.sin(t * 2 + n.o), r = 1.6 + p.z * 1.4 + pulse * 1.2;
        g.fillStyle = rgba(accent, 0.25 + pulse * 0.2); g.beginPath(); g.arc(p.x, p.y, r * 3, 0, 6.2832); g.fill();
        g.fillStyle = rgba('#ffffff', 0.9); g.beginPath(); g.arc(p.x, p.y, r * 0.8, 0, 6.2832); g.fill();
      });
    };

    const loop = (now: number) => {
      raf = 0;
      if (visible && !document.hidden) {
        const t = (now - t0) / 1000; yaw += 0.0045 + ty * 0.02; pitch += (tp - pitch) * 0.05; ty *= 0.94;
        draw(t);
      }
      raf = requestAnimationFrame(loop);
    };
    const move = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); ty = ((e.clientX - (r.left + r.width / 2)) / window.innerWidth) * 0.9; tp = -0.35 + ((e.clientY - (r.top + r.height / 2)) / window.innerHeight) * 0.7; };
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }); io.observe(cv);
    if (reduce) draw(0); else { raf = requestAnimationFrame(loop); window.addEventListener('pointermove', move, { passive: true }); }
    return () => { if (raf) cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); window.removeEventListener('pointermove', move); };
  }, [color, accent]);

  return <canvas ref={ref} className={className} role="img" aria-label="Rotating 3D globe" />;
}
