import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useTable, weekStart } from '@/data/engage';
import type { LakadInvite } from '@/data/engage';
import type { Role } from '@/data/dinig';
import type { Goal } from '@/components/WeeklyGoals';

export const ESCALATE_DAYS = 3;       // unresolved after this many days -> escalated to Management
export const RESPONSE_TARGET_H = 48;  // HR should reply within this many hours

/* Remote Engagement Index (0-100) = weighted share of OUTPUT-type signals, never online time:
   35% Plan & Done goals completed + 25% Lakad-Usap invites accepted/done + 25% suggestions answered by HR + 15% weekly pulse.
   A signal with no data yet is dropped and the remaining weights are re-scaled to 100%. */
export type Part = { key: string; label: string; weight: number; pct: number | null };
export function engagementIndex(i: { goalsDone: number; goalsTotal: number; lakadDone: number; lakadTotal: number; replied: number; inboxTotal: number; pulsePct?: number }) {
  const d = [
    { key: 'goals', label: 'Plan & Done completion', weight: 0.35, n: i.goalsDone, t: i.goalsTotal },
    { key: 'lakad', label: 'Lakad-Usap participation', weight: 0.25, n: i.lakadDone, t: i.lakadTotal },
    { key: 'inbox', label: 'Suggestions answered by HR', weight: 0.25, n: i.replied, t: i.inboxTotal },
    { key: 'pulse', label: 'Weekly pulse participation', weight: 0.15, n: i.pulsePct ?? 0, t: i.pulsePct == null ? 0 : 100 },
  ];
  const live = d.filter((x) => x.t > 0);
  const tw = live.reduce((a, x) => a + x.weight, 0);
  const score = tw ? Math.round((live.reduce((a, x) => a + (x.n / x.t) * x.weight, 0) / tw) * 100) : 0;
  const parts: Part[] = d.map((x) => ({ key: x.key, label: x.label, weight: x.weight, pct: x.t ? Math.round((x.n / x.t) * 100) : null }));
  return { score, parts, hasData: live.length > 0 };
}

export type FItem = { id: string; content: string; category: string; created_at: string; status: string };
export type FReply = { id?: string; feedback_id: string; content: string; created_at: string };
const ago = (d: number) => new Date(Date.now() - d * 864e5).toISOString();
const SAMPLE: FItem[] = [
  { id: 's1', content: 'Workload is too heavy and overtime is not paid.', category: 'Concern', created_at: ago(5), status: 'Pending' },
  { id: 's2', content: 'My manager never explains the schedule changes.', category: 'Concern', created_at: ago(2), status: 'In review' },
  { id: 's3', content: 'Please add more team bonding for WFH staff.', category: 'Suggestion', created_at: ago(4), status: 'Resolved' },
  { id: 's4', content: 'Thank you HR for the quick salary fix!', category: 'Appreciation', created_at: ago(1), status: 'Resolved' },
];
const SAMPLE_R: FReply[] = [
  { feedback_id: 's2', content: 'We will clarify schedule changes in the weekly notice.', created_at: ago(1.5) },
  { feedback_id: 's3', content: 'We are planning an optional remote team activity.', created_at: ago(3.2) },
  { feedback_id: 's4', content: 'Glad we could help resolve the salary issue.', created_at: ago(0.9) },
];

