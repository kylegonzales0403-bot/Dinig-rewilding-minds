import { useEffect, useRef } from 'react';
import { LOGO_URL } from './OfficeCards';

// deterministic layout so the field looks the same every render
const rand = (s: number) => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

const TILES = Array.from({ length: 14 }, (_, i) => {
  const depth = -(rand(i + 151) * 620) + 60;
  const blur = Math.min(6, Math.max(0, -depth / 130));
  return {
    left: 6 + rand(i + 1) * 88,
    top: 6 + rand(i + 51) * 88,
    size: 72 + rand(i + 101) * 150,
    depth,
    blur,
    opacity: Math.max(0.05, 0.16 - blur * 0.018),
    dur: 9 + rand(i + 201) * 10,
    delay: -rand(i + 251) * 12,
  };
});

export default function LogoBackdrop() {
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    let t = 0;
    let tx = 0, ty = 0, cx = 0, cy = 0;
    const onMove = (e: PointerEvent) => {
      tx = e.clientX / window.innerWidth - 0.5;
      ty = e.clientY / window.innerHeight - 0.5;
    };
    const tick = () => {
      t += 0.006;
      cx += (tx - cx) * 0.04;
      cy += (ty - cy) * 0.04;
      if (wrap.current) {
        wrap.current.style.transform =
          `rotateY(${cx * 14 + Math.sin(t) * 4}deg) rotateX(${-cy * 10 + Math.cos(t * 0.8) * 3}deg)`;
      }
      raf = requestAnimationFrame(tick);
    };
    window.addEventListener('pointermove', onMove);
    raf = requestAnimationFrame(tick);
    return () => { window.removeEventListener('pointermove', onMove); cancelAnimationFrame(raf); };
  }, []);

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden" style={{ perspective: '900px' }}>
      <div ref={wrap} className="absolute inset-0" style={{ transformStyle: 'preserve-3d' }}>
        {TILES.map((t, i) => (
          <div
            key={i}
            className="absolute"
            style={{ left: `${t.left}%`, top: `${t.top}%`, transform: `translate(-50%,-50%) translateZ(${t.depth}px)` }}
          >
            <img
              src={LOGO_URL}
              alt=""
              loading="eager"
              className="logo-bob rounded-2xl bg-white object-cover"
              style={{
                width: t.size,
                height: t.size,
                opacity: t.opacity,
                filter: `blur(${t.blur}px)`,
                animationDuration: `${t.dur}s`,
                animationDelay: `${t.delay}s`,
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
