import { AlertTriangle, Inbox } from 'lucide-react';
import { Panel } from '@/components/insights/Kit';
import { PageHead } from '@/components/insights/Viz';
import { OVERDUE_DAYS, suggestedTheme, useFeedback, feedbackState } from '@/lib/engagement';

export type Go = { tab?: string; room?: string; person?: string };

export default function HomeDashboard({
  name,
  roleLabel,
}: {
  name: string;
  roleLabel: string;
}) {
  const { items, replies, live, loading, error } = useFeedback();
  const usable = live && !loading && !error;
  const concerns = usable ? items.filter((item) => item.category === 'Concern') : [];
  const themes = concerns.reduce<Record<string, number>>((counts, item) => {
    const theme = suggestedTheme(item.content);
    counts[theme] = (counts[theme] ?? 0) + 1;
    return counts;
  }, {});
  const topThemes = Object.entries(themes).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const overdue = usable ? items.filter((item) => feedbackState(item, replies).overdue).length : null;
  const open = usable ? items.filter((item) => item.status !== 'Resolved').length : null;

  return (
    <div className="space-y-4">
      <PageHead
        title="Workplace signals"
        sub={`${name.split(' ')[0] || name} · ${roleLabel} · Aggregate feedback indicators`}
      />
      {!live && (
        <p role="status" className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
          Live feedback analytics are unavailable until Supabase is connected. Demo records are excluded.
        </p>
      )}
      {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-800">{error}</p>}
      {loading && <p role="status" className="text-sm text-neutral-500">Loading live feedback indicators…</p>}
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
