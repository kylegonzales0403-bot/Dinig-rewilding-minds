-- Employee accounts are the default. The profile role lock migration continues
-- to prevent users from changing their own role.
ALTER TABLE public.profiles ALTER COLUMN app_role SET DEFAULT 'Employee';
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_app_role_check;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_app_role_check
  CHECK (app_role IN ('Employee', 'Coordinator', 'Manager', 'Management'));

CREATE OR REPLACE FUNCTION public.create_employee_profile_for_new_user()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (
    NEW.id,
    COALESCE(
      NULLIF(BTRIM(NEW.raw_user_meta_data ->> 'display_name'), ''),
      NULLIF(SPLIT_PART(COALESCE(NEW.email, ''), '@', 1), ''),
      'Employee'
    )
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.create_employee_profile_for_new_user() FROM PUBLIC, anon, authenticated;
INSERT INTO public.profiles (id, display_name)
SELECT
  u.id,
  COALESCE(
    NULLIF(BTRIM(u.raw_user_meta_data ->> 'display_name'), ''),
    NULLIF(SPLIT_PART(COALESCE(u.email, ''), '@', 1), ''),
    'Employee'
  )
FROM auth.users u
LEFT JOIN public.profiles p ON p.id = u.id
WHERE p.id IS NULL
ON CONFLICT (id) DO NOTHING;

DROP TRIGGER IF EXISTS trg_create_employee_profile_for_new_user ON auth.users;
CREATE TRIGGER trg_create_employee_profile_for_new_user
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.create_employee_profile_for_new_user();

CREATE OR REPLACE FUNCTION public.is_hr() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT COALESCE((
    SELECT app_role IN ('Coordinator', 'Manager')
    FROM public.profiles WHERE id = auth.uid()
  ), false);
$$;

CREATE OR REPLACE FUNCTION public.is_hr_manager() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT COALESCE((
    SELECT app_role = 'Manager'
    FROM public.profiles WHERE id = auth.uid()
  ), false);
$$;

CREATE OR REPLACE FUNCTION public.is_hr_coordinator() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT COALESCE((
    SELECT app_role = 'Coordinator'
    FROM public.profiles WHERE id = auth.uid()
  ), false);
$$;

GRANT EXECUTE ON FUNCTION public.is_hr() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_hr_manager() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_hr_coordinator() TO authenticated;

-- Employee records are linked to auth identities; unlinked legacy records stay
-- visible to HR only until a manager or coordinator links them.
ALTER TABLE public.workhub_records
  ADD COLUMN IF NOT EXISTS employee_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;

DROP POLICY IF EXISTS "records read" ON public.workhub_records;
CREATE POLICY "records read" ON public.workhub_records
  FOR SELECT TO authenticated
  USING (public.is_hr() OR employee_id = auth.uid());
DROP POLICY IF EXISTS "records insert" ON public.workhub_records;
CREATE POLICY "records insert" ON public.workhub_records
  FOR INSERT TO authenticated WITH CHECK (public.is_hr());
DROP POLICY IF EXISTS "records update" ON public.workhub_records;
CREATE POLICY "records update" ON public.workhub_records
  FOR UPDATE TO authenticated USING (public.is_hr()) WITH CHECK (public.is_hr());
DROP POLICY IF EXISTS "records delete" ON public.workhub_records;
CREATE POLICY "records delete" ON public.workhub_records
  FOR DELETE TO authenticated USING (public.is_hr());

CREATE TABLE IF NOT EXISTS public.employee_grievances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  assigned_to uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  category text NOT NULL,
  subject text NOT NULL CHECK (char_length(subject) BETWEEN 1 AND 160),
  details text NOT NULL CHECK (char_length(details) BETWEEN 1 AND 5000),
  status text NOT NULL DEFAULT 'Received'
    CHECK (status IN ('Received', 'In review', 'Awaiting employee', 'Resolved')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.employee_grievance_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  grievance_id uuid NOT NULL REFERENCES public.employee_grievances(id) ON DELETE CASCADE,
  author_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  content text NOT NULL CHECK (char_length(content) BETWEEN 1 AND 5000),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.employee_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  grievance_id uuid NOT NULL REFERENCES public.employee_grievances(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('assigned', 'status', 'reply')),
  message text NOT NULL,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.can_access_employee_grievance(p_grievance_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.employee_grievances g
    WHERE g.id = p_grievance_id
      AND (
        g.employee_id = auth.uid()
        OR public.is_hr_manager()
        OR (public.is_hr_coordinator() AND g.assigned_to = auth.uid())
      )
  );
$$;
GRANT EXECUTE ON FUNCTION public.can_access_employee_grievance(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.guard_employee_grievance_update()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  IF NEW.employee_id IS DISTINCT FROM OLD.employee_id
     OR NEW.category IS DISTINCT FROM OLD.category
     OR NEW.subject IS DISTINCT FROM OLD.subject
     OR NEW.details IS DISTINCT FROM OLD.details
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Grievance report fields cannot be changed';
  END IF;

  IF NEW.assigned_to IS DISTINCT FROM OLD.assigned_to THEN
    IF NOT public.is_hr_manager() THEN
      RAISE EXCEPTION 'Only an HR Manager can assign grievances';
    END IF;
    IF NEW.assigned_to IS NOT NULL AND NOT EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = NEW.assigned_to AND app_role = 'Coordinator'
    ) THEN
      RAISE EXCEPTION 'Grievances can only be assigned to an HR Coordinator';
    END IF;
  END IF;

  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.notify_employee_grievance_update()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  IF NEW.assigned_to IS DISTINCT FROM OLD.assigned_to AND NEW.assigned_to IS NOT NULL THEN
    INSERT INTO public.employee_notifications (recipient_id, grievance_id, kind, message)
    VALUES (NEW.employee_id, NEW.id, 'assigned', 'Your grievance has been assigned to an HR Coordinator.');
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.employee_notifications (recipient_id, grievance_id, kind, message)
    VALUES (NEW.employee_id, NEW.id, 'status', 'There is an update to your grievance status.');
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.notify_employee_grievance_reply()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_employee_id uuid;
BEGIN
  SELECT employee_id INTO v_employee_id
  FROM public.employee_grievances WHERE id = NEW.grievance_id;
  IF public.is_hr() AND v_employee_id IS NOT NULL THEN
    INSERT INTO public.employee_notifications (recipient_id, grievance_id, kind, message)
    VALUES (v_employee_id, NEW.grievance_id, 'reply', 'HR has replied to your grievance.');
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_employee_grievance_update ON public.employee_grievances;
CREATE TRIGGER trg_guard_employee_grievance_update
  BEFORE UPDATE ON public.employee_grievances
  FOR EACH ROW EXECUTE FUNCTION public.guard_employee_grievance_update();
DROP TRIGGER IF EXISTS trg_notify_employee_grievance_update ON public.employee_grievances;
CREATE TRIGGER trg_notify_employee_grievance_update
  AFTER UPDATE ON public.employee_grievances
  FOR EACH ROW EXECUTE FUNCTION public.notify_employee_grievance_update();
DROP TRIGGER IF EXISTS trg_notify_employee_grievance_reply ON public.employee_grievance_messages;
CREATE TRIGGER trg_notify_employee_grievance_reply
  AFTER INSERT ON public.employee_grievance_messages
  FOR EACH ROW EXECUTE FUNCTION public.notify_employee_grievance_reply();

ALTER TABLE public.employee_grievances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_grievance_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "employees read own grievances" ON public.employee_grievances;
CREATE POLICY "employees read own grievances" ON public.employee_grievances
  FOR SELECT TO authenticated
  USING (
    employee_id = auth.uid()
    OR public.is_hr_manager()
    OR (public.is_hr_coordinator() AND assigned_to = auth.uid())
  );
DROP POLICY IF EXISTS "employees submit own grievances" ON public.employee_grievances;
CREATE POLICY "employees submit own grievances" ON public.employee_grievances
  FOR INSERT TO authenticated
  WITH CHECK (
    employee_id = auth.uid()
    AND assigned_to IS NULL
    AND status = 'Received'
    AND (SELECT app_role = 'Employee' FROM public.profiles WHERE id = auth.uid())
  );
DROP POLICY IF EXISTS "hr update grievances" ON public.employee_grievances;
CREATE POLICY "hr update grievances" ON public.employee_grievances
  FOR UPDATE TO authenticated
  USING (public.is_hr_manager() OR (public.is_hr_coordinator() AND assigned_to = auth.uid()))
  WITH CHECK (public.is_hr_manager() OR (public.is_hr_coordinator() AND assigned_to = auth.uid()));

DROP POLICY IF EXISTS "read accessible grievance messages" ON public.employee_grievance_messages;
CREATE POLICY "read accessible grievance messages" ON public.employee_grievance_messages
  FOR SELECT TO authenticated
  USING (public.can_access_employee_grievance(grievance_id));
DROP POLICY IF EXISTS "post accessible grievance messages" ON public.employee_grievance_messages;
CREATE POLICY "post accessible grievance messages" ON public.employee_grievance_messages
  FOR INSERT TO authenticated
  WITH CHECK (
    author_id = auth.uid()
    AND public.can_access_employee_grievance(grievance_id)
    AND (
      public.is_hr()
      OR EXISTS (
        SELECT 1 FROM public.employee_grievances g
        WHERE g.id = grievance_id AND g.employee_id = auth.uid() AND g.status <> 'Resolved'
      )
    )
  );

DROP POLICY IF EXISTS "read own employee notifications" ON public.employee_notifications;
CREATE POLICY "read own employee notifications" ON public.employee_notifications
  FOR SELECT TO authenticated USING (recipient_id = auth.uid());
DROP POLICY IF EXISTS "mark own employee notifications read" ON public.employee_notifications;
CREATE POLICY "mark own employee notifications read" ON public.employee_notifications
  FOR UPDATE TO authenticated
  USING (recipient_id = auth.uid())
  WITH CHECK (recipient_id = auth.uid());

GRANT SELECT, INSERT, UPDATE ON public.employee_grievances TO authenticated;
GRANT SELECT, INSERT ON public.employee_grievance_messages TO authenticated;
GRANT SELECT ON public.employee_notifications TO authenticated;
REVOKE UPDATE ON public.employee_notifications FROM authenticated;
GRANT UPDATE (read_at) ON public.employee_notifications TO authenticated;
REVOKE DELETE ON public.employee_grievances, public.employee_grievance_messages,
  public.employee_notifications FROM authenticated;
REVOKE INSERT, DELETE ON public.employee_notifications FROM authenticated;

-- Anonymous suggestions remain shared and anonymous, but only HR staff can
-- reply or change their status.
DO $$
BEGIN
  IF to_regclass('public.anonymous_feedback') IS NOT NULL THEN
    EXECUTE 'DROP POLICY IF EXISTS "Authenticated members can update status" ON public.anonymous_feedback';
    EXECUTE 'CREATE POLICY "Authenticated members can update status" ON public.anonymous_feedback
      FOR UPDATE TO authenticated USING (public.is_hr()) WITH CHECK (public.is_hr())';
  END IF;
  IF to_regclass('public.anonymous_feedback_replies') IS NOT NULL THEN
    EXECUTE 'DROP POLICY IF EXISTS "Authenticated members can post replies" ON public.anonymous_feedback_replies';
    EXECUTE 'CREATE POLICY "Authenticated members can post replies" ON public.anonymous_feedback_replies
      FOR INSERT TO authenticated WITH CHECK (public.is_hr())';
  END IF;
END;
$$;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'employee_grievances'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.employee_grievances;
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'employee_grievance_messages'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.employee_grievance_messages;
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'employee_notifications'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.employee_notifications;
    END IF;
  END IF;
END;
$$;
