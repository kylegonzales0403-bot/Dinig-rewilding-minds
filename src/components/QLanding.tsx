import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import HeroOrb from './HeroOrb';
import { GrowthArea } from './FXCharts';
import { MagneticButton, TiltCard } from './FXKit';
import { ArrowRight, ArrowUpRight, Building2, Ear, Heart, Megaphone, Menu, MessagesSquare, Shield, Sparkles, TrendingUp, X } from 'lucide-react';
import { Logo } from './OfficeCards';
import LogoBackdrop from './LogoBackdrop';

/**
 * Landing page, editorial style (huge type, pastel blocks, pinned horizontal scroller, marquee, cursor follower).
 * No extra packages: IntersectionObserver + scroll progress only. Respects prefers-reduced-motion.
 */
type Props = { onLogin: () => void; onSignup: () => void; onPrivacy: () => void };

const CYCLE = [
  { k: 'TINIG', en: 'Express', d: 'Employees share ideas, concerns, interests and experiences, openly or anonymously.', bg: '#FFF1F4', ic: <Megaphone size={22} /> },
  { k: 'DINIG', en: 'Listen', d: 'HR gathers, acknowledges and evaluates every employee response in one inbox.', bg: '#EFFBF9', ic: <Ear size={22} /> },
  { k: 'TUGON', en: 'Respond', d: 'HR sends feedback, clarification and proposed solutions, so nothing is left unanswered.', bg: '#FFF6E6', ic: <MessagesSquare size={22} /> },
  { k: 'BUKLOD', en: 'Engage', d: 'HR builds activities and initiatives from what employees actually asked for.', bg: '#F2EDF4', ic: <Heart size={22} /> },
  { k: 'SURI', en: 'Evaluate', d: 'Employees rate how effective each HR initiative really was.', bg: '#EAF2FF', ic: <TrendingUp size={22} /> },
  { k: 'UNLAD', en: 'Improve', d: 'HR uses the results to improve future programs and communication.', bg: '#F1F8E8', ic: <Sparkles size={22} /> },
];
const BENTO: { t: string; d: string; bg: string; w: string; ic: ReactNode; viz?: boolean }[] = [
  { t: 'A connected people workspace', d: 'Bring the team directory, private messages, shared channels and HR resources into one clear, easy-to-navigate place.', bg: '#FFF1F4', w: 'md:col-span-2', ic: <Building2 /> },
  { t: 'Anonymous by design', d: 'Role-based privacy decides who sees what. Never the UI.', bg: '#EFFBF9', w: '', ic: <Shield /> },
  { t: 'Built-in Messenger', d: 'Channels and private conversations, right where the work happens.', bg: '#F2EDF4', w: '', ic: <MessagesSquare /> },
  { t: 'Impact you can show', d: 'Engagement, response time and closed-loop rate on one dashboard managers actually open.', bg: '#FFF6E6', w: 'md:col-span-2', ic: <TrendingUp />, viz: true },
];
const QUOTES = [
  ['“I finally know someone read my suggestion, and what happened next.”', 'Sample employee voice'],
  ['“Kapihan on Fridays is the only time my whole team is online together.”', 'Sample remote worker'],
  ['“We close feedback in days now, not quarters.”', 'Sample HR coordinator'],
];
const STATEMENT = 'Remote and hybrid teams do not lack opinions. They lack a visible path from opinion to action. DINIG gives HR coordinators one place to hear, answer and prove it.'.split(' ');
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

function useReveal() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('ql-in'); io.unobserve(e.target); } }), { threshold: 0.15 });
    el.querySelectorAll('.ql-r').forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, []);
  return ref;
}
function Count({ to, suffix = '' }: { to: number; suffix?: string }) {
  const [v, setV] = useState(0); const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; io.disconnect(); const t0 = performance.now(); const tick = (t: number) => { const p = clamp((t - t0) / 1200, 0, 1); setV(Math.round(to * (1 - Math.pow(1 - p, 3)))); if (p < 1) requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
    io.observe(el); return () => io.disconnect();
  }, [to]);
  return <span ref={ref}>{v}{suffix}</span>;
}

