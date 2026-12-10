import { AlertTriangle, ArrowRight, CalendarClock, Inbox, ShieldAlert } from 'lucide-react';
import type { Role } from '@/data/dinig';
import { PRIMARY, GHOST } from '@/data/engage';
import { Panel } from '@/components/insights/Kit';
import { PageHead } from '@/components/insights/Viz';
import { RESPONSE_TARGET_H, feedbackState, useEngagement, useManagementSummary } from '@/lib/engagement';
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
  const pending = e.items.filter((s) => s.status !== 'Resolved');
  const states = e.items.map((s) => ({ s, f: feedbackState(s, e.replies) }));
  const esc = states.filter((x) => x.f.escalated);
  const hrs = states.map((x) => x.f.responseHours).filter((h): h is number => h != null);
  const avg = hrs.length ? Math.round(hrs.reduce((a, b) => a + b, 0) / hrs.length) : 0;
  const onTime = hrs.length ? Math.round((hrs.filter((h) => h <= RESPONSE_TARGET_H).length / hrs.length) * 100) : 0;
  const noReply = states.filter((x) => !x.f.replied && x.s.status !== 'Resolved');
  const idx = e.index;
  return (
    <div className="space-y-4">
      <PageHead
        title={role === 'Manager' ? 'HR Manager & Supervisor' : 'HR Coordinator workspace'}
        sub={role === 'Manager'
          ? 'Oversee HR operations, assignments, and team-wide outcomes.'
          : `Hello ${name.split(' ')[0]}. Focus on your assigned employee cases and day-to-day HR workflows.`}
      />
      {!e.live && <p className="rounded-lg bg-white/70 px-3 py-1.5 text-xs text-neutral-700">Sample data. Connect Supabase to see live numbers.</p>}
      <div className="grid gap-3 lg:grid-cols-4">
        <div className="glass-tile ruby p-5 lg:col-span-2">
          <div className="text-[11px] font-semibold text-white/80">Remote Engagement Index</div>
          <div className="mt-1 text-5xl font-semibold tracking-tight text-white">{idx.hasData ? idx.score : '--'}<span className="text-xl text-white/70">/100</span></div>
          <ul className="mt-3 space-y-1 text-[11px] text-white/90">{idx.parts.map((p) => <li key={p.key} className="flex justify-between gap-2"><span>{p.label} ({Math.round(p.weight * 100)}%)</span><b>{p.pct == null ? 'no data' : `${p.pct}%`}</b></li>)}</ul>
          <p className="mt-2 text-[10px] text-white/70">Output signals only. Online time is never counted.</p>
        </div>
        <Kpi l="Avg response time" v={`${avg}h`} s={`${onTime}% within ${RESPONSE_TARGET_H}h target`} />
        <Kpi l={role === 'Manager' ? 'Open HR cases' : 'Pending concerns'} v={String(pending.length)} s={`${noReply.length} with no reply yet`} c="#F59E0B" />
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <Panel title={role === 'Manager' ? 'HR oversight' : 'My action list'} hint={role === 'Manager' ? 'Review team-wide priorities' : 'Start with your assigned work'}>
          <ul className="space-y-1.5 text-sm">
            <li className="flex items-center gap-2"><Inbox size={14} className="text-[#B8003F]" /><span className="flex-1"><b>{noReply.length}</b> suggestion{noReply.length === 1 ? '' : 's'} waiting for a reply</span><button className={GHOST} onClick={() => onGo({ tab: 'Suggestion Inbox' })}>Open</button></li>
            <li className="flex items-center gap-2"><CalendarClock size={14} className="text-[#B8003F]" /><span className="flex-1"><b>{e.inv.filter((i) => i.status === 'Pending').length}</b> Lakad-Usap invite(s) pending</span><button className={GHOST} onClick={() => onGo({ tab: 'Connect' })}>Schedule</button></li>
            <li className="flex items-center gap-2"><AlertTriangle size={14} className="text-amber-600" /><span className="flex-1"><b>{e.missed.length}</b> teammate(s) with unmet weekly goals</span><button className={GHOST} onClick={() => onGo({ tab: 'Connect' })}>Review</button></li>
            <li className="flex items-center gap-2"><ShieldAlert size={14} className="text-rose-600" /><span className="flex-1"><b>{esc.length}</b> concern(s) will go or went to Management</span></li>
          </ul>
          {role === 'Manager'
            ? <button className={`${PRIMARY} mt-3`} onClick={() => onGo({ tab: 'Reports' })}>Generate report <ArrowRight size={12} /></button>
            : <button className={`${PRIMARY} mt-3`} onClick={() => onGo({ tab: 'Grievances' })}>Open assigned grievances <ArrowRight size={12} /></button>}
        </Panel>
        <Panel title="Response time tracker" hint={`Target: reply within ${RESPONSE_TARGET_H} hours`}>
          <ul className="space-y-1.5">{states.filter((x) => x.s.status !== 'Resolved').slice(0, 5).map(({ s, f }) => (
            <li key={s.id} className="flex items-center gap-2 text-xs"><span className={`h-2 w-2 rounded-full ${f.replied ? 'bg-emerald-500' : f.ageDays * 24 > RESPONSE_TARGET_H ? 'bg-rose-500' : 'bg-amber-500'}`} /><span className="min-w-0 flex-1 truncate">{s.content}</span><b className="tabular-nums">{f.replied ? `${Math.round(f.responseHours || 0)}h` : `${Math.floor(f.ageDays * 24)}h waiting`}</b></li>
          ))}{!pending.length && <li className="text-sm text-neutral-500">No pending concerns.</li>}</ul>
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
        <Kpi l="Escalated" v={summary ? String(summary.escalated_total) : '—'} c="#F59E0B" />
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
        <Panel title="Aggregate concern themes" hint="Counted on the server; individual content is never returned">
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
