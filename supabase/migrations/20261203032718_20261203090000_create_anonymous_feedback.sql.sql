/*
# Anonymous feedback (suggestion box)

1. New Tables
- `anonymous_feedback`
  - `id` (uuid, primary key, auto-generated)
  - `content` (text, not null) — the suggestion/feedback message itself
  - `category` (text, not null, default 'Suggestion') — Concern / Suggestion / Opinion / Appreciation
  - `created_at` (timestamptz, default now())

2. Security
- Enable RLS on `anonymous_feedback`.
- Grant SELECT + INSERT to `authenticated` (the app requires sign-in).
- Policies: any signed-in member can read the shared suggestion list and
  insert new entries. No UPDATE/DELETE — feedback cannot be edited or
  removed once posted.
- IMPORTANT: the table deliberately has NO owner/user column. Nothing in a
  row can be linked back to the person who submitted it, so submissions are
  truly anonymous — the database itself never records who wrote what.
*/