import { useEffect, useMemo, useState } from 'react';
import {
  SEED_BUDDIES, SEED_GPOSTS, SEED_GROUPS, SEED_KNOWLEDGE, SEED_RECORDS, SEED_REASSIGN,
  SEED_SOPS, SEED_TASKS, SEED_THANKS, useTable,
} from '@/data/engage';
import type {
  Award, Blocker, BuddyPair, CheckIn, ConflictCase, EmployeeRecord, GroupPost,
  InterestGroup, KnowledgeEntry, Nomination, PlanNote, Reassignment, Routing, Sop, Thanks, WorkTask,
} from '@/data/engage';
import type { Role } from '@/data/dinig';
import { supabase } from '@/lib/supabase';

const NO_ROUTES: Routing[] = [];
const NO_CASES: ConflictCase[] = [];
const NO_NOTES: PlanNote[] = [];
const NO_BLOCKERS: Blocker[] = [];
const NO_NOMINATIONS: Nomination[] = [];
const NO_AWARDS: Award[] = [];
const NO_CHECKINS: CheckIn[] = [];

export type ReportSource = {
  dataset: string;
  mode: 'cloud' | 'device';
  records: number;
  error: string;
};

type TeamAggregates = {
  loading: boolean;
  lakadMonthCount: number | null;
  pugayMonthCount: number | null;
  error: string;
};

const errorMessage = (error: unknown): string => error instanceof Error ? error.message : String(error);

