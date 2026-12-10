/*
# Anonymous feedback: RLS policies + grants

1. Security
- Row Level Security policies on `anonymous_feedback`:
  - SELECT: any authenticated member can read all suggestions (shared team board).
  - INSERT: any authenticated member can submit; WITH CHECK ensures only the
    allowed columns/shape get in. No user column exists, so nothing is recorded
    about the author.
  - Deliberately no UPDATE or DELETE policies: posted feedback is immutable.
- Grants: SELECT + INSERT to `authenticated` only. `anon` gets nothing —
  you must be signed in to read or write.
*/