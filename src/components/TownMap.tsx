import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Lock } from 'lucide-react';
import { useStore } from '@/store';
import { places } from '@/data/places';
import { coordinators } from '@/data/mockData';
import { cn } from '@/lib/utils';
import { ScrollIcon, WaxSeal } from '@/components/ui';

interface Slot {
  x: number;
  w: number;
}

const SLOTS: Slot[] = [
  { x: 1, w: 10 },
  { x: 12, w: 10 },
  { x: 23, w: 10 },
  { x: 34, w: 10 },
  { x: 45, w: 10 },
  { x: 56, w: 10 },
  { x: 67, w: 10 },
  { x: 78, w: 10 },
];

interface BuildingArt {
  roof: string;
  wall: string;
  signColor: string;
  kind: 'house' | 'tower' | 'forge' | 'hall' | 'stall' | 'arena' | 'tavern' | 'banners';
}

const ART: Record<string, BuildingArt> = {
  'town-square': { roof: '#C8433A', wall: '#F4E4C1', signColor: '#E8743B', kind: 'hall' },
  'town-crier': { roof: '#8C8F98', wall: '#B4B7BF', signColor: '#5FB2DD', kind: 'tower' },
  forge: { roof: '#4E2F1B', wall: '#7A4B2A', signColor: '#E8743B', kind: 'forge' },
  'guild-hall': { roof: '#6BAA4F', wall: '#F4E4C1', signColor: '#6BAA4F', kind: 'house' },
  'quest-board': { roof: '#E8743B', wall: '#FBF0DA', signColor: '#F2B84B', kind: 'stall' },
  'training-arena': { roof: '#8C8F98', wall: '#B4B7BF', signColor: '#C8433A', kind: 'arena' },
  tavern: { roof: '#7A4B2A', wall: '#E8D3A5', signColor: '#F2B84B', kind: 'tavern' },
  'hall-of-banners': { roof: '#A02F28', wall: '#F4E4C1', signColor: '#C8433A', kind: 'banners' },
};

function BuildingSVG({ art, night, lit }: { art: BuildingArt; night: boolean; lit: boolean }) {
  const { roof, wall, kind } = art;
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden>
      {/* walls */}
      <rect x="14" y="46" width="72" height="46" rx="4" fill={wall} stroke="#2B2438" strokeWidth="3" />
      {/* timber beams */}
      <line x1="14" y1="56" x2="86" y2="56" stroke="#2B2438" strokeWidth="2" />
      {/* roof */}
      {kind === 'tower' ? (
        <path d="M50 8 82 46H18z" fill={roof} stroke="#2B2438" strokeWidth="3" strokeLinejoin="round" />
      ) : kind === 'arena' ? (
        <path d="M18 46c0-18 14-30 32-30s32 12 32 30z" fill={roof} stroke="#2B2438" strokeWidth="3" />
      ) : (
        <path d="M8 48 50 14l42 34z" fill={roof} stroke="#2B2438" strokeWidth="3" strokeLinejoin="round" />
      )}
      {/* door */}
      <path d="M43 92V72c0-4 3-7 7-7s7 3 7 7v20z" fill="#4E2F1B" stroke="#2B2438" strokeWidth="2.6" />
      <circle cx="54.5" cy="80" r="1.3" fill="#F2B84B" />
      {/* windows */}
      <rect x="22" y="62" width="13" height="12" rx="2" fill={night && lit ? '#F2B84B' : '#8FD3F4'} stroke="#2B2438" strokeWidth="2.4" />
      <rect x="65" y="62" width="13" height="12" rx="2" fill={night && lit ? '#F2B84B' : '#8FD3F4'} stroke="#2B2438" strokeWidth="2.4" />
      {/* per-kind props */}
      {kind === 'forge' && (
        <>
          <rect x="4" y="70" width="12" height="14" rx="2" fill="#4E2F1B" stroke="#2B2438" strokeWidth="2.4" />
          <rect x="84" y="74" width="12" height="10" rx="2" fill="#8C8F98" stroke="#2B2438" strokeWidth="2.4" />
        </>
      )}
      {kind === 'tavern' && (
        <>
          <circle cx="8" cy="86" r="6" fill="#7A4B2A" stroke="#2B2438" strokeWidth="2.4" />
          <rect x="86" y="78" width="10" height="14" rx="2" fill="#6BAA4F" stroke="#2B2438" strokeWidth="2.4" />
        </>
      )}
      {kind === 'stall' && (
        <path d="M86 60h10v18l-5-3-5 3z" fill="#C8433A" stroke="#2B2438" strokeWidth="2" />
      )}
      {kind === 'banners' && (
        <>
          <line x1="4" y1="20" x2="4" y2="90" stroke="#2B2438" strokeWidth="2.6" />
          <path d="M4 24h12v10l-6 3-6-3z" fill="#C8433A" stroke="#2B2438" strokeWidth="2" />
          <path d="M4 40h10v8l-5 3-5-3z" fill="#F2B84B" stroke="#2B2438" strokeWidth="2" />
        </>
      )}
      {kind === 'tower' && (
        <>
          <rect x="46" y="2" width="8" height="14" fill="#7A4B2A" stroke="#2B2438" strokeWidth="2.4" />
          <path d="M54 4h12v7l-6 2.5L54 11z" fill="#C8433A" stroke="#2B2438" strokeWidth="2" />
        </>
      )}
      {/* lantern at night */}
      {night && (
        <circle cx="72" cy="90" r="3.4" fill="#F2B84B" stroke="#2B2438" strokeWidth="2" className="animate-flicker" />
      )}
    </svg>
  );
}

interface Walker {
  id: string;
  name: string;
  color: string;
  skin: string;
  hair: string;
  home: number;
}

const walkers: Walker[] = coordinators.slice(0, 6).map((c, i) => ({
  id: c.id,
  name: c.name,
  color: c.color,
  skin: c.skin,
  hair: c.hair,
  home: SLOTS[i % SLOTS.length].x + 4,
}));

function AvatarSprite({ w, moving }: { w: Walker; moving: boolean }) {
  return (
    <svg viewBox="0 0 24 34" width={30} height={42} aria-hidden>
      <motion.g
        animate={moving ? { y: [0, -2, 0] } : { y: 0 }}
        transition={{ duration: 0.35, repeat: moving ? Infinity : 0 }}
      >
        {/* body */}
        <path d="M7 33V20c0-3 2-5 5-5s5 2 5 5v13z" fill={w.color} stroke="#2B2438" strokeWidth="2.2" />
        {/* head */}
        <circle cx="12" cy="10" r="6" fill={w.skin} stroke="#2B2438" strokeWidth="2.2" />
        <path d="M6 9c1-4.5 11-4.5 12 0-2-2-10-2-12 0z" fill={w.hair} />
        <circle cx="10" cy="11" r="1" fill="#2B2438" />
        <circle cx="14" cy="11" r="1" fill="#2B2438" />
        <path d="M10.5 13.5c1 .8 2 .8 3 0" stroke="#2B2438" strokeWidth="1.2" fill="none" strokeLinecap="round" />
        {/* legs */}
        <motion.g
          animate={moving ? { rotate: [8, -8, 8] } : { rotate: 0 }}
          transition={{ duration: 0.4, repeat: moving ? Infinity : 0 }}
          style={{ originX: '12px', originY: '33px' }}
        >
          <line x1="10" y1="33" x2="9" y2="30" stroke="#2B2438" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="14" y1="33" x2="15" y2="30" stroke="#2B2438" strokeWidth="2.2" strokeLinecap="round" />
        </motion.g>
      </motion.g>
    </svg>
  );
}

interface ScrollFlight {
  id: number;
  fromSlot: number;
  sealed: boolean;
  label: string;
  phase: 'outbound' | 'inbound';
}

let flightId = 0;

