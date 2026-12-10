import { useEffect, useId, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, PolarAngleAxis, PolarGrid, Radar, RadarChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  Activity, ArrowRight, BarChart3, CalendarCheck, Calendar, ChevronRight, Coffee, Download, Gauge as GaugeIcon, Heart, Inbox, Lightbulb,
  Megaphone, MessageSquareText, Radio, Sparkles, ThumbsUp, TrendingUp, Users, Vote,
} from 'lucide-react';
import { COORDS, CYCLE, STAGES, initials } from '@/data/dinig';
import type { DashboardEvent, Idea, Kudo, Role, Scroll } from '@/data/dinig';
import { ROLE_META, atLeast, canSeePanel } from '@/data/access';
import type { Peer } from '@/hooks/usePresence';
import { supabase } from '@/lib/supabase';
import { Avatar, Callout, CountUp, Delta, Empty, Frame, LockedPanel, Meter, Panel, Pill, Ring, Row, SectionHead, Seg, Spark, Stat, StatusDot } from '@/components/insights/Kit';
import { Donut, PageHead, RankBars } from '@/components/insights/Viz';
import HomeHero from '@/components/HomeHero';
import { contrastTextColor } from '@/lib/utils';

export type Go = { tab?: string; room?: string; person?: string };
type Props = { name: string; roleLabel: string; role: Role; kudos: Kudo[]; beans: number; ideas: Idea[]; scrolls: Scroll[]; events: DashboardEvent[]; peers: Peer[]; onGo: (g: Go) => void };

/* ───────────── palette + shared chart styling (one look everywhere) ───────────── */
const CRIMSON = '#B8003F';
const AMBER = '#F2A93B';
const EMERALD = '#10B981';
const SKY = '#0EA5E9';
const VIOLET = '#8B5CF6';
const ROSE = '#F43F5E';
const CAT_COLOR: Record<string, string> = { Concern: ROSE, Suggestion: CRIMSON, Opinion: VIOLET, Appreciation: EMERALD };
const STATUS_COLOR: Record<string, string> = { working: EMERALD, meeting: VIOLET, idle: '#F59E0B', away: '#A3A3A3' };
const PALETTE = [CRIMSON, AMBER, VIOLET, EMERALD, SKY, ROSE];
const axis = { tickLine: false, axisLine: false, tick: { fontSize: 11, fill: '#737373' } } as const;
const tip = { contentStyle: { borderRadius: 12, border: '1px solid #E5E5E5', fontSize: 12, boxShadow: '0 12px 28px -14px rgba(16,24,40,0.25)' }, cursor: { fill: '#FAFAFA' } } as const;
const C4 = 'lg:col-span-4';
const C8 = 'lg:col-span-8';
const G12 = 'lg:grid-cols-12';

/* ───────────── deterministic sample data, scoped by role (same model as Insights) ───────────── */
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
const DRIVERS = [['Communication', 78], ['Belonging', 58], ['Social', 42], ['Recognition', 76], ['HR support', 86]] as const;
const WANT = [['Virtual team building', 88], ['Online game sessions', 82], ['Virtual coffee chats', 76], ['Wellness sessions', 68], ['Skills-sharing', 62]] as const;
const BEFORE_AFTER = [{ k: 'Belonging', before: 58, after: 76 }, { k: 'Social', before: 42, after: 73 }, { k: 'Comms', before: 64, after: 85 }, { k: 'Satisfaction', before: 70, after: 84 }];
const PROGRAMS = [['Virtual Team Building', 92, '+18'], ['Online Game Night', 85, '+9'], ['Wellness Wednesday', 78, '+6']] as const;
const JOURNEY = [['Target employees', 100], ['Received', 96], ['Viewed', 94], ['Acknowledged', 86], ['Reported understanding', 72]] as const;
const HEAT_TEAMS = ['Onboarding', 'Culture', 'Payroll', 'Recruitment'];
const HEAT = [[92, 88, 90, 85, 70], [80, 78, 82, 75, 60], [95, 91, 93, 90, 88], [70, 65, 72, 68, 55]];
const CLARIFY = ['Does the new schedule apply to night shift?', 'Where do I file a leave request?', 'Is the holiday pay notice final?'];
const UNACK = ['Holiday schedule memo', 'HMO update', 'Year-end bonus notice'];
const WALL = [
  { said: 'Schedule changes come too late.', did: 'New 48-hour notice policy for all shifts', date: 'Oct 2026' },
  { said: 'We never have team activities.', did: 'Virtual Kape Break launched', date: 'Nov 2026' },
  { said: 'Leave rules are confusing.', did: 'Plain-language leave guide published', date: 'Nov 2026' },
  { said: 'HR replies are slow.', did: 'Reply tracker added to Dinig Desk', date: 'Dec 2026' },
];
const SAMPLE_UPCOMING: { t: string; dow: number; time: string }[] = [
  { t: 'Virtual Kape Break', dow: 5, time: '3:00 PM' }, { t: 'Tagalog Trivia Night', dow: 6, time: '8:00 PM' }, { t: 'Wellness Wednesday', dow: 3, time: '12:00 PM' },
];
const BEANS_START = 400;
const keyOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const nextDow = (dow: number) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + ((dow - d.getDay() + 7) % 7)); return d; };
const place = (p: Peer) => (p.status === 'away' ? 'Away' : 'Active in DINIG');

