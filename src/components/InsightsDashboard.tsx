import { useEffect, useId, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowRight, CalendarCheck, Download, Heart, Inbox, Megaphone, Radio, Vote } from 'lucide-react';
import { COORDS, ROOMS, STAGES, initials } from '@/data/dinig';
import type { Kudo, Role } from '@/data/dinig';
import { PRIVATE_ROOM, ROLE_META, atLeast, canSeePanel } from '@/data/access';
import type { Peer } from '@/hooks/usePresence';
import type { Go } from '@/components/HomeDashboard';
import { supabase } from '@/lib/supabase';
import { Avatar, CountUp, Delta, Empty, Frame, LockedPanel, Panel, Row, Seg, Spark, Stat, StatusDot } from '@/components/insights/Kit';

/* ───────────── sample data model (deterministic, scoped by role) ───────────── */

const CRIMSON = '#B8003F';
const AMBER = '#F2A93B';
const STATUS_COLOR: Record<string, string> = { working: '#10B981', meeting: '#8B5CF6', idle: '#F59E0B', away: '#A3A3A3' };

const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const series = (seed: number, end: number, rise: number, noise: number, n: number, lo = 0, hi = 100) => {
  const r = rng(seed);
  return Array.from({ length: n }, (_, i) => clamp(end - rise * (1 - i / (n - 1)) + (r() - 0.5) * noise, lo, hi));
};

const SCOPE: Record<Role, { seed: number; eng: number; part: number; resp: number; vol: number }> = {
  Employee: { seed: 5, eng: 60, part: 0, resp: 0, vol: 0 },
  Coordinator: { seed: 11, eng: 66, part: 78, resp: 1.4, vol: 3 },
  Manager: { seed: 23, eng: 64, part: 72, resp: 1.8, vol: 6 },
  Management: { seed: 37, eng: 62, part: 69, resp: 2.1, vol: 11 },
};
const DEPTS = [
  { n: 'HR Operations', hc: 24, eng: 71, resp: 1.2, d: 3.1 },
  { n: 'Customer Support', hc: 86, eng: 58, resp: 2.6, d: -1.4 },
  { n: 'Finance & Payroll', hc: 31, eng: 66, resp: 1.7, d: 1.9 },
  { n: 'Recruitment', hc: 18, eng: 69, resp: 1.5, d: 4.2 },
  { n: 'IT & Systems', hc: 22, eng: 63, resp: 2.1, d: -0.6 },
];
const TEAMS = Array.from(new Set(COORDS.map((c) => c.team))).map((t) => ({ t, color: COORDS.find((c) => c.team === t)!.teamColor }));

type Live = { open: number; review: number; resolved: number; waiting: number; daily: number[] };

function useLiveFeedback(): Live | null {
  const [live, setLive] = useState<Live | null>(null);
  useEffect(() => {
    if (!supabase) return;
    const db = supabase;
    let on = true;
    const load = async () => {
      const [{ data: f }, { data: r }] = await Promise.all([
        db.from('anonymous_feedback').select('id, status, created_at'),
        db.from('anonymous_feedback_replies').select('feedback_id'),
      ]);
      if (!on || !f) return;
      const replied = new Set((r || []).map((x: { feedback_id: string }) => x.feedback_id));
      const st = (s?: string) => s || 'Open';
      const daily = Array.from({ length: 14 }, () => 0);
      const today = new Date(); today.setHours(0, 0, 0, 0);
      f.forEach((x: { created_at: string }) => {
        const ago = Math.floor((today.getTime() - new Date(new Date(x.created_at).setHours(0, 0, 0, 0)).getTime()) / 86400000);
        if (ago >= 0 && ago < 14) daily[13 - ago] += 1;
      });
      const notResolved = f.filter((x: { status?: string }) => st(x.status) !== 'Resolved');
      setLive({
        open: f.filter((x: { status?: string }) => st(x.status) === 'Open').length,
        review: f.filter((x: { status?: string }) => st(x.status) === 'In review').length,
        resolved: f.filter((x: { status?: string }) => st(x.status) === 'Resolved').length,
        waiting: notResolved.filter((x: { id: string }) => !replied.has(x.id)).length,
        daily,
      });
    };
    void load();
    const ch = db.channel('dinig-insights')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'anonymous_feedback' }, () => { void load(); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'anonymous_feedback_replies' }, () => { void load(); })
      .subscribe();
    return () => { on = false; void db.removeChannel(ch); };
  }, []);
  return live;
}

