import { useState } from 'react';
import { Card, H, Stat, Bar, Chip, Head, Foot, Btn } from './OfficeCards';
import { useLocal, IDEAS0, COORDS } from '../data/dinig';
import type { Idea } from '../data/dinig';

const inp = 'w-full rounded-lg border border-slate-200 p-2 text-sm';
type Ev = { id: number; t: string; date: string; host: string; budget: string };

export function PlannerDash() {
  const [ideas, setIdeas] = useLocal<Idea[]>('dinig.ideas', IDEAS0);
  const [events, setEvents] = useLocal<Ev[]>('dinig.events', []);
  const [nt, setNt] = useState('');
  const [pick, setPick] = useState<number>(0);
  const [f, setF] = useState({ date: '', host: '', budget: '' });
  const now = new Date();
  const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const vote = (id: number) => setIdeas(ideas.map((i) => (i.id === id ? { ...i, votes: i.votes + (i.mine ? -1 : 1), mine: !i.mine } : i)));
  const sel = ideas.find((i) => i.id === pick);
  return (
    <div className="space-y-4">
      <Head t="Program Planner" s="What employees want, and what we do about it." />
      <Card>
        <H>What employees want</H>
        <Bar l="Virtual team building" v={88} /><Bar l="Online game sessions" v={82} /><Bar l="Virtual coffee chats" v={76} /><Bar l="Wellness sessions" v={68} /><Bar l="Skills-sharing sessions" v={62} />
      </Card>
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"><b>Suggested program: Virtual Team Building, Connect Beyond Work.</b> Based on high employee interest and low social interaction scores.</div>
      <Card>
        <H>Ideas board</H>
        {ideas.map((i) => (
          <div key={i.id} className="mb-2 flex items-center justify-between gap-2 text-sm">
            <span>{i.t} <Chip tone={i.status === 'Proposed' ? 'a' : 'g'}>{i.status}</Chip></span>
            <button onClick={() => vote(i.id)} className={`rounded-full px-3 py-1 text-xs font-bold ${i.mine ? 'bg-amber-300' : 'bg-slate-100'}`}>▲ {i.votes}</button>
          </div>
        ))}
        <div className="mt-2 flex gap-2"><input className={inp} value={nt} onChange={(e) => setNt(e.target.value)} placeholder="Propose an activity…" />
          <Btn disabled={!nt.trim()} onClick={() => { setIdeas([...ideas, { id: Date.now(), t: nt.trim(), votes: 1, mine: true, status: 'Proposed' }]); setNt(''); }}>Add</Btn></div>
      </Card>
      <Card>
        <H>Turn an idea into an event</H>
        <select className={inp} value={pick} onChange={(e) => setPick(+e.target.value)}><option value={0}>Choose an idea…</option>{ideas.filter((i) => i.status !== 'Scheduled').map((i) => <option key={i.id} value={i.id}>{i.t}</option>)}</select>
        <div className="mt-2 grid grid-cols-3 gap-2">
          <input type="date" className={inp} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} aria-label="Date" />
          <select className={inp} value={f.host} onChange={(e) => setF({ ...f, host: e.target.value })} aria-label="Host"><option value="">Host</option>{COORDS.map((c) => <option key={c.id}>{c.name}</option>)}</select>
          <input className={inp} placeholder="Budget ₱" value={f.budget} onChange={(e) => setF({ ...f, budget: e.target.value })} />
        </div>
        <Btn className="mt-2" disabled={!sel || !f.date || !f.host} onClick={() => { if (!sel) return; setEvents([...events, { id: Date.now(), t: sel.t, ...f }]); setIdeas(ideas.map((i) => (i.id === sel.id ? { ...i, status: 'Scheduled' } : i))); setPick(0); setF({ date: '', host: '', budget: '' }); }}>Schedule event</Btn>
      </Card>
      <Card>
        <H>This month</H>
        <div className="grid grid-cols-7 gap-1 text-center text-[11px]">
          {Array.from({ length: days }, (_, d) => { const key = `${ym}-${String(d + 1).padStart(2, '0')}`; const ev = events.filter((e) => e.date === key); return (
            <div key={key} title={ev.map((e) => e.t).join(', ')} className={`rounded py-1.5 ${ev.length ? 'bg-emerald-600 font-bold text-white' : 'bg-slate-100'}`}>{d + 1}</div>); })}
        </div>
        {events.map((e) => <p key={e.id} className="mt-2 text-xs text-slate-600">{e.date}: {e.t} · host {e.host}{e.budget && ` · ₱${e.budget}`}</p>)}
      </Card>
      <Foot />
    </div>
  );
}

