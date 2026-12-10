import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ArrowUpRight, BookMarked, CalendarClock, CheckCircle2, Handshake, Lock, MessagesSquare, Plus, Search, Send, ShieldCheck, Users } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { COORDS, initials } from '@/data/dinig';
import type { Role } from '@/data/dinig';
import {
  AMBER, CASE_STATUS, CONCERN_ROUTES, CONFLICT_KINDS, CRIMSON, EMERALD, ESCALATION, GHOST, INPUT, KNOW_CATS, LABEL, PRIMARY, ROSE, SEED_BUDDIES,
  SEED_FEEDBACK, SEED_GPOSTS, SEED_GROUPS, SEED_KNOWLEDGE, SKY, VIOLET, fmtDate, fmtDateTime, isHr, refCode, useTable,
} from '@/data/engage';
import type {
  BuddyPair, CheckIn, ConflictCase, FeedbackLite, GroupPost, InterestGroup, KnowledgeEntry, Routing, TableApi,
} from '@/data/engage';
import { Avatar, Callout, CountUp, Empty, Frame, Panel, Pill, Row, Seg, Stat } from '@/components/insights/Kit';
import { PageHead } from '@/components/insights/Viz';

const NO_ROUTES: Routing[] = [];
const NO_CASES: ConflictCase[] = [];
const NO_CHECKINS: CheckIn[] = [];
const CAT_COLOR: Record<string, string> = { Concern: ROSE, Suggestion: CRIMSON, Opinion: VIOLET, Appreciation: EMERALD };
const STATUS_COLOR: Record<string, string> = { Open: AMBER, 'In review': SKY, Resolved: EMERALD };
const colorOf = (name: string): string => COORDS.find((c) => c.name === name)?.color ?? CRIMSON;
const toKnowCat = (c: string): string => (c === 'Concern' ? 'Communication' : c === 'Appreciation' ? 'Recognition' : 'Engagement');

const ModeNote = ({ mode, error }: { mode: 'cloud' | 'device'; error: string }) => (
  <>
    {mode === 'device' && <Callout tone="sky" title="Saved on this device only.">Apply the latest database migration to share this with the whole team.</Callout>}
    {error && <p role="alert" className="text-xs font-semibold text-rose-600">{error}</p>}
  </>
);
const modeOf = (...apis: { mode: 'cloud' | 'device' }[]): 'cloud' | 'device' => (apis.every((a) => a.mode === 'cloud') ? 'cloud' : 'device');

/* ═══════════════════════════ Knowledge: routing, conflicts, repository ═══════════════════════════ */

type KSub = 'Concern routing' | 'Conflict center' | 'Repository';
const KSUBS: KSub[] = ['Concern routing', 'Conflict center', 'Repository'];

