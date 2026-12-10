import FeedbackTracker from '@/components/FeedbackTracker';
import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, MessageSquareReply, ShieldCheck, User } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { Avatar, CountUp, Empty, Frame, Panel, Row, Seg, Stat } from '@/components/insights/Kit';
import { Donut, PageHead, ResponseScatter } from '@/components/insights/Viz';
import type { Dot } from '@/components/insights/Viz';
import { contrastTextColor } from '@/lib/utils';

type Item = { id: string; content: string; category: string; created_at: string; status: string };
type Reply = { id: string; feedback_id: string; content: string; created_at: string };

const CATS = ['Concern', 'Suggestion', 'Opinion', 'Appreciation'];
const CAT_COLOR: Record<string, string> = { Concern: '#F43F5E', Suggestion: '#B8003F', Opinion: '#8B5CF6', Appreciation: '#10B981' };
const STATUS_COLOR: Record<string, string> = { Pending: '#F59E0B', 'In review': '#0EA5E9', Resolved: '#10B981' };
const STATUSES = ['Pending', 'In review', 'Resolved'] as const;
const input = 'w-full rounded-lg border border-neutral-200 bg-white p-2.5 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-[#B8003F] focus:ring-2 focus:ring-[#B8003F]/15';
const primary = 'rounded-lg bg-[#B8003F] px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#8F0030] disabled:cursor-not-allowed disabled:opacity-50';

const CatChip = ({ c }: { c: string }) => <span className="inline-flex items-center gap-1.5 rounded-full bg-neutral-100 px-2 py-0.5 text-[11px] font-semibold text-neutral-700"><i className="h-1.5 w-1.5 rounded-full" style={{ background: CAT_COLOR[c] ?? '#A3A3A3' }} />{c}</span>;
const StatusChip = ({ s }: { s: string }) => {
  const background = STATUS_COLOR[s] ?? STATUS_COLOR.Pending;
  return <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold" style={{ background, color: contrastTextColor(background) }}>{s}</span>;
};
const Banner = ({ children }: { children: string }) => (
  <div className="flex items-start gap-2 rounded-xl bg-emerald-50 p-3 ring-1 ring-emerald-200">
    <ShieldCheck size={17} className="mt-0.5 shrink-0 text-emerald-600" />
    <p className="text-xs font-medium leading-snug text-emerald-800">{children}</p>
  </div>
);

/** Loads suggestions + replies and keeps them live. Same tables and rules as before. */
function useFeedback(limit: number, channel: string) {
  const [items, setItems] = useState<Item[]>([]);
  const [replies, setReplies] = useState<Reply[]>([]);
  useEffect(() => {
    if (!supabase) return;
    const db = supabase;
    (async () => {
      const [{ data }, { data: reps }] = await Promise.all([
        db.from('anonymous_feedback').select('id, content, category, created_at, status').order('created_at', { ascending: false }).limit(limit),
        db.from('anonymous_feedback_replies').select('id, feedback_id, content, created_at').order('created_at', { ascending: true }).limit(200),
      ]);
      if (data) setItems(data.map((d: Item) => ({ ...d, status: !d.status || d.status === 'Open' ? 'Pending' : d.status })));
      if (reps) setReplies(reps);
    })();
    const ch = db.channel(channel)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'anonymous_feedback' }, (p) => {
        const r = p.new as Item;
        setItems((prev) => (prev.some((x) => x.id === r.id) ? prev : [{ ...r, status: !r.status || r.status === 'Open' ? 'Pending' : r.status }, ...prev].slice(0, limit)));
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'anonymous_feedback' }, (p) => {
        const r = p.new as Item;
        setItems((prev) => prev.map((x) => (x.id === r.id ? { ...x, status: r.status === 'Open' ? 'Pending' : r.status || x.status } : x)));
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'anonymous_feedback_replies' }, (p) => {
        const r = p.new as Reply;
        setReplies((prev) => (prev.some((x) => x.id === r.id) ? prev : [...prev, r]));
      })
      .subscribe();
    return () => { void db.removeChannel(ch); };
  }, [limit, channel]);
  return { items, setItems, replies, setReplies };
}

/* ───────────────────────── Employee side: send a suggestion ───────────────────────── */

