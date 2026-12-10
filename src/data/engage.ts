import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { COORDS } from '@/data/dinig';
import type { Role } from '@/data/dinig';

/**
 * Shared data layer for the new DINIG modules:
 *   Connect   -> Lakad-Usap, Plan & Done, Pugay, e-Padala, Buddy & Check-ins, Interest Groups
 *   WorkHub   -> Employee records, Reassignments + handover, Tasks, SOPs
 *   Knowledge -> Concern routing, Conflict Resolution Center, Knowledge Repository
 *
 * Every list uses useTable(): it talks to Supabase when keys exist and quietly falls back to
 * this-device storage (same idea as useLocal) when Supabase is missing or a table is not migrated yet.
 * Pass SEED arrays that are module-level constants so their identity stays stable.
 */

export type Base = { id: string; created_at: string };

/* ───────────────────────── shared class strings (no JSX here) ───────────────────────── */

export const INPUT = 'w-full rounded-lg border border-neutral-200 bg-white p-2.5 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-[#B8003F] focus:ring-2 focus:ring-[#B8003F]/15';
export const PRIMARY = 'inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#B8003F] px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#8F0030] disabled:cursor-not-allowed disabled:opacity-50';
export const GHOST = 'inline-flex items-center justify-center gap-1.5 rounded-lg bg-neutral-100 px-3 py-2 text-xs font-semibold text-neutral-700 ring-1 ring-neutral-200 transition hover:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-50';
export const LABEL = 'mb-1 block text-[11px] font-semibold text-neutral-600';
export const CRIMSON = '#B8003F';
export const EMERALD = '#10B981';
export const AMBER = '#F59E0B';
export const SKY = '#0EA5E9';
export const VIOLET = '#8B5CF6';
export const ROSE = '#F43F5E';

/* ───────────────────────── small helpers ───────────────────────── */

export const uid = (): string => `local-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
export const refCode = (prefix: string): string => `${prefix}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
export const fmtDate = (iso?: string | null): string => {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
};
export const fmtDateTime = (iso?: string | null): string => {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
};
/** Monday of the current week as YYYY-MM-DD. */
export const weekStart = (d: Date = new Date()): string => {
  const x = new Date(d);
  const diff = (x.getDay() + 6) % 7;
  x.setDate(x.getDate() - diff);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};
export const quarterOf = (d: Date = new Date()): string => `Q${Math.floor(d.getMonth() / 3) + 1} ${d.getFullYear()}`;
export const isHr = (role: Role): boolean => role === 'Coordinator' || role === 'Manager';
export const sameMonth = (iso: string, d: Date = new Date()): boolean => {
  const x = new Date(iso);
  return x.getFullYear() === d.getFullYear() && x.getMonth() === d.getMonth();
};
export const daysUntil = (dateStr: string): number => {
  const t = new Date(`${dateStr}T00:00:00`).getTime();
  return Math.ceil((t - Date.now()) / 86400000);
};

/* ───────────────────────── generic table hook ───────────────────────── */

const readLocal = <T,>(key: string, seed: T[]): T[] => {
  try {
    const s = localStorage.getItem(key);
    return s ? (JSON.parse(s) as T[]) : seed;
  } catch {
    return seed;
  }
};

export type TableApi<T extends Base> = {
  rows: T[];
  loading: boolean;
  /** 'cloud' = saved in Supabase and shared; 'device' = saved only in this browser. */
  mode: 'cloud' | 'device';
  error: string;
  add: (row: Omit<T, 'id' | 'created_at'>) => Promise<T | null>;
  update: (id: string, patch: Partial<Omit<T, 'id' | 'created_at'>>) => Promise<boolean>;
  remove: (id: string) => Promise<boolean>;
};