type TipRow = { name?: string; value?: number | string; color?: string };
function ChartTip({ active, payload, label }: { active?: boolean; payload?: TipRow[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs shadow-lg">
      <div className="mb-1 font-semibold text-neutral-900">{label}</div>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-2 text-neutral-600">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />{p.name}<b className="ml-auto pl-3 tabular-nums text-neutral-900">{typeof p.value === 'number' ? p.value.toFixed(1) : p.value}</b>
        </div>
      ))}
    </div>
  );
}

const place = (p: Peer) => (p.status === 'away' ? 'Away' : p.room === PRIVATE_ROOM ? 'Private room' : p.room ? ROOMS.find((r) => r.id === p.room)?.name ?? 'Office' : 'Open floor');

type Props = { role: Role; name: string; peers: Peer[]; kudos: Kudo[]; onGo: (g: Go) => void };

export default function InsightsDashboard({ role, name, peers, kudos, onGo }: Props) {
  const [range, setRange] = useState<7 | 30 | 90>(30);
  const live = useLiveFeedback();
  const gid = useId().replace(/:/g, '');
  const sc = SCOPE[role];
  const meta = ROLE_META[role];

  const m = useMemo(() => {
    const n = range === 90 ? 13 : range === 30 ? 10 : 7;
    const step = range === 90 ? 7 : range === 30 ? 3 : 1;
    const eng = series(sc.seed, sc.eng, 6, 3, n, 30, 100);
    const part = series(sc.seed + 1, sc.part, 8, 5, n, 30, 100);
    const resp = series(sc.seed + 2, sc.resp, -0.5, 0.35, n, 0.4, 6);
    const vol = series(sc.seed + 3, sc.vol, 2, 3, n, 0, 40).map(Math.round);
    const today = new Date();
    const rows = Array.from({ length: n }, (_, i) => {
      const d = new Date(today); d.setDate(today.getDate() - (n - 1 - i) * step);
      return { d: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }), engagement: +eng[i].toFixed(1), participation: +part[i].toFixed(1), response: +resp[i].toFixed(2), volume: vol[i] };
    });
    return { rows, eng, part, resp, vol };
  }, [range, sc]);

  const last = <T,>(a: T[]) => a[a.length - 1];
  const change = (a: number[]) => last(a) - a[0];
  const openCount = live ? live.open + live.review : Math.max(2, Math.round(last(m.vol) / 2));
  const waiting = live?.waiting ?? Math.max(1, Math.round(openCount / 2));
  const total = live ? Math.max(1, live.open + live.review + live.resolved) : 1;

  const teams = useMemo(() => {
    const r = rng(sc.seed + 50);
    return TEAMS.map((t) => ({ ...t, v: Math.round(clamp(sc.eng + (r() - 0.5) * 22, 40, 95)), d: +((r() - 0.4) * 6).toFixed(1) }));
  }, [sc]);
  const stages = useMemo(() => {
    const r = rng(sc.seed + 70);
    let v = 6 + Math.round(sc.vol * 1.6);
    return STAGES.map((s) => { const out = { s, n: v }; v = Math.max(1, Math.round(v * (0.62 + r() * 0.2))); return out; });
  }, [sc]);

  const attention: { icon: ReactNode; text: ReactNode; cta: string; go: Go }[] = [
    { icon: <Inbox size={15} />, text: <><b>{waiting}</b> suggestion{waiting === 1 ? '' : 's'} waiting for an HR reply</>, cta: 'Open inbox', go: { tab: 'Suggestion Inbox' } },
    { icon: <CalendarCheck size={15} />, text: <>Submit your <b>weekly pulse</b> — takes 30 seconds</>, cta: 'Answer', go: { room: 'central' } },
    { icon: <Vote size={15} />, text: <><b>2 program ideas</b> need your vote</>, cta: 'Vote', go: { tab: 'Programs' } },
    ...(atLeast(role, 'Manager') ? [{ icon: <Megaphone size={15} />, text: <>Review <b>communication effectiveness</b> before Friday</>, cta: 'Review', go: { room: 'announce' } }] : []),
    ...(atLeast(role, 'Management') ? [{ icon: <Radio size={15} />, text: <><b>Customer Support</b> response time is above target</>, cta: 'Investigate', go: { room: 'impact' } }] : []),
  ];

  const activity = [
    ...kudos.slice(0, 3).map((k) => ({ icon: <Heart size={14} />, t: <><b>{k.to}</b> received {k.n} kape beans</>, s: k.msg })),
    { icon: <Megaphone size={14} />, t: <>New announcement posted</>, s: 'Updated leave guide · 2h ago' },
    { icon: <Vote size={14} />, t: <><b>Virtual Kape Break</b> approved</>, s: 'Programs · yesterday' },
  ];

  const exportCsv = () => {
    const head = 'date,engagement_index,pulse_participation_pct,avg_response_days,suggestions';
    const body = m.rows.map((r) => [r.d, r.engagement, r.participation, r.response, r.volume].join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([`${head}\n${body}\n`], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url; a.download = `dinig-insights-${role.toLowerCase()}-${range}d.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  const liveBar = live
    ? [{ l: 'Open', n: live.open, c: AMBER }, { l: 'In review', n: live.review, c: '#38BDF8' }, { l: 'Resolved', n: live.resolved, c: '#10B981' }]
    : [{ l: 'Open', n: 4, c: AMBER }, { l: 'In review', n: 3, c: '#38BDF8' }, { l: 'Resolved', n: 9, c: '#10B981' }];
  const liveTotal = live ? total : 16;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-neutral-500">
            {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold normal-case tracking-normal text-neutral-700 ring-1 ring-neutral-200">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: meta.color }} />{meta.label}
            </span>
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl">Insights</h1>
          <p className="mt-0.5 text-sm text-neutral-500">{name.split(' ')[0]}, you are viewing <b className="font-semibold text-neutral-700">{meta.scope.toLowerCase()}</b>. {meta.blurb}</p>
        </div>
        <div className="flex items-center gap-2">
          <Seg label="Date range" value={range} onChange={setRange} options={[{ v: 7, l: '7D' }, { v: 30, l: '30D' }, { v: 90, l: '90D' }]} />
          <button onClick={exportCsv} className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-900 px-3 py-1.5 text-[11px] font-semibold text-white shadow-sm transition hover:bg-neutral-700">
            <Download size={13} />Export CSV
          </button>
        </div>
      </div>

      <Frame>
        {canSeePanel(role, 'kpis') && (
          <Row cols="grid-cols-2 lg:grid-cols-4">
            <Stat label="Engagement index" delta={<Delta v={change(m.eng)} />} foot={`vs ${range} days ago`} spark={m.eng} color={CRIMSON}><CountUp value={last(m.eng)} decimals={1} /></Stat>
            <Stat label="Pulse participation" delta={<Delta v={change(m.part)} unit="%" />} foot="of people answered this period" spark={m.part} color="#10B981"><CountUp value={last(m.part)} decimals={0} suffix="%" /></Stat>
            <Stat label="Avg. HR response" delta={<Delta v={change(m.resp)} unit="d" goodWhenUp={false} />} foot="Target: under 2 days" spark={m.resp} color="#0EA5E9"><CountUp value={last(m.resp)} decimals={1} suffix=" d" /></Stat>
            <Stat label="Open suggestions" delta={live ? <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700"><StatusDot color="#10B981" pulse />Live</span> : undefined} foot={`${waiting} awaiting a reply`} spark={live ? live.daily : m.vol} color={AMBER}><CountUp value={openCount} /></Stat>
          </Row>
        )}

        <Row cols="lg:grid-cols-3">
          {canSeePanel(role, 'trend') && (
            <Panel className="lg:col-span-2" title="Engagement & participation" hint={`${meta.scope} · last ${range} days`}
              action={<div className="hidden items-center gap-3 text-[11px] text-neutral-500 sm:flex"><span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full" style={{ background: CRIMSON }} />Engagement</span><span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full" style={{ background: AMBER }} />Participation</span></div>}>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={m.rows} margin={{ left: -18, right: 6, top: 6, bottom: 0 }}>
                    <defs>
                      <linearGradient id={`${gid}e`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={CRIMSON} stopOpacity={0.22} /><stop offset="100%" stopColor={CRIMSON} stopOpacity={0} /></linearGradient>
                      <linearGradient id={`${gid}p`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={AMBER} stopOpacity={0.18} /><stop offset="100%" stopColor={AMBER} stopOpacity={0} /></linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} stroke="#EFEFEF" />
                    <XAxis dataKey="d" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#737373' }} interval="preserveStartEnd" minTickGap={24} />
                    <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#737373' }} domain={[40, 100]} width={44} />
                    <Tooltip cursor={{ stroke: '#D4D4D4', strokeDasharray: '3 3' }} content={(p) => <ChartTip active={p.active} payload={p.payload as unknown as TipRow[]} label={p.label == null ? '' : String(p.label)} />} />
                    <Area type="monotone" dataKey="participation" name="Participation %" stroke={AMBER} strokeWidth={2} fill={`url(#${gid}p)`} />
                    <Area type="monotone" dataKey="engagement" name="Engagement" stroke={CRIMSON} strokeWidth={2} fill={`url(#${gid}e)`} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Panel>
          )}
          {canSeePanel(role, 'pipeline') && (
            <Panel title="Feedback pipeline" hint={live ? 'Live from the suggestion inbox' : 'Sample data'}>
              <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-neutral-100">
                {liveBar.map((b) => <div key={b.l} className="h-full transition-all duration-700" style={{ width: `${(b.n / liveTotal) * 100}%`, background: b.c }} />)}
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {liveBar.map((b) => (
                  <div key={b.l}><div className="flex items-center gap-1.5 text-[11px] text-neutral-500"><i className="h-1.5 w-1.5 rounded-full" style={{ background: b.c }} />{b.l}</div><div className="text-lg font-semibold tabular-nums text-neutral-900">{b.n}</div></div>
                ))}
              </div>
              <div className="mt-4 space-y-2 border-t border-neutral-100 pt-3">
                <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400">TINIG → UNLAD stages · sample</p>
                {stages.map((s, i) => (
                  <div key={s.s} className="flex items-center gap-2 text-[11px]">
                    <span className="w-24 shrink-0 truncate text-neutral-600">{s.s}</span>
                    <div className="h-1.5 flex-1 rounded-full bg-neutral-100"><div className="h-1.5 rounded-full transition-all duration-700" style={{ width: `${(s.n / stages[0].n) * 100}%`, background: CRIMSON, opacity: 1 - i * 0.12 }} /></div>
                    <b className="w-5 text-right tabular-nums text-neutral-800">{s.n}</b>
                  </div>
                ))}
              </div>
            </Panel>
          )}
        </Row>

        <Row cols="lg:grid-cols-3">
          {canSeePanel(role, 'presence') && (
            <Panel title="Who is in the office" hint="Same live world for everyone" action={<span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">{peers.length} online</span>}>
              {peers.length === 0 ? <Empty>Nobody online yet.</Empty> : (
                <ul className="-mx-1 space-y-0.5">
                  {peers.slice(0, 6).map((p) => {
                    const c = COORDS.find((x) => x.id === p.avatar);
                    return (
                      <li key={p.key}>
                        <button onClick={() => onGo({ person: p.avatar })} className="flex w-full items-center gap-2.5 rounded-lg px-1 py-1.5 text-left transition hover:bg-neutral-50">
                          <Avatar text={initials(p.name)} color={c?.color ?? '#737373'} />
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-1.5 truncate text-[13px] font-medium text-neutral-900">{p.name}{p.self && <span className="text-[10px] font-normal text-neutral-400">you</span>}</span>
                            <span className="block truncate text-[11px] text-neutral-500">{place(p)}{p.task ? ` · ${p.task}` : ''}</span>
                          </span>
                          <span className="rounded-md bg-neutral-100 px-1.5 py-0.5 text-[10px] font-semibold text-neutral-600">{ROLE_META[p.role].short}</span>
                          <StatusDot color={STATUS_COLOR[p.status] ?? '#A3A3A3'} pulse={p.status === 'working'} />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>
          )}
          {canSeePanel(role, 'teams') ? (
            <Panel title="Engagement by team" hint="Department view · Manager and above">
              <ul className="space-y-3">
                {teams.map((t) => (
                  <li key={t.t}>
                    <div className="mb-1 flex items-center justify-between text-[12px]"><span className="font-medium text-neutral-800">{t.t}</span><span className="flex items-center gap-2"><b className="tabular-nums text-neutral-900">{t.v}</b><Delta v={t.d} /></span></div>
                    <div className="h-1.5 rounded-full bg-neutral-100"><div className="h-1.5 rounded-full transition-all duration-700" style={{ width: `${t.v}%`, background: t.color }} /></div>
                  </li>
                ))}
              </ul>
            </Panel>
          ) : <LockedPanel title="Engagement by team" min="Manager" />}
          {canSeePanel(role, 'attention') && (
            <Panel title="Needs your attention" hint="Based on your role">
              <ul className="-mx-1 divide-y divide-neutral-100">
                {attention.map((a, i) => (
                  <li key={i}>
                    <button onClick={() => onGo(a.go)} className="group flex w-full items-center gap-2.5 rounded-lg px-1 py-2 text-left transition hover:bg-neutral-50">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#B8003F]/10 text-[#B8003F]">{a.icon}</span>
                      <span className="min-w-0 flex-1 text-[12px] leading-snug text-neutral-700">{a.text}</span>
                      <span className="flex shrink-0 items-center gap-0.5 text-[11px] font-semibold text-neutral-400 transition group-hover:text-[#B8003F]">{a.cta}<ArrowRight size={12} className="transition group-hover:translate-x-0.5" /></span>
                    </button>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </Row>

        <Row cols="lg:grid-cols-3">
          {canSeePanel(role, 'org') ? (
            <Panel className="lg:col-span-2" title="Organisation health" hint="All departments · Management only">
              <div className="-mx-1 overflow-x-auto">
                <table className="w-full min-w-[480px] text-left text-[12px]">
                  <thead><tr className="text-[10px] uppercase tracking-wider text-neutral-400"><th className="px-1 pb-2 font-medium">Department</th><th className="pb-2 font-medium">People</th><th className="pb-2 font-medium">Engagement</th><th className="pb-2 font-medium">Response</th><th className="pb-2 pr-1 text-right font-medium">Trend</th></tr></thead>
                  <tbody className="divide-y divide-neutral-100">
                    {DEPTS.map((d, i) => (
                      <tr key={d.n} className="text-neutral-700">
                        <td className="px-1 py-2.5 font-medium text-neutral-900">{d.n}</td>
                        <td className="tabular-nums">{d.hc}</td>
                        <td><span className="font-semibold tabular-nums text-neutral-900">{d.eng}</span> <Delta v={d.d} /></td>
                        <td className={`tabular-nums ${d.resp > 2 ? 'font-semibold text-rose-600' : ''}`}>{d.resp.toFixed(1)} d</td>
                        <td className="w-24 pr-1"><Spark height={24} color={d.d >= 0 ? '#10B981' : '#F43F5E'} data={series(900 + i, d.eng, d.d * 2, 3, 8, 30, 100)} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          ) : <LockedPanel title="Organisation health" min="Management" />}
          {canSeePanel(role, 'activity') && (
            <Panel title="Recent activity" hint="Kudos, announcements, programs">
              <ul className="space-y-3">
                {activity.map((a, i) => (
                  <li key={i} className="flex gap-2.5">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-neutral-500">{a.icon}</span>
                    <span className="min-w-0 text-[12px] leading-snug text-neutral-700">{a.t}<span className="block truncate text-[11px] text-neutral-400">{a.s}</span></span>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </Row>
      </Frame>
      <p className="text-[11px] text-neutral-400">Suggestion counts and presence are live. Trend charts use scoped sample data until real survey data is connected.</p>
    </div>
  );
}
