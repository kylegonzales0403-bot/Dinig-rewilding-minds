import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Pause, Play, Scroll } from 'lucide-react';
import { useStore } from '@/store';
import { places } from '@/data/places';
import type { TownPlace, Role } from '@/data/types';
import { crierQueue } from '@/data/mockData';
import {
  DOOR_ACT,
  MANAGER_HOME,
  MANAGER_I,
  SCENE_H,
  SCENE_W,
  CHAT_LINES,
  buildingX,
  doorX,
  useTownSimulation,
  type ActKind,
} from './sim';
import { BUILDINGS, BuildingSprite, CharacterSprite, PropSprite } from './sprites';
import { cn } from '@/lib/utils';

const DOOR_Y = 648;

interface Flight {
  id: number;
  from: { x: number; y: number };
  to: { x: number; y: number };
  sealed: boolean;
  label: string;
}

interface Bubble {
  id: number;
  i: number;
  text: string;
}

let flightSeq = 0;
let bubbleSeq = 0;

const NAMES = ['Mika', 'Aly', 'Jon', 'Trixie', 'Paolo', 'Bea', 'Migs', 'Lea'];
const MOOD_EMOJI = ['😄', '🙂', '😌', '😃', '🤗', '😊', '😎', '🥳'];
const STREAKS = [12, 8, 21, 5, 17, 9, 14, 3];
const CHAT_REPLIES = ['Sige!', 'Tara!', 'Oo nga eh', 'Hala true'];

