/*
# Suggestion status tracking (open / in review / resolved)

1. Modified Tables
- `anonymous_feedback`: add `status` (text, not null, default 'Open').
  Allowed values: 'Open', 'In review', 'Resolved'. Existing rows automatically
  read as 'Open' via the default.

2. Security
- RLS already enabled on `anonymous_feedback`.
- New policy "Authenticated members can update status": UPDATE for authenticated,
  USING (true) WITH CHECK (true) — HR updates the status from the app. The table
  has no identity columns, so anonymity is unchanged. Column-level control: the
  UPDATE grant is restricted to the `status` column only, so no one can edit or
  rewrite the suggestion text itself (posted feedback stays immutable).
- Grant: UPDATE limited to column `status` for `authenticated`.
*/
