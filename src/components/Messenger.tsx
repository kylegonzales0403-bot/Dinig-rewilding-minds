import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, Hash, MessageCircle, Search, Send, Smile, Users, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { COORDS } from '@/data/dinig';
import { contrastTextColor } from '@/lib/utils';

/**
 * Messenger — one chat for the whole office (channels + direct messages).
 * Storage: Supabase table chat_messages (column `channel`), realtime INSERT feed.
 * Without the `channel` column it falls back to one public room; without Supabase it uses localStorage + BroadcastChannel.
 */
export type MPeer = { name: string; status: string; self: boolean };
type Msg = { id: string; display_name: string; content: string; created_at: string; channel: string };
type Props = { me: string; peers: MPeer[] };

const CHANNELS = [
  { id: 'everyone', name: 'Everyone', desc: 'The whole DINIG office' },
  { id: 'kapihan', name: 'Kapihan', desc: 'Casual chat & coffee talk' },
  { id: 'hr', name: 'HR Coordinators', desc: 'Work updates & feedback' },
];
const EMOJI = ['👍', '❤️', '😂', '🎉', '☕', '🙏', '👏', '🔥', '😊', '😮', '💡', '✅'];
const LS = 'dinig.msgs';
const RD = 'dinig.reads';
const dmId = (a: string, b: string) => 'dm:' + [a, b].map((s) => s.toLowerCase()).sort().join('|');
const isDm = (c: string) => c.startsWith('dm:');
const hue = (s: string) => [...s].reduce((a, c) => a + c.charCodeAt(0) * 7, 0) % 360;
const initials = (n: string) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || '?';
const clock = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const dayLabel = (iso: string) => { const d = new Date(iso), t = new Date(); return d.toDateString() === t.toDateString() ? 'Today' : d.toLocaleDateString([], { month: 'short', day: 'numeric' }); };

function Avatar({ name, size = 32, online }: { name: string; size?: number; online?: boolean }) {
  const c = COORDS.find((x) => x.name === name);
  const bg = c ? c.color : `hsl(${hue(name)} 55% 48%)`;
  return (
    <span className="relative inline-flex shrink-0" style={{ width: size, height: size }}>
      <span className="flex h-full w-full items-center justify-center rounded-full font-bold" style={{ background: bg, color: contrastTextColor(bg), fontSize: size * 0.38 }}>{initials(name)}</span>
      {online !== undefined && <span className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white ${online ? 'bg-emerald-500' : 'bg-neutral-300'}`} />}
    </span>
  );
}

export default function Messenger({ me, peers }: Props) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<string | null>(null);
  const [all, setAll] = useState<Msg[]>([]);
  const [draft, setDraft] = useState('');
  const [emoji, setEmoji] = useState(false);
  const [q, setQ] = useState('');
  const [legacy, setLegacy] = useState(false);
  const [typing, setTyping] = useState<Record<string, number>>({});
  const [reads, setReads] = useState<Record<string, string>>(() => { try { return JSON.parse(localStorage.getItem(RD) || '{}') as Record<string, string>; } catch { return {}; } });
  const end = useRef<HTMLDivElement>(null);
  const bc = useRef<BroadcastChannel | null>(null);
  const tch = useRef<ReturnType<NonNullable<typeof supabase>['channel']> | null>(null);
  const lastType = useRef(0);
  const viewRef = useRef(view); viewRef.current = view;
  const openRef = useRef(open); openRef.current = open;
  const ingest = useCallback((m: Msg) => {
    setAll((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m].slice(-400)));
  }, []);

  // Load history + realtime feed.
  useEffect(() => {
    if (!me) return;
    if (!supabase) {
      try { setAll(JSON.parse(localStorage.getItem(LS) || '[]') as Msg[]); } catch { /* empty */ }
      if (typeof BroadcastChannel === 'undefined') return;
      const b = new BroadcastChannel('dinig-messenger'); bc.current = b;
      b.onmessage = (e: MessageEvent<{ t: string; m?: Msg; n?: string; c?: string }>) => {
        if (e.data.t === 'msg' && e.data.m) ingest(e.data.m);
        if (e.data.t === 'typing' && e.data.n && e.data.n !== me) setTyping((p) => ({ ...p, [`${e.data.c}|${e.data.n}`]: Date.now() }));
      };
      return () => { b.close(); bc.current = null; };
    }
    const db = supabase;
    let dead = false;
    (async () => {
      let rows: Msg[] = [];
      const r = await db.from('chat_messages').select('id, display_name, content, created_at, channel').order('created_at', { ascending: true }).limit(300);
      if (r.error) {
        setLegacy(true);
        const r2 = await db.from('chat_messages').select('id, display_name, content, created_at').order('created_at', { ascending: true }).limit(300);
        rows = ((r2.data ?? []) as Omit<Msg, 'channel'>[]).map((x) => ({ ...x, channel: 'everyone' }));
      } else rows = (r.data ?? []) as Msg[];
      if (!dead) setAll(rows);
    })();
    const ch = db.channel('dinig-messenger').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages' }, (p) => {
      const row = p.new as Partial<Msg>;
      ingest({ id: String(row.id), display_name: String(row.display_name), content: String(row.content), created_at: String(row.created_at), channel: row.channel ?? 'everyone' });
    }).subscribe();
    const t = db.channel('dinig-typing').on('broadcast', { event: 'typing' }, ({ payload }) => {
      const p = payload as { n: string; c: string };
      if (p.n !== me) setTyping((s) => ({ ...s, [`${p.c}|${p.n}`]: Date.now() }));
    }).subscribe();
    tch.current = t;
    return () => { dead = true; void db.removeChannel(ch); void db.removeChannel(t); tch.current = null; };
  }, [me, ingest]);

  useEffect(() => { const i = window.setInterval(() => setTyping((p) => { const n = { ...p }; let ch = false; Object.keys(n).forEach((k) => { if (Date.now() - n[k] > 3500) { delete n[k]; ch = true; } }); return ch ? n : p; }), 1500); return () => window.clearInterval(i); }, []);

  // Let other parts of the app open a conversation: window.dispatchEvent(new CustomEvent('dinig:open-chat', { detail: { name } }))
  useEffect(() => {
    const h = (e: Event) => { const d = (e as CustomEvent<{ name?: string; channel?: string }>).detail || {}; setOpen(true); setView(d.name && d.name !== me ? dmId(me, d.name) : d.channel ?? 'everyone'); };
    window.addEventListener('dinig:open-chat', h);
    return () => window.removeEventListener('dinig:open-chat', h);
  }, [me]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && openRef.current) setOpen(false); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, []);

  const markRead = useCallback((c: string) => setReads((r) => { const n = { ...r, [c]: new Date().toISOString() }; try { localStorage.setItem(RD, JSON.stringify(n)); } catch { /* ignore */ } return n; }), []);
  const thread = useMemo(() => (view ? all.filter((m) => m.channel === view) : []), [all, view]);
  useEffect(() => { if (open && view) { markRead(view); end.current?.scrollIntoView({ block: 'end' }); } }, [open, view, thread.length, markRead]);

  const unread = useCallback((c: string) => all.filter((m) => m.channel === c && m.display_name !== me && m.created_at > (reads[c] ?? '1970')).length, [all, reads, me]);
  const mine = useCallback((c: string) => !isDm(c) || c.slice(3).split('|').includes(me.toLowerCase()), [me]);
  const total = all.filter((m) => mine(m.channel) && m.display_name !== me && m.created_at > (reads[m.channel] ?? '1970')).length;

  const send = (text: string) => {
    const content = text.trim().slice(0, 500);
    if (!content || !view) return;
    setDraft(''); setEmoji(false);
    const row: Msg = { id: `l-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, display_name: me, content, created_at: new Date().toISOString(), channel: view };
    if (!supabase) { const next = [...all, row].slice(-400); setAll(next); try { localStorage.setItem(LS, JSON.stringify(next)); } catch { /* ignore */ } bc.current?.postMessage({ t: 'msg', m: row }); return; }
    setAll((p) => [...p, row]);
    void supabase.from('chat_messages').insert(legacy ? { display_name: me, content } : { display_name: me, content, channel: view }).select('id').single().then(({ data, error }) => {
      if (error) { setAll((p) => p.filter((x) => x.id !== row.id)); return; }
      if (data) setAll((p) => p.map((x) => (x.id === row.id ? { ...x, id: String((data as { id: string }).id) } : x)).filter((x, i, a) => a.findIndex((y) => y.id === x.id) === i));
    });
  };
  const ping = () => {
    if (!view || Date.now() - lastType.current < 1500) return; lastType.current = Date.now();
    if (supabase) void tch.current?.send({ type: 'broadcast', event: 'typing', payload: { n: me, c: view } }); else bc.current?.postMessage({ t: 'typing', n: me, c: view });
  };

  const online = new Set(peers.filter((p) => !p.self).map((p) => p.name));
  const people = useMemo(() => {
    const names = new Set<string>([...peers.map((p) => p.name), ...COORDS.map((c) => c.name)]); names.delete(me);
    return [...names].filter((n) => n.toLowerCase().includes(q.toLowerCase())).sort((a, b) => Number(online.has(b)) - Number(online.has(a)) || a.localeCompare(b));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [peers, me, q]);
  const last = (c: string) => { const l = [...all].reverse().find((m) => m.channel === c); return l ? `${l.display_name === me ? 'You: ' : ''}${l.content}` : 'No messages yet'; };
  const dmPeer = view && isDm(view) ? view.slice(3).split('|').find((x) => x !== me.toLowerCase()) : undefined;
  const dmName = dmPeer ? (people.find((n) => n.toLowerCase() === dmPeer) ?? COORDS.find((c) => c.name.toLowerCase() === dmPeer)?.name ?? dmPeer) : 'Direct message';
  const title = !view ? 'Chats' : isDm(view) ? dmName : CHANNELS.find((c) => c.id === view)?.name ?? view;
  const who = Object.keys(typing).filter((k) => k.startsWith(`${view}|`)).map((k) => k.split('|')[1]);
  const locked = legacy && view !== null && view !== 'everyone';

  if (!me) return null;
  return (
    <>
      <style>{`@keyframes msgr-in{from{opacity:0;transform:translateY(12px) scale(.97)}to{opacity:1;transform:none}}@keyframes msgr-dot{0%,80%,100%{opacity:.25}40%{opacity:1}}.msgr-in{animation:msgr-in .22s cubic-bezier(.2,.8,.2,1)}`}</style>
      <button onClick={() => setOpen((o) => !o)} aria-label={open ? 'Close chat' : 'Open chat'} className="fixed bottom-4 right-4 z-[60] flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#B8003F] to-[#7A0029] text-white shadow-xl transition hover:scale-105 active:scale-95">
        {open ? <X size={24} /> : <MessageCircle size={26} />}
        {!open && total > 0 && <span className="absolute -right-1 -top-1 flex h-6 min-w-6 items-center justify-center rounded-full border-2 border-white bg-[#F2A93B] px-1 text-[11px] font-extrabold text-[#2B2B33]">{total > 99 ? '99+' : total}</span>}
      </button>
      {open && (
        <section role="dialog" aria-label="Messenger" className="msgr-in fixed inset-0 z-[70] flex flex-col overflow-hidden bg-white sm:inset-auto sm:bottom-20 sm:right-4 sm:h-[34rem] sm:max-h-[calc(100vh-6rem)] sm:w-[23.5rem] sm:rounded-2xl sm:border sm:border-[#F0E2E4] sm:shadow-2xl">
          <header className="flex items-center gap-2 border-b border-[#F0E2E4] bg-white px-3 py-2.5">
            {view ? <button onClick={() => setView(null)} aria-label="Back to chats" className="rounded-full p-1.5 text-[#B8003F] hover:bg-[#FFF1F4]"><ChevronLeft size={20} /></button> : null}
            {view && (isDm(view) ? <Avatar name={title} size={34} online={online.has(title)} /> : <span className="flex h-[34px] w-[34px] items-center justify-center rounded-full bg-[#FFF1F4] text-[#B8003F]"><Hash size={18} /></span>)}
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-extrabold text-[#2B2B33]">{title}</p>
              <p className="truncate text-[11px] text-neutral-500">{!view ? `${online.size + 1} online now` : isDm(view) ? (online.has(title) ? 'Active now' : 'Offline · they will see it later') : CHANNELS.find((c) => c.id === view)?.desc}</p>
            </div>
            <button onClick={() => setOpen(false)} aria-label="Close" className="rounded-full p-1.5 text-neutral-500 hover:bg-neutral-100 sm:hidden"><X size={20} /></button>
          </header>
          {!view ? (
            <div className="flex-1 overflow-y-auto">
              <div className="p-3"><label className="flex items-center gap-2 rounded-full bg-neutral-100 px-3 py-2 text-sm"><Search size={15} className="text-neutral-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search people" className="w-full bg-transparent outline-none placeholder:text-neutral-400" /></label></div>
              <p className="flex items-center gap-1.5 px-4 pb-1 text-[11px] font-bold uppercase tracking-wider text-neutral-400"><Users size={12} /> Channels</p>
              {CHANNELS.filter((c) => c.name.toLowerCase().includes(q.toLowerCase())).map((c) => (
                <button key={c.id} onClick={() => setView(c.id)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-[#FFF6EE]">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#FFF1F4] text-[#B8003F]"><Hash size={20} /></span>
                  <span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold text-[#2B2B33]">{c.name}</span><span className="block truncate text-xs text-neutral-500">{last(c.id)}</span></span>
                  {unread(c.id) > 0 && <span className="rounded-full bg-[#B8003F] px-2 py-0.5 text-[11px] font-bold text-white">{unread(c.id)}</span>}
                </button>
              ))}
              <p className="px-4 pb-1 pt-3 text-[11px] font-bold uppercase tracking-wider text-neutral-400">Direct messages</p>
              {people.map((n) => { const c = dmId(me, n); return (
                <button key={n} onClick={() => setView(c)} className="flex w-full items-center gap-3 px-4 py-2 text-left hover:bg-[#FFF6EE]">
                  <Avatar name={n} size={44} online={online.has(n)} />
                  <span className="min-w-0 flex-1"><span className={`block truncate text-sm ${unread(c) ? 'font-extrabold' : 'font-semibold'} text-[#2B2B33]`}>{n}</span><span className={`block truncate text-xs ${unread(c) ? 'font-semibold text-[#2B2B33]' : 'text-neutral-500'}`}>{last(c)}</span></span>
                  {unread(c) > 0 && <span className="h-2.5 w-2.5 rounded-full bg-[#B8003F]" />}
                </button>); })}
              {legacy && <p className="m-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">Private chats and channels turn on after the database update (channel column). Everyone chat works now.</p>}
            </div>
          ) : (
            <>
              <div className="flex-1 space-y-0.5 overflow-y-auto bg-white px-3 py-3">
                {locked && <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">This conversation needs the database update (channel column). Use “Everyone” for now.</p>}
                {!locked && thread.length === 0 && <div className="flex flex-col items-center gap-2 py-12 text-center text-neutral-500"><Avatar name={title} size={64} /><p className="text-sm font-bold text-[#2B2B33]">{title}</p><p className="text-xs">Say hello 👋 Messages here are visible to {isDm(view) ? 'the two of you' : 'everyone in this channel'}.</p></div>}
                {thread.map((m, i) => {
                  const p = thread[i - 1], n = thread[i + 1], self = m.display_name === me;
                  const gapTop = !p || p.display_name !== m.display_name || +new Date(m.created_at) - +new Date(p.created_at) > 300000;
                  const gapBot = !n || n.display_name !== m.display_name || +new Date(n.created_at) - +new Date(m.created_at) > 300000;
                  const sep = !p || +new Date(m.created_at) - +new Date(p.created_at) > 1200000;
                  return (
                    <div key={m.id}>
                      {sep && <p className="py-2 text-center text-[11px] font-semibold text-neutral-400">{dayLabel(m.created_at)} · {clock(m.created_at)}</p>}
                      <div className={`flex items-end gap-1.5 ${self ? 'justify-end' : ''} ${gapTop ? 'mt-2' : ''}`}>
                        {!self && (gapBot ? <Avatar name={m.display_name} size={28} online={online.has(m.display_name)} /> : <span className="w-7 shrink-0" />)}
                        <div className={`max-w-[78%] ${self ? 'items-end' : 'items-start'} flex flex-col`}>
                          {!self && gapTop && !isDm(m.channel) && <span className="mb-0.5 ml-2 text-[11px] font-semibold text-neutral-500">{m.display_name}</span>}
                          <p title={clock(m.created_at)} className={`whitespace-pre-wrap break-words px-3 py-1.5 text-[14px] leading-snug ${self ? 'bg-gradient-to-br from-[#B8003F] to-[#8F0030] text-white' : 'bg-[#F1F1F4] text-[#1c1c22]'} ${self ? `rounded-2xl ${gapTop ? '' : 'rounded-tr-md'} ${gapBot ? '' : 'rounded-br-md'}` : `rounded-2xl ${gapTop ? '' : 'rounded-tl-md'} ${gapBot ? '' : 'rounded-bl-md'}`}`}>{m.content}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
                {who.length > 0 && <div className="mt-2 flex items-center gap-2 pl-9 text-xs text-neutral-500"><span className="flex gap-0.5 rounded-2xl bg-[#F1F1F4] px-3 py-2">{[0, 1, 2].map((d) => <i key={d} className="h-1.5 w-1.5 rounded-full bg-neutral-500" style={{ animation: `msgr-dot 1s ${d * 0.18}s infinite` }} />)}</span>{who[0].split(' ')[0]} is typing…</div>}
                <div ref={end} />
              </div>
              {emoji && <div className="flex flex-wrap gap-1 border-t border-[#F0E2E4] bg-white p-2">{EMOJI.map((e) => <button key={e} onClick={() => setDraft((d) => d + e)} className="rounded-lg px-1.5 py-1 text-xl hover:bg-neutral-100">{e}</button>)}</div>}
              <form onSubmit={(e) => { e.preventDefault(); send(draft); }} className="flex items-end gap-1.5 border-t border-[#F0E2E4] bg-white p-2.5">
                <button type="button" onClick={() => setEmoji((v) => !v)} aria-label="Emoji" className="rounded-full p-2 text-[#B8003F] hover:bg-[#FFF1F4]"><Smile size={20} /></button>
                <textarea value={draft} disabled={locked} rows={1} maxLength={500} onChange={(e) => { setDraft(e.target.value); ping(); }} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(draft); } }} placeholder={locked ? 'Update needed' : 'Aa'} aria-label="Message" className="max-h-24 min-h-[38px] flex-1 resize-none rounded-2xl bg-neutral-100 px-3.5 py-2 text-sm outline-none placeholder:text-neutral-400 focus:ring-2 focus:ring-[#B8003F]/30" />
                {draft.trim() ? <button type="submit" aria-label="Send" className="rounded-full bg-[#B8003F] p-2.5 text-white transition active:scale-90"><Send size={17} /></button> : <button type="button" disabled={locked} onClick={() => send('👍')} aria-label="Send a like" className="rounded-full p-2 text-2xl leading-none transition active:scale-90">👍</button>}
              </form>
            </>
          )}
        </section>
      )}
    </>
  );
}
