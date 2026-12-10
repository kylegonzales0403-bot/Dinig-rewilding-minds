-- Confidential conflict cases are visible to their reporter and HR Managers.
-- Coordinators can work their assigned employee grievances, but cannot browse
-- organization-wide conflict case details or change case outcomes.
DROP POLICY IF EXISTS "cases read" ON public.conflict_cases;
CREATE POLICY "cases read" ON public.conflict_cases
  FOR SELECT TO authenticated
  USING (public.is_hr_manager() OR user_id = auth.uid());

DROP POLICY IF EXISTS "cases update" ON public.conflict_cases;
CREATE POLICY "cases update" ON public.conflict_cases
  FOR UPDATE TO authenticated
  USING (public.is_hr_manager())
  WITH CHECK (public.is_hr_manager());