export default function QLanding({ onLogin, onSignup, onPrivacy }: Props) {
  const root = useReveal();
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [wide, setWide] = useState(true);
  const [prog, setProg] = useState(0);
  const [sp, setSp] = useState(0);
  const [q, setQ] = useState(0);
  const pin = useRef<HTMLElement>(null), track = useRef<HTMLDivElement>(null), stm = useRef<HTMLElement>(null), dot = useRef<HTMLDivElement>(null);
  const [pinH, setPinH] = useState(2200);

  useEffect(() => {
    const mq = window.matchMedia('(min-width:768px)'); const f = () => setWide(mq.matches); f(); mq.addEventListener('change', f);
    return () => mq.removeEventListener('change', f);
  }, []);
  useEffect(() => {
    let raf = 0;
    const calc = () => {
      raf = 0; setScrolled(window.scrollY > 24);
      const s = pin.current, t = track.current;
      if (s && t && wide) { const max = Math.max(0, t.scrollWidth - window.innerWidth + 48); const r = s.getBoundingClientRect(); const p = clamp(-r.top / Math.max(1, s.offsetHeight - window.innerHeight), 0, 1); t.style.transform = `translate3d(${-p * max}px,0,0)`; setProg(p); setPinH(window.innerHeight + max); }
      const m = stm.current; if (m) { const r = m.getBoundingClientRect(); setSp(clamp((window.innerHeight * 0.85 - r.top) / (window.innerHeight * 0.7), 0, 1)); }
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(calc); };
    calc(); window.addEventListener('scroll', on, { passive: true }); window.addEventListener('resize', on);
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); if (raf) cancelAnimationFrame(raf); };
  }, [wide]);
  useEffect(() => { const i = window.setInterval(() => setQ((x) => (x + 1) % QUOTES.length), 5200); return () => window.clearInterval(i); }, []);
  useEffect(() => { // cursor follower (desktop only)
    const d = dot.current; if (!d || window.matchMedia('(pointer:coarse)').matches || window.matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    let x = 0, y = 0, tx = 0, ty = 0, big = false, raf = 0;
    const mv = (e: MouseEvent) => { tx = e.clientX; ty = e.clientY; big = !!(e.target as HTMLElement).closest('a,button,[data-cursor]'); d.style.opacity = '1'; };
    const loop = () => { x += (tx - x) * 0.18; y += (ty - y) * 0.18; d.style.transform = `translate(${x - 14}px,${y - 14}px) scale(${big ? 2.4 : 1})`; raf = requestAnimationFrame(loop); };
    window.addEventListener('mousemove', mv); raf = requestAnimationFrame(loop);
    return () => { window.removeEventListener('mousemove', mv); cancelAnimationFrame(raf); };
  }, []);

  const go = (id: string) => { setMenu(false); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }); };
  const NAV = [['how', 'How it works'], ['features', 'Features'], ['voices', 'Voices']];

  return (
    <div ref={root} className="ql relative bg-[#FBF8F7] text-[#1B1B22]">
      <style>{`
        .ql{font-family:Inter,system-ui,sans-serif;overflow-x:clip}
        .ql-r{opacity:0;transform:translateY(34px);transition:opacity .8s cubic-bezier(.2,.7,.2,1),transform .8s cubic-bezier(.2,.7,.2,1)}
        .ql-in{opacity:1;transform:none}
        .ql-w{display:inline-block;overflow:hidden;vertical-align:top;padding-bottom:.08em}
        .ql-w>span{display:inline-block;transform:translateY(110%);animation:ql-up .9s cubic-bezier(.2,.8,.2,1) forwards}
        @keyframes ql-up{to{transform:none}}
        @keyframes ql-mq{to{transform:translateX(-50%)}}
        @keyframes ql-fl{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
        @keyframes ql-pulse{0%{box-shadow:0 0 0 0 rgba(34,197,94,.55)}100%{box-shadow:0 0 0 10px rgba(34,197,94,0)}}
        .ql-mq{animation:ql-mq 28s linear infinite}
        .ql-out{-webkit-text-stroke:1.5px #B8003F;color:transparent}
        .ql-lift{transition:transform .35s cubic-bezier(.2,.8,.2,1),box-shadow .35s}
        .ql-lift:hover{transform:translateY(-6px);box-shadow:0 24px 50px -24px rgba(94,0,32,.35)}
        @media (prefers-reduced-motion:reduce){.ql-r{opacity:1;transform:none;transition:none}.ql-w>span{animation:none;transform:none}.ql-mq{animation:none}}
      `}</style>
      <div ref={dot} aria-hidden className="pointer-events-none fixed left-0 top-0 z-[90] hidden h-7 w-7 rounded-full bg-[#B8003F]/25 opacity-0 mix-blend-multiply md:block" />

      <header className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${scrolled ? 'py-2' : 'py-4'}`}>
        <div className={`mx-auto flex max-w-7xl items-center justify-between px-4 md:px-8 ${scrolled ? 'rounded-full bg-white/85 py-2 shadow-lg ring-1 ring-black/5 backdrop-blur-md md:mx-8 xl:mx-auto' : ''}`}>
          <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="flex items-center gap-2 text-lg font-black tracking-tight text-[#5E0020]" aria-label="DINIG home"><Logo size={32} />DINIG</button>
          <nav className="hidden items-center gap-1 md:flex" aria-label="Sections">{NAV.map(([id, l]) => <button key={id} onClick={() => go(id)} className="rounded-full px-4 py-2 text-sm font-semibold text-neutral-700 transition hover:bg-black/5">{l}</button>)}</nav>
          <div className="flex items-center gap-2">
            <button onClick={onLogin} className="hidden rounded-full px-4 py-2 text-sm font-bold text-[#5E0020] hover:bg-black/5 sm:block">Log in</button>
            <button onClick={onSignup} className="group flex items-center gap-2 rounded-full bg-[#1B1B22] py-2 pl-4 pr-2 text-sm font-bold text-white transition hover:bg-[#B8003F]">Get started <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#1B1B22] transition group-hover:rotate-45"><ArrowUpRight size={15} /></span></button>
            <button onClick={() => setMenu(true)} aria-label="Open menu" className="rounded-full p-2 md:hidden"><Menu size={22} /></button>
          </div>
        </div>
      </header>
      {menu && (
        <div className="fixed inset-0 z-[80] flex flex-col bg-[#5E0020] p-6 text-white md:hidden">
          <button onClick={() => setMenu(false)} aria-label="Close menu" className="self-end rounded-full p-2"><X size={26} /></button>
          <div className="mt-8 space-y-2">{[...NAV, ['login', 'Log in']].map(([id, l]) => <button key={id} onClick={() => (id === 'login' ? (setMenu(false), onLogin()) : go(id))} className="block text-5xl font-black tracking-tight">{l}</button>)}</div>
        </div>
      )}

      {/* HERO */}
      <section className="relative mx-auto flex min-h-screen max-w-7xl flex-col justify-center px-4 pb-12 pt-28 md:px-8">
        <LogoBackdrop />
        <p className="mb-5 flex w-fit items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-bold uppercase tracking-widest text-neutral-600 shadow-sm ring-1 ring-black/5"><i className="h-2.5 w-2.5 rounded-full bg-green-500" style={{ animation: 'ql-pulse 1.6s infinite' }} />A more connected workplace</p>
        <h1 className="text-[clamp(3rem,8.6vw,8.4rem)] font-black leading-[0.92] tracking-[-0.045em] text-[#1B1B22]">
          {[['Every', 'voice'], ['deserves', 'a', 'reply.']].map((line, i) => <span key={i} className="block">{line.map((w, j) => <span key={j} className="ql-w mr-[0.22em]"><span className={w === 'reply.' ? 'text-[#B8003F]' : ''} style={{ animationDelay: `${(i * 2 + j) * 100}ms` }}>{w}</span></span>)}</span>)}
        </h1>
        <div className="mt-10 grid items-end gap-10 md:grid-cols-[1.1fr_1fr]">
          <div>
            <p className="max-w-xl text-lg leading-relaxed text-neutral-600 md:text-xl">DINIG is the engagement workspace for remote HR coordinators: hear every employee, respond with action, and keep the whole team connected.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <MagneticButton onClick={onSignup} icon={<ArrowRight size={18} />}>Explore the workspace</MagneticButton>
              <MagneticButton variant="ghost" onClick={() => go('how')}>See how it works</MagneticButton>
            </div>
          </div>
          <div className="relative hidden h-80 md:block" aria-hidden>
            <HeroOrb className="absolute inset-0 h-full w-full" />
            <div className="absolute right-0 top-0 w-72 rounded-3xl bg-white p-4 shadow-xl ring-1 ring-black/5" style={{ animation: 'ql-fl 5s ease-in-out infinite' }}><p className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">Anonymous suggestion</p><p className="mt-1 text-sm font-semibold">Can we get a clearer WFH schedule?</p></div>
            <div className="absolute bottom-0 left-4 w-72 rounded-3xl bg-[#B8003F] p-4 text-white shadow-xl" style={{ animation: 'ql-fl 5s 1.4s ease-in-out infinite' }}><p className="text-[11px] font-bold uppercase tracking-wider text-white/90">DINIG reply · 2h later</p><p className="mt-1 text-sm font-semibold">Noted. Pilot starts Monday ✓</p></div>
          </div>
        </div>
      </section>

      {/* MARQUEE */}
      <div className="overflow-hidden border-y border-black/10 bg-white py-5" aria-hidden>
        <div className="ql-mq flex w-max whitespace-nowrap text-6xl font-black tracking-tight md:text-8xl">
          {[0, 1].map((n) => <span key={n} className="flex">{CYCLE.map((c, i) => <span key={c.k} className={`mx-6 ${i % 2 ? 'ql-out' : 'text-[#5E0020]'}`}>{c.k}<span className="mx-6 text-[#F2A93B]">✦</span></span>)}</span>)}
        </div>
      </div>

      {/* STATEMENT */}
      <section ref={stm} className="mx-auto max-w-5xl px-4 py-28 md:px-8 md:py-40">
        <p className="text-[clamp(1.6rem,4vw,3.4rem)] font-bold leading-[1.15] tracking-tight">
          {STATEMENT.map((w, i) => <span key={i} className="transition-colors duration-300" style={{ color: i / STATEMENT.length < sp * 1.1 ? '#1B1B22' : '#D9D2D2' }}>{w} </span>)}
        </p>
      </section>

      {/* PINNED HORIZONTAL CYCLE */}
      <section id="how" ref={pin} style={wide ? { height: pinH } : undefined} className="relative bg-[#5E0020] text-white">
        <div className={wide ? 'sticky top-0 flex h-screen flex-col justify-center overflow-hidden' : 'px-4 py-20'}>
          <div className="mb-8 flex items-end justify-between px-4 md:px-12"><h2 className="text-4xl font-black tracking-tight md:text-7xl">The DINIG cycle</h2><p className="hidden text-sm font-semibold text-white/60 md:block">Scroll →</p></div>
          <div ref={track} className={wide ? 'flex gap-6 px-12 will-change-transform' : 'grid gap-4'}>
            {CYCLE.map((c, i) => (
              <article key={c.k} data-cursor className={`flex shrink-0 flex-col justify-between rounded-[2rem] p-8 text-[#1B1B22] ${wide ? 'h-[56vh] w-[min(78vw,26rem)]' : 'min-h-64'}`} style={{ background: c.bg }}>
                <div className="flex items-start justify-between"><span className="text-7xl font-black text-black/10">0{i + 1}</span><span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#B8003F] shadow-sm">{c.ic}</span></div>
                <div><p className="text-xs font-bold uppercase tracking-widest text-neutral-500">{c.en}</p><h3 className="text-4xl font-black tracking-tight text-[#5E0020]">{c.k}</h3><p className="mt-3 text-[15px] leading-relaxed text-neutral-700">{c.d}</p></div>
              </article>
            ))}
          </div>
          {wide && <div className="mx-12 mt-8 h-1 overflow-hidden rounded-full bg-white/15"><div className="h-full bg-[#F2A93B]" style={{ width: `${prog * 100}%` }} /></div>}
        </div>
      </section>

      {/* BENTO */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-28 md:px-8">
        <h2 className="ql-r max-w-3xl text-4xl font-black leading-[1] tracking-tight md:text-7xl">Built for the people who hold the team together.</h2>
        <div className="mt-14 grid gap-5 md:grid-cols-3">
         {BENTO.map((b, i) => <TiltCard key={b.t} max={6} className={b.w}><article data-cursor className="ql-r flex h-full min-h-64 flex-col justify-between rounded-[2rem] p-8" style={{ background: b.bg, transitionDelay: `${i * 80}ms` }}><span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#B8003F] shadow-sm">{b.ic}</span>{b.viz && <div className="my-4"><GrowthArea data={[32, 38, 36, 45, 52, 49, 61, 68, 74]} labels={['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7', 'W8', 'W9']} unit="%" /><p className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-neutral-400">Sample data</p></div>}<div><h3 className="text-2xl font-extrabold tracking-tight text-[#5E0020] md:text-3xl">{b.t}</h3><p className="mt-2 max-w-md text-[15px] leading-relaxed text-neutral-700">{b.d}</p></div></article></TiltCard>)}
        </div>
      </section>

      {/* STATS */}
      <section className="border-y border-black/10 bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-y-10 px-4 py-16 md:grid-cols-4 md:px-8">
          {[[8, '', 'coordinators in DINIG'], [6, '', 'steps in the cycle'], [3, '', 'roles with their own view'], [100, '%', 'anonymous option']].map(([n, s, l]) => <div key={String(l)} className="ql-r"><p className="text-6xl font-black tracking-tighter text-[#B8003F] md:text-8xl"><Count to={Number(n)} suffix={String(s)} /></p><p className="mt-2 text-sm font-semibold text-neutral-500">{l}</p></div>)}
        </div>
      </section>

      {/* VOICES */}
      <section id="voices" className="mx-auto max-w-5xl px-4 py-28 text-center md:px-8">
        <p className="ql-r text-xs font-bold uppercase tracking-widest text-[#B8003F]">Voices</p>
        <div className="relative mt-6 min-h-[14rem] md:min-h-[12rem]">
          {QUOTES.map(([t, w], i) => <figure key={t} className="absolute inset-0 transition-all duration-700" style={{ opacity: i === q ? 1 : 0, transform: i === q ? 'none' : 'translateY(18px)' }} aria-hidden={i !== q}><blockquote className="text-3xl font-extrabold leading-tight tracking-tight text-[#1B1B22] md:text-5xl">{t}</blockquote><figcaption className="mt-5 text-sm font-semibold text-neutral-500">{w}</figcaption></figure>)}
        </div>
        <div className="mt-6 flex justify-center gap-2">{QUOTES.map((_, i) => <button key={i} onClick={() => setQ(i)} aria-label={`Quote ${i + 1}`} className={`h-2 rounded-full transition-all ${i === q ? 'w-8 bg-[#B8003F]' : 'w-2 bg-neutral-300'}`} />)}</div>
      </section>

      {/* CTA + FOOTER */}
      <section className="mx-3 mb-3 overflow-hidden rounded-[2.5rem] bg-[#B8003F] px-6 py-24 text-center text-white md:mx-6 md:py-36">
        <h2 className="ql-r mx-auto max-w-5xl text-[clamp(2.6rem,9vw,8rem)] font-black leading-[0.92] tracking-[-0.04em]">Let’s make every voice count.</h2>
        <div className="ql-r mt-10 flex flex-wrap justify-center gap-3">
          <button onClick={onSignup} className="rounded-full bg-white px-9 py-4 text-base font-extrabold text-[#B8003F] transition hover:scale-105">Create your account</button>
          <button onClick={onLogin} className="rounded-full px-9 py-4 text-base font-bold ring-2 ring-white/40 transition hover:ring-white">Log in</button>
        </div>
      </section>
      <footer className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-8 text-sm text-neutral-500">
        <p>© {new Date().getFullYear()} DINIG · Bridging gaps, building connections.</p>
        <button onClick={onPrivacy} className="font-semibold underline-offset-4 hover:underline">Privacy & data use</button>
      </footer>
    </div>
  );
}