/* ───────────── live suggestion data (Supabase, with sample fallback) ───────────── */
type Live = { open: number; review: number; resolved: number; waiting: number; daily: number[]; mix: Record<string, number>; avgDays: number | null };
function useLive(): Live | null {
  const [live, setLive] = useState<Live | null>(null);
  useEffect(() => {
    if (!supabase) return;
    const db = supabase;
    let on = true;
    const load = async () => {
      const [{ data: f }, { data: r }] = await Promise.all([
        db.from('anonymous_feedback').select('id, status, category, created_at'),
        db.from('anonymous_feedback_replies').select('feedback_id, created_at'),
      ]);
      if (!on || !f) return;
      type F = { id: string; status?: string; category: string; created_at: string };
      const rep = (r || []) as { feedback_id: string; created_at: string }[];
      const replied = new Set(rep.map((x) => x.feedback_id));
      const st = (s?: string) => s || 'Open';
      const daily = Array.from({ length: 14 }, () => 0);
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const mix: Record<string, number> = {};
      (f as F[]).forEach((x) => {
        mix[x.category] = (mix[x.category] || 0) + 1;
        const ago = Math.floor((today.getTime() - new Date(new Date(x.created_at).setHours(0, 0, 0, 0)).getTime()) / 86400000);
        if (ago >= 0 && ago < 14) daily[13 - ago] += 1;
      });
      const first = new Map<string, number>();
      rep.forEach((x) => { const t = new Date(x.created_at).getTime(); if (!first.has(x.feedback_id) || t < first.get(x.feedback_id)!) first.set(x.feedback_id, t); });
      const gaps = (f as F[]).filter((x) => first.has(x.id)).map((x) => (first.get(x.id)! - new Date(x.created_at).getTime()) / 86400000).filter((g) => g >= 0);
      setLive({
        open: (f as F[]).filter((x) => st(x.status) === 'Open').length,
        review: (f as F[]).filter((x) => st(x.status) === 'In review').length,
        resolved: (f as F[]).filter((x) => st(x.status) === 'Resolved').length,
        waiting: (f as F[]).filter((x) => st(x.status) !== 'Resolved' && !replied.has(x.id)).length,
        daily, mix,
        avgDays: gaps.length ? gaps.reduce((a, b) => a + b, 0) / gaps.length : null,
      });
    };
    void load();
    const ch = db.channel('dinig-home')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'anonymous_feedback' }, () => { void load(); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'anonymous_feedback_replies' }, () => { void load(); })
      .subscribe();
    return () => { on = false; void db.removeChannel(ch); };
  }, []);
  return live;
}

const colorFor = (n: string) => COORDS.find((c) => n.toLowerCase().split(/\s+/).some((w) => w.length > 2 && c.name.toLowerCase().split(' ').includes(w)))?.color ?? '#A3A3A3';
type DashboardGroup = { label: string; items: [string, string][] };
const NAV_GROUPS: DashboardGroup[] = [
  { label: 'Start here', items: [['sec-overview', 'Overview']] },
  { label: 'People & wellbeing', items: [['sec-engagement', 'Engagement'], ['sec-people', 'People & team']] },
  { label: 'Voice & communication', items: [['sec-feedback', 'Voice & feedback'], ['sec-comms', 'Communication']] },
  { label: 'Programs & recognition', items: [['sec-programs', 'Programs & impact'], ['sec-recognition', 'Recognition']] },
];
const NAV = NAV_GROUPS.flatMap((group) => group.items);
const ghost = 'inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-[11px] font-semibold text-neutral-700 shadow-sm ring-1 ring-neutral-200 transition hover:bg-neutral-50';
const primary = 'inline-flex items-center gap-1.5 rounded-xl bg-[#B8003F] px-3 py-1.5 text-[11px] font-semibold text-white shadow-sm transition hover:bg-[#8F0030]';

