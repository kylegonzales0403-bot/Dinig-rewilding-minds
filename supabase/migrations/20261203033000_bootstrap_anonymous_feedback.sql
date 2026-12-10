CREATE TABLE IF NOT EXISTS public.anonymous_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  content text NOT NULL CHECK (char_length(content) BETWEEN 1 AND 500),
  category text NOT NULL DEFAULT 'Suggestion'
    CHECK (category IN ('Concern', 'Suggestion', 'Opinion', 'Appreciation')),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.anonymous_feedback ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated members can read suggestions" ON public.anonymous_feedback;
CREATE POLICY "Authenticated members can read suggestions"
  ON public.anonymous_feedback FOR SELECT TO authenticated USING (false);

DROP POLICY IF EXISTS "Authenticated members can submit suggestions" ON public.anonymous_feedback;
CREATE POLICY "Authenticated members can submit suggestions"
  ON public.anonymous_feedback FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid()));

REVOKE ALL ON public.anonymous_feedback FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON public.anonymous_feedback TO authenticated;