export function TownScene({ className }: { className?: string }) {
  const { night, setNight, reducedMotion, pushCrier, addShoutout, feedback } = useStore();
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [hovered, setHovered] = useState<number | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [statuses, setStatuses] = useState<Record<number, string>>({});
  const [acts, setActs] = useState<Record<number, ActKind>>({});
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const [flights, setFlights] = useState<Flight[]>([]);

  const wrapRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  // Scale the fixed 1280x720 canvas to fit its container.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(el.clientWidth / SCENE_W));
    ro.observe(el);
    setScale(el.clientWidth / SCENE_W);
    return () => ro.disconnect();
  }, []);

  const addBubble = (i: number, text: string) => {
    const id = ++bubbleSeq;
    setBubbles(b => [...b.slice(-6), { id, i, text }]);
    setTimeout(() => setBubbles(b => b.filter(x => x.id !== id)), 4000);
  };

  const sim = useTownSimulation({
    paused,
    speed,
    reduced: reducedMotion,
    onStatus: (i, text) => setStatuses(s => ({ ...s, [i]: text })),
    onAct: (i, a) => setActs(s => ({ ...s, [i]: a })),
    onChat: (i, j) => {
      addBubble(i, CHAT_LINES[Math.floor(Math.random() * CHAT_LINES.length)]);
      addBubble(j, CHAT_REPLIES[Math.floor(Math.random() * CHAT_REPLIES.length)]);
    },
  });

  // Fly a scroll from a character to the Town Hall, then get a sealed reply.
  const runScrollSequence = (charI: number, buildingI: number, act: ActKind) => {
    if (reducedMotion) return;
    sim.api.sendCharTo(charI, { x: doorX(buildingI), y: DOOR_Y }, act, () => {
      const from = sim.api.posOf(charI);
      const hallIn = { x: doorX(0) + 30, y: DOOR_Y - 30 };
      const id = ++flightSeq;
      setFlights(f => [...f, { id, from, to: hallIn, sealed: false, label: 'Feedback scroll' }]);
      setTimeout(() => setFlights(f => f.filter(x => x.id !== id)), 2300);
      pushCrier(`${NAMES[charI]}'s feedback scroll reached the Town Hall.`, 'response');
      // The manager walks out with the response after a beat.
      setTimeout(() => {
        sim.api.sendCharTo(MANAGER_I, hallIn, 'respond', () => {
          const rid = ++flightSeq;
          setFlights(f => [...f, { id: rid, from: sim.api.posOf(MANAGER_I), to: from, sealed: true, label: 'Response scroll' }]);
          setTimeout(() => setFlights(f => f.filter(x => x.id !== rid)), 2300);
          setTimeout(() => {
            sim.api.jump(charI);
            pushCrier('A response scroll with a wax seal was delivered. Score!', 'response');
            setTimeout(() => sim.api.sendCharTo(MANAGER_I, MANAGER_HOME, 'wave'), 600);
          }, 2100);
        });
      }, 3200);
    });
  };

  // The scripted activity feed: every ~10s a new Town Crier item happens live.
  const queueIdx = useRef(Math.floor(Math.random() * crierQueue.length));
  useEffect(() => {
    if (reducedMotion) return;
    const t = setInterval(() => {
      const item = crierQueue[queueIdx.current % crierQueue.length];
      queueIdx.current += 1;
      pushCrier(item.text, item.kind);
      const charI = Math.floor(Math.random() * 8);
      const buildingI = Math.floor(Math.random() * 8);
      runScrollSequence(charI, buildingI, DOOR_ACT[buildingI]);
    }, 10000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducedMotion]);

  // Submitting feedback anywhere in the app also plays on the map.
  const lastFb = useRef(feedback.length);
  useEffect(() => {
    if (feedback.length > lastFb.current) {
      lastFb.current = feedback.length;
      runScrollSequence(0, 0, 'wave');
    } else {
      lastFb.current = feedback.length;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feedback.length]);

  return (
    <div ref={wrapRef} className={cn('relative w-full overflow-hidden rounded-card border-[3px] border-ink shadow-card', className)} style={{ aspectRatio: '16 / 9' }}>
      <div className="absolute left-0 top-0 origin-top-left" style={{ width: SCENE_W, height: SCENE_H, transform: `scale(${scale})` }}>
        {/* sky */}
        <div
          className="absolute inset-0"
          style={{
            background: night
              ? 'linear-gradient(#1E1A2E 0%, #2B2438 55%, #3A2A4D 100%)'
              : 'linear-gradient(#8FD3F4 0%, #B4E0F7 55%, #D8F0FC 100%)',
          }}
        />
        {/* clouds */}
        {!reducedMotion && (
          <>
            <div className="cloud-drift absolute" style={{ top: 40 }}>
              <svg width="120" height="50" viewBox="0 0 120 50"><ellipse cx="45" cy="30" rx="40" ry="18" fill={night ? '#4A3F5C' : '#fff'} opacity="0.85" /><ellipse cx="85" cy="24" rx="30" ry="15" fill={night ? '#4A3F5C' : '#fff'} opacity="0.85" /></svg>
            </div>
            <div className="cloud-drift-2 absolute" style={{ top: 96 }}>
              <svg width="90" height="40" viewBox="0 0 90 40"><ellipse cx="35" cy="24" rx="30" ry="14" fill={night ? '#4A3F5C' : '#fff'} opacity="0.7" /><ellipse cx="65" cy="20" rx="22" ry="11" fill={night ? '#4A3F5C' : '#fff'} opacity="0.7" /></svg>
            </div>
            <div className="bird-fly absolute" style={{ top: 70 }} aria-hidden>
              <svg width="30" height="16" viewBox="0 0 30 16"><path d="M2 8c4-5 8-5 11 0M17 8c4-5 8-5 11 0" fill="none" stroke="#2B2438" strokeWidth="2.4" strokeLinecap="round" /></svg>
            </div>
          </>
        )}
        {/* sun / moon */}
        <div className="absolute" style={{ top: 30, right: 70 }} aria-hidden>
          {night ? (
            <svg width="52" height="52" viewBox="0 0 40 40"><circle cx="20" cy="20" r="12" fill="#F4E4C1" stroke="#2B2438" strokeWidth="2.4" /><circle cx="15" cy="17" r="2.4" fill="#D9BF8C" /><circle cx="24" cy="23" r="3.2" fill="#D9BF8C" /></svg>
          ) : (
            <svg width="52" height="52" viewBox="0 0 40 40"><circle cx="20" cy="20" r="10" fill="#F2B84B" stroke="#2B2438" strokeWidth="2.4" /><g stroke="#2B2438" strokeWidth="2.4" strokeLinecap="round"><line x1="20" y1="2" x2="20" y2="6" /><line x1="20" y1="34" x2="20" y2="38" /><line x1="2" y1="20" x2="6" y2="20" /><line x1="34" y1="20" x2="38" y2="20" /></g></svg>
          )}
        </div>
        {/* far hills */}
        <svg viewBox="0 0 1280 90" preserveAspectRatio="none" className="absolute left-0 w-full" style={{ top: 300, height: 90 }} aria-hidden>
          <path d="M0 90 0 55 90 30 200 65 330 22 470 60 610 35 760 66 900 26 1050 60 1180 40 1280 55 1280 90z" fill={night ? '#3A2A4D' : '#6BAA4F'} opacity={night ? 1 : 0.6} />
        </svg>
        {/* grass */}
        <div className={cn('absolute left-0 right-0 bottom-0', night ? 'bg-[#2E4D26]' : 'bg-grass')} style={{ top: 360 }}>
          {[60, 460, 860, 1230].map((tx, i) => (
            <svg key={tx} width="70" height="90" viewBox="0 0 70 90" className="absolute" style={{ left: tx, top: 10 + (i % 2) * 14 }} aria-hidden>
              <rect x="30" y="50" width="10" height="34" fill="#7A4B2A" stroke="#2B2438" strokeWidth="2.4" />
              <circle cx="35" cy="34" r="24" fill={night ? '#2E4D26' : '#6BAA4F'} stroke="#2B2438" strokeWidth="2.8" />
              <circle cx="22" cy="42" r="14" fill={night ? '#2E4D26' : '#6BAA4F'} stroke="#2B2438" strokeWidth="2.4" />
              <circle cx="49" cy="42" r="14" fill={night ? '#2E4D26' : '#6BAA4F'} stroke="#2B2438" strokeWidth="2.4" />
            </svg>
          ))}
        </div>
        {/* paved street */}
        <div className="absolute left-0 right-0 bottom-0 border-t-[3px] border-ink" style={{ height: 120, top: SCENE_H - 120 }}>
          <div className="relative w-full h-full bg-stone-light overflow-hidden">
            {[...Array(4)].map((_, r) => (
              <div key={r} className="flex" style={{ height: '25%' }}>
                {[...Array(16)].map((_, c) => (
                  <div key={c} className="border border-ink/25" style={{ background: (r + c) % 2 === 0 ? '#B4B7BF' : '#A5A8B0', width: '6.25%', marginLeft: r % 2 === 0 && c === 0 ? '3%' : 0 }} />
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* buildings */}
        {BUILDINGS.map((b, i) => (
          <BuildingEntry key={b.id} b={b} i={i} night={night} />
        ))}

        {/* props */}
        <PropSprite x={300} y={692} kind="fountain" />
        <PropSprite x={700} y={694} kind="bench" />
        <PropSprite x={1002} y={696} kind="campfire" />
        <PropSprite x={1160} y={692} kind="flagpole" />

        {/* cat */}
        {!reducedMotion && (
          <motion.div className="absolute" style={{ zIndex: 700 }} animate={{ x: [200, 640, 900, 420, 200], y: [688, 684, 690, 686, 688] }} transition={{ duration: 34, repeat: Infinity, ease: 'linear' }} aria-hidden>
            <svg width="30" height="20" viewBox="0 0 30 20"><ellipse cx="14" cy="13" rx="11" ry="6" fill="#4E2F1B" stroke="#2B2438" strokeWidth="2" /><circle cx="24" cy="9" r="5" fill="#4E2F1B" stroke="#2B2438" strokeWidth="2" /><path d="M21 5l-1-3 3 2zM26 4l2-3 1 4" fill="#4E2F1B" stroke="#2B2438" strokeWidth="1.4" /><path d="M3 12c-2-2-2-6 0-8" stroke="#2B2438" strokeWidth="2" fill="none" /></svg>
          </motion.div>
        )}

        {/* scroll flights */}
        <div className="absolute inset-0 pointer-events-none" style={{ zIndex: 900 }}>
          <AnimatePresence>
            {flights.map(f => (
              <motion.div
                key={f.id}
                initial={{ x: f.from.x, y: f.from.y, opacity: 0, scale: 0.6, rotate: 0 }}
                animate={{
                  x: [f.from.x, (f.from.x + f.to.x) / 2, f.to.x],
                  y: [f.from.y, Math.min(f.from.y, f.to.y) - 90, f.to.y],
                  opacity: [0, 1, 1, 0.9],
                  scale: 1,
                  rotate: [0, 20, -12, 8],
                }}
                exit={{ opacity: 0 }}
                transition={{ duration: 2, ease: 'easeInOut', times: [0, 0.5, 1] }}
                className="absolute flex flex-col items-center"
              >
                <svg width="34" height="26" viewBox="0 0 32 24">
                  <rect x="3" y="3" width="26" height="18" rx="3" fill="#FBF0DA" stroke="#2B2438" strokeWidth="2.5" />
                  <line x1="8" y1="9" x2="24" y2="9" stroke="#2B2438" strokeWidth="1.6" />
                  <line x1="8" y1="13" x2="20" y2="13" stroke="#2B2438" strokeWidth="1.6" />
                  {f.sealed && <circle cx="24" cy="16" r="3.4" fill="#C8433A" stroke="#2B2438" strokeWidth="1.4" />}
                </svg>
                <span className="text-[10px] font-semibold text-ink bg-parchment-light/95 border-2 border-ink rounded px-1">{f.label}</span>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* characters */}
        {sim.roster.map((r, i) => {
          const myBubbles = bubbles.filter(b => b.i === i);
          return (
            <div
              key={r.name + i}
              ref={el => { sim.elsRef.current[i] = el; }}
              className="char absolute left-0 top-0 will-change-transform"
              style={{ width: 36, height: 64, cursor: 'pointer' }}
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(null)}
              onClick={() => setSelected(selected === i ? null : i)}
              onKeyDown={e => e.key === 'Enter' && setSelected(selected === i ? null : i)}
              role="button"
              tabIndex={0}
              aria-label={`${r.name}. ${statuses[i] || 'Around town'}`}
            >
              <CharacterSprite r={r} act={acts[i] || ''} />
              {hovered === i && (
                <div className="absolute left-1/2 -translate-x-1/2 -top-9 whitespace-nowrap z-[980] pointer-events-none">
                  <span className="px-2 py-0.5 rounded-lg border-2 border-ink bg-parchment-light text-[11px] font-semibold text-ink shadow-btn-sm">
                    {statuses[i] || `${r.name} is strolling around`}
                  </span>
                </div>
              )}
              {myBubbles.map(b => (
                <div key={b.id} className="absolute left-1/2 -translate-x-1/2 -top-14 z-[980] pointer-events-none">
                  <span className="px-2 py-1 rounded-xl border-2 border-ink bg-parchment-light text-[11px] font-semibold text-ink shadow-btn-sm speech-pop">
                    {b.text}
                  </span>
                </div>
              ))}
              {selected === i && (
                <div className="absolute left-1/2 -translate-x-1/2 -translate-y-full w-48 z-[990]" style={{ bottom: 70 }}>
                  <div className="parchment-card p-2.5 text-center">
                    <p className="font-display text-sm text-ink">{r.name}{r.isManager ? ' (Manager)' : ''}</p>
                    <p className="text-xs text-ink/70">{MOOD_EMOJI[i % MOOD_EMOJI.length]} feeling great today</p>
                    <p className="text-[10px] text-ink/60">{STREAKS[i % STREAKS.length]}-day pulse streak</p>
                    <button type="button" className="ember-btn w-full mt-1.5 text-xs py-1" onClick={() => { onKudosChar(r.name); }}>
                      <Scroll className="w-3.5 h-3.5" /> Send a kudos
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* map controls */}
        <div className="absolute flex flex-wrap items-center gap-2" style={{ left: 14, top: 12, zIndex: 950 }}>
          <span className="px-2 py-1 rounded-lg border-2 border-ink bg-parchment/95 font-display text-xs text-ink">
            {night ? 'Armory Street — Night' : 'Armory Street — Day'}
          </span>
          <button type="button" onClick={() => setNight(!night)} className="px-2 py-1 rounded-lg border-2 border-ink bg-parchment text-xs font-semibold">
            {night ? 'Day' : 'Night'}
          </button>
          <button type="button" onClick={() => setPaused(p => !p)} className="px-2 py-1 rounded-lg border-2 border-ink bg-parchment text-xs font-semibold flex items-center gap-1" aria-pressed={paused}>
            {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />} {paused ? 'Play' : 'Pause'}
          </button>
          <label className="flex items-center gap-1 px-2 py-1 rounded-lg border-2 border-ink bg-parchment text-xs font-semibold">
            Speed
            <input type="range" min={0.5} max={2} step={0.5} value={speed} onChange={e => setSpeed(Number(e.target.value))} className="w-16 accent-[#E8743B]" aria-label="Simulation speed" />
            {speed}x
          </label>
        </div>
      </div>
    </div>
  );

  function onKudosChar(name: string) {
    addShoutout(name, 'Salamat for being awesome today! (from the town map)');
    pushCrier(`Kudos sent to ${name} from the town map.`, 'social');
    setSelected(null);
  }
}

/* Building entry: positions the sprite, adds chimney smoke, hover tooltip,
   and lock state from the current role. */
function BuildingEntry({ b, i, night }: { b: (typeof BUILDINGS)[number]; i: number; night: boolean }) {
  const role = useStore().role;
  const [hover, setHover] = useState(false);
  const place = places.find(p => p.id === b.id);
  const locked = place ? !place.primaryFor.includes(role) : false;
  const lit = night && !locked;
  void lit;

  return (
    <div className="absolute" style={{ left: buildingX(i), top: SCENE_H - 120 - 168 + 24, zIndex: 300 + i }}>
      {b.chimneys.map(cx => (
        <div key={cx} className="absolute smoke-anchor" style={{ left: cx + 8, top: -6 }} aria-hidden>
          {!reducedSmoke() && (
            <>
              <span className="smoke smoke-1" /><span className="smoke smoke-2" /><span className="smoke smoke-3" />
            </>
          )}
        </div>
      ))}
      <Link
        to={locked ? '#' : `/${b.id}`}
        onClick={e => locked && e.preventDefault()}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        className={cn('relative block', locked && 'opacity-55 saturate-50')}
        aria-label={`${b.label}${locked ? ' (locked — for HR Managers)' : ''}`}
      >
        <BuildingSprite b={b} night={night} unlocked={unlockedFor(place, role)} />
        {hover && (
          <div className="absolute left-1/2 -translate-x-1/2 -top-3 -translate-y-full w-56 z-[960] pointer-events-none">
            <div className="parchment-card p-2">
              <p className="font-display text-sm text-ink">{b.label}</p>
              {place && <p className="text-[10px] text-ink/70 leading-snug">{place.purpose}</p>}
              {locked && <p className="text-[10px] font-semibold text-banner-dark">Locked — for HR Managers</p>}
            </div>
          </div>
        )}
      </Link>
    </div>
  );
}

function unlockedFor(place: TownPlace | undefined, role: Role): boolean {
  return place ? place.primaryFor.includes(role) : true;
}

function reducedSmoke(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
