/*
# Anonymous feedback suggestion box

1. New Tables
- `anonymous_feedback`
  - `id` (uuid, primary key, auto-generated)
  - `content` (text, not null) — the suggestion or concern itself
  - `category` (text, not null, default 'Suggestion') — Concern / Suggestion / Opinion / Appreciation
  - `created_at` (timestamptz, default now())

2. Security
- Enable RLS on `anonymous_feedback`.
- Policy "Authenticated members can read suggestions": SELECT for authenticated, USING (true) —
  the suggestion board is shared with the whole signed-in team.
- Policy "Authenticated members can submit suggestions": INSERT for authenticated, WITH CHECK (true).
- The table deliberately has NO owner/user column, so nothing in a row can be
  linked back to the author — submissions are truly anonymous.
- No UPDATE or DELETE policies by design: posted feedback is immutable.
- Grants: SELECT, INSERT to `authenticated` only; anon (signed-out) access denied.
*/