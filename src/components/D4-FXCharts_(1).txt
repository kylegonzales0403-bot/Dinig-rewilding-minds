import { useEffect, useId, useState } from 'react';

/**
 * Animated analytics charts in plain SVG/CSS (no chart library). Original code.
 *   <GrowthArea data={[..]} labels={[..]} />   line + dithered area, draws itself in, hover crosshair with value
 *   <Bars data={[{ label, value }]} />          bars that grow in one by one, others dim on hover
 *   <Heatmap rows cols values />                grid that pops in diagonally, cells lift on hover
 *   <RadarWeb axes={[{ label, value }]} />      web that unfolds from the centre
 */
const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const useMounted = () => { const [m, setM] = useState(false); useEffect(() => { const t = window.setTimeout(() => setM(true), 40); return () => window.clearTimeout(t); }, []); return m || reduced(); };
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Catmull-Rom spline through points, as an SVG path. */
function smooth(p: [number, number][]): string {
  if (p.length < 2) return '';
  let d = `M${p[0][0]},${p[0][1]}`;
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] ?? p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] ?? p2;
    d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)},${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)},${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d;
}

export function GrowthArea({ data, labels, color = '#B8003F', height = 170, unit = '' }: { data: number[]; labels?: string[]; color?: string; height?: number; unit?: string }) {
  const id = useId().replace(/:/g, '');
  const on = useMounted();
  const [hi, setHi] = useState<number | null>(null);
  if (data.length < 2) return <div className="fx-skel" style={{ height }} />;
  const W = 400, H = height, pad = 14, min = Math.min(...data), max = Math.max(...data), span = max - min || 1;
  const pts = data.map((v, i) => [pad + (i / (data.length - 1)) * (W - pad * 2), H - pad - ((v - min) / span) * (H - pad * 2.4)] as [number, number]);
  const line = smooth(pts), area = `${line} L${pts[pts.length - 1][0]},${H} L${pts[0][0]},${H} Z`;
  const at = (e: React.MouseEvent<HTMLDivElement>) => { const r = e.currentTarget.getBoundingClientRect(); setHi(clamp(Math.round(((e.clientX - r.left) / r.width) * (data.length - 1)), 0, data.length - 1)); };
  return (
    <div className="relative select-none" onMouseMove={at} onMouseLeave={() => setHi(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height }} role="img" aria-label="Growth chart">
        <defs>
          <linearGradient id={`g${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity="0.32" /><stop offset="100%" stopColor={color} stopOpacity="0" /></linearGradient>
          <pattern id={`d${id}`} width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r="1" fill={color} opacity="0.35" /></pattern>
        </defs>
        <path d={area} fill={`url(#g${id})`} style={{ opacity: on ? 1 : 0, transition: 'opacity 1.2s .5s' }} />
        <path d={area} fill={`url(#d${id})`} style={{ opacity: on ? 0.55 : 0, transition: 'opacity 1.2s .7s' }} />
        <path d={line} fill="none" stroke={color} strokeWidth="2.6" strokeLinecap="round" pathLength={1} style={{ strokeDasharray: 1, strokeDashoffset: on ? 0 : 1, transition: 'stroke-dashoffset 1.6s cubic-bezier(.22,1,.36,1)', filter: `drop-shadow(0 6px 8px ${color}55)` }} />
        {hi !== null && <g><line x1={pts[hi][0]} x2={pts[hi][0]} y1={0} y2={H} stroke={color} strokeOpacity="0.25" strokeDasharray="3 4" /><circle cx={pts[hi][0]} cy={pts[hi][1]} r="9" fill={color} opacity="0.18" /><circle cx={pts[hi][0]} cy={pts[hi][1]} r="4.5" fill="#fff" stroke={color} strokeWidth="2.5" /></g>}
      </svg>
      {hi !== null && <div className="pointer-events-none absolute -top-1 -translate-x-1/2 rounded-xl bg-white/85 px-2.5 py-1.5 text-center shadow-lg ring-1 ring-black/5 backdrop-blur" style={{ left: `${(pts[hi][0] / W) * 100}%` }}><p className="text-sm font-extrabold text-neutral-900">{data[hi]}{unit}</p>{labels?.[hi] && <p className="text-[10px] font-semibold text-neutral-500">{labels[hi]}</p>}</div>}
    </div>
  );
}

export function Bars({ data, height = 160, color = '#B8003F', unit = '' }: { data: { label: string; value: number; color?: string }[]; height?: number; color?: string; unit?: string }) {
  const on = useMounted();
  const [hi, setHi] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="flex items-end gap-2" style={{ height }} onMouseLeave={() => setHi(null)}>
      {data.map((d, i) => (
        <div key={d.label} className="group relative flex h-full flex-1 flex-col justify-end" onMouseEnter={() => setHi(i)}>
          <span className={`mb-1 text-center text-[11px] font-bold text-neutral-800 transition-opacity ${hi === i ? 'opacity-100' : 'opacity-0'}`}>{d.value}{unit}</span>
          <div className="w-full rounded-t-lg" style={{ height: on ? `${(d.value / max) * 82}%` : '0%', background: `linear-gradient(180deg, ${d.color ?? color}, ${d.color ?? color}aa)`, opacity: hi === null || hi === i ? 1 : 0.35, transition: `height 1s cubic-bezier(.22,1,.36,1) ${i * 70}ms, opacity .25s`, boxShadow: hi === i ? `0 10px 18px -8px ${d.color ?? color}` : 'none' }} />
          <span className="mt-1.5 truncate text-center text-[10px] font-semibold text-neutral-500">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

export function Heatmap({ rows, cols, values, color = '#B8003F' }: { rows: string[]; cols: string[]; values: number[][]; color?: string }) {
  const max = Math.max(1, ...values.flat());
  const [tip, setTip] = useState('');
  return (
    <div>
      <div className="grid gap-1" style={{ gridTemplateColumns: `auto repeat(${cols.length}, minmax(0,1fr))` }}>
        <span />
        {cols.map((c) => <span key={c} className="text-center text-[10px] font-semibold text-neutral-400">{c}</span>)}
        {rows.map((r, ri) => (
          <div key={r} className="contents">
            <span className="pr-1.5 text-right text-[10px] font-semibold leading-6 text-neutral-500">{r}</span>
            {cols.map((c, ci) => { const v = values[ri]?.[ci] ?? 0; return <i key={c} onMouseEnter={() => setTip(`${r} · ${c}: ${v}`)} onMouseLeave={() => setTip('')} className="block h-6 rounded-md transition-transform duration-200 hover:z-10 hover:-translate-y-0.5 hover:scale-125" style={{ background: color, opacity: 0.08 + (v / max) * 0.92, animation: `fx-pop .5s cubic-bezier(.34,1.56,.64,1) ${(ri + ci) * 22}ms both` }} />; })}
          </div>
        ))}
      </div>
      <p className="mt-2 h-4 text-[11px] font-semibold text-neutral-600">{tip}</p>
    </div>
  );
}

export function RadarWeb({ axes, size = 230, color = '#B8003F' }: { axes: { label: string; value: number }[]; size?: number; color?: string }) {
  const on = useMounted();
  const n = axes.length, c = size / 2, R = size / 2 - 34;
  if (n < 3) return null;
  const pt = (i: number, v: number): [number, number] => { const a = -Math.PI / 2 + (i / n) * Math.PI * 2; return [c + Math.cos(a) * R * v, c + Math.sin(a) * R * v]; };
  const poly = (v: (i: number) => number) => axes.map((_, i) => pt(i, v(i)).join(',')).join(' ');
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="mx-auto w-full max-w-[280px]" role="img" aria-label="Radar chart">
      {[0.25, 0.5, 0.75, 1].map((r) => <polygon key={r} points={poly(() => r)} fill="none" stroke="#e8dde0" strokeDasharray="2 4" />)}
      {axes.map((_, i) => <line key={i} x1={c} y1={c} x2={pt(i, 1)[0]} y2={pt(i, 1)[1]} stroke="#efe6e8" />)}
      <polygon points={poly((i) => clamp(axes[i].value / 100, 0, 1))} fill={color} fillOpacity="0.22" stroke={color} strokeWidth="2.4" strokeLinejoin="round"
        style={{ transformOrigin: `${c}px ${c}px`, transform: on ? 'scale(1)' : 'scale(0)', transition: 'transform 1.1s cubic-bezier(.34,1.3,.64,1)', filter: `drop-shadow(0 6px 12px ${color}55)` }} />
      {axes.map((a, i) => { const [x, y] = pt(i, 1.2); return <text key={a.label} x={x} y={y} textAnchor="middle" dominantBaseline="middle" className="fill-neutral-500" style={{ fontSize: 10, fontWeight: 600 }}>{a.label}</text>; })}
    </svg>
  );
}
