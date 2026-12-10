import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRight, CheckCircle2, Coffee, HeartHandshake, ScrollText, Send, Vote } from 'lucide-react';
import { useStore } from '@/store';
import { currentUser, pulseSurveyQuestions, seedFeedback } from '@/data/mockData';
import { BuildingPageHeader, PageBody, SectionCard } from '@/components/PageChrome';
import { Chip, SampleDataBadge, ShieldAvatar, WaxSeal } from '@/components/ui';
import { cn } from '@/lib/utils';

const MOODS = [
  { value: 1, face: '😞', label: 'Hirap today' },
  { value: 2, face: '😕', label: 'Medyo off' },
  { value: 3, face: '😐', label: 'Okay lang' },
  { value: 4, face: '🙂', label: 'Maganda' },
  { value: 5, face: '😄', label: 'Salamat, Lord!' },
];

export function TownSquarePage() {
  const {
    moods, saveMood, pulseSurvey, savePulseSurvey, rsvps, toggleRsvp,
    feedback, banners, addFeedback, pushCrier,
  } = useStore();
  const [pulseAnswers, setPulseAnswers] = useState<number[]>([2, 2, 2]);
  const [proposalOpen, setProposalOpen] = useState(false);
  const [propTitle, setPropTitle] = useState('');
  const [propBody, setPropBody] = useState('');
  const [propType, setPropType] = useState<'concern' | 'suggestion' | 'opinion' | 'appreciation'>('suggestion');
  const [propAnon, setPropAnon] = useState(false);

  const myFeedback = feedback.filter(f => f.authorId === currentUser.id);
  const todayMood = moods[moods.length - 1];
  const upcoming = [
    { id: 'a1', title: 'Virtual Kapihan Night', meta: 'Fri 8:00 PM · Google Meet' },
    { id: 'a2', title: 'Wellness Wednesday', meta: 'Wed 4:00 PM · Zoom' },
    { id: 'a3', title: 'Tagalog Trivia Night', meta: 'Dec 18 · 7:30 PM' },
  ];

  return (
    <>
      <BuildingPageHeader
        title={`Kumusta, ${currentUser.name}!`}
        subtitle="Your Town Square — a workspace that listens back"
        tone="#E8743B"
        icon={<ShieldAvatar coord={currentUser} size={34} />}
      >
        <SampleDataBadge />
      </BuildingPageHeader>

      <PageBody className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 items-start">
        {/* Pulse of the Day */}
        <SectionCard title="Pulse of the Day" badge={<span className="text-[10px] font-body font-semibold text-ink/50">1 tap, saves instantly</span>}>
          <div className="flex justify-between gap-1.5">
            {MOODS.map(m => (
              <button
                key={m.value}
                type="button"
                onClick={() => { saveMood(m.value); pushCrier(`Aly checked in: ${m.label}`, 'ack'); }}
                className={cn(
                  'flex-1 flex flex-col items-center gap-1 py-2 rounded-xl border-[3px] border-ink text-2xl transition-all',
                  todayMood?.mood === m.value ? 'bg-ember -translate-y-1 shadow-btn-sm' : 'bg-parchment hover:bg-parchment-dark'
                )}
                aria-pressed={todayMood?.mood === m.value}
                aria-label={m.label}
              >
                <span aria-hidden>{m.face}</span>
                <span className="text-[9px] font-semibold text-ink/70 leading-none">{m.label}</span>
              </button>
            ))}
          </div>
          {todayMood ? (
            <p className="text-xs text-grass-dark font-semibold flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Salamat for checking in today — it counts.
            </p>
          ) : (
            <p className="text-xs text-ink/60">How are you arriving today? Honest answers help us help you.</p>
          )}
        </SectionCard>

        {/* Weekly pulse survey */}
        <SectionCard title="Weekly Pulse Survey" badge={<span className="text-[10px] font-body font-semibold text-ink/50">3 questions</span>}>
          {pulseSurvey ? (
            <div className="text-sm">
              <p className="flex items-center gap-1.5 text-grass-dark font-semibold">
                <CheckCircle2 className="w-4 h-4" /> Salamat! Submitted {new Date(pulseSurvey.date).toLocaleDateString()}.
              </p>
              <p className="text-xs text-ink/60 mt-1">Results feed the Quest Board ranking — your voice literally plans the next ganap.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {pulseSurveyQuestions.map((q, qi) => (
                <div key={q.id}>
                  <p className="text-xs font-semibold text-ink mb-1">{q.question}</p>
                  <div className="flex gap-1" role="radiogroup" aria-label={q.question}>
                    {q.scale.map((label, si) => (
                      <button
                        key={si}
                        type="button"
                        role="radio"
                        aria-checked={pulseAnswers[qi] === si}
                        onClick={() => setPulseAnswers(a => a.map((v, i) => (i === qi ? si : v)))}
                        className={cn(
                          'flex-1 text-[9px] py-1 rounded border-2 border-ink transition-colors',
                          pulseAnswers[qi] === si ? 'bg-forge text-parchment-light font-bold' : 'bg-parchment hover:bg-parchment-dark'
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              <button
                type="button"
                className="ember-btn w-full"
                onClick={() => { savePulseSurvey(pulseAnswers); pushCrier('Aly submitted the weekly pulse survey.', 'ack'); }}
              >
                <Send className="w-4 h-4" /> Submit survey
              </button>
            </div>
          )}
        </SectionCard>

        {/* Upcoming + RSVP */}
        <SectionCard title="Upcoming Virtual Activities">
          <ul className="space-y-2">
            {upcoming.map(a => {
              const going = !!rsvps[a.id];
              return (
                <li key={a.id} className="flex items-center gap-2 bg-parchment border-2 border-ink rounded-lg p-2">
                  <Coffee className="w-4 h-4 text-wood shrink-0" />
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm font-semibold text-ink truncate">{a.title}</span>
                    <span className="block text-[11px] text-ink/60">{a.meta}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => { toggleRsvp(a.id); if (!going) pushCrier(`Aly RSVP\u2019d to ${a.title}.`, 'event'); }}
                    className={cn('ghost-btn shrink-0', going && 'bg-grass text-parchment-light')}
                    aria-pressed={going}
                  >
                    {going ? 'Going!' : 'RSVP'}
                  </button>
                </li>
              );
            })}
          </ul>
          <Link to="/quest-board" className="ember-btn w-full">
            <Vote className="w-4 h-4" /> Propose an activity
          </Link>
        </SectionCard>

        {/* My feedback scrolls */}
        <SectionCard
          title="My Feedback Scrolls"
          action={<Link to="/forge" className="text-xs font-semibold text-forge-dark underline flex items-center gap-1">Open the Forge <ArrowUpRight className="w-3 h-3" /></Link>}
          className="md:col-span-2"
        >
          {myFeedback.length === 0 ? (
            <p className="text-sm text-ink/60">No scrolls yet — your voice starts at the Forge below.</p>
          ) : (
            <ul className="space-y-2">
              {myFeedback.map(f => (
                <li key={f.id} className="flex flex-wrap items-center gap-2 bg-parchment border-2 border-ink rounded-lg p-2">
                  <ScrollText className="w-4 h-4 text-wood shrink-0" />
                  <span className="flex-1 min-w-0 text-sm font-semibold text-ink truncate">{f.title}</span>
                  <Chip label={f.type} />
                  <Chip label={f.stage} />
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        {/* Propose quick */}
        <SectionCard title="Speak Up — Fast">
          {proposalOpen ? (
            <div className="space-y-2">
              <input
                value={propTitle}
                onChange={e => setPropTitle(e.target.value)}
                placeholder="One-line summary"
                className="w-full text-sm bg-parchment border-2 border-ink rounded-lg px-2 py-1.5"
                aria-label="Feedback title"
              />
              <textarea
                value={propBody}
                onChange={e => setPropBody(e.target.value)}
                placeholder="Tell us more (optional)"
                rows={2}
                className="w-full text-sm bg-parchment border-2 border-ink rounded-lg px-2 py-1.5 resize-none"
                aria-label="Feedback details"
              />
              <div className="flex flex-wrap gap-2 items-center">
                <select
                  value={propType}
                  onChange={e => setPropType(e.target.value as typeof propType)}
                  className="text-xs bg-parchment border-2 border-ink rounded px-1.5 py-1"
                  aria-label="Feedback type"
                >
                  <option value="suggestion">Suggestion</option>
                  <option value="concern">Concern</option>
                  <option value="opinion">Opinion</option>
                  <option value="appreciation">Appreciation</option>
                </select>
                <label className="flex items-center gap-1 text-xs font-semibold">
                  <input type="checkbox" checked={propAnon} onChange={e => setPropAnon(e.target.checked)} />
                  Anonymous
                </label>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="banner-btn flex-1"
                  disabled={!propTitle.trim()}
                  onClick={() => {
                    addFeedback({ title: propTitle.trim(), body: propBody.trim(), type: propType, anonymous: propAnon });
                    pushCrier('Aly sent a feedback scroll to the Town Hall.', 'response');
                    setPropTitle(''); setPropBody(''); setProposalOpen(false);
                  }}
                >
                  <Send className="w-4 h-4" /> Send scroll
                </button>
                <button type="button" className="ghost-btn" onClick={() => setProposalOpen(false)}>Cancel</button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <button type="button" className="banner-btn w-full" onClick={() => setProposalOpen(true)}>
                Propose an activity
              </button>
              <p className="text-xs text-ink/60 text-center">Walang maliit na ideya. Every scroll gets a response within 7 days.</p>
            </div>
          )}
        </SectionCard>

        {/* What changed because of you */}
        <SectionCard
          title="What changed because of you"
          badge={<WaxSeal>{banners.length}</WaxSeal>}
          action={<Link to="/hall-of-banners" className="text-xs font-semibold text-forge-dark underline flex items-center gap-1">Voice Impact Board <ArrowUpRight className="w-3 h-3" /></Link>}
          className="md:col-span-2 xl:col-span-1"
        >
          <ul className="space-y-2">
            {banners.slice(0, 3).map(b => (
              <motion.li
                key={b.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-parchment border-2 border-ink rounded-lg p-2"
              >
                <p className="text-[11px] text-ink/60 italic line-clamp-2">“{b.youSaid}”</p>
                <p className="text-xs font-semibold text-grass-dark mt-0.5 flex items-start gap-1">
                  <HeartHandshake className="w-3.5 h-3.5 shrink-0 mt-0.5" /> {b.whatWeDid}
                </p>
              </motion.li>
            ))}
          </ul>
        </SectionCard>

        {/* Shortcuts */}
        <SectionCard title="Shortcuts" className="md:col-span-2 xl:col-span-3">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <Link to="/tavern" className="ember-btn"><Coffee className="w-4 h-4" /> Social Hub — The Tavern</Link>
            <Link to="/quest-board" className="wood-btn">Plan activities — Quest Board</Link>
            <Link to="/forge" className="wood-btn">Track feedback — The Forge</Link>
          </div>
        </SectionCard>

        {myFeedback.length === 0 && seedFeedback.length > 0 && null}
      </PageBody>
    </>
  );
}
