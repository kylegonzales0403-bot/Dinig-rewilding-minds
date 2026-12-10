import { useEffect, useMemo, useState } from 'react';
import { CalendarHeart, Footprints, Gift, HeartHandshake, ListChecks, Lock, PartyPopper, Send, ShieldCheck, Sparkles, Shuffle, Timer } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { COORDS, initials } from '@/data/dinig';
import type { Role } from '@/data/dinig';
import {
  AMBER, CRIMSON, EMERALD, EPADALA, GHOST, INPUT, LABEL, PRIMARY, PUGAY_TAGS, SEED_BUDDIES, SEED_THANKS, SKY, STARTERS, WALK_REPLIES,
  fmtDate, isHr, quarterOf, sameMonth, useTable, weekStart,
} from '@/data/engage';
import type { Award, Blocker, BuddyPair, LakadInvite, Nomination, PlanNote, TableApi, Thanks } from '@/data/engage';
import { Avatar, Callout, CountUp, Empty, Frame, Meter, Panel, Pill, Row, Seg, Stat } from '@/components/insights/Kit';
import { PageHead } from '@/components/insights/Viz';
import { BuddyCheckins, InterestGroups } from '@/components/CommunityHub';
import LakadSchedule from '@/components/LakadSchedule';
import WeeklyGoals from '@/components/WeeklyGoals';

type Sub = 'Lakad-Usap' | 'Plan & Done' | 'Pugay' | 'e-Padala' | 'Buddy & check-ins' | 'Interest groups';
const SUBS: Sub[] = ['Lakad-Usap', 'Plan & Done', 'Pugay', 'e-Padala', 'Buddy & check-ins', 'Interest groups'];

const NO_INVITES: LakadInvite[] = [];
const NO_NOTES: PlanNote[] = [];
const NO_BLOCKERS: Blocker[] = [];
const NO_NOMS: Nomination[] = [];
const NO_AWARDS: Award[] = [];
const colorOf = (name: string): string => COORDS.find((c) => c.name === name)?.color ?? CRIMSON;

const ModeNote = ({ mode, error }: { mode: 'cloud' | 'device'; error: string }) => (
  <>
    {mode === 'device' && <Callout tone="sky" title="Saved on this device only.">Apply the latest database migration to share this with the team.</Callout>}
    {error && <p role="alert" className="text-xs font-semibold text-rose-600">{error}</p>}
  </>
);
const modeOf = (...apis: { mode: 'cloud' | 'device' }[]): 'cloud' | 'device' => (apis.every((a) => a.mode === 'cloud') ? 'cloud' : 'device');

/** Team-level monthly total from the database, so nobody reads who did what with whom. */
function useTeamCount(rpc: string, fallback: number): number {
  const [n, setN] = useState<number | null>(null);
  useEffect(() => {
    if (!supabase) return;
    const db = supabase;
    let alive = true;
    void (async () => {
      const { data, error } = await db.rpc(rpc);
      if (alive && !error && typeof data === 'number') setN(data);
    })();
    return () => { alive = false; };
  }, [rpc, fallback]);
  return n ?? fallback;
}

/* ═══════════════════════════ Lakad-Usap: walk-and-talk ═══════════════════════════ */

