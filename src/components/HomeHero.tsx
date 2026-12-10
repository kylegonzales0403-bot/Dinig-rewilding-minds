import { useEffect, useState } from 'react';
import { ArrowUpRight, Coffee, Inbox, MessageCircle, Users } from 'lucide-react';
import { contrastTextColor } from '@/lib/utils';

/** Editorial banner on top of the dashboard: greeting, live "right now" strip from presence, quick actions. */
type HPeer = { name: string; avatar: string; status: string; task: string; self: boolean };
type Go = { tab?: string; room?: string; person?: string };
type Props = { name: string; roleLabel: string; peers: HPeer[]; openSuggestions: number; beans: number; kudos: number; onGo: (g: Go) => void };

const DOT: Record<string, string> = { working: '#34D399', meeting: '#A78BFA', idle: '#FBBF24', away: '#A3A3A3' };
const WORDS = ['TINIG', 'DINIG', 'TUGON', 'BUKLOD', 'SURI', 'UNLAD'];
const ini = (n: string) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('');
const hue = (s: string) => [...s].reduce((a, c) => a + c.charCodeAt(0) * 7, 0) % 360;

export default function HomeHero({ name, roleLabel, peers, openSuggestions, beans, kudos, onGo }: Props) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const i = window.setInterval(() => setNow(new Date()), 30000); return () => window.clearInterval(i); }, []);
  const h = now.getHours();
  const greet = h < 12 ? 'Magandang umaga' : h < 18 ? 'Magandang hapon' : 'Magandang gabi';
  const first = name.split(' ')[0];
  const live = peers.slice(0, 5);
  const Stat = ({ v, l, c }: { v: number; l: string; c: string }) => (
    <div className="rounded-2xl p-4" style={{ background: c }}><p className="text-4xl font-black tracking-tighter text-[#5E0020] md:text-5xl">{v}</p><p className="mt-1 text-[11px] font-bold uppercase tracking-wider text-neutral-600">{l}</p></div>
  );
  const act = [
    { l: 'Team directory', s: 'Find and connect with people', go: () => onGo({ tab: 'People' }), ic: <Users size={18} />, hot: true },
    { l: 'Dinig Desk', s: 'Reply to feedback', go: () => onGo({ room: 'desk' }), ic: <Inbox size={18} /> },
    { l: 'Planning Room', s: 'Plan the next program', go: () => onGo({ room: 'plan' }), ic: <Coffee size={18} /> },
    { l: 'Open Messenger', s: 'Chat with the team', go: () => window.dispatchEvent(new CustomEvent('dinig:open-chat', { detail: { channel: 'everyone' } })), ic: <MessageCircle size={18} /> },
  ];
  return (
    <section aria-label="Welcome" className="relative overflow-hidden rounded-[2rem] bg-[#5E0020] text-white shadow-xl">
      <style>{`@keyframes hh-mq{to{transform:translateX(-50%)}}@keyframes hh-up{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}.hh-a{animation:hh-up .7s cubic-bezier(.2,.8,.2,1) both}@media (prefers-reduced-motion:reduce){.hh-a{animation:none}.hh-mq{animation:none!important}}`}</style>
      <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#B8003F] opacity-60 blur-3xl" />
      <div className="relative grid gap-8 p-6 md:grid-cols-[1.25fr_1fr] md:p-10">
        <div>
          <p className="hh-a flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-white/60">
            {now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
            <span className="rounded-full bg-white/10 px-2.5 py-1 normal-case tracking-normal text-white/90">{roleLabel}</span>
          </p>
          <h1 className="hh-a mt-3 text-[clamp(2.2rem,5.4vw,4.9rem)] font-black leading-[0.92] tracking-[-0.04em]" style={{ animationDelay: '80ms' }}>{greet},<br /><span className="text-[#F2A93B]">{first}.</span></h1>
          <p className="hh-a mt-4 max-w-md text-[15px] leading-relaxed text-white/70" style={{ animationDelay: '160ms' }}>
            {openSuggestions > 0 ? `${openSuggestions} suggestion${openSuggestions > 1 ? 's' : ''} waiting for a reply. ` : 'Your inbox is clear. '}Every answer you send shows up on the Wall of Voices.
          </p>
          <div className="mt-6 grid grid-cols-3 gap-3 md:max-w-md">
            <Stat v={peers.length} l="Online now" c="#EFFBF9" /><Stat v={openSuggestions} l="Open scrolls" c="#FFF6E6" /><Stat v={beans} l="Kape beans" c="#FFF1F4" />
          </div>
        </div>
        <div className="hh-a rounded-3xl bg-white/[0.07] p-4 ring-1 ring-white/10 backdrop-blur" style={{ animationDelay: '240ms' }}>
          <p className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-white/60"><Users size={13} />Team activity<i className="ml-auto h-2 w-2 animate-pulse rounded-full bg-emerald-400" /></p>
          {live.length === 0 ? <p className="py-6 text-center text-sm text-white/60">No teammates are active right now.</p> : (
            <ul className="space-y-1.5">
              {live.map((p) => (
                <li key={p.name}>
                  <button onClick={() => onGo({ person: p.avatar })} className="flex w-full items-center gap-3 rounded-2xl px-2 py-2 text-left transition hover:bg-white/10">
                    <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-extrabold" style={{ background: `hsl(${hue(p.name)} 55% 46%)`, color: contrastTextColor(`hsl(${hue(p.name)} 55% 46%)`) }}>{ini(p.name)}<i className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[#5E0020]" style={{ background: DOT[p.status] ?? '#A3A3A3' }} /></span>
                    <span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold">{p.name}{p.self ? ' (you)' : ''}</span><span className="block truncate text-xs text-white/60">{p.task || ({ working: 'Working in DINIG', meeting: 'In a meeting', idle: 'On a break', away: 'Away' } as Record<string, string>)[p.status] || p.status}</span></span>
                    <ArrowUpRight size={15} className="shrink-0 text-white/40" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {peers.length > live.length && <p className="mt-2 text-center text-xs text-white/80">+{peers.length - live.length} more · {kudos} kudos sent this week</p>}
        </div>
      </div>
      <div className="relative grid grid-cols-2 gap-2 px-6 pb-6 md:grid-cols-4 md:px-10">
        {act.map((a) => (
          <button key={a.l} onClick={a.go} className={`group flex items-center justify-between gap-2 rounded-2xl px-4 py-3 text-left transition hover:-translate-y-0.5 ${a.hot ? 'bg-[#F2A93B] text-[#2B2B33]' : 'bg-white/10 text-white hover:bg-white/20'}`}>
            <span className="min-w-0"><span className="block truncate text-sm font-extrabold">{a.l}</span><span className={`block truncate text-[11px] ${a.hot ? 'text-[#2B2B33]' : 'text-white/80'}`}>{a.s}</span></span>
            <span className="shrink-0 transition group-hover:translate-x-1">{a.ic}</span>
          </button>
        ))}
      </div>
      <div aria-hidden className="overflow-hidden border-t border-white/10 py-2.5">
        <div className="hh-mq flex w-max whitespace-nowrap text-sm font-black tracking-[0.3em] text-white/35" style={{ animation: 'hh-mq 26s linear infinite' }}>
          {[0, 1, 2, 3].map((n) => <span key={n}>{WORDS.map((w) => <span key={w} className="mx-5">{w} <span className="text-[#F2A93B]">✦</span></span>)}</span>)}
        </div>
      </div>
    </section>
  );
}
