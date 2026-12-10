import { useEffect, useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { ArrowDownRight, ArrowUpRight, ChevronDown, Lock } from 'lucide-react';
import { ROLE_META } from '@/data/access';
import type { Role } from '@/data/dinig';
import { contrastTextColor } from '@/lib/utils';

/**
 * DINIG dashboard kit — modern "bento" grid.
 * Every block is its own soft white card (rounded-2xl, hairline ring, gentle shadow) floating on the
 * page canvas with an even 16px gap. One typeface (Inter), tabular numerals, smooth hover + entrance.
 *
 * Backwards compatible: Frame / Row / Panel / Stat / LockedPanel / Seg / Avatar / ... keep their
 * old props, so Insights, Kudos and Suggestions pick up the new look automatically.
 * NOTE: tailwind.config sets the default border colour to ink, so every border here names its colour.
 */

const prefersReduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const CARD = 'glass-tile';

/** Vertical stack of rows with an even gap (was a hairline frame). */
export const Frame = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <div className={`stagger grid gap-4 ${className}`}>{children}</div>
);
/** One grid row. Pass literal Tailwind classes, e.g. cols="grid-cols-2 lg:grid-cols-4" or "lg:grid-cols-12". */
export const Row = ({ children, cols }: { children: ReactNode; cols: string }) => (
  <div className={`grid gap-4 ${cols}`}>{children}</div>
);

export const Panel = ({ title, hint, action, children, className = '', id }: { title: string; hint?: string; action?: ReactNode; children: ReactNode; className?: string; id?: string }) => (
  <section id={id} className={`glass-tile flex min-w-0 flex-col p-5 sm:p-6 ${className}`}>
    <header className="mb-4 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h3 className="truncate text-[15px] font-semibold tracking-tight text-neutral-900">{title}</h3>
        {hint && <p className="mt-0.5 truncate text-xs text-neutral-600">{hint}</p>}
      </div>
      {action}
    </header>
    <div className="flex min-h-0 flex-1 flex-col">{children}</div>
  </section>
);

export const LockedPanel = ({ title, min, className = '' }: { title: string; min: Role; className?: string }) => (
  <section className={`glass-tile flex min-w-0 flex-col items-center justify-center gap-2 p-6 text-center ${className}`} aria-label={`${title} is locked`}>
    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-neutral-500 shadow-sm ring-1 ring-neutral-200"><Lock size={15} /></span>
    <h3 className="text-[13px] font-semibold text-neutral-700">{title}</h3>
    <p className="max-w-[240px] text-[11px] leading-snug text-neutral-500">Visible to <b className="font-semibold text-neutral-700">{ROLE_META[min].short}</b> and above. Switch role from the user menu to preview it.</p>
  </section>
);

