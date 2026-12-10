import { useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { COORDS } from '@/data/dinig';
import type { Role } from '@/data/dinig';
import { redactPresence } from '@/data/access';

/**
 * Shared presence for the DINIG workspace.
 *
 * Every signed-in person publishes { name, role, avatar, status, task }.
 * Room is always null; teammates see availability without simulated locations.
 * What each viewer is allowed to read of someone else is decided by
 * redactPresence() in data/access.ts, never in the UI.
 *
 * Transport: Supabase Realtime Presence when keys exist (works across devices),
 * otherwise a BroadcastChannel fallback (works across tabs of one browser).
 */

export type PresenceStatus = 'working' | 'meeting' | 'idle' | 'away';
export type PeerRaw = {
  key: string; name: string; role: Role; avatar: string;
  room: string | null; status: PresenceStatus; task: string; at: number;
};
export type Peer = PeerRaw & { self: boolean; restricted: boolean };

type Transport = { publish: (p: PeerRaw) => void; close: () => void };

const HEARTBEAT_MS = 10000;
const LOCAL_TTL_MS = 25000;

function openSupabase(key: string, onSync: (all: PeerRaw[]) => void): Transport {
  const db = supabase as NonNullable<typeof supabase>;
  const ch = db.channel('dinig-presence', { config: { presence: { key } } });
  let ready = false;
  let last: PeerRaw | null = null;
  ch.on('presence', { event: 'sync' }, () => {
    const st = ch.presenceState<PeerRaw>();
    onSync(Object.values(st).map((arr) => arr[arr.length - 1]).filter(Boolean));
  }).subscribe((s) => {
    if (s === 'SUBSCRIBED') { ready = true; if (last) void ch.track(last); }
  });
  return {
    publish: (p) => { last = p; if (ready) void ch.track(p); },
    close: () => { void db.removeChannel(ch); },
  };
}

type Msg = { t: 'state'; p: PeerRaw } | { t: 'leave'; key: string } | { t: 'hello' };
function openLocal(key: string, onSync: (all: PeerRaw[]) => void): Transport {
  const seen = new Map<string, PeerRaw>();
  let last: PeerRaw | null = null;
  if (typeof BroadcastChannel === 'undefined') {
    return { publish: (p) => { onSync([p]); }, close: () => undefined };
  }
  const bc = new BroadcastChannel('dinig-presence');
  const emit = () => {
    const cut = Date.now() - LOCAL_TTL_MS;
    seen.forEach((v, k) => { if (v.at < cut) seen.delete(k); });
    onSync([...seen.values()]);
  };
  bc.onmessage = (e: MessageEvent<Msg>) => {
    const m = e.data;
    if (m.t === 'state') seen.set(m.p.key, m.p);
    else if (m.t === 'leave') seen.delete(m.key);
    else if (m.t === 'hello' && last) bc.postMessage({ t: 'state', p: last } satisfies Msg);
    emit();
  };
  bc.postMessage({ t: 'hello' } satisfies Msg);
  return {
    publish: (p) => { last = p; seen.set(p.key, p); bc.postMessage({ t: 'state', p } satisfies Msg); emit(); },
    close: () => { bc.postMessage({ t: 'leave', key } satisfies Msg); bc.close(); },
  };
}

/** Keep avatar colors stable across sessions by matching roster names when possible. */
function preferredAvatar(name: string): string {
  const words = name.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
  const hit = COORDS.find((c) => words.some((w) => c.id === w || c.name.toLowerCase().split(' ').includes(w)));
  if (hit) return hit.id;
  const sum = [...name].reduce((a, ch) => a + ch.charCodeAt(0), 0);
  return COORDS[sum % COORDS.length].id;
}

type Opts = { enabled: boolean; name: string; role: Role };

export function usePresence({ enabled, name, role }: Opts) {
  const [raw, setRaw] = useState<PeerRaw[]>([]);
  const [status, setStatus] = useState<PresenceStatus>('working');
  const [task, setTask] = useState('');
  const [away, setAway] = useState(false);
  const [avatar, setAvatar] = useState(() => preferredAvatar(name));
  const sid = useRef(Math.random().toString(36).slice(2, 8));
  const selfKey = `${name}#${sid.current}`;
  const tx = useRef<Transport | null>(null);
  const last = useRef<PeerRaw | null>(null);

  useEffect(() => { setAvatar(preferredAvatar(name)); }, [name]);

  useEffect(() => {
    const h = () => setAway(document.visibilityState === 'hidden');
    document.addEventListener('visibilitychange', h);
    return () => document.removeEventListener('visibilitychange', h);
  }, []);

  // Open / close the transport.
  useEffect(() => {
    if (!enabled || !name) { setRaw([]); return; }
    const t = supabase ? openSupabase(selfKey, setRaw) : openLocal(selfKey, setRaw);
    tx.current = t;
    if (last.current) t.publish(last.current);
    return () => { t.close(); tx.current = null; };
  }, [enabled, name, selfKey]);

  // Publish my state whenever it changes, plus a heartbeat.
  useEffect(() => {
    if (!enabled || !name) return;
    const build = (): PeerRaw => ({ key: selfKey, name, role, avatar, room: null, status: away ? 'away' : status, task, at: Date.now() });
    last.current = build();
    tx.current?.publish(last.current);
    const beat = window.setInterval(() => { last.current = build(); tx.current?.publish(last.current); }, HEARTBEAT_MS);
    return () => window.clearInterval(beat);
  }, [enabled, name, role, avatar, status, away, task, selfKey]);

  // Two people landed on the same character? The lower key keeps it, the other takes a free one.
  useEffect(() => {
    const clash = raw.some((p) => p.key < selfKey && p.avatar === avatar && p.name !== name);
    if (!clash) return;
    const taken = new Set(raw.filter((p) => p.key !== selfKey).map((p) => p.avatar));
    const free = COORDS.find((c) => !taken.has(c.id));
    if (free) setAvatar(free.id);
  }, [raw, avatar, selfKey, name]);

  // One entry per person (several tabs collapse), always including myself, redacted for my role.
  const peers = useMemo<Peer[]>(() => {
    const byName = new Map<string, PeerRaw>();
    raw.forEach((p) => {
      const cur = byName.get(p.name);
      if (!cur || (cur.key !== selfKey && p.at > cur.at) || p.key === selfKey) byName.set(p.name, p);
    });
    if (enabled && name && !byName.has(name)) {
      byName.set(name, { key: selfKey, name, role, avatar, room: null, status: away ? 'away' : status, task, at: Date.now() });
    }
    return [...byName.values()]
      .map<Peer>((p) => {
        const self = p.name === name;
        if (self) return { ...p, self, restricted: false };
        const r = redactPresence(role, p.role, p.room, p.task);
        return { ...p, room: r.room, task: r.task, self, restricted: r.restricted };
      })
      .sort((a, b) => (a.self === b.self ? a.name.localeCompare(b.name) : a.self ? -1 : 1));
  }, [raw, enabled, name, role, avatar, status, away, task, selfKey]);

  return { peers, online: peers.length, avatar, status, setStatus, setTask };
}
