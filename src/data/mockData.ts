import type {
  Announcement,
  Banner,
  ChatMessage,
  ClarificationRequest,
  Community,
  ConnectionNode,
  Coordinator,
  CrierEvent,
  EngagementScores,
  FeedbackScroll,
  Idea,
  InProgress,
  ProgramResult,
  Shoutout,
} from './types';

export const CURRENT_USER_ID = 'c1';

export const coordinators: Coordinator[] = [
  { id: 'c1', name: 'Aly', role: 'coordinator', team: 'People Ops', tenure: '1–2 yrs', timezone: 'PHT (GMT+8)', color: '#E8743B', skin: '#F0B58A', hair: '#2B2438', online: true },
  { id: 'c2', name: 'Mika', role: 'coordinator', team: 'People Ops', tenure: '2–4 yrs', timezone: 'PHT (GMT+8)', color: '#F2B84B', skin: '#E8A06B', hair: '#4E2F1B', online: true },
  { id: 'c3', name: 'Jomar', role: 'coordinator', team: 'Field Ops', tenure: '4+ yrs', timezone: 'PHT (GMT+8)', color: '#6BAA4F', skin: '#C98A5B', hair: '#1E1A26', online: true },
  { id: 'c4', name: 'Rhea', role: 'coordinator', team: 'Programs', tenure: '1–2 yrs', timezone: 'PHT (GMT+8)', color: '#C8433A', skin: '#F0B58A', hair: '#5C3A21', online: false },
  { id: 'c5', name: 'Dino', role: 'coordinator', team: 'Field Ops', tenure: '2–4 yrs', timezone: 'PHT (GMT+8)', color: '#8FD3F4', skin: '#D99A64', hair: '#2B2438', online: true },
  { id: 'c6', name: 'Chef Rina', role: 'management', team: 'Management', tenure: '4+ yrs', timezone: 'PHT (GMT+8)', color: '#7A4B2A', skin: '#E8A06B', hair: '#3A2A4D', online: true },
  { id: 'c7', name: 'Sup. Lorna', role: 'manager', team: 'People Ops', tenure: '4+ yrs', timezone: 'PHT (GMT+8)', color: '#8C8F98', skin: '#C98A5B', hair: '#1E1A26', online: false },
];

export const currentUser: Coordinator = coordinators[0];

export const seedFeedback: FeedbackScroll[] = [
  {
    id: 'f1',
    authorId: 'c2',
    authorName: 'Mika',
    type: 'concern',
    anonymous: false,
    title: 'Please add virtual activities beyond work',
    body: 'Most of our online events are about work topics. Can we have things that are just for fun and connection?',
    stage: 'Implemented',
    response: 'Great point! We are adding non-work activities starting this quarter.',
    actionOwner: 'Chef Rina',
    dueDate: '2025-11-15',
    submittedAt: '2025-10-28',
  },
  {
    id: 'f2',
    authorId: 'c3',
    authorName: 'Jomar',
    type: 'suggestion',
    anonymous: false,
    title: 'A feedback form is only useful if it is not ignored',
    body: 'We fill out surveys but nothing visibly changes. Can every survey come with a "you said, we did" summary?',
    stage: 'Verified',
    response: 'Agreed. We are building a public Voice Impact Board for exactly this.',
    actionOwner: 'Sup. Lorna',
    dueDate: '2025-11-30',
    outcomeRating: 'up',
    submittedAt: '2025-11-02',
  },
  {
    id: 'f3',
    authorId: 'c4',
    authorName: 'Anonymous',
    type: 'opinion',
    anonymous: true,
    title: 'Meeting times favor one timezone',
    body: 'Some sessions land late in the evening for folks outside Metro Manila. Could key meetings rotate?',
    stage: 'Action Plan',
    response: 'We will review the meeting rotation policy.',
    actionOwner: 'Sup. Lorna',
    dueDate: '2025-12-10',
    submittedAt: '2025-11-10',
  },
  {
    id: 'f4',
    authorId: 'c5',
    authorName: 'Dino',
    type: 'appreciation',
    anonymous: false,
    title: 'Salamat for the check-in calls',
    body: 'The monthly one-on-ones make me feel seen even from far away. Keep them coming!',
    stage: 'Acknowledged',
    submittedAt: '2025-11-18',
  },
  {
    id: 'f5',
    authorId: 'c1',
    authorName: 'Aly',
    type: 'suggestion',
    anonymous: false,
    title: 'Tagalog-first announcements for field teams',
    body: 'Field teams respond faster to Tagalog posts. Can we publish both versions?',
    stage: 'Response Given',
    response: 'Yes — starting next sprint, announcements go out bilingual.',
    submittedAt: '2025-11-20',
  },
  {
    id: 'f6',
    authorId: 'c2',
    authorName: 'Mika',
    type: 'concern',
    anonymous: false,
    title: 'Too many overlapping deadlines this month',
    body: 'Three reports are due the same week. It is affecting focus and rest.',
    stage: 'Submitted',
    submittedAt: '2025-11-24',
  },
];

