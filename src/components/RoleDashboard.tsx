import { AlertTriangle, ArrowRight, CalendarClock, Inbox, ShieldAlert } from 'lucide-react';
import type { Role } from '@/data/dinig';
import { PRIMARY, GHOST, isHr } from '@/data/engage';
import { Panel } from '@/components/insights/Kit';
import { PageHead } from '@/components/insights/Viz';
import { RESPONSE_TARGET_H, feedbackState, rootCause, useEngagement } from '@/lib/engagement';
import type { Go } from '@/components/HomeDashboard';

const Kpi = ({ l, v, s, c = '#B8003F' }: { l: string; v: string; s?: string; c?: string }) => (
  <div className="glass-tile p-4"><div className="text-[11px] font-semibold text-neutral-600">{l}</div><div className="mt-1 text-3xl font-semibold tracking-tight" style={{ color: c }}>{v}</div>{s && <div className="mt-0.5 text-[11px] text-neutral-500">{s}</div>}</div>
);
const Bar = ({ l, n, max, c }: { l: string; n: number; max: number; c: string }) => (
  <li className="flex items-center gap-2 text-xs"><span className="w-40 shrink-0 truncate text-neutral-700">{l}</span><span className="h-2 flex-1 overflow-hidden rounded-full bg-neutral-200"><i className="block h-full rounded-full" style={{ width: `${max ? (n / max) * 100 : 0}%`, background: c }} /></span><b className="w-6 text-right tabular-nums">{n}</b></li>
);

