/*
# Chat channels and private messages
- chat_messages.channel (text, default 'everyone') + index
- Public channels readable by every signed-in user; DM channels ('dm:name1|name2', lowercase display names) readable and writable only by the two people in them.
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
