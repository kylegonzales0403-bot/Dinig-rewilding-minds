/*
# Create profiles and chat_messages tables

1. New Tables
- `profiles` — one row per signed-up user.
  - `id` (uuid, primary key, matches auth.users id)
  - `display_name` (text, not null) — name shown in the office and chat
  - `created_at` (timestamp)
- `chat_messages` — office-wide chat, one row per message.
  - `id` (uuid, primary key)
  - `user_id` (uuid, not null, defaults to the authenticated user)
  - `display_name` (text, not null) — sender name at send time
  - `content` (text, not null) — the message text
  - `created_at` (timestamp)

2. Security
- Enable RLS on both tables.
- profiles: authenticated users can read all profiles (needed to show who is chatting)
  but only insert/update their own row. No deletes.
- chat_messages: authenticated users can read and insert; updates and deletes are not granted.
- All policies scoped TO authenticated only — this app requires sign-in.
- Grants limited to the verbs the app uses, for authenticated only.
- No anon policies: unauthenticated visitors cannot read or write anything.
*/

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON profiles TO authenticated;
GRANT SELECT, INSERT ON chat_messages TO authenticated;

DROP POLICY IF EXISTS "Users can read all profiles" ON profiles;
CREATE POLICY "Users can read all profiles"
ON profiles FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
CREATE POLICY "Users can insert own profile"
ON profiles FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
CREATE POLICY "Users can update own profile"
ON profiles FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Anyone signed in can read chat" ON chat_messages;
CREATE POLICY "Anyone signed in can read chat"
ON chat_messages FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Users can send chat" ON chat_messages;
CREATE POLICY "Users can send chat"
ON chat_messages FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);
