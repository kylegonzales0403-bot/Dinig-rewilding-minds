import { AlertTriangle, ArrowRight, CalendarClock, Inbox, ShieldAlert } from 'lucide-react';
import type { Role } from '@/data/dinig';
import { PRIMARY, GHOST } from '@/data/engage';
import { Panel } from '@/components/insights/Kit';
import { PageHead } from '@/components/insights/Viz';
import { OVERDUE_DAYS, RESPONSE_TARGET_H, feedbackState, useEngagement, useManagementSummary } from '@/lib/engagement';
import type { Go } from '@/components/HomeDashboard';

const Kpi = ({ l, v, s, c = '#B8003F' }: { l: string; v: string; s?: string; c?: string }) => (
  <div className="glass-tile p-4"><div className="text-[11px] font-semibold text-neutral-600">{l}</div><div className="mt-1 text-3xl font-semibold tracking-tight" style={{ color: c }}>{v}</div>{s && <div className="mt-0.5 text-[11px] text-neutral-500">{s}</div>}</div>
);
const Bar = ({ l, n, max, c }: { l: string; n: number; max: number; c: string }) => (
  <li className="flex items-center gap-2 text-xs"><span className="w-40 shrink-0 truncate text-neutral-700">{l}</span><span className="h-2 flex-1 overflow-hidden rounded-full bg-neutral-200"><i className="block h-full rounded-full" style={{ width: `${max ? (n / max) * 100 : 0}%`, background: c }} /></span><b className="w-6 text-right tabular-nums">{n}</b></li>
);

/** Role-specific dashboards: HR manages workflows; Management sees aggregate outcomes only. */
function HrRoleDashboard({ name, role, onGo }: { name: string; role: 'Coordinator' | 'Manager'; onGo: (g: Go) => void }) {
  const e = useEngagement(role);
  const metricsReady = e.live && !e.loading && !e.error;
  const pending = e.items.filter((s) => s.status !== 'Resolved');
  const states = e.items.map((s) => ({ s, f: feedbackState(s, e.replies) }));
  const overdue = states.filter((x) => x.f.overdue);
  const hrs = states.map((x) => x.f.responseHours).filter((h): h is number => h != null);
  const avg = hrs.length ? Math.round(hrs.reduce((a, b) => a + b, 0) / hrs.length) : null;
  const onTime = hrs.length ? Math.round((hrs.filter((h) => h <= RESPONSE_TARGET_H).length / hrs.length) * 100) : null;
  const noReply = states.filter((x) => !x.f.replied && x.s.status !== 'Resolved');
  return (
    <div className="space-y-4">
      <PageHead
        title={role === 'Manager' ? 'HR Manager & Supervisor' : 'HR Coordinator workspace'}
        sub={role === 'Manager'
          ? 'Full HR operations with team-wide workload and outcome visibility.'
          : `Hello ${name.split(' ')[0]}. Here are the HR actions that need you today.`}
      />
      {!e.live && <p role="status" className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">Live feedback analytics are unavailable until Supabase is connected. Demo records are withheld from these metrics.</p>}
      {e.error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-800">{e.error}</p>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi l={role === 'Manager' ? 'Open HR cases' : 'Pending concerns'} v={metricsReady ? String(pending.length) : '—'} s={metricsReady ? `${noReply.length} with no reply yet` : 'Live feedback data unavailable'} c="#F59E0B" />
        <Kpi l={`Overdue follow-ups (${OVERDUE_DAYS}+ days)`} v={metricsReady ? String(overdue.length) : '—'} s="Unresolved age-based count; not proof of automated escalation" c="#F59E0B" />
        <Kpi l="Average first response" v={metricsReady && avg != null ? `${avg}h` : '—'} s={metricsReady ? `${hrs.length} feedback items with a reply` : 'Live feedback data unavailable'} />
        <Kpi l={`Replies within ${RESPONSE_TARGET_H} hours`} v={metricsReady && onTime != null ? `${onTime}%` : '—'} s="Among feedback items with a first reply" c="#10B981" />
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <Panel title="My action list" hint="Do these first">
          <ul className="space-y-1.5 text-sm">
            <li className="flex items-center gap-2"><Inbox size={14} className="text-[#B8003F]" /><span className="flex-1"><b>{metricsReady ? noReply.length : '—'}</b> suggestion{noReply.length === 1 ? '' : 's'} waiting for a reply</span><button className={GHOST} onClick={() => onGo({ tab: 'Suggestion Inbox' })}>Open</button></li>
            <li className="flex items-center gap-2"><CalendarClock size={14} className="text-[#B8003F]" /><span className="flex-1"><b>{e.inv.filter((i) => i.status === 'Pending').length}</b> Lakad-Usap invite(s) pending</span><button className={GHOST} onClick={() => onGo({ tab: 'Connect' })}>Schedule</button></li>
            <li className="flex items-center gap-2"><AlertTriangle size={14} className="text-amber-600" /><span className="flex-1"><b>{e.missed.length}</b> teammate(s) with unmet weekly goals</span><button className={GHOST} onClick={() => onGo({ tab: 'Connect' })}>Review</button></li>
            <li className="flex items-center gap-2"><ShieldAlert size={14} className="text-rose-600" /><span className="flex-1"><b>{metricsReady ? overdue.length : '—'}</b> unresolved concern(s) overdue by {OVERDUE_DAYS}+ days</span></li>
          </ul>
          <button className={`${PRIMARY} mt-3`} onClick={() => onGo({ tab: 'Reports' })}>Generate report <ArrowRight size={12} /></button>
        </Panel>
        <Panel title="Response time tracker" hint={`Target: reply within ${RESPONSE_TARGET_H} hours`}>
          <ul className="space-y-1.5">{metricsReady && states.filter((x) => x.s.status !== 'Resolved').slice(0, 5).map(({ s, f }) => (
            <li key={s.id} className="flex items-center gap-2 text-xs"><span className={`h-2 w-2 rounded-full ${f.replied ? 'bg-emerald-500' : f.ageDays * 24 > RESPONSE_TARGET_H ? 'bg-rose-500' : 'bg-amber-500'}`} /><span className="min-w-0 flex-1 truncate">{s.content}</span><b className="tabular-nums">{f.replied ? `${Math.round(f.responseHours || 0)}h` : `${Math.floor(f.ageDays * 24)}h waiting`}</b></li>
          ))}{metricsReady && !pending.length && <li className="text-sm text-neutral-500">No pending concerns.</li>}{!metricsReady && <li className="text-sm text-neutral-500">Live feedback data is unavailable.</li>}</ul>
        </Panel>
      </div>
    </div>
  );
}

function ManagementDashboard() {
  const { summary, loading, error } = useManagementSummary(true);
  const categories = Object.entries(summary?.category_counts ?? {}).sort((a, b) => b[1] - a[1]);
  const themes = Object.entries(summary?.theme_counts ?? {}).sort((a, b) => b[1] - a[1]);
  const responseRate = summary?.response_count
    ? Math.round((summary.response_within_target / summary.response_count) * 100)
    : null;

  return (
    <div className="space-y-4">
      <PageHead
        title="Organization-wide overview"
        sub="Aggregate outcomes only. Individual submissions, employee records, and HR action queues are not available in this role."
      />
      {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">{error}</p>}
      {loading && <p role="status" className="text-sm text-neutral-500">Loading organization-level metrics…</p>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi l="Feedback received" v={summary ? String(summary.feedback_total) : '—'} />
        <Kpi l="Open feedback" v={summary ? String(summary.open_total) : '—'} c="#F59E0B" />
        <Kpi l="Resolved" v={summary ? String(summary.resolved_total) : '—'} c="#10B981" />
        <Kpi l={`Overdue (${OVERDUE_DAYS}+ days)`} v={summary ? String(summary.overdue_total) : '—'} s="Unresolved by age; not proof of automated escalation" c="#F59E0B" />
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <Panel title="Feedback by category" hint="Organization-wide counts; no submission text or identities">
          <ul className="space-y-2">
            {categories.map(([category, count]) => (
              <Bar key={category} l={category} n={count} max={Math.max(...categories.map(([, value]) => value), 1)} c="#B8003F" />
            ))}
            {!categories.length && <li className="text-sm text-neutral-500">{summary ? 'No feedback has been submitted.' : 'Aggregate metrics are unavailable.'}</li>}
          </ul>
        </Panel>
        <Panel title="Suggested concern themes" hint="Keyword-based categories; these are not verified causes. Individual content is never returned.">
          <ul className="space-y-2">
            {themes.map(([theme, count]) => (
              <Bar key={theme} l={theme} n={count} max={Math.max(...themes.map(([, value]) => value), 1)} c="#8B5CF6" />
            ))}
            {!themes.length && <li className="text-sm text-neutral-500">{summary ? 'No concern themes to report.' : 'Aggregate metrics are unavailable.'}</li>}
          </ul>
        </Panel>
        <Panel className="lg:col-span-2" title="Response and participation" hint="Organization-wide totals">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Kpi l="Average first response" v={summary?.average_response_hours == null ? '—' : `${summary.average_response_hours}h`} />
            <Kpi l="Responses within 48 hours" v={responseRate == null ? '—' : `${responseRate}%`} c="#10B981" />
            <Kpi l="Weekly goals completed" v={summary ? `${summary.weekly_goals_done}/${summary.weekly_goals_total}` : '—'} />
            <Kpi l="Lakad-Usap completed" v={summary ? `${summary.invites_done}/${summary.invites_total}` : '—'} />
          </div>
        </Panel>
      </div>
    </div>
  );
}

export default function RoleDashboard(props: { name: string; role: Role; onGo: (g: Go) => void }) {
  return props.role === 'Management'
    ? <ManagementDashboard />
    : props.role === 'Coordinator' || props.role === 'Manager'
      ? <HrRoleDashboard {...props} role={props.role} />
      : null;
}