export function TownMap() {
  const store = useStore();
  const { night, reducedMotion, role, feedback } = store;
  const systemReduced = useReducedMotion();
  const motionOff = reducedMotion || !!systemReduced;

  const [hovered, setHovered] = useState<string | null>(null);
  const [walkers_, setWalkers] = useState(() =>
    walkers.map(w => ({ ...w, x: w.home, slot: walkers.indexOf(w) % SLOTS.length }))
  );
  const [flights, setFlights] = useState<ScrollFlight[]>([]);
  const lastFeedbackCount = useRef(feedback.length);

  // Wander loop
  useEffect(() => {
    if (motionOff) return;
    const t = setInterval(() => {
      setWalkers(prev =>
        prev.map(w => {
          if (Math.random() < 0.5) return w;
          const slot = Math.floor(Math.random() * SLOTS.length);
          return { ...w, x: SLOTS[slot].x + 3 + Math.random() * 4, slot };
        })
      );
    }, 4200);
    return () => clearInterval(t);
  }, [motionOff]);

  // New feedback => walk to Town Hall + fly scroll out and back
  useEffect(() => {
    if (feedback.length > lastFeedbackCount.current) {
      lastFeedbackCount.current = feedback.length;
      if (motionOff) return;
      const id = ++flightId;
      setFlights(f => [...f, { id, fromSlot: 3, sealed: false, label: 'Feedback scroll', phase: 'outbound' }]);
      setWalkers(prev => prev.map((w, i) => (i === 0 ? { ...w, x: SLOTS[0].x + 4, slot: 0 } : w)));
      setTimeout(() => {
        setFlights(f => [...f, { id: id + 0.5, fromSlot: 0, sealed: true, label: 'Response scroll', phase: 'inbound' }]);
      }, 2600);
      setTimeout(() => setFlights(f => f.filter(fl => fl.id !== id && fl.id !== id + 0.5)), 6200);
    } else {
      lastFeedbackCount.current = feedback.length;
    }
  }, [feedback.length, motionOff]);

  const CRIER_X = 88;

  return (
    <div className="relative w-full overflow-hidden rounded-card border-[3px] border-ink shadow-card" role="img" aria-label="Armory Street town map with 8 buildings">
      {/* sky */}
      <div
        className="absolute inset-0"
        style={{
          background: night
            ? 'linear-gradient(#1E1A2E 0%, #2B2438 55%, #3A2A4D 100%)'
            : 'linear-gradient(#8FD3F4 0%, #B4E0F7 60%, #D8F0FC 100%)',
        }}
      />
      {/* sun / moon */}
      <div className="absolute top-4 right-6" aria-hidden>
        {night ? (
          <svg viewBox="0 0 40 40" className="w-9 h-9"><circle cx="20" cy="20" r="12" fill="#F4E4C1" stroke="#2B2438" strokeWidth="2.4" /><circle cx="15" cy="17" r="2.4" fill="#D9BF8C" /><circle cx="24" cy="23" r="3.2" fill="#D9BF8C" /></svg>
        ) : (
          <svg viewBox="0 0 40 40" className="w-9 h-9"><circle cx="20" cy="20" r="10" fill="#F2B84B" stroke="#2B2438" strokeWidth="2.4" /><g stroke="#2B2438" strokeWidth="2.4" strokeLinecap="round"><line x1="20" y1="2" x2="20" y2="6" /><line x1="20" y1="34" x2="20" y2="38" /><line x1="2" y1="20" x2="6" y2="20" /><line x1="34" y1="20" x2="38" y2="20" /></g></svg>
        )}
      </div>
      {/* far hills */}
      <svg viewBox="0 0 100 20" preserveAspectRatio="none" className="absolute w-full" style={{ top: '38%', height: '18%' }} aria-hidden>
        <path d="M0 20 0 12 8 6 16 13 26 4 38 12 50 7 62 13 74 5 86 12 100 8 100 20z" fill={night ? '#3A2A4D' : '#6BAA4F'} opacity={night ? 1 : 0.55} />
      </svg>
      {/* grass strip */}
      <div className="absolute left-0 right-0 bottom-0" style={{ top: '50%' }}>
        <div className={cn('w-full h-full', night ? 'bg-[#2E4D26]' : 'bg-grass')}>
          <svg viewBox="0 0 100 8" preserveAspectRatio="none" className="w-full h-6 block" aria-hidden>
            {[...Array(10)].map((_, i) => (
              <path key={i} d={`M${i * 10 + 2} 8 l1.5 -3 l1.5 3`} fill="none" stroke={night ? '#4F8539' : '#4F8539'} strokeWidth="0.6" />
            ))}
          </svg>
        </div>
      </div>
      {/* paved street */}
      <div className="absolute left-0 right-0 bottom-0 h-[22%]">
        <div className="w-full h-full bg-stone-light relative overflow-hidden border-t-[3px] border-ink">
          {[...Array(6)].map((_, r) => (
            <div key={r} className="flex" style={{ height: '33%' }}>
              {[...Array(12)].map((_, c) => (
                <div
                  key={c}
                  className="border border-ink/25"
                  style={{
                    background: (r + c) % 2 === 0 ? '#B4B7BF' : '#A5A8B0',
                    width: '8.33%',
                    marginLeft: r % 2 === 0 && c === 0 ? '4%' : 0,
                  }}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* buildings row (relative layout on top half) */}
      <div className="absolute left-0 right-0 flex items-end justify-between px-2 sm:px-4" style={{ top: '8%', bottom: '22%' }}>
        {places.map((place, i) => {
          const art = ART[place.id];
          const locked = !place.primaryFor.includes(role);
          const slot = SLOTS[i];
          return (
            <div key={place.id} className="relative flex-1 min-w-0 flex justify-center" style={{ maxWidth: 150 }}>
              <Link
                to={locked ? '#' : place.path}
                onClick={e => locked && e.preventDefault()}
                onMouseEnter={() => setHovered(place.id)}
                onMouseLeave={() => setHovered(h => (h === place.id ? null : h))}
                onFocus={() => setHovered(place.id)}
                onBlur={() => setHovered(h => (h === place.id ? null : h))}
                aria-label={`${place.name}. ${locked ? 'Locked — for HR Managers.' : place.purpose}`}
                aria-disabled={locked}
                className={cn(
                  'relative block w-full max-w-[110px] sm:max-w-[130px] aspect-square transition-transform duration-150 focus-visible:outline-none',
                  hovered === place.id && !motionOff && '-translate-y-1.5 scale-[1.04]',
                  locked && 'opacity-55 saturate-50'
                )}
              >
                <BuildingSVG art={art} night={night} lit />
                {locked && (
                  <span className="absolute top-1 right-1 p-1 bg-parchment border-2 border-ink rounded" title="For HR Managers">
                    <Lock className="w-3 h-3 text-ink" />
                  </span>
                )}
                {/* signboard on hover */}
                <AnimatePresence>
                  {hovered === place.id && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.95 }}
                      className="absolute z-30 left-1/2 -translate-x-1/2 -top-2 -translate-y-full w-48 pointer-events-none"
                    >
                      <div className="parchment-card p-2 text-left">
                        <p className="font-display text-sm text-ink">{place.name}</p>
                        <p className="text-[10px] font-semibold text-forge-dark">{locked ? 'For HR Managers & Management' : `For: ${place.primaryFor.map(roleLabel).join(', ')}`}</p>
                        <p className="text-[10px] text-ink/75 leading-snug">{place.purpose}</p>
                      </div>
                      <div className="mx-auto w-0 h-0 border-l-[8px] border-r-[8px] border-t-[8px] border-l-transparent border-r-transparent border-t-ink" />
                    </motion.div>
                  )}
                </AnimatePresence>
                {/* hanging sign */}
                <span
                  className="absolute -bottom-1 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded border-2 border-ink font-display text-[9px] sm:text-[10px] whitespace-nowrap overflow-hidden text-ellipsis max-w-full text-center"
                  style={{ backgroundColor: art.signColor, color: '#2B2438' }}
                >
                  {place.name.split(' ')[0] === 'Quest' ? 'Bazaar' : place.name.split('&')[0].replace('Tower', '').trim()}
                </span>
              </Link>
              {/* flying scroll start points */}
              {flights.map(fl =>
                fl.fromSlot === i ? (
                  <FlyingScrollKeyed key={fl.id} flight={fl} slotX={slot.x} />
                ) : null
              )}
              <span className="sr-only">{slot.x}</span>
            </div>
          );
        })}
      </div>

      {/* avatars walking on street level */}
      <div className="absolute left-0 right-0" style={{ bottom: '9%' }}>
        {walkers_.map((w, i) => {
          const leftPct = motionOff ? walkers[i].home : w.x;
          return (
            <motion.div
              key={w.id}
              className="absolute"
              animate={{ left: `${leftPct}%` }}
              transition={{ duration: motionOff ? 0 : 3.6, ease: 'easeInOut' }}
              style={{ bottom: i % 2 === 0 ? 2 : 14, width: 30, height: 42 }}
            >
              <AvatarSprite w={w} moving={!motionOff && !motionOff} />
              <span className="absolute -top-4 left-1/2 -translate-x-1/2 text-[9px] font-semibold text-parchment-light bg-ink/70 rounded px-1 opacity-0 hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap">
                {w.name}
              </span>
            </motion.div>
          );
        })}
      </div>

      {/* flying scrolls across the street */}
      <div className="absolute inset-0 pointer-events-none z-30">
        <AnimatePresence>
          {flights.map(fl => (
            <motion.div
              key={fl.id}
              initial={{ left: fl.phase === 'outbound' ? '22%' : '86%', top: '58%', opacity: 0, scale: 0.5 }}
              animate={{
                left: fl.phase === 'outbound' ? ['22%', '55%'] : ['86%', '40%'],
                top: ['58%', '40%', '50%'],
                opacity: [0, 1, 1, 0.9],
                scale: [0.5, 1, 1, 0.9],
              }}
              exit={{ opacity: 0 }}
              transition={{ duration: 2.4, ease: 'easeInOut' }}
              className="absolute flex flex-col items-center"
            >
              <motion.div animate={{ rotate: [-10, 10, -10], y: [0, -4, 0] }} transition={{ duration: 0.7, repeat: Infinity }}>
                <ScrollIcon sealed={fl.sealed} />
              </motion.div>
              <span className="mt-0.5 text-[9px] font-semibold text-ink bg-parchment-light/95 border-2 border-ink rounded px-1">
                {fl.label}
              </span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* map label */}
      <div className="absolute top-2 left-3 flex items-center gap-1.5">
        <span className="px-2 py-0.5 rounded border-2 border-ink bg-parchment/90 font-display text-xs text-ink">
          {night ? 'Armory Street — Night' : 'Armory Street — Day'}
        </span>
        <WaxSeal className="opacity-80">8</WaxSeal>
      </div>
      <span className="sr-only">{CRIER_X}</span>
    </div>
  );
}

function roleLabel(r: string): string {
  return r === 'coordinator' ? 'HR Coordinators' : r === 'manager' ? 'HR Managers' : 'Management';
}

function FlyingScrollKeyed({ flight, slotX }: { flight: ScrollFlight; slotX: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.4 }}
      animate={{ opacity: [0, 1, 1, 0], scale: [0.4, 1, 1, 0.7], y: [0, -40, -20] }}
      transition={{ duration: 2.4, times: [0, 0.2, 0.8, 1] }}
      className="absolute -top-6 left-1/2 -translate-x-1/2 z-30 pointer-events-none"
      data-slot={slotX}
    >
      <ScrollIcon sealed={flight.sealed} />
    </motion.div>
  );
}

export function TownFooter() {
  return (
    <footer className="mt-4 px-1 pb-2 text-center">
      <p className="text-xs text-ink/70 bg-parchment/80 border-2 border-ink/40 rounded-lg inline-block px-3 py-1.5">
        Made for remote HR Coordinators — because you also deserve to be heard.
        <span className="block text-[10px] text-ink/50 mt-0.5">
          Art inspired by the CraftPix Medieval Armory Street tileset. All names & numbers are fictional sample data.
        </span>
      </p>
    </footer>
  );
}
