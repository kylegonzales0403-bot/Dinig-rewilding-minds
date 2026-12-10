/*
# DINIG WorkHub + Connect + Knowledge modules

1. Changes to existing tables
- `profiles`: new column `app_role` (Coordinator | Manager | Management). The app copies the role chosen in the
  user menu here so row-level security can tell HR from coordinators. Demo-grade, same trust level as the
  existing role switcher. For production, set roles on the server.

2. New helper functions (SECURITY DEFINER)
- `is_hr()`      true when the signed-in user is Manager or Management.
- `my_name()`    display_name of the signed-in user (used for "only the people involved can read this").
- `lakad_month_count()`, `pugay_month_count()`  team-level monthly totals, so no one reads who walked with whom.

3. New tables
WorkHub:   workhub_records, workhub_reassignments, workhub_tasks, workhub_sops
Knowledge: concern_routing, conflict_cases, knowledge_entries
Connect:   lakad_invites, plan_done_notes, plan_done_blockers, pugay_thanks, epadala_nominations,
           epadala_awards, checkins, buddy_pairs, interest_groups, group_posts

4. Security (RLS on every table, authenticated only, no anon access)
- Employee records: HR reads and writes everything; an employee reads only their own record.
- Plan & Done blockers: readable only by the author and HR. Notes (done / plan) are visible to the team.
- Pugay: team-wall thanks are visible to everyone; private thanks only to sender and recipient.
- Lakad-Usap: only the two people involved can read an invite. Totals come from team-level functions.
- e-Padala: nominations readable by the nominator and HR; awards by the recipient and HR. DINIG never stores gift codes.
- Conflict cases: readable only by the person who filed it and HR.
- Check-ins: readable by the two people involved and HR.
- No table stores presence, online time or activity tracking.
*/

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS app_role text NOT NULL DEFAULT 'Coordinator';
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_app_role_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_app_role_check CHECK (app_role IN ('Coordinator', 'Manager', 'Management'));

CREATE OR REPLACE FUNCTION public.is_hr() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE((SELECT app_role IN ('Manager', 'Management') FROM public.profiles WHERE id = auth.uid()), false);
$$;

CREATE OR REPLACE FUNCTION public.my_name() RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT display_name FROM public.profiles WHERE id = auth.uid();
$$;

GRANT EXECUTE ON FUNCTION public.is_hr() TO authenticated;
GRANT EXECUTE ON FUNCTION public.my_name() TO authenticated;

/* ───────────── WorkHub ───────────── */