/** Role-specific dashboards: HR manages workflows; Management sees aggregate outcomes only. */
export default function RoleDashboard({ name, role, onGo }: { name: string; role: Role; onGo: (g: Go) => void }) {
  const e = useEngagement(role);
  const isManagement = role === 'Management';
  const pending = e.items.filter((s) => s.status !== 'Resolved');
  const states = e.items.map((s) => ({ s, f: feedbackState(s, e.replies) }));
  const esc = states.filter((x) => x.f.escalated);
  const hrs = states.map((x) => x.f.responseHours).filter((h): h is number => h != null);
  const avg = hrs.length ? Math.round(hrs.reduce((a, b) => a + b, 0) / hrs.length) : 0;
  const onTime = hrs.length ? Math.round((hrs.filter((h) => h <= RESPONSE_TARGET_H).length / hrs.length) * 100) : 0;
  const cats = ['Concern', 'Suggestion', 'Opinion', 'Appreciation'].map((c) => ({ c, n: e.items.filter((s) => s.category === c).length }));
  const roots = Object.entries(e.items.filter((s) => s.category === 'Concern').reduce<Record<string, number>>((a, s) => { const k = rootCause(s.content); return { ...a, [k]: (a[k] || 0) + 1 }; }, {})).sort((a, b) => b[1] - a[1]);
  const pos = cats[3].n, neg = cats[0].n, tot = e.items.length || 1;
  const sentiment = Math.round(50 + (50 * (pos - neg)) / tot);
  const riskScore = esc.length * 20 + pending.filter((s) => s.category === 'Concern').length * 8 + (100 - e.index.score) * 0.5;
  const risk = riskScore < 30 ? 'Low' : riskScore < 60 ? 'Medium' : 'High';
  const noReply = states.filter((x) => !x.f.replied && x.s.status !== 'Resolved');
  const idx = e.index;
  const resolved = e.items.filter((s) => s.status === 'Resolved').length;
  return (
    <div className="space-y-4">
      <PageHead
        title={isManagement ? 'Organization-wide overview' : role === 'Manager' ? 'HR Manager & Supervisor' : 'HR Coordinator workspace'}
        sub={isManagement
          ? 'Aggregated engagement and feedback outcomes. Employee-level records and HR workflows are not shown.'
          : role === 'Manager'
            ? 'Full HR operations with team-wide workload and outcome visibility.'
            : `Hello ${name.split(' ')[0]}. Here are the HR actions that need you today.`}
      />
      {!e.live && <p className="rounded-lg bg-white/70 px-3 py-1.5 text-xs text-neutral-700">Sample data. Connect Supabase to see live numbers.</p>}
      <div className="grid gap-3 lg:grid-cols-4">
        <div className="glass-tile ruby p-5 lg:col-span-2">
          <div className="text-[11px] font-semibold text-white/80">Remote Engagement Index</div>
          <div className="mt-1 text-5xl font-semibold tracking-tight text-white">{idx.hasData ? idx.score : '--'}<span className="text-xl text-white/70">/100</span></div>
          <ul className="mt-3 space-y-1 text-[11px] text-white/90">{idx.parts.map((p) => <li key={p.key} className="flex justify-between gap-2"><span>{p.label} ({Math.round(p.weight * 100)}%)</span><b>{p.pct == null ? 'no data' : `${p.pct}%`}</b></li>)}</ul>
          <p className="mt-2 text-[10px] text-white/70">Output signals only. Online time is never counted.</p>
        </div>
        {isManagement ? (<>
          <Kpi l="Overall sentiment" v={`${sentiment}`} s="Organization-wide, 0 to 100" c="#10B981" />
          <Kpi l="Open feedback" v={String(pending.length)} s={`${resolved} resolved in this view`} c="#F59E0B" />
        </>) : (<>
          <Kpi l="Avg response time" v={`${avg}h`} s={`${onTime}% within ${RESPONSE_TARGET_H}h target`} />
          <Kpi l={role === 'Manager' ? 'Open HR cases' : 'Pending concerns'} v={String(pending.length)} s={`${noReply.length} with no reply yet`} c="#F59E0B" />
        </>)}
      </div>
      {isManagement ? (
        <div className="grid gap-3 lg:grid-cols-2">
          <Panel title="Feedback by category" hint="Organization-wide totals">
            <ul className="space-y-2">{cats.map((x) => <Bar key={x.c} l={x.c} n={x.n} max={Math.max(...cats.map((y) => y.n), 1)} c="#B8003F" />)}</ul>
          </Panel>
          <Panel title="Aggregate concern themes" hint="Counts only; no individual submissions">
            <ul className="space-y-2">{roots.map(([k, n]) => <Bar key={k} l={k} n={n} max={roots[0][1]} c="#8B5CF6" />)}{!roots.length && <li className="text-sm text-neutral-500">No concerns yet.</li>}</ul>
          </Panel>
          <Panel className="lg:col-span-2" title="Response and resolution" hint="Organization-wide totals">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Kpi l="Received" v={String(e.items.length)} />
              <Kpi l="Resolved" v={String(resolved)} c="#10B981" />
              <Kpi l="Escalated" v={String(esc.length)} c="#F59E0B" />
              <Kpi l="Risk indicator" v={risk} c={risk === 'High' ? '#F43F5E' : risk === 'Medium' ? '#F59E0B' : '#10B981'} />
            </div>
          </Panel>
        </div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          <Panel title="My action list" hint="Do these first">
            <ul className="space-y-1.5 text-sm">
              <li className="flex items-center gap-2"><Inbox size={14} className="text-[#B8003F]" /><span className="flex-1"><b>{noReply.length}</b> suggestion{noReply.length === 1 ? '' : 's'} waiting for a reply</span><button className={GHOST} onClick={() => onGo({ tab: 'Suggestion Inbox' })}>Open</button></li>
              <li className="flex items-center gap-2"><CalendarClock size={14} className="text-[#B8003F]" /><span className="flex-1"><b>{e.inv.filter((i) => i.status === 'Pending').length}</b> Lakad-Usap invite(s) pending</span><button className={GHOST} onClick={() => onGo({ tab: 'Connect' })}>Schedule</button></li>
              <li className="flex items-center gap-2"><AlertTriangle size={14} className="text-amber-600" /><span className="flex-1"><b>{e.missed.length}</b> teammate(s) with unmet weekly goals</span><button className={GHOST} onClick={() => onGo({ tab: 'Connect' })}>Review</button></li>
              <li className="flex items-center gap-2"><ShieldAlert size={14} className="text-rose-600" /><span className="flex-1"><b>{esc.length}</b> concern(s) will go or went to Management</span></li>
            </ul>
          </Panel>
          <Panel title="Response time tracker" hint={`Target: reply within ${RESPONSE_TARGET_H} hours`}>
            <ul className="space-y-1.5">{states.filter((x) => x.s.status !== 'Resolved').slice(0, 5).map(({ s, f }) => (
              <li key={s.id} className="flex items-center gap-2 text-xs"><span className={`h-2 w-2 rounded-full ${f.replied ? 'bg-emerald-500' : f.ageDays * 24 > RESPONSE_TARGET_H ? 'bg-rose-500' : 'bg-amber-500'}`} /><span className="min-w-0 flex-1 truncate">{s.content}</span><b className="tabular-nums">{f.replied ? `${Math.round(f.responseHours || 0)}h` : `${Math.floor(f.ageDays * 24)}h waiting`}</b></li>
            ))}{!pending.length && <li className="text-sm text-neutral-500">No pending concerns.</li>}</ul>
            {isHr(role) && <button className={`${PRIMARY} mt-3`} onClick={() => onGo({ tab: 'Reports' })}>Generate report <ArrowRight size={12} /></button>}
          </Panel>
        </div>
      )}
    </div>
  );
}