/** Anonymous feedback, read-only here (the suggestion box itself is unchanged). */
function useFeedbackLite(enabled: boolean): FeedbackLite[] {
  const [items, setItems] = useState<FeedbackLite[]>(() => (supabase ? [] : SEED_FEEDBACK));
  useEffect(() => {
    if (!enabled) {
      setItems([]);
      return;
    }
    if (!supabase) {
      setItems(SEED_FEEDBACK);
      return;
    }
    const db = supabase;
    const load = async () => {
      const { data } = await db.from('anonymous_feedback').select('id, content, category, created_at, status').order('created_at', { ascending: false }).limit(50);
      if (data) setItems(data.map((d: FeedbackLite) => ({ ...d, status: d.status || 'Open' })));
    };
    void load();
    const ch = db.channel(`knowledge-feedback-${Math.random().toString(36).slice(2, 7)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'anonymous_feedback' }, () => { void load(); })
      .subscribe();
    return () => { void db.removeChannel(ch); };
  }, [enabled]);
  return items;
}

function ConcernRouting({ hr, routes, know }: { hr: boolean; routes: TableApi<Routing>; know: TableApi<KnowledgeEntry> }) {
  const feedback = useFeedbackLite(hr);
  const [openId, setOpenId] = useState('');
  const [resolution, setResolution] = useState('');
  const [busy, setBusy] = useState(false);
  const assignees = ['HR Manager', 'Culture team', ...COORDS.map((c) => c.name)];
  const routeOf = (id: string) => routes.rows.find((r) => r.feedback_id === id);

  const autoRoute = async (f: FeedbackLite) => {
    const rt = CONCERN_ROUTES[f.category] ?? CONCERN_ROUTES.Concern;
    await routes.add({ feedback_id: f.id, assignee: rt.owner, level: 0, due_at: new Date(Date.now() + rt.hours * 3600000).toISOString() });
  };
  const routeAll = async () => {
    setBusy(true);
    for (const f of feedback.filter((x) => !routeOf(x.id) && x.status !== 'Resolved')) await autoRoute(f);
    setBusy(false);
  };
  const escalate = (r: Routing) => {
    const lvl = Math.min(2, r.level + 1);
    void routes.update(r.id, { level: lvl, assignee: ESCALATION[lvl], due_at: new Date(Date.now() + 24 * 3600000).toISOString() });
  };
  const saveToRepo = async (f: FeedbackLite) => {
    if (!resolution.trim()) return;
    const made = await know.add({ title: f.content.slice(0, 70), category: toKnowCat(f.category), concern: f.content, resolution: resolution.trim(), lesson: '' });
    if (made) { setOpenId(''); setResolution(''); }
  };

  const routed = feedback.filter((f) => routeOf(f.id));
  const overdue = routed.filter((f) => f.status !== 'Resolved' && Date.parse(routeOf(f.id)!.due_at) < Date.now()).length;
  const escalated = routed.filter((f) => (routeOf(f.id)?.level ?? 0) > 0 && f.status !== 'Resolved').length;

  return (
    <div className="space-y-4">
      <Row cols="grid-cols-2 lg:grid-cols-4">
        <Stat label="Concerns" foot="from the suggestion box" icon={<MessagesSquare size={13} />} color={CRIMSON}><CountUp value={feedback.length} /></Stat>
        <Stat label="Routed" foot="has an owner and a deadline" icon={<Send size={13} />} color={EMERALD}><CountUp value={routed.length} /></Stat>
        <Stat label="Overdue" foot="past the response deadline" icon={<AlertTriangle size={13} />} color={ROSE}><CountUp value={overdue} /></Stat>
        <Stat label="Escalated" foot="moved up a level" icon={<ArrowUpRight size={13} />} color={AMBER}><CountUp value={escalated} /></Stat>
      </Row>
      <Panel title="Smart concern routing and escalation" hint="Every concern gets an owner, a status and a deadline. Submitters stay anonymous."
        action={hr ? <button className={GHOST} disabled={busy || feedback.every((f) => routeOf(f.id) || f.status === 'Resolved')} onClick={routeAll}><Send size={12} />Route all new</button> : undefined}>
        {feedback.length === 0 && <Empty>No concerns yet. They appear here the moment someone uses the suggestion box.</Empty>}
        <ul className="space-y-3">
          {feedback.map((f) => {
            const r = routeOf(f.id);
            const late = !!r && f.status !== 'Resolved' && Date.parse(r.due_at) < Date.now();
            return (
              <li key={f.id} className="rounded-xl border border-neutral-200 bg-white p-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Pill color={CAT_COLOR[f.category] ?? '#737373'}>{f.category}</Pill>
                  <Pill color={STATUS_COLOR[f.status] ?? AMBER}>{f.status}</Pill>
                  <span className="text-[11px] text-neutral-400">· anonymous · {fmtDate(f.created_at)}</span>
                </div>
                <p className="mt-1.5 break-words text-sm text-neutral-800">{f.content}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                  {r ? (
                    <>
                      <Pill color={SKY}>Owner: {r.assignee}</Pill>
                      <Pill color={late ? ROSE : '#737373'}>{late ? 'Overdue · ' : 'Respond by '}{fmtDateTime(r.due_at)}</Pill>
                      <Pill color={r.level > 0 ? AMBER : '#737373'}>Level: {ESCALATION[r.level]}</Pill>
                    </>
                  ) : <Pill color="#737373">Not routed yet</Pill>}
                </div>
                {hr && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-neutral-100 pt-3">
                    {!r && <button className={PRIMARY} onClick={() => void autoRoute(f)}><Send size={12} />Route to {(CONCERN_ROUTES[f.category] ?? CONCERN_ROUTES.Concern).owner}</button>}
                    {r && (
                      <>
                        <select aria-label="Reassign owner" className="rounded-lg border border-neutral-200 bg-white px-2 py-1.5 text-xs" value={r.assignee} onChange={(e) => void routes.update(r.id, { assignee: e.target.value })}>
                          {[...new Set([r.assignee, ...assignees])].map((a) => <option key={a}>{a}</option>)}
                        </select>
                        <button className={GHOST} disabled={r.level >= 2} onClick={() => escalate(r)}><ArrowUpRight size={12} />{r.level >= 2 ? 'At top level' : `Escalate to ${ESCALATION[r.level + 1]}`}</button>
                      </>
                    )}
                    {f.status === 'Resolved' && <button className={GHOST} onClick={() => { setOpenId(openId === f.id ? '' : f.id); setResolution(''); }}><BookMarked size={12} />Save to repository</button>}
                  </div>
                )}
                {hr && openId === f.id && (
                  <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                    <input className={INPUT} value={resolution} onChange={(e) => setResolution(e.target.value)} placeholder="What was done to resolve it?" aria-label="Resolution" />
                    <button className={PRIMARY} disabled={!resolution.trim()} onClick={() => void saveToRepo(f)}>Save</button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </Panel>
      <Panel title="Three levels of communication" hint="How concerns travel through DINIG">
        <div className="grid gap-3 text-xs text-neutral-600 md:grid-cols-3">
          <div><b className="text-neutral-900">Horizontal</b><p className="mt-0.5">Coordinator to coordinator: peer support, Pugay, interest groups.</p></div>
          <div><b className="text-neutral-900">Upward</b><p className="mt-0.5">Employee to supervisor or management: concerns, suggestions, blockers.</p></div>
          <div><b className="text-neutral-900">Downward</b><p className="mt-0.5">Management to employee: acknowledgment, decisions and explanations.</p></div>
        </div>
      </Panel>
    </div>
  );
}

function ConflictCenter({ role, me, api }: { role: Role; me: string; api: TableApi<ConflictCase> }) {
  const isManager = role === 'Manager';
  const [f, setF] = useState({ kind: CONFLICT_KINDS[0], details: '', mediation: true });
  const [sent, setSent] = useState('');
  const [sched, setSched] = useState<Record<string, string>>({});
  const [reso, setReso] = useState<Record<string, string>>({});
  const rows = isManager ? api.rows : api.rows.filter((c) => c.reporter_name === me);

  const submit = async () => {
    if (!f.details.trim()) return;
    const ref = refCode('CR');
    const made = await api.add({ ref, reporter_name: me, kind: f.kind, details: f.details.trim().slice(0, 800), wants_mediation: f.mediation, status: 'Received', session_at: null, resolution: '' });
    if (made) { setSent(ref); setF({ kind: CONFLICT_KINDS[0], details: '', mediation: true }); }
  };
  const schedule = (c: ConflictCase) => {
    const v = sched[c.id];
    if (!v) return;
    void api.update(c.id, { session_at: new Date(v).toISOString(), status: 'Mediation scheduled' });
  };
  const resolve = (c: ConflictCase) => {
    const v = (reso[c.id] || '').trim();
    if (!v) return;
    void api.update(c.id, { resolution: v, status: 'Resolved' });
  };

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <Panel className="lg:col-span-5" title="Request HR help with a conflict" hint="Confidential. Only you and HR Managers can see it">
        <div className="flex items-start gap-2 rounded-xl bg-emerald-50 p-3 ring-1 ring-emerald-200"><ShieldCheck size={16} className="mt-0.5 shrink-0 text-emerald-600" /><p className="text-xs leading-snug text-emerald-800">Only you and HR Managers can see this confidential request. Other employees and coordinators cannot view it.</p></div>
        <div className="mt-3 space-y-2.5">
          <div><label className={LABEL} htmlFor="cc-kind">Type of concern</label><select id="cc-kind" className={INPUT} value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>{CONFLICT_KINDS.map((k) => <option key={k}>{k}</option>)}</select></div>
          <div><label className={LABEL} htmlFor="cc-det">What happened?</label><textarea id="cc-det" className={`${INPUT} h-28 resize-y`} maxLength={800} value={f.details} onChange={(e) => setF({ ...f, details: e.target.value })} placeholder="Describe the situation in your own words." /></div>
          <label className="flex cursor-pointer items-center gap-2 text-xs text-neutral-700"><input type="checkbox" className="accent-[#B8003F]" checked={f.mediation} onChange={(e) => setF({ ...f, mediation: e.target.checked })} />I would like HR to help mediate</label>
          <button className={`${PRIMARY} w-full`} disabled={!f.details.trim()} onClick={submit}><Send size={13} />Send request</button>
          {sent && <Callout tone="emerald" title={`Request received. Your tracking reference is ${sent}.`}>Keep it to follow progress below.</Callout>}
        </div>
      </Panel>
      <Panel className="lg:col-span-7" title={isManager ? 'Case management' : 'My requests'} hint={isManager ? 'Review all cases, schedule mediation, and record resolutions' : 'Only your own requests are shown here'}>
        {rows.length === 0 && <Empty>{isManager ? 'No cases filed.' : 'You have no requests.'}</Empty>}
        <ul className="space-y-3">
          {rows.map((c) => (
            <li key={c.id} className="rounded-xl border border-neutral-200 bg-white p-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <Pill color={CRIMSON}>{c.ref}</Pill><Pill color="#737373">{c.kind}</Pill>
                <Pill color={c.status === 'Resolved' ? EMERALD : c.status === 'Mediation scheduled' ? SKY : AMBER}>{c.status}</Pill>
                <span className="text-[11px] text-neutral-400">{fmtDate(c.created_at)}{isManager ? ` · ${c.reporter_name}` : ''}</span>
              </div>
              <p className="mt-1.5 break-words text-sm text-neutral-800">{c.details}</p>
              {c.wants_mediation && c.status === 'Received' && <p className="mt-1 text-[11px] text-neutral-500">Mediation requested.</p>}
              {c.session_at && <p className="mt-1 flex items-center gap-1 text-xs text-sky-700"><CalendarClock size={12} />Mediation session: {fmtDateTime(c.session_at)}</p>}
              {c.resolution && <div className="mt-2 rounded-lg border-l-2 border-emerald-500 bg-emerald-50/60 p-2 text-xs"><b className="text-emerald-800">Agreed resolution</b><p className="mt-0.5 text-neutral-600">{c.resolution}</p></div>}
              {isManager && c.status !== 'Resolved' && (
                <div className="mt-3 grid gap-2 border-t border-neutral-100 pt-3 md:grid-cols-2">
                  <div className="flex gap-2"><input type="datetime-local" aria-label="Mediation session" className={INPUT} value={sched[c.id] || ''} onChange={(e) => setSched({ ...sched, [c.id]: e.target.value })} /><button className={GHOST} disabled={!sched[c.id]} onClick={() => schedule(c)}>Schedule</button></div>
                  <div className="flex gap-2"><input className={INPUT} aria-label="Agreed resolution" placeholder="Agreed resolution…" value={reso[c.id] || ''} onChange={(e) => setReso({ ...reso, [c.id]: e.target.value })} /><button className={PRIMARY} disabled={!(reso[c.id] || '').trim()} onClick={() => resolve(c)}>Resolve</button></div>
                </div>
              )}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[11px] text-neutral-400">Status path: {CASE_STATUS.join(' → ')}</p>
      </Panel>
    </div>
  );
}

function Repository({ hr, api }: { hr: boolean; api: TableApi<KnowledgeEntry> }) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('All');
  const [f, setF] = useState({ title: '', category: KNOW_CATS[0], concern: '', resolution: '', lesson: '' });
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return api.rows.filter((k) => (cat === 'All' || k.category === cat) && (!s || `${k.title} ${k.concern} ${k.resolution} ${k.lesson}`.toLowerCase().includes(s)));
  }, [api.rows, q, cat]);
  const add = async () => {
    if (!f.title.trim() || !f.resolution.trim()) return;
    const made = await api.add({ title: f.title.trim(), category: f.category, concern: f.concern.trim(), resolution: f.resolution.trim(), lesson: f.lesson.trim() });
    if (made) setF({ title: '', category: KNOW_CATS[0], concern: '', resolution: '', lesson: '' });
  };
  const starters = async () => { for (const k of SEED_KNOWLEDGE) await api.add({ title: k.title, category: k.category, concern: k.concern, resolution: k.resolution, lesson: k.lesson }); };
  return (
    <div className="grid gap-4 lg:grid-cols-12">
      {hr && (
        <Panel className="lg:col-span-4" title="Add a resolution" hint="Turn a solved problem into shared knowledge">
          <div className="space-y-2.5">
            <div><label className={LABEL} htmlFor="kn-t">Title</label><input id="kn-t" className={INPUT} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></div>
            <div><label className={LABEL} htmlFor="kn-c">Category</label><select id="kn-c" className={INPUT} value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>{KNOW_CATS.map((c) => <option key={c}>{c}</option>)}</select></div>
            <div><label className={LABEL} htmlFor="kn-p">The concern</label><textarea id="kn-p" className={`${INPUT} h-16 resize-y`} value={f.concern} onChange={(e) => setF({ ...f, concern: e.target.value })} /></div>
            <div><label className={LABEL} htmlFor="kn-r">Approved resolution</label><textarea id="kn-r" className={`${INPUT} h-16 resize-y`} value={f.resolution} onChange={(e) => setF({ ...f, resolution: e.target.value })} /></div>
            <div><label className={LABEL} htmlFor="kn-l">Lesson learned</label><input id="kn-l" className={INPUT} value={f.lesson} onChange={(e) => setF({ ...f, lesson: e.target.value })} /></div>
            <button className={`${PRIMARY} w-full`} disabled={!f.title.trim() || !f.resolution.trim()} onClick={add}><Plus size={13} />Save to repository</button>
          </div>
        </Panel>
      )}
      <Panel className={hr ? 'lg:col-span-8' : 'lg:col-span-12'} title="Shared resolution and knowledge repository" hint="Search past concerns, approved resolutions and lessons learned"
        action={<select aria-label="Category" className="rounded-lg border border-neutral-200 bg-white px-2 py-1 text-[11px] font-semibold text-neutral-700" value={cat} onChange={(e) => setCat(e.target.value)}>{['All', ...KNOW_CATS].map((c) => <option key={c}>{c}</option>)}</select>}>
        <div className="relative mb-3"><Search size={14} className="absolute left-3 top-3 text-neutral-400" /><input className={`${INPUT} pl-8`} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by keyword…" aria-label="Search the repository" /></div>
        {api.rows.length === 0 && <div className="py-4 text-center"><Empty>The repository is empty.</Empty>{hr && <button className={GHOST} onClick={starters}><BookMarked size={13} />Add 3 starter entries</button>}</div>}
        {api.rows.length > 0 && shown.length === 0 && <Empty>No entries match your search.</Empty>}
        <ul className="space-y-3">
          {shown.map((k) => (
            <li key={k.id} className="rounded-xl border border-neutral-200 bg-white p-3">
              <div className="flex flex-wrap items-center gap-1.5"><Pill color={CRIMSON}>{k.category}</Pill><span className="text-[11px] text-neutral-400">{fmtDate(k.created_at)}</span></div>
              <h4 className="mt-1 text-sm font-semibold text-neutral-900">{k.title}</h4>
              {k.concern && <p className="mt-1 text-xs text-neutral-600"><b className="text-neutral-800">Concern:</b> {k.concern}</p>}
              <p className="mt-1 text-xs text-neutral-600"><b className="text-neutral-800">Resolution:</b> {k.resolution}</p>
              {k.lesson && <p className="mt-1 text-xs text-emerald-700"><b>Lesson:</b> {k.lesson}</p>}
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

export function KnowledgeHub({ role, myName }: { role: Role; myName: string }) {
  const hr = isHr(role);
  const [sub, setSub] = useState<KSub>('Concern routing');
  const routes = useTable<Routing>('concern_routing', NO_ROUTES, role);
  const cases = useTable<ConflictCase>('conflict_cases', NO_CASES, role);
  const know = useTable<KnowledgeEntry>('knowledge_entries', SEED_KNOWLEDGE, role);
  return (
    <div className="space-y-4">
      <PageHead
        eyebrow={<><BookMarked size={12} />DINIG → TUGON → UNLAD · listen, respond, improve</>}
        title="Knowledge"
        sub="Communication does not end when someone speaks. It continues through listening, action, documentation and improvement."
        right={<Seg label="Knowledge section" value={sub} onChange={setSub} options={KSUBS.map((v) => ({ v, l: v }))} />}
      />
      <Frame>
        <ModeNote mode={modeOf(routes, cases, know)} error={routes.error || cases.error || know.error} />
        {sub === 'Concern routing' && <ConcernRouting hr={hr} routes={routes} know={know} />}
        {sub === 'Conflict center' && <ConflictCenter role={role} me={myName} api={cases} />}
        {sub === 'Repository' && <Repository hr={hr} api={know} />}
      </Frame>
    </div>
  );
}

/* ═══════════════════════════ Buddy + one-to-one check-ins ═══════════════════════════ */

export function BuddyCheckins({ role, myName }: { role: Role; myName: string }) {
  const hr = isHr(role);
  const buddies = useTable<BuddyPair>('buddy_pairs', SEED_BUDDIES, role);
  const checks = useTable<CheckIn>('checkins', NO_CHECKINS, role);
  const others = COORDS.filter((c) => c.name !== myName).map((c) => c.name);
  const [bf, setBf] = useState({ member: '', buddy: '', kind: 'Buddy' as BuddyPair['kind'] });
  const [cf, setCf] = useState({ with: '', when: '', topic: '' });
  const [items, setItems] = useState<Record<string, string>>({});

  const mine = buddies.rows.filter((b) => b.member_name === myName || b.buddy_name === myName);
  const myChecks = (hr ? checks.rows : checks.rows.filter((c) => c.requester_name === myName || c.with_name === myName))
    .slice().sort((a, b) => (a.status === b.status ? Date.parse(a.when_at) - Date.parse(b.when_at) : a.status === 'Scheduled' ? -1 : 1));
  const openItems = myChecks.reduce((n, c) => n + c.action_items.filter((i) => !i.done).length, 0);

  const pair = async () => {
    const member = hr ? bf.member : myName;
    if (!member || !bf.buddy || member === bf.buddy) return;
    const made = await buddies.add({ member_name: member, buddy_name: bf.buddy, kind: bf.kind, started_on: new Date().toISOString().slice(0, 10) });
    if (made) setBf({ member: '', buddy: '', kind: 'Buddy' });
  };
  const schedule = async () => {
    if (!cf.with || !cf.when) return;
    const made = await checks.add({ requester_name: myName, with_name: cf.with, when_at: new Date(cf.when).toISOString(), topic: cf.topic.trim(), status: 'Scheduled', note: '', action_items: [] });
    if (made) setCf({ with: '', when: '', topic: '' });
  };
  const addItem = (c: CheckIn) => {
    const t = (items[c.id] || '').trim();
    if (!t) return;
    void checks.update(c.id, { action_items: [...c.action_items, { text: t, done: false }] });
    setItems({ ...items, [c.id]: '' });
  };

  return (
    <div className="space-y-4">
      <Row cols="grid-cols-2 lg:grid-cols-3">
        <Stat label="Your buddies" foot="pairs you are part of" icon={<Handshake size={13} />} color={CRIMSON}><CountUp value={mine.length} /></Stat>
        <Stat label="Upcoming check-ins" foot="scheduled" icon={<CalendarClock size={13} />} color={SKY}><CountUp value={myChecks.filter((c) => c.status === 'Scheduled').length} /></Stat>
        <Stat label="Open action items" foot="agreed in check-ins" icon={<CheckCircle2 size={13} />} color={AMBER}><CountUp value={openItems} /></Stat>
      </Row>
      <ModeNote mode={modeOf(buddies, checks)} error={buddies.error || checks.error} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Buddy and mentorship" hint="A friendly face for the first weeks, and beyond">
          {mine.length === 0 && <Empty>You do not have a buddy yet. Request one below.</Empty>}
          <ul className="mb-3 space-y-2">
            {mine.map((b) => {
              const other = b.member_name === myName ? b.buddy_name : b.member_name;
              return <li key={b.id} className="flex items-center gap-3 rounded-xl border border-neutral-200 bg-white p-2.5"><Avatar text={initials(other)} color={colorOf(other)} size={32} /><div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold text-neutral-900">{other}</div><div className="text-[11px] text-neutral-500">{b.kind === 'Mentor' ? (b.member_name === myName ? 'Your mentor' : 'You mentor them') : 'Buddy'} · since {fmtDate(b.started_on)}</div></div></li>;
            })}
          </ul>
          <div className="space-y-2 border-t border-neutral-100 pt-3">
            <b className="text-xs text-neutral-800">{hr ? 'Match a buddy or mentor' : 'Request a buddy or mentor'}</b>
            {hr && <select aria-label="Member" className={INPUT} value={bf.member} onChange={(e) => setBf({ ...bf, member: e.target.value })}><option value="">Who needs a buddy?</option>{COORDS.map((c) => <option key={c.id}>{c.name}</option>)}</select>}
            <div className="grid grid-cols-2 gap-2">
              <select aria-label="Buddy" className={INPUT} value={bf.buddy} onChange={(e) => setBf({ ...bf, buddy: e.target.value })}><option value="">Choose a colleague…</option>{(hr ? COORDS.map((c) => c.name) : others).map((n) => <option key={n}>{n}</option>)}</select>
              <select aria-label="Type" className={INPUT} value={bf.kind} onChange={(e) => setBf({ ...bf, kind: e.target.value as BuddyPair['kind'] })}><option>Buddy</option><option>Mentor</option></select>
            </div>
            <button className={`${PRIMARY} w-full`} disabled={!bf.buddy || (hr && !bf.member)} onClick={pair}><Handshake size={13} />{hr ? 'Create pair' : 'Send request'}</button>
          </div>
        </Panel>

        <Panel title="One-to-one check-ins" hint="Short, regular conversations with action items you both can see">
          <div className="grid gap-2 sm:grid-cols-2">
            <select aria-label="Check in with" className={INPUT} value={cf.with} onChange={(e) => setCf({ ...cf, with: e.target.value })}><option value="">Check in with…</option><option>HR Manager / Supervisor</option>{others.map((n) => <option key={n}>{n}</option>)}</select>
            <input aria-label="When" type="datetime-local" className={INPUT} value={cf.when} onChange={(e) => setCf({ ...cf, when: e.target.value })} />
          </div>
          <div className="mt-2 flex gap-2"><input aria-label="Topic" className={INPUT} placeholder="What would you like to talk about? (optional)" value={cf.topic} onChange={(e) => setCf({ ...cf, topic: e.target.value })} /><button className={PRIMARY} disabled={!cf.with || !cf.when} onClick={schedule}>Schedule</button></div>
          {myChecks.length === 0 && <Empty>No check-ins yet.</Empty>}
          <ul className="mt-3 max-h-[28rem] space-y-2.5 overflow-y-auto pr-1">
            {myChecks.map((c) => (
              <li key={c.id} className="rounded-xl border border-neutral-200 bg-white p-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-sm font-semibold text-neutral-900">{c.requester_name === myName ? c.with_name : c.requester_name}</span>
                  <Pill color={c.status === 'Done' ? EMERALD : SKY}>{c.status}</Pill>
                  <span className="text-[11px] text-neutral-400">{fmtDateTime(c.when_at)}</span>
                </div>
                {c.topic && <p className="mt-1 text-xs text-neutral-600">{c.topic}</p>}
                {c.action_items.length > 0 && (
                  <ul className="mt-2 space-y-1">
                    {c.action_items.map((a, i) => (
                      <li key={`${a.text}-${i}`}><label className="flex cursor-pointer items-start gap-2 text-xs text-neutral-700"><input type="checkbox" className="mt-0.5 accent-[#B8003F]" checked={a.done} onChange={() => void checks.update(c.id, { action_items: c.action_items.map((x, j) => (j === i ? { ...x, done: !x.done } : x)) })} /><span className={a.done ? 'text-neutral-400 line-through' : ''}>{a.text}</span></label></li>
                    ))}
                  </ul>
                )}
                <div className="mt-2 flex gap-2">
                  <input aria-label="Add an action item" className={`${INPUT} !p-2 text-xs`} placeholder="Add an agreed action item…" value={items[c.id] || ''} onChange={(e) => setItems({ ...items, [c.id]: e.target.value })} />
                  <button className={GHOST} disabled={!(items[c.id] || '').trim()} onClick={() => addItem(c)}>Add</button>
                  {c.status === 'Scheduled' && <button className={GHOST} onClick={() => void checks.update(c.id, { status: 'Done' })}>Mark done</button>}
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}

/* ═══════════════════════════ Interest groups + peer support ═══════════════════════════ */

export function InterestGroups({ role, myName }: { role: Role; myName: string }) {
  const groups = useTable<InterestGroup>('interest_groups', SEED_GROUPS, role);
  const posts = useTable<GroupPost>('group_posts', SEED_GPOSTS, role);
  const [pick, setPick] = useState('');
  const [nf, setNf] = useState({ name: '', blurb: '' });
  const [draft, setDraft] = useState('');
  const active = groups.rows.find((g) => g.id === pick) ?? groups.rows[0];
  const isMember = (g: InterestGroup) => g.members.includes(myName);
  const thread = active ? posts.rows.filter((p) => p.group_id === active.id).slice().reverse() : [];

  const create = async () => {
    if (!nf.name.trim()) return;
    const made = await groups.add({ name: nf.name.trim(), blurb: nf.blurb.trim(), created_by: myName, members: [myName] });
    if (made) { setNf({ name: '', blurb: '' }); setPick(made.id); }
  };
  const toggle = (g: InterestGroup) => void groups.update(g.id, { members: isMember(g) ? g.members.filter((m) => m !== myName) : [...g.members, myName] });
  const post = async () => {
    if (!active || !draft.trim()) return;
    const made = await posts.add({ group_id: active.id, author_name: myName, content: draft.trim().slice(0, 500) });
    if (made) setDraft('');
  };

  return (
    <div className="space-y-4">
      <ModeNote mode={modeOf(groups, posts)} error={groups.error || posts.error} />
      <div className="grid gap-4 lg:grid-cols-12">
        <Panel className="lg:col-span-5" title="Interest groups" hint="Connect beyond work, at your own pace. Joining is always optional">
          {groups.rows.length === 0 && <Empty>No groups yet. Start the first one.</Empty>}
          <ul className="space-y-2">
            {groups.rows.map((g) => (
              <li key={g.id} className={`rounded-xl border p-3 transition ${active?.id === g.id ? 'border-[#B8003F] bg-[#B8003F]/5' : 'border-neutral-200 bg-white'}`}>
                <div className="flex items-start gap-2">
                  <button type="button" className="min-w-0 flex-1 text-left" onClick={() => setPick(g.id)} aria-label={`Open ${g.name}`}>
                    <div className="truncate text-sm font-semibold text-neutral-900">{g.name}</div>
                    <div className="line-clamp-2 text-[11px] text-neutral-500">{g.blurb}</div>
                    <div className="mt-1 flex items-center gap-1 text-[11px] text-neutral-400"><Users size={11} />{g.members.length} member{g.members.length === 1 ? '' : 's'}</div>
                  </button>
                  <button className={isMember(g) ? GHOST : PRIMARY} onClick={() => toggle(g)}>{isMember(g) ? 'Leave' : 'Join'}</button>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-3 space-y-2 border-t border-neutral-100 pt-3">
            <b className="text-xs text-neutral-800">Start a group</b>
            <input aria-label="Group name" className={INPUT} placeholder="Group name" value={nf.name} onChange={(e) => setNf({ ...nf, name: e.target.value })} />
            <input aria-label="Group description" className={INPUT} placeholder="What is it about?" value={nf.blurb} onChange={(e) => setNf({ ...nf, blurb: e.target.value })} />
            <button className={`${PRIMARY} w-full`} disabled={!nf.name.trim()} onClick={create}><Plus size={13} />Create group</button>
          </div>
        </Panel>

        <Panel className="lg:col-span-7" title={active ? active.name : 'Group board'} hint="Post when it suits you. No one needs to be online at the same time">
          {!active && <Empty>Pick a group to see its board.</Empty>}
          {active && (
            <>
              <ul className="max-h-[22rem] space-y-2.5 overflow-y-auto pr-1">
                {thread.length === 0 && <Empty>Nothing posted yet. Say hello.</Empty>}
                {thread.map((p) => (
                  <li key={p.id} className="flex gap-2.5">
                    <Avatar text={initials(p.author_name)} color={colorOf(p.author_name)} size={28} />
                    <div className="min-w-0 rounded-xl bg-neutral-50 px-3 py-2"><div className="text-[11px] font-semibold text-neutral-700">{p.author_name} <span className="font-normal text-neutral-400">· {fmtDateTime(p.created_at)}</span></div><p className="break-words text-sm text-neutral-800">{p.content}</p></div>
                  </li>
                ))}
              </ul>
              {isMember(active) ? (
                <div className="mt-3 flex gap-2"><input aria-label="Write a post" className={INPUT} maxLength={500} placeholder="Share something with the group…" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') void post(); }} /><button className={PRIMARY} disabled={!draft.trim()} onClick={() => void post()}><Send size={13} />Post</button></div>
              ) : <p className="mt-3 flex items-center gap-1.5 text-xs text-neutral-500"><Lock size={12} />Join this group to post.</p>}
            </>
          )}
        </Panel>
      </div>
    </div>
  );
}
