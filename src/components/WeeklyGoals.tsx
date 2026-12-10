import { useState } from 'react';
import { AlertTriangle, CalendarCheck, Plus, Trash2 } from 'lucide-react';
import { INPUT, PRIMARY, fmtDate, isHr, useTable, weekStart } from '@/data/engage';
import type { Role } from '@/data/dinig';
import { Panel } from '@/components/insights/Kit';

export type Goal = { id: string; created_at: string; author_name: string; week_start: string; goal: string; done: boolean; done_at: string | null };
const NO_GOALS: Goal[] = [];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

/** Plan & Done, goal version: set goals on Monday, check them off by Friday. Tracks OUTPUT only, never activity. */
export default function WeeklyGoals({ role, me }: { role: Role; me: string }) {
  const t = useTable<Goal>('weekly_goals', NO_GOALS, role);
  const [txt, setTxt] = useState('');
  const wk = weekStart();
  const mine = t.rows.filter((g) => g.author_name === me && g.week_start === wk);
  const done = mine.filter((g) => g.done).length;
  const dow = new Date().getDay();
  const today = dow >= 1 && dow <= 5 ? dow - 1 : -1;
  const missed = Object.entries(t.rows.filter((g) => g.week_start < wk && !g.done).reduce<Record<string, number>>((a, g) => ({ ...a, [g.author_name]: (a[g.author_name] || 0) + 1 }), {}));
  const add = async () => { const g = txt.trim(); if (!g) return; await t.add({ author_name: me, week_start: wk, goal: g.slice(0, 140), done: false, done_at: null }); setTxt(''); };
  return (
    <Panel title="Weekly goals" hint="Set them on Monday, check them off by Friday. We look at what you finished, not when you were online">
      <div className="mb-3 flex flex-wrap items-center gap-1.5" aria-label="Work week">
        {DAYS.map((d, i) => (
          <span key={d} className={`rounded-full px-3 py-1 text-[11px] font-semibold ${i === today ? 'bg-[#B8003F] text-white' : 'bg-neutral-100 text-neutral-600'}`}>
            {d}{i === 0 ? ' · set goals' : i === 4 ? ' · check off' : ''}
          </span>
        ))}
        <span className="ml-auto text-xs font-semibold text-neutral-600">{done}/{mine.length} done · week of {fmtDate(wk)}</span>
      </div>
      <div className="mb-3 flex gap-2">
        <input className={INPUT} value={txt} onChange={(e) => setTxt(e.target.value)} maxLength={140} placeholder="One clear outcome for this week…" aria-label="New weekly goal" onKeyDown={(e) => e.key === 'Enter' && void add()} />
        <button className={PRIMARY} onClick={() => void add()} disabled={!txt.trim()}><Plus size={14} />Add</button>
      </div>
      <ul className="space-y-1.5">
        {mine.map((g) => (
          <li key={g.id} className="flex items-center gap-2 rounded-lg border border-neutral-200 bg-white px-3 py-2">
            <input type="checkbox" className="h-4 w-4 accent-[#B8003F]" checked={g.done} onChange={() => void t.update(g.id, { done: !g.done, done_at: g.done ? null : new Date().toISOString() })} aria-label={`Done: ${g.goal}`} />
            <span className={`min-w-0 flex-1 break-words text-sm ${g.done ? 'text-neutral-400 line-through' : 'text-neutral-800'}`}>{g.goal}</span>
            {!g.done && <button className="text-neutral-400 hover:text-rose-600" onClick={() => void t.remove(g.id)} aria-label="Remove goal"><Trash2 size={14} /></button>}
          </li>
        ))}
        {!mine.length && <li className="text-sm text-neutral-500">No goals yet. Add 2 or 3 for this week.</li>}
      </ul>
      {dow === 5 && mine.length > done && <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-amber-700"><CalendarCheck size={13} />It is Friday. Check off what you finished.</p>}
      {isHr(role) && (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-800"><AlertTriangle size={13} />HR alert: goals not met in earlier weeks</div>
          {missed.length ? <ul className="mt-1.5 space-y-0.5 text-xs text-amber-900">{missed.map(([n, c]) => <li key={n}>{n}: {c} goal{c === 1 ? '' : 's'} left open. Offer help, do not chase.</li>)}</ul> : <p className="mt-1 text-xs text-amber-900">No one has open goals from earlier weeks.</p>}
        </div>
      )}
    </Panel>
  );
}