function WalkTimer({ minutes, onEnd }: { minutes: number; onEnd: () => void }) {
  const [sec, setSec] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setSec((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, []);
  const mm = String(Math.floor(sec / 60)).padStart(2, '0');
  const ss = String(sec % 60).padStart(2, '0');
  return (
    <div className="mt-2 flex flex-wrap items-center gap-3 rounded-lg bg-emerald-50 p-2.5 ring-1 ring-emerald-200">
      <Timer size={15} className="text-emerald-700" />
      <span className="text-lg font-semibold tabular-nums text-emerald-900">{mm}:{ss}</span>
      <span className="text-[11px] text-emerald-800">of about {minutes} min · audio only · not recorded</span>
      <button className={`${GHOST} ml-auto`} onClick={onEnd}>End walk</button>
    </div>
  );
}

function LakadUsap({ role, me }: { role: Role; me: string }) {
  const inv = useTable<LakadInvite>('lakad_invites', NO_INVITES, role);
  const buddies = useTable<BuddyPair>('buddy_pairs', SEED_BUDDIES, role);
  const others = COORDS.filter((c) => c.name !== me).map((c) => c.name);
  const pair = buddies.rows.find((b) => b.member_name === me || b.buddy_name === me);
  const buddy = pair ? (pair.member_name === me ? pair.buddy_name : pair.buddy_name === me ? pair.member_name : '') : '';
  const [who, setWho] = useState('');
  const [mins, setMins] = useState(20);
  const [si, setSi] = useState(0);
  const [walking, setWalking] = useState('');
  const [sent, setSent] = useState('');
  const target = who || buddy;

  const mine = inv.rows.filter((i) => i.from_name === me || i.to_name === me);
  const incoming = mine.filter((i) => i.to_name === me && i.status === 'Pending');
  const upcoming = mine.filter((i) => i.status === 'Accepted');
  const waiting = mine.filter((i) => i.from_name === me && i.status === 'Pending');
  const monthDone = useTeamCount('lakad_month_count', inv.rows.filter((i) => i.status === 'Done' && sameMonth(i.created_at)).length);

  const send = async () => {
    if (!target) return;
    const made = await inv.add({ from_name: me, to_name: target, minutes: mins, starter: STARTERS[si], status: 'Pending', reply: '' });
    if (made) setSent(target);
  };
  const reply = (i: LakadInvite, r: string) => void inv.update(i.id, { status: r === 'Not today' ? 'Declined' : 'Accepted', reply: r });

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <Panel className="lg:col-span-5" title="Lakad-Usap" hint="Walk-and-talk calls. Audio only, so you can step away from the screen and move">
        <div className="space-y-3">
          <div>
            <span className={LABEL}>Walk with</span>
            <div className="flex flex-wrap items-center gap-2">
              {buddy && <button type="button" onClick={() => setWho('')} aria-pressed={!who} className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${!who ? 'bg-emerald-50 text-emerald-800 ring-emerald-300' : 'bg-white text-neutral-600 ring-neutral-200'}`}><Avatar text={initials(buddy)} color={colorOf(buddy)} size={20} />{buddy} · your buddy</button>}
              <select aria-label="Someone else" className="rounded-full border border-neutral-200 bg-white px-3 py-1 text-xs font-semibold text-neutral-700" value={who} onChange={(e) => setWho(e.target.value)}>
                <option value="">{buddy ? 'Someone else' : 'Choose a colleague…'}</option>
                {others.map((n) => <option key={n}>{n}</option>)}
              </select>
            </div>
          </div>
          <div>
            <span className={LABEL}>How long</span>
            <Seg label="Walk length" value={mins} onChange={setMins} options={[15, 20, 30].map((v) => ({ v, l: `${v} min` }))} />
          </div>
          <div className="rounded-xl bg-emerald-50 p-3 ring-1 ring-emerald-200">
            <div className="flex items-center justify-between"><span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Optional starter · not about work</span><button type="button" aria-label="Another starter" className="text-emerald-700 hover:text-emerald-900" onClick={() => setSi((si + 1) % STARTERS.length)}><Shuffle size={14} /></button></div>
            <p className="mt-1 text-sm font-medium text-emerald-950">{STARTERS[si]}</p>
          </div>
          <button className={`${PRIMARY} w-full`} disabled={!target} onClick={send}><Footprints size={13} />Send walk invite</button>
          {sent && <p className="text-xs text-emerald-700">Invite sent to {sent}. They can reply now, in 30 minutes, later today, or not today.</p>}
          <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold text-neutral-600">
            {['Camera off', 'Never recorded', 'No notes needed'].map((t) => <span key={t} className="rounded-full bg-neutral-100 px-2 py-0.5 ring-1 ring-neutral-200">{t}</span>)}
          </div>
        </div>
      </Panel>

      <div className="space-y-4 lg:col-span-7">
        <Row cols="grid-cols-2">
          <Stat label="Walks this month" foot="whole team, never per person" icon={<Footprints size={13} />} color={EMERALD}><CountUp value={monthDone} /></Stat>
          <Stat label="Waiting for you" foot="no pressure to say yes" icon={<Send size={13} />} color={AMBER}><CountUp value={incoming.length} /></Stat>
        </Row>
        <ModeNote mode={modeOf(inv, buddies)} error={inv.error} />
        {incoming.length > 0 && (
          <Panel title="Invitations for you" hint="Saying no is always fine. It never counts toward performance or engagement scores">
            <ul className="space-y-2.5">
              {incoming.map((i) => (
                <li key={i.id} className="rounded-xl border border-neutral-200 bg-white p-3">
                  <div className="flex items-center gap-2"><Avatar text={initials(i.from_name)} color={colorOf(i.from_name)} size={28} /><span className="text-sm font-semibold text-neutral-900">{i.from_name}</span><span className="text-xs text-neutral-500">invites you to a {i.minutes}-minute walk</span></div>
                  {i.starter && <p className="mt-1.5 text-xs italic text-neutral-500">“{i.starter}”</p>}
                  <div className="mt-2 flex flex-wrap gap-1.5">{WALK_REPLIES.map((r) => <button key={r} className={r === 'Not today' ? GHOST : PRIMARY} onClick={() => reply(i, r)}>{r}</button>)}</div>
                </li>
              ))}
            </ul>
          </Panel>
        )}
        <Panel title="Coming up" hint="Accepted walks">
          {upcoming.length === 0 && waiting.length === 0 && <Empty>No walks planned. Invite a colleague whenever you feel like stretching your legs.</Empty>}
          <ul className="space-y-2.5">
            {upcoming.map((i) => {
              const other = i.from_name === me ? i.to_name : i.from_name;
              return (
                <li key={i.id} className="rounded-xl border border-neutral-200 bg-white p-3">
                  <div className="flex flex-wrap items-center gap-2"><Avatar text={initials(other)} color={colorOf(other)} size={28} /><span className="text-sm font-semibold text-neutral-900">{i.minutes} min with {other}</span><Pill color={EMERALD}>{i.reply || 'Accepted'}</Pill>
                    {walking !== i.id && <button className={`${PRIMARY} ml-auto`} onClick={() => setWalking(i.id)}><Footprints size={12} />Start walk</button>}
                  </div>
                  {walking === i.id && <WalkTimer minutes={i.minutes} onEnd={() => { setWalking(''); void inv.update(i.id, { status: 'Done' }); }} />}
                </li>
              );
            })}
            {waiting.map((i) => <li key={i.id} className="flex items-center gap-2 rounded-xl border border-dashed border-neutral-300 p-3 text-xs text-neutral-500"><Avatar text={initials(i.to_name)} color={colorOf(i.to_name)} size={24} />Waiting for {i.to_name} to reply · {i.minutes} min</li>)}
          </ul>
        </Panel>
      </div>
    </div>
  );
}

/* ═══════════════════════════ Plan & Done: weekly note ═══════════════════════════ */

function PlanDone({ role, me }: { role: Role; me: string }) {
  const hr = isHr(role);
  const notes = useTable<PlanNote>('plan_done_notes', NO_NOTES, role);
  const blockers = useTable<Blocker>('plan_done_blockers', NO_BLOCKERS, role);
  const [f, setF] = useState({ done: '', plan: '', blocked: '', call: false });
  const [busy, setBusy] = useState(false);
  const [posted, setPosted] = useState(false);
  const wk = weekStart();

  // Latest note per person this week. There is deliberately no "who has not posted" view.
  const feed = useMemo(() => {
    const seen = new Set<string>();
    return notes.rows.filter((n) => n.week_start === wk && !seen.has(n.author_name) && (seen.add(n.author_name), true));
  }, [notes.rows, wk]);
  const myBlockers = blockers.rows.filter((b) => b.author_name === me);
  const openBlockers = blockers.rows.filter((b) => !b.resolved);
  const resolvedPct = blockers.rows.length ? Math.round((blockers.rows.filter((b) => b.resolved).length / blockers.rows.length) * 100) : 0;

  const post = async () => {
    if (!f.done.trim() && !f.plan.trim() && !f.blocked.trim()) return;
    setBusy(true);
    const made = await notes.add({ author_name: me, week_start: wk, done: f.done.trim(), plan: f.plan.trim(), ask_call: f.call && !!f.blocked.trim() });
    if (made && f.blocked.trim()) await blockers.add({ note_id: made.id, author_name: me, blocker: f.blocked.trim(), ask_call: f.call, resolved: false });
    setBusy(false);
    if (made) { setF({ done: '', plan: '', blocked: '', call: false }); setPosted(true); }
  };

  const fld = (id: string, label: string, color: string, val: string, key: 'done' | 'plan' | 'blocked', ph: string) => (
    <div>
      <label htmlFor={id} className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-neutral-700"><i className="h-2 w-2 rounded-full" style={{ background: color }} />{label}</label>
      <textarea id={id} className={`${INPUT} h-16 resize-y`} maxLength={300} placeholder={ph} value={f[key]} onChange={(e) => { setPosted(false); setF({ ...f, [key]: e.target.value }); }} />
    </div>
  );

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <Panel className="lg:col-span-5" title="Plan & Done" hint="Three lines, written by you. Nothing here is tracked automatically">
        <div className="space-y-2.5">
          {fld('pd-done', 'Done last week', EMERALD, f.done, 'done', 'What did you finish?')}
          {fld('pd-plan', 'Plan this week', SKY, f.plan, 'plan', 'What will you work on?')}
          {fld('pd-blk', "Where I'm blocked", AMBER, f.blocked, 'blocked', 'Anything slowing you down?')}
          <p className="flex items-center gap-1.5 text-[11px] text-neutral-500"><Lock size={11} />Blockers go to your supervisor only, not the team.</p>
          <label className="flex cursor-pointer items-center gap-2 text-xs text-neutral-700"><input type="checkbox" className="accent-[#B8003F]" checked={f.call} disabled={!f.blocked.trim()} onChange={(e) => setF({ ...f, call: e.target.checked })} />Ask my supervisor for a quick call</label>
          <button className={`${PRIMARY} w-full`} disabled={busy || (!f.done.trim() && !f.plan.trim() && !f.blocked.trim())} onClick={post}><ListChecks size={13} />Post my note</button>
          {posted && <p className="text-xs text-emerald-700">Posted. Thank you for keeping the team in the loop.</p>}
        </div>
        <p className="mt-3 text-[11px] leading-snug text-neutral-400">No reminders and no “who hasn’t posted” list. Your performance is reviewed against your agreed monthly results, not this note.</p>
      </Panel>

      <div className="space-y-4 lg:col-span-7">
        <ModeNote mode={modeOf(notes, blockers)} error={notes.error || blockers.error} />
        {hr && (
          <Row cols="grid-cols-2">
            <Stat label="Blockers resolved" foot="whole team, on time or not" icon={<ShieldCheck size={13} />} color={EMERALD}><CountUp value={resolvedPct} suffix="%" /></Stat>
            <Stat label="Notes this week" foot="team total, no individual counts" icon={<ListChecks size={13} />} color={SKY}><CountUp value={notes.rows.filter((n) => n.week_start === wk).length} /></Stat>
          </Row>
        )}
        <Panel title="From your team this week" hint="What colleagues finished and plan to do. Offer help where you can">
          {feed.length === 0 && <Empty>No notes yet this week.</Empty>}
          <ul className="space-y-2.5">
            {feed.map((n) => (
              <li key={n.id} className="flex gap-2.5 rounded-xl border border-neutral-200 bg-white p-3">
                <Avatar text={initials(n.author_name)} color={colorOf(n.author_name)} size={30} />
                <div className="min-w-0 text-xs text-neutral-700">
                  <div className="text-sm font-semibold text-neutral-900">{n.author_name}</div>
                  {n.done && <p className="mt-0.5"><b className="text-emerald-700">Done:</b> {n.done}</p>}
                  {n.plan && <p className="mt-0.5"><b className="text-sky-700">Plan:</b> {n.plan}</p>}
                </div>
              </li>
            ))}
          </ul>
        </Panel>
        {hr ? (
          <Panel title="Blockers to unblock" hint="Private to supervisors. Reach out, then mark resolved">
            {openBlockers.length === 0 && <Empty>No open blockers. Nice.</Empty>}
            <ul className="space-y-2.5">
              {openBlockers.map((b) => (
                <li key={b.id} className="rounded-xl border border-amber-200 bg-amber-50/60 p-3">
                  <div className="flex flex-wrap items-center gap-2"><span className="text-sm font-semibold text-neutral-900">{b.author_name}</span>{b.ask_call && <Pill color={CRIMSON}>Asked for a quick call</Pill>}<span className="text-[11px] text-neutral-400">{fmtDate(b.created_at)}</span>
                    <button className={`${GHOST} ml-auto`} onClick={() => void blockers.update(b.id, { resolved: true })}>Mark resolved</button></div>
                  <p className="mt-1 text-xs text-neutral-700">{b.blocker}</p>
                </li>
              ))}
            </ul>
          </Panel>
        ) : (
          <Panel title="Your blockers" hint="Only you and your supervisor can see these">
            {myBlockers.length === 0 && <Empty>Nothing blocking you right now.</Empty>}
            <ul className="space-y-2">
              {myBlockers.map((b) => <li key={b.id} className="flex items-start gap-2 rounded-xl border border-neutral-200 bg-white p-3 text-xs text-neutral-700"><Pill color={b.resolved ? EMERALD : AMBER}>{b.resolved ? 'Resolved' : 'Open'}</Pill><span className="min-w-0 flex-1">{b.blocker}</span></li>)}
            </ul>
          </Panel>
        )}
      </div>
    </div>
  );
}

/* ═══════════════════════════ Pugay: peer thank-you ═══════════════════════════ */

function Pugay({ role, me, onNominate }: { role: Role; me: string; onNominate: (name: string) => void }) {
  const api: TableApi<Thanks> = useTable<Thanks>('pugay_thanks', SEED_THANKS, role);
  const others = COORDS.filter((c) => c.name !== me).map((c) => c.name);
  const [f, setF] = useState({ to: '', message: '', tag: '', vis: 'team' as Thanks['visibility'] });
  const [done, setDone] = useState('');
  const visible = api.rows.filter((t) => t.visibility === 'team' || t.from_name === me || t.to_name === me);
  const month = useTeamCount('pugay_month_count', api.rows.filter((t) => sameMonth(t.created_at)).length);

  const send = async () => {
    if (!f.to || !f.message.trim()) return;
    const made = await api.add({ from_name: me, to_name: f.to, message: f.message.trim(), tag: f.tag, visibility: f.vis });
    if (made) { setDone(f.to); setF({ to: '', message: '', tag: '', vis: 'team' }); }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <Panel className="lg:col-span-5" title="Thank a colleague" hint="Say what they did and why it mattered. Specific thanks lands better than “great job”">
        <div className="space-y-2.5">
          <div><label className={LABEL} htmlFor="pg-to">To</label><select id="pg-to" className={INPUT} value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })}><option value="">Choose a colleague…</option>{others.map((n) => <option key={n}>{n}</option>)}</select></div>
          <div><label className={LABEL} htmlFor="pg-msg">What did they do? <span className="font-normal text-neutral-400">(required)</span></label><textarea id="pg-msg" className={`${INPUT} h-24 resize-y`} maxLength={300} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} placeholder="Thank you for covering my inbox on Thursday…" /></div>
          <div>
            <span className={LABEL}>Add a tag (optional)</span>
            <Seg label="Tag" value={f.tag} onChange={(v) => setF({ ...f, tag: v })} options={[{ v: '', l: 'No tag' }, ...PUGAY_TAGS.map((t) => ({ v: t as string, l: t as string }))]} />
          </div>
          <div>
            <span className={LABEL}>Who sees it</span>
            <Seg label="Visibility" value={f.vis} onChange={(v) => setF({ ...f, vis: v })} options={[{ v: 'team', l: 'Team wall' }, { v: 'private', l: f.to ? `Only ${f.to.split(' ')[0]}` : 'Only them' }]} />
          </div>
          <button className={`${PRIMARY} w-full`} disabled={!f.to || !f.message.trim()} onClick={send}><HeartHandshake size={13} />Send thank-you</button>
          {done && (
            <div className="rounded-xl bg-emerald-50 p-3 ring-1 ring-emerald-200">
              <p className="text-xs text-emerald-900">Sent to {done}. Peer thank-yous are words, not money.</p>
              <button className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#B8003F] hover:underline" onClick={() => onNominate(done)}><Gift size={12} />Nominate {done.split(' ')[0]} for this quarter’s e-Padala →</button>
            </div>
          )}
        </div>
      </Panel>
      <div className="space-y-4 lg:col-span-7">
        <ModeNote mode={api.mode} error={api.error} />
        <Stat label="Thank-yous this month" foot="whole team only. No leaderboards, no individual counts" icon={<PartyPopper size={13} />} color={CRIMSON}><CountUp value={month} /></Stat>
        <Panel title="Pugay wall" hint="Appreciation from across the team">
          {visible.length === 0 && <Empty>No thank-yous yet. Be the first.</Empty>}
          <ul className="space-y-2.5">
            {visible.map((t) => (
              <li key={t.id} className="rounded-xl border border-neutral-200 bg-white p-3">
                <div className="flex flex-wrap items-center gap-2 text-xs"><Avatar text={initials(t.from_name)} color={colorOf(t.from_name)} size={24} /><span><b className="text-neutral-900">{t.from_name}</b> <span className="text-neutral-500">thanked</span> <b className="text-neutral-900">{t.to_name}</b></span>
                  {t.tag && <Pill color={CRIMSON}>{t.tag}</Pill>}{t.visibility === 'private' && <Pill color="#737373"><Lock size={10} />Private</Pill>}<span className="ml-auto text-[11px] text-neutral-400">{fmtDate(t.created_at)}</span></div>
                <p className="mt-1.5 break-words text-sm text-neutral-800">{t.message}</p>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}

/* ═══════════════════════════ e-Padala: quarterly e-gift ═══════════════════════════ */

const TERMS: [string, string][] = [
  ['Value', `₱${EPADALA.amount} fixed amount, the same for every recipient`],
  ['Frequency', 'Once a quarter, through team nomination'],
  ['Funded by', 'Management'],
  ['Where to use', 'Any participating brand of the chosen gifting provider (coffee, food delivery, bookstores…)'],
  ['Validity', `${EPADALA.validityMonths} month from issue`],
  ['Delivery', 'The provider emails the code to the coordinator. DINIG records only that the award was given and never stores gift codes'],
  ['Never tied to', 'Attendance, online time, Plan & Done notes or activity participation'],
];

function EPadala({ role, me, nominee, onNominee }: { role: Role; me: string; nominee: string; onNominee: (n: string) => void }) {
  const hr = isHr(role);
  const noms = useTable<Nomination>('epadala_nominations', NO_NOMS, role);
  const awards = useTable<Award>('epadala_awards', NO_AWARDS, role);
  const q = quarterOf();
  const [reason, setReason] = useState('');
  const [issue, setIssue] = useState({ to: '', message: '' });
  const others = COORDS.filter((c) => c.name !== me).map((c) => c.name);

  const myNoms = noms.rows.filter((n) => n.nominated_by_name === me);
  const qNoms = noms.rows.filter((n) => n.quarter === q).slice().sort((a, b) => a.nominee_name.localeCompare(b.nominee_name));
  const myAwards = awards.rows.filter((a) => a.recipient_name === me);
  const qAwards = awards.rows.filter((a) => a.quarter === q);
  const redeemedPct = awards.rows.length ? Math.round((awards.rows.filter((a) => a.redeemed).length / awards.rows.length) * 100) : 0;
  const validUntil = (iso: string): string => { const d = new Date(iso); d.setMonth(d.getMonth() + EPADALA.validityMonths); return fmtDate(d.toISOString()); };

  const nominate = async () => {
    if (!nominee || !reason.trim()) return;
    const made = await noms.add({ quarter: q, nominee_name: nominee, reason: reason.trim(), nominated_by_name: me });
    if (made) { setReason(''); onNominee(''); }
  };
  const award = async () => {
    if (!issue.to || !issue.message.trim()) return;
    const made = await awards.add({ quarter: q, recipient_name: issue.to, message: issue.message.trim(), amount: EPADALA.amount, redeemed: false });
    if (made) setIssue({ to: '', message: '' });
  };

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-5">
        {myAwards.map((a) => (
          <div key={a.id} className="overflow-hidden rounded-2xl bg-[#0F3D2E] p-4 text-white shadow-soft">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-emerald-200"><Sparkles size={13} />You received an e-Padala · {a.quarter}</div>
            <p className="mt-2 rounded-xl bg-white/10 p-3 text-sm leading-snug">“{a.message}”</p>
            <div className="mt-3 flex items-end justify-between"><div><div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-200">E-gift certificate</div><div className="text-3xl font-semibold">₱{a.amount}</div></div><Gift size={28} className="text-emerald-200" /></div>
            <p className="mt-2 text-[11px] text-emerald-100">Use it at any participating brand, wherever you like. Valid until {validUntil(a.created_at)}. Your code was sent to your work email by the gift provider. DINIG does not store it.</p>
            <button className="mt-3 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-[#0F3D2E] disabled:opacity-60" disabled={a.redeemed} onClick={() => void awards.update(a.id, { redeemed: true })}>{a.redeemed ? 'Marked as used' : 'Mark as used'}</button>
          </div>
        ))}
        <Panel title="Nominate a colleague" hint={`${q} · any coordinator can nominate. The message is the recognition`}>
          <div className="space-y-2.5">
            <div><label className={LABEL} htmlFor="ep-n">Nominee</label><select id="ep-n" className={INPUT} value={nominee} onChange={(e) => onNominee(e.target.value)}><option value="">Choose a colleague…</option>{others.map((n) => <option key={n}>{n}</option>)}</select></div>
            <div><label className={LABEL} htmlFor="ep-r">What did they do, and why did it matter?</label><textarea id="ep-r" className={`${INPUT} h-24 resize-y`} maxLength={400} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="For hosting October’s Buklod Day and pairing up every new coordinator with a buddy…" /></div>
            <button className={`${PRIMARY} w-full`} disabled={!nominee || !reason.trim()} onClick={nominate}><Gift size={13} />Submit nomination</button>
          </div>
          {myNoms.length > 0 && <ul className="mt-3 space-y-1.5 border-t border-neutral-100 pt-3 text-xs text-neutral-600">{myNoms.map((n) => <li key={n.id}>You nominated <b className="text-neutral-800">{n.nominee_name}</b> for {n.quarter}.</li>)}</ul>}
        </Panel>
      </div>

      <div className="space-y-4 lg:col-span-7">
        <ModeNote mode={modeOf(noms, awards)} error={noms.error || awards.error} />
        <Panel title="e-Padala program terms" hint="Formal recognition from the organization. A small, equal token">
          <dl className="divide-y divide-neutral-100 text-xs">
            {TERMS.map(([k, v]) => <div key={k} className="grid grid-cols-3 gap-3 py-2"><dt className="font-semibold text-neutral-700">{k}</dt><dd className="col-span-2 text-neutral-600">{v}</dd></div>)}
          </dl>
        </Panel>
        {hr && (
          <>
            <Panel title={`Issue the ${q} e-Padala`} hint="Management only. Choose from this quarter’s nominations and write a specific message">
              {qNoms.length === 0 && <Empty>No nominations yet for {q}.</Empty>}
              <ul className="mb-3 space-y-2">
                {qNoms.map((n) => <li key={n.id} className="rounded-xl border border-neutral-200 bg-white p-2.5 text-xs text-neutral-700"><b className="text-neutral-900">{n.nominee_name}</b><p className="mt-0.5">{n.reason}</p></li>)}
              </ul>
              <div className="grid gap-2 sm:grid-cols-3">
                <select aria-label="Recipient" className={INPUT} value={issue.to} onChange={(e) => setIssue({ ...issue, to: e.target.value })}><option value="">Recipient…</option>{[...new Set([...qNoms.map((n) => n.nominee_name), ...COORDS.map((c) => c.name)])].map((n) => <option key={n}>{n}</option>)}</select>
                <input aria-label="Personal message" className={`${INPUT} sm:col-span-2`} placeholder="Personal message (required)" value={issue.message} onChange={(e) => setIssue({ ...issue, message: e.target.value })} />
              </div>
              <button className={`${PRIMARY} mt-2`} disabled={!issue.to || !issue.message.trim()} onClick={award}><Send size={12} />Issue ₱{EPADALA.amount} e-Padala</button>
              {qAwards.length > 0 && <p className="mt-2 text-[11px] text-emerald-700">{qAwards.length} e-Padala issued for {q}.</p>}
            </Panel>
            <Row cols="grid-cols-2">
              <Stat label="Awards given" foot="all quarters" icon={<Gift size={13} />} color={CRIMSON}><CountUp value={awards.rows.length} /></Stat>
              <div className="bento flex flex-col justify-center p-4 sm:p-5"><Meter label="Redeemed before expiry" value={redeemedPct} color={EMERALD} foot="team total" /></div>
            </Row>
            <Callout tone="amber" title="Open points before launch.">Confirm the gifting provider offers ₱150 denominations and one-month validity (the smallest amounts seen on the pages reviewed were ₱500). Adopt a written e-Padala policy. Ask Rewilding Minds’ accountant whether a peer-nominated quarterly award qualifies as a de minimis benefit under BIR RR 4-2025 and RR 29-2025.</Callout>
          </>
        )}
        {!hr && <Callout tone="sky" title="How it works.">The team nominates, Management funds and issues. Everyone receives the same ₱{EPADALA.amount}, and it is never linked to attendance or activity.</Callout>}
      </div>
    </div>
  );
}

/* ═══════════════════════════ Connect shell ═══════════════════════════ */

export default function ConnectHub({ role, myName }: { role: Role; myName: string }) {
  const [sub, setSub] = useState<Sub>('Lakad-Usap');
  const [nominee, setNominee] = useState('');
  const goNominate = (name: string) => { setNominee(name); setSub('e-Padala'); };
  return (
    <div className="space-y-4">
      <PageHead
        eyebrow={<><CalendarHeart size={12} />BUKLOD · Engage · remote connection</>}
        title="Connect"
        sub="Rebuild the peer, supervisor and organization relationships that remote work weakens, without monitoring anyone."
      />
      <div className="overflow-x-auto pb-1"><Seg label="Connect section" value={sub} onChange={setSub} options={SUBS.map((v) => ({ v, l: v }))} /></div>
      <Frame>
        <div className="filter-row text-[11px] font-semibold text-[#26121A]">
          {['Presence is not productivity', 'Voluntary, never compulsory', 'Written by you', 'Private where it matters', 'Words first, money second'].map((t) => <span key={t} className="shrink-0 rounded-full border border-white/80 bg-white/65 px-3 py-1 backdrop-blur-xl">{t}</span>)}
        </div>
        {sub === 'Lakad-Usap' && <><LakadSchedule role={role} me={myName} /><LakadUsap role={role} me={myName} /></>}
        {sub === 'Plan & Done' && <><WeeklyGoals role={role} me={myName} /><PlanDone role={role} me={myName} /></>}
        {sub === 'Pugay' && <Pugay role={role} me={myName} onNominate={goNominate} />}
        {sub === 'e-Padala' && <EPadala role={role} me={myName} nominee={nominee} onNominee={setNominee} />}
        {sub === 'Buddy & check-ins' && <BuddyCheckins role={role} myName={myName} />}
        {sub === 'Interest groups' && <InterestGroups role={role} myName={myName} />}
      </Frame>
    </div>
  );
}