export function AnonymousFeedbackBox() {
  const { items, setItems, replies } = useFeedback(20, 'dinig-anon-feedback');
  const [text, setText] = useState('');
  const [category, setCategory] = useState('Suggestion');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const send = async () => {
    const t = text.trim();
    if (!t || busy) return;
    setBusy(true); setErr('');
    if (!supabase) {
      setItems((prev) => [{ id: `local-${Date.now()}`, content: t, category, created_at: new Date().toISOString(), status: 'Pending' }, ...prev].slice(0, 20));
      setText(''); setBusy(false);
      return;
    }
    const { error } = await supabase.from('anonymous_feedback').insert({ content: t.slice(0, 500), category });
    setBusy(false);
    if (error) { setErr('Could not send. Try again.'); return; }
    setText('');
  };

  return (
    <Frame>
      <Row cols="lg:grid-cols-5">
        <Panel className="lg:col-span-2" title="Anonymous suggestion box" hint="Share something with HR — no one will know it was you">
          <Banner>Your information is protected and kept confidential. Suggestions are fully anonymous — the database records no name, account or identity.</Banner>
          <div className="mt-3"><Seg label="Type" value={category} onChange={setCategory} options={CATS.map((v) => ({ v, l: v }))} /></div>
          <textarea className={`${input} mt-3 h-28 resize-y`} value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder="Write your suggestion here…" aria-label="Anonymous suggestion" />
          <div className="mt-1 flex items-center justify-between gap-2">
            {err ? <p role="alert" className="text-xs font-semibold text-rose-600">{err}</p> : <span />}
            <span className="text-[10px] tabular-nums text-neutral-400">{text.length}/500</span>
          </div>
          <button className={`${primary} mt-1 w-full`} disabled={!text.trim() || busy} onClick={send}>{busy ? 'Sending…' : 'Send anonymously'}</button>
        </Panel>
        <Panel className="lg:col-span-3" title="Recent suggestions" hint="Shared with everyone · HR answers appear underneath">
          {items.length === 0 ? <Empty>No suggestions yet. Be the first to speak up.</Empty> : (
            <ul className="max-h-[26rem] space-y-2.5 overflow-y-auto pr-1">
              {items.map((s) => (
                <li key={s.id} className="rounded-xl border border-neutral-200 bg-white p-3">
                  <div className="flex flex-wrap items-center gap-1.5"><CatChip c={s.category} /><StatusChip s={s.status} /><span className="text-[11px] text-neutral-400">· anonymous</span></div>
                  <p className="mt-1.5 break-words text-sm text-neutral-800">{s.content}</p>
                  {replies.filter((r) => r.feedback_id === s.id).map((r) => (
                    <div key={r.id} className="mt-2 rounded-lg border-l-2 border-emerald-500 bg-emerald-50/60 p-2 text-xs"><div className="font-semibold text-emerald-800">HR response</div><div className="mt-0.5 break-words text-neutral-600">{r.content}</div></div>
                  ))}
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </Row>
    </Frame>
  );
}

/* ───────────────────────── HR side: read, reply, track ───────────────────────── */

export function SuggestionInbox({ myName }: { myName: string }) {
  const { items, setItems, replies, setReplies } = useFeedback(50, 'dinig-inbox');
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState('');
  const [err, setErr] = useState('');
  const [cat, setCat] = useState('All');
  const [stat, setStat] = useState('All');

  const reply = async (id: string) => {
    const t = (drafts[id] || '').trim();
    if (!t || busyId) return;
    setBusyId(id); setErr('');
    if (!supabase) {
      setReplies((prev) => [...prev, { id: `local-${Date.now()}`, feedback_id: id, content: t, created_at: new Date().toISOString() }]);
      setDrafts((d) => ({ ...d, [id]: '' })); setBusyId('');
      return;
    }
    const { error } = await supabase.from('anonymous_feedback_replies').insert({ feedback_id: id, content: t.slice(0, 500) });
    setBusyId('');
    if (error) { setErr('Could not send the reply. Try again.'); return; }
    setDrafts((d) => ({ ...d, [id]: '' }));
  };
  const setStatus = async (id: string, status: string) => {
    if (!supabase) { setItems((prev) => prev.map((s) => (s.id === id ? { ...s, status } : s))); return; }
    const { error } = await supabase.from('anonymous_feedback').update({ status }).eq('id', id);
    if (error) { setErr('Could not update the status. Try again.'); return; }
    setItems((prev) => prev.map((s) => (s.id === id ? { ...s, status } : s)));
  };

  const shown = items.filter((s) => (cat === 'All' || s.category === cat) && (stat === 'All' || s.status === stat));
  const unreplied = items.filter((s) => !replies.some((r) => r.feedback_id === s.id) && s.status !== 'Resolved').length;

  // Hours until the first reply, for the scatter plot and the median KPI.
  const dots = useMemo<Dot[]>(() => {
    const out: Dot[] = [];
    items.forEach((s) => {
      const first = replies.filter((r) => r.feedback_id === s.id).map((r) => new Date(r.created_at).getTime()).sort((a, b) => a - b)[0];
      if (!first) return;
      const t0 = new Date(s.created_at).getTime();
      out.push({ day: Math.max(0, Math.round((Date.now() - t0) / 86400000)), hours: Math.max(0, (first - t0) / 3600000), label: s.category });
    });
    return out;
  }, [items, replies]);
  const median = useMemo(() => {
    const h = dots.map((d) => d.hours).sort((a, b) => a - b);
    return h.length ? h[Math.floor(h.length / 2)] : null;
  }, [dots]);

  return (
    <div className="space-y-4">
      <PageHead
        eyebrow={<><ShieldCheck size={12} />100% anonymous</>}
        title="Suggestion Inbox"
        sub="Read and answer anonymous employee suggestions. Every voice gets a response — even unnamed ones."
      />
      <Frame>
        <Row cols="grid-cols-2 lg:grid-cols-4">
          <Stat label="Total suggestions" foot="in the inbox"><CountUp value={items.length} /></Stat>
          <Stat label="Awaiting reply" foot="not resolved, no HR response"><CountUp value={unreplied} /></Stat>
          <Stat label="HR responses sent" foot="all time"><CountUp value={replies.length} /></Stat>
          <Stat label="Median reply time" foot="Target: under 48 h">{median === null ? <span>—</span> : <CountUp value={median} decimals={1} suffix=" h" />}</Stat>
        </Row>
        <Row cols="lg:grid-cols-2">
          <Panel title="What people are telling us" hint="Suggestions by type">
            <Donut centre="total" empty="Suggestions will be counted here." data={CATS.map((c) => ({ name: c, value: items.filter((s) => s.category === c).length, color: CAT_COLOR[c] }))} />
          </Panel>
          <Panel title="How fast we reply" hint="Each dot is one answered suggestion">
            <ResponseScatter points={dots} />
          </Panel>
        </Row>
        <Panel title="Employee suggestions" hint={`${shown.length} shown`}
          action={<div className="filter-row"><Seg label="Type" value={cat} onChange={setCat} options={['All', ...CATS].map((v) => ({ v, l: v }))} /><Seg label="Status" value={stat} onChange={setStat} options={['All', ...STATUSES].map((v) => ({ v, l: v }))} /></div>}>
          {err && <p role="alert" className="mb-2 text-xs font-semibold text-rose-600">{err}</p>}
          {shown.length === 0 && <Empty>No suggestions here yet. They will appear the moment an employee sends one.</Empty>}
          <ul className="space-y-3">
            {shown.map((s) => (
              <li key={s.id} className="rounded-xl border border-neutral-200 bg-white p-3">
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-neutral-500"><User size={15} /></span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5"><CatChip c={s.category} /><StatusChip s={s.status} /><span className="text-[11px] tabular-nums text-neutral-400">· {new Date(s.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span></div>
                    <p className="mt-1.5 break-words text-sm text-neutral-800">{s.content}</p>
                    <FeedbackTracker item={s} replies={replies} />
                  </div>
                </div>
                {replies.filter((r) => r.feedback_id === s.id).map((r) => (
                  <div key={r.id} className="mt-2 flex gap-2 rounded-lg border-l-2 border-emerald-500 bg-emerald-50/60 p-2 text-xs sm:ml-10">
                    <Avatar text="HR" color="#10B981" size={22} />
                    <div className="min-w-0"><div className="font-semibold text-emerald-800">HR response{myName ? ` · ${myName}` : ''}</div><div className="mt-0.5 break-words text-neutral-600">{r.content}</div></div>
                  </div>
                ))}
                <div className="mt-3 flex flex-col gap-2 border-t border-neutral-100 pt-3 lg:flex-row lg:items-center">
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 size={13} className="text-neutral-400" />
                    <Seg label="Mark as" value={s.status} onChange={(v) => setStatus(s.id, v)} options={STATUSES.map((v) => ({ v, l: v }))} />
                  </div>
                  <div className="flex flex-1 items-center gap-2 lg:max-w-md lg:justify-end">
                    <input className={`${input} !p-2`} value={drafts[s.id] || ''} onChange={(e) => setDrafts((d) => ({ ...d, [s.id]: e.target.value }))} maxLength={500} placeholder="Write an HR response…" aria-label="HR response" />
                    <button className={`${primary} inline-flex shrink-0 items-center gap-1.5`} disabled={!(drafts[s.id] || '').trim() || busyId === s.id} onClick={() => reply(s.id)}><MessageSquareReply size={13} />{busyId === s.id ? 'Sending…' : 'Reply'}</button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      </Frame>
    </div>
  );
}