export default function HomeDashboard({ name, roleLabel, role, kudos, beans, ideas, scrolls, events, peers, onGo }: Props) {
  const [range, setRange] = useState<7 | 30 | 90>(30);
  const [active, setActive] = useState<string>('sec-overview');
  const live = useLive();
  const gid = useId().replace(/:/g, '');
  const sc = SCOPE[role];
  const meta = ROLE_META[role];

  /* highlight the jump-nav chip of the section being read */
  useEffect(() => {
    const els = NAV.map(([id]) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    if (!('IntersectionObserver' in window) || els.length === 0) return;
    const io = new IntersectionObserver((es) => { es.forEach((e) => { if (e.isIntersecting) setActive(e.target.id); }); }, { rootMargin: '-14% 0px -68% 0px' });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  const jump = (id: string) => { setActive(id); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };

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
  const statusBar = live
    ? [{ l: 'Open', n: live.open, c: AMBER }, { l: 'In review', n: live.review, c: SKY }, { l: 'Resolved', n: live.resolved, c: EMERALD }]
    : [{ l: 'Open', n: 4, c: AMBER }, { l: 'In review', n: 3, c: SKY }, { l: 'Resolved', n: 9, c: EMERALD }];
  const statusTotal = Math.max(1, statusBar.reduce((a, b) => a + b.n, 0));
  const mix = live ? live.mix : { Concern: 3, Suggestion: 6, Opinion: 2, Appreciation: 4 };
  const avgResp = live?.avgDays != null ? live.avgDays : last(m.resp);
  const daily = (live ? live.daily : Array.from({ length: 14 }, (_, i) => Math.round(series(sc.seed + 9, sc.vol, 2, 4, 14, 0, 30)[i]))).map((n, i) => {
    const d = new Date(); d.setDate(d.getDate() - (13 - i));
    return { d: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }), n };
  });
  const stages = useMemo(() => {
    const r = rng(sc.seed + 70);
    let v = 6 + Math.round(sc.vol * 1.6);
    return STAGES.map((s) => { const out = { s, n: v }; v = Math.max(1, Math.round(v * (0.62 + r() * 0.2))); return out; });
  }, [sc]);
  const teams = useMemo(() => {
    const r = rng(sc.seed + 50);
    return TEAMS.map((t) => ({ ...t, v: Math.round(clamp(sc.eng + (r() - 0.5) * 22, 40, 95)), d: +((r() - 0.4) * 6).toFixed(1) }));
  }, [sc]);

  const given = kudos.reduce((a, k) => a + k.n, 0);
  const byPerson = new Map<string, number>();
  kudos.forEach((k) => byPerson.set(k.to, (byPerson.get(k.to) || 0) + k.n));
  const ranked = [...byPerson.entries()].sort((a, b) => b[1] - a[1]);
  const beansUsed = Math.min(100, Math.round(((BEANS_START - beans) / BEANS_START) * 100));
  const ideasSorted = [...ideas].sort((a, b) => b.votes - a.votes);
  const maxVotes = Math.max(1, ...ideas.map((i) => i.votes));
  const IDEA_COLOR: Record<string, string> = { Proposed: AMBER, Approved: SKY, Scheduled: VIOLET, Done: EMERALD };

  /* calendar: this month, with the user's scheduled events + the sample weekly activities */
  const now = new Date();
  const monthDays = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const lead = new Date(now.getFullYear(), now.getMonth(), 1).getDay();
  const evByDay = useMemo(() => {
    const map: Record<string, string[]> = {};
    events.forEach((e) => { (map[e.date] ||= []).push(e.t); });
    SAMPLE_UPCOMING.forEach((s) => { (map[keyOf(nextDow(s.dow))] ||= []).push(s.t); });
    return map;
  }, [events]);
  const upcoming = [
    ...events.map((e) => ({ t: e.t, when: e.date, sort: e.date })),
    ...SAMPLE_UPCOMING.map((s) => { const d = nextDow(s.dow); return { t: s.t, when: `${d.toLocaleDateString(undefined, { weekday: 'short' })} · ${s.time}`, sort: keyOf(d) }; }),
  ].sort((a, b) => a.sort.localeCompare(b.sort)).slice(0, 5);

  const cycleVals = [
    { v: String(statusBar.reduce((a, b) => a + b.n, 0)), u: 'submitted' }, { v: '86%', u: 'acknowledged' }, { v: String(Math.max(0, (live ? live.resolved : 9) + (live ? live.review : 3))), u: 'answered' },
    { v: String(ideas.length), u: 'program ideas' }, { v: '92%', u: 'satisfaction' }, { v: '4', u: 'changes shipped' },
  ];

  const attention: { icon: ReactNode; text: ReactNode; cta: string; go: Go }[] = [
    { icon: <Inbox size={15} />, text: <><b>{waiting}</b> suggestion{waiting === 1 ? '' : 's'} waiting for an HR reply</>, cta: 'Open inbox', go: { tab: 'Suggestion Inbox' } },
    { icon: <CalendarCheck size={15} />, text: <>Submit your <b>weekly pulse</b> — takes 30 seconds</>, cta: 'Answer', go: { room: 'central' } },
    { icon: <Vote size={15} />, text: <><b>{ideas.filter((i) => i.status === 'Proposed').length} program ideas</b> need your vote</>, cta: 'Vote', go: { room: 'plan' } },
    ...(atLeast(role, 'Manager') ? [{ icon: <Megaphone size={15} />, text: <>Review <b>communication effectiveness</b> before Friday</>, cta: 'Review', go: { room: 'announce' } }] : []),
    ...(atLeast(role, 'Management') ? [{ icon: <Radio size={15} />, text: <><b>Customer Support</b> response time is above target</>, cta: 'Investigate', go: { room: 'impact' } }] : []),
  ];
  const feed: { icon: ReactNode; title: ReactNode; sub: string; go: Go }[] = [
    { icon: <Inbox size={14} />, title: <><b>{waiting}</b> anonymous suggestion{waiting === 1 ? '' : 's'} waiting for a reply</>, sub: live ? 'Live · Suggestion Inbox' : 'Sample', go: { tab: 'Suggestion Inbox' } },
    ...kudos.slice(0, 3).map((k) => {
      const person = COORDS.find((c) => c.name === k.to);
      return { icon: <Heart size={14} />, title: <><b>{k.to}</b> received {k.n} kape beans — “{k.msg}”</>, sub: 'Kudos', go: person ? { person: person.id } : { tab: 'People' } };
    }),
    { icon: <Megaphone size={14} />, title: <>HR posted: <b>Updated leave guide</b></>, sub: 'Announcement · 2h ago', go: { room: 'announce' } },
    { icon: <Lightbulb size={14} />, title: <><b>Virtual Kape Break</b> approved from the ideas board</>, sub: 'Programs · yesterday', go: { room: 'plan' } },
  ];
  const QUICK: { l: string; icon: ReactNode; go: Go }[] = [
    { l: 'People', icon: <Users size={13} />, go: { tab: 'People' } }, { l: 'Suggestion Inbox', icon: <Inbox size={13} />, go: { tab: 'Suggestion Inbox' } },
    { l: 'Planning Room', icon: <Lightbulb size={13} />, go: { room: 'plan' } },
    { l: 'People', icon: <Users size={13} />, go: { tab: 'People' } },
  ];

  const exportCsv = () => {
    const feedbackTotal = live ? Object.values(live.mix).reduce((sum, count) => sum + count, 0) : null;
    const rows = [
      ['DINIG dashboard export'],
      ['Generated at', new Date().toISOString()],
      ['Data source', live ? 'Live dashboard feedback query plus device-local dashboard data' : supabase ? 'Live query unavailable; sample chart values are withheld' : 'Device/demo dashboard data'],
      ['Selected chart range', `${range} days`, 'Generated chart series are not exported as verified results.'],
      ['Completeness', 'Dashboard snapshot', 'Use Reports for paginated, all-row exports across the system.'],
      ['Metric', 'Value', 'Data quality / scope'],
      ['Feedback received', feedbackTotal ?? 'Not available', live ? 'Loaded dashboard query result; may be limited by the provider row cap.' : 'No live result; sample values are not exported.'],
      ['Open feedback', live ? live.open + live.review : 'Not available', live ? 'Loaded dashboard query result; see Reports for paginated totals.' : 'No live result; sample values are not exported.'],
      ['Feedback awaiting reply', live?.waiting ?? 'Not available', live ? 'Loaded dashboard query result; see Reports for paginated totals.' : 'No live result; sample values are not exported.'],
      ['Average first response', live?.avgDays == null ? 'Not available' : `${live.avgDays.toFixed(2)} days`, live ? 'Derived from the loaded dashboard query result.' : 'No live result; sample values are not exported.'],
      ['Kape beans given', given, 'Device-local dashboard state; no event timestamps.'],
      ['Program ideas', ideas.length, 'Device-local dashboard state; may include demo entries.'],
      ['Pulse participation', 'No data', 'No live pulse-response dataset is connected.'],
      ['Comprehension and satisfaction', 'Excluded', 'Dashboard visuals use generated sample values.'],
      ['Generated chart trends', 'Excluded', 'Not exported as verified HR measures.'],
      ['Online presence', 'Excluded', 'Ephemeral presence is not an HR performance measure.'],
    ];
    const content = `\uFEFF${rows.map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(',')).join('\r\n')}`;
    const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url; a.download = `dinig-dashboard-${role.toLowerCase()}-snapshot.csv`; a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const dot = (c: string) => <i className="h-2 w-2 rounded-full" style={{ background: c }} />;

  return (
    <div className="space-y-4">
      <HomeHero name={name} roleLabel={roleLabel} peers={peers.map((p) => ({ name: p.name, avatar: p.avatar, status: p.status, task: p.task, self: p.self }))} openSuggestions={openCount} beans={beans} kudos={kudos.length} onGo={onGo} />
      <PageHead
        eyebrow={<>{now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}<span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold normal-case tracking-normal text-neutral-700 ring-1 ring-neutral-200"><span className="h-1.5 w-1.5 rounded-full" style={{ background: meta.color }} />{roleLabel} · {meta.scope.toLowerCase()}</span></>}
        title="Dashboard"
        sub="Your whole workplace in one dashboard — every indicator, chart and number. Click any card to jump straight in."
        right={<>
          <Seg label="Date range" value={range} onChange={setRange} options={[{ v: 7, l: '7D' }, { v: 30, l: '30D' }, { v: 90, l: '90D' }]} />
          <button onClick={exportCsv} className={ghost}><Download size={13} />Export CSV</button>
          <button onClick={() => onGo({ tab: 'People' })} className={primary}>Open people directory <ArrowRight size={12} /></button>
        </>}
      />

      {/* grouped dashboard navigation */}
      <nav aria-label="Dashboard sections" className="glass sticky top-0 z-20 -mx-1 flex items-center justify-between gap-3 rounded-2xl px-3 py-2.5 shadow-soft ring-1 ring-neutral-200/70">
        <label className="select-pill min-w-0 max-w-full">
          <span className="hidden sm:inline">Dashboard area</span>
          <select aria-label="Dashboard area" value={active} onChange={(e) => jump(e.target.value)}>
            {NAV_GROUPS.map((group) => (
              <optgroup key={group.label} label={group.label}>
                {group.items.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
        <span className="flex shrink-0 items-center gap-1.5 text-[11px] text-neutral-500"><StatusDot color={live ? EMERALD : '#A3A3A3'} pulse={!!live} />{live ? 'Live data connected' : 'Demo data'}</span>
      </nav>

      <Frame>
        {/* ───────── OVERVIEW: KPIs + DINIG cycle + quick access ───────── */}
        <SectionHead id="sec-overview" icon={<GaugeIcon size={18} />} title="Overview" sub="The numbers that matter today" />
        <Row cols="grid-cols-2 lg:grid-cols-4">
          <Stat icon={<TrendingUp size={13} />} label="Engagement index" delta={<Delta v={change(m.eng)} />} foot={`vs ${range} days ago`} spark={m.eng} color={CRIMSON} onClick={() => jump('sec-engagement')}><CountUp value={last(m.eng)} decimals={1} /></Stat>
          <Stat icon={<Activity size={13} />} label="Pulse participation" delta={<Delta v={change(m.part)} unit="%" />} foot="of people answered" spark={m.part} color={EMERALD} onClick={() => jump('sec-engagement')}><CountUp value={last(m.part)} suffix="%" /></Stat>
          <Stat icon={<MessageSquareText size={13} />} label="Avg. HR response" delta={<Delta v={change(m.resp)} unit="d" goodWhenUp={false} />} foot={live?.avgDays != null ? 'Live · target under 2 days' : 'Target: under 2 days'} spark={m.resp} color={SKY} onClick={() => jump('sec-feedback')}><CountUp value={avgResp} decimals={1} suffix=" d" /></Stat>
          <Stat icon={<Inbox size={13} />} label="Open suggestions" delta={live ? <Pill color={EMERALD}><StatusDot color={EMERALD} pulse />Live</Pill> : undefined} foot={`${waiting} awaiting a reply`} spark={live ? live.daily : m.vol} color={AMBER} onClick={() => onGo({ tab: 'Suggestion Inbox' })}><CountUp value={openCount} /></Stat>
          <Stat icon={<Megaphone size={13} />} label="Comprehension rate" delta={<Delta v={-2} unit="%" />} foot="94% viewed · 72% understood" spark={[66, 68, 70, 71, 73, 72]} color={VIOLET} onClick={() => jump('sec-comms')}><CountUp value={72} suffix="%" /></Stat>
          <Stat icon={<Sparkles size={13} />} label="Satisfaction" delta={<Delta v={4} unit="%" />} foot="Virtual Team Building" spark={[80, 84, 86, 88, 90, 92]} color={EMERALD} onClick={() => jump('sec-programs')}><CountUp value={92} suffix="%" /></Stat>
          <Stat icon={<Coffee size={13} />} label="Kape beans given" foot={`${kudos.length} kudos sent`} spark={kudos.length > 1 ? kudos.map((k) => k.n).reverse() : [0, 10, 20, 30]} color={AMBER} onClick={() => jump('sec-recognition')}><CountUp value={given} /></Stat>
          <Stat icon={<Users size={13} />} label="Online now" foot={`of ${COORDS.length} coordinators`} color={SKY} onClick={() => jump('sec-people')}><CountUp value={peers.length} /></Stat>
        </Row>

        <Row cols={G12}>
          <Panel className="lg:col-span-9" title="DINIG cycle" hint="Express → Listen → Respond → Engage → Evaluate → Improve · click a stage to open its room">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
              {CYCLE.map((c, i) => (
                <button key={c.k} onClick={() => onGo({ room: c.room })} className="group rounded-xl bg-neutral-50 p-3 text-left ring-1 ring-neutral-200/70 transition hover:-translate-y-0.5 hover:bg-white hover:ring-[#B8003F]/40 hover:shadow-soft">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#B8003F] text-[11px] font-semibold text-white">{i + 1}</span>
                  <span className="mt-2 block text-[10px] font-semibold uppercase tracking-wider text-[#B8003F]">{c.k}</span>
                  <span className="block text-[13px] font-semibold text-neutral-900">{c.en}</span>
                  <span className="mt-1 block text-[11px] text-neutral-500"><b className="text-[15px] font-semibold tabular-nums text-neutral-900">{cycleVals[i].v}</b> {cycleVals[i].u}</span>
                </button>
              ))}
            </div>
          </Panel>
          <Panel className="lg:col-span-3" title="Quick access" hint="Jump to a section">
            <div className="grid grid-cols-1 gap-1.5">
              {QUICK.map((q) => (
                <button key={q.l} onClick={() => onGo(q.go)} className="flex items-center gap-2 rounded-xl bg-neutral-50 px-2.5 py-2 text-left text-[12px] font-semibold text-neutral-800 ring-1 ring-neutral-200/70 transition hover:bg-white hover:text-[#B8003F] hover:ring-[#B8003F]/40">
                  <span className="text-[#B8003F]">{q.icon}</span><span className="truncate">{q.l}</span>
                </button>
              ))}
            </div>
          </Panel>
        </Row>

        {/* ───────── ENGAGEMENT ───────── */}
        <SectionHead id="sec-engagement" icon={<TrendingUp size={18} />} title="Engagement & wellbeing" sub={`${meta.scope} · last ${range} days`} />
        <Row cols={G12}>
          <Panel className={C8} title="Engagement & participation" hint={`${meta.scope} · last ${range} days`} action={<div className="hidden items-center gap-3 text-[11px] text-neutral-500 sm:flex"><span className="flex items-center gap-1.5">{dot(CRIMSON)}Engagement</span><span className="flex items-center gap-1.5">{dot(AMBER)}Participation</span></div>}>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={m.rows} margin={{ left: -18, right: 6, top: 6, bottom: 0 }}>
                  <defs>
                    <linearGradient id={`${gid}e`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={CRIMSON} stopOpacity={0.24} /><stop offset="100%" stopColor={CRIMSON} stopOpacity={0} /></linearGradient>
                    <linearGradient id={`${gid}p`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={AMBER} stopOpacity={0.2} /><stop offset="100%" stopColor={AMBER} stopOpacity={0} /></linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke="#F0F0F0" />
                  <XAxis dataKey="d" {...axis} interval="preserveStartEnd" minTickGap={24} />
                  <YAxis {...axis} domain={[40, 100]} width={44} />
                  <Tooltip {...tip} cursor={{ stroke: '#D4D4D4', strokeDasharray: '3 3' }} />
                  <Area type="monotone" dataKey="participation" name="Participation %" stroke={AMBER} strokeWidth={2.2} fill={`url(#${gid}p)`} />
                  <Area type="monotone" dataKey="engagement" name="Engagement" stroke={CRIMSON} strokeWidth={2.2} fill={`url(#${gid}e)`} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Panel>
          <Panel className={C4} title="Remote engagement index" hint="Overall score out of 100">
            <div className="flex flex-1 flex-col items-center justify-center gap-4">
              <Ring value={Math.round(last(m.eng))} color={CRIMSON} size={148} stroke={13} sub="of 100" />
              <Callout tone="emerald" title="Recommended:">virtual social gatherings to lift belonging and social interaction.</Callout>
            </div>
          </Panel>
        </Row>
        <Row cols={G12}>
          <Panel className={C4} title="Engagement drivers" hint="What shapes how connected people feel">
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={DRIVERS.map(([k, v]) => ({ k, v }))} outerRadius="72%">
                  <PolarGrid stroke="#EAEAEA" />
                  <PolarAngleAxis dataKey="k" tick={{ fontSize: 10, fill: '#737373' }} />
                  <Radar dataKey="v" name="Score" stroke={CRIMSON} strokeWidth={2} fill={CRIMSON} fillOpacity={0.22} />
                  <Tooltip {...tip} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </Panel>
          <Panel className={C4} title="HR response time" hint="Average days to first reply · target 2 days">
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={m.rows} margin={{ left: -22, right: 6, top: 6, bottom: 0 }}>
                  <defs><linearGradient id={`${gid}r`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={SKY} stopOpacity={0.25} /><stop offset="100%" stopColor={SKY} stopOpacity={0} /></linearGradient></defs>
                  <CartesianGrid vertical={false} stroke="#F0F0F0" />
                  <XAxis dataKey="d" {...axis} interval="preserveStartEnd" minTickGap={28} />
                  <YAxis {...axis} domain={[0, 4]} />
                  <ReferenceLine y={2} stroke={EMERALD} strokeDasharray="4 4" label={{ value: 'target', fontSize: 10, fill: '#059669', position: 'insideTopRight' }} />
                  <Tooltip {...tip} cursor={{ stroke: '#D4D4D4', strokeDasharray: '3 3' }} />
                  <Area type="monotone" dataKey="response" name="Days" stroke={SKY} strokeWidth={2.2} fill={`url(#${gid}r)`} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Panel>
          {canSeePanel(role, 'teams') ? (
            <Panel className={C4} title="Engagement by team" hint="Department view · Manager and above">
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={teams} margin={{ left: -22, right: 6, top: 6 }}>
                    <CartesianGrid vertical={false} stroke="#F0F0F0" />
                    <XAxis dataKey="t" interval={0} tickLine={false} axisLine={false} tick={{ fontSize: 9, fill: '#737373' }} />
                    <YAxis {...axis} domain={[0, 100]} />
                    <Tooltip {...tip} />
                    <Bar dataKey="v" name="Engagement" radius={[8, 8, 0, 0]}>{teams.map((t) => <Cell key={t.t} fill={t.color} />)}</Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Panel>
          ) : <LockedPanel className={C4} title="Engagement by team" min="Manager" />}
        </Row>

        {/* ───────── VOICE & FEEDBACK ───────── */}
        <SectionHead id="sec-feedback" icon={<Inbox size={18} />} title="Employee voice & HR response" sub={live ? 'Live from the anonymous suggestion box' : 'Sample data until suggestions arrive'} right={<button onClick={() => onGo({ tab: 'Suggestion Inbox' })} className={ghost}>Open inbox <ChevronRight size={12} /></button>} />
        <Row cols="grid-cols-1 sm:grid-cols-3">
          <Stat label="Feedback received" foot="all time" color={CRIMSON}><CountUp value={statusTotal + (live ? 0 : 36)} /></Stat>
          <Stat label="Acknowledged" foot="HR has seen it" color={SKY}><CountUp value={live ? statusTotal - live.open : 42} /></Stat>
          <Stat label="Action implemented" foot="resolved with a change" color={EMERALD}><CountUp value={live ? live.resolved : 28} /></Stat>
        </Row>
        <Row cols={G12}>
          <Panel className={C4} title="Suggestions by type" hint={live ? 'Live · all time' : 'Sample data'}>
            <Donut centre="total" data={Object.keys(CAT_COLOR).map((k) => ({ name: k, value: mix[k] || 0, color: CAT_COLOR[k] }))} empty="No suggestions yet." />
          </Panel>
          <Panel className={C4} title="Status & pipeline" hint="Open → In review → Resolved">
            <div className="flex h-3 w-full overflow-hidden rounded-full bg-neutral-100">
              {statusBar.map((b) => <div key={b.l} className="h-full transition-all duration-700" style={{ width: `${(b.n / statusTotal) * 100}%`, background: b.c }} />)}
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {statusBar.map((b) => <div key={b.l}><div className="flex items-center gap-1.5 text-[11px] text-neutral-500">{dot(b.c)}{b.l}</div><div className="text-xl font-semibold tabular-nums text-neutral-900">{b.n}</div></div>)}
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
          <Panel className={C4} title="Suggestions per day" hint="Last 14 days">
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={daily} margin={{ left: -26, right: 6, top: 6 }}>
                  <CartesianGrid vertical={false} stroke="#F0F0F0" />
                  <XAxis dataKey="d" {...axis} interval="preserveStartEnd" minTickGap={26} />
                  <YAxis allowDecimals={false} {...axis} />
                  <Tooltip {...tip} />
                  <Bar dataKey="n" name="Suggestions" fill={CRIMSON} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>
        </Row>
        <Row cols={G12}>
          <Panel className={C4} title="My feedback scrolls" hint="Where your own feedback stands" action={<button onClick={() => onGo({ room: 'desk' })} className="text-[11px] font-semibold text-[#B8003F] hover:underline">Dinig Desk</button>}>
            {scrolls.length === 0 ? <Empty>No scrolls yet.</Empty> : (
              <ul className="space-y-2.5">
                {scrolls.slice(0, 5).map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-2 text-[12px]">
                    <span className="min-w-0 flex-1 truncate text-neutral-700">{s.text}</span>
                    <Pill color={s.stage >= 5 ? EMERALD : s.stage >= 2 ? SKY : AMBER}>{STAGES[s.stage]}</Pill>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel className={C8} title="What changed because of you" hint="Wall of Voices — you said, we did" action={<button onClick={() => onGo({ room: 'wall' })} className="text-[11px] font-semibold text-[#B8003F] hover:underline">Open wall</button>}>
            <ul className="grid gap-3 sm:grid-cols-2">
              {WALL.map((w) => (
                <li key={w.said} className="rounded-xl bg-neutral-50 p-3 ring-1 ring-neutral-200/70">
                  <p className="text-[11px] text-neutral-400">You said</p>
                  <p className="text-[13px] font-medium text-neutral-800">“{w.said}”</p>
                  <p className="mt-2 flex items-center gap-1.5 text-[12px] font-semibold text-emerald-700"><ThumbsUp size={12} />{w.did}</p>
                  <p className="text-[10px] text-neutral-400">{w.date}</p>
                </li>
              ))}
            </ul>
          </Panel>
        </Row>

        {/* ───────── COMMUNICATION ───────── */}
        <SectionHead id="sec-comms" icon={<Megaphone size={18} />} title="Communication health" sub="Measures understanding, not just views" right={<button onClick={() => onGo({ room: 'announce' })} className={ghost}>Announcement Studio <ChevronRight size={12} /></button>} />
        <Row cols="grid-cols-1 sm:grid-cols-3">
          <Stat label="Announcement reach" foot="received & seen" color={SKY}><CountUp value={94} suffix="%" /></Stat>
          <Stat label="Acknowledgment rate" foot="confirmed read" color={EMERALD}><CountUp value={86} suffix="%" /></Stat>
          <Stat label="Pending inquiries" foot="clarification requests" color={AMBER}><CountUp value={12} /></Stat>
        </Row>
        <Row cols={G12}>
          <Panel className={C4} title="Communication journey" hint="From target audience to real understanding">
            <div className="space-y-3">
              {JOURNEY.map(([l, v], i) => <Meter key={l} label={l} value={v} color={i === JOURNEY.length - 1 ? AMBER : CRIMSON} />)}
            </div>
            <div className="mt-4"><Callout tone="amber" title="Gap identified.">94% viewed announcements but only 72% understood them.</Callout></div>
          </Panel>
          <Panel className={C4} title="Acknowledgment heatmap" hint="Team × day, % acknowledged">
            <div className="grid grid-cols-[88px_repeat(5,minmax(0,1fr))] gap-1.5 text-center text-[11px]">
              <span />{['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((d) => <b key={d} className="text-neutral-500">{d}</b>)}
              {HEAT_TEAMS.map((t, i) => [
                <span key={t} className="self-center truncate text-left text-neutral-700">{t}</span>,
                ...HEAT[i].map((v, j) => {
                  const background = v > 85 ? EMERALD : v > 70 ? SKY : AMBER;
                  return <span key={t + j} className="rounded-lg py-2 font-semibold tabular-nums transition hover:scale-105" style={{ background, color: contrastTextColor(background) }}>{v}</span>;
                }),
              ])}
            </div>
            <div className="mt-3 flex items-center gap-3 text-[10px] text-neutral-500"><span className="flex items-center gap-1">{dot(EMERALD)}&gt; 85</span><span className="flex items-center gap-1">{dot(SKY)}71–85</span><span className="flex items-center gap-1">{dot(AMBER)}≤ 70</span></div>
          </Panel>
          <Panel className={C4} title="Needs a response" hint="Clarifications & unacknowledged memos">
            <ul className="space-y-2">
              {CLARIFY.map((q) => (
                <li key={q}><button onClick={() => onGo({ room: 'announce' })} className="flex w-full items-start gap-2 rounded-lg px-1 py-1 text-left text-[12px] text-neutral-700 transition hover:bg-neutral-50"><MessageSquareText size={13} className="mt-0.5 shrink-0 text-[#B8003F]" /><span>{q}</span></button></li>
              ))}
            </ul>
            <div className="mt-3 border-t border-neutral-100 pt-3">
              <p className="mb-2 text-[10px] font-medium uppercase tracking-wider text-neutral-400">Not yet acknowledged</p>
              <div className="flex flex-wrap gap-1.5">{UNACK.map((u) => <Pill key={u} color={AMBER}>{u}</Pill>)}</div>
            </div>
          </Panel>
        </Row>

        {/* ───────── PROGRAMS & IMPACT ───────── */}
        <SectionHead id="sec-programs" icon={<BarChart3 size={18} />} title="Programs & impact" sub="What people want, what we run, and whether it worked" right={<button onClick={() => onGo({ room: 'plan' })} className={ghost}>Planning Room <ChevronRight size={12} /></button>} />
        <Row cols={G12}>
          <Panel className={C4} title="What employees want" hint="Interest by activity, %">
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={WANT.map(([k, v]) => ({ k, v }))} layout="vertical" margin={{ left: 0, right: 12, top: 0, bottom: 0 }}>
                  <XAxis type="number" hide domain={[0, 100]} />
                  <YAxis type="category" dataKey="k" width={118} {...axis} />
                  <Tooltip {...tip} />
                  <Bar dataKey="v" name="Interest %" radius={[0, 8, 8, 0]} barSize={14}>{WANT.map((_, i) => <Cell key={i} fill={i === 0 ? CRIMSON : '#E8B4C4'} />)}</Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>
          <Panel className={C4} title="Before vs after" hint="Virtual Team Building · survey change" action={<Pill color={EMERALD}>Verdict: Continue</Pill>}>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={BEFORE_AFTER} margin={{ left: -22, right: 6, top: 6 }}>
                  <CartesianGrid vertical={false} stroke="#F0F0F0" />
                  <XAxis dataKey="k" {...axis} />
                  <YAxis {...axis} domain={[0, 100]} />
                  <Tooltip {...tip} />
                  <Bar dataKey="before" name="Before" fill="#D4D4D4" radius={[6, 6, 0, 0]} barSize={14} />
                  <Bar dataKey="after" name="After" fill={EMERALD} radius={[6, 6, 0, 0]} barSize={14} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-1 text-[10px] text-neutral-400">Grey: before · Green: after. Survey changes suggest improvement but do not prove causation.</p>
          </Panel>
          <Panel className={C4} title="Program comparison" hint="42 of 50 participants took part">
            <table className="w-full text-left text-[12px]">
              <thead><tr className="text-[10px] uppercase tracking-wider text-neutral-400"><th className="pb-2 font-medium">Program</th><th className="pb-2 font-medium">Satisf.</th><th className="pb-2 text-right font-medium">Belonging</th></tr></thead>
              <tbody className="divide-y divide-neutral-100">
                {PROGRAMS.map(([p, s, b]) => (
                  <tr key={p}><td className="py-2.5 pr-2 font-medium text-neutral-800">{p}</td><td className="tabular-nums text-neutral-700">{s}%</td><td className="text-right"><Pill color={EMERALD}>{b} pts</Pill></td></tr>
                ))}
              </tbody>
            </table>
            <div className="mt-auto pt-4"><Meter label="Participation" value={42} max={50} suffix="/50" color={SKY} /></div>
          </Panel>
        </Row>
        <Row cols={G12}>
          <Panel className={C4} title="Ideas board" hint="Votes from the team" action={<button onClick={() => onGo({ room: 'plan' })} className="text-[11px] font-semibold text-[#B8003F] hover:underline">Planning Room</button>}>
            {ideasSorted.length === 0 ? <Empty>No ideas yet.</Empty> : (
              <ul className="space-y-3">
                {ideasSorted.slice(0, 5).map((i) => (
                  <li key={i.id}>
                    <div className="mb-1 flex items-center justify-between gap-2 text-[12px]"><span className="truncate font-medium text-neutral-800">{i.t}</span><span className="flex items-center gap-2"><Pill color={IDEA_COLOR[i.status] ?? '#737373'}>{i.status}</Pill><b className="tabular-nums text-neutral-900">▲ {i.votes}</b></span></div>
                    <div className="h-1.5 rounded-full bg-neutral-100"><div className="h-1.5 rounded-full transition-all duration-700" style={{ width: `${(i.votes / maxVotes) * 100}%`, background: IDEA_COLOR[i.status] ?? CRIMSON }} /></div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel className={C4} title="This month" hint={now.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}>
            <div className="grid grid-cols-7 gap-1 text-center text-[10px]">
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <b key={i} className="pb-1 text-neutral-400">{d}</b>)}
              {Array.from({ length: lead }, (_, i) => <span key={`b${i}`} />)}
              {Array.from({ length: monthDays }, (_, i) => {
                const d = new Date(now.getFullYear(), now.getMonth(), i + 1);
                const k = keyOf(d);
                const ev = evByDay[k];
                const today = i + 1 === now.getDate();
                return <span key={k} title={ev?.join(', ')} className={`rounded-lg py-1.5 tabular-nums transition ${ev ? 'bg-[#B8003F] font-semibold text-white' : 'bg-neutral-50 text-neutral-600'} ${today ? 'ring-2 ring-[#F2A93B] ring-offset-1' : ''}`}>{i + 1}</span>;
              })}
            </div>
          </Panel>
          <Panel className={C4} title="Upcoming activities" hint="From the programs board">
            <ul className="-mx-1 divide-y divide-neutral-100">
              {upcoming.map((e) => (
                <li key={e.t + e.when}><button onClick={() => onGo({ room: 'plan' })} className="flex w-full items-center gap-3 rounded-lg px-1 py-2.5 text-left transition hover:bg-neutral-50"><Calendar size={15} className="shrink-0 text-[#B8003F]" /><span className="min-w-0 flex-1 truncate text-[13px] text-neutral-800">{e.t}</span><span className="shrink-0 text-[11px] tabular-nums text-neutral-400">{e.when}</span></button></li>
              ))}
            </ul>
          </Panel>
        </Row>

        {/* ───────── RECOGNITION ───────── */}
        <SectionHead id="sec-recognition" icon={<Coffee size={18} />} title="Recognition" sub="Kape beans sent between coworkers" right={<button onClick={() => onGo({ tab: 'People' })} className={ghost}>Give kudos <ChevronRight size={12} /></button>} />
        <Row cols={G12}>
          <Panel className={C4} title="Where the beans went" hint="Share of beans by recipient">
            <Donut centre="beans" empty="Send your first kudos to see the split." data={ranked.slice(0, 6).map(([n, v], i) => ({ name: n, value: v, color: PALETTE[i % PALETTE.length] }))} />
          </Panel>
          <Panel className={C4} title="Leaderboard" hint="Most appreciated teammates">
            <RankBars suffix=" beans" rows={ranked.slice(0, 5).map(([n, v], i) => ({ label: n, value: v, color: PALETTE[i % PALETTE.length], lead: <Avatar text={initials(n)} color={colorFor(n)} size={28} /> }))} />
            <div className="mt-auto pt-4"><Meter label="Your beans used" value={beansUsed} color={AMBER} foot={`${beans} of ${BEANS_START} left to give`} /></div>
          </Panel>
          <Panel className={C4} title="Kudos feed" hint="Newest first">
            {kudos.length === 0 ? <Empty>No kudos yet.</Empty> : (
              <ul className="space-y-3">
                {kudos.slice(0, 5).map((k) => (
                  <li key={k.id} className="flex items-start gap-2.5">
                    <Avatar text={initials(k.to)} color={colorFor(k.to)} size={28} />
                    <span className="min-w-0 flex-1 text-[12px] leading-snug text-neutral-700"><b className="text-neutral-900">{k.to}</b><span className="block break-words text-neutral-500">{k.msg}</span></span>
                    <Pill color={EMERALD}>+{k.n}</Pill>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </Row>

        {/* ───────── PEOPLE & TEAM ───────── */}
        <SectionHead id="sec-people" icon={<Users size={18} />} title="People & team" sub="Who is active, what needs attention, and what is happening" right={<button onClick={() => onGo({ tab: 'People' })} className={ghost}>Open directory <ChevronRight size={12} /></button>} />
        <Row cols={G12}>
          <Panel className={C4} title="Team activity" hint="Teammates active in this workspace" action={<Pill color={EMERALD}>{peers.length} active</Pill>}>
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
          <Panel className={C4} title="Needs your attention" hint="Based on your role">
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
          <Panel className={C4} title="What’s happening" hint="Latest across the whole platform">
            <ul className="-mx-1 divide-y divide-neutral-100">
              {feed.map((f, i) => (
                <li key={i}>
                  <button onClick={() => onGo(f.go)} className="group flex w-full items-center gap-2.5 rounded-lg px-1 py-2 text-left transition hover:bg-neutral-50">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-neutral-500">{f.icon}</span>
                    <span className="min-w-0 flex-1"><span className="block text-[12px] leading-snug text-neutral-800">{f.title}</span><span className="text-[10px] text-neutral-400">{f.sub}</span></span>
                    <ChevronRight size={14} className="shrink-0 text-neutral-300 transition group-hover:translate-x-0.5 group-hover:text-[#B8003F]" />
                  </button>
                </li>
              ))}
            </ul>
          </Panel>
        </Row>
        <Row cols={G12}>
          {canSeePanel(role, 'teams') ? (
            <Panel className={C4} title="Team roster" hint="Coordinators by team">
              <ul className="space-y-3">
                {teams.map((t) => {
                  const mem = COORDS.filter((c) => c.team === t.t);
                  return (
                    <li key={t.t}>
                      <div className="mb-1 flex items-center justify-between text-[12px]"><span className="font-medium text-neutral-800">{t.t}</span><span className="flex items-center gap-2"><b className="tabular-nums text-neutral-900">{t.v}</b><Delta v={t.d} /></span></div>
                      <div className="flex items-center gap-1">{mem.map((c) => <Avatar key={c.id} text={initials(c.name)} color={c.color} size={22} />)}<div className="ml-2 h-1.5 flex-1 rounded-full bg-neutral-100"><div className="h-1.5 rounded-full transition-all duration-700" style={{ width: `${t.v}%`, background: t.color }} /></div></div>
                    </li>
                  );
                })}
              </ul>
            </Panel>
          ) : <LockedPanel className={C4} title="Team roster" min="Manager" />}
          {canSeePanel(role, 'org') ? (
            <Panel className={C8} title="Organisation health" hint="All departments · Management only">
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
                        <td className="w-24 pr-1"><Spark height={24} color={d.d >= 0 ? EMERALD : ROSE} data={series(900 + i, d.eng, d.d * 2, 3, 8, 30, 100)} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          ) : <LockedPanel className={C8} title="Organisation health" min="Management" />}
        </Row>
      </Frame>
      <p className="pb-2 text-[11px] text-neutral-400">Suggestion counts, response time and presence are live. Other charts use scoped sample data until real survey data is connected.</p>
    </div>
  );
}
