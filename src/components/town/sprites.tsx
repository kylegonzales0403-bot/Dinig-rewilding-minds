import type { ActKind, RosterEntry } from './sim';

export function CharacterSprite({ r, act }: { r: RosterEntry; act: ActKind }) {
  return (
    <svg width="36" height="64" viewBox="0 0 36 64" className="overflow-visible" aria-hidden>
      {/* ground shadow */}
      <ellipse cx="18" cy="62" rx="12" ry="3.5" fill="rgba(43,36,56,0.28)" />
      <g className="char-inner">
        {/* legs */}
        <g className="legs">
          <g className="leg-a">
            <rect x="13" y="46" width="4.5" height="14" rx="2.2" fill={r.skin} stroke="#2B2438" strokeWidth="1.8" />
          </g>
          <g className="leg-b">
            <rect x="18.5" y="46" width="4.5" height="14" rx="2.2" fill={r.skin} stroke="#2B2438" strokeWidth="1.8" />
          </g>
        </g>
        {/* body tunic */}
        <path d="M10 48V30c0-4.5 3.5-8 8-8s8 3.5 8 8v18z" fill={r.tunic} stroke="#2B2438" strokeWidth="2.2" />
        {/* arms */}
        <g className="arm-a">
          <rect x="5.5" y="30" width="4.5" height="14" rx="2.2" fill={r.skin} stroke="#2B2438" strokeWidth="1.8" />
        </g>
        <g className="arm-b">
          <rect x="26" y="30" width="4.5" height="14" rx="2.2" fill={r.skin} stroke="#2B2438" strokeWidth="1.8" />
        </g>
        {/* head */}
        <circle cx="18" cy="15" r="9" fill={r.skin} stroke="#2B2438" strokeWidth="2.2" />
        <path d="M9 14c0.8-6.5 17.2-6.5 18 0-3-3-15-3-18 0z" fill={r.hair} stroke="none" />
        {r.isManager && (
          <path d="M8 7l3-4 3.5 3L18 2l3.5 4L25 3l3 4z" fill="#F2B84B" stroke="#2B2438" strokeWidth="1.8" strokeLinejoin="round" />
        )}
        <circle cx="14.5" cy="16" r="1.3" fill="#2B2438" />
        <circle cx="21.5" cy="16" r="1.3" fill="#2B2438" />
        <path d="M15 20c1.6 1.4 4.4 1.4 6 0" stroke="#2B2438" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      </g>
      {act === 'hammer' && (
        <g className="tool tool-hammer">
          <rect x="27" y="14" width="3.5" height="14" rx="1.6" fill="#7A4B2A" stroke="#2B2438" strokeWidth="1.6" />
          <rect x="23" y="9" width="12" height="7" rx="2.4" fill="#8C8F98" stroke="#2B2438" strokeWidth="1.8" />
        </g>
      )}
      {act === 'sword' && (
        <g className="tool tool-sword">
          <rect x="28" y="20" width="3" height="18" rx="1.5" fill="#9A6636" stroke="#2B2438" strokeWidth="1.6" />
        </g>
      )}
      {act === 'pin' && (
        <g className="tool tool-pin">
          <rect x="26" y="26" width="9" height="7" rx="1.2" fill="#FBF0DA" stroke="#2B2438" strokeWidth="1.5" />
        </g>
      )}
    </svg>
  );
}

export interface BuildingDef {
  id: string;
  label: string;
  roof: string;
  wall: string;
  sign: string;
  kind: 'hall' | 'tower' | 'forge' | 'house' | 'stall' | 'arena' | 'tavern' | 'banners';
  chimneys: number[];
}

export const BUILDINGS: BuildingDef[] = [
  { id: 'town-square', label: 'Town Hall', roof: '#C8433A', wall: '#F4E4C1', sign: 'TOWN HALL', kind: 'hall', chimneys: [30] },
  { id: 'town-crier', label: "Town Crier's Tower", roof: '#8C8F98', wall: '#B4B7BF', sign: 'TOWN CRIER', kind: 'tower', chimneys: [] },
  { id: 'forge', label: 'The Forge', roof: '#4E2F1B', wall: '#7A4B2A', sign: 'THE FORGE', kind: 'forge', chimneys: [116] },
  { id: 'guild-hall', label: 'Guild Hall', roof: '#6BAA4F', wall: '#F4E4C1', sign: 'GUILD HALL', kind: 'house', chimneys: [] },
  { id: 'quest-board', label: 'Quest Board', roof: '#E8743B', wall: '#FBF0DA', sign: 'QUEST BOARD', kind: 'stall', chimneys: [] },
  { id: 'training-arena', label: 'Training Arena', roof: '#8C8F98', wall: '#B4B7BF', sign: 'TRAINING ARENA', kind: 'arena', chimneys: [] },
  { id: 'tavern', label: 'The Tavern', roof: '#7A4B2A', wall: '#E8D3A5', sign: 'THE TAVERN', kind: 'tavern', chimneys: [20, 116] },
  { id: 'hall-of-banners', label: 'Hall of Banners', roof: '#A02F28', wall: '#F4E4C1', sign: 'HALL OF BANNERS', kind: 'banners', chimneys: [] },
];

export function BuildingSprite({ b, night, unlocked }: { b: BuildingDef; night: boolean; unlocked: boolean }) {
  const lit = night && unlocked;
  return (
    <svg width="146" height="168" viewBox="0 0 146 168" className="overflow-visible" aria-hidden>
      {/* chimney smoke handled by parent */}
      {b.chimneys.map(cx => (
        <g key={cx}>
          <rect x={cx + 6} y="6" width="14" height="22" rx="3" fill="#6B6E78" stroke="#2B2438" strokeWidth="2.4" />
        </g>
      ))}
      {/* walls */}
      <rect x="14" y="66" width="118" height="94" rx="5" fill={b.wall} stroke="#2B2438" strokeWidth="3.4" />
      <line x1="14" y1="80" x2="132" y2="80" stroke="#2B2438" strokeWidth="2.4" />
      {/* roof */}
      {b.kind === 'tower' ? (
        <path d="M73 6 138 66H8z" fill={b.roof} stroke="#2B2438" strokeWidth="3.4" strokeLinejoin="round" />
      ) : b.kind === 'arena' ? (
        <path d="M14 66c0-28 26-48 59-48s59 20 59 48z" fill={b.roof} stroke="#2B2438" strokeWidth="3.4" />
      ) : (
        <path d="M2 68 73 10l71 58z" fill={b.roof} stroke="#2B2438" strokeWidth="3.4" strokeLinejoin="round" />
      )}
      {/* tower flag */}
      {b.kind === 'tower' && (
        <>
          <rect x="69" y="-8" width="6" height="18" fill="#7A4B2A" stroke="#2B2438" strokeWidth="2" />
          <path d="M75-6h20v11l-10 4-10-4z" fill="#C8433A" stroke="#2B2438" strokeWidth="2" className="flag-wave" />
        </>
      )}
      {/* hall flags on front */}
      {b.kind === 'hall' && (
        <>
          <path d="M28 84v-16l7 4 7-4v16z" fill="#F2B84B" stroke="#2B2438" strokeWidth="2" className="flag-wave" />
          <path d="M104 84v-16l7 4 7-4v16z" fill="#F2B84B" stroke="#2B2438" strokeWidth="2" className="flag-wave" />
        </>
      )}
      {/* banners row */}
      {b.kind === 'banners' && (
        <>
          <path d="M26 86h14v12l-7 5-7-5z" fill="#C8433A" stroke="#2B2438" strokeWidth="2" className="flag-wave" />
          <path d="M50 86h14v12l-7 5-7-5z" fill="#F2B84B" stroke="#2B2438" strokeWidth="2" className="flag-wave" />
          <path d="M74 86h14v12l-7 5-7-5z" fill="#6BAA4F" stroke="#2B2438" strokeWidth="2" className="flag-wave" />
          <path d="M98 86h14v12l-7 5-7-5z" fill="#5FB2DD" stroke="#2B2438" strokeWidth="2" className="flag-wave" />
        </>
      )}
      {/* door */}
      <path d="M59 160v-26c0-7.5 6-13 14-13s14 5.5 14 13v26z" fill="#4E2F1B" stroke="#2B2438" strokeWidth="2.8" />
      <circle cx="79" cy="136" r="2" fill="#F2B84B" />
      {/* windows */}
      <rect x="24" y="94" width="22" height="20" rx="3" fill={lit ? '#F9D68A' : '#8FD3F4'} stroke="#2B2438" strokeWidth="2.6" />
      <rect x="100" y="94" width="22" height="20" rx="3" fill={lit ? '#F9D68A' : '#8FD3F4'} stroke="#2B2438" strokeWidth="2.6" />
      {/* kind props */}
      {b.kind === 'forge' && (
        <>
          <rect x="6" y="134" width="20" height="26" rx="3" fill="#4E2F1B" stroke="#2B2438" strokeWidth="2.4" />
          <rect x="120" y="140" width="18" height="18" rx="3" fill="#8C8F98" stroke="#2B2438" strokeWidth="2.4" />
        </>
      )}
      {b.kind === 'tavern' && (
        <>
          <circle cx="10" cy="150" r="9" fill="#7A4B2A" stroke="#2B2438" strokeWidth="2.4" />
          <rect x="120" y="132" width="20" height="26" rx="3" fill="#6BAA4F" stroke="#2B2438" strokeWidth="2.4" />
        </>
      )}
      {b.kind === 'stall' && (
        <>
          <rect x="8" y="108" width="130" height="6" rx="3" fill="#9A6636" stroke="#2B2438" strokeWidth="2" />
          <path d="M116 116h22v22l-11 6-11-6z" fill="#C8433A" stroke="#2B2438" strokeWidth="2" />
        </>
      )}
      {/* lantern */}
      {night && (
        <>
          <line x1="120" y1="112" x2="120" y2="122" stroke="#2B2438" strokeWidth="2.4" />
          <circle cx="120" cy="128" r="6" fill="#F9D68A" stroke="#2B2438" strokeWidth="2.2" className="lantern-glow" />
          <circle cx="120" cy="128" r="13" fill="#F9D68A" opacity="0.25" className="lantern-halo" />
        </>
      )}
      {/* sign */}
      <g>
        <rect x="27" y="144" width="92" height="17" rx="4" fill="#F4E4C1" stroke="#2B2438" strokeWidth="2.4" />
        <text x="73" y="156.5" textAnchor="middle" fontFamily="'Inter', sans-serif" fontWeight="700" fontSize="10" fill="#2B2438">
          {b.sign}
        </text>
      </g>
    </svg>
  );
}

