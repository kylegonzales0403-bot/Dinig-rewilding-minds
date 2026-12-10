import { useEffect, useState } from 'react';

export type Role = 'Employee' | 'Coordinator' | 'Manager' | 'Management';
export const isRole = (value: unknown): value is Role =>
  value === 'Employee' || value === 'Coordinator' || value === 'Manager' || value === 'Management';
export type Coord = { id: string; name: string; role: string; emoji: string; color: string; team: string; teamColor: string };
export type Scroll = { id: number; type: string; text: string; stage: number; anon: boolean; rating?: number };
export type Idea = { id: number; t: string; votes: number; mine?: boolean; status: 'Proposed' | 'Approved' | 'Scheduled' | 'Done' };
export type Kudo = { id: number; to: string; n: number; msg: string };
export type DashboardEvent = { id: number; t: string; date: string; host: string; budget: string };
export type Room = { id: string; name: string; title: string; emoji: string; step: string; roles: Role[] };

export const BRAND = { maroon: '#5E0020', crimson: '#B8003F', mauve: '#BE6683', orange: '#F2A93B', sky: '#A85A3C', sun: '#BEB02E', cream: '#FFF6EE', ink: '#2B2B33' };
export const initials = (name: string): string =>
  name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('');
export const ME = 'alaisa';

const mk = (id: string, name: string, emoji: string, color: string, team: string, teamColor: string): Coord => ({
  id, name, role: 'HR Coordinator', emoji, color, team, teamColor,
});
export const COORDS: Coord[] = [
  mk('alaisa', 'Alaisa Guillena', '👩‍💻', '#E8503A', 'Onboarding', '#00A86B'),
  mk('kyle', 'Kyle Aaron Gonzales', '🧑‍🎨', '#7B93D9', 'Culture', '#B8003F'),
  mk('mark', 'Mark Christian Mineque', '🧑‍💼', '#F2A93B', 'Payroll Support', '#579BFC'),
  mk('benedict', 'John Benedict Lenesis', '👩‍🔧', '#EC4899', 'Recruitment', '#E08A00'),
  mk('kate', 'Kate Carange', '🧑‍🏫', '#10B981', 'Onboarding', '#00A86B'),
  mk('alliah', 'Alliah Daguplo', '👩‍🎤', '#8B5CF6', 'Culture', '#B8003F'),
  mk('grace', 'Grace Revamonte', '🧑‍🚀', '#14B8A6', 'Payroll Support', '#579BFC'),
  mk('uziah', 'Uziah Bagsik', '👩‍💼', '#F59E0B', 'Recruitment', '#E08A00'),
  mk('love', 'Key Love Aranggo', '👩‍🔬', '#3B82F6', 'Onboarding', '#00A86B'),
];

const HR: Role[] = ['Coordinator', 'Manager'];
const MANAGERS: Role[] = ['Manager'];
export const ROOMS: Room[] = [
  { id: 'central', name: 'Central Open Space', title: 'HR Operations Dashboard', emoji: '🏢', step: 'TINIG', roles: HR },
  { id: 'announce', name: 'Announcement Studio', title: 'Communication Effectiveness', emoji: '📢', step: 'DINIG', roles: MANAGERS },
  { id: 'desk', name: 'Dinig Desk', title: 'Feedback-to-Action', emoji: '🛎️', step: 'TUGON', roles: HR },
  { id: 'pulse', name: 'Pulse Lab', title: 'Remote Engagement', emoji: '💓', step: 'UNLAD', roles: MANAGERS },
  { id: 'plan', name: 'Planning Room', title: 'Engagement Program Planner', emoji: '🗓️', step: 'BUKLOD', roles: HR },
  { id: 'impact', name: 'Impact Lab', title: 'Engagement Impact', emoji: '📈', step: 'SURI', roles: MANAGERS },
  { id: 'lounge', name: 'Kapihan Lounge', title: 'Remote Social Connection Hub', emoji: '☕', step: 'BUKLOD', roles: HR },
  { id: 'wall', name: 'Wall of Voices', title: 'Employee Voice Impact Board', emoji: '🗣️', step: 'UNLAD', roles: HR },
];

export const CYCLE = [
  { k: 'TINIG', en: 'Express', d: 'Employees communicate ideas, concerns, interests and experiences.', room: 'desk' },
  { k: 'DINIG', en: 'Listen', d: 'HR gathers, acknowledges and evaluates employee responses.', room: 'announce' },
  { k: 'TUGON', en: 'Respond', d: 'HR provides feedback, clarification and proposed solutions.', room: 'desk' },
  { k: 'BUKLOD', en: 'Engage', d: 'HR develops activities and initiatives based on employee needs.', room: 'plan' },
  { k: 'SURI', en: 'Evaluate', d: 'Employees evaluate the effectiveness of HR initiatives.', room: 'impact' },
  { k: 'UNLAD', en: 'Improve', d: 'HR uses results to improve future programs and communication.', room: 'pulse' },
];

export const STAGES = ['Submitted', 'Acknowledged', 'Response sent', 'In progress', 'Evaluated', 'Resolved'];
export const SCROLLS0: Scroll[] = [
  { id: 1, type: 'Suggestion', text: 'Lack of virtual employee activities', stage: 3, anon: false },
  { id: 2, type: 'Concern', text: 'Unclear schedule change notice', stage: 1, anon: true },
  { id: 3, type: 'Appreciation', text: 'Thank you for the clear leave guide', stage: 5, anon: false },
];
export const IDEAS0: Idea[] = [
  { id: 1, t: 'Virtual Kape Break', votes: 14, status: 'Approved' },
  { id: 2, t: 'Paint-and-Sip', votes: 9, status: 'Proposed' },
  { id: 3, t: 'Tagalog Trivia Night', votes: 12, status: 'Proposed' },
  { id: 4, t: 'Wellness Wednesday', votes: 7, status: 'Proposed' },
];
export const KUDOS0: Kudo[] = [{ id: 1, to: 'Aly', n: 20, msg: 'Salamat sa mabilis na sagot sa clarification!' }];

export function useLocal<T>(key: string, init: T): [T, (v: T | ((p: T) => T)) => void] {
  const [v, setV] = useState<T>(() => {
    try { const s = localStorage.getItem(key); return s ? (JSON.parse(s) as T) : init; } catch { return init; }
  });
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* storage unavailable */ } }, [key, v]);
  return [v, setV];
}
