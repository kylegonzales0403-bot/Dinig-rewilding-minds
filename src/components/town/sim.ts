// Town simulation: waypoint graph + requestAnimationFrame game loop.
// Character positions live in refs and are written straight to the DOM each
// frame, so React never re-renders for movement.

import { useEffect, useMemo, useRef } from 'react';

export const SCENE_W = 1280;
export const SCENE_H = 720;
export const BUILDING_W = 146;
export const BUILDING_STEP = 158;
export const HALL_IDX = 0;
export const DOOR_Y = 648;
export const STREET_Y = 672;

export const buildingX = (i: number) => 12 + i * BUILDING_STEP;
export const doorX = (i: number) => buildingX(i) + BUILDING_W / 2;

export type ActKind =
  | ''
  | 'hammer'
  | 'campfire'
  | 'pin'
  | 'look'
  | 'bell'
  | 'sword'
  | 'enter'
  | 'wave'
  | 'chat'
  | 'respond';

export interface SimPoint {
  x: number;
  y: number;
}

// Waypoint graph -----------------------------------------------------------

interface GNode {
  p: SimPoint;
  edges: number[];
  label: string;
  kind: ActKind;
}

const nodes: GNode[] = [];
const addNode = (p: SimPoint, label: string, kind: ActKind): number => {
  nodes.push({ p, edges: [], label, kind });
  return nodes.length - 1;
};
const link = (a: number, b: number) => {
  nodes[a].edges.push(b);
  nodes[b].edges.push(a);
};

export const DOOR_ACT: ActKind[] = ['wave', 'bell', 'hammer', 'enter', 'pin', 'sword', 'campfire', 'look'];
const PLACE_LABELS = [
  'the Town Hall',
  "the Town Crier's Tower",
  'the Forge',
  'the Guild Hall',
  'the Quest Board',
  'the Training Arena',
  'the Tavern',
  'the Hall of Banners',
];

const doorNodes: number[] = [];
const streetNodes: number[] = [];
for (let i = 0; i < 8; i++) doorNodes.push(addNode({ x: doorX(i), y: DOOR_Y }, PLACE_LABELS[i], DOOR_ACT[i]));
for (let i = 0; i < 8; i++) streetNodes.push(addNode({ x: doorX(i), y: STREET_Y }, PLACE_LABELS[i], ''));
for (let i = 0; i < 8; i++) {
  link(doorNodes[i], streetNodes[i]);
  if (i > 0) link(streetNodes[i], streetNodes[i - 1]);
}

const FOUNTAIN = addNode({ x: 300, y: 692 }, 'the fountain', 'wave');
const BENCH = addNode({ x: 700, y: 694 }, 'the bench', 'wave');
const CAMPFIRE = addNode({ x: 1002, y: 696 }, 'the campfire', 'campfire');
const FLAGPOLE = addNode({ x: 1160, y: 692 }, 'the flag pole', 'look');
link(FOUNTAIN, streetNodes[1]);
link(FOUNTAIN, streetNodes[2]);
link(BENCH, streetNodes[4]);
link(BENCH, streetNodes[5]);
link(CAMPFIRE, streetNodes[6]);
link(FLAGPOLE, streetNodes[7]);

const nearestNode = (p: SimPoint): number => {
  let best = 0;
  let bd = Infinity;
  nodes.forEach((n, i) => {
    const d = (n.p.x - p.x) ** 2 + (n.p.y - p.y) ** 2;
    if (d < bd) {
      bd = d;
      best = i;
    }
  });
  return best;
};

function findPath(from: SimPoint, targetNode: number): SimPoint[] {
  const start = nearestNode(from);
  const prev = new Array<number>(nodes.length).fill(-1);
  const seen = new Array<boolean>(nodes.length).fill(false);
  const q = [start];
  seen[start] = true;
  while (q.length) {
    const u = q.shift()!;
    if (u === targetNode) break;
    for (const v of nodes[u].edges) {
      if (!seen[v]) {
        seen[v] = true;
        prev[v] = u;
        q.push(v);
      }
    }
  }
  const path: SimPoint[] = [];
  let cur = targetNode;
  while (cur !== -1 && cur !== start) {
    path.unshift(nodes[cur].p);
    cur = prev[cur];
  }
  return path;
}

// Roster -------------------------------------------------------------------

export interface RosterEntry {
  name: string;
  tunic: string;
  skin: string;
  hair: string;
  isManager?: boolean;
}

