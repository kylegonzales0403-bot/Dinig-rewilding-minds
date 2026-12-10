/*
# Chat channels and private messages

1. Plain-English explanation
- The office chat so far is one public room. This change adds channels (Everyone, Kapihan, HR Coordinators)
  and private direct-message threads, stored as a `channel` tag on each chat message.
- Public channels are readable/writable by every signed-in user.
- DM channels are named `dm:name1|name2` (lowercase display names) and only the two people in them
  can read or write there — enforced in the database, not the UI.

2. Modified tables
- `chat_messages`: add `channel text NOT NULL DEFAULT 'everyone'`, index `(channel, created_at)`,
  and a content length check (1–500 chars) replacing any prior constraint of the same purpose.

3. New functions
- `public.can_access_chat_channel(ch text)` — SECURITY DEFINER helper used by the row level security
  policies: returns true for public channels, and for DM channels only when the caller's profile
  display name (lowercased) is one of the two names in the channel id.
- Execute granted to `authenticated` only; revoked from the public.

4. Security changes (RLS)
- Replace the previous broad read policy with: "Read public channels and own DMs" (SELECT).
- Replace the previous broad insert policy with: "Send to public channels and own DMs" (INSERT),
  which also requires the message's user_id to be the caller.
- Realtime: ensure `chat_messages` is on the `supabase_realtime` publication so new messages
  stream to the app live.
*/

ALTER TABLE chat_messages ADD COLUMN IF NOT EXISTS channel text NOT NULL DEFAULT 'everyone';

ALTER TABLE chat_messages DROP CONSTRAINT IF EXISTS chat_messages_content_len;
ALTER TABLE chat_messages ADD CONSTRAINT chat_messages_content_len CHECK (char_length(content) BETWEEN 1 AND 500);

CREATE INDEX IF NOT EXISTS chat_messages_channel_created_idx ON chat_messages (channel, created_at);

CREATE OR REPLACE FUNCTION public.can_access_chat_channel(ch text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE WHEN ch LIKE 'dm:%' THEN EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND lower(p.display_name) = ANY (string_to_array(substr(ch, 4), '|'))) ELSE true END
$$;

REVOKE ALL ON FUNCTION public.can_access_chat_channel(text) FROM public;
GRANT EXECUTE ON FUNCTION public.can_access_chat_channel(text) TO authenticated;

DROP POLICY IF EXISTS "Anyone signed in can read chat" ON chat_messages;
CREATE POLICY "Read public channels and own DMs" ON chat_messages FOR SELECT TO authenticated USING (public.can_access_chat_channel(channel));

DROP POLICY IF EXISTS "Users can send chat" ON chat_messages;
CREATE POLICY "Send to public channels and own DMs" ON chat_messages FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id AND public.can_access_chat_channel(channel));

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'chat_messages') THEN ALTER PUBLICATION supabase_realtime ADD TABLE chat_messages; END IF; END $$;
