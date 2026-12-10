import type { ReactNode } from 'react';
import { CartesianGrid, Pie, PieChart, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from 'recharts';
import { Empty } from '@/components/insights/Kit';

/**
 * Shared chart + typography pieces so Home, Kudos and Suggestions look like Insights.
 * Type rules: titles = Source Serif 4 (font-display, bold); everything else = Inter; numbers = tabular.
 */

export const PageHead = ({ eyebrow, title, sub, right }: { eyebrow?: ReactNode; title: string; sub?: ReactNode; right?: ReactNode }) => (
  <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
    <div className="min-w-0">
      {eyebrow && <p className="flex flex-wrap items-center gap-2 text-xs font-medium text-neutral-600">{eyebrow}</p>}
      <h1 className="page-title mt-1 font-display text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
      {sub && <p className="mt-0.5 text-sm text-neutral-600">{sub}</p>}
    </div>
    {right && <div className="flex flex-wrap items-center gap-2">{right}</div>}
  </div>
);

type TipItem = { name?: string | number; value?: number | string; payload?: Record<string, unknown> };
function Tip({ active, items, render }: { active?: boolean; items?: TipItem[]; render: (i: TipItem) => ReactNode }) {
  if (!active || !items?.length) return null;
  return <div className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs shadow-lg">{render(items[0])}</div>;
}

export type Slice = { name: string; value: number; color: string };

/** Donut (pie) with a centre total and a legend. */
export function Donut({ data, centre, empty = 'Nothing to show yet.' }: { data: Slice[]; centre: string; empty?: string }) {
  const rows = data.filter((d) => d.value > 0).map((d) => ({ ...d, fill: d.color }));
  const sum = rows.reduce((a, d) => a + d.value, 0);
  if (sum === 0) return <Empty>{empty}</Empty>;
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <div className="relative h-36 w-36 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={rows} dataKey="value" nameKey="name" innerRadius="66%" outerRadius="100%" paddingAngle={rows.length > 1 ? 3 : 0} stroke="none" />
            <Tooltip content={(p) => <Tip active={p.active} items={p.payload as unknown as TipItem[]} render={(i) => <><b className="text-neutral-900">{i.name}</b> · {i.value} ({Math.round((Number(i.value) / sum) * 100)}%)</>} />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-semibold tabular-nums leading-none text-neutral-900">{sum}</span>
          <span className="mt-1 text-[10px] font-medium uppercase tracking-wider text-neutral-400">{centre}</span>
        </div>
      </div>
      <ul className="w-full min-w-0 flex-1 space-y-1.5">
        {rows.map((r) => (
          <li key={r.name} className="flex items-center gap-2 text-[12px] text-neutral-600">
            <i className="h-2 w-2 shrink-0 rounded-full" style={{ background: r.color }} />
            <span className="min-w-0 flex-1 truncate">{r.name}</span>
            <b className="tabular-nums text-neutral-900">{r.value}</b>
            <span className="w-9 text-right tabular-nums text-neutral-400">{Math.round((r.value / sum) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export type Dot = { day: number; hours: number; label: string };

/** Scatter: how long each reply took (hours) against how long ago the suggestion arrived (days). */
export function ResponseScatter({ points, target = 48 }: { points: Dot[]; target?: number }) {
  if (points.length === 0) return <Empty>Each reply will appear here as a dot.</Empty>;
  const maxDay = Math.max(7, ...points.map((p) => p.day));
  return (
    <div className="h-52 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ScatterChart margin={{ left: -10, right: 12, top: 8, bottom: 0 }}>
          <CartesianGrid stroke="#EFEFEF" />
          <XAxis type="number" dataKey="day" name="Days ago" reversed domain={[0, maxDay]} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#737373' }} />
          <YAxis type="number" dataKey="hours" name="Hours to reply" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#737373' }} width={44} />
          <ReferenceLine y={target} stroke="#10B981" strokeDasharray="4 4" label={{ value: `${target}h target`, fontSize: 10, fill: '#059669', position: 'insideTopRight' }} />
          <Tooltip cursor={{ strokeDasharray: '3 3', stroke: '#D4D4D4' }} content={(p) => <Tip active={p.active} items={p.payload as unknown as TipItem[]} render={(i) => <><b className="text-neutral-900">{String(i.payload?.label ?? 'Suggestion')}</b><br />{Number(i.payload?.hours).toFixed(1)} h to reply · {String(i.payload?.day)} d ago</>} />} />
          <Scatter data={points} fill="#B8003F" fillOpacity={0.75} />
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Ranked horizontal bars (leaderboards, breakdowns). */
export function RankBars({ rows, suffix = '' }: { rows: { label: string; value: number; color: string; lead?: ReactNode }[]; suffix?: string }) {
  if (rows.length === 0) return <Empty>No data yet.</Empty>;
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.label} className="flex items-center gap-2.5">
          {r.lead}
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex items-center justify-between text-[12px]"><span className="truncate font-medium text-neutral-800">{r.label}</span><b className="tabular-nums text-neutral-900">{r.value}{suffix}</b></div>
            <div className="h-1.5 rounded-full bg-neutral-100"><div className="h-1.5 rounded-full transition-all duration-700" style={{ width: `${(r.value / max) * 100}%`, background: r.color }} /></div>
          </div>
        </li>
      ))}
    </ul>
  );
}