export const ROSTER: RosterEntry[] = [
  { name: 'Mika', tunic: '#E8743B', skin: '#F0B58A', hair: '#2B2438' },
  { name: 'Aly', tunic: '#C8433A', skin: '#E8A06B', hair: '#4E2F1B' },
  { name: 'Jon', tunic: '#6BAA4F', skin: '#C98A5B', hair: '#1E1A26' },
  { name: 'Trixie', tunic: '#5FB2DD', skin: '#F0B58A', hair: '#5C3A21' },
  { name: 'Paolo', tunic: '#F2B84B', skin: '#D99A64', hair: '#2B2438' },
  { name: 'Bea', tunic: '#D97B8C', skin: '#E8A06B', hair: '#1E1A26' },
  { name: 'Migs', tunic: '#4F8539', skin: '#C98A5B', hair: '#3A2A4D' },
  { name: 'Lea', tunic: '#8CC46E', skin: '#F0B58A', hair: '#7A4B2A' },
  { name: 'Chef Rina', tunic: '#7A4B2A', skin: '#E8A06B', hair: '#3A2A4D', isManager: true },
];

export const MANAGER_I = 8;
export const MANAGER_HOME: SimPoint = { x: doorX(0) + 42, y: DOOR_Y + 2 };
export const HALL_DOOR: SimPoint = { x: doorX(0), y: DOOR_Y };

export const CHAT_LINES = [
  'Kape later?',
  'Ano update sa feedback ko?',
  'Game night Friday!',
  'Kumusta ka na?',
  'Kitakits sa Tavern!',
  'Nakita mo ba ang bagong banner?',
  'Ang ganda ng Kapihan kagabi!',
  'Bes, tulungan mo ako sa trivia',
];

const actLabels: Record<ActKind, string> = {
  '': 'around town',
  hammer: 'hammering at the Forge',
  campfire: 'warming up by the campfire',
  pin: 'pinning a note on the Quest Board',
  look: 'admiring the banners',
  bell: 'ringing the tower bell',
  sword: 'practicing with the wooden sword',
  enter: 'visiting the Guild Hall',
  wave: 'enjoying the town square',
  chat: 'chatting with a teammate',
  respond: 'delivering a response scroll',
};

// Simulation ---------------------------------------------------------------

interface Char {
  r: RosterEntry;
  x: number;
  y: number;
  dir: 1 | -1;
  mode: 'idle' | 'walk' | 'act';
  path: SimPoint[];
  act: ActKind;
  timer: number;
  jumpT: number;
}

export interface SimApi {
  sendCharTo(i: number, target: SimPoint, act: ActKind, onArrive?: () => void): void;
  posOf(i: number): SimPoint;
  jump(i: number): void;
}

export interface SimOpts {
  paused: boolean;
  speed: number;
  reduced: boolean;
  onStatus: (i: number, text: string) => void;
  onAct: (i: number, a: ActKind) => void;
  onChat: (i: number, j: number) => void;
}

const SPEED = 78; // px per second at 1x

