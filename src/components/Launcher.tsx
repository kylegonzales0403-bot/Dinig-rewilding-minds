import type { ReactNode } from 'react';
import { ArrowUpRight, CalendarCheck, Footprints, Gauge, Inbox } from 'lucide-react';
import type { Role } from '@/data/dinig';
import { useEngagement, feedbackState } from '@/lib/engagement';
import { weekStart } from '@/data/engage';

export type LauncherTile = {
  id: string;
  title: string;
  desc: string;
  icon: ReactNode;
  meta?: string;
  /** Tailwind grid classes that give the tile its bento size. */
  size: string;
  ruby?: boolean;
};

/**
 * Home screen shown right after sign-in: every section of DINIG as one bento tile with its icon,
 * so people see everything the app offers and open it in one tap.
 */
export default function Launcher({ name, roleLabel, role, tiles, onOpen }: { name: string; roleLabel: string; role: Role; tiles: LauncherTile[]; onOpen: (id: string) => void }) {
  const e = useEngagement(role);
  const waiting = e.items.filter((s) => s.status !== 'Resolved' && !feedbackState(s, e.replies).replied).length;
  const myGoals = e.goals.filter((g) => g.author_name === name && g.week_start === weekStart());
  const lakad = e.inv.filter((i) => i.status === 'Pending' && i.to_name === name).length;
  const recent = [...e.items.slice(0, 3).map((s) => ({ k: s.id, t: `New ${s.category.toLowerCase()}: ${s.content}`, d: s.created_at })), ...e.inv.slice(0, 2).map((i) => ({ k: i.id, t: `Lakad-Usap ${i.from_name} → ${i.to_name} (${i.status})`, d: i.created_at }))].sort((a, b) => +new Date(b.d) - +new Date(a.d)).slice(0, 4);
  const W = [
    { i: <Inbox size={16} />, l: 'Suggestions to answer', v: String(waiting), go: 'Suggestion Inbox' },
    { i: <CalendarCheck size={16} />, l: 'My goals this week', v: `${myGoals.filter((g) => g.done).length}/${myGoals.length}`, go: 'Connect' },
    { i: <Footprints size={16} />, l: 'Lakad-Usap invites', v: String(lakad), go: 'Connect' },
    { i: <Gauge size={16} />, l: 'Engagement index', v: e.index.hasData ? String(e.index.score) : '--', go: 'Dashboard' },
  ];
  const h = new Date().getHours();
  const hello = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  const first = name.split(' ')[0] || name;
  if (role === 'Management') {
    const resolved = e.items.filter((item) => item.status === 'Resolved').length;
    const open = e.items.length - resolved;
    const categories = ['Concern', 'Suggestion', 'Opinion', 'Appreciation'].map((category) => ({
      category,
      count: e.items.filter((item) => item.category === category).length,
    }));
    return (
      <section aria-label="Organization overview" className="space-y-5">
        <div className="px-1 pt-2">
          <h1 className="page-title text-3xl font-semibold tracking-tight sm:text-4xl">{hello}</h1>
          <p className="mt-1 text-sm text-neutral-600">{roleLabel}. Organization-level outcomes only.</p>
        </div>
        <p className="rounded-xl border border-white/50 bg-white/70 p-3 text-sm text-neutral-700">
          This view uses aggregated data. Employee names, individual feedback and HR action queues are not included.
        </p>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="glass-tile p-4"><div className="text-[11px] font-semibold text-neutral-600">Engagement index</div><div className="mt-1 text-3xl font-semibold text-[#B8003F]">{e.index.hasData ? e.index.score : '--'}</div></div>
          <div className="glass-tile p-4"><div className="text-[11px] font-semibold text-neutral-600">Feedback received</div><div className="mt-1 text-3xl font-semibold text-[#B8003F]">{e.items.length}</div></div>
          <div className="glass-tile p-4"><div className="text-[11px] font-semibold text-neutral-600">Open feedback</div><div className="mt-1 text-3xl font-semibold text-amber-600">{open}</div></div>
          <div className="glass-tile p-4"><div className="text-[11px] font-semibold text-neutral-600">Resolved feedback</div><div className="mt-1 text-3xl font-semibold text-emerald-700">{resolved}</div></div>
        </div>
        <div className="grid gap-3 lg:grid-cols-2">
          <section className="glass-tile p-4" aria-labelledby="management-feedback-category">
            <h2 id="management-feedback-category" className="text-sm font-semibold text-neutral-900">Feedback by category</h2>
            <ul className="mt-3 space-y-3">
              {categories.map(({ category, count }) => (
                <li key={category} className="flex items-center gap-3 text-sm">
                  <span className="flex-1 text-neutral-700">{category}</span>
                  <span className="font-semibold tabular-nums text-neutral-900">{count}</span>
                </li>
              ))}
            </ul>
          </section>
          <section className="glass-tile flex flex-col justify-between gap-4 p-4">
            <div>
              <h2 className="text-sm font-semibold text-neutral-900">Organization dashboard</h2>
              <p className="mt-1 text-sm text-neutral-600">Review overall engagement, response, and organization health metrics.</p>
            </div>
            <button type="button" onClick={() => onOpen('Dashboard')} className="w-fit rounded-full bg-[#B8003F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#8F0030]">
              Open overview
            </button>
          </section>
        </div>
        <div className="grid auto-rows-[minmax(150px,auto)] grid-cols-2 gap-3 md:grid-cols-6 lg:grid-cols-12 lg:gap-4">
          {tiles.map((t) => (
            <button key={t.id} type="button" onClick={() => onOpen(t.id)} className={`glass-tile app-tile ${t.ruby ? 'ruby' : ''} ${t.size}`}>
              <span className="flex items-start justify-between"><span className="app-icon">{t.icon}</span><ArrowUpRight size={18} aria-hidden="true" /></span>
              <span className="block"><span className="block text-lg font-semibold tracking-tight">{t.title}</span><span className="mt-0.5 block text-[13px] leading-snug text-neutral-600">{t.desc}</span></span>
            </button>
          ))}
        </div>
      </section>
    );
  }
  return (
    <section aria-label="Everything in DINIG" className="space-y-5">
      <div className="px-1 pt-2">
        <h1 className="page-title text-3xl font-semibold tracking-tight sm:text-4xl">{hello}, {first}</h1>
        <p className="mt-1 text-sm text-neutral-600">{roleLabel}. Here is what needs you today.</p>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {W.map((w) => (
          <button key={w.l} type="button" onClick={() => onOpen(w.go)} className="glass-tile p-4 text-left">
            <span className="flex items-center gap-1.5 text-[11px] font-semibold text-neutral-600">{w.i}{w.l}</span>
            <span className="mt-1 block text-3xl font-semibold tracking-tight text-[#B8003F]">{w.v}</span>
          </button>
        ))}
      </div>
      <div className="glass-tile p-4">
        <div className="text-sm font-semibold text-neutral-900">Recent activity</div>
        <ul className="mt-2 space-y-1.5 text-xs text-neutral-700">{recent.map((r) => <li key={r.k} className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#B8003F]" /><span className="min-w-0 flex-1 truncate">{r.t}</span><span className="shrink-0 text-neutral-400">{new Date(r.d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span></li>)}{!recent.length && <li className="text-neutral-500">Nothing yet. Start with a Lakad-Usap or a weekly goal.</li>}</ul>
      </div>
      <div className="grid auto-rows-[minmax(150px,auto)] grid-cols-2 gap-3 md:grid-cols-6 lg:grid-cols-12 lg:gap-4">
        {tiles.map((t) => (
          <button key={t.id} type="button" onClick={() => onOpen(t.id)} className={`glass-tile app-tile ${t.ruby ? 'ruby' : ''} ${t.size}`}>
            <span className="flex items-start justify-between">
              <span className="app-icon">{t.icon}</span>
              <ArrowUpRight size={18} className={t.ruby ? 'text-white/80' : 'text-neutral-500'} aria-hidden="true" />
            </span>
            <span className="block">
              <span className="block text-lg font-semibold tracking-tight">{t.title}</span>
              <span className={`mt-0.5 block text-[13px] leading-snug ${t.ruby ? 'text-white/85' : 'text-neutral-600'}`}>{t.desc}</span>
              {t.meta && <span className={`mt-2 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${t.ruby ? 'bg-white/85 text-[#4A0019]' : 'bg-[#B8003F]/10 text-[#B8003F]'}`}>{t.meta}</span>}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