export const seedActivities = [
  {
    id: 'a1',
    title: 'Virtual Kapihan Night',
    description: 'Coffee-house style hangout with open mic and kwentuhan. Bring your favorite mug!',
    date: '2025-12-05',
    time: '8:00 PM',
    host: 'Mika',
    platform: 'Google Meet',
    status: 'Scheduled' as const,
  },
  {
    id: 'a2',
    title: 'Wellness Wednesday: Stretch & Breathe',
    description: '30-minute guided stretching for desk-bound days. No equipment needed.',
    date: '2025-12-10',
    time: '4:00 PM',
    host: 'Rhea',
    platform: 'Zoom',
    status: 'Scheduled' as const,
  },
  {
    id: 'a3',
    title: 'Tagalog Trivia Night',
    description: 'Teams battle over Pinoy pop culture, history, and food trivia.',
    date: '2025-12-18',
    time: '7:30 PM',
    host: 'Jomar',
    platform: 'Gatheround',
    status: 'Approved' as const,
  },
  {
    id: 'a4',
    title: 'Monthly Birthday Celebration',
    description: 'November celebrants pick the game; we bring the virtual cake.',
    date: '2025-11-28',
    time: '3:00 PM',
    host: 'Aly',
    platform: 'Zoom',
    status: 'Done' as const,
  },
];

export const seedIdeas: Idea[] = [
  { id: 'i1', title: 'Virtual Kape Break', description: 'Random 15-min coffee pairs every week.', proposedBy: 'Aly', votes: 14, voted: false, category: 'Connection' },
  { id: 'i2', title: 'Online Paint-and-Sip', description: 'Guided painting session with a local artist.', proposedBy: 'Rhea', votes: 9, voted: false, category: 'Creative' },
  { id: 'i3', title: 'Tagalog Trivia Night', description: 'Pinoy pop culture teams battle.', proposedBy: 'Jomar', votes: 12, voted: false, category: 'Games' },
  { id: 'i4', title: 'Wellness Wednesday', description: 'Short stretch and breathing breaks midweek.', proposedBy: 'Mika', votes: 8, voted: false, category: 'Wellness' },
  { id: 'i5', title: 'K-drama Interest Community', description: 'Weekly episode watch-along and reactions thread.', proposedBy: 'Dino', votes: 7, voted: false, category: 'Community' },
  { id: 'i6', title: 'Virtual Ganap Fridays', description: 'End-of-week salu-salo with games and shoutouts.', proposedBy: 'Aly', votes: 11, voted: false, category: 'Ritual' },
  { id: 'i7', title: 'Plantita & Plantito Exchange', description: 'Swap cuttings and care tips.', proposedBy: 'Mika', votes: 5, voted: false, category: 'Community' },
  { id: 'i8', title: 'Monthly Birthday Celebration', description: 'Virtual cake, games, and celebrant picks.', proposedBy: 'Rhea', votes: 10, voted: false, category: 'Ritual' },
];

export const pulseSurveyQuestions = [
  { id: 'q1', question: 'How connected do you feel to the team this week?', scale: ['Very disconnected', 'A little', 'Neutral', 'Connected', 'Very connected'] },
  { id: 'q2', question: 'Did anyone make your work lighter this week?', scale: ['No one', 'Rarely', 'Sometimes', 'Often', 'Every day'] },
  { id: 'q3', question: 'How supported do you feel by management right now?', scale: ['Not at all', 'Barely', 'Neutral', 'Supported', 'Very supported'] },
];

