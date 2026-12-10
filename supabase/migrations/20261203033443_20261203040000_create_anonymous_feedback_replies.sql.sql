/*
# Anonymous feedback replies (HR response thread)

1. New Tables
- `anonymous_feedback_replies`
  - `id` (uuid, primary key, auto-generated)
  - `feedback_id` (uuid, not null, foreign key -> `anonymous_feedback.id` ON DELETE CASCADE) — the suggestion being answered
  - `content` (text, not null) — the HR reply text
  - `created_at` (timestamptz, default now())

2. Security
- Enable RLS on `anonymous_feedback_replies`.
- Policy "Authenticated members can read replies": SELECT for authenticated, USING (true) —
  employees see HR responses to the (already anonymous) suggestion board.
- Policy "Authenticated members can post replies": INSERT for authenticated, WITH CHECK (true).
  HR accountability is handled in the app (reply UI only shown to HR roles), not by storing an
  author column — keeps the whole thread identity-free.
- No UPDATE/DELETE policies: posted replies are immutable.
- Grants: SELECT, INSERT to `authenticated` only; anon (signed-out) access denied.
*/

CREATE TABLE IF NOT EXISTS public.anonymous_feedback_replies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  feedback_id uuid NOT NULL REFERENCES public.anonymous_feedback(id) ON DELETE CASCADE,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.anonymous_feedback_replies ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated members can read replies" ON public.anonymous_feedback_replies;
CREATE POLICY "Authenticated members can read replies"
ON public.anonymous_feedback_replies FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Authenticated members can post replies" ON public.anonymous_feedback_replies;
CREATE POLICY "Authenticated members can post replies"
ON public.anonymous_feedback_replies FOR INSERT
TO authenticated
WITH CHECK (true);

GRANT SELECT, INSERT ON public.anonymous_feedback_replies TO authenticated;