CREATE TABLE IF NOT EXISTS public.workhub_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  team text NOT NULL DEFAULT '',
  position text NOT NULL DEFAULT '',
  assignment text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'Active',
  docs jsonb NOT NULL DEFAULT '[]'::jsonb,
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.workhub_reassignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id text NOT NULL,
  employee_name text NOT NULL,
  from_assignment text NOT NULL DEFAULT '',
  to_assignment text NOT NULL DEFAULT '',
  reason text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'Request',
  checklist jsonb NOT NULL DEFAULT '[]'::jsonb,
  effective_date date,
  notified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.workhub_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  owner text NOT NULL DEFAULT '',
  due_date date NOT NULL DEFAULT CURRENT_DATE,
  status text NOT NULL DEFAULT 'To do',
  related text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.workhub_sops (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  category text NOT NULL DEFAULT '',
  owner text NOT NULL DEFAULT '',
  steps jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

/* ───────────── Knowledge ───────────── */

CREATE TABLE IF NOT EXISTS public.concern_routing (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  feedback_id text NOT NULL,
  assignee text NOT NULL DEFAULT '',
  level integer NOT NULL DEFAULT 0,
  due_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.conflict_cases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  ref text NOT NULL,
  reporter_name text NOT NULL DEFAULT '',
  kind text NOT NULL DEFAULT 'Other',
  details text NOT NULL DEFAULT '',
  wants_mediation boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'Received',
  session_at timestamptz,
  resolution text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.knowledge_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  category text NOT NULL DEFAULT '',
  concern text NOT NULL DEFAULT '',
  resolution text NOT NULL DEFAULT '',
  lesson text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

/* ───────────── Connect ───────────── */

CREATE TABLE IF NOT EXISTS public.lakad_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  from_name text NOT NULL,
  to_name text NOT NULL,
  minutes integer NOT NULL DEFAULT 20,
  starter text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'Pending',
  reply text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.plan_done_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  author_name text NOT NULL,
  week_start date NOT NULL,
  done text NOT NULL DEFAULT '',
  plan text NOT NULL DEFAULT '',
  ask_call boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.plan_done_blockers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  note_id text NOT NULL,
  author_name text NOT NULL,
  blocker text NOT NULL,
  ask_call boolean NOT NULL DEFAULT false,
  resolved boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.pugay_thanks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  from_name text NOT NULL,
  to_name text NOT NULL,
  message text NOT NULL,
  tag text NOT NULL DEFAULT '',
  visibility text NOT NULL DEFAULT 'team',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.epadala_nominations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quarter text NOT NULL,
  nominee_name text NOT NULL,
  reason text NOT NULL,
  nominated_by_name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Fixed-value award. No gift code column on purpose: the gifting provider emails the code.
CREATE TABLE IF NOT EXISTS public.epadala_awards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quarter text NOT NULL,
  recipient_name text NOT NULL,
  message text NOT NULL,
  amount integer NOT NULL DEFAULT 150,
  redeemed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.checkins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_name text NOT NULL,
  with_name text NOT NULL,
  when_at timestamptz NOT NULL,
  topic text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'Scheduled',
  note text NOT NULL DEFAULT '',
  action_items jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.buddy_pairs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_name text NOT NULL,
  buddy_name text NOT NULL,
  kind text NOT NULL DEFAULT 'Buddy',
  started_on date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.interest_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  blurb text NOT NULL DEFAULT '',
  created_by text NOT NULL DEFAULT '',
  members jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.group_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id text NOT NULL,
  author_name text NOT NULL,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

/* ───────────── Team-level totals (no per-person data leaves the database) ───────────── */

CREATE OR REPLACE FUNCTION public.lakad_month_count() RETURNS integer
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COUNT(*)::integer FROM public.lakad_invites
  WHERE status = 'Done' AND date_trunc('month', created_at) = date_trunc('month', now());
$$;

CREATE OR REPLACE FUNCTION public.pugay_month_count() RETURNS integer
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COUNT(*)::integer FROM public.pugay_thanks
  WHERE date_trunc('month', created_at) = date_trunc('month', now());
$$;

GRANT EXECUTE ON FUNCTION public.lakad_month_count() TO authenticated;
GRANT EXECUTE ON FUNCTION public.pugay_month_count() TO authenticated;

/* ───────────── Row-level security ───────────── */

ALTER TABLE public.workhub_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workhub_reassignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workhub_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workhub_sops ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.concern_routing ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conflict_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lakad_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plan_done_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plan_done_blockers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pugay_thanks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.epadala_nominations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.epadala_awards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.checkins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.buddy_pairs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interest_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_posts ENABLE ROW LEVEL SECURITY;

-- workhub_records
DROP POLICY IF EXISTS "records read" ON public.workhub_records;
CREATE POLICY "records read" ON public.workhub_records FOR SELECT TO authenticated USING (public.is_hr() OR name = public.my_name());
DROP POLICY IF EXISTS "records insert" ON public.workhub_records;
CREATE POLICY "records insert" ON public.workhub_records FOR INSERT TO authenticated WITH CHECK (public.is_hr());
DROP POLICY IF EXISTS "records update" ON public.workhub_records;
CREATE POLICY "records update" ON public.workhub_records FOR UPDATE TO authenticated USING (public.is_hr()) WITH CHECK (public.is_hr());
DROP POLICY IF EXISTS "records delete" ON public.workhub_records;
CREATE POLICY "records delete" ON public.workhub_records FOR DELETE TO authenticated USING (public.is_hr());

-- workhub_reassignments
DROP POLICY IF EXISTS "reassign read" ON public.workhub_reassignments;
CREATE POLICY "reassign read" ON public.workhub_reassignments FOR SELECT TO authenticated USING (public.is_hr() OR employee_name = public.my_name());
DROP POLICY IF EXISTS "reassign insert" ON public.workhub_reassignments;
CREATE POLICY "reassign insert" ON public.workhub_reassignments FOR INSERT TO authenticated WITH CHECK (public.is_hr());
DROP POLICY IF EXISTS "reassign update" ON public.workhub_reassignments;
CREATE POLICY "reassign update" ON public.workhub_reassignments FOR UPDATE TO authenticated USING (public.is_hr()) WITH CHECK (public.is_hr());

-- workhub_tasks (owners can move their own task forward; only HR creates or deletes)
DROP POLICY IF EXISTS "tasks read" ON public.workhub_tasks;
CREATE POLICY "tasks read" ON public.workhub_tasks FOR SELECT TO authenticated USING (public.is_hr() OR owner = public.my_name());
DROP POLICY IF EXISTS "tasks insert" ON public.workhub_tasks;
CREATE POLICY "tasks insert" ON public.workhub_tasks FOR INSERT TO authenticated WITH CHECK (public.is_hr());
DROP POLICY IF EXISTS "tasks update" ON public.workhub_tasks;
CREATE POLICY "tasks update" ON public.workhub_tasks FOR UPDATE TO authenticated USING (public.is_hr() OR owner = public.my_name()) WITH CHECK (public.is_hr() OR owner = public.my_name());
DROP POLICY IF EXISTS "tasks delete" ON public.workhub_tasks;
CREATE POLICY "tasks delete" ON public.workhub_tasks FOR DELETE TO authenticated USING (public.is_hr());

-- workhub_sops (everyone reads, HR writes)
DROP POLICY IF EXISTS "sops read" ON public.workhub_sops;
CREATE POLICY "sops read" ON public.workhub_sops FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "sops insert" ON public.workhub_sops;
CREATE POLICY "sops insert" ON public.workhub_sops FOR INSERT TO authenticated WITH CHECK (public.is_hr());
DROP POLICY IF EXISTS "sops update" ON public.workhub_sops;
CREATE POLICY "sops update" ON public.workhub_sops FOR UPDATE TO authenticated USING (public.is_hr()) WITH CHECK (public.is_hr());

-- concern_routing (everyone can follow progress, HR routes)
DROP POLICY IF EXISTS "routing read" ON public.concern_routing;
CREATE POLICY "routing read" ON public.concern_routing FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "routing insert" ON public.concern_routing;
CREATE POLICY "routing insert" ON public.concern_routing FOR INSERT TO authenticated WITH CHECK (public.is_hr());
DROP POLICY IF EXISTS "routing update" ON public.concern_routing;
CREATE POLICY "routing update" ON public.concern_routing FOR UPDATE TO authenticated USING (public.is_hr()) WITH CHECK (public.is_hr());

-- conflict_cases (reporter + HR only)
DROP POLICY IF EXISTS "cases read" ON public.conflict_cases;
CREATE POLICY "cases read" ON public.conflict_cases FOR SELECT TO authenticated USING (public.is_hr() OR user_id = auth.uid());
DROP POLICY IF EXISTS "cases insert" ON public.conflict_cases;
CREATE POLICY "cases insert" ON public.conflict_cases FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "cases update" ON public.conflict_cases;
CREATE POLICY "cases update" ON public.conflict_cases FOR UPDATE TO authenticated USING (public.is_hr()) WITH CHECK (public.is_hr());

-- knowledge_entries (everyone reads, HR writes)
DROP POLICY IF EXISTS "knowledge read" ON public.knowledge_entries;
CREATE POLICY "knowledge read" ON public.knowledge_entries FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "knowledge insert" ON public.knowledge_entries;
CREATE POLICY "knowledge insert" ON public.knowledge_entries FOR INSERT TO authenticated WITH CHECK (public.is_hr());
DROP POLICY IF EXISTS "knowledge update" ON public.knowledge_entries;
CREATE POLICY "knowledge update" ON public.knowledge_entries FOR UPDATE TO authenticated USING (public.is_hr()) WITH CHECK (public.is_hr());

-- lakad_invites (only the two people involved)
DROP POLICY IF EXISTS "lakad read" ON public.lakad_invites;
CREATE POLICY "lakad read" ON public.lakad_invites FOR SELECT TO authenticated USING (from_name = public.my_name() OR to_name = public.my_name());
DROP POLICY IF EXISTS "lakad insert" ON public.lakad_invites;
CREATE POLICY "lakad insert" ON public.lakad_invites FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "lakad update" ON public.lakad_invites;
CREATE POLICY "lakad update" ON public.lakad_invites FOR UPDATE TO authenticated USING (from_name = public.my_name() OR to_name = public.my_name()) WITH CHECK (from_name = public.my_name() OR to_name = public.my_name());

-- plan_done_notes (team can read done/plan; blockers live in their own table)
DROP POLICY IF EXISTS "notes read" ON public.plan_done_notes;
CREATE POLICY "notes read" ON public.plan_done_notes FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "notes insert" ON public.plan_done_notes;
CREATE POLICY "notes insert" ON public.plan_done_notes FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

-- plan_done_blockers (author + HR only)
DROP POLICY IF EXISTS "blockers read" ON public.plan_done_blockers;
CREATE POLICY "blockers read" ON public.plan_done_blockers FOR SELECT TO authenticated USING (public.is_hr() OR user_id = auth.uid());
DROP POLICY IF EXISTS "blockers insert" ON public.plan_done_blockers;
CREATE POLICY "blockers insert" ON public.plan_done_blockers FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "blockers update" ON public.plan_done_blockers;
CREATE POLICY "blockers update" ON public.plan_done_blockers FOR UPDATE TO authenticated USING (public.is_hr() OR user_id = auth.uid()) WITH CHECK (public.is_hr() OR user_id = auth.uid());

-- pugay_thanks (team wall, or private to sender + recipient)
DROP POLICY IF EXISTS "pugay read" ON public.pugay_thanks;
CREATE POLICY "pugay read" ON public.pugay_thanks FOR SELECT TO authenticated USING (visibility = 'team' OR from_name = public.my_name() OR to_name = public.my_name());
DROP POLICY IF EXISTS "pugay insert" ON public.pugay_thanks;
CREATE POLICY "pugay insert" ON public.pugay_thanks FOR INSERT TO authenticated WITH CHECK (true);

-- epadala_nominations (nominator + HR)
DROP POLICY IF EXISTS "nominations read" ON public.epadala_nominations;
CREATE POLICY "nominations read" ON public.epadala_nominations FOR SELECT TO authenticated USING (public.is_hr() OR nominated_by_name = public.my_name());
DROP POLICY IF EXISTS "nominations insert" ON public.epadala_nominations;
CREATE POLICY "nominations insert" ON public.epadala_nominations FOR INSERT TO authenticated WITH CHECK (true);

-- epadala_awards (recipient + HR; HR issues; recipient marks redeemed)
DROP POLICY IF EXISTS "awards read" ON public.epadala_awards;
CREATE POLICY "awards read" ON public.epadala_awards FOR SELECT TO authenticated USING (public.is_hr() OR recipient_name = public.my_name());
DROP POLICY IF EXISTS "awards insert" ON public.epadala_awards;
CREATE POLICY "awards insert" ON public.epadala_awards FOR INSERT TO authenticated WITH CHECK (public.is_hr());
DROP POLICY IF EXISTS "awards update" ON public.epadala_awards;
CREATE POLICY "awards update" ON public.epadala_awards FOR UPDATE TO authenticated USING (public.is_hr() OR recipient_name = public.my_name()) WITH CHECK (public.is_hr() OR recipient_name = public.my_name());

-- checkins (the two people involved + HR)
DROP POLICY IF EXISTS "checkins read" ON public.checkins;
CREATE POLICY "checkins read" ON public.checkins FOR SELECT TO authenticated USING (public.is_hr() OR requester_name = public.my_name() OR with_name = public.my_name());
DROP POLICY IF EXISTS "checkins insert" ON public.checkins;
CREATE POLICY "checkins insert" ON public.checkins FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "checkins update" ON public.checkins;
CREATE POLICY "checkins update" ON public.checkins FOR UPDATE TO authenticated USING (public.is_hr() OR requester_name = public.my_name() OR with_name = public.my_name()) WITH CHECK (public.is_hr() OR requester_name = public.my_name() OR with_name = public.my_name());

-- buddy_pairs (everyone reads; HR matches; people can request their own)
DROP POLICY IF EXISTS "buddy read" ON public.buddy_pairs;
CREATE POLICY "buddy read" ON public.buddy_pairs FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "buddy insert" ON public.buddy_pairs;
CREATE POLICY "buddy insert" ON public.buddy_pairs FOR INSERT TO authenticated WITH CHECK (public.is_hr() OR member_name = public.my_name());
DROP POLICY IF EXISTS "buddy delete" ON public.buddy_pairs;
CREATE POLICY "buddy delete" ON public.buddy_pairs FOR DELETE TO authenticated USING (public.is_hr());

-- interest_groups + group_posts (open to every signed-in member)
DROP POLICY IF EXISTS "groups read" ON public.interest_groups;
CREATE POLICY "groups read" ON public.interest_groups FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "groups insert" ON public.interest_groups;
CREATE POLICY "groups insert" ON public.interest_groups FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "groups update" ON public.interest_groups;
CREATE POLICY "groups update" ON public.interest_groups FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "gposts read" ON public.group_posts;
CREATE POLICY "gposts read" ON public.group_posts FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "gposts insert" ON public.group_posts;
CREATE POLICY "gposts insert" ON public.group_posts FOR INSERT TO authenticated WITH CHECK (true);

/* ───────────── Grants (authenticated only) ───────────── */

GRANT SELECT, INSERT, UPDATE, DELETE ON public.workhub_records TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.workhub_reassignments TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.workhub_tasks TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.workhub_sops TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.concern_routing TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.conflict_cases TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.knowledge_entries TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.lakad_invites TO authenticated;
GRANT SELECT, INSERT ON public.plan_done_notes TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.plan_done_blockers TO authenticated;
GRANT SELECT, INSERT ON public.pugay_thanks TO authenticated;
GRANT SELECT, INSERT ON public.epadala_nominations TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.epadala_awards TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.checkins TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.buddy_pairs TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.interest_groups TO authenticated;
GRANT SELECT, INSERT ON public.group_posts TO authenticated;

/* ───────────── Realtime (skip quietly if already added) ───────────── */

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'workhub_records', 'workhub_reassignments', 'workhub_tasks', 'workhub_sops', 'concern_routing', 'conflict_cases',
    'knowledge_entries', 'lakad_invites', 'plan_done_notes', 'plan_done_blockers', 'pugay_thanks', 'epadala_nominations',
    'epadala_awards', 'checkins', 'buddy_pairs', 'interest_groups', 'group_posts'
  ] LOOP
    BEGIN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
    EXCEPTION WHEN duplicate_object OR undefined_object THEN
      NULL;
    END;
  END LOOP;
END $$;
