import { useMemo, useState } from 'react';
import {
  CartesianGrid, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer,
  Line, LineChart, Tooltip, XAxis, YAxis, Legend,
} from 'recharts';
import { Eye, EyeOff, Flame, Users } from 'lucide-react';
import { useStore } from '@/store';
import { coordinators, engagementNow, engagementTrend } from '@/data/mockData';
import type { EngagementScores } from '@/data/types';
import { BuildingPageHeader, PageBody, SectionCard } from '@/components/PageChrome';
import { ParchmentCard, SampleDataBadge } from '@/components/ui';
import { cn } from '@/lib/utils';

const DIMENSIONS = [
  { key: 'belonging', label: 'Belonging', color: '#E8743B' },
  { key: 'socialInteraction', label: 'Social Interaction', color: '#F2B84B' },
  { key: 'participation', label: 'Participation', color: '#6BAA4F' },
  { key: 'recognition', label: 'Recognition', color: '#C8433A' },
  { key: 'managementSupport', label: 'Mgmt Support', color: '#5FB2DD' },
] as const;

function radarData(scores: EngagementScores, prefix?: string) {
  return DIMENSIONS.map(d => ({
    dim: d.label,
    [`now${prefix || ''}`]: scores[d.key],
  }));
}

function ConnectionMap({ anonymize }: { anonymize: boolean }) {
  const { connections } = useStore();
  const nodes = coordinators.slice(0, 6).map((c, i) => ({
    id: `n${i + 1}`,
    name: anonymize ? `Villager ${i + 1}` : c.name,
    x: [50, 22, 78, 14, 50, 86][i],
    y: [16, 40, 40, 70, 62, 70][i],
    dim: [false, false, false, true, true, false][i],
    color: c.color,
  }));
  const links = useMemo(
    () =>
      Object.entries(connections).flatMap(([from, tos]) =>
        tos.map(to => ({ from, to }))
      ),
    [connections]
  );

  return (
    <div className="relative w-full h-72 bg-wood-dark rounded-card border-[3px] border-ink overflow-hidden" role="img" aria-label="Connection map of coordinators">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
        {links.map((l, i) => {
          const a = nodes.find(n => n.id === l.from)!;
          const b = nodes.find(n => n.id === l.to)!;
          return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#F2B84B" strokeWidth="0.6" opacity="0.7" strokeDasharray="1.5 1.5" vectorEffect="non-scaling-stroke" />;
        })}
      </svg>
      {nodes.map(n => (
        <div
          key={n.id}
          className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
          style={{ left: `${n.x}%`, top: `${n.y}%` }}
        >
          <span
            className={cn('w-9 h-9 rounded-full border-[3px] border-ink flex items-center justify-center font-display text-xs text-ink', n.dim && 'opacity-60 saturate-50')}
            style={{ backgroundColor: n.color }}
          >
            {n.name.slice(0, 2)}
          </span>
          <span className="text-[9px] font-semibold text-parchment-light mt-0.5 bg-ink/50 rounded px-1">{n.name}</span>
          {n.dim && (
            <span className="text-[8px] text-ember flex items-center gap-0.5 animate-flicker" title="May need a check-in">
              <Flame className="w-2.5 h-2.5" /> check-in?
            </span>
          )}
        </div>
      ))}
      <p className="absolute bottom-1.5 right-2 text-[9px] text-parchment-dark/70">Dim torch = fewer interactions — may need a check-in</p>
    </div>
  );
}