export const announcements: Announcement[] = [
  { id: 'an1', title: 'New remote work guidelines v2.1', topic: 'Policy', sentAt: '2025-11-14', delivered: 42, opened: 38, acknowledged: 30, understood: 19, clarification: 11, avgHoursToAck: 5.2 },
  { id: 'an2', title: 'Holiday schedule & filing deadlines', topic: 'Admin', sentAt: '2025-11-18', delivered: 42, opened: 40, acknowledged: 36, understood: 33, clarification: 3, avgHoursToAck: 2.1 },
  { id: 'an3', title: 'Updated claims & reimbursement process', topic: 'Finance', sentAt: '2025-11-21', delivered: 42, opened: 31, acknowledged: 18, understood: 10, clarification: 8, avgHoursToAck: 14.6 },
  { id: 'an4', title: 'December virtual activities lineup', topic: 'Engagement', sentAt: '2025-11-25', delivered: 42, opened: 39, acknowledged: 34, understood: 31, clarification: 3, avgHoursToAck: 3.4 },
];

export const seedClarifications: ClarificationRequest[] = [
  { id: 'cr1', announcementId: 'an3', fromName: 'Dino', message: 'Which receipts count for the new process — official or scanned copies?', replied: false },
  { id: 'cr2', announcementId: 'an3', fromName: 'Anonymous', message: 'Does the deadline change apply to November claims too?', replied: false },
  { id: 'cr3', announcementId: 'an1', fromName: 'Jomar', message: 'Is the core-hours rule per day or per week?', replied: true, reply: 'Per day — 4 overlapping hours between 10 AM and 4 PM PHT. Updated the doc, section 3.' },
];

export const ackHeatmap: { team: string; day: string; rate: number }[] = [];
const teams = ['People Ops', 'Field Ops', 'Programs', 'Finance'];
const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
teams.forEach((team, ti) =>
  days.forEach((day, di) => {
    ackHeatmap.push({ team, day, rate: 62 + ((ti * 7 + di * 11) % 34) });
  })
);

export const engagementTrend: ({ week: string } & EngagementScores)[] = Array.from({ length: 12 }, (_, i) => {
  const w = i + 1;
  const dip = w >= 5 && w <= 7 ? 8 : 0;
  return {
    week: `W${w}`,
    belonging: 72 - dip + (i % 3) * 2,
    socialInteraction: 60 + dip + (i % 4) * 3,
    participation: 66 + (i % 5) * 2,
    recognition: 58 + (i % 3) * 4,
    managementSupport: 70 - dip + (i % 2) * 3,
  };
});

export const engagementNow: EngagementScores = {
  belonging: 74,
  socialInteraction: 63,
  participation: 70,
  recognition: 62,
  managementSupport: 71,
};

export const seedConnections: ConnectionNode[] = [
  { id: 'n1', name: 'Aly', team: 'People Ops', connections: ['n2', 'n3', 'n5'], dim: false },
  { id: 'n2', name: 'Mika', team: 'People Ops', connections: ['n1', 'n4'], dim: false },
  { id: 'n3', name: 'Jomar', team: 'Field Ops', connections: ['n1', 'n6'], dim: false },
  { id: 'n4', name: 'Rhea', team: 'Programs', connections: ['n2'], dim: true },
  { id: 'n5', name: 'Dino', team: 'Field Ops', connections: ['n1'], dim: true },
  { id: 'n6', name: 'Lorna', team: 'People Ops', connections: ['n3'], dim: false },
];

