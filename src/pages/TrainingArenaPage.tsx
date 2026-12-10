import { useState } from 'react';
import {
  Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { Swords } from 'lucide-react';
import { programResults } from '@/data/mockData';
import type { ProgramResult } from '@/data/types';
import { BuildingPageHeader, PageBody, SectionCard } from '@/components/PageChrome';
import { Chip, ParchmentCard, SampleDataBadge } from '@/components/ui';

function verdictChip(verdict: ProgramResult['verdict']) {
  return <Chip label={verdict} />;
}

function delta(before: number, after: number) {
  const d = after - before;
  return { d, label: `${d > 0 ? '+' : ''}${d}` };
}

export function TrainingArenaPage() {
  const [selected, setSelected] = useState(programResults[0].id);
  const sel = programResults.find(p => p.id === selected)!;
  const deltas = [
    { label: 'Engagement', value: sel.engagementAfter - sel.engagementBefore },
    { label: 'Social experience', value: sel.socialAfter - sel.socialBefore },
    { label: 'Belonging', value: sel.belongingAfter - sel.belongingBefore },
  ];

  return (
    <>
      <BuildingPageHeader
        title="Training Arena"
        subtitle="Did the program actually work? Before-and-after beats headcount."
        tone="#8C8F98"
        icon={<Swords className="w-6 h-6 text-ink" />}
      >
        <SampleDataBadge />
      </BuildingPageHeader>

      <PageBody className="space-y-4">
        <ParchmentCard className="bg-ember-light border-b-[6px] border-ember">
          <p className="text-xs text-ink/80">
            <strong>Read with care:</strong> survey changes show possible improvement but do not prove the activity
            caused them. Small samples, self-report, and timing all play a role.
          </p>
        </ParchmentCard>

        <div className="grid gap-4 lg:grid-cols-2 items-start">
          <SectionCard title="Before vs After — selected program">
            <div className="flex flex-wrap gap-1.5 mb-2">
              {programResults.map(p => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelected(p.id)}
                  className={`text-[11px] font-semibold px-2 py-1 rounded-lg border-2 border-ink transition-colors ${selected === p.id ? 'bg-forge text-parchment-light' : 'bg-parchment hover:bg-parchment-dark'}`}
                >
                  {p.activity}
                </button>
              ))}
            </div>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={[sel]} margin={{ top: 4, right: 8, left: -22, bottom: 0 }}>
                  <CartesianGrid stroke="#2B2438" strokeOpacity={0.15} />
                  <XAxis dataKey="activity" hide />
                  <YAxis domain={[0, 100]} tick={{ fill: '#2B2438', fontSize: 10 }} />
                  <Tooltip contentStyle={{ background: '#FBF0DA', border: '3px solid #2B2438', borderRadius: 10, fontFamily: 'Inter' }} />
                  <Legend wrapperStyle={{ fontSize: 10, fontFamily: 'Inter' }} />
                  <Bar dataKey="engagementBefore" name="Engagement before" fill="#B4B7BF" stroke="#2B2438" strokeWidth={1.5} />
                  <Bar dataKey="engagementAfter" name="Engagement after" fill="#E8743B" stroke="#2B2438" strokeWidth={1.5} />
                  <Bar dataKey="socialBefore" name="Social before" fill="#D9BF8C" stroke="#2B2438" strokeWidth={1.5} />
                  <Bar dataKey="socialAfter" name="Social after" fill="#F2B84B" stroke="#2B2438" strokeWidth={1.5} />
                  <Bar dataKey="belongingBefore" name="Belonging before" fill="#A5C89B" stroke="#2B2438" strokeWidth={1.5} />
                  <Bar dataKey="belongingAfter" name="Belonging after" fill="#6BAA4F" stroke="#2B2438" strokeWidth={1.5} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-3 gap-2 mt-2">
              {deltas.map(d => (
                <div key={d.label} className="bg-parchment border-2 border-ink rounded-lg p-1.5 text-center">
                  <p className="text-[10px] font-bold text-ink/60">{d.label}</p>
                  <p className={`font-display text-lg ${d.value > 0 ? 'text-grass-dark' : d.value < 0 ? 'text-banner-dark' : 'text-ink/60'}`}>
                    {d.value > 0 ? '+' : ''}{d.value}
                  </p>
                  <p className="text-[10px] text-ink/60">{sel.attendance}% attendance</p>
                </div>
              ))}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {verdictChip(sel.verdict)}
              <span className="text-xs text-ink/70 flex-1 min-w-0">{sel.reasoning}</span>
            </div>
          </SectionCard>

          <SectionCard title="Comparison across programs">
            <div className="overflow-x-auto scrollbar-thin">
              <table className="w-full text-xs border-collapse" aria-label="Program comparison">
                <thead>
                  <tr className="bg-wood text-parchment-light">
                    <th className="p-1.5 text-left border-2 border-ink">Program</th>
                    <th className="p-1.5 border-2 border-ink">Attend</th>
                    <th className="p-1.5 border-2 border-ink">Satisf.</th>
                    <th className="p-1.5 border-2 border-ink">Engag. Δ</th>
                    <th className="p-1.5 border-2 border-ink">Social Δ</th>
                    <th className="p-1.5 border-2 border-ink">Belong. Δ</th>
                    <th className="p-1.5 border-2 border-ink">Verdict</th>
                  </tr>
                </thead>
                <tbody>
                  {programResults.map(p => {
                    const e = delta(p.engagementBefore, p.engagementAfter);
                    const s = delta(p.socialBefore, p.socialAfter);
                    const b = delta(p.belongingBefore, p.belongingAfter);
                    const numCls = (v: number) => (v > 0 ? 'text-grass-dark font-bold' : v < 0 ? 'text-banner-dark font-bold' : '');
                    return (
                      <tr key={p.id} className={selected === p.id ? 'bg-ember-light' : 'odd:bg-parchment'}>
                        <td className="p-1.5 border-2 border-ink font-semibold text-left">{p.activity}</td>
                        <td className="p-1.5 border-2 border-ink text-center">{p.attendance}%</td>
                        <td className="p-1.5 border-2 border-ink text-center">{p.satisfaction.toFixed(1)}</td>
                        <td className={`p-1.5 border-2 border-ink text-center ${numCls(e.d)}`}>{e.label}</td>
                        <td className={`p-1.5 border-2 border-ink text-center ${numCls(s.d)}`}>{s.label}</td>
                        <td className={`p-1.5 border-2 border-ink text-center ${numCls(b.d)}`}>{b.label}</td>
                        <td className="p-1.5 border-2 border-ink text-center">{verdictChip(p.verdict)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </SectionCard>
        </div>

        <SectionCard title="ROI of connection" badge={<span className="text-[10px] font-body font-semibold text-ink/50">careful wording</span>}>
          <div className="grid sm:grid-cols-3 gap-3">
            <ParchmentCard className="bg-grass-light">
              <p className="font-display text-2xl">₱0</p>
              <p className="text-xs text-ink/70">spent on paid facilitators — all activities ran on internal volunteers this quarter.</p>
            </ParchmentCard>
            <ParchmentCard className="bg-sky/40">
              <p className="font-display text-2xl">+9 pts</p>
              <p className="text-xs text-ink/70">average belonging movement in months with at least one non-work activity, vs months without.</p>
            </ParchmentCard>
            <ParchmentCard className="bg-forge-light">
              <p className="text-xs text-ink/70">Connection is cheap and it shows up in the numbers — but treat these as associations, not guarantees.</p>
            </ParchmentCard>
          </div>
        </SectionCard>
      </PageBody>
    </>
  );
}
