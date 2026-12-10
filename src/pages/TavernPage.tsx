import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Flame, Gift, Handshake, Send, Sparkles, Users, Wine } from 'lucide-react';
import { useStore } from '@/store';
import { coordinators, currentUser, icebreakers, kapeStarters } from '@/data/mockData';
import { BuildingPageHeader, PageBody, SectionCard } from '@/components/PageChrome';
import { ParchmentCard, SampleDataBadge, ShieldAvatar, WaxSeal } from '@/components/ui';
import { pushToast } from '@/components/ui/Feedback';
import { cn } from '@/lib/utils';

const STICKERS = ['😄', '☕', '🎉', '👏', '🔥', '🌱', '❤️', '🤣'];
const REACTIONS = ['👍', '😄', '❤️'];

export function TavernPage() {
  const {
    chat, sendChat, reactToChat, shoutouts,
    communities, toggleCommunity, matchKape, kapeMatch, pushCrier, reducedMotion,
    spendKapeBeans, kapeBeans,
  } = useStore();
  const [draft, setDraft] = useState('');
  const [sticker, setSticker] = useState<string | null>(null);
  const [matching, setMatching] = useState(false);
  const [shoutTo, setShoutTo] = useState(coordinators[1].name);
  const [shoutMsg, setShoutMsg] = useState('');

  const online = coordinators.filter(c => c.online);
  const todayIcebreaker = icebreakers[new Date().getDate() % icebreakers.length];

  const handleMatch = () => {
    setMatching(true);
    setTimeout(() => {
      const candidates = coordinators.filter(c => c.id !== currentUser.id);
      const partner = candidates[Math.floor(Math.random() * candidates.length)];
      const starter = kapeStarters[Math.floor(Math.random() * kapeStarters.length)];
      matchKape(partner, starter);
      setMatching(false);
      pushCrier(`A Kape Break pair was matched: ${currentUser.name} + ${partner.name}.`, 'social');
    }, 900);
  };

  return (
    <>
      <BuildingPageHeader
        title="The Tavern"
        subtitle="Walang agenda dito — just kwentuhan, kape, and connection"
        tone="#7A4B2A"
        icon={<Wine className="w-6 h-6 text-ember" />}
      >
        <SampleDataBadge />
      </BuildingPageHeader>

      <PageBody className="grid gap-4 lg:grid-cols-3 items-start">
        {/* Campfire lounge chat */}
        <SectionCard
          title="Campfire Lounge"
          badge={<span className="flex items-center gap-1 text-[10px] font-body font-semibold text-forge-dark"><Flame className="w-3.5 h-3.5 animate-flicker" /> live</span>}
          className="lg:col-span-2 lg:row-span-2"
        >
          <div className="flex-1 min-h-[300px] max-h-[420px] overflow-auto scrollbar-thin space-y-2 pr-1">
            {chat.map(m => (
              <motion.div key={m.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex items-start gap-2">
                <span className="w-8 h-8 rounded-full border-2 border-ink shrink-0 flex items-center justify-center text-xs font-bold text-ink" style={{ backgroundColor: m.avatarColor }}>
                  {m.author.slice(0, 2)}
                </span>
                <div className="bg-parchment border-2 border-ink rounded-lg px-2.5 py-1.5 max-w-[80%]">
                  <p className="text-[11px] font-bold text-ink/60">{m.author} · {m.time}</p>
                  <p className="text-sm text-ink">{m.text} {m.sticker && <span className="text-lg">{m.sticker}</span>}</p>
                  <div className="flex gap-1 mt-1">
                    {REACTIONS.map(r => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => reactToChat(m.id, r)}
                        className="text-[11px] px-1.5 rounded-full border border-ink/40 bg-parchment-light hover:bg-ember-light"
                        aria-label={`React ${r}`}
                      >
                        {r} {m.reactions[r] || 0}
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
          <form
            className="flex flex-wrap gap-1.5 pt-2 border-t-2 border-ink/20"
            onSubmit={e => {
              e.preventDefault();
              if (!draft.trim() && !sticker) return;
              sendChat(draft.trim() || '—', sticker || undefined);
              setDraft(''); setSticker(null);
            }}
          >
            <input
              value={draft}
              onChange={e => setDraft(e.target.value)}
              placeholder="Share something… kahit 1 sentence lang"
              className="flex-1 min-w-[10rem] text-sm bg-parchment border-2 border-ink rounded-lg px-2 py-1.5"
              aria-label="Chat message"
            />
            <div className="flex gap-1">
              {STICKERS.map(s => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSticker(cur => (cur === s ? null : s))}
                  className={cn('text-lg rounded border-2 px-1', sticker === s ? 'border-forge bg-ember-light' : 'border-transparent hover:border-ink/30')}
                  aria-pressed={sticker === s}
                  aria-label={`Sticker ${s}`}
                >
                  {s}
                </button>
              ))}
            </div>
            <button type="submit" className="ember-btn px-3"><Send className="w-4 h-4" /><span className="sr-only">Send</span></button>
          </form>
        </SectionCard>

        {/* Kape Break matcher */}
        <SectionCard title="Virtual Kape Break" badge={<span className="text-[10px] font-body font-semibold text-ink/50">15 minutes, random pair</span>}>
          <p className="text-xs text-ink/70">Pair me with someone for 15 minutes — no work talk required.</p>
          <button type="button" onClick={handleMatch} disabled={matching} className="banner-btn w-full">
            <Sparkles className="w-4 h-4" /> {matching ? 'Brewing a match…' : 'Pair me up!'}
          </button>
          <AnimatePresence mode="wait">
            {kapeMatch && !matching && (
              <motion.div
                key={kapeMatch.id}
                initial={{ opacity: 0, scale: 0.9, rotate: -2 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                className="bg-ember-light border-[3px] border-ink rounded-card p-3 text-center"
              >
                <p className="text-[11px] font-bold text-ink/60 uppercase">Your kape date</p>
                <p className="font-display text-xl text-ink">{kapeMatch.partner}</p>
                <p className="text-xs text-ink/70 mt-1">Starter: “{kapeMatch.starter}”</p>
                <p className="text-[10px] text-ink/50 mt-1">Matched at {kapeMatch.time}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </SectionCard>

        {/* Communities */}
        <SectionCard title="Interest Communities">
          <ul className="space-y-1.5">
            {communities.map(c => (
              <li key={c.id} className="flex items-center gap-2 bg-parchment border-2 border-ink rounded-lg p-2">
                <Handshake className="w-4 h-4 text-wood shrink-0" />
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-semibold text-ink">{c.name} <span className="text-[10px] font-normal text-ink/50">· {c.members} members</span></span>
                  <span className="block text-[11px] text-ink/60 truncate">{c.blurb}</span>
                </span>
                <button
                  type="button"
                  onClick={() => { toggleCommunity(c.id); pushCrier(`${currentUser.name} ${c.joined ? 'left' : 'joined'} ${c.name}.`, 'social'); }}
                  className={cn('ghost-btn shrink-0', c.joined && 'bg-grass text-parchment-light')}
                  aria-pressed={c.joined}
                >
                  {c.joined ? 'Joined' : 'Join'}
                </button>
              </li>
            ))}
          </ul>
        </SectionCard>

        {/* Who's online */}
        <SectionCard title="Around the fire" badge={<WaxSeal>{online.length}</WaxSeal>}>
          <div className="relative bg-wood-dark rounded-card border-[3px] border-ink p-3 pt-6">
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8">
              <div className="w-full h-full rounded-full bg-forge blur-[6px] animate-flicker" />
            </div>
            <div className="flex flex-wrap justify-center gap-3 relative">
              {online.map((c, i) => (
                <motion.div
                  key={c.id}
                  className="flex flex-col items-center"
                  animate={reducedMotion ? {} : { y: [0, -3, 0] }}
                  transition={{ duration: 2 + i * 0.3, repeat: Infinity }}
                >
                  <ShieldAvatar coord={c} size={38} />
                  <span className="text-[9px] font-semibold text-parchment-light">{c.name}</span>
                </motion.div>
              ))}
            </div>
            <p className="text-[10px] text-parchment-dark/70 text-center mt-2 flex items-center justify-center gap-1">
              <Users className="w-3 h-3" /> {online.length} villagers online now
            </p>
          </div>
          <ParchmentCard className="bg-sky/40 mt-2">
            <p className="text-[11px] font-bold text-ink/60 uppercase">Today's icebreaker</p>
            <p className="text-sm text-ink">{todayIcebreaker}</p>
          </ParchmentCard>
        </SectionCard>

        {/* Shoutout wall */}
        <SectionCard title="Shoutout Wall" badge={<span className="flex items-center gap-1 text-[10px] font-body font-semibold text-ink/60"><Gift className="w-4 h-4 text-banner" /> {kapeBeans} beans left</span>}>
          <form
            className="flex flex-wrap gap-1.5"
            onSubmit={e => {
              e.preventDefault();
              if (!shoutMsg.trim()) return;
              const ok = spendKapeBeans(shoutTo, shoutMsg.trim());
              if (!ok) {
                pushToast('Not enough kape beans — weekly beans drop every Monday.', 'error');
                return;
              }
              pushToast(`Kudos sent to ${shoutTo} (−5 beans)`);
              pushCrier(`${currentUser.name} spent 5 kape beans on a shoutout for ${shoutTo}.`, 'social');
              setShoutMsg('');
            }}
          >
            <select value={shoutTo} onChange={e => setShoutTo(e.target.value)} className="text-xs bg-parchment border-2 border-ink rounded px-1.5 py-1" aria-label="Shoutout recipient">
              {coordinators.filter(c => c.id !== currentUser.id).map(c => <option key={c.id}>{c.name}</option>)}
            </select>
            <input
              value={shoutMsg}
              onChange={e => setShoutMsg(e.target.value)}
              placeholder="Salamat sa…"
              className="flex-1 min-w-[8rem] text-xs bg-parchment border-2 border-ink rounded px-2 py-1"
              aria-label="Shoutout message"
            />
            <button type="submit" className="ember-btn text-xs px-2 py-1"><Send className="w-3.5 h-3.5" /></button>
          </form>
          <ul className="space-y-1.5 max-h-56 overflow-auto scrollbar-thin">
            {shoutouts.map(s => (
              <li key={s.id} className="bg-parchment border-2 border-ink rounded-lg p-2">
                <p className="text-xs text-ink"><span className="font-bold text-forge-dark">{s.from}</span> → <span className="font-bold">{s.to}</span></p>
                <p className="text-xs text-ink/75">“{s.message}”</p>
              </li>
            ))}
          </ul>
          <div>
            <p className="text-[11px] font-bold text-ink/60 uppercase mb-1">Kudos leaderboard</p>
            <ul className="space-y-1">
              {Object.entries(
                shoutouts.reduce<Record<string, number>>((acc, s) => ({ ...acc, [s.to]: (acc[s.to] || 0) + 1 }), {})
              )
                .sort((a, b) => b[1] - a[1])
                .slice(0, 3)
                .map(([name, count], i) => (
                  <li key={name} className="flex items-center gap-2 text-xs bg-ember-light border-2 border-ink rounded-lg px-2 py-1">
                    <span className="font-display">{['🥇', '🥈', '🥉'][i]}</span>
                    <span className="font-semibold flex-1">{name}</span>
                    <span>{count} kudos</span>
                  </li>
                ))}
            </ul>
          </div>
        </SectionCard>
      </PageBody>
    </>
  );
}