export function PropSprite({ x, y, kind }: { x: number; y: number; kind: 'fountain' | 'bench' | 'campfire' | 'flagpole' }) {
  if (kind === 'fountain')
    return (
      <svg width="84" height="60" viewBox="0 0 84 60" style={{ position: 'absolute', left: x - 42, top: y - 52 }} aria-hidden>
        <ellipse cx="42" cy="50" rx="38" ry="10" fill="#B4B7BF" stroke="#2B2438" strokeWidth="3" />
        <ellipse cx="42" cy="46" rx="30" ry="7" fill="#8FD3F4" stroke="#2B2438" strokeWidth="2.4" />
        <rect x="38" y="22" width="8" height="24" rx="3" fill="#8C8F98" stroke="#2B2438" strokeWidth="2.4" />
        <path d="M42 22c-8-6 8-10 0-16" fill="none" stroke="#8FD3F4" strokeWidth="3.4" strokeLinecap="round" className="fountain-jet" />
      </svg>
    );
  if (kind === 'bench')
    return (
      <svg width="76" height="36" viewBox="0 0 76 36" style={{ position: 'absolute', left: x - 38, top: y - 30 }} aria-hidden>
        <rect x="4" y="8" width="68" height="8" rx="3" fill="#9A6636" stroke="#2B2438" strokeWidth="2.4" />
        <rect x="10" y="16" width="6" height="16" fill="#7A4B2A" stroke="#2B2438" strokeWidth="2" />
        <rect x="60" y="16" width="6" height="16" fill="#7A4B2A" stroke="#2B2438" strokeWidth="2" />
        <rect x="4" y="0" width="68" height="7" rx="3" fill="#9A6636" stroke="#2B2438" strokeWidth="2.4" />
      </svg>
    );
  if (kind === 'campfire')
    return (
      <svg width="60" height="46" viewBox="0 0 60 46" style={{ position: 'absolute', left: x - 30, top: y - 40 }} aria-hidden>
        <ellipse cx="30" cy="40" rx="24" ry="6" fill="#4E2F1B" stroke="#2B2438" strokeWidth="2.4" />
        <g className="fire-flicker">
          <path d="M30 36c-8-6-6-16 0-24 6 8 8 18 0 24z" fill="#E8743B" stroke="#2B2438" strokeWidth="2" />
          <path d="M30 34c-4-4-3-9 0-14 3 5 4 10 0 14z" fill="#F2B84B" />
        </g>
      </svg>
    );
  return (
    <svg width="40" height="110" viewBox="0 0 40 110" style={{ position: 'absolute', left: x - 20, top: y - 104 }} aria-hidden>
      <line x1="20" y1="10" x2="20" y2="106" stroke="#4E2F1B" strokeWidth="5" />
      <circle cx="20" cy="10" r="5" fill="#F2B84B" stroke="#2B2438" strokeWidth="2" />
      <path d="M22 14h26v16l-13 6-13-6z" fill="#C8433A" stroke="#2B2438" strokeWidth="2.4" className="flag-wave" />
    </svg>
  );
}
