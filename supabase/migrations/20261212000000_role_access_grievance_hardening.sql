-- Employee records are visible to HR and the linked employee, but only
-- Managers can create or change them.
DROP POLICY IF EXISTS "records read" ON public.workhub_records;
CREATE POLICY "records read" ON public.workhub_records
  FOR SELECT TO authenticated
  USING (public.is_hr() OR employee_id = auth.uid());

DROP POLICY IF EXISTS "records insert" ON public.workhub_records;
CREATE POLICY "records insert" ON public.workhub_records
  FOR INSERT TO authenticated WITH CHECK (public.is_hr_manager());
DROP POLICY IF EXISTS "records update" ON public.workhub_records;
CREATE POLICY "records update" ON public.workhub_records
  FOR UPDATE TO authenticated
  USING (public.is_hr_manager()) WITH CHECK (public.is_hr_manager());
DROP POLICY IF EXISTS "records delete" ON public.workhub_records;
CREATE POLICY "records delete" ON public.workhub_records
  FOR DELETE TO authenticated USING (public.is_hr_manager());
REVOKE DELETE ON public.workhub_records FROM authenticated;

DROP POLICY IF EXISTS "reassign read" ON public.workhub_reassignments;
CREATE POLICY "reassign read" ON public.workhub_reassignments
  FOR SELECT TO authenticated
  USING (public.is_hr() OR employee_name = public.my_name());
DROP POLICY IF EXISTS "reassign insert" ON public.workhub_reassignments;
CREATE POLICY "reassign insert" ON public.workhub_reassignments
  FOR INSERT TO authenticated WITH CHECK (public.is_hr_manager());
DROP POLICY IF EXISTS "reassign update" ON public.workhub_reassignments;
CREATE POLICY "reassign update" ON public.workhub_reassignments
  FOR UPDATE TO authenticated
  USING (public.is_hr_manager()) WITH CHECK (public.is_hr_manager());
REVOKE DELETE ON public.workhub_reassignments FROM authenticated;

-- Keep suggestion text and replies out of employee and Management reads.
DROP POLICY IF EXISTS "Authenticated members can read suggestions" ON public.anonymous_feedback;
CREATE POLICY "Authenticated members can read suggestions"
  ON public.anonymous_feedback FOR SELECT TO authenticated
  USING (public.is_hr());
DROP POLICY IF EXISTS "Authenticated members can submit suggestions" ON public.anonymous_feedback;
CREATE POLICY "Authenticated members can submit suggestions"
  ON public.anonymous_feedback FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid()));
DROP POLICY IF EXISTS "Authenticated members can update status" ON public.anonymous_feedback;
CREATE POLICY "Authenticated members can update status"
  ON public.anonymous_feedback FOR UPDATE TO authenticated
  USING (public.is_hr()) WITH CHECK (public.is_hr());
REVOKE ALL ON public.anonymous_feedback FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE (status) ON public.anonymous_feedback TO authenticated;

DROP POLICY IF EXISTS "Authenticated members can read replies" ON public.anonymous_feedback_replies;
CREATE POLICY "Authenticated members can read replies"
  ON public.anonymous_feedback_replies FOR SELECT TO authenticated
  USING (public.is_hr());
DROP POLICY IF EXISTS "Authenticated members can post replies" ON public.anonymous_feedback_replies;
CREATE POLICY "Authenticated members can post replies"
  ON public.anonymous_feedback_replies FOR INSERT TO authenticated
  WITH CHECK (public.is_hr());
REVOKE ALL ON public.anonymous_feedback_replies FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON public.anonymous_feedback_replies TO authenticated;

REVOKE ALL ON FUNCTION public.escalate_stale_feedback(integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.v_feedback_response_times FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS public.employee_grievance_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  grievance_id uuid NOT NULL REFERENCES public.employee_grievances(id) ON DELETE CASCADE,
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  event_type text NOT NULL CHECK (event_type IN ('status', 'assignment')),
  old_status text,
  new_status text,
  old_assigned_to uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  new_assigned_to uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.employee_grievance_events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "read accessible grievance events" ON public.employee_grievance_events;
CREATE POLICY "read accessible grievance events" ON public.employee_grievance_events
  FOR SELECT TO authenticated
  USING (public.can_access_employee_grievance(grievance_id));
REVOKE ALL ON public.employee_grievance_events FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.employee_grievance_events TO authenticated;

CREATE OR REPLACE FUNCTION public.log_employee_grievance_event()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.employee_grievance_events
      (grievance_id, actor_id, event_type, old_status, new_status)
    VALUES (NEW.id, auth.uid(), 'status', OLD.status, NEW.status);
  END IF;

  IF NEW.assigned_to IS DISTINCT FROM OLD.assigned_to THEN
    INSERT INTO public.employee_grievance_events
      (grievance_id, actor_id, event_type, old_assigned_to, new_assigned_to)
    VALUES (NEW.id, auth.uid(), 'assignment', OLD.assigned_to, NEW.assigned_to);
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.log_employee_grievance_event() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS trg_log_employee_grievance_event ON public.employee_grievances;
CREATE TRIGGER trg_log_employee_grievance_event
  AFTER UPDATE ON public.employee_grievances
  FOR EACH ROW EXECUTE FUNCTION public.log_employee_grievance_event();

CREATE OR REPLACE FUNCTION public.management_feedback_summary()
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_result jsonb;
  v_category_counts jsonb;
  v_feedback_total integer;
  v_open_total integer;
  v_resolved_total integer;
  v_escalated_total integer;
  v_response_count integer;
  v_average_response_hours numeric;
  v_response_within_target integer;
  v_weekly_goals_done integer;
  v_weekly_goals_total integer;
  v_invites_done integer;
  v_invites_total integer;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND app_role = 'Management'
  ) THEN
    RAISE EXCEPTION 'Management role required' USING ERRCODE = '42501';
  END IF;

  SELECT
    count(*)::integer,
    count(*) FILTER (WHERE status <> 'Resolved')::integer,
    count(*) FILTER (WHERE status = 'Resolved')::integer,
    count(*) FILTER (WHERE escalated)::integer,
    count(*) FILTER (WHERE first_response_at IS NOT NULL)::integer,
    round(avg(extract(epoch FROM (first_response_at - created_at)) / 3600.0)::numeric, 1),
    count(*) FILTER (
      WHERE first_response_at IS NOT NULL
        AND first_response_at <= created_at + interval '48 hours'
    )::integer
  INTO v_feedback_total, v_open_total, v_resolved_total, v_escalated_total,
    v_response_count, v_average_response_hours, v_response_within_target
  FROM public.anonymous_feedback;

  SELECT coalesce(jsonb_object_agg(category, category_total), '{}'::jsonb)
  INTO v_category_counts
  FROM (
    SELECT category, count(*)::integer AS category_total
    FROM public.anonymous_feedback
    GROUP BY category
  ) counts;

  SELECT count(*) FILTER (WHERE done)::integer, count(*)::integer
  INTO v_weekly_goals_done, v_weekly_goals_total
  FROM public.weekly_goals;

  SELECT count(*) FILTER (WHERE status IN ('Accepted', 'Done'))::integer, count(*)::integer
  INTO v_invites_done, v_invites_total
  FROM public.lakad_invites;

  v_result := jsonb_build_object(
    'feedback_total', coalesce(v_feedback_total, 0),
    'open_total', coalesce(v_open_total, 0),
    'resolved_total', coalesce(v_resolved_total, 0),
    'escalated_total', coalesce(v_escalated_total, 0),
    'category_counts', coalesce(v_category_counts, '{}'::jsonb),
    'theme_counts', '{}'::jsonb,
    'response_count', coalesce(v_response_count, 0),
    'average_response_hours', v_average_response_hours,
    'response_within_target', coalesce(v_response_within_target, 0),
    'weekly_goals_done', coalesce(v_weekly_goals_done, 0),
    'weekly_goals_total', coalesce(v_weekly_goals_total, 0),
    'invites_done', coalesce(v_invites_done, 0),
    'invites_total', coalesce(v_invites_total, 0)
  );
  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.management_feedback_summary() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.management_feedback_summary() TO authenticated;
