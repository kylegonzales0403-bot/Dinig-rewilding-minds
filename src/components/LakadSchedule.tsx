import { useState } from 'react';
import { Footprints, Info } from 'lucide-react';
import { COORDS } from '@/data/dinig';
import type { Role } from '@/data/dinig';
import { INPUT, LABEL, PRIMARY, GHOST, useTable } from '@/data/engage';
import type { LakadInvite } from '@/data/engage';
import { Panel, Seg } from '@/components/insights/Kit';

const NONE: LakadInvite[] = [];
const TIMES = ['09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00'];
const nextDays = () => Array.from({ length: 7 }, (_, i) => { const d = new Date(Date.now() + (i + 1) * 864e5); return { v: d.toISOString().slice(0, 10), l: d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }) }; });

/** Schedule a Lakad-Usap: optional, unrecorded, informal 15 or 30 minute chat. Saved as a normal invite whose starter holds the time. */
export default function LakadSchedule({ role, me }: { role: Role; me: string }) {
  const t = useTable<LakadInvite>('lakad_invites', NONE, role);
  const days = nextDays();
  const others = COORDS.filter((c) => c.name !== me).map((c) => c.name);
  const [to, setTo] = useState(others[0] || '');
  const [day, setDay] = useState(days[0].v);
  const [time, setTime] = useState('15:00');
  const [min, setMin] = useState<number>(15);
  const [ok, setOk] = useState(false);
  const mineSched = t.rows.filter((i) => i.starter.startsWith('Scheduled') && (i.from_name === me || i.to_name === me)).slice(0, 4);
  const book = async () => {
    const when = `${days.find((d) => d.v === day)?.l} ${time}`;
    await t.add({ from_name: me, to_name: to, minutes: min, starter: `Scheduled · ${when} · casual chat`, status: 'Pending', reply: '' });
    setOk(true); setTimeout(() => setOk(false), 2500);
  };
  return (
    <Panel title="Schedule a Lakad-Usap" hint="A short walk-and-talk to beat WFH isolation">
      <div className="mb-3 flex items-start gap-2 rounded-lg bg-sky-50 p-2.5 text-xs text-sky-900"><Info size={14} className="mt-0.5 shrink-0" /><span><b>Optional, unrecorded and informal.</b> A 15 to 30 minute chat. No agenda, no notes, no performance rating, and saying no is always fine.</span></div>
      <div className="grid gap-2 sm:grid-cols-4">
        <div><label className={LABEL}>With</label><select className={INPUT} value={to} onChange={(e) => setTo(e.target.value)}>{others.map((n) => <option key={n}>{n}</option>)}</select></div>
        <div><label className={LABEL}>Day</label><select className={INPUT} value={day} onChange={(e) => setDay(e.target.value)}>{days.map((d) => <option key={d.v} value={d.v}>{d.l}</option>)}</select></div>
        <div><label className={LABEL}>Time</label><select className={INPUT} value={time} onChange={(e) => setTime(e.target.value)}>{TIMES.map((x) => <option key={x}>{x}</option>)}</select></div>
        <div><label className={LABEL}>Length</label><Seg label="Length" value={min} onChange={setMin} options={[{ v: 15, l: '15 min' }, { v: 30, l: '30 min' }]} /></div>
      </div>
      <button className={`${PRIMARY} mt-3`} onClick={() => void book()} disabled={!to}><Footprints size={14} />Send invite</button>
      {ok && <span className="ml-2 text-xs font-semibold text-emerald-700">Invite sent. It is only an invitation.</span>}
      {mineSched.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {mineSched.map((i) => (
            <li key={i.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs">
              <span className="min-w-0 flex-1">{i.from_name} → {i.to_name} · {i.starter.replace('Scheduled · ', '').replace(' · casual chat', '')} · {i.minutes} min · <b>{i.status}</b></span>
              {i.to_name === me && i.status === 'Pending' && <><button className={PRIMARY} onClick={() => void t.update(i.id, { status: 'Accepted', reply: 'See you there' })}>Accept</button><button className={GHOST} onClick={() => void t.update(i.id, { status: 'Declined', reply: 'Not today' })}>Not today</button></>}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
