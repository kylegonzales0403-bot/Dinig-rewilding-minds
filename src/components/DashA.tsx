import { useState } from 'react';
import { Card, H, Stat, Bar, Gauge, Chip, Head, Foot, Btn } from './OfficeCards';
import { useLocal, STAGES, SCROLLS0, IDEAS0, COORDS } from '../data/dinig';
import type { Scroll, Idea, Role } from '../data/dinig';

const inp = 'w-full rounded-lg border border-slate-200 p-2 text-sm';

export function MainDash() {
  const [mood, setMood] = useLocal<number>('dinig.mood', -1);
  const [ans, setAns] = useState([0, 0, 0]);
  const [sent, setSent] = useLocal<boolean>('dinig.pulse', false);
  const [scrolls] = useLocal<Scroll[]>('dinig.scrolls', SCROLLS0);
  const [rsvp, setRsvp] = useLocal<string[]>('dinig.rsvp', []);
  const [, setIdeas] = useLocal<Idea[]>('dinig.ideas', IDEAS0);
  const [idea, setIdea] = useState('');
  const [ok, setOk] = useState('');
  const Q = ['I feel heard by HR this week.', 'I know what is happening in the company.', 'I feel connected to my team.'];
  const ACT = ['Virtual Kape Break · Fri 3 PM', 'Tagalog Trivia Night · Sat 8 PM', 'Wellness Wednesday · Wed 12 PM'];
  return (
    <div className="space-y-4">
      <Head t="Kumusta, coordinator?" s="Your personal engagement workspace. You also deserve to be heard." />
      <Card>
        <H>How are you today?</H>
        <div className="flex gap-2">
          {['😞', '😕', '😐', '🙂', '😄'].map((f, i) => (
            <button key={f} onClick={() => setMood(i)} aria-label={`Mood ${i + 1} of 5`} className={`h-12 w-12 rounded-full text-2xl ${mood === i ? 'bg-amber-200 ring-2 ring-amber-400' : 'bg-slate-100'}`}>{f}</button>
          ))}
        </div>
        {mood >= 0 && <p className="mt-2 text-xs text-slate-500">Salamat for sharing. Your check-in is private.</p>}
      </Card>
      <Card>
        <H>Weekly pulse (3 questions)</H>
        {sent ? (
          <p className="text-sm text-emerald-700">Salamat! Your pulse was recorded. <button className="underline" onClick={() => { setSent(false); setAns([0, 0, 0]); }}>Retake</button></p>
        ) : (
          <>
            {Q.map((q, i) => (
              <div key={q} className="mb-2">
                <div className="text-xs text-slate-600">{q}</div>
                <div className="mt-1 flex gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button key={n} onClick={() => setAns(ans.map((a, j) => (j === i ? n : a)))} className={`h-8 w-8 rounded-lg text-xs font-bold ${ans[i] === n ? 'bg-slate-900 text-white' : 'bg-slate-100'}`}>{n}</button>
                  ))}
                </div>
              </div>
            ))}
            <Btn disabled={ans.includes(0)} onClick={() => setSent(true)}>Submit pulse</Btn>
          </>
        )}
      </Card>
      <Card>
        <H>My Feedback Scrolls</H>
        {scrolls.map((s) => (
          <div key={s.id} className="mb-2 flex items-center justify-between gap-2 border-b border-slate-100 pb-2 text-sm">
            <span>{s.text}</span><Chip tone={s.stage >= 5 ? 'g' : s.stage >= 2 ? 'b' : 'a'}>{STAGES[s.stage]}</Chip>
          </div>
        ))}
        <p className="text-xs text-slate-400">Send new feedback in the Dinig Desk room.</p>
      </Card>
      <Card>
        <H>Upcoming virtual activities</H>
        {ACT.map((a) => (
          <div key={a} className="mb-2 flex items-center justify-between text-sm">
            <span>{a}</span>
            <Btn onClick={() => setRsvp(rsvp.includes(a) ? rsvp.filter((x) => x !== a) : [...rsvp, a])}>{rsvp.includes(a) ? 'Going ✓' : 'RSVP'}</Btn>
          </div>
        ))}
        <div className="mt-3 flex gap-2">
          <input className={inp} value={idea} onChange={(e) => setIdea(e.target.value)} placeholder="Walang bago? Mag-propose ka ng ganap!" />
          <Btn disabled={!idea.trim()} onClick={() => { setIdeas((p) => [...p, { id: Date.now(), t: idea.trim(), votes: 1, mine: true, status: 'Proposed' }]); setIdea(''); setOk('Proposed! See it in the Planning Room.'); }}>Propose</Btn>
        </div>
        {ok && <p className="mt-1 text-xs text-emerald-700">{ok}</p>}
      </Card>
      <Card>
        <H>What changed because of you</H>
        <ul className="list-disc pl-5 text-sm text-slate-600"><li>Shift notices now go out 48 hours ahead.</li><li>Leave guide rewritten in plain language.</li><li>Monthly Virtual Kape Break added.</li></ul>
      </Card>
      <Foot />
    </div>
  );
}

