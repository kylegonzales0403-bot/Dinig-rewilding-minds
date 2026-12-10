import type { ReactNode } from 'react';
import { ArrowRight, ArrowUpRight, BarChart3, CalendarCheck, Footprints, Gauge, Inbox, ShieldCheck } from 'lucide-react';
import type { Role } from '@/data/dinig';
import { OVERDUE_DAYS, useEngagement, feedbackState, useManagementSummary } from '@/lib/engagement';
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

function LauncherHero({
  tone,
  kicker,
  title,
  description,
  asideTitle,
  asideDescription,
  primaryAction,
  secondaryAction,
}: {
  tone: 'employee' | 'coordinator' | 'manager' | 'management';
  kicker: string;
  title: string;
  description: string;
  asideTitle: string;
  asideDescription: string;
  primaryAction: { label: string; onClick: () => void };
  secondaryAction?: { label: string; onClick: () => void };
}) {
  return (
    <div className={`launcher-hero launcher-hero-${tone}`}>
      <div className="launcher-hero-copy">
        <p className="launcher-kicker">
          <span className="launcher-kicker-icon" aria-hidden="true">
            {tone === 'management' ? <BarChart3 size={15} /> : <ShieldCheck size={15} />}
          </span>
          {kicker}
        </p>
        <h1 className="launcher-title">{title}</h1>
        <p className="launcher-description">{description}</p>
        <div className="launcher-hero-actions">
          <button type="button" className="launcher-action-primary" onClick={primaryAction.onClick}>
            {primaryAction.label}<ArrowRight size={15} aria-hidden="true" />
          </button>
          {secondaryAction && (
            <button type="button" className="launcher-action-secondary" onClick={secondaryAction.onClick}>
              {secondaryAction.label}
            </button>
          )}
        </div>
      </div>
      <aside className="launcher-context">
        <span className="launcher-context-icon" aria-hidden="true">
          {tone === 'management' ? <BarChart3 size={18} /> : <ShieldCheck size={18} />}
        </span>
        <div>
          <h2>{asideTitle}</h2>
          <p>{asideDescription}</p>
        </div>
      </aside>
    </div>
  );
}

function TileGrid({ tiles, onOpen }: { tiles: LauncherTile[]; onOpen: (id: string) => void }) {
  return (
    <section aria-labelledby="launcher-spaces-title" className="space-y-3">
      <div className="launcher-section-heading">
        <div>
          <h2 id="launcher-spaces-title">Your spaces</h2>
          <p>Go straight to the tools you use most.</p>
        </div>
      </div>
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
    </section>
  );
}

function EmployeeLauncher({ name, tiles, onOpen }: { name: string; tiles: LauncherTile[]; onOpen: (id: string) => void }) {
  return (
    <section aria-label="Employee home" className="space-y-6">
      <LauncherHero
        tone="employee"
        kicker="Employee workspace"
        title={`Welcome back, ${name.split(' ')[0] || name}`}
        description="Your personal updates, employee file, and confidential support—together in one private space."
        asideTitle="Your information stays personal"
        asideDescription="Your dashboard focuses on your own employee information and private case updates."
        primaryAction={{ label: 'Open my dashboard', onClick: () => onOpen('Dashboard') }}
        secondaryAction={{ label: 'View grievances', onClick: () => onOpen('Grievances') }}
      />
      <TileGrid tiles={tiles} onOpen={onOpen} />
    </section>
  );
}

