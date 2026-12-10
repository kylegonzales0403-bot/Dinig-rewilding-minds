/*
# Anonymous feedback: RLS policies and grants

1. Security
- Enable RLS on `anonymous_feedback` and add two policies:
  - "Authenticated members can read suggestions" (SELECT TO authenticated, USING (true)):
    the suggestion board is shared with the whole signed-in team.
  - "Authenticated members can submit suggestions" (INSERT TO authenticated,
    WITH CHECK (true)): anyone signed in can post. The table has no owner column,
    so submissions stay anonymous.
- No UPDATE or DELETE policies by design: posted feedback is immutable.
- Grants: SELECT, INSERT to `authenticated` only. Anon (signed-out) access is
  denied — you must log in to read or write.
*/