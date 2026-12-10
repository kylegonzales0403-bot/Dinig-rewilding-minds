import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronRight, Flame, Hammer, MessageSquareReply, Send, ThumbsDown, ThumbsUp, TriangleAlert } from 'lucide-react';
import { useStore, STAGE_FILIPINO } from '@/store';
import type { FeedbackScroll, FeedbackStage } from '@/data/types';
import { BuildingPageHeader, PageBody, SectionCard } from '@/components/PageChrome';
import { Chip, ParchmentCard, SampleDataBadge, ScrollIcon } from '@/components/ui';
import { cn } from '@/lib/utils';

const STAGES: FeedbackStage[] = ['Submitted', 'Acknowledged', 'Response Given', 'Action Plan', 'Implemented', 'Verified'];

const stageTints: Record<FeedbackStage, string> = {
  Submitted: 'bg-stone-light',
  Acknowledged: 'bg-sky',
  'Response Given': 'bg-ember-light',
  'Action Plan': 'bg-forge-light',
  Implemented: 'bg-grass-light',
  Verified: 'bg-grass',
};

function ForgePipeline() {
  const { feedback } = useStore();
  const counts = STAGES.map(s => feedback.filter(f => f.stage === s).length);
  const max = Math.max(...counts, 1);

  return (
    <div className="flex items-stretch gap-0 overflow-x-auto scrollbar-thin pb-2">
      {STAGES.map((stage, i) => (
        <div key={stage} className="flex items-center shrink-0">
          <div className={cn('flex flex-col items-center gap-1 px-3 py-2 rounded-xl border-[3px] border-ink min-w-[110px]', stageTints[stage])}>
            <span className="font-display text-3xl text-ink">{counts[i]}</span>
            <span className="text-[10px] font-bold text-ink/80 text-center leading-tight">{stage}<span className="block text-[9px] font-body font-semibold text-ink/60">{STAGE_FILIPINO[stage]}</span></span>
            <div className="w-full h-1.5 rounded bg-ink/15 overflow-hidden">
              <div className="h-full bg-ink/60" style={{ width: `${(counts[i] / max) * 100}%` }} />
            </div>
          </div>
          {i < STAGES.length - 1 && <ChevronRight className="w-5 h-5 text-ink shrink-0" />}
        </div>
      ))}
    </div>
  );
}

function AnvilAnimation({ reduced }: { reduced: boolean }) {
  return (
    <div className="relative h-20 flex items-end justify-center" aria-hidden>
      <svg viewBox="0 0 120 70" className="w-32">
        {/* hammer */}
        <motion.g
          animate={reduced ? {} : { rotate: [0, -38, 0] }}
          transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
          style={{ originX: '78px', originY: '34px' }}
        >
          <rect x="74" y="8" width="7" height="30" rx="3" fill="#7A4B2A" stroke="#2B2438" strokeWidth="2.4" />
          <rect x="60" y="2" width="30" height="14" rx="4" fill="#8C8F98" stroke="#2B2438" strokeWidth="2.4" />
        </motion.g>
        {/* anvil */}
        <path d="M30 40h44l-6 8h-8l4 14H40l4-14h-8z" fill="#4E2F1B" stroke="#2B2438" strokeWidth="2.6" strokeLinejoin="round" />
        <rect x="26" y="34" width="52" height="8" rx="3" fill="#6B6E78" stroke="#2B2438" strokeWidth="2.6" />
        {/* glowing iron */}
        <motion.rect
          x="38" y="30" width="28" height="7" rx="3"
          fill="#E8743B" stroke="#2B2438" strokeWidth="2"
          animate={reduced ? {} : { fill: ['#E8743B', '#F2B84B', '#E8743B'] }}
          transition={{ duration: 1.1, repeat: Infinity }}
        />
        {/* sparks */}
        {!reduced && (
          <motion.g>
            {[0, 1, 2].map(i => (
              <motion.circle
                key={i}
                cx={62 + i * 4}
                cy={26}
                r="1.6"
                fill="#F2B84B"
                animate={{ y: [0, -14], opacity: [1, 0], x: [0, i * 5 - 5] }}
                transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.3 }}
              />
            ))}
          </motion.g>
        )}
      </svg>
    </div>
  );
}

function CoordinatorView({ reduced }: { reduced: boolean }) {
  const { feedback, addFeedback, rateFeedback, pushCrier } = useStore();
  const [title, setTitle] = useState('');
  const [type, setType] = useState<FeedbackScroll['type']>('suggestion');
  const [anon, setAnon] = useState(false);
  const [rated, setRated] = useState<Record<string, boolean>>({});

  const mine = feedback.slice(0, 5);

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <SectionCard title="Submit feedback" className="lg:col-span-1">
        <form
          className="space-y-2"
          onSubmit={e => {
            e.preventDefault();
            if (!title.trim()) return;
            addFeedback({ title: title.trim(), body: '', type, anonymous: anon });
            pushCrier('A new feedback scroll flew to the Town Hall.', 'response');
            setTitle('');
          }}
        >
          <input
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="What is on your mind?"
            className="w-full text-sm bg-parchment border-2 border-ink rounded-lg px-2 py-1.5"
            aria-label="Feedback"
          />
          <div className="flex flex-wrap gap-2 items-center">
            <select value={type} onChange={e => setType(e.target.value as FeedbackScroll['type'])} className="text-xs bg-parchment border-2 border-ink rounded px-1.5 py-1" aria-label="Type">
              <option value="suggestion">Suggestion</option>
              <option value="concern">Concern</option>
              <option value="opinion">Opinion</option>
              <option value="appreciation">Appreciation</option>
            </select>
            <label className="flex items-center gap-1 text-xs font-semibold">
              <input type="checkbox" checked={anon} onChange={e => setAnon(e.target.checked)} /> Anonymous
            </label>
          </div>
          <button type="submit" className="banner-btn w-full" disabled={!title.trim()}>
            <Send className="w-4 h-4" /> Send scroll to the Forge
          </button>
        </form>
        <AnimatePresence>
          {feedback[0]?.stage === 'Submitted' && !reduced && (
            <motion.div
              key={feedback[0].id}
              initial={{ opacity: 0, x: -30, y: 0 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              className="absolute"
            >
              <ScrollIcon />
            </motion.div>
          )}
        </AnimatePresence>
      </SectionCard>

      <SectionCard title="My scrolls through the fire" className="lg:col-span-2">
        <ul className="space-y-2">
          {mine.map(f => (
            <li key={f.id} className="bg-parchment border-2 border-ink rounded-lg p-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="flex-1 min-w-0 text-sm font-semibold text-ink">{f.title}</span>
                <Chip label={f.type} />
                <Chip label={`${f.stage} · ${STAGE_FILIPINO[f.stage]}`} />
              </div>
              {/* stage dots */}
              <div className="flex items-center gap-1 mt-2">
                {STAGES.map((s, i) => {
                  const done = STAGES.indexOf(f.stage) >= i;
                  return (
                    <span
                      key={s}
                      className={cn('h-2 flex-1 rounded-full border border-ink/50', done ? 'bg-forge' : 'bg-ink/10')}
                      title={s}
                    />
                  );
                })}
              </div>
              {f.response && <p className="mt-1.5 text-xs text-ink/70 border-l-4 border-ember pl-2">Response: {f.response}</p>}
              {f.stage === 'Implemented' && (
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-xs font-semibold text-ink/70">Did this help?</span>
                  <button
                    type="button"
                    onClick={() => { rateFeedback(f.id, 'up'); setRated(r => ({ ...r, [f.id]: true })); pushCrier('Aly verified a change: it helped!', 'forge'); }}
                    className="ghost-btn bg-grass-light"
                    aria-label="Yes, this helped"
                  >
                    <ThumbsUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => { rateFeedback(f.id, 'down'); setRated(r => ({ ...r, [f.id]: true })); }}
                    className="ghost-btn bg-banner-light"
                    aria-label="No, it did not help"
                  >
                    <ThumbsDown className="w-3.5 h-3.5" />
                  </button>
                  {rated[f.id] && <span className="text-xs text-grass-dark font-semibold">Salamat for closing the loop!</span>}
                </div>
              )}
            </li>
          ))}
        </ul>
      </SectionCard>
    </div>
  );
}