export const programResults: ProgramResult[] = [
  {
    id: 'p1', activity: 'Virtual Kapihan Night', date: 'Oct 2025', attendance: 78, attendees: 33, invited: 42,
    satisfaction: 4.6, engagementBefore: 64, engagementAfter: 73, socialBefore: 58, socialAfter: 69,
    belongingBefore: 66, belongingAfter: 72, verdict: 'Continue',
    reasoning: 'Strong attendance and gains across all three scores. Keep the monthly cadence.',
  },
  {
    id: 'p2', activity: 'Online Paint-and-Sip', date: 'Sep 2025', attendance: 43, attendees: 18, invited: 42,
    satisfaction: 3.9, engagementBefore: 62, engagementAfter: 65, socialBefore: 55, socialAfter: 60,
    belongingBefore: 63, belongingAfter: 64, verdict: 'Improve',
    reasoning: 'Liked by attendees but reach was low. Try a weekend slot and a simpler craft.',
  },
  {
    id: 'p3', activity: 'Quarterly All-Hands Webinar', date: 'Aug 2025', attendance: 88, attendees: 37, invited: 42,
    satisfaction: 2.8, engagementBefore: 61, engagementAfter: 60, socialBefore: 54, socialAfter: 53,
    belongingBefore: 62, belongingAfter: 61, verdict: 'Replace',
    reasoning: 'High attendance but flat-to-negative scores. Replace with interactive small-group formats.',
  },
  {
    id: 'p4', activity: 'Wellness Wednesday Pilot', date: 'Nov 2025', attendance: 62, attendees: 26, invited: 42,
    satisfaction: 4.2, engagementBefore: 63, engagementAfter: 68, socialBefore: 57, socialAfter: 63,
    belongingBefore: 64, belongingAfter: 68, verdict: 'Continue',
    reasoning: 'Consistent modest gains at low cost. Extend the pilot to a full quarter.',
  },
];

export const seedBanners: Banner[] = [
  {
    id: 'b1',
    youSaid: 'Most of our online events are about work. Can we have fun ones?',
    managementResponded: 'Agreed — engagement is not another meeting.',
    whatWeDid: 'Launched non-work activity line: Kape Breaks, Trivia Night, Paint-and-Sip.',
    date: 'Nov 15, 2025',
    impact: '31 of 42 coordinators joined at least one non-work event in the first month.',
    thanks: 24,
    thanked: false,
  },
  {
    id: 'b2',
    youSaid: 'A feedback form is only useful if it is not ignored.',
    managementResponded: 'Fair. Every survey now gets a public response.',
    whatWeDid: 'Built this Voice Impact Board and the Forge response pipeline.',
    date: 'Nov 30, 2025',
    impact: '100% of feedback now receives a response within 7 days (was 41%).',
    thanks: 31,
    thanked: false,
  },
  {
    id: 'b3',
    youSaid: 'Field teams respond faster to Tagalog announcements.',
    managementResponded: 'We will meet people in their language.',
    whatWeDid: 'All announcements are now published in English and Filipino.',
    date: 'Nov 22, 2025',
    impact: 'Acknowledgement time for field teams dropped from 19h to 6h.',
    thanks: 18,
    thanked: false,
  },
];

export const seedInProgress: InProgress[] = [
  { id: 'ip1', title: 'Rotate key meeting times across timezones', status: 'Policy draft under review', expected: 'Dec 15, 2025' },
  { id: 'ip2', title: 'Interest communities with small budgets', status: 'Budget approved, rollout next quarter', expected: 'Jan 2026' },
  { id: 'ip3', title: 'Load-balance reporting deadlines', status: 'Calendar audit in progress', expected: 'Dec 10, 2025' },
];

export const seedChat: ChatMessage[] = [
  { id: 'm1', author: 'Mika', avatarColor: '#F2B84B', text: 'Kape tayo later? Need a break from reports ☕', time: '2:14 PM', reactions: { '☕': 3, '😄': 1 } },
  { id: 'm2', author: 'Dino', avatarColor: '#8FD3F4', text: 'Count me in! Also, my monstera finally grew a new leaf 🌱', time: '2:16 PM', reactions: { '🌱': 5 } },
  { id: 'm3', author: 'Rhea', avatarColor: '#C8433A', text: 'Trivia night team, who is joining? We need a comeback after last place 😅', time: '2:20 PM', reactions: { '😂': 4, '✋': 2 } },
];

export const kapeStarters = [
  'Best meal you have cooked (or ordered) this week?',
  'What is a small thing that made you smile recently?',
  'If your week were a weather forecast, what would it be?',
  'Any song stuck in your head right now?',
  'What is one thing on your desk you can see right now?',
];