function ManagementLauncher({ roleLabel, tiles, onOpen }: { roleLabel: string; tiles: LauncherTile[]; onOpen: (id: string) => void }) {
  const { summary, loading, error } = useManagementSummary(true);
  const categories = Object.entries(summary?.category_counts ?? {}).sort((a, b) => b[1] - a[1]);

  return (
    <section aria-label="Organization overview" className="space-y-6">
      <LauncherHero
        tone="management"
        kicker="Leadership overview"
        title="Organization pulse"
        description={`${roleLabel}. Track organization-wide response and engagement outcomes at a glance.`}
        asideTitle="Aggregate view only"
        asideDescription="Individual submissions, employee names, and HR case queues are not shown here."
        primaryAction={{ label: 'Open full overview', onClick: () => onOpen('Dashboard') }}
      />
      {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">{error}</p>}
      {loading && <p role="status" className="text-sm text-neutral-500">Loading organization-level metrics…</p>}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="launcher-stat"><div className="launcher-stat-label">Feedback received</div><div className="launcher-stat-value text-[#7A0A2E]">{summary?.feedback_total ?? '—'}</div><div className="launcher-stat-note">All-time submissions</div></div>
        <div className="launcher-stat"><div className="launcher-stat-label">Open feedback</div><div className="launcher-stat-value text-amber-700">{summary?.open_total ?? '—'}</div><div className="launcher-stat-note">Needs follow-up</div></div>
        <div className="launcher-stat"><div className="launcher-stat-label">Resolved</div><div className="launcher-stat-value text-emerald-700">{summary?.resolved_total ?? '—'}</div><div className="launcher-stat-note">Closed by HR</div></div>
        <div className="launcher-stat"><div className="launcher-stat-label">Overdue follow-ups</div><div className="launcher-stat-value text-amber-700">{summary?.overdue_total ?? '—'}</div><div className="launcher-stat-note">Unresolved for {OVERDUE_DAYS}+ days; not proof of automated escalation</div></div>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <section className="glass-tile p-5 sm:p-6" aria-labelledby="management-feedback-category">
          <div className="launcher-panel-heading">
            <div><h2 id="management-feedback-category">Feedback by category</h2><p>Organization-wide counts</p></div>
          </div>
          <ul className="mt-4 space-y-3">
            {categories.map(([category, count]) => (
              <li key={category} className="launcher-category-row">
                <span>{category}</span>
                <span>{count}</span>
              </li>
            ))}
            {!categories.length && <li className="py-3 text-sm text-neutral-500">{summary ? 'No feedback has been submitted.' : 'Aggregate metrics are unavailable.'}</li>}
          </ul>
        </section>
        <section className="launcher-insight-card">
          <span className="launcher-insight-icon" aria-hidden="true"><BarChart3 size={20} /></span>
          <div><h2>Make the next decision with context</h2><p>Review response times, participation, and aggregate outcomes in the full organization dashboard.</p></div>
          <button type="button" onClick={() => onOpen('Dashboard')} className="launcher-insight-link">Explore overview <ArrowRight size={15} aria-hidden="true" /></button>
        </section>
      </div>
      <TileGrid tiles={tiles} onOpen={onOpen} />
    </section>
  );
}

function HrLauncher({ name, roleLabel, role, tiles, onOpen }: { name: string; roleLabel: string; role: 'Coordinator' | 'Manager'; tiles: LauncherTile[]; onOpen: (id: string) => void }) {
  const e = useEngagement(role);
  const feedbackReady = e.live && !e.loading && !e.error;
  const waiting = feedbackReady ? e.items.filter((item) => item.status !== 'Resolved' && !feedbackState(item, e.replies).replied).length : null;
  const overdue = feedbackReady ? e.items.filter((item) => feedbackState(item, e.replies).overdue).length : null;
  const myGoals = e.goals.filter((goal) => goal.author_name === name && goal.week_start === weekStart());
  const lakad = e.inv.filter((invite) => invite.status === 'Pending' && invite.to_name === name).length;
  const recent = [
    ...(feedbackReady ? e.items.slice(0, 3).map((item) => ({ id: item.id, text: `New ${item.category.toLowerCase()}: ${item.content}`, date: item.created_at })) : []),
    ...(e.sourceModes.invitations === 'cloud' && !e.loading && !e.error
      ? e.inv.slice(0, 2).map((invite) => ({ id: invite.id, text: `Lakad-Usap ${invite.from_name} → ${invite.to_name} (${invite.status})`, date: invite.created_at }))
      : []),
  ].sort((a, b) => +new Date(b.date) - +new Date(a.date)).slice(0, 4);
  const metrics = [
    { icon: <Inbox size={16} />, label: 'Suggestions to answer', value: waiting == null ? '—' : String(waiting), destination: 'Suggestion Inbox' },
    { icon: <CalendarCheck size={16} />, label: 'My goals this week', value: `${myGoals.filter((goal) => goal.done).length}/${myGoals.length}`, destination: 'Connect' },
    { icon: <Footprints size={16} />, label: 'Lakad-Usap invites', value: String(lakad), destination: 'Connect' },
    { icon: <Gauge size={16} />, label: 'Overdue follow-ups', value: overdue == null ? '—' : String(overdue), destination: 'Dashboard' },
  ];
  const isManager = role === 'Manager';

  return (
    <section aria-label="HR home" className="space-y-6">
      <LauncherHero
        tone={isManager ? 'manager' : 'coordinator'}
        kicker={`${roleLabel} · ${isManager ? 'Oversight' : 'Case coordination'}`}
        title={isManager ? 'Lead the HR response' : `Welcome, ${name.split(' ')[0] || name}`}
        description={isManager
          ? 'Oversee case progress, team response, and the work that turns employee voice into action.'
          : 'Coordinate employee support, follow assigned cases, and keep each response moving.'}
        asideTitle={isManager ? 'Manager overview' : 'Coordinator workspace'}
        asideDescription={isManager
          ? 'Review team-wide priorities and open the tools for oversight and assignment.'
          : 'Focus on employee support and follow-through; manager-only controls stay separate.'}
        primaryAction={{ label: 'Open HR dashboard', onClick: () => onOpen('Dashboard') }}
        secondaryAction={isManager
          ? { label: 'Review reports', onClick: () => onOpen('Reports') }
          : { label: 'Open suggestion inbox', onClick: () => onOpen('Suggestion Inbox') }}
      />
      <section aria-labelledby="hr-signals-title" className="space-y-3">
        <div className="launcher-section-heading">
          <div><h2 id="hr-signals-title">Today’s signals</h2><p>A quick view of your current HR workload.</p></div>
        </div>
        {!feedbackReady && (
          <p role="status" className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
            Live feedback signals are unavailable; demo submissions are excluded.
          </p>
        )}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {metrics.map((metric) => (
          <button key={metric.label} type="button" onClick={() => onOpen(metric.destination)} className="launcher-stat launcher-stat-button text-left">
            <span className="launcher-stat-icon" aria-hidden="true">{metric.icon}</span>
            <span className="launcher-stat-label">{metric.label}</span>
            <span className="launcher-stat-value text-[#7A0A2E]">{metric.value}</span>
            <span className="launcher-stat-link">View details <ArrowRight size={13} aria-hidden="true" /></span>
          </button>
        ))}
        </div>
      </section>
      <section className="glass-tile p-5 sm:p-6" aria-labelledby="hr-activity-title">
        <div className="launcher-panel-heading">
          <div><h2 id="hr-activity-title">Recent HR activity</h2><p>Latest live employee voice and connection activity</p></div>
          <span className="launcher-activity-count">{recent.length} recent</span>
        </div>
        {recent.length ? (
          <ul className="launcher-activity-list mt-3">
            {recent.map((item) => (
              <li key={item.id} className="launcher-activity-item">
                <span className="launcher-activity-dot" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate">{item.text}</span>
                <time className="shrink-0" dateTime={item.date}>{new Date(item.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</time>
              </li>
            ))}
          </ul>
        ) : <p className="py-5 text-sm text-neutral-500">No recent HR activity yet. New activity will appear here.</p>}
      </section>
      <TileGrid tiles={tiles} onOpen={onOpen} />
    </section>
  );
}

export default function Launcher(props: { name: string; roleLabel: string; role: Role; tiles: LauncherTile[]; onOpen: (id: string) => void }) {
  if (props.role === 'Management') return <ManagementLauncher roleLabel={props.roleLabel} tiles={props.tiles} onOpen={props.onOpen} />;
  if (props.role === 'Employee') return <EmployeeLauncher name={props.name} tiles={props.tiles} onOpen={props.onOpen} />;
  return <HrLauncher {...props} role={props.role} />;
}
