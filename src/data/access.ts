import { ROOMS } from '@/data/dinig';
import type { Role } from '@/data/dinig';

/**
 * DINIG access model — ONE place that decides who can see and do what.
 *
 * HR roles have operational access; Management receives an aggregate-only view.
 * Panel permissions are explicit because executive visibility is not a superset
 * of employee-level HR workflows.
 */

export const ROLE_ORDER: Role[] = ['Employee', 'Coordinator', 'Manager', 'Management'];
export const rank = (r: Role): number => ROLE_ORDER.indexOf(r);
export const atLeast = (viewer: Role, min: Role): boolean => rank(viewer) >= rank(min);

export type RoleMeta = { label: string; short: string; scope: string; blurb: string; color: string };
export const ROLE_META: Record<Role, RoleMeta> = {
  Employee: {
    label: 'Employee',
    short: 'Employee',
    scope: 'Your own account',
    blurb: 'Views your employee file, submits confidential grievances and receives private HR updates.',
    color: '#10B981',
  },
  Coordinator: {
    label: 'HR Coordinator',
    short: 'Coordinator',
    scope: 'Your pod',
    blurb: 'Runs the day-to-day employee listening, connection and program workflows.',
    color: '#0EA5E9',
  },
  Manager: {
    label: 'HR Manager / Supervisor',
    short: 'Manager',
    scope: 'HR operations',
    blurb: 'Full HR operations, including team oversight, feedback workflows and every HR workspace.',
    color: '#8B5CF6',
  },
  Management: {
    label: 'Management',
    short: 'Management',
    scope: 'Whole organisation',
    blurb: 'Views organization-wide, aggregated outcomes without employee-level records or HR workflows.',
    color: '#B8003F',
  },
};

/* ───────────────────────── Insights panels ───────────────────────── */

export type PanelId = 'kpis' | 'trend' | 'pipeline' | 'presence' | 'attention' | 'activity' | 'teams' | 'org';

/** Roles that may see each panel; Manager is the highest operational role. */
export const PANEL_ROLES: Record<PanelId, Role[]> = {
  kpis: ['Coordinator', 'Manager', 'Management'],
  trend: ['Coordinator', 'Manager', 'Management'],
  pipeline: ['Coordinator', 'Manager'],
  presence: ['Coordinator', 'Manager'],
  attention: ['Coordinator', 'Manager'],
  activity: ['Coordinator', 'Manager'],
  teams: ['Manager'],
  org: ['Manager', 'Management'],
};
export const canSeePanel = (role: Role, panel: PanelId): boolean => PANEL_ROLES[panel].includes(role);

/* ───────────────────────── Rooms ───────────────────────── */

export const lockedRoomsFor = (role: Role): string[] => ROOMS.filter((r) => !r.roles.includes(role)).map((r) => r.id);
export const canEnterRoom = (role: Role, roomId: string): boolean => {
  const r = ROOMS.find((x) => x.id === roomId);
  return !!r && r.roles.includes(role);
};

/* ───────────────────────── Presence privacy ───────────────────────── */

export const PRIVATE_ROOM = 'private';

export type Redacted = { room: string | null; task: string; restricted: boolean };

/**
 * What `viewer` is allowed to know about `subject`.
 *  - subject is in a room the viewer cannot enter  -> room hidden, task hidden.
 *  - viewer ranks at or above the subject          -> full detail.
 *  - viewer ranks below the subject                -> status + public room only, task is generic.
 */
export function redactPresence(viewer: Role, subject: Role, room: string | null, task: string): Redacted {
  if (room && !canEnterRoom(viewer, room)) return { room: PRIVATE_ROOM, task: 'In a private room', restricted: true };
  if (atLeast(viewer, subject)) return { room, task, restricted: false };
  return { room, task: task ? 'Focused work' : '', restricted: false };
}

export const VISIBILITY_RULES: { who: string; sees: string }[] = [
  { who: 'Everyone', sees: 'Your name, team, online status and which public room you are in.' },
  { who: 'Same role or above', sees: 'Also your current task text.' },
  { who: 'Lower roles', sees: 'Only “Focused work” — never the task itself.' },
  { who: 'Anyone locked out of a room', sees: '“Private room” instead of where you are.' },
];