export function useSystemReportData(role: Role) {
  const records = useTable<EmployeeRecord>('workhub_records', SEED_RECORDS, role, { fetchAll: true });
  const reassignments = useTable<Reassignment>('workhub_reassignments', SEED_REASSIGN, role, { fetchAll: true });
  const tasks = useTable<WorkTask>('workhub_tasks', SEED_TASKS, role, { fetchAll: true });
  const sops = useTable<Sop>('workhub_sops', SEED_SOPS, role, { fetchAll: true });
  const routes = useTable<Routing>('concern_routing', NO_ROUTES, role, { fetchAll: true });
  const cases = useTable<ConflictCase>('conflict_cases', NO_CASES, role, { fetchAll: true });
  const knowledge = useTable<KnowledgeEntry>('knowledge_entries', SEED_KNOWLEDGE, role, { fetchAll: true });
  const notes = useTable<PlanNote>('plan_done_notes', NO_NOTES, role, { fetchAll: true });
  const blockers = useTable<Blocker>('plan_done_blockers', NO_BLOCKERS, role, { fetchAll: true });
  const thanks = useTable<Thanks>('pugay_thanks', SEED_THANKS, role, { fetchAll: true });
  const nominations = useTable<Nomination>('epadala_nominations', NO_NOMINATIONS, role, { fetchAll: true });
  const awards = useTable<Award>('epadala_awards', NO_AWARDS, role, { fetchAll: true });
  const checkins = useTable<CheckIn>('checkins', NO_CHECKINS, role, { fetchAll: true });
  const buddies = useTable<BuddyPair>('buddy_pairs', SEED_BUDDIES, role, { fetchAll: true });
  const groups = useTable<InterestGroup>('interest_groups', SEED_GROUPS, role, { fetchAll: true });
  const posts = useTable<GroupPost>('group_posts', SEED_GPOSTS, role, { fetchAll: true });

  const [aggregates, setAggregates] = useState<TeamAggregates>({
    loading: !!supabase,
    lakadMonthCount: null,
    pugayMonthCount: null,
    error: '',
  });

  useEffect(() => {
    if (!supabase) return;
    const db = supabase;
    let active = true;
    void Promise.all([
      db.rpc('lakad_month_count'),
      db.rpc('pugay_month_count'),
    ]).then(([lakad, pugay]) => {
      if (!active) return;
      const errors = [lakad.error, pugay.error].filter(Boolean).map((error) => error?.message ?? '');
      setAggregates({
        loading: false,
        lakadMonthCount: !lakad.error && typeof lakad.data === 'number' ? lakad.data : null,
        pugayMonthCount: !pugay.error && typeof pugay.data === 'number' ? pugay.data : null,
        error: errors.join(' '),
      });
    }).catch((error: unknown) => {
      if (!active) return;
      setAggregates({
        loading: false,
        lakadMonthCount: null,
        pugayMonthCount: null,
        error: `Could not load monthly team aggregates: ${errorMessage(error)}`,
      });
    });
    return () => { active = false; };
  }, []);

  const sources = useMemo<ReportSource[]>(() => [
    { dataset: 'WorkHub employee records', mode: records.mode, records: records.rows.length, error: records.error },
    { dataset: 'WorkHub reassignments', mode: reassignments.mode, records: reassignments.rows.length, error: reassignments.error },
    { dataset: 'WorkHub tasks', mode: tasks.mode, records: tasks.rows.length, error: tasks.error },
    { dataset: 'WorkHub SOPs', mode: sops.mode, records: sops.rows.length, error: sops.error },
    { dataset: 'Concern routing', mode: routes.mode, records: routes.rows.length, error: routes.error },
    { dataset: 'Conflict cases', mode: cases.mode, records: cases.rows.length, error: cases.error },
    { dataset: 'Knowledge repository', mode: knowledge.mode, records: knowledge.rows.length, error: knowledge.error },
    { dataset: 'Plan & Done notes', mode: notes.mode, records: notes.rows.length, error: notes.error },
    { dataset: 'Plan & Done blockers', mode: blockers.mode, records: blockers.rows.length, error: blockers.error },
    { dataset: 'Pugay team-visible thanks', mode: thanks.mode, records: thanks.rows.filter((row) => row.visibility === 'team').length, error: thanks.error },
    { dataset: 'e-Padala nominations', mode: nominations.mode, records: nominations.rows.length, error: nominations.error },
    { dataset: 'e-Padala awards', mode: awards.mode, records: awards.rows.length, error: awards.error },
    { dataset: 'Check-ins', mode: checkins.mode, records: checkins.rows.length, error: checkins.error },
    { dataset: 'Buddy pairs', mode: buddies.mode, records: buddies.rows.length, error: buddies.error },
    { dataset: 'Interest groups', mode: groups.mode, records: groups.rows.length, error: groups.error },
    { dataset: 'Interest-group posts', mode: posts.mode, records: posts.rows.length, error: posts.error },
  ], [
    records.mode, records.rows.length, records.error,
    reassignments.mode, reassignments.rows.length, reassignments.error,
    tasks.mode, tasks.rows.length, tasks.error,
    sops.mode, sops.rows.length, sops.error,
    routes.mode, routes.rows.length, routes.error,
    cases.mode, cases.rows.length, cases.error,
    knowledge.mode, knowledge.rows.length, knowledge.error,
    notes.mode, notes.rows.length, notes.error,
    blockers.mode, blockers.rows.length, blockers.error,
    thanks.mode, thanks.rows, thanks.error,
    nominations.mode, nominations.rows.length, nominations.error,
    awards.mode, awards.rows.length, awards.error,
    checkins.mode, checkins.rows.length, checkins.error,
    buddies.mode, buddies.rows.length, buddies.error,
    groups.mode, groups.rows.length, groups.error,
    posts.mode, posts.rows.length, posts.error,
  ]);

  const loading = aggregates.loading || [
    records, reassignments, tasks, sops, routes, cases, knowledge, notes, blockers,
    thanks, nominations, awards, checkins, buddies, groups, posts,
  ].some((api) => api.loading);

  return useMemo(() => ({
    employeeRecords: records.rows,
    reassignments: reassignments.rows,
    tasks: tasks.rows,
    sops: sops.rows,
    routes: routes.rows,
    cases: cases.rows,
    knowledge: knowledge.rows,
    notes: notes.rows,
    blockers: blockers.rows,
    thanks: thanks.rows.filter((row) => row.visibility === 'team'),
    nominations: nominations.rows,
    awards: awards.rows,
    checkins: checkins.rows,
    buddies: buddies.rows,
    groups: groups.rows,
    posts: posts.rows,
    sources,
    aggregates,
    loading,
  }), [
    records.rows, reassignments.rows, tasks.rows, sops.rows, routes.rows, cases.rows,
    knowledge.rows, notes.rows, blockers.rows, thanks.rows, nominations.rows,
    awards.rows, checkins.rows, buddies.rows, groups.rows, posts.rows, sources,
    aggregates, loading,
  ]);
}
