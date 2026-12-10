/*
  # HR engagement tracking (round F)
  1. anonymous_feedback: status now Pending / In review / Resolved; adds first_response_at, resolved_at,
     escalated, escalated_at (system-logged response time + escalation to Management).
  2. Triggers: first HR reply stamps first_response_at; status change to Resolved stamps resolved_at.
  3. escalate_stale_feedback(p_days) flags unresolved items older than p_days (default 3).
  4. View v_feedback_response_times for reports.
  5. weekly_goals (Plan & Done: set Monday, check off by Friday). RLS: owner + HR.
*/
DO $$ DECLARE c record; BEGIN
  FOR c IN SELECT conname FROM pg_constraint WHERE conrelid = 'public.anonymous_feedback'::regclass AND contype = 'c' AND pg_get_constraintdef(oid) ILIKE '%status%'
  LOOP EXECUTE format('ALTER TABLE public.anonymous_feedback DROP CONSTRAINT %I', c.conname); END LOOP;
END $$;
UPDATE public.anonymous_feedback SET status = 'Pending' WHERE status = 'Open';
ALTER TABLE public.anonymous_feedback ALTER COLUMN status SET DEFAULT 'Pending';
ALTER TABLE public.anonymous_feedback ADD CONSTRAINT anonymous_feedback_status_chk CHECK (status IN ('Pending', 'In review', 'Resolved'));
ALTER TABLE public.anonymous_feedback
  ADD COLUMN IF NOT EXISTS first_response_at timestamptz,
  ADD COLUMN IF NOT EXISTS resolved_at timestamptz,
  ADD COLUMN IF NOT EXISTS escalated boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS escalated_at timestamptz;

CREATE OR REPLACE FUNCTION public.log_first_reply() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.anonymous_feedback SET first_response_at = COALESCE(first_response_at, now()),
    status = CASE WHEN status = 'Pending' THEN 'In review' ELSE status END WHERE id = NEW.feedback_id;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_log_first_reply ON public.anonymous_feedback_replies;
CREATE TRIGGER trg_log_first_reply AFTER INSERT ON public.anonymous_feedback_replies FOR EACH ROW EXECUTE FUNCTION public.log_first_reply();

CREATE OR REPLACE FUNCTION public.log_resolved() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.status = 'Resolved' AND OLD.status <> 'Resolved' THEN NEW.resolved_at := now(); NEW.escalated := false; END IF;
  IF NEW.status <> 'Resolved' THEN NEW.resolved_at := NULL; END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_log_resolved ON public.anonymous_feedback;
CREATE TRIGGER trg_log_resolved BEFORE UPDATE OF status ON public.anonymous_feedback FOR EACH ROW EXECUTE FUNCTION public.log_resolved();

CREATE OR REPLACE FUNCTION public.escalate_stale_feedback(p_days int DEFAULT 3) RETURNS int LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n int;
BEGIN
  UPDATE public.anonymous_feedback SET escalated = true, escalated_at = now()
   WHERE status <> 'Resolved' AND escalated = false AND created_at < now() - make_interval(days => p_days);
  GET DIAGNOSTICS n = ROW_COUNT; RETURN n;
END $$;
GRANT EXECUTE ON FUNCTION public.escalate_stale_feedback(int) TO authenticated;
-- Schedule daily if pg_cron is enabled:  select cron.schedule('escalate-feedback', '0 8 * * *', 'select public.escalate_stale_feedback(3)');

CREATE OR REPLACE VIEW public.v_feedback_response_times AS
SELECT id, category, status, created_at, first_response_at, resolved_at, escalated,
       round(extract(epoch FROM (first_response_at - created_at)) / 3600.0, 1) AS response_hours
FROM public.anonymous_feedback;

CREATE TABLE IF NOT EXISTS public.weekly_goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  author_name text NOT NULL,
  week_start text NOT NULL,
  goal text NOT NULL CHECK (char_length(goal) <= 140),
  done boolean NOT NULL DEFAULT false,
  done_at timestamptz
);
ALTER TABLE public.weekly_goals ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "goals read" ON public.weekly_goals;
CREATE POLICY "goals read" ON public.weekly_goals FOR SELECT TO authenticated USING (public.is_hr() OR author_name = public.my_name());
DROP POLICY IF EXISTS "goals write" ON public.weekly_goals;
CREATE POLICY "goals write" ON public.weekly_goals FOR INSERT TO authenticated WITH CHECK (author_name = public.my_name());
DROP POLICY IF EXISTS "goals update" ON public.weekly_goals;
CREATE POLICY "goals update" ON public.weekly_goals FOR UPDATE TO authenticated USING (author_name = public.my_name()) WITH CHECK (author_name = public.my_name());
DROP POLICY IF EXISTS "goals delete" ON public.weekly_goals;
CREATE POLICY "goals delete" ON public.weekly_goals FOR DELETE TO authenticated USING (author_name = public.my_name());
