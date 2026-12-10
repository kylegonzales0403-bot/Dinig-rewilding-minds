import { useState } from 'react';
import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { contrastTextColor } from '@/lib/utils';

export const GRAD = 'linear-gradient(135deg,#7A4300 0%,#9F3040 55%,#B8003F 100%)';
export const LOGO_URL = '/uploads/images.jpg';

export const Logo = ({ size = 36 }: { size?: number }) => (
  <img
    src={LOGO_URL}
    alt="Rewilding Minds logo"
    width={size}
    height={size}
    className="shrink-0 rounded-lg bg-white object-cover shadow-sm"
    style={{ width: size, height: size }}
  />
);

export const Sample = () => <span className="ml-2 rounded-full bg-[#FFF1D6] px-2 py-0.5 align-middle text-[10px] font-semibold text-[#B26B00]">Sample data</span>;
export const Foot = () => <p className="mt-4 text-[11px] text-slate-400">Conceptual dashboard using sample data.</p>;
export const Head = ({ t, s }: { t: string; s: string }) => (
  <div className="mb-4 overflow-hidden rounded-2xl p-4 text-white" style={{ background: 'linear-gradient(120deg,#783C29 0%,#73233F 55%,#8C0030 100%)' }}>
    <h2 className="text-xl font-extrabold">{t}<span className="ml-2 rounded-full bg-white/85 px-2 py-0.5 align-middle text-[10px] font-semibold text-[#4A0019]">Sample data</span></h2>
    <p className="text-sm text-white/85">{s}</p>
  </div>
);
export const Card = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <div className={`card-lift rounded-2xl border border-[#F0E2E4] bg-white p-4 shadow-sm ${className}`}>{children}</div>
);
export const H = ({ children }: { children: ReactNode }) => <h3 className="mb-2 text-sm font-bold text-[#2B2B33]">{children}</h3>;
const TONE = { g: '#00A86B', a: '#E08A00', b: '#579BFC' };
const PILL = { g: '#00C875', a: '#FDAB3D', b: '#579BFC' };
export type Tone = keyof typeof TONE;
export const Stat = ({ v, l, tone = 'g' }: { v: ReactNode; l: string; tone?: Tone }) => (
  <div className="rounded-2xl border border-[#F0E2E4] bg-white p-4 shadow-sm" style={{ borderTop: `4px solid ${PILL[tone]}` }}>
    <div className="text-2xl font-extrabold" style={{ color: TONE[tone] }}>{v}</div><div className="text-xs text-slate-500">{l}</div>
  </div>
);
export const Bar = ({ l, v, tone = 'b' }: { l: string; v: number; tone?: Tone }) => (
  <div className="mb-2">
    <div className="mb-1 flex justify-between text-xs text-slate-600"><span>{l}</span><b>{v}%</b></div>
    <div className="h-2.5 rounded-full bg-[#F4ECEE]"><div className="h-2.5 rounded-full" style={{ width: `${v}%`, background: PILL[tone] }} /></div>
  </div>
);
export const Chip = ({ children, tone = 'b' }: { children: ReactNode; tone?: Tone }) => (
  <span className="inline-block rounded-md px-2.5 py-0.5 text-[11px] font-bold" style={{ background: PILL[tone], color: contrastTextColor(PILL[tone]) }}>{children}</span>
);
export const Gauge = ({ v }: { v: number }) => {
  const r = 52, c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 128 128" className="h-32 w-32" role="img" aria-label={`Index ${v} of 100`}>
      <circle cx="64" cy="64" r={r} fill="none" stroke="#F4ECEE" strokeWidth="12" />
      <circle cx="64" cy="64" r={r} fill="none" stroke="#B8003F" strokeWidth="12" strokeLinecap="round" strokeDasharray={`${(c * v) / 100} ${c}`} transform="rotate(-90 64 64)" />
      <text x="64" y="72" textAnchor="middle" className="fill-[#2B2B33] text-3xl font-extrabold">{v}</text>
    </svg>
  );
};
export const Btn = ({ children, onClick, disabled, className = '' }: { children: ReactNode; onClick?: () => void; disabled?: boolean; className?: string }) => (
  <button onClick={onClick} disabled={disabled} className={`rounded-xl px-3 py-2 text-xs font-bold text-white shadow-sm transition hover:brightness-110 disabled:opacity-40 ${className}`} style={{ background: 'linear-gradient(135deg,#7A4300,#9F3040 60%,#B8003F)' }}>{children}</button>
);

export function KudosCard({ name, beans, onSend, onClose }: { name: string; beans: number; onSend: (n: number, msg: string) => void; onClose: () => void }) {
  const [n, setN] = useState(0);
  const [msg, setMsg] = useState('');
  return (
    <div className="w-64 rounded-2xl bg-[#DDF3E8] p-4 shadow-2xl ring-1 ring-black/5">
      <div className="flex items-start justify-between">
        <div className="font-bold text-emerald-950">Send kudos to {name}</div>
        <button onClick={onClose} aria-label="Close"><X size={16} /></button>
      </div>
      <p className="mt-1 text-xs text-emerald-900">You have {beans} kape beans left to give</p>
      <div className="my-2 flex items-center justify-center gap-3">
        <button className="h-8 w-8 rounded-full bg-white font-bold" onClick={() => setN(Math.max(0, n - 10))} aria-label="Less">−</button>
        <span className="w-10 text-center text-lg font-extrabold">{n}</span>
        <button className="h-8 w-8 rounded-full bg-white font-bold" onClick={() => setN(Math.min(beans, n + 10))} aria-label="More">+</button>
      </div>
      <textarea value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Say thanks…" className="h-16 w-full rounded-lg border border-emerald-200 p-2 text-xs" />
      <Btn className="mt-2 w-full" disabled={n === 0 || n > beans} onClick={() => onSend(n, msg.trim() || 'Thank you!')}>Send recognition</Btn>
    </div>
  );
}