export function GuildHallPage() {
  const { pushCrier } = useStore();
  const [anonymize, setAnonymize] = useState(true);
  const [segment, setSegment] = useState('All');
  const segments = ['All', 'People Ops', 'Field Ops', 'Programs', '1–2 yrs', '2–4 yrs', '4+ yrs'];

  const nowData = radarData(engagementNow, 'X').map(d => ({
    dim: d.dim,
    now: d.nowX,
  }));
  const trendData = engagementTrend.map(w => ({
    week: w.week,
    Belonging: w.belonging,
    Social: w.socialInteraction,
    Participation: w.participation,
    Recognition: w.recognition,
    'Mgmt Support': w.managementSupport,
  }));

  return (
    <>
      <BuildingPageHeader
        title="Guild Hall"
        subtitle="The social and relational side of remote life — belonging, not just output"
        tone="#6BAA4F"
        icon={<Users className="w-6 h-6 text-ink" />}
      >
        <SampleDataBadge />
      </BuildingPageHeader>

      <PageBody className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-ink/60 uppercase">Segment:</span>
          {segments.map(s => (
            <button
              key={s}
              type="button"
              onClick={() => setSegment(s)}
              className={cn(
                'text-[11px] font-semibold px-2 py-1 rounded-lg border-2 border-ink transition-colors',
                segment === s ? 'bg-grass text-parchment-light' : 'bg-parchment hover:bg-parchment-dark'
              )}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-2 items-start">
          <SectionCard title="5 dimensions of remote belonging" badge={<span className="text-[10px] font-body font-semibold text-ink/50">{segment}</span>}>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={nowData} outerRadius="72%">
                  <PolarGrid stroke="#2B2438" strokeOpacity={0.3} />
                  <PolarAngleAxis dataKey="dim" tick={{ fill: '#2B2438', fontSize: 11, fontFamily: 'Inter', fontWeight: 600 }} />
                  <PolarRadiusAxis domain={[0, 100]} tick={{ fill: '#2B2438', fontSize: 9 }} tickCount={5} />
                  <Radar dataKey="now" stroke="#2B2438" strokeWidth={2} fill="#E8743B" fillOpacity={0.55} />
                  <Tooltip contentStyle={{ background: '#FBF0DA', border: '3px solid #2B2438', borderRadius: 10, fontFamily: 'Inter' }} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </SectionCard>

          <SectionCard title="12-week trend" badge={<span className="text-[10px] font-body font-semibold text-ink/50">all five dimensions</span>}>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid stroke="#2B2438" strokeOpacity={0.15} />
                  <XAxis dataKey="week" tick={{ fill: '#2B2438', fontSize: 10 }} />
                  <YAxis domain={[40, 90]} tick={{ fill: '#2B2438', fontSize: 10 }} />
                  <Tooltip contentStyle={{ background: '#FBF0DA', border: '3px solid #2B2438', borderRadius: 10, fontFamily: 'Inter' }} />
                  <Legend wrapperStyle={{ fontSize: 11, fontFamily: 'Inter' }} />
                  <Line type="monotone" dataKey="Belonging" stroke="#E8743B" strokeWidth={2.5} dot={false} />
                  <Line type="monotone" dataKey="Social" stroke="#F2B84B" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="Participation" stroke="#6BAA4F" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="Recognition" stroke="#C8433A" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="Mgmt Support" stroke="#5FB2DD" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </SectionCard>
        </div>

        <SectionCard
          title="Connection Map"
          action={
            <button type="button" onClick={() => setAnonymize(a => !a)} className="ghost-btn">
              {anonymize ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              {anonymize ? 'Show names' : 'Anonymized'}
            </button>
          }
        >
          <ConnectionMap anonymize={anonymize} />
        </SectionCard>

        <div className="grid gap-3 md:grid-cols-2">
          <ParchmentCard className="bg-ember-light">
            <p className="font-display text-sm text-ink mb-1">Plain-language insights</p>
            <ul className="text-xs text-ink/80 space-y-1.5 list-disc pl-4">
              <li>Belonging dipped 8% after the quiet month (weeks 5–7) and recovered once Kapihan Nights restarted.</li>
              <li>Field Ops has the fewest cross-team connections — a Kape Break pairing with People Ops could help.</li>
              <li>Recognition is the lowest dimension this month. Shoutouts on the Tavern wall are one small fix.</li>
            </ul>
          </ParchmentCard>
          <ParchmentCard className="bg-sky/40">
            <p className="font-display text-sm text-ink mb-1">About this data</p>
            <p className="text-xs text-ink/70">
              Scores come from weekly pulse surveys and activity check-ins. The map is anonymized by default to keep
              trust — turn on names only when planning a specific check-in. Your review actions are logged to the Town Crier feed.{' '}
              <button type="button" className="underline font-semibold" onClick={() => pushCrier('A supervisor reviewed the Guild Hall insights.', 'ack')}>Log review</button>
            </p>
          </ParchmentCard>
        </div>
      </PageBody>
    </>
  );
}