export function ImpactDash() {
  const rows: [string, number, number][] = [['Sense of belonging', 58, 76], ['Social connection', 42, 73], ['Team communication', 64, 85], ['Workplace satisfaction', 70, 84]];
  const avg = rows.reduce((a, r) => a + (r[2] - r[1]), 0) / rows.length;
  const verdict = avg >= 15 ? 'Continue' : avg >= 8 ? 'Improve' : 'Replace';
  const prog = [['Virtual Team Building', '92%', '+18'], ['Online Game Night', '85%', '+9'], ['Wellness Wednesday', '78%', '+6']];
  return (
    <div className="space-y-4">
      <Head t="Did our program make a difference?" s="Program: Virtual Team Building" />
      <div className="grid grid-cols-3 gap-3"><Stat v="42/50" l="Participants" /><Stat v="92%" l="Satisfaction" /><Stat v="+18 pts" l="Belonging change" /></div>
      <Card>
        <H>Before and after</H>
        {rows.map(([l, b, a]) => (
          <div key={l} className="mb-3 text-xs"><div className="mb-1 flex justify-between"><span>{l}</span><b>{b}% → {a}%</b></div>
            <div className="mb-1 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-slate-400" style={{ width: `${b}%` }} /></div>
            <div className="h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-emerald-600" style={{ width: `${a}%` }} /></div></div>
        ))}
        <p className="text-[11px] text-slate-400">Grey: before · Green: after</p>
      </Card>
      <Card><H>Verdict</H><Chip tone={verdict === 'Continue' ? 'g' : verdict === 'Improve' ? 'a' : 'b'}>{verdict}</Chip>
        <p className="mt-2 text-sm text-slate-600">Average gain is {avg.toFixed(1)} points across four measures, and satisfaction is above 90%.</p></Card>
      <Card><H>Program comparison</H>
        <table className="w-full text-left text-xs"><thead><tr className="text-slate-400"><th>Program</th><th>Satisfaction</th><th>Belonging</th></tr></thead>
          <tbody>{prog.map((p) => <tr key={p[0]} className="border-t border-slate-100"><td className="py-1.5">{p[0]}</td><td>{p[1]}</td><td>{p[2]}</td></tr>)}</tbody></table></Card>
      <p className="rounded-xl bg-slate-100 p-3 text-xs text-slate-600">Survey changes show possible improvement but do not prove the activity caused them.</p>
      <Foot />
    </div>
  );
}