export const seedShoutouts: Shoutout[] = [
  { id: 's1', from: 'Aly', to: 'Mika', color: '#F2B84B', message: 'Covered my reports while I was sick. Salamat, ikaw ang tunay na bayani!' },
  { id: 's2', from: 'Jomar', to: 'Dino', color: '#8FD3F4', message: 'Fixed the field app bug in one evening. Legend.' },
  { id: 's3', from: 'Rhea', to: 'Lorna', color: '#8C8F98', message: 'Thank you for listening to the timezone concern and actually acting on it.' },
];

export const seedCommunities: Community[] = [
  { id: 'cm1', name: 'Book Club', icon: 'book', members: 9, joined: true, blurb: 'One book a month, zero pressure.' },
  { id: 'cm2', name: 'K-drama Fans', icon: 'tv', members: 12, joined: false, blurb: 'Weekly episode reactions, spoiler-safe.' },
  { id: 'cm3', name: 'Plantita & Plantito', icon: 'sprout', members: 7, joined: true, blurb: 'Cuttings, care tips, and plant rescues.' },
  { id: 'cm4', name: 'Runners Guild', icon: 'footprints', members: 5, joined: false, blurb: 'Virtual fun runs and step challenges.' },
];

export const icebreakers = [
  'If you could teleport anywhere in the Philippines this weekend, where?',
  'What is your ulam prediction for tomorrow?',
  'Share one word for how your week is going.',
  'What is the best career advice you have ignored?',
];

export const seedCrier: CrierEvent[] = [
  { id: 'e1', text: 'Management approved the Game Night proposal from the Quest Board.', kind: 'event', time: '9:02 AM' },
  { id: 'e2', text: 'Mika\u2019s feedback was acknowledged by Sup. Lorna.', kind: 'ack', time: '9:14 AM' },
  { id: 'e3', text: 'Virtual Kapihan tonight 8 PM — 18 have RSVP\u2019d so far.', kind: 'event', time: '9:30 AM' },
  { id: 'e4', text: 'A new response scroll arrived at the Forge for the bilingual announcements idea.', kind: 'response', time: '9:41 AM' },
  { id: 'e5', text: 'Dino joined the Plantita & Plantito community.', kind: 'social', time: '9:55 AM' },
  { id: 'e6', text: 'A feedback scroll was forged into an action plan: meeting timezone rotation.', kind: 'forge', time: '10:03 AM' },
  { id: 'e7', text: 'Rhea rated her feedback outcome: “This helped!”', kind: 'forge', time: '10:15 AM' },
  { id: 'e8', text: 'The Hall of Banners raised a new flag: Tagalog-first announcements.', kind: 'response', time: '10:22 AM' },
  { id: 'e9', text: 'Wellness Wednesday hit 26 sign-ups — a new record for the pilot.', kind: 'event', time: '10:30 AM' },
  { id: 'e10', text: 'Jomar gave a shoutout to Dino on the Tavern wall.', kind: 'social', time: '10:38 AM' },
];

export const crierQueue: { text: string; kind: CrierEvent['kind'] }[] = [
  { text: 'Aly\u2019s pulse check-in was saved. Salamat for showing up!', kind: 'ack' },
  { text: 'Sup. Lorna nudged 3 unacknowledged coordinators for the claims process memo.', kind: 'ack' },
  { text: 'New idea in the Bazaar: “Virtual Ganap Fridays” is climbing the votes.', kind: 'event' },
  { text: 'A response scroll with a wax seal flew back from the Town Hall.', kind: 'response' },
  { text: 'Rhea joined the Book Club community — 10 members now.', kind: 'social' },
  { text: 'The Forge forged a feedback into an implemented banner: load-balanced deadlines.', kind: 'forge' },
  { text: 'Mika RSVP\u2019d to Tagalog Trivia Night.', kind: 'event' },
  { text: 'Average time-to-acknowledge dropped to 5.9 hours this week.', kind: 'ack' },
  { text: 'A Kape Break pair was matched: Jomar + Rhea, 3:00 PM.', kind: 'social' },
  { text: '“Voices heard this quarter” counter ticked up to 3 banners.', kind: 'response' },
];
