import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Calendar, ChevronUp, Plus, Store, Sparkles } from 'lucide-react';
import { useStore } from '@/store';
import { BuildingPageHeader, PageBody, SectionCard } from '@/components/PageChrome';
import { Chip, SampleDataBadge, WaxSeal } from '@/components/ui';
import { cn } from '@/lib/utils';

const CATEGORIES = ['Connection', 'Creative', 'Games', 'Wellness', 'Community', 'Ritual'];

interface PlannedEvent {
  id: string;
  title: string;
  date: string;
  host: string;
  platform: string;
  budget: string;
  status: 'Approved' | 'Scheduled' | 'Done';
}

function reasonFor(votes: number): string {
  if (votes >= 12) return `${votes} votes + low social-interaction score in pulse surveys`;
  if (votes >= 8) return `${votes} votes + steady participation`;
  return `${votes} votes so far — worth a pilot`;
}

export function QuestBoardPage() {
  const { ideas, voteIdea, addIdea, activities, addActivity, pushCrier, role } = useStore();
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [cat, setCat] = useState(CATEGORIES[0]);
  const [planning, setPlanning] = useState<IdeaPlanned | null>(null);
  const [month, setMonth] = useState(12);

  type IdeaPlanned = { ideaId: string; title: string; date: string; host: string; platform: string; budget: string };
  const [planned, setPlanned] = useState<PlannedEvent[]>([]);

  const ranked = [...ideas].sort((a, b) => b.votes - a.votes);
  const daysInMonth = new Date(2025, month, 0).getDate();
  const firstDay = new Date(2025, month - 1, 1).getDay();
  const monthName = new Date(2025, month - 1, 1).toLocaleString('en', { month: 'long' });

  const scheduledByDay: Record<number, PlannedEvent[]> = {};
  [...activities.map(a => ({ ...a, budget: '' })), ...planned].forEach(ev => {
    const d = new Date(ev.date + 'T00:00:00');
    if (d.getMonth() + 1 === month) {
      (scheduledByDay[d.getDate()] ||= []).push(ev as PlannedEvent);
    }
  });

  return (
    <>
      <BuildingPageHeader
        title="Quest Board & Market Stalls"
        subtitle="Votes + survey results decide what we run next — not just the loudest voice"
        tone="#F2B84B"
        icon={<Store className="w-6 h-6 text-ink" />}
      >
        <SampleDataBadge />
      </BuildingPageHeader>

      <PageBody className="grid gap-4 lg:grid-cols-3 items-start">
        {/* Bazaar */}
        <SectionCard
          title="Activity Ideas Bazaar"
          badge={<WaxSeal>{ideas.reduce((n, i) => n + i.votes, 0)}</WaxSeal>}
          action={
            <button type="button" className="ghost-btn" onClick={() => setFormOpen(o => !o)}>
              <Plus className="w-4 h-4" /> Propose
            </button>
          }
        >
          {formOpen && (
            <form
              className="space-y-2 bg-parchment border-2 border-ink rounded-lg p-2"
              onSubmit={e => {
                e.preventDefault();
                if (!title.trim()) return;
                addIdea(title.trim(), desc.trim(), cat);
                pushCrier(`Aly proposed a new ganap: “${title.trim()}”.`, 'event');
                setTitle(''); setDesc(''); setFormOpen(false);
              }}
            >
              <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Activity name" className="w-full text-sm bg-parchment-light border-2 border-ink rounded px-2 py-1" aria-label="Idea name" />
              <input value={desc} onChange={e => setDesc(e.target.value)} placeholder="One-line description" className="w-full text-xs bg-parchment-light border-2 border-ink rounded px-2 py-1" aria-label="Description" />
              <div className="flex gap-2 items-center">
                <select value={cat} onChange={e => setCat(e.target.value)} className="text-xs border-2 border-ink rounded px-1 py-0.5" aria-label="Category">
                  {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                </select>
                <button type="submit" className="ember-btn text-xs px-2 py-1 ml-auto">Post idea</button>
              </div>
            </form>
          )}
          <ul className="space-y-2 max-h-[30rem] overflow-auto scrollbar-thin pr-1">
            {ranked.map(i => (
              <li key={i.id} className="bg-parchment border-2 border-ink rounded-lg p-2">
                <div className="flex items-start gap-2">
                  <button
                    type="button"
                    onClick={() => voteIdea(i.id)}
                    className={cn(
                      'flex flex-col items-center px-1.5 py-0.5 rounded border-2 border-ink shrink-0 transition-colors',
                      i.voted ? 'bg-forge text-parchment-light' : 'bg-parchment-light hover:bg-ember-light'
                    )}
                    aria-pressed={i.voted}
                    aria-label={`${i.voted ? 'Remove vote from' : 'Upvote'} ${i.title}`}
                  >
                    <ChevronUp className="w-3.5 h-3.5" />
                    <span className="text-[11px] font-bold leading-none">{i.votes}</span>
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-ink leading-tight">{i.title}</p>
                    <p className="text-[11px] text-ink/65 leading-snug">{i.description}</p>
                    <p className="text-[10px] text-ink/50 mt-0.5">by {i.proposedBy}</p>
                  </div>
                  {(role !== 'coordinator') && (
                    <button type="button" className="ghost-btn shrink-0 text-[10px] px-2" onClick={() => setPlanning({ ideaId: i.id, title: i.title, date: '2025-12-12', host: 'Mika', platform: 'Zoom', budget: '₱2,000' })}>
                      <Sparkles className="w-3 h-3" /> Plan
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
          <p className="text-[11px] text-ink/60 italic">Walang bago? Mag-propose ka ng ganap!</p>
        </SectionCard>

        {/* Planning board */}
        <SectionCard title="Planning board" badge={<span className="text-[10px] font-body font-semibold text-ink/50">votes + survey results</span>} className="lg:col-span-2">
          <div className="space-y-2">
            {ranked.slice(0, 4).map((i, idx) => (
              <div key={i.id} className="flex flex-wrap items-center gap-2 bg-parchment border-2 border-ink rounded-lg p-2">
                <span className="font-display text-lg text-forge w-6 text-center">{idx + 1}</span>
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-semibold text-ink">{i.title}</span>
                  <span className="block text-[11px] text-ink/60">Why this is suggested: {reasonFor(i.votes)}</span>
                </span>
                <Chip label={idx === 0 ? 'Approved' : 'Proposed'} />
              </div>
            ))}
          </div>

          {/* Convert to scheduled event */}
          <AnimatePresence>
            {planning && (
              <motion.form
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-3 overflow-hidden"
                onSubmit={e => {
                  e.preventDefault();
                  addActivity({ title: planning.title, description: 'Converted from a Bazaar idea.', date: planning.date, time: '7:00 PM', host: planning.host, platform: planning.platform });
                  setPlanned(p => [...p, { id: String(Date.now()), title: planning.title, date: planning.date, host: planning.host, platform: planning.platform, budget: planning.budget, status: 'Scheduled' }]);
                  pushCrier(`“${planning.title}” was scheduled by management.`, 'event');
                  setPlanning(null);
                }}
              >
                <div className="bg-ember-light border-[3px] border-ink rounded-card p-3 grid gap-2 sm:grid-cols-2">
                  <p className="sm:col-span-2 font-display text-sm">Schedule “{planning.title}”</p>
                  <label className="text-xs font-semibold">Date
                    <input type="date" value={planning.date} onChange={e => setPlanning({ ...planning, date: e.target.value })} className="block w-full mt-0.5 text-sm bg-parchment border-2 border-ink rounded px-2 py-1" />
                  </label>
                  <label className="text-xs font-semibold">Host
                    <input value={planning.host} onChange={e => setPlanning({ ...planning, host: e.target.value })} className="block w-full mt-0.5 text-sm bg-parchment border-2 border-ink rounded px-2 py-1" />
                  </label>
                  <label className="text-xs font-semibold">Platform
                    <input value={planning.platform} onChange={e => setPlanning({ ...planning, platform: e.target.value })} className="block w-full mt-0.5 text-sm bg-parchment border-2 border-ink rounded px-2 py-1" />
                  </label>
                  <label className="text-xs font-semibold">Budget
                    <input value={planning.budget} onChange={e => setPlanning({ ...planning, budget: e.target.value })} className="block w-full mt-0.5 text-sm bg-parchment border-2 border-ink rounded px-2 py-1" />
                  </label>
                  <div className="sm:col-span-2 flex gap-2">
                    <button type="submit" className="banner-btn">Convert to event</button>
                    <button type="button" className="ghost-btn" onClick={() => setPlanning(null)}>Cancel</button>
                  </div>
                </div>
              </motion.form>
            )}
          </AnimatePresence>

          {planned.length > 0 && (
            <div className="mt-3">
              <p className="text-xs font-bold text-ink/60 uppercase mb-1">Converted this session</p>
              <ul className="space-y-1">
                {planned.map(p => (
                  <li key={p.id} className="flex items-center gap-2 text-xs bg-parchment border-2 border-ink rounded px-2 py-1">
                    <Calendar className="w-3.5 h-3.5 text-wood" />
                    <span className="font-semibold flex-1">{p.title}</span>
                    <span className="text-ink/60">{p.date} · {p.host} · {p.platform} · {p.budget}</span>
                    <Chip label="Scheduled" />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </SectionCard>

        {/* Calendar */}
        <SectionCard title={`${monthName} 2025`} className="lg:col-span-3" badge={<span className="text-[10px] font-body font-semibold text-ink/50">scheduled ganap</span>}>
          <div className="flex items-center gap-2 mb-2">
            <button type="button" className="ghost-btn" onClick={() => setMonth(m => Math.max(1, m - 1))} aria-label="Previous month">←</button>
            <span className="font-display">{monthName}</span>
            <button type="button" className="ghost-btn" onClick={() => setMonth(m => Math.min(12, m + 1))} aria-label="Next month">→</button>
          </div>
          <div className="grid grid-cols-7 gap-1">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
              <span key={d} className="text-[10px] font-bold text-ink/60 text-center">{d}</span>
            ))}
            {[...Array(firstDay)].map((_, i) => <span key={`e${i}`} />)}
            {[...Array(daysInMonth)].map((_, i) => {
              const day = i + 1;
              const evs = scheduledByDay[day] || [];
              return (
                <div
                  key={day}
                  className={cn(
                    'min-h-16 rounded border-2 border-ink/40 bg-parchment p-1 text-[10px]',
                    evs.length > 0 && 'bg-ember-light border-ink'
                  )}
                >
                  <span className="font-bold text-ink/70">{day}</span>
                  {evs.map(ev => (
                    <span key={ev.id} className="block truncate font-semibold text-forge-dark bg-parchment-light rounded px-0.5 mt-0.5 border border-ink/40">
                      {ev.title}
                    </span>
                  ))}
                </div>
              );
            })}
          </div>
        </SectionCard>
      </PageBody>
    </>
  );
}
