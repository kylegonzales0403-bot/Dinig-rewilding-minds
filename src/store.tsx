import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  CURRENT_USER_ID,
  currentUser,
  seedActivities,
  seedBanners,
  seedChat,
  seedClarifications,
  seedCommunities,
  seedCrier,
  seedFeedback,
  seedIdeas,
  seedInProgress,
  seedShoutouts,
} from './data/mockData';
import type {
  Activity,
  Banner,
  ChatMessage,
  ClarificationRequest,
  Community,
  Coordinator,
  CrierEvent,
  FeedbackScroll,
  Idea,
  InProgress,
  KapeMatch,
  PulseMood,
  Role,
  Shoutout,
} from './data/types';

export const STAGE_ORDER: FeedbackScroll['stage'][] = ['Submitted', 'Acknowledged', 'Response Given', 'Action Plan', 'Implemented', 'Verified'];
export const STAGE_FILIPINO: Record<FeedbackScroll['stage'], string> = {
  Submitted: 'TINIG',
  Acknowledged: 'DINIG',
  'Response Given': 'TUGON',
  'Action Plan': 'BUKLOD',
  Implemented: 'SURI',
  Verified: 'UNLAD',
};

export interface Profile {
  companyName: string;
  logoInitial: string;
  theme: 'ember' | 'grass' | 'sky' | 'banner';
  displayName: string;
  email: string;
  jobTitle: string;
}

export interface LoggedInUser {
  email: string;
  name: string;
  role: Role;
}

interface StoreState {
  role: Role;
  reducedMotion: boolean;
  night: boolean;
  moods: PulseMood[];
  pulseSurvey: { date: string; answers: number[] } | null;
  rsvps: Record<string, boolean>;
  feedback: FeedbackScroll[];
  ideas: Idea[];
  banners: Banner[];
  inProgress: InProgress[];
  clarifications: ClarificationRequest[];
  nudged: Record<string, boolean>;
  activities: Activity[];
  chat: ChatMessage[];
  shoutouts: Shoutout[];
  communities: Community[];
  connections: Record<string, string[]>;
  crier: CrierEvent[];
  kapeMatch: KapeMatch | null;
  kapeBeans: number;
  kudosLedger: { id: string; from: string; to: string; cost: number; message: string }[];
  markedUnderstood: Record<string, boolean>;
  profile: Profile;
  loggedIn: LoggedInUser | null;
}

const STORAGE_KEY = 'dinig-v1';

function initialState(): StoreState {
  return {
    role: 'coordinator',
    reducedMotion: false,
    night: false,
    moods: [],
    pulseSurvey: null,
    rsvps: {},
    feedback: seedFeedback,
    ideas: seedIdeas,
    banners: seedBanners,
    inProgress: seedInProgress,
    clarifications: seedClarifications,
    nudged: {},
    activities: seedActivities,
    chat: seedChat,
    shoutouts: seedShoutouts,
    communities: seedCommunities,
    connections: { n1: ['n2', 'n3', 'n5'], n2: ['n1', 'n4'], n3: ['n1', 'n6'], n4: ['n2'], n5: ['n1'], n6: ['n3'] },
    crier: seedCrier,
    kapeMatch: null,
    kapeBeans: 120,
    kudosLedger: [],
    markedUnderstood: {},
    profile: { companyName: 'Rewilding Minds', logoInitial: 'R', theme: 'ember', displayName: 'Aly Santos', email: 'aly@rewilding.ph', jobTitle: 'HR Coordinator' },
    loggedIn: null,
  };
}

function load(): StoreState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialState();
    const parsed = JSON.parse(raw) as Partial<StoreState>;
    return { ...initialState(), ...parsed };
  } catch {
    return initialState();
  }
}

interface StoreApi extends StoreState {
  setRole: (r: Role) => void;
  setReducedMotion: (v: boolean) => void;
  setNight: (v: boolean) => void;
  saveMood: (mood: number) => void;
  savePulseSurvey: (answers: number[]) => void;
  toggleRsvp: (activityId: string) => void;
  addFeedback: (f: { title: string; body: string; type: FeedbackScroll['type']; anonymous: boolean }) => void;
  advanceFeedback: (id: string) => void;
  respondToFeedback: (id: string, response: string, owner: string, due: string) => void;
  rateFeedback: (id: string, rating: 'up' | 'down') => void;
  voteIdea: (id: string) => void;
  addIdea: (title: string, description: string, category: string) => void;
  approveIdea: (id: string) => void;
  thankBanner: (id: string) => void;
  replyClarification: (id: string, reply: string) => void;
  nudge: (announcementId: string) => void;
  addActivity: (a: Omit<Activity, 'id' | 'status'>) => void;
  sendChat: (text: string, sticker?: string) => void;
  reactToChat: (messageId: string, emoji: string) => void;
  addShoutout: (to: string, message: string) => void;
  toggleCommunity: (id: string) => void;
  matchKape: (partner: Coordinator, starter: string) => void;
  pushCrier: (text: string, kind: CrierEvent['kind']) => void;
  spendKapeBeans: (to: string, message: string) => boolean;
  markUnderstood: (announcementId: string) => void;
  setProfile: (p: Partial<Profile>) => void;
  logIn: (u: LoggedInUser) => void;
  logOut: () => void;
  resetDemo: () => void;
}