/** Section heading that also works as a scroll anchor for the dashboard's jump-nav. */
export const SectionHead = ({ id, icon, title, sub, right }: { id?: string; icon?: ReactNode; title: string; sub?: string; right?: ReactNode }) => (
  <div id={id} className="flex scroll-mt-28 items-end justify-between gap-3 pt-3">
    <div className="flex min-w-0 items-center gap-3">
      {icon && <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-white/80 bg-white/70 text-[#7A0A2E] backdrop-blur-xl">{icon}</span>}
      <div className="min-w-0">
        <h2 className="page-title truncate text-lg font-semibold tracking-tight">{title}</h2>
        {sub && <p className="truncate text-xs text-neutral-600">{sub}</p>}
      </div>
    </div>
    {right}
  </div>
);

/** Number that eases up to its value (respects prefers-reduced-motion). */
export function CountUp({ value, decimals = 0, suffix = '' }: { value: number; decimals?: number; suffix?: string }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    if (prefersReduced()) { setShown(value); from.current = value; return; }
    const start = from.current;
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / 800);
      const e = 1 - Math.pow(1 - p, 3);
      setShown(start + (value - start) * e);
      if (p < 1) raf = requestAnimationFrame(tick); else from.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <span className="tabular-nums">{shown.toFixed(decimals)}{suffix}</span>;
}

export const Delta = ({ v, unit = '', goodWhenUp = true }: { v: number; unit?: string; goodWhenUp?: boolean }) => {
  const up = v >= 0;
  const good = up === goodWhenUp;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${good ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
      <Icon size={12} />{Math.abs(v).toFixed(1)}{unit}
    </span>
  );
};

/** Tiny inline trend line (no chart library needed). */
export function Spark({ data, color = '#B8003F', height = 36 }: { data: number[]; color?: string; height?: number }) {
  const id = useId().replace(/:/g, '');
  if (data.length < 2) return <div style={{ height }} />;
  const w = 120;
  const min = Math.min(...data), max = Math.max(...data);
  const span = max - min || 1;
  const pts = data.map((d, i) => [(i / (data.length - 1)) * w, height - 4 - ((d - min) / span) * (height - 8)] as const);
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const area = `${line} L${w},${height} L0,${height} Z`;
  return (
    <svg viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" className="w-full" style={{ height }} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.22" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** KPI card: label, big number, optional delta chip, sparkline and footnote. */
export const Stat = ({ label, children, delta, foot, spark, color, icon, onClick }: { label: string; children: ReactNode; delta?: ReactNode; foot?: string; spark?: number[]; color?: string; icon?: ReactNode; onClick?: () => void }) => {
  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-2">
          {icon && <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl" style={{ background: `${color ?? '#B8003F'}26`, color: color ?? '#B8003F' }}>{icon}</span>}
          <span className="truncate text-xs font-medium text-neutral-600">{label}</span>
        </span>
        {delta}
      </div>
      <div className="text-[28px] font-semibold leading-none tracking-tight text-neutral-900 sm:text-[32px]">{children}</div>
      <div>
        {spark && <Spark data={spark} color={color} />}
        {foot && <p className="mt-1 truncate text-[11px] text-neutral-600">{foot}</p>}
      </div>
    </>
  );
  const cls = `glass-tile flex min-w-0 flex-col justify-between gap-3 p-5 text-left sm:p-6`;
  return onClick
    ? <button type="button" onClick={onClick} className={`${cls} w-full cursor-pointer`}>{body}</button>
    : <div className={cls}>{body}</div>;
};

/**
 * Filter / switcher. Short sets (up to 3 brief options) stay as one compact segmented line;
 * anything longer becomes a single-line dropdown, so filters never wrap into several rows.
 */
export function Seg<T extends string | number>({ options, value, onChange, label }: { options: { v: T; l: string }[]; value: T; onChange: (v: T) => void; label: string }) {
  const compact = options.length <= 3 && options.reduce((n, o) => n + o.l.length, 0) <= 24;
  if (!compact) {
    return (
      <label className="select-pill">
        <span>{label}</span>
        <select
          aria-label={label}
          value={String(value)}
          onChange={(e) => { const o = options.find((x) => String(x.v) === e.target.value); if (o) onChange(o.v); }}
        >
          {options.map((o) => <option key={String(o.v)} value={String(o.v)}>{o.l}</option>)}
        </select>
        <ChevronDown size={14} aria-hidden="true" />
      </label>
    );
  }
  return (
    <div role="tablist" aria-label={label} className="inline-flex rounded-full border border-white/70 bg-white/40 p-0.5">
      {options.map((o) => (
        <button
          key={String(o.v)}
          role="tab"
          aria-selected={o.v === value}
          onClick={() => onChange(o.v)}
          className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-all duration-200 ${o.v === value ? 'bg-white text-[#B8003F] shadow-sm' : 'text-neutral-700 hover:text-neutral-900'}`}
        >
          {o.l}
        </button>
      ))}
    </div>
  );
}

export const StatusDot = ({ color, pulse }: { color: string; pulse?: boolean }) => (
  <span className="relative inline-flex h-2 w-2 shrink-0">
    {pulse && <span className="absolute inset-0 animate-ping rounded-full opacity-60" style={{ background: color }} />}
    <span className="relative h-2 w-2 rounded-full" style={{ background: color }} />
  </span>
);

export const Avatar = ({ text, color, size = 28 }: { text: string; color: string; size?: number }) => (
  <span className="flex shrink-0 items-center justify-center rounded-full font-semibold ring-2 ring-white" style={{ width: size, height: size, background: color, color: contrastTextColor(color), fontSize: size * 0.38 }}>{text}</span>
);

export const Empty = ({ children }: { children: ReactNode }) => <p className="py-6 text-center text-xs text-neutral-400">{children}</p>;

/** Small coloured pill (status, verdict, tag). */
export const Pill = ({ children, color = '#737373', soft = true }: { children: ReactNode; color?: string; soft?: boolean }) => (
  <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold" style={soft ? { background: `${color}1A`, color: '#26121A' } : { background: color, color: contrastTextColor(color) }}>{children}</span>
);

/** Labelled progress bar. */
export const Meter = ({ label, value, color = '#B8003F', max = 100, suffix = '%', foot }: { label: string; value: number; color?: string; max?: number; suffix?: string; foot?: string }) => (
  <div>
    <div className="mb-1 flex items-center justify-between gap-2 text-[12px]">
      <span className="truncate font-medium text-neutral-700">{label}</span>
      <b className="tabular-nums text-neutral-900">{value}{suffix}</b>
    </div>
    <div className="h-2 overflow-hidden rounded-full bg-neutral-100">
      <div className="h-full rounded-full transition-all duration-700 ease-out" style={{ width: `${Math.min(100, (value / max) * 100)}%`, background: color }} />
    </div>
    {foot && <p className="mt-0.5 text-[10px] text-neutral-400">{foot}</p>}
  </div>
);

/** Circular progress ring with a centred value (gauge). */
export function Ring({ value, max = 100, size = 132, stroke = 12, color = '#B8003F', label, sub }: { value: number; max?: number; size?: number; stroke?: number; color?: string; label?: ReactNode; sub?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, value / max));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`${value} of ${max}`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#f1f1f1" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${c * pct} ${c}`} style={{ transition: 'stroke-dasharray 0.9s cubic-bezier(0.22,1,0.36,1)' }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[28px] font-semibold leading-none tabular-nums text-neutral-900">{label ?? value}</span>
        {sub && <span className="mt-1 text-[10px] font-medium uppercase tracking-wider text-neutral-400">{sub}</span>}
      </div>
    </div>
  );
}

/** Callout strip (insight / warning). */
export const Callout = ({ tone = 'amber', title, children }: { tone?: 'amber' | 'emerald' | 'rose' | 'sky'; title: string; children: ReactNode }) => {
  const t = { amber: 'bg-amber-50 text-amber-900 ring-amber-200', emerald: 'bg-emerald-50 text-emerald-900 ring-emerald-200', rose: 'bg-rose-50 text-rose-900 ring-rose-200', sky: 'bg-sky-50 text-sky-900 ring-sky-200' }[tone];
  return <div className={`rounded-2xl p-3 text-[12px] leading-snug ring-1 ${t}`}><b className="font-semibold">{title}</b> {children}</div>;
};