export function useTable<T extends Base>(table: string, seed: T[], _role: Role, options: { fetchAll?: boolean } = {}): TableApi<T> {
  const key = `dinig.t.${table}`;
  const fetchAll = options.fetchAll ?? false;
  const [rows, setRows] = useState<T[]>(() => (supabase ? [] : readLocal(key, seed)));
  const [mode, setMode] = useState<'cloud' | 'device'>(supabase ? 'cloud' : 'device');
  const [loading, setLoading] = useState<boolean>(!!supabase);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!supabase) return;
    const db = supabase;
    const pageSize = 500;
    const loaded: T[] = [];
    for (let from = 0; ; from += pageSize) {
      const query = db.from(table).select('*').order('created_at', { ascending: false });
      const { data, error: e } = fetchAll
        ? await query.range(from, from + pageSize - 1)
        : await query.limit(300);
      if (e) {
        setMode('device');
        setRows(readLocal(key, seed));
        setError('Could not load all records. Showing data saved on this device.');
        setLoading(false);
        return;
      }
      const page = (data ?? []) as T[];
      loaded.push(...page);
      if (!fetchAll || page.length < pageSize) break;
    }
    setMode('cloud');
    setError('');
    setRows(loaded);
    setLoading(false);
  }, [table, key, seed, fetchAll]);

  useEffect(() => {
    if (!supabase) return;
    const db = supabase;
    void load();
    const ch = db
      .channel(`engage-${table}-${Math.random().toString(36).slice(2, 7)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table }, () => { void load(); })
      .subscribe();
    return () => { void db.removeChannel(ch); };
  }, [load, table]);

  useEffect(() => {
    if (mode !== 'device') return;
    try { localStorage.setItem(key, JSON.stringify(rows)); } catch { /* storage unavailable */ }
  }, [key, mode, rows]);

  const add = useCallback(async (row: Omit<T, 'id' | 'created_at'>): Promise<T | null> => {
    setError('');
    if (mode === 'cloud' && supabase) {
      const { data, error: e } = await supabase.from(table).insert(row).select().single();
      if (e || !data) { setError('Could not save. Please try again.'); return null; }
      const saved = data as T;
      setRows((p) => [saved, ...p.filter((x) => x.id !== saved.id)]);
      return saved;
    }
    const made = { ...row, id: uid(), created_at: new Date().toISOString() } as unknown as T;
    setRows((p) => [made, ...p]);
    return made;
  }, [mode, table]);

  const update = useCallback(async (id: string, patch: Partial<Omit<T, 'id' | 'created_at'>>): Promise<boolean> => {
    setError('');
    if (mode === 'cloud' && supabase) {
      const { error: e } = await supabase.from(table).update(patch).eq('id', id);
      if (e) { setError('Could not update. Please try again.'); return false; }
    }
    setRows((p) => p.map((x) => (x.id === id ? { ...x, ...patch } : x)));
    return true;
  }, [mode, table]);

  const remove = useCallback(async (id: string): Promise<boolean> => {
    setError('');
    if (mode === 'cloud' && supabase) {
      const { error: e } = await supabase.from(table).delete().eq('id', id);
      if (e) { setError('Could not remove. Please try again.'); return false; }
    }
    setRows((p) => p.filter((x) => x.id !== id));
    return true;
  }, [mode, table]);

  return { rows, loading, mode, error, add, update, remove };
}

/* ───────────────────────── WorkHub types + seeds ───────────────────────── */

export type DocItem = { name: string; done: boolean };
export const DOC_LIST = ['Employment contract', 'Valid government IDs', 'NBI / police clearance', 'Medical clearance', 'Training & certifications'];
export const EMP_STATUS = ['Active', 'On reassignment', 'On leave', 'Separated'] as const;

export type EmployeeRecord = Base & {
  employee_id: string | null;
  name: string; team: string; position: string; assignment: string;
  status: (typeof EMP_STATUS)[number]; docs: DocItem[]; notes: string;
};
export const blankDocs = (done = false): DocItem[] => DOC_LIST.map((name) => ({ name, done }));

export const HANDOVER_ITEMS = [
  'Current responsibilities and open cases documented',
  'Employment documents verified and filed',
  'Contacts and key information shared with the receiving person',
  'Pending tasks transferred with owners and deadlines',
  'Receiving person briefed',
  'Records updated with the new assignment',
];
export type ChecklistItem = { label: string; done: boolean };
export const REASSIGN_STEPS = ['Request', 'Verify', 'Handover', 'Notify', 'Update record'] as const;
export type ReassignStatus = (typeof REASSIGN_STEPS)[number] | 'Completed';

export type Reassignment = Base & {
  employee_id: string; employee_name: string; from_assignment: string; to_assignment: string; reason: string;
  status: ReassignStatus; checklist: ChecklistItem[]; effective_date: string | null; notified_at: string | null;
};

export type WorkTask = Base & { title: string; owner: string; due_date: string; status: 'To do' | 'In progress' | 'Done'; related: string };
export type Sop = Base & { title: string; category: string; owner: string; steps: string[] };

const at = (days: number): string => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
const AGO = (d: number): string => new Date(Date.now() - d * 86400000).toISOString();

export const SEED_RECORDS: EmployeeRecord[] = COORDS.map((c, i) => ({
  id: `seed-rec-${c.id}`, created_at: AGO(30 - i), employee_id: null, name: c.name, team: c.team, position: c.role,
  assignment: `${c.team} desk`, status: 'Active' as const,
  docs: DOC_LIST.map((name, j) => ({ name, done: (i + j) % 4 !== 0 })), notes: '',
}));
export const SEED_REASSIGN: Reassignment[] = [{
  id: 'seed-re-1', created_at: AGO(2), employee_id: 'seed-rec-kate', employee_name: 'Kate Carange',
  from_assignment: 'Onboarding desk', to_assignment: 'Culture desk', reason: 'Team coverage',
  status: 'Handover', checklist: HANDOVER_ITEMS.map((label, i) => ({ label, done: i < 2 })),
  effective_date: at(7), notified_at: null,
}];
export const SEED_TASKS: WorkTask[] = [
  { id: 'seed-tk-1', created_at: AGO(3), title: 'Collect missing clearances for the Onboarding team', owner: 'Alaisa Guillena', due_date: at(2), status: 'In progress', related: 'Employee records' },
  { id: 'seed-tk-2', created_at: AGO(2), title: 'Finish Kate Carange handover notes', owner: 'Kate Carange', due_date: at(5), status: 'To do', related: 'Reassignment' },
  { id: 'seed-tk-3', created_at: AGO(8), title: 'Review the December leave request FAQ', owner: 'Grace Revamonte', due_date: at(-1), status: 'To do', related: 'SOP' },
];
export const SEED_SOPS: Sop[] = [
  { id: 'seed-sop-1', created_at: AGO(20), title: 'Reassigning an employee', category: 'Reassignment', owner: 'HR Manager',
    steps: ['Record the request in WorkHub', 'Verify records and documents; list what is missing', 'Complete the digital handover checklist', 'Send notifications to the people affected', 'Update the record; keep the previous assignment on file'] },
  { id: 'seed-sop-2', created_at: AGO(19), title: 'Onboarding a new hire', category: 'Onboarding', owner: 'Onboarding team',
    steps: ['Create the employee record', 'Collect the required documents', 'Assign a buddy from Connect', 'Book the first-week check-ins'] },
  { id: 'seed-sop-3', created_at: AGO(18), title: 'Monthly record review', category: 'Records', owner: 'Designated record keeper',
    steps: ['Open Employee Records', 'Fix anything marked incomplete', 'Confirm assignments are current', 'Log the review date'] },
];

/* ───────────────────────── Knowledge types + seeds ───────────────────────── */

export const CONCERN_ROUTES: Record<string, { owner: string; hours: number }> = {
  Concern: { owner: 'HR Manager', hours: 48 },
  Suggestion: { owner: 'Culture team', hours: 96 },
  Opinion: { owner: 'Culture team', hours: 120 },
  Appreciation: { owner: 'Culture team', hours: 120 },
};
export const ESCALATION = ['Assigned', 'HR Manager', 'Management'] as const;
export type Routing = Base & { feedback_id: string; assignee: string; level: number; due_at: string };
export type FeedbackLite = { id: string; content: string; category: string; created_at: string; status: string };
export const SEED_FEEDBACK: FeedbackLite[] = [
  { id: 'seed-fb-1', content: 'The schedule change notice was unclear.', category: 'Concern', created_at: AGO(3), status: 'Open' },
  { id: 'seed-fb-2', content: 'Can we have a monthly virtual kape break?', category: 'Suggestion', created_at: AGO(2), status: 'In review' },
];

export const CONFLICT_KINDS = ['Misunderstanding', 'Workload', 'Communication style', 'Scheduling', 'Other'];
export const CASE_STATUS = ['Received', 'Mediation scheduled', 'Resolved'] as const;
export type ConflictCase = Base & {
  ref: string; reporter_name: string; kind: string; details: string; wants_mediation: boolean;
  status: (typeof CASE_STATUS)[number]; session_at: string | null; resolution: string;
};

export const KNOW_CATS = ['Scheduling', 'Communication', 'Recognition', 'Records & HR admin', 'Engagement'];
export type KnowledgeEntry = Base & { title: string; category: string; concern: string; resolution: string; lesson: string };
export const SEED_KNOWLEDGE: KnowledgeEntry[] = [
  { id: 'seed-kn-1', created_at: AGO(12), title: 'Unclear schedule change notices', category: 'Scheduling',
    concern: 'Coordinators learned about schedule changes too late.',
    resolution: 'Changes are now posted in the announcement channel at least two working days ahead.',
    lesson: 'Say what changes, when, and who to ask.' },
  { id: 'seed-kn-2', created_at: AGO(9), title: 'No virtual activities for the remote team', category: 'Engagement',
    concern: 'There are no programs, events or virtual ganaps outside work.',
    resolution: 'Lakad-Usap, Pugay and interest groups were added to DINIG.',
    lesson: 'Make connection optional and low-pressure.' },
  { id: 'seed-kn-3', created_at: AGO(5), title: 'Missing documents after reassignment', category: 'Records & HR admin',
    concern: 'Records were scattered when a caregiver was reassigned.',
    resolution: 'Digital handover checklist in WorkHub is required before a reassignment is completed.',
    lesson: 'A mandatory checklist beats last-minute searching.' },
];

/* ───────────────────────── Connect types + seeds ───────────────────────── */

export const STARTERS = [
  'Which place in your hometown would you show a visitor first?',
  'What is the best meal you had this month?',
  'What song has been stuck in your head lately?',
  'What small thing made you smile this week?',
  'If you could learn any skill in a month, what would it be?',
  'What is your favorite way to spend a rainy day?',
];
export const WALK_REPLIES = ['Now', 'In 30 min', 'Later today', 'Not today'] as const;
export type LakadInvite = Base & {
  from_name: string; to_name: string; minutes: number; starter: string;
  status: 'Pending' | 'Accepted' | 'Declined' | 'Done'; reply: string;
};

export type PlanNote = Base & { author_name: string; week_start: string; done: string; plan: string; ask_call: boolean };
export type Blocker = Base & { note_id: string; author_name: string; blocker: string; ask_call: boolean; resolved: boolean };

export const PUGAY_TAGS = ['Bayanihan', 'Extra mile', 'Taught me'];
export type Thanks = Base & { from_name: string; to_name: string; message: string; tag: string; visibility: 'team' | 'private' };
export const SEED_THANKS: Thanks[] = [
  { id: 'seed-th-1', created_at: AGO(2), from_name: 'Mark Christian Mineque', to_name: 'Grace Revamonte', tag: 'Bayanihan', visibility: 'team',
    message: 'Thank you for covering my inbox on Thursday while my internet was down. Two applicants got their replies on time because of you.' },
];

export type Nomination = Base & { quarter: string; nominee_name: string; reason: string; nominated_by_name: string };
export type Award = Base & { quarter: string; recipient_name: string; message: string; amount: number; redeemed: boolean };
export const EPADALA = { amount: 150, validityMonths: 1 };

export type CheckInItem = { text: string; done: boolean };
export type CheckIn = Base & {
  requester_name: string; with_name: string; when_at: string; topic: string;
  status: 'Scheduled' | 'Done'; note: string; action_items: CheckInItem[];
};
export type BuddyPair = Base & { member_name: string; buddy_name: string; kind: 'Buddy' | 'Mentor'; started_on: string };
export const SEED_BUDDIES: BuddyPair[] = [
  { id: 'seed-bd-1', created_at: AGO(14), member_name: 'Alaisa Guillena', buddy_name: 'Kate Carange', kind: 'Buddy', started_on: AGO(14).slice(0, 10) },
  { id: 'seed-bd-2', created_at: AGO(14), member_name: 'Kyle Aaron Gonzales', buddy_name: 'Alliah Daguplo', kind: 'Buddy', started_on: AGO(14).slice(0, 10) },
];

export type InterestGroup = Base & { name: string; blurb: string; created_by: string; members: string[] };
export type GroupPost = Base & { group_id: string; author_name: string; content: string };
export const SEED_GROUPS: InterestGroup[] = [
  { id: 'seed-gr-1', created_at: AGO(10), name: 'Kape & Kwentuhan', blurb: 'Coffee lovers swapping cafe finds and brewing tips.', created_by: 'Alliah Daguplo', members: ['Alliah Daguplo', 'Kyle Aaron Gonzales'] },
  { id: 'seed-gr-2', created_at: AGO(9), name: 'Peer Support Circle', blurb: 'A safe space to share workplace experiences and ask for advice.', created_by: 'Kate Carange', members: ['Kate Carange', 'Alaisa Guillena', 'Grace Revamonte'] },
  { id: 'seed-gr-3', created_at: AGO(8), name: 'Lakad & Wellness', blurb: 'Walking buddies, stretch breaks and wellness tips.', created_by: 'Mark Christian Mineque', members: ['Mark Christian Mineque'] },
];
export const SEED_GPOSTS: GroupPost[] = [
  { id: 'seed-gp-1', created_at: AGO(1), group_id: 'seed-gr-2', author_name: 'Kate Carange', content: 'Anyone have tips for handling back-to-back onboarding calls? Share what works for you.' },
];