export function useFeedback() {
  const [items, setItems] = useState<FItem[]>(supabase ? [] : SAMPLE);
  const [replies, setReplies] = useState<FReply[]>(supabase ? [] : SAMPLE_R);
  const [loading, setLoading] = useState(!!supabase);
  const [error, setError] = useState('');
  useEffect(() => {
    const db = supabase; if (!db) return;
    void (async () => {
      const pageSize = 500;
      const fetchItems = async () => {
        const rows: FItem[] = [];
        for (let from = 0; ; from += pageSize) {
          const { data, error: queryError } = await db.from('anonymous_feedback')
            .select('id, content, category, created_at, status')
            .order('created_at', { ascending: false }).range(from, from + pageSize - 1);
          if (queryError) throw queryError;
          const page = (data ?? []) as FItem[];
          rows.push(...page);
          if (page.length < pageSize) return rows;
        }
      };
      const fetchReplies = async () => {
        const rows: FReply[] = [];
        for (let from = 0; ; from += pageSize) {
          const { data, error: queryError } = await db.from('anonymous_feedback_replies')
            .select('id, feedback_id, content, created_at')
            .order('created_at', { ascending: true }).range(from, from + pageSize - 1);
          if (queryError) throw queryError;
          const page = (data ?? []) as FReply[];
          rows.push(...page);
          if (page.length < pageSize) return rows;
        }
      };
      try {
        const [loadedItems, loadedReplies] = await Promise.all([fetchItems(), fetchReplies()]);
        setItems(loadedItems.map((item) => ({ ...item, status: item.status === 'Open' ? 'Pending' : item.status })));
        setReplies(loadedReplies);
      } catch {
        setError('Could not load all feedback and reply records. Refresh before exporting.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);
  return { items, replies, live: !!supabase, loading, error };
}

export type ManagementSummary = {
  feedback_total: number;
  open_total: number;
  resolved_total: number;
  escalated_total: number;
  category_counts: Record<string, number>;
  theme_counts: Record<string, number>;
  response_count: number;
  average_response_hours: number | null;
  response_within_target: number;
  weekly_goals_done: number;
  weekly_goals_total: number;
  invites_done: number;
  invites_total: number;
};

const EMPTY_MANAGEMENT_SUMMARY: ManagementSummary = {
  feedback_total: 0,
  open_total: 0,
  resolved_total: 0,
  escalated_total: 0,
  category_counts: {},
  theme_counts: {},
  response_count: 0,
  average_response_hours: null,
  response_within_target: 0,
  weekly_goals_done: 0,
  weekly_goals_total: 0,
  invites_done: 0,
  invites_total: 0,
};

export function useManagementSummary(enabled: boolean) {
  const [summary, setSummary] = useState<ManagementSummary | null>(null);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!enabled) {
      setSummary(null);
      setLoading(false);
      setError('');
      return;
    }
    if (!supabase) {
      setSummary(null);
      setLoading(false);
      setError('Aggregate Management reporting requires a connected database.');
      return;
    }

    let active = true;
    setLoading(true);
    setError('');
    void supabase.rpc('management_feedback_summary').then(({ data, error: queryError }) => {
      if (!active) return;
      if (queryError) {
        setSummary(null);
        setError('Could not load aggregate Management reporting. Confirm the latest Supabase migration is applied.');
      } else {
        setSummary({ ...EMPTY_MANAGEMENT_SUMMARY, ...(data as Partial<ManagementSummary> | null) });
      }
      setLoading(false);
    });
    return () => { active = false; };
  }, [enabled]);

  return { summary, loading, error };
}

export function feedbackState(s: { created_at: string; status: string }, replies: FReply[]) {
  const first = replies.filter((r) => r.feedback_id === (s as FItem).id).map((r) => +new Date(r.created_at)).sort((a, b) => a - b)[0];
  const ageDays = (Date.now() - +new Date(s.created_at)) / 864e5;
  const responseHours = first ? Math.max(0, (first - +new Date(s.created_at)) / 36e5) : null;
  return { replied: !!first, responseHours, ageDays, escalated: s.status !== 'Resolved' && ageDays >= ESCALATE_DAYS };
}

const BUCKETS: [string, RegExp][] = [
  ['Workload & overtime', /workload|overtime|deadline|burn|too many|heavy/i], ['Pay & benefits', /salary|pay|bonus|benefit|leave|allowance/i],
  ['Manager & communication', /manager|supervisor|explain|communicat|announce|feedback/i], ['Schedule & WFH', /schedule|shift|wfh|remote|isolat|lonely/i],
  ['Growth & recognition', /promot|growth|training|recogni|career|credit/i],
];
export const rootCause = (t: string) => BUCKETS.find(([, re]) => re.test(t))?.[0] ?? 'Other';

const NO_INV: LakadInvite[] = [];
const NO_GOALS: Goal[] = [];
export function useEngagement(role: Role) {
  const fb = useFeedback();
  const inv = useTable<LakadInvite>('lakad_invites', NO_INV, role, { fetchAll: true });
  const goals = useTable<Goal>('weekly_goals', NO_GOALS, role, { fetchAll: true });
  const replied = fb.items.filter((s) => fb.replies.some((r) => r.feedback_id === s.id)).length;
  const index = engagementIndex({
    goalsDone: goals.rows.filter((g) => g.done).length, goalsTotal: goals.rows.length,
    lakadDone: inv.rows.filter((i) => i.status === 'Accepted' || i.status === 'Done').length, lakadTotal: inv.rows.length,
    replied, inboxTotal: fb.items.length,
  });
  const wk = weekStart();
  const missed = Object.entries(goals.rows.filter((g) => g.week_start < wk && !g.done).reduce<Record<string, number>>((a, g) => ({ ...a, [g.author_name]: (a[g.author_name] || 0) + 1 }), {}));
  return {
    ...fb,
    inv: inv.rows,
    goals: goals.rows,
    sourceModes: {
      feedback: fb.live ? 'cloud' as const : 'device' as const,
      replies: fb.live ? 'cloud' as const : 'device' as const,
      goals: goals.mode,
      invitations: inv.mode,
    },
    index,
    missed,
    wk,
    loading: fb.loading || inv.loading || goals.loading,
    error: [fb.error, inv.error, goals.error].filter(Boolean).join(' '),
  };
}
