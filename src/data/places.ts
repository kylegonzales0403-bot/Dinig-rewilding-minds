import type { TownPlace, StoreSnapshot } from './types';

export const places: TownPlace[] = [
  {
    id: 'town-square',
    name: 'Town Square',
    path: '/town-square',
    icon: 'landmark',
    statusLine: ctx => {
      const mine = ctx.feedback.filter(f => f.authorId === 'c1').length;
      return mine > 0 ? `${mine} scroll${mine > 1 ? 's' : ''} in your tracker` : 'Your workspace awaits';
    },
    primaryFor: ['coordinator'],
    purpose: 'Your personal HR Coordinator workspace',
  },
  {
    id: 'town-crier',
    name: "Town Crier's Tower",
    path: '/town-crier',
    icon: 'megaphone',
    statusLine: ctx => `${ctx.clarifications.filter(c => !c.replied).length} clarification requests`,
    primaryFor: ['manager', 'management'],
    purpose: 'Was the message received and understood?',
  },
  {
    id: 'forge',
    name: 'The Forge',
    path: '/forge',
    icon: 'hammer',
    statusLine: ctx => {
      const open = ctx.feedback.filter(f => ['Submitted', 'Acknowledged'].includes(f.stage)).length;
      return open > 0 ? `${open} feedback to forge` : 'All feedback forged';
    },
    primaryFor: ['coordinator', 'manager', 'management'],
    purpose: 'Turn feedback into action, step by step',
  },
  {
    id: 'guild-hall',
    name: 'Guild Hall',
    path: '/guild-hall',
    icon: 'users',
    statusLine: () => 'Belonging & connection signals',
    primaryFor: ['manager', 'management'],
    purpose: 'The social side of remote life',
  },
  {
    id: 'quest-board',
    name: 'Quest Board & Market Stalls',
    path: '/quest-board',
    icon: 'scroll',
    statusLine: ctx => `${ctx.ideas.reduce((n, i) => n + i.votes, 0)} votes across ${ctx.ideas.length} ideas`,
    primaryFor: ['manager', 'management', 'coordinator'],
    purpose: 'Plan virtual activities together',
  },
  {
    id: 'training-arena',
    name: 'Training Arena',
    path: '/training-arena',
    icon: 'swords',
    statusLine: () => 'Did programs actually work?',
    primaryFor: ['manager', 'management'],
    purpose: 'Measure engagement impact, not just attendance',
  },
  {
    id: 'tavern',
    name: 'The Tavern',
    path: '/tavern',
    icon: 'beer',
    statusLine: ctx => `${ctx.chat.length} messages on the wall`,
    primaryFor: ['coordinator'],
    purpose: 'Cozy space for kwentuhan & connection',
  },
  {
    id: 'hall-of-banners',
    name: 'Hall of Banners',
    path: '/hall-of-banners',
    icon: 'flag',
    statusLine: ctx => `${ctx.banners.length} banners raised`,
    primaryFor: ['coordinator'],
    purpose: 'You said, we did — voice impact board',
  },
];

export function placeStatus(place: TownPlace, ctx: StoreSnapshot): string {
  return place.statusLine(ctx);
}
