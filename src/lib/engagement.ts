import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useTable, weekStart } from '@/data/engage';
import type { LakadInvite } from '@/data/engage';
import type { Role } from '@/data/dinig';
import type { Goal } from '@/components/WeeklyGoals';

export const OVERDUE_DAYS = 3;
export const RESPONSE_TARGET_H = 48;  // HR should reply within this many hours

export type Part = { key: string; label: string; weight: number; pct: number | null };

export function engagementIndex(input: {
  goalsDone: number;
  goalsTotal: number;
  lakadDone: number;
  lakadTotal: number;
  replied: number;
  inboxTotal: number;
  pulsePct?: number;
}) {
  const signals = [
    { key: 'goals', label: 'Plan & Done completion', weight: 0.35, n: input.goalsDone, total: input.goalsTotal },
    { key: 'lakad', label: 'Lakad-Usap completion', weight: 0.25, n: input.lakadDone, total: input.lakadTotal },
    { key: 'inbox', label: 'Feedback answered', weight: 0.25, n: input.replied, total: input.inboxTotal },
    { key: 'pulse', label: 'Weekly pulse participation', weight: 0.15, n: input.pulsePct ?? 0, total: input.pulsePct == null ? 0 : 100 },
  ];
  const available = signals.filter((signal) =>
    Number.isFinite(signal.n) && Number.isFinite(signal.total) && signal.total > 0,
  );
  const totalWeight = available.reduce((sum, signal) => sum + signal.weight, 0);
  const score = totalWeight
    ? Math.round((available.reduce((sum, signal) => (
      sum + (Math.max(0, Math.min(signal.n, signal.total)) / signal.total) * signal.weight
    ), 0) / totalWeight) * 100)
    : 0;
  const parts: Part[] = signals.map((signal) => ({
    key: signal.key,
    label: signal.label,
    weight: signal.weight,
    pct: signal.total > 0 && Number.isFinite(signal.n) && Number.isFinite(signal.total)
      ? Math.round((Math.max(0, Math.min(signal.n, signal.total)) / signal.total) * 100)
      : null,
  }));
  return { score, parts, hasData: available.length > 0 };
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
  overdue_total: number;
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
    void (async () => {
      try {
        const { data, error: queryError } = await supabase.rpc('management_feedback_summary');
        if (!active) return;
        if (queryError || !data || typeof data !== 'object' || Array.isArray(data)) {
          setSummary(null);
          setError('Could not load aggregate Management reporting. Confirm the latest Supabase migration is applied.');
        } else {
          setSummary(data as ManagementSummary);
        }
      } catch {
        if (!active) return;
        setSummary(null);
        setError('Could not load aggregate Management reporting. Confirm the database connection and latest Supabase migration.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [enabled]);

  return { summary, loading, error };
}

export function feedbackState(s: FItem, replies: FReply[]) {
  const first = replies.filter((r) => r.feedback_id === s.id).map((r) => +new Date(r.created_at)).sort((a, b) => a - b)[0];
  const ageDays = (Date.now() - +new Date(s.created_at)) / 864e5;
  const responseHours = first ? Math.max(0, (first - +new Date(s.created_at)) / 36e5) : null;
  return { replied: !!first, responseHours, ageDays, overdue: s.status !== 'Resolved' && ageDays >= OVERDUE_DAYS };
}

const BUCKETS: [string, RegExp][] = [
  ['Workload & overtime', /workload|overtime|deadline|burn|too many|heavy/i], ['Pay & benefits', /salary|pay|bonus|benefit|leave|allowance/i],
  ['Manager & communication', /manager|supervisor|explain|communicat|announce|feedback/i], ['Schedule & WFH', /schedule|shift|wfh|remote|isolat|lonely/i],
  ['Growth & recognition', /promot|growth|training|recogni|career|credit/i],
];
export const suggestedTheme = (t: string) => BUCKETS.find(([, re]) => re.test(t))?.[0] ?? 'Other';

const NO_INV: LakadInvite[] = [];
const NO_GOALS: Goal[] = [];
export function useEngagement(role: Role) {
  const fb = useFeedback();
  const inv = useTable<LakadInvite>('lakad_invites', NO_INV, role, { fetchAll: true });
  const goals = useTable<Goal>('weekly_goals', NO_GOALS, role, { fetchAll: true });
  const wk = weekStart();
  const missed = Object.entries(goals.rows.filter((g) => g.week_start < wk && !g.done).reduce<Record<string, number>>((a, g) => ({ ...a, [g.author_name]: (a[g.author_name] || 0) + 1 }), {}));
  return {
    ...fb,
    inv: inv.rows,
    goals: goals.rows,
    feedbackLoading: fb.loading,
    feedbackError: fb.error,
    sourceModes: {
      feedback: fb.live ? 'cloud' as const : 'device' as const,
      replies: fb.live ? 'cloud' as const : 'device' as const,
      goals: goals.mode,
      invitations: inv.mode,
    },
    missed,
    wk,
    loading: fb.loading || inv.loading || goals.loading,
    error: [fb.error, inv.error, goals.error].filter(Boolean).join(' '),
  };
}
