import { Coffee, Heart } from 'lucide-react';
import { COORDS, initials } from '@/data/dinig';
import type { Kudo } from '@/data/dinig';
import type { Go } from '@/components/HomeDashboard';
import { Avatar, CountUp, Empty, Frame, Panel, Row, Stat } from '@/components/insights/Kit';
import { Donut, PageHead, RankBars } from '@/components/insights/Viz';

const PALETTE = ['#B8003F', '#F2A93B', '#8B5CF6', '#10B981', '#0EA5E9', '#F43F5E'];
const START = 400;
const colorFor = (n: string) => COORDS.find((c) => n.toLowerCase().split(/\s+/).some((w) => w.length > 2 && c.name.toLowerCase().split(' ').includes(w)))?.color ?? '#A3A3A3';

type Props = { beans: number; kudos: Kudo[]; onGo: (g: Go) => void };

export default function KudosView({ beans, kudos, onGo }: Props) {
  const given = kudos.reduce((a, k) => a + k.n, 0);
  const by = new Map<string, number>();
  kudos.forEach((k) => by.set(k.to, (by.get(k.to) || 0) + k.n));
  const ranked = [...by.entries()].sort((a, b) => b[1] - a[1]);
  const top = ranked[0];
  const used = Math.min(100, Math.round(((START - beans) / START) * 100));

  return (
    <div className="space-y-4">
      <PageHead
        eyebrow={<><Coffee size={12} />Tavern · recognition</>}
        title="Kudos"
        sub="Thank a coworker with kape beans. Choose a teammate from People to send recognition."
        right={<button onClick={() => onGo({ tab: 'People' })} className="inline-flex items-center gap-1.5 rounded-lg bg-[#B8003F] px-3 py-1.5 text-[11px] font-semibold text-white shadow-sm transition hover:bg-[#8F0030]"><Heart size={12} />Give kudos</button>}
      />
      <Frame>
        <Row cols="grid-cols-2 lg:grid-cols-4">
          <Stat label="Beans left to give" foot={`${used}% of ${START} used`}><CountUp value={beans} /></Stat>
          <Stat label="Kudos sent" foot="all time"><CountUp value={kudos.length} /></Stat>
          <Stat label="Beans given" foot="total across all kudos"><CountUp value={given} /></Stat>
          <Stat label="Top recipient" foot={top ? `${top[1]} beans received` : 'No kudos yet'}><span className="block truncate text-2xl sm:text-[28px]">{top ? top[0] : '—'}</span></Stat>
        </Row>
        <Row cols="lg:grid-cols-3">
          <Panel title="Where the beans went" hint="Share of beans by recipient">
            <Donut centre="beans" empty="Send your first kudos to see the split." data={ranked.slice(0, 6).map(([n, v], i) => ({ name: n, value: v, color: PALETTE[i % PALETTE.length] }))} />
          </Panel>
          <Panel title="Leaderboard" hint="Most appreciated teammates">
            <RankBars suffix=" beans" rows={ranked.slice(0, 6).map(([n, v], i) => ({ label: n, value: v, color: PALETTE[i % PALETTE.length], lead: <Avatar text={initials(n)} color={colorFor(n)} size={28} /> }))} />
          </Panel>
          <Panel title="Kudos feed" hint="Newest first">
            {kudos.length === 0 ? <Empty>No kudos yet.</Empty> : (
              <ul className="space-y-3">
                {kudos.slice(0, 6).map((k) => (
                  <li key={k.id} className="flex items-start gap-2.5">
                    <Avatar text={initials(k.to)} color={colorFor(k.to)} size={28} />
                    <span className="min-w-0 flex-1 text-[12px] leading-snug text-neutral-700"><b className="text-neutral-900">{k.to}</b><span className="block break-words text-neutral-500">{k.msg}</span></span>
                    <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-emerald-700">+{k.n}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </Row>
      </Frame>
    </div>
  );
}