const StoreContext = createContext<StoreApi | null>(null);

let idCounter = 0;
const nextId = () => `${Date.now()}-${idCounter++}`;

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StoreState>(load);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage full or blocked — demo continues in memory */
    }
  }, [state]);

  const setRole = useCallback((role: Role) => setState(s => ({ ...s, role })), []);
  const setReducedMotion = useCallback((reducedMotion: boolean) => setState(s => ({ ...s, reducedMotion })), []);
  const setNight = useCallback((night: boolean) => setState(s => ({ ...s, night })), []);

  const saveMood = useCallback((mood: number) => {
    setState(s => ({ ...s, moods: [...s.moods.slice(-30), { date: new Date().toISOString(), mood }] }));
  }, []);

  const savePulseSurvey = useCallback((answers: number[]) => {
    setState(s => ({ ...s, pulseSurvey: { date: new Date().toISOString(), answers } }));
  }, []);

  const toggleRsvp = useCallback((activityId: string) => {
    setState(s => ({ ...s, rsvps: { ...s.rsvps, [activityId]: !s.rsvps[activityId] } }));
  }, []);

  const addFeedback = useCallback<StoreApi['addFeedback']>(f => {
    setState(s => {
      const item: FeedbackScroll = {
        id: nextId(),
        authorId: CURRENT_USER_ID,
        authorName: f.anonymous ? 'Anonymous' : currentUser.name,
        ...f,
        stage: 'Submitted',
        submittedAt: new Date().toISOString().slice(0, 10),
      };
      return { ...s, feedback: [item, ...s.feedback] };
    });
  }, []);

  const advanceFeedback = useCallback((id: string) => {
    const order: FeedbackScroll['stage'][] = ['Submitted', 'Acknowledged', 'Response Given', 'Action Plan', 'Implemented', 'Verified'];
    setState(s => ({
      ...s,
      feedback: s.feedback.map(f =>
        f.id === id ? { ...f, stage: order[Math.min(order.indexOf(f.stage) + 1, order.length - 1)] } : f
      ),
    }));
  }, []);

  const respondToFeedback = useCallback<StoreApi['respondToFeedback']>((id, response, owner, due) => {
    setState(s => ({
      ...s,
      feedback: s.feedback.map(f =>
        f.id === id
          ? { ...f, stage: 'Response Given', response, actionOwner: owner || f.actionOwner, dueDate: due || f.dueDate }
          : f
      ),
    }));
  }, []);

  const rateFeedback = useCallback((id: string, rating: 'up' | 'down') => {
    setState(s => ({
      ...s,
      feedback: s.feedback.map(f => (f.id === id ? { ...f, stage: 'Verified', outcomeRating: rating } : f)),
    }));
  }, []);

  const voteIdea = useCallback((id: string) => {
    setState(s => ({
      ...s,
      ideas: s.ideas.map(i => (i.id === id ? { ...i, voted: !i.voted, votes: i.votes + (i.voted ? -1 : 1) } : i)),
    }));
  }, []);

  const addIdea = useCallback<StoreApi['addIdea']>((title, description, category) => {
    setState(s => ({
      ...s,
      ideas: [
        { id: nextId(), title, description, category, proposedBy: currentUser.name, votes: 0, voted: true },
        ...s.ideas,
      ],
    }));
  }, []);

  const approveIdea = useCallback((id: string) => {
    setState(s => ({ ...s, ideas: s.ideas.map(i => (i.id === id ? { ...i, votes: i.votes + (i.voted ? 0 : 0) } : i)) }));
  }, []);

  const thankBanner = useCallback((id: string) => {
    setState(s => ({
      ...s,
      banners: s.banners.map(b => (b.id === id ? { ...b, thanked: !b.thanked, thanks: b.thanks + (b.thanked ? -1 : 1) } : b)),
    }));
  }, []);

  const replyClarification = useCallback((id: string, reply: string) => {
    setState(s => ({
      ...s,
      clarifications: s.clarifications.map(c => (c.id === id ? { ...c, replied: true, reply } : c)),
    }));
  }, []);

  const nudge = useCallback((announcementId: string) => {
    setState(s => ({ ...s, nudged: { ...s.nudged, [announcementId]: true } }));
  }, []);

  const addActivity = useCallback<StoreApi['addActivity']>(a => {
    setState(s => ({ ...s, activities: [...s.activities, { ...a, id: nextId(), status: 'Scheduled' }] }));
  }, []);

  const sendChat = useCallback<StoreApi['sendChat']>((text, sticker) => {
    setState(s => ({
      ...s,
      chat: [
        ...s.chat,
        {
          id: nextId(),
          author: currentUser.name,
          avatarColor: currentUser.color,
          text,
          sticker,
          time: new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
          reactions: {},
        },
      ],
    }));
  }, []);

  const reactToChat = useCallback((messageId: string, emoji: string) => {
    setState(s => ({
      ...s,
      chat: s.chat.map(m =>
        m.id === messageId ? { ...m, reactions: { ...m.reactions, [emoji]: (m.reactions[emoji] || 0) + 1 } } : m
      ),
    }));
  }, []);

  const addShoutout = useCallback<StoreApi['addShoutout']>((to, message) => {
    setState(s => ({
      ...s,
      shoutouts: [
        { id: nextId(), from: currentUser.name, to, color: currentUser.color, message },
        ...s.shoutouts,
      ],
    }));
  }, []);

  const toggleCommunity = useCallback((id: string) => {
    setState(s => ({
      ...s,
      communities: s.communities.map(c => (c.id === id ? { ...c, joined: !c.joined, members: c.members + (c.joined ? -1 : 1) } : c)),
    }));
  }, []);

  const matchKape = useCallback<StoreApi['matchKape']>((partner, starter) => {
    setState(s => ({
      ...s,
      kapeMatch: {
        id: nextId(),
        partner: partner.name,
        color: partner.color,
        starter,
        time: new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
      },
    }));
  }, []);

  const pushCrier = useCallback((text: string, kind: CrierEvent['kind']) => {
    setState(s => ({
      ...s,
      crier: [
        ...s.crier.slice(-40),
        { id: nextId(), text, kind, time: new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) },
      ],
    }));
  }, []);

  const resetDemo = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setState(s => ({ ...initialState(), loggedIn: s.loggedIn }));
  }, []);

  const spendKapeBeans = useCallback<StoreApi['spendKapeBeans']>((to, message) => {
    let ok = false;
    setState(s => {
      if (s.kapeBeans < 5) return s;
      ok = true;
      return {
        ...s,
        kapeBeans: s.kapeBeans - 5,
        kudosLedger: [{ id: nextId(), from: currentUser.name, to, cost: 5, message }, ...s.kudosLedger],
        shoutouts: [{ id: nextId(), from: currentUser.name, to, color: currentUser.color, message }, ...s.shoutouts],
      };
    });
    return ok;
  }, []);

  const markUnderstood = useCallback((announcementId: string) => {
    setState(s => ({ ...s, markedUnderstood: { ...s.markedUnderstood, [announcementId]: true } }));
  }, []);

  const setProfile = useCallback((p: Partial<Profile>) => {
    setState(s => ({ ...s, profile: { ...s.profile, ...p } }));
  }, []);

  const logIn = useCallback((u: LoggedInUser) => {
    setState(s => ({ ...s, loggedIn: u, role: u.role }));
  }, []);

  const logOut = useCallback(() => {
    setState(s => ({ ...s, loggedIn: null }));
  }, []);

  const api: StoreApi = useMemo(
    () => ({
      ...state,
      setRole,
      setReducedMotion,
      setNight,
      saveMood,
      savePulseSurvey,
      toggleRsvp,
      addFeedback,
      advanceFeedback,
      respondToFeedback,
      rateFeedback,
      voteIdea,
      addIdea,
      approveIdea,
      thankBanner,
      replyClarification,
      nudge,
      addActivity,
      sendChat,
      reactToChat,
      addShoutout,
      toggleCommunity,
      matchKape,
      pushCrier,
      resetDemo,
      spendKapeBeans,
      markUnderstood,
      setProfile,
      logIn,
      logOut,
    }),
    [state, setRole, setReducedMotion, setNight, saveMood, savePulseSurvey, toggleRsvp, addFeedback, advanceFeedback, respondToFeedback, rateFeedback, voteIdea, addIdea, approveIdea, thankBanner, replyClarification, nudge, addActivity, sendChat, reactToChat, addShoutout, toggleCommunity, matchKape, pushCrier, resetDemo, spendKapeBeans, markUnderstood, setProfile, logIn, logOut]
  );

  return <StoreContext.Provider value={api}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreApi {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