function ManagerView() {
  const { feedback, advanceFeedback, respondToFeedback, pushCrier } = useStore();
  const [dragId, setDragId] = useState<string | null>(null);
  const [replyFor, setReplyFor] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [owner, setOwner] = useState('');
  const [due, setDue] = useState('');

  const byStage = useMemo(() => {
    const map: Record<string, FeedbackScroll[]> = {};
    STAGES.forEach(s => { map[s] = []; });
    feedback.forEach(f => map[f.stage].push(f));
    return map;
  }, [feedback]);

  const overdue = feedback.filter(f => f.dueDate && new Date(f.dueDate) < new Date('2025-12-02') && !['Implemented', 'Verified'].includes(f.stage));
  const avgResponseH = 6.4;
  const pctImplemented = Math.round((feedback.filter(f => ['Implemented', 'Verified'].includes(f.stage)).length / feedback.length) * 100);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="parchment-card p-3">
          <p className="text-[11px] font-bold text-ink/60 uppercase">Avg response time</p>
          <p className="font-display text-2xl">{avgResponseH}h</p>
        </div>
        <div className="parchment-card p-3">
          <p className="text-[11px] font-bold text-ink/60 uppercase">% implemented</p>
          <p className="font-display text-2xl">{pctImplemented}%</p>
        </div>
        <div className="parchment-card p-3 border-b-[6px] border-banner">
          <p className="text-[11px] font-bold text-ink/60 uppercase flex items-center gap-1"><TriangleAlert className="w-3.5 h-3.5 text-banner" /> Overdue</p>
          <p className="font-display text-2xl text-banner-dark">{overdue.length}</p>
        </div>
        <div className="parchment-card p-3">
          <p className="text-[11px] font-bold text-ink/60 uppercase">Open scrolls</p>
          <p className="font-display text-2xl">{feedback.filter(f => !['Implemented', 'Verified'].includes(f.stage)).length}</p>
        </div>
      </div>

      {overdue.length > 0 && (
        <div className="bg-banner-light border-[3px] border-ink rounded-card p-3">
          <p className="font-display text-sm text-ink flex items-center gap-1.5"><TriangleAlert className="w-4 h-4" /> Overdue response{overdue.length > 1 ? 's' : ''}</p>
          <ul className="mt-1 space-y-1">
            {overdue.map(f => (
              <li key={f.id} className="text-xs font-semibold text-banner-dark">“{f.title}” — due {f.dueDate}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Kanban */}
      <div className="overflow-x-auto scrollbar-thin -mx-1 px-1 pb-2">
        <div className="flex gap-3 min-w-max">
          {STAGES.map(stage => (
            <div
              key={stage}
              className={cn(
                'w-60 shrink-0 rounded-card border-[3px] border-ink p-2 min-h-48',
                stageTints[stage]
              )}
              onDragOver={e => e.preventDefault()}
              onDrop={() => {
                if (dragId) {
                  const f = feedback.find(x => x.id === dragId);
                  if (f && f.stage !== stage) {
                    advanceFeedback(dragId);
                    pushCrier(`A scroll moved to “${stage}” at the Forge.`, 'forge');
                  }
                  setDragId(null);
                }
              }}
            >
              <p className="font-display text-sm text-ink/80 mb-2 flex items-center gap-1.5">
                <Hammer className="w-3.5 h-3.5" /> {stage} <span className="text-[9px] font-body font-semibold text-ink/60">{STAGE_FILIPINO[stage]}</span>
                <span className="ml-auto text-xs font-body font-bold text-ink/60">{byStage[stage].length}</span>
              </p>
              <div className="space-y-2">
                {byStage[stage].map(f => (
                  <div
                    key={f.id}
                    draggable
                    onDragStart={() => setDragId(f.id)}
                    className="bg-parchment-light border-2 border-ink rounded-lg p-2 cursor-grab active:cursor-grabbing shadow-btn-sm"
                  >
                    <p className="text-xs font-semibold text-ink leading-snug">{f.title}</p>
                    <p className="text-[10px] text-ink/60 mt-0.5">{f.authorName} · {f.type}</p>
                    {f.dueDate && <p className="text-[10px] font-semibold text-wood">Due {f.dueDate}</p>}
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      <button
                        type="button"
                        className="text-[10px] font-bold px-1.5 py-0.5 rounded border-2 border-ink bg-ember hover:bg-ember-light"
                        onClick={() => { setReplyFor(f.id); setReplyText(f.response || ''); setOwner(f.actionOwner || ''); setDue(f.dueDate || ''); }}
                      >
                        <MessageSquareReply className="w-3 h-3 inline mr-0.5" /> Respond
                      </button>
                      {f.stage !== 'Verified' && (
                        <button
                          type="button"
                          className="text-[10px] font-bold px-1.5 py-0.5 rounded border-2 border-ink bg-grass-light hover:bg-grass"
                          onClick={() => { advanceFeedback(f.id); pushCrier(`A scroll advanced to “${STAGES[STAGES.indexOf(f.stage) + 1]}”.`, 'forge'); }}
                        >
                          <Check className="w-3 h-3 inline mr-0.5" /> Advance
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {byStage[stage].length === 0 && (
                  <p className="text-[10px] text-ink/40 text-center py-3 italic">Drag scrolls here</p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Response composer */}
      {replyFor && (
        <SectionCard title="Compose response">
          <form
            className="grid gap-2 sm:grid-cols-2"
            onSubmit={e => {
              e.preventDefault();
              respondToFeedback(replyFor, replyText, owner, due);
              pushCrier('A response scroll with a wax seal flew back from the Town Hall.', 'response');
              setReplyFor(null);
            }}
          >
            <textarea
              value={replyText}
              onChange={e => setReplyText(e.target.value)}
              placeholder="What is our answer to this feedback?"
              rows={3}
              className="sm:col-span-2 text-sm bg-parchment border-2 border-ink rounded-lg px-2 py-1.5 resize-none"
              aria-label="Response"
            />
            <input value={owner} onChange={e => setOwner(e.target.value)} placeholder="Action owner (e.g. Chef Rina)" className="text-sm bg-parchment border-2 border-ink rounded-lg px-2 py-1.5" aria-label="Action owner" />
            <input type="date" value={due} onChange={e => setDue(e.target.value)} className="text-sm bg-parchment border-2 border-ink rounded-lg px-2 py-1.5" aria-label="Due date" />
            <div className="sm:col-span-2 flex gap-2">
              <button type="submit" className="banner-btn"><Send className="w-4 h-4" /> Seal & send</button>
              <button type="button" className="ghost-btn" onClick={() => setReplyFor(null)}>Cancel</button>
            </div>
          </form>
        </SectionCard>
      )}
    </div>
  );
}

export function ForgePage() {
  const { role, reducedMotion } = useStore();
  const isManager = role !== 'coordinator';

  return (
    <>
      <BuildingPageHeader
        title="The Forge"
        subtitle="Feedback is raw iron. What happens after everyone communicates? It gets forged."
        tone="#7A4B2A"
        icon={<Flame className="w-6 h-6 text-ember" />}
      >
        <SampleDataBadge />
      </BuildingPageHeader>

      <PageBody className="space-y-4">
        <ParchmentCard className="relative overflow-hidden">
          <div className="flex flex-col lg:flex-row items-center gap-4">
            <div className="shrink-0"><AnvilAnimation reduced={reducedMotion} /></div>
            <div className="flex-1 w-full">
              <ForgePipeline />
            </div>
          </div>
          <p className="mt-2 text-xs text-ink/60 flex items-center gap-1">
            <Flame className="w-3.5 h-3.5 text-forge" /> Every stage is visible to the person who spoke up. No scroll gets silently ignored.
          </p>
        </ParchmentCard>

        {isManager ? <ManagerView /> : <CoordinatorView reduced={reducedMotion} />}
      </PageBody>
    </>
  );
}