export function useTownSimulation(opts: SimOpts) {
  const charsRef = useRef<Char[]>([]);
  const elsRef = useRef<(HTMLDivElement | null)[]>([]);
  const arriveCbs = useRef<(undefined | (() => void))[]>([]);
  const optsRef = useRef(opts);
  optsRef.current = opts;

  if (charsRef.current.length === 0) {
    charsRef.current = ROSTER.map((r, i) => {
      if (r.isManager) {
        return { r, x: MANAGER_HOME.x, y: MANAGER_HOME.y, dir: 1 as const, mode: 'idle' as const, path: [], act: '' as ActKind, timer: 1e9, jumpT: 0 };
      }
      const p = nodes[doorNodes[i]].p;
      return { r, x: p.x, y: p.y, dir: 1 as const, mode: 'idle' as const, path: [] as SimPoint[], act: '' as ActKind, timer: 0.3 + i * 0.5, jumpT: 0 };
    });
    // Five villagers start already walking so the street is alive on load.
    for (let k = 0; k < 5; k++) {
      const c = charsRef.current[k];
      const dest = doorNodes[(k + 3) % 8];
      c.path = findPath({ x: c.x, y: c.y }, dest);
      c.act = nodes[dest].kind;
      c.mode = 'walk';
    }
  }

  useEffect(() => {
    const sync = () => {
      charsRef.current.forEach((c, i) => {
        const el = elsRef.current[i];
        if (!el) return;
        el.style.transform = `translate(${c.x - 18}px, ${c.y - 64}px) scaleX(${c.dir})`;
        el.style.zIndex = String(Math.round(c.y));
        el.classList.toggle('walking', c.mode === 'walk');
        el.classList.toggle('jumping', c.jumpT > 0);
        el.style.opacity =
          c.mode === 'act' && c.act === 'enter'
            ? String(Math.max(0.15, Math.min(1, Math.abs(c.timer - 1.75) / 1.75)))
            : '1';
      });
    };

    if (opts.reduced) {
      sync();
      return;
    }

    const moveChar = (c: Char, dt: number, i: number) => {
      let dist = SPEED * dt;
      while (dist > 0 && c.path.length > 0) {
        const t = c.path[0];
        const dx = t.x - c.x;
        const dy = t.y - c.y;
        const d = Math.hypot(dx, dy);
        if (d <= dist) {
          c.x = t.x;
          c.y = t.y;
          dist -= d;
          c.path.shift();
        } else {
          c.x += (dx / d) * dist;
          c.y += (dy / d) * dist;
          if (Math.abs(dx) > 2) c.dir = dx > 0 ? 1 : -1;
          dist = 0;
        }
      }
      if (c.path.length === 0) {
        c.mode = 'act';
        c.timer = 2 + Math.random() * 3;
        optsRef.current.onAct(i, c.act);
        optsRef.current.onStatus(i, `${c.r.name} is ${actLabels[c.act]}`);
        const cb = arriveCbs.current[i];
        arriveCbs.current[i] = undefined;
        cb?.();
      }
    };

    const pickDest = (i: number) => {
      const c = charsRef.current[i];
      const from = nearestNode({ x: c.x, y: c.y });
      const candidates = nodes.map((n, idx) => ({ n, idx })).filter(({ n, idx }) => n.kind !== '' && idx !== from);
      const pick = candidates[Math.floor(Math.random() * candidates.length)];
      c.path = findPath({ x: c.x, y: c.y }, pick.idx);
      c.act = pick.n.kind;
      c.mode = 'walk';
      optsRef.current.onStatus(i, `${c.r.name} is heading to ${pick.n.label}`);
    };

    const maybeChat = () => {
      const chars = charsRef.current;
      for (let i = 0; i < 8; i++) {
        for (let j = i + 1; j < 8; j++) {
          const a = chars[i];
          const b = chars[j];
          if (a.mode === 'idle' && b.mode === 'idle') {
            const d = Math.hypot(a.x - b.x, a.y - b.y);
            if (d < 90 && Math.random() < 0.5) {
              a.mode = 'act';
              a.act = 'chat';
              a.timer = 4;
              b.mode = 'act';
              b.act = 'chat';
              b.timer = 4;
              optsRef.current.onChat(i, j);
              optsRef.current.onAct(i, 'chat');
              optsRef.current.onAct(j, 'chat');
              optsRef.current.onStatus(i, `${a.r.name} is chatting with ${b.r.name}`);
              optsRef.current.onStatus(j, `${b.r.name} is chatting with ${a.r.name}`);
              return;
            }
          }
        }
      }
    };

    let raf = 0;
    let last = performance.now();
    let chatT = 3;

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const o = optsRef.current;
      let dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!o.paused) {
        dt *= o.speed;
        charsRef.current.forEach((c, i) => {
          if (c.jumpT > 0) c.jumpT = Math.max(0, c.jumpT - dt);
          if (c.r.isManager) {
            // The manager only walks when delivering a response.
            if (c.mode === 'walk') moveChar(c, dt, i);
            return;
          }
          if (c.mode === 'idle') {
            c.timer -= dt;
            if (c.timer <= 0) pickDest(i);
          } else if (c.mode === 'walk') {
            moveChar(c, dt, i);
          } else {
            c.timer -= dt;
            if (c.timer <= 0) {
              c.mode = 'idle';
              c.timer = 3 + Math.random() * 5;
              o.onAct(i, '');
              o.onStatus(i, `${c.r.name} is strolling around`);
            }
          }
        });
        chatT -= dt;
        if (chatT <= 0) {
          chatT = 2.5 + Math.random() * 2;
          maybeChat();
        }
      }
      sync();
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [opts.reduced]);

  const api = useMemo<SimApi>(
    () => ({
      sendCharTo(i, target, act, onArrive) {
        const c = charsRef.current[i];
        if (!c) return;
        const targetNode = nearestNode(target);
        c.path = findPath({ x: c.x, y: c.y }, targetNode);
        c.path.push(nodes[targetNode].p);
        c.act = act;
        c.mode = 'walk';
        arriveCbs.current[i] = onArrive;
        optsRef.current.onStatus(i, `${c.r.name} is heading to ${actLabels[act]}`);
        optsRef.current.onAct(i, '');
      },
      posOf: i => ({ x: charsRef.current[i].x, y: charsRef.current[i].y }),
      jump(i) {
        const c = charsRef.current[i];
        if (c) c.jumpT = 0.7;
      },
    }),
    []
  );

  return { api, elsRef, roster: ROSTER };
}
