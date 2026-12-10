import type { ReactNode } from 'react';
import { ArrowUpRight, CalendarCheck, Footprints, Gauge, Inbox } from 'lucide-react';
import type { Role } from '@/data/dinig';
import { useEngagement, feedbackState, useManagementSummary } from '@/lib/engagement';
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

function TileGrid({ tiles, onOpen }: { tiles: LauncherTile[]; onOpen: (id: string) => void }) {
  return (
    <div className="grid auto-rows-[minmax(150px,auto)] grid-cols-2 gap-3 md:grid-cols-6 lg:grid-cols-12 lg:gap-4">
      {tiles.map((tile) => (
        <button key={tile.id} type="button" onClick={() => onOpen(tile.id)} className={`glass-tile app-tile ${tile.ruby ? 'ruby' : ''} ${tile.size}`}>
          <span className="flex items-start justify-between">
            <span className="app-icon">{tile.icon}</span>
            <ArrowUpRight size={18} className={tile.ruby ? 'text-white/80' : 'text-neutral-500'} aria-hidden="true" />
          </span>
          <span className="block">
            <span className="block text-lg font-semibold tracking-tight">{tile.title}</span>
            <span className={`mt-0.5 block text-[13px] leading-snug ${tile.ruby ? 'text-white/85' : 'text-neutral-600'}`}>{tile.desc}</span>
            {tile.meta && <span className={`mt-2 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${tile.ruby ? 'bg-white/85 text-[#4A0019]' : 'bg-[#B8003F]/10 text-[#B8003F]'}`}>{tile.meta}</span>}
          </span>
        </button>
      ))}
    </div>
  );
}

function EmployeeLauncher({ name, tiles, onOpen }: { name: string; tiles: LauncherTile[]; onOpen: (id: string) => void }) {
  const h = new Date().getHours();
  const hello = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  return (
    <section aria-label="Employee home" className="space-y-5">
      <div className="px-1 pt-2">
        <h1 className="page-title text-3xl font-semibold tracking-tight sm:text-4xl">{hello}, {name.split(' ')[0] || name}</h1>
        <p className="mt-1 text-sm text-neutral-600">Your employee space: personal updates, your file, and confidential support.</p>
      </div>
      <div className="glass-tile flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-neutral-900">Your private employee dashboard</h2>
          <p className="mt-1 text-sm text-neutral-600">Check HR updates and open your employee file or grievance cases.</p>
        </div>
        <button type="button" onClick={() => onOpen('Dashboard')} className="w-fit rounded-full bg-[#B8003F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#8F0030]">Open dashboard</button>
      </div>
      <TileGrid tiles={tiles} onOpen={onOpen} />
    </section>
  );
}