export function CommDash() {
  const [reply, setReply] = useState<Record<number, string>>({});
  const [nudged, setNudged] = useState<string[]>([]);
  const inbox = [{ id: 1, q: 'Does the new schedule apply to night shift?' }, { id: 2, q: 'Where do I file a leave request?' }, { id: 3, q: 'Is the holiday pay notice final?' }];
  const unack = ['Holiday schedule memo', 'HMO update', 'Year-end bonus notice'];
  const teams = ['Onboarding', 'Culture', 'Payroll', 'Recruitment'];
  const heat = [[92, 88, 90, 85, 70], [80, 78, 82, 75, 60], [95, 91, 93, 90, 88], [70, 65, 72, 68, 55]];
  return (
    <div className="space-y-4">
      <Head t="Communication Health" s="Monthly HR communication overview. Measures understanding, not just views." />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat v="94%" l="Announcement reach" /><Stat v="86%" l="Acknowledgment rate" /><Stat v="72%" l="Comprehension rate" tone="a" /><Stat v="12" l="Pending inquiries" tone="a" />
      </div>
      <Card>
        <H>Communication journey</H>
        <Bar l="Target employees" v={100} /><Bar l="Received" v={96} /><Bar l="Viewed" v={94} /><Bar l="Acknowledged" v={86} /><Bar l="Reported understanding" v={72} tone="a" />
      </Card>
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <b>Communication gap identified.</b> 94% viewed the announcements but only 72% reported understanding them. Further clarification is recommended.
      </div>
      <Card>
        <H>Clarification requests</H>
        {inbox.map((m) => (
          <div key={m.id} className="mb-3 text-sm">
            <div>{m.q}</div>
            {reply[m.id] === 'sent' ? <Chip tone="g">Replied</Chip> : (
              <div className="mt-1 flex gap-2"><input className={inp} placeholder="Write a reply…" onChange={(e) => setReply({ ...reply, [m.id]: e.target.value })} /><Btn disabled={!reply[m.id]} onClick={() => setReply({ ...reply, [m.id]: 'sent' })}>Reply</Btn></div>
            )}
          </div>
        ))}
      </Card>
      <Card>
        <H>Not yet acknowledged</H>
        {unack.map((u) => (
          <div key={u} className="mb-2 flex items-center justify-between text-sm"><span>{u}</span>
            <Btn disabled={nudged.includes(u)} onClick={() => setNudged([...nudged, u])}>{nudged.includes(u) ? 'Nudged ✓' : 'Nudge'}</Btn></div>
        ))}
      </Card>
      <Card>
        <H>Acknowledgment heatmap (team × day)</H>
        <div className="grid grid-cols-6 gap-1 text-center text-[11px]">
          <span />{['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((d) => <b key={d}>{d}</b>)}
          {teams.map((t, i) => [<span key={t} className="text-left">{t}</span>, ...heat[i].map((v, j) => <span key={t + j} className="rounded py-1 font-bold text-white" style={{ background: v > 85 ? '#3F8F73' : v > 70 ? '#7B9CF2' : '#D6A25F' }}>{v}</span>)])}
        </div>
      </Card>
      <Foot />
    </div>
  );
}

export function FeedbackDash({ role }: { role: Role }) {
  const [scrolls, setScrolls] = useLocal<Scroll[]>('dinig.scrolls', SCROLLS0);
  const [type, setType] = useState('Suggestion');
  const [text, setText] = useState('');
  const [anon, setAnon] = useState(false);
  const feat = scrolls[0];
  const move = (id: number, d: number) => setScrolls(scrolls.map((s) => (s.id === id ? { ...s, stage: Math.max(0, Math.min(5, s.stage + d)) } : s)));
  const cols = [{ n: 'New', f: (s: Scroll) => s.stage === 0 }, { n: 'In progress', f: (s: Scroll) => s.stage > 0 && s.stage < 4 }, { n: 'Closed', f: (s: Scroll) => s.stage >= 4 }];
  return (
    <div className="space-y-4">
      <Head t="Employee Voice & HR Response" s="Every voice gets an answer. Track it from feedback to action." />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat v={48 + scrolls.length - 3} l="Feedback received" /><Stat v="42" l="Acknowledged" /><Stat v="28" l="Action implemented" /><Stat v="6" l="Awaiting response" tone="a" />
      </div>
      {feat && (
        <Card>
          <H>Featured: {feat.text}</H>
          <ol className="space-y-1.5">
            {STAGES.map((s, i) => (
              <li key={s} className="flex items-center gap-2 text-sm"><span className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] text-white ${i < feat.stage ? 'bg-emerald-600' : i === feat.stage ? 'bg-amber-500' : 'bg-slate-300'}`}>{i < feat.stage ? '✓' : i === feat.stage ? '…' : ''}</span>{s}{i === feat.stage && <Chip tone="a">now</Chip>}</li>
            ))}
          </ol>
        </Card>
      )}
      <Card>
        <H>Send a feedback scroll</H>
        <div className="mb-2 flex flex-wrap gap-2">{['Concern', 'Suggestion', 'Opinion', 'Appreciation'].map((t) => (
          <button key={t} onClick={() => setType(t)} className={`rounded-full px-3 py-1 text-xs font-bold ${type === t ? 'bg-slate-900 text-white' : 'bg-slate-100'}`}>{t}</button>))}</div>
        <textarea className={inp + ' h-20'} value={text} onChange={(e) => setText(e.target.value)} placeholder="What do you want HR to hear?" />
        <label className="mt-2 flex items-center gap-2 text-xs text-slate-600"><input type="checkbox" checked={anon} onChange={(e) => setAnon(e.target.checked)} />Send anonymously</label>
        <Btn className="mt-2" disabled={!text.trim()} onClick={() => { setScrolls([...scrolls, { id: Date.now(), type, text: text.trim(), stage: 0, anon }]); setText(''); window.dispatchEvent(new CustomEvent('dinig:feedback')); }}>Send scroll</Btn>
      </Card>
      {role === 'Coordinator' ? (
        <Card>
          <H>My scrolls</H>
          {scrolls.map((s) => (
            <div key={s.id} className="mb-2 border-b border-slate-100 pb-2 text-sm">
              <div className="flex justify-between gap-2"><span>{s.text}</span><Chip tone={s.stage >= 5 ? 'g' : 'b'}>{STAGES[s.stage]}</Chip></div>
              {s.stage >= 4 && <div className="mt-1 text-xs">Rate the outcome: {['👎', '👍'].map((r, i) => <button key={r} className={`mx-1 ${s.rating === i ? 'scale-125' : 'opacity-60'}`} onClick={() => setScrolls(scrolls.map((x) => (x.id === s.id ? { ...x, rating: i } : x)))}>{r}</button>)}</div>}
            </div>
          ))}
        </Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-3">
          {cols.map((c) => (
            <Card key={c.n}><H>{c.n}</H>
              {scrolls.filter(c.f).map((s) => (
                <div key={s.id} className="mb-2 rounded-lg bg-slate-50 p-2 text-xs"><div>{s.text}</div><div className="mt-1 text-slate-400">Owner: HR · due in 5 days</div>
                  <div className="mt-1 flex gap-1"><button className="rounded bg-white px-2 shadow" onClick={() => move(s.id, -1)}>←</button><button className="rounded bg-white px-2 shadow" onClick={() => move(s.id, 1)}>→</button></div></div>
              ))}
            </Card>
          ))}
        </div>
      )}
      <Foot />
    </div>
  );
}

export function PulseDash() {
  const [team, setTeam] = useState('All');
  const [done, setDone] = useState<string[]>([]);
  const trend = [60, 61, 63, 62, 64, 65, 64, 66, 67, 66, 68, 68];
  const pts = trend.map((v, i) => `${i * 28 + 8},${100 - (v - 55) * 5}`).join(' ');
  const flagged = COORDS.filter((_, i) => i % 4 === 1).map((c) => c.team + ' member');
  return (
    <div className="space-y-4">
      <Head t="Remote Engagement" s="How connected do remote employees feel?" />
      <div className="flex items-center gap-4"><Gauge v={68} /><div><div className="text-sm font-bold">Remote employee engagement index</div>
        <select className="mt-2 rounded-lg border border-slate-200 p-1 text-xs" value={team} onChange={(e) => setTeam(e.target.value)}>{['All', 'Onboarding', 'Culture', 'Payroll Support', 'Recruitment'].map((t) => <option key={t}>{t}</option>)}</select></div></div>
      <Card>
        <Bar l="Workplace communication" v={78} tone="g" /><Bar l="Sense of belonging" v={58} tone="a" /><Bar l="Social interaction" v={42} tone="a" /><Bar l="Employee recognition" v={76} tone="g" /><Bar l="HR support" v={86} tone="g" />
      </Card>
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"><b>Recommended HR initiative:</b> Introduce virtual social gatherings and team-building activities to improve belonging and social interaction.</div>
      <Card><H>12-week trend ({team})</H><svg viewBox="0 0 340 110" className="w-full" role="img" aria-label="Engagement trend rising from 60 to 68"><polyline points={pts} fill="none" stroke="#3F8F73" strokeWidth="3" /></svg></Card>
      <Card>
        <H>Connection map: gentle check-ins (anonymized)</H>
        {flagged.map((f, i) => { const k = f + i; return (
          <div key={k} className="mb-2 flex items-center justify-between text-sm"><span>{f} #{i + 1} · low interaction</span><Btn disabled={done.includes(k)} onClick={() => setDone([...done, k])}>{done.includes(k) ? 'Check-in planned ✓' : 'Plan a gentle check-in'}</Btn></div>); })}
      </Card>
      <Foot />
    </div>
  );
}

