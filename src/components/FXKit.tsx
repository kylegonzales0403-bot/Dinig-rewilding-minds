import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, ElementType, MouseEvent as RMouseEvent, ReactNode } from 'react';

/** Original, dependency-free effect components. Import what you need: import { TiltCard, MagneticButton } from '@/components/FXKit' */

const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = () => typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches;

/* ───────── TiltCard: true 3D tilt with moving glare and parallax layers ───────── */
export function TiltCard({ children, className = '', max = 10, glare = true, style }: { children: ReactNode; className?: string; max?: number; glare?: boolean; style?: CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);
  const move = (e: RMouseEvent<HTMLDivElement>) => {
    const el = ref.current; if (!el || reduced() || !fine()) return;
    const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.style.transform = `perspective(900px) rotateX(${((0.5 - y) * max).toFixed(2)}deg) rotateY(${((x - 0.5) * max).toFixed(2)}deg) scale3d(1.02,1.02,1.02)`;
    el.style.setProperty('--gx', `${(x * 100).toFixed(1)}%`); el.style.setProperty('--gy', `${(y * 100).toFixed(1)}%`); el.style.setProperty('--go', '1');
  };
  const leave = () => { const el = ref.current; if (!el) return; el.style.transform = ''; el.style.setProperty('--go', '0'); };
  return (
    <div ref={ref} onMouseMove={move} onMouseLeave={leave} className={`relative transition-transform duration-300 ease-out will-change-transform ${className}`} style={{ transformStyle: 'preserve-3d', ...style }}>
      {children}
      {glare && <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300" style={{ opacity: 'var(--go, 0)', background: 'radial-gradient(circle at var(--gx,50%) var(--gy,50%), rgba(255,255,255,.35), transparent 55%)', mixBlendMode: 'soft-light' }} />}
    </div>
  );
}

/* ───────── MagneticButton: pulls toward the cursor, shine sweep, click ripple ───────── */
type BtnProps = { children: ReactNode; onClick?: () => void; variant?: 'primary' | 'dark' | 'light' | 'ghost'; icon?: ReactNode; className?: string; type?: 'button' | 'submit'; disabled?: boolean; 'aria-label'?: string };
const VARIANT = {
  primary: 'bg-[#B8003F] text-white shadow-lg shadow-[#B8003F]/30',
  dark: 'bg-[#1B1B22] text-white',
  light: 'bg-white text-[#B8003F] shadow-md',
  ghost: 'bg-transparent text-[#1B1B22] ring-2 ring-[#1B1B22]/15 hover:ring-[#1B1B22]',
} as const;
export function MagneticButton({ children, onClick, variant = 'primary', icon, className = '', type = 'button', disabled, ...rest }: BtnProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const pull = (e: RMouseEvent<HTMLButtonElement>) => {
    const b = ref.current; if (!b || reduced() || !fine()) return;
    const r = b.getBoundingClientRect();
    b.style.setProperty('--tx', `${(((e.clientX - r.left) / r.width - 0.5) * 10).toFixed(1)}px`); b.style.setProperty('--ty', `${(((e.clientY - r.top) / r.height - 0.5) * 8).toFixed(1)}px`);
  };
  const drop = () => { ref.current?.style.removeProperty('--tx'); ref.current?.style.removeProperty('--ty'); };
  const ripple = (e: RMouseEvent<HTMLButtonElement>) => {
    const b = ref.current; if (!b) return; const r = b.getBoundingClientRect();
    b.style.setProperty('--rx', `${e.clientX - r.left}px`); b.style.setProperty('--ry', `${e.clientY - r.top}px`);
    b.classList.remove('fx-rip'); void b.offsetWidth; b.classList.add('fx-rip');
  };
  return (
    <button ref={ref} type={type} disabled={disabled} onClick={onClick} onMouseMove={pull} onMouseLeave={drop} onMouseDown={ripple} data-fx="off" {...rest}
      className={`fx-btn group inline-flex items-center justify-center gap-2.5 rounded-full px-7 py-3.5 text-[15px] font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${VARIANT[variant]} ${className}`}>
      <span className="relative">{children}</span>
      {icon && <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 transition-transform duration-300 group-hover:translate-x-1 group-hover:rotate-[-8deg]">{icon}</span>}
    </button>
  );
}

/* ───────── Reveal: fade/rise/un-blur when scrolled into view ───────── */
export function Reveal({ children, delay = 0, y = 28, as, className = '' }: { children: ReactNode; delay?: number; y?: number; as?: ElementType; className?: string }) {
  const ref = useRef<HTMLElement | null>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    if (reduced()) { setOn(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { threshold: 0.15 });
    io.observe(el); return () => io.disconnect();
  }, []);
  const Tag = (as ?? 'div') as ElementType;
  return <Tag ref={ref} className={className} style={{ opacity: on ? 1 : 0, transform: on ? 'none' : `translateY(${y}px)`, filter: on ? 'none' : 'blur(6px)', transition: `opacity .8s cubic-bezier(.22,1,.36,1) ${delay}ms, transform .8s cubic-bezier(.22,1,.36,1) ${delay}ms, filter .8s ${delay}ms` }}>{children}</Tag>;
}

/* ───────── Marquee: seamless looping strip, pauses on hover ───────── */
export function Marquee({ items, seconds = 30, className = '' }: { items: ReactNode[]; seconds?: number; className?: string }) {
  return (
    <div className={`fx-marquee-wrap overflow-hidden ${className}`} aria-hidden="true">
      <div className="fx-marquee flex w-max items-center" style={{ ['--fx-dur' as string]: `${seconds}s` }}>
        {[0, 1].map((k) => <div key={k} className="flex shrink-0 items-center">{items.map((it, i) => <span key={i} className="mx-5 whitespace-nowrap">{it}</span>)}</div>)}
      </div>
    </div>
  );
}

/* ───────── GlassDock: macOS-style magnifying dock on frosted glass ───────── */
export function GlassDock({ items, className = '' }: { items: { id: string; label: string; icon: ReactNode; onClick: () => void }[]; className?: string }) {
  const [mx, setMx] = useState<number | null>(null);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const scale = (i: number) => {
    const el = refs.current[i]; if (mx === null || !el || reduced()) return 1;
    const r = el.getBoundingClientRect(), d = Math.abs(mx - (r.left + r.width / 2));
    return 1 + Math.max(0, 1 - d / 110) * 0.75;
  };
  return (
    <div onMouseMove={(e) => fine() && setMx(e.clientX)} onMouseLeave={() => setMx(null)} className={`inline-flex items-end gap-2 rounded-3xl bg-white/60 px-3 py-2.5 shadow-xl ring-1 ring-white/70 backdrop-blur-xl ${className}`}>
      {items.map((it, i) => (
        <button key={it.id} ref={(el) => { refs.current[i] = el; }} onClick={it.onClick} aria-label={it.label} title={it.label} data-fx="off"
          className="group relative flex h-11 w-11 origin-bottom items-center justify-center rounded-2xl bg-white text-[#B8003F] shadow-md ring-1 ring-black/5 transition-transform duration-150 ease-out"
          style={{ transform: `scale(${scale(i).toFixed(3)}) translateY(${((1 - scale(i)) * 6).toFixed(1)}px)` }}>
          {it.icon}
          <span className="pointer-events-none absolute -top-9 whitespace-nowrap rounded-lg bg-[#1B1B22] px-2.5 py-1 text-[11px] font-semibold text-white opacity-0 transition group-hover:opacity-100">{it.label}</span>
        </button>
      ))}
    </div>
  );
}