function ManagementLauncher({ roleLabel, tiles, onOpen }: { roleLabel: string; tiles: LauncherTile[]; onOpen: (id: string) => void }) {
  const { summary, loading, error } = useManagementSummary(true);
  const categories = Object.entries(summary?.category_counts ?? {}).sort((a, b) => b[1] - a[1]);

  return (
    <section aria-label="Organization overview" className="space-y-5">
      <div className="px-1 pt-2">
        <h1 className="page-title text-3xl font-semibold tracking-tight sm:text-4xl">Organization overview</h1>
        <p className="mt-1 text-sm text-neutral-600">{roleLabel}. Aggregate outcomes only.</p>
      </div>
      <p className="rounded-xl border border-white/50 bg-white/70 p-3 text-sm text-neutral-700">
        Individual feedback, employee names, employee files, and HR action queues are not included in this view.
      </p>
      {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">{error}</p>}
      {loading && <p role="status" className="text-sm text-neutral-500">Loading organization-level metrics…</p>}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="glass-tile p-4"><div className="text-[11px] font-semibold text-neutral-600">Feedback received</div><div className="mt-1 text-3xl font-semibold text-[#B8003F]">{summary?.feedback_total ?? '—'}</div></div>
        <div className="glass-tile p-4"><div className="text-[11px] font-semibold text-neutral-600">Open feedback</div><div className="mt-1 text-3xl font-semibold text-amber-600">{summary?.open_total ?? '—'}</div></div>
        <div className="glass-tile p-4"><div className="text-[11px] font-semibold text-neutral-600">Resolved feedback</div><div className="mt-1 text-3xl font-semibold text-emerald-700">{summary?.resolved_total ?? '—'}</div></div>
        <div className="glass-tile p-4"><div className="text-[11px] font-semibold text-neutral-600">Escalated</div><div className="mt-1 text-3xl font-semibold text-amber-600">{summary?.escalated_total ?? '—'}</div></div>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <section className="glass-tile p-4" aria-labelledby="management-feedback-category">
          <h2 id="management-feedback-category" className="text-sm font-semibold text-neutral-900">Feedback by category</h2>
          <ul className="mt-3 space-y-3">
            {categories.map(([category, count]) => (
              <li key={category} className="flex items-center gap-3 text-sm">
                <span className="flex-1 text-neutral-700">{category}</span>
                <span className="font-semibold tabular-nums text-neutral-900">{count}</span>
              </li>
            ))}
            {!categories.length && <li className="text-sm text-neutral-500">{summary ? 'No feedback has been submitted.' : 'Aggregate metrics are unavailable.'}</li>}
          </ul>
        </section>
        <section className="glass-tile flex flex-col justify-between gap-4 p-4">
          <div>
            <h2 className="text-sm font-semibold text-neutral-900">Organization dashboard</h2>
            <p className="mt-1 text-sm text-neutral-600">Review response times, participation, and aggregate outcomes.</p>
          </div>
          <button type="button" onClick={() => onOpen('Dashboard')} className="w-fit rounded-full bg-[#B8003F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#8F0030]">
            Open overview
          </button>
        </section>
      </div>
      <TileGrid tiles={tiles} onOpen={onOpen} />
    </section>
  );
}

function HrLauncher({ name, roleLabel, role, tiles, onOpen }: { name: string; roleLabel: string; role: 'Coordinator' | 'Manager'; tiles: LauncherTile[]; onOpen: (id: string) => void }) {
  const e = useEngagement(role);
  const waiting = e.items.filter((item) => item.status !== 'Resolved' && !feedbackState(item, e.replies).replied).length;
  const myGoals = e.goals.filter((goal) => goal.author_name === name && goal.week_start === weekStart());
  const lakad = e.inv.filter((invite) => invite.status === 'Pending' && invite.to_name === name).length;
  const recent = [
    ...e.items.slice(0, 3).map((item) => ({ id: item.id, text: `New ${item.category.toLowerCase()}: ${item.content}`, date: item.created_at })),
    ...e.inv.slice(0, 2).map((invite) => ({ id: invite.id, text: `Lakad-Usap ${invite.from_name} → ${invite.to_name} (${invite.status})`, date: invite.created_at })),
  ].sort((a, b) => +new Date(b.date) - +new Date(a.date)).slice(0, 4);
  const metrics = [
    { icon: <Inbox size={16} />, label: 'Suggestions to answer', value: String(waiting), destination: 'Suggestion Inbox' },
    { icon: <CalendarCheck size={16} />, label: 'My goals this week', value: `${myGoals.filter((goal) => goal.done).length}/${myGoals.length}`, destination: 'Connect' },
    { icon: <Footprints size={16} />, label: 'Lakad-Usap invites', value: String(lakad), destination: 'Connect' },
    { icon: <Gauge size={16} />, label: 'Engagement index', value: e.index.hasData ? String(e.index.score) : '--', destination: 'Dashboard' },
  ];
  const h = new Date().getHours();
  const hello = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <section aria-label={role === 'Manager' ? 'HR Manager home' : 'HR Coordinator home'} className="space-y-5">
      <div className="px-1 pt-2">
        <h1 className="page-title text-3xl font-semibold tracking-tight sm:text-4xl">{hello}, {name.split(' ')[0] || name}</h1>
        <p className="mt-1 text-sm text-neutral-600">{role === 'Manager'
          ? `${roleLabel}. Review team-wide HR operations and oversight.`
          : `${roleLabel}. Focus on your assigned cases and daily employee support.`}</p>
      </div>
      <div className="glass-tile flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-neutral-900">{role === 'Manager' ? 'Manager oversight' : 'Coordinator work queue'}</h2>
          <p className="mt-1 text-sm text-neutral-600">{role === 'Manager'
            ? 'Assign grievances, review outcomes, and access operational reports.'
            : 'Continue with grievances assigned to you and your day-to-day HR work.'}</p>
        </div>
        <button type="button" onClick={() => onOpen(role === 'Manager' ? 'Reports' : 'Grievances')} className="w-fit rounded-full bg-[#B8003F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#8F0030]">
          {role === 'Manager' ? 'Open reports' : 'Open assigned grievances'}
        </button>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {metrics.map((metric) => (
          <button key={metric.label} type="button" onClick={() => onOpen(metric.destination)} className="glass-tile p-4 text-left">
            <span className="flex items-center gap-1.5 text-[11px] font-semibold text-neutral-600">{metric.icon}{metric.label}</span>
            <span className="mt-1 block text-3xl font-semibold tracking-tight text-[#B8003F]">{metric.value}</span>
          </button>
        ))}
      </div>
      <div className="glass-tile p-4">
        <div className="text-sm font-semibold text-neutral-900">Recent HR activity</div>
        <ul className="mt-2 space-y-1.5 text-xs text-neutral-700">
          {recent.map((item) => <li key={item.id} className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#B8003F]" /><span className="min-w-0 flex-1 truncate">{item.text}</span><span className="shrink-0 text-neutral-400">{new Date(item.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span></li>)}
          {!recent.length && <li className="text-neutral-500">No recent HR activity.</li>}
        </ul>
      </div>
      <TileGrid tiles={tiles} onOpen={onOpen} />
    </section>
  );
}

export default function Launcher(props: { name: string; roleLabel: string; role: Role; tiles: LauncherTile[]; onOpen: (id: string) => void }) {
  if (props.role === 'Management') return <ManagementLauncher roleLabel={props.roleLabel} tiles={props.tiles} onOpen={props.onOpen} />;
  if (props.role === 'Employee') return <EmployeeLauncher name={props.name} tiles={props.tiles} onOpen={props.onOpen} />;
  return <HrLauncher {...props} role={props.role} />;
}
