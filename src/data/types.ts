export type Role = 'coordinator' | 'manager' | 'management';

export type FeedbackType = 'concern' | 'suggestion' | 'opinion' | 'appreciation';

export type FeedbackStage =
  | 'Submitted'
  | 'Acknowledged'
  | 'Response Given'
  | 'Action Plan'
  | 'Implemented'
  | 'Verified';

export interface Coordinator {
  id: string;
  name: string;
  role: Role;
  team: string;
  tenure: string;
  timezone: string;
  color: string;
  skin: string;
  hair: string;
  online: boolean;
}

export interface FeedbackScroll {
  id: string;
  authorId: string;
  authorName: string;
  type: FeedbackType;
  anonymous: boolean;
  title: string;
  body: string;
  stage: FeedbackStage;
  response?: string;
  actionOwner?: string;
  dueDate?: string;
  outcomeRating?: 'up' | 'down';
  submittedAt: string;
}

export interface PulseMood {
  date: string;
  mood: number;
}

export interface Activity {
  id: string;
  title: string;
  description: string;
  date: string;
  time: string;
  host: string;
  platform: string;
  status: 'Approved' | 'Scheduled' | 'Done';
}

export interface Idea {
  id: string;
  title: string;
  description: string;
  proposedBy: string;
  votes: number;
  voted: boolean;
  category: string;
}

export interface Announcement {
  id: string;
  title: string;
  topic: string;
  sentAt: string;
  delivered: number;
  opened: number;
  acknowledged: number;
  understood: number;
  clarification: number;
  avgHoursToAck: number;
  nudged?: boolean;
}

export interface ClarificationRequest {
  id: string;
  announcementId: string;
  fromName: string;
  message: string;
  replied: boolean;
  reply?: string;
}

export interface EngagementScores {
  belonging: number;
  socialInteraction: number;
  participation: number;
  recognition: number;
  managementSupport: number;
}

export interface ConnectionNode {
  id: string;
  name: string;
  team: string;
  connections: string[];
  dim: boolean;
}

export interface ProgramResult {
  id: string;
  activity: string;
  date: string;
  attendance: number;
  attendees: number;
  invited: number;
  satisfaction: number;
  engagementBefore: number;
  engagementAfter: number;
  socialBefore: number;
  socialAfter: number;
  belongingBefore: number;
  belongingAfter: number;
  verdict: 'Continue' | 'Improve' | 'Replace';
  reasoning: string;
}

export interface Banner {
  id: string;
  youSaid: string;
  managementResponded: string;
  whatWeDid: string;
  date: string;
  impact: string;
  thanks: number;
  thanked: boolean;
}

export interface InProgress {
  id: string;
  title: string;
  status: string;
  expected: string;
}

export interface ChatMessage {
  id: string;
  author: string;
  avatarColor: string;
  text: string;
  sticker?: string;
  time: string;
  reactions: Record<string, number>;
}

export interface KapeMatch {
  id: string;
  partner: string;
  color: string;
  starter: string;
  time: string;
}

export interface Shoutout {
  id: string;
  from: string;
  to: string;
  color: string;
  message: string;
}

export interface Community {
  id: string;
  name: string;
  icon: string;
  members: number;
  joined: boolean;
  blurb: string;
}

export interface CrierEvent {
  id: string;
  text: string;
  kind: 'ack' | 'response' | 'event' | 'social' | 'forge';
  time: string;
}

export interface TownPlace {
  id: string;
  name: string;
  path: string;
  icon: string;
  statusLine: (ctx: StoreSnapshot) => string;
  primaryFor: Role[];
  purpose: string;
}

export interface StoreSnapshot {
  role: Role;
  feedback: FeedbackScroll[];
  crier: CrierEvent[];
  ideas: Idea[];
  chat: ChatMessage[];
  banners: Banner[];
  clarifications: ClarificationRequest[];
}