export function LoungeDash() {
  const [posts, setPosts] = useState([{ id: 1, who: 'Aly', t: 'Kape later? ☕', r: 3 }, { id: 2, who: 'Jon', t: 'Game night Friday!', r: 5 }]);
  const [msg, setMsg] = useState('');
  const [pair, setPair] = useState('');
  const [joined, setJoined] = useState<string[]>(['Coffee lovers']);
  const starters = ['What is your favorite Filipino comfort food?', 'What song is stuck in your head?', 'Best remote-work tip you have?'];
  const [seed, setSeed] = useState(0);
  return (
    <div className="space-y-4">
      <Head t="Kapihan Lounge" s="Casual space for remote coordinators to connect." />
      <Card><H>Daily icebreaker</H><p className="text-sm">{starters[seed % 3]} <button className="ml-2 text-xs underline" onClick={() => setSeed(seed + 1)}>Another</button></p></Card>
      <Card>
        <H>Chat feed</H>
        {posts.map((p) => <div key={p.id} className="mb-2 flex justify-between text-sm"><span><b>{p.who}:</b> {p.t}</span><button className="rounded-full bg-slate-100 px-2 text-xs" onClick={() => setPosts(posts.map((x) => (x.id === p.id ? { ...x, r: x.r + 1 } : x)))}>👍 {p.r}</button></div>)}
        <div className="mt-2 flex gap-2"><input className={inp} value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Say something…" /><Btn disabled={!msg.trim()} onClick={() => { setPosts([...posts, { id: Date.now(), who: 'You', t: msg.trim(), r: 0 }]); setMsg(''); }}>Post</Btn></div>
      </Card>
      <Card><H>Virtual Kape Break</H><Btn onClick={() => setPair(COORDS[Math.floor(Math.random() * COORDS.length)].name)}>Pair me for 15 minutes</Btn>
        {pair && <p className="mt-2 text-sm">You are paired with <b>{pair}</b>. Start with: {starters[seed % 3]}</p>}</Card>
      <Card><H>Interest communities</H><div className="flex flex-wrap gap-2">{['Coffee lovers', 'Gamers', 'Wellness', 'Bookworms', 'Music'].map((c) => (
        <button key={c} onClick={() => setJoined(joined.includes(c) ? joined.filter((x) => x !== c) : [...joined, c])} className={`rounded-full px-3 py-1 text-xs font-bold ${joined.includes(c) ? 'bg-emerald-600 text-white' : 'bg-slate-100'}`}>{joined.includes(c) ? '✓ ' : '+ '}{c}</button>))}</div></Card>
      <Card><H>Who is online</H><div className="flex flex-wrap gap-2 text-sm">{COORDS.map((c) => <span key={c.id} className="rounded-full bg-slate-100 px-2 py-1">{c.emoji} {c.name}</span>)}</div></Card>
      <Card><H>Shoutout wall</H><p className="text-sm text-slate-600">“Salamat Bea for covering my shift!” · “Shoutout to Migs for the payroll FAQ.”</p></Card>
      <Foot />
    </div>
  );
}

export function WallDash() {
  const [claps, setClaps] = useState<number[]>([12, 8, 20, 5]);
  const items = [
    { said: 'Schedule changes come too late.', resp: 'Management agreed to give 48 hours notice.', did: 'New notice policy for all shifts', date: 'Oct 2026' },
    { said: 'We never have team activities.', resp: 'HR will run monthly virtual events.', did: 'Virtual Kape Break launched', date: 'Nov 2026' },
    { said: 'Leave rules are confusing.', resp: 'Management approved a plain-language guide.', did: 'Leave guide published', date: 'Nov 2026' },
    { said: 'HR replies are slow.', resp: 'A 3-day reply target was set.', did: 'Reply tracker in Dinig Desk', date: 'Dec 2026' },
  ];
  return (
    <div className="space-y-4">
      <Head t="Wall of Voices" s="You said, we did." />
      <Stat v={claps.length * 6 + 17} l="Voices heard this quarter" />
      {items.map((it, i) => (
        <Card key={it.said} className="border-l-4 !border-l-emerald-600">
          <div className="text-xs text-slate-400">You said</div><div className="text-sm font-semibold">“{it.said}”</div>
          <div className="mt-1 text-xs text-slate-400">Management responded</div><div className="text-sm">{it.resp}</div>
          <div className="mt-1 text-xs text-slate-400">What we did · {it.date}</div><div className="text-sm font-semibold text-emerald-700">{it.did}</div>
          <button className="mt-2 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold" onClick={() => setClaps(claps.map((c, j) => (j === i ? c + 1 : c)))}>👏 Thank you · {claps[i]}</button>
        </Card>
      ))}
      <Card><H>Still in progress</H><ul className="list-disc pl-5 text-sm text-slate-600"><li>Mentorship pairing for new coordinators</li><li>Flexible break windows (under review)</li></ul></Card>
      <Foot />
    </div>
  );
}

