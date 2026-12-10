import { useMemo, useState } from 'react';
import { AlertTriangle, Inbox, Timer } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Meter, Panel, Seg } from '@/components/insights/Kit';
import { PageHead } from '@/components/insights/Viz';
import type { Role } from '@/data/dinig';
import { engagementIndex, OVERDUE_DAYS, RESPONSE_TARGET_H, suggestedTheme, useEngagement, feedbackState } from '@/lib/engagement';

export type Go = { tab?: string; room?: string; person?: string };

export default function HomeDashboard({
  name,
  roleLabel,
  role,
}: {
  name: string;
  roleLabel: string;
  role: Role;
}) {
  const [period, setPeriod] = useState<7 | 30 | 90>(30);
  const { items, replies, goals, inv, live, feedbackLoading, feedbackError, loading, error, sourceModes } = useEngagement(role);
  const usable = live && !feedbackLoading && !feedbackError;
  const indexReady = usable && !loading && !error
    && sourceModes.goals === 'cloud' && sourceModes.invitations === 'cloud';
  const [now] = useState(() => Date.now());
  const cutoff = now - period * 864e5;
  const periodItems = useMemo(() => usable
    ? items.filter((item) => {
      const created = Date.parse(item.created_at);
      return Number.isFinite(created) && created >= cutoff && created <= now;
    })
    : [], [usable, items, cutoff, now]);
  const itemIds = new Set(periodItems.map((item) => item.id));
  const periodReplies = replies.filter((reply) => itemIds.has(reply.feedback_id));
  const periodGoals = goals.filter((goal) => {
    const created = Date.parse(goal.created_at);
    return Number.isFinite(created) && created >= cutoff && created <= now;
  });
  const periodInvites = inv.filter((invite) => {
    const created = Date.parse(invite.created_at);
    return Number.isFinite(created) && created >= cutoff && created <= now;
  });
  const repliedIds = new Set(periodReplies.map((reply) => reply.feedback_id));
  const periodIndex = engagementIndex({
    goalsDone: periodGoals.filter((goal) => goal.done).length,
    goalsTotal: periodGoals.length,
    lakadDone: periodInvites.filter((invite) => invite.status === 'Accepted' || invite.status === 'Done').length,
    lakadTotal: periodInvites.length,
    replied: periodItems.filter((item) => repliedIds.has(item.id)).length,
    inboxTotal: periodItems.length,
  });
  const concerns = periodItems.filter((item) => item.category === 'Concern');
  const themes = concerns.reduce<Record<string, number>>((counts, item) => {
    const theme = suggestedTheme(item.content);
    counts[theme] = (counts[theme] ?? 0) + 1;
    return counts;
  }, {});
  const topThemes = Object.entries(themes).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const overdue = usable ? periodItems.filter((item) => feedbackState(item, replies).overdue).length : null;
  const open = usable ? periodItems.filter((item) => item.status !== 'Resolved').length : null;
  const responseHours = periodItems
    .map((item) => feedbackState(item, replies).responseHours)
    .filter((hours): hours is number => hours != null);
  const averageResponse = responseHours.length
    ? Math.round(responseHours.reduce((sum, hours) => sum + hours, 0) / responseHours.length)
    : null;
  const withinTarget = responseHours.filter((hours) => hours <= RESPONSE_TARGET_H).length;
  const statuses = periodItems.reduce<Record<string, number>>((counts, item) => {
    counts[item.status] = (counts[item.status] ?? 0) + 1;
    return counts;
  }, {});
  const categories = periodItems.reduce<Record<string, number>>((counts, item) => {
    counts[item.category] = (counts[item.category] ?? 0) + 1;
    return counts;
  }, {});
  const trend = useMemo(() => {
    const bucketDays = period === 7 ? 1 : 7;
    const count = Math.ceil(period / bucketDays);
    const buckets = Array.from({ length: count }, (_, index) => {
      const start = cutoff + index * bucketDays * 864e5;
      const labelDate = new Date(start);
      return {
        label: period === 7
          ? labelDate.toLocaleDateString(undefined, { weekday: 'short' })
          : labelDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        received: 0,
      };
    });
    for (const item of periodItems) {
      const created = Date.parse(item.created_at);
      const bucketIndex = Math.floor((created - cutoff) / (bucketDays * 864e5));
      if (bucketIndex >= 0 && bucketIndex < buckets.length) buckets[bucketIndex].received += 1;
    }
    return buckets;
  }, [period, cutoff, periodItems]);

  return (
    <div className="space-y-4">
      <PageHead
        title="Workplace signals"
        sub={`${name.split(' ')[0] || name} · ${roleLabel} · Live operational indicators`}
      />
      {!live && (
        <p role="status" className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
          Live feedback analytics are unavailable until Supabase is connected. Demo records are excluded.
        </p>
      )}
      {feedbackError && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-800">{feedbackError}</p>}
      {error && error !== feedbackError && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-800">{error}</p>}
      {(feedbackLoading || loading) && <p role="status" className="text-sm text-neutral-500">Loading live feedback indicators…</p>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-neutral-600">Feedback submitted within the selected period.</p>
        <Seg
          label="Analytics period"
          value={period}
          onChange={setPeriod}
          options={[{ v: 7, l: '7 days' }, { v: 30, l: '30 days' }, { v: 90, l: '90 days' }]}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="glass-tile flex items-center gap-3 p-4">
          <Inbox size={18} className="text-[#B8003F]" aria-hidden="true" />
          <div>
            <div className="text-xs font-semibold text-neutral-600">Open feedback</div>
            <div className="text-2xl font-semibold text-[#B8003F]">{usable ? open : '—'}</div>
          </div>
        </div>
        <div className="glass-tile flex items-center gap-3 p-4">
          <AlertTriangle size={18} className="text-amber-600" aria-hidden="true" />
          <div>
            <div className="text-xs font-semibold text-neutral-600">Overdue follow-ups ({OVERDUE_DAYS}+ days)</div>
            <div className="text-2xl font-semibold text-amber-700">{usable ? overdue : '—'}</div>
          </div>
        </div>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <Panel title="Feedback volume" hint={`${period} days · counts only; no submission text`}>
          {!usable ? (
            <p className="text-sm text-neutral-500">Live feedback analytics are unavailable.</p>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trend} margin={{ left: -20, right: 8, top: 8, bottom: 0 }}>
                  <CartesianGrid stroke="#e5e5e5" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="received" name="Feedback received" fill="#B8003F" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Panel>
        <Panel title="Response performance" hint="First reply per feedback item in the selected period">
          {!usable ? (
            <p className="text-sm text-neutral-500">Response metrics are unavailable until live records load.</p>
          ) : (
            <div className="space-y-5">
              <div className="flex items-start gap-3">
                <Timer size={18} className="mt-0.5 text-[#B8003F]" aria-hidden="true" />
                <div>
                  <p className="text-xs font-semibold text-neutral-600">Average first response</p>
                  <p className="mt-1 text-2xl font-semibold tabular-nums text-[#B8003F]">
                    {averageResponse == null ? '—' : `${averageResponse}h`}
                  </p>
                  <p className="text-xs text-neutral-500">{responseHours.length} answered of {periodItems.length} submissions</p>
                </div>
              </div>
              <Meter
                label={`First responses within ${RESPONSE_TARGET_H} hours`}
                value={responseHours.length ? Math.round((withinTarget / responseHours.length) * 100) : 0}
                foot={responseHours.length ? `${withinTarget} of ${responseHours.length} first replies` : 'No first replies in this period'}
              />
              <p className="text-xs text-neutral-500">
                {periodReplies.length} total replies. Only response timing and counts are shown; reply text is not displayed.
              </p>
            </div>
          )}
        </Panel>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <Panel title="Feedback by status" hint={`${period} days · current status`}>
          {!usable ? <p className="text-sm text-neutral-500">Status counts are unavailable.</p> : Object.keys(statuses).length ? (
            <ul className="space-y-2">
              {Object.entries(statuses).sort((a, b) => b[1] - a[1]).map(([status, count]) => (
                <li key={status} className="flex items-center justify-between rounded-xl bg-white/60 px-3 py-2 text-sm">
                  <span>{status}</span><b className="tabular-nums">{count}</b>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-neutral-500">No feedback was submitted in this period.</p>}
        </Panel>
        <Panel title="Feedback by category" hint={`${period} days · current category`}>
          {!usable ? <p className="text-sm text-neutral-500">Category counts are unavailable.</p> : Object.keys(categories).length ? (
            <ul className="space-y-2">
              {Object.entries(categories).sort((a, b) => b[1] - a[1]).map(([category, count]) => (
                <li key={category} className="flex items-center justify-between rounded-xl bg-white/60 px-3 py-2 text-sm">
                  <span>{category}</span><b className="tabular-nums">{count}</b>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-neutral-500">No feedback was submitted in this period.</p>}
        </Panel>
      </div>
      <Panel
        title="Operational follow-through"
        hint={`${period} days · partial workflow indicator, not an employee-performance or organization-wide engagement score.`}
      >
        {!indexReady ? (
          <p className="text-sm text-neutral-500">Unavailable until feedback, goals, and Lakad-Usap data load successfully from Supabase.</p>
        ) : !periodIndex.hasData ? (
          <p className="text-sm text-neutral-500">Not enough completed records to calculate an operational indicator.</p>
        ) : (
          <div className="grid gap-5 md:grid-cols-[auto_1fr] md:items-center">
            <div className="flex h-28 w-28 flex-col items-center justify-center rounded-full border-[10px] border-[#B8003F]/15 text-center">
              <strong className="text-3xl tabular-nums text-[#7A0A2E]">{periodIndex.score}</strong>
              <span className="text-[10px] font-semibold uppercase tracking-wide text-neutral-500">of 100</span>
            </div>
            <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
              {periodIndex.parts.map((part) => (
                <Meter
                  key={part.key}
                  label={part.label}
                  value={part.pct ?? 0}
                  foot={part.pct == null ? 'No data available' : `Weight ${Math.round(part.weight * 100)}%`}
                />
              ))}
            </div>
            <p className="text-xs text-neutral-500 md:col-span-2">
              Weighted score uses available components only. Pulse participation has no connected dataset and is excluded; missing components are not treated as zero.
            </p>
          </div>
        )}
      </Panel>
      <Panel title="Suggested concern themes" hint="Keyword-based grouping only; these are not verified causes. No submission text is shown.">
        {!usable ? (
          <p className="text-sm text-neutral-500">Theme counts are unavailable until live feedback has loaded successfully.</p>
        ) : topThemes.length ? (
          <ul className="grid gap-2 sm:grid-cols-2">
            {topThemes.map(([theme, count]) => (
              <li key={theme} className="flex items-center justify-between rounded-xl bg-white/60 px-3 py-2 text-sm">
                <span>{theme}</span><b className="tabular-nums">{count}</b>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-neutral-500">No concern themes to report.</p>}
      </Panel>
    </div>
  );
}
