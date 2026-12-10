import { useMemo, useState } from 'react';
import {
  Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { BellRing, Check, HelpCircle, MailCheck, Send } from 'lucide-react';
import { useStore } from '@/store';
import { ackHeatmap, announcements } from '@/data/mockData';
import { BuildingPageHeader, PageBody, SectionCard } from '@/components/PageChrome';
import { Chip, ParchmentCard, SampleDataBadge, WaxSeal } from '@/components/ui';
import { pushToast } from '@/components/ui/Feedback';
import type { Announcement } from '@/data/types';
import { cn } from '@/lib/utils';

const FUNNEL_KEYS = [
  { key: 'delivered', label: 'Delivered', color: '#8C8F98' },
  { key: 'opened', label: 'Opened', color: '#8FD3F4' },
  { key: 'acknowledged', label: 'Acknowledged', color: '#F2B84B' },
  { key: 'understood', label: 'Understood', color: '#6BAA4F' },
  { key: 'clarification', label: 'Needs Clarification', color: '#C8433A' },
] as const;

function Funnel({ anns }: { anns: Announcement[] }) {
  const [selected, setSelected] = useState(anns[0].id);
  const ann = anns.find(a => a.id === selected) ?? anns[0];

  return (
    <div>
      <div className="flex flex-wrap gap-1.5 mb-3">
        {anns.map(a => (
          <button
            key={a.id}
            type="button"
            onClick={() => setSelected(a.id)}
            className={cn(
              'text-[11px] font-semibold px-2 py-1 rounded-lg border-2 border-ink transition-colors',
              selected === a.id ? 'bg-ember text-ink' : 'bg-parchment hover:bg-parchment-dark'
            )}
          >
            {a.title.length > 32 ? a.title.slice(0, 30) + '…' : a.title}
          </button>
        ))}
      </div>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={[ann]} layout="vertical" margin={{ left: 20, right: 30 }} barCategoryGap={8}>
            <XAxis type="number" hide />
            <YAxis type="category" dataKey="title" hide />
            <Tooltip
              formatter={v => [`${v} people`, '']}
              contentStyle={{ background: '#FBF0DA', border: '3px solid #2B2438', borderRadius: 10, fontFamily: 'Inter' }}
              labelStyle={{ display: 'none' }}
            />
            <Bar dataKey="delivered" name="Delivered" fill="#8C8F98" stroke="#2B2438" strokeWidth={2} radius={[6, 0, 0, 6]} />
            <Bar dataKey="opened" name="Opened" fill="#8FD3F4" stroke="#2B2438" strokeWidth={2} />
            <Bar dataKey="acknowledged" name="Acknowledged" fill="#F2B84B" stroke="#2B2438" strokeWidth={2} />
            <Bar dataKey="understood" name="Understood" fill="#6BAA4F" stroke="#2B2438" strokeWidth={2} />
            <Bar dataKey="clarification" name="Needs Clarification" fill="#C8433A" stroke="#2B2438" strokeWidth={2} radius={[0, 6, 6, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1">
        {FUNNEL_KEYS.map(k => (
          <span key={k.key} className="flex items-center gap-1 text-[11px] font-semibold text-ink/70">
            <span className="w-3 h-3 rounded border-2 border-ink" style={{ background: k.color }} />
            {k.label}: {ann[k.key]}
          </span>
        ))}
      </div>
    </div>
  );
}

function Heatmap() {
  const cellColor = (rate: number) => {
    if (rate >= 85) return '#4F8539';
    if (rate >= 75) return '#6BAA4F';
    if (rate >= 65) return '#F2B84B';
    return '#C8433A';
  };
  const teams = [...new Set(ackHeatmap.map(r => r.team))];
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

  return (
    <div className="overflow-x-auto scrollbar-thin">
      <table className="border-collapse text-[11px]" aria-label="Acknowledgment rate by team and day">
        <thead>
          <tr>
            <th className="p-1 text-left text-ink/60 font-semibold">Team</th>
            {days.map(d => <th key={d} className="p-1 text-ink/60 font-semibold">{d}</th>)}
          </tr>
        </thead>
        <tbody>
          {teams.map(team => (
            <tr key={team}>
              <td className="p-1 font-semibold text-ink whitespace-nowrap">{team}</td>
              {days.map(day => {
                const cell = ackHeatmap.find(r => r.team === team && r.day === day)!;
                return (
                  <td key={day} className="p-0.5">
                    <div
                      className="w-14 h-8 rounded border-2 border-ink flex items-center justify-center font-bold text-ink"
                      style={{ background: cellColor(cell.rate) }}
                      title={`${team} — ${day}: ${cell.rate}% acknowledged`}
                    >
                      {cell.rate}%
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function TownCrierPage() {
  const { clarifications, replyClarification, nudged, nudge, pushCrier, markedUnderstood, markUnderstood } = useStore();
  const [replyId, setReplyId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  const anns = useMemo(
    () => announcements.map(a => markedUnderstood[a.id]
      ? { ...a, understood: a.understood + 1, acknowledged: Math.min(a.delivered, a.acknowledged + 1) }
      : a),
    [markedUnderstood]
  );

  const gaps = useMemo(
    () =>
      anns
        .map(a => ({ ...a, confusionRate: Math.round((a.clarification / a.delivered) * 100) }))
        .filter(a => a.confusionRate >= 15),
    [anns]
  );
  const avgAck = (anns.reduce((s, a) => s + a.avgHoursToAck, 0) / anns.length).toFixed(1);

  return (
    <>
      <BuildingPageHeader
        title="Town Crier's Tower"
        subtitle="Received AND understood — not just viewed. Views and reactions are not comprehension."
        tone="#5FB2DD"
        icon={<MailCheck className="w-6 h-6 text-ink" />}
      >
        <SampleDataBadge />
      </BuildingPageHeader>

      <PageBody className="grid gap-4 md:grid-cols-2 items-start">
        <SectionCard title="Announcement funnel" className="md:col-span-2" badge={<span className="text-[10px] font-body font-semibold text-ink/50">per announcement</span>}>
          <Funnel anns={anns} />
        </SectionCard>

        <SectionCard title="Clarification Requests inbox" badge={<WaxSeal>{clarifications.filter(c => !c.replied).length}</WaxSeal>}>
          <ul className="space-y-2">
            {clarifications.map(c => (
              <li key={c.id} className="bg-parchment border-2 border-ink rounded-lg p-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <HelpCircle className="w-4 h-4 text-forge shrink-0" />
                  <span className="text-sm font-semibold text-ink flex-1 min-w-0">{c.fromName} asked:</span>
                  {c.replied ? <Chip label="Replied" /> : <Chip label="Needs reply" />}
                </div>
                <p className="text-xs text-ink/75 mt-1">“{c.message}”</p>
                {c.replied && c.reply && (
                  <p className="mt-1 text-xs text-grass-dark border-l-4 border-grass pl-2">Our reply: {c.reply}</p>
                )}
                {!c.replied && (
                  replyId === c.id ? (
                    <form
                      className="mt-2 flex gap-1.5"
                      onSubmit={e => {
                        e.preventDefault();
                        if (!replyText.trim()) return;
                        replyClarification(c.id, replyText.trim());
                        pushCrier('A reply scroll went out to a clarification request.', 'response');
                        setReplyId(null); setReplyText('');
                      }}
                    >
                      <input
                        value={replyText}
                        onChange={e => setReplyText(e.target.value)}
                        placeholder="Type the explanation…"
                        className="flex-1 text-xs bg-parchment-light border-2 border-ink rounded px-1.5 py-1"
                        aria-label="Reply"
                      />
                      <button type="submit" className="ember-btn text-xs px-2 py-1"><Send className="w-3.5 h-3.5" /></button>
                    </form>
                  ) : (
                    <button type="button" className="ghost-btn mt-1.5" onClick={() => setReplyId(c.id)}>
                      <Send className="w-3.5 h-3.5" /> Reply
                    </button>
                  )
                )}
              </li>
            ))}
          </ul>
        </SectionCard>

        <SectionCard title="Unacknowledged announcements">
          <ul className="space-y-2">
            {anns.filter(a => a.acknowledged < a.delivered).map(a => {
              const pending = a.delivered - a.acknowledged;
              return (
                <li key={a.id} className="flex flex-wrap items-center gap-2 bg-parchment border-2 border-ink rounded-lg p-2">
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm font-semibold text-ink">{a.title}</span>
                    <span className="block text-[11px] text-ink/60">{pending} teammates have not acknowledged yet</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => { nudge(a.id); pushCrier(`A nudge went out for “${a.title}”.`, 'ack'); }}
                    className={cn('ghost-btn shrink-0', nudged[a.id] && 'bg-ember')}
                    aria-label={`Nudge pending people for ${a.title}`}
                  >
                    <BellRing className="w-3.5 h-3.5" /> {nudged[a.id] ? 'Nudged!' : 'Nudge'}
                  </button>
                  <button
                    type="button"
                    disabled={markedUnderstood[a.id]}
                    onClick={() => { markUnderstood(a.id); pushToast(`“${a.title}” marked understood — the funnel just moved up.`, 'success'); pushCrier(`One more teammate truly understood “${a.title}”.`, 'ack'); }}
                    className={cn('ghost-btn shrink-0', markedUnderstood[a.id] && 'bg-grass text-parchment-light')}
                    aria-label={`Mark ${a.title} as understood`}
                  >
                    <Check className="w-3.5 h-3.5" /> {markedUnderstood[a.id] ? 'Understood' : 'Mark understood'}
                  </button>
                </li>
              );
            })}
            {anns.every(a => a.acknowledged >= a.delivered) && (
              <li className="text-xs text-grass-dark font-semibold py-2">Lahat ay nakapag-acknowledge — everyone has acknowledged!</li>
            )}
          </ul>
        </SectionCard>

        <SectionCard title="Acknowledgment heatmap" className="md:col-span-2">
          <div className="grid md:grid-cols-2 gap-4">
            <Heatmap />
            <div className="flex flex-col gap-3">
              <ParchmentCard className="bg-parchment">
                <p className="text-xs font-bold text-ink/60 uppercase">Average time-to-acknowledge</p>
                <p className="font-display text-4xl text-ink">{avgAck}<span className="text-lg"> hours</span></p>
                <p className="text-xs text-ink/60 mt-1">Across the last 4 announcements. Target: under 8 hours.</p>
              </ParchmentCard>
              <div className={cn('rounded-card border-[3px] border-ink p-3', gaps.length ? 'bg-banner-light' : 'bg-grass-light')}>
                <p className="font-display text-sm text-ink">Communication Gaps</p>
                {gaps.length === 0 ? (
                  <p className="text-xs text-ink/70 mt-1">No topic has a high confusion rate right now. Malinaw!</p>
                ) : (
                  <ul className="mt-1 space-y-1.5">
                    {gaps.map(g => (
                      <li key={g.id} className="text-xs text-ink/80">
                        <span className="font-bold text-banner-dark">{g.topic}</span> — “{g.title}” has a {g.confusionRate}% confusion rate ({g.clarification} of {g.delivered} asked for clarification). Consider a live Q&A or a Tagalog explainer.
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </SectionCard>
      </PageBody>
    </>
  );
}
