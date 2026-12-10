import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import {
  BookOpen, Briefcase, ChevronDown, Compass, FileBarChart, HeartHandshake, Home,
  Inbox, LayoutDashboard, LogOut, Network, ShieldCheck, User, Users,
} from 'lucide-react';
import Landing from './components/Landing';
import RoleDashboard from './components/RoleDashboard';
import HomeDashboard from './components/HomeDashboard';
import ReportsHub from './components/ReportsHub';
import Sidebar from './components/Sidebar';
import Dock from '@/components/Dock';
import type { DockItem } from '@/components/Dock';
import { Logo, KudosCard } from './components/OfficeCards';
import { PublicFooter } from './components/SiteChrome';
import { COORDS, IDEAS0, KUDOS0, SCROLLS0, initials, isRole, useLocal } from './data/dinig';
import type { DashboardEvent, Idea, Kudo, Role, Scroll } from './data/dinig';
import { supabase, hasSupabase } from './lib/supabase';
import { usePresence } from '@/hooks/usePresence';
import { AnonymousFeedbackBox, SuggestionInbox } from '@/components/SuggestionViews';
import ConnectHub from '@/components/ConnectHub';
import WorkHub from '@/components/WorkHub';
import Grievances, { EmployeeDashboard } from '@/components/Grievances';
import { KnowledgeHub } from '@/components/CommunityHub';
import Launcher from '@/components/Launcher';
import type { LauncherTile } from '@/components/Launcher';
import PeopleDirectory from '@/components/PeopleDirectory';
import Messenger from './components/Messenger';
import type { Go } from './components/HomeDashboard';
import { contrastTextColor } from '@/lib/utils';

type Tab = 'Home' | 'Dashboard' | 'Overview' | 'People' | 'Team' | 'Connect' | 'WorkHub' | 'Knowledge' | 'Suggestion Inbox' | 'Grievances' | 'Reports';
const ROLE_TABS: Record<Role, Tab[]> = {
  Employee: ['Home', 'Dashboard', 'Overview', 'Connect', 'WorkHub', 'Knowledge', 'Grievances'],
  Coordinator: ['Home', 'Dashboard', 'Overview', 'People', 'Team', 'Connect', 'WorkHub', 'Knowledge', 'Suggestion Inbox', 'Grievances'],
  Manager: ['Home', 'Dashboard', 'Overview', 'People', 'Team', 'Connect', 'WorkHub', 'Knowledge', 'Suggestion Inbox', 'Grievances', 'Reports'],
  Management: ['Home', 'Dashboard'],
};
const ROLE_LABEL: Record<Role, string> = {
  Employee: 'Employee',
  Coordinator: 'HR Coordinator',
  Manager: 'HR Manager / Supervisor',
  Management: 'Management',
};
const TASK_BY_TAB: Partial<Record<Tab, string>> = {
  Home: 'Choosing where to go next',
  Dashboard: 'Reviewing HR priorities',
  Overview: 'Reading the overview',
  People: 'Finding a teammate',
  Team: 'Checking team information',
  'Suggestion Inbox': 'Replying to anonymous suggestions',
  Grievances: 'Reviewing confidential grievance updates',
};
const TAB_ICON: Record<Tab, ReactNode> = {
  Home: <Home size={22} />,
  Dashboard: <LayoutDashboard size={22} />,
  Overview: <Compass size={22} />,
  People: <Users size={22} />,
  Team: <Network size={22} />,
  Connect: <HeartHandshake size={22} />,
  WorkHub: <Briefcase size={22} />,
  Reports: <FileBarChart size={22} />,
  Knowledge: <BookOpen size={22} />,
  'Suggestion Inbox': <Inbox size={22} />,
  Grievances: <ShieldCheck size={22} />,
};
const DOCK_GROUPS: Tab[][] = [['Home', 'Dashboard', 'Overview'], ['People', 'Team'], ['Connect', 'WorkHub', 'Knowledge', 'Grievances'], ['Suggestion Inbox', 'Reports']];
const ROOM_TAB: Record<string, Tab> = {
  central: 'Dashboard',
  announce: 'WorkHub',
  desk: 'Suggestion Inbox',
  pulse: 'Dashboard',
  plan: 'Connect',
  impact: 'Reports',
  lounge: 'Connect',
  wall: 'Knowledge',
};
const PRESENCE_COLOR: Record<string, string> = {
  working: '#10B981',
  meeting: '#8B5CF6',
  idle: '#F59E0B',
  away: '#A3A3A3',
};

function PageTitle({ icon, title, sub }: { icon: ReactNode; title: string; sub?: string }) {
  return (
    <div className="flex items-center gap-3 px-1 pt-1">
      <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/80 bg-white/75 text-[#7A0A2E] backdrop-blur-xl">{icon}</span>
      <div>
        <h1 className="page-title text-2xl font-semibold tracking-tight">{title}</h1>
        {sub && <p className="text-sm text-neutral-600">{sub}</p>}
      </div>
    </div>
  );
}

export default function App() {
  const [signedIn, setSignedIn] = useState('');
  const [userId, setUserId] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [tab, setTab] = useState<Tab>('Home');
  const [role, setRole] = useLocal<Role>('dinig.role', 'Employee');
  const [selected, setSelected] = useState<string | null>(null);
  const [kudosFor, setKudosFor] = useState<string | null>(null);
  const [beans, setBeans] = useLocal<number>('dinig.beans', 400);
  const [kudos, setKudos] = useLocal<Kudo[]>('dinig.kudos', KUDOS0);
  const [ideas] = useLocal<Idea[]>('dinig.ideas', IDEAS0);
  const [scrolls] = useLocal<Scroll[]>('dinig.scrolls', SCROLLS0);
  const [events] = useLocal<DashboardEvent[]>('dinig.events', []);
  const [toast, setToast] = useState('');
  const [menu, setMenu] = useState(false);
  const [query, setQuery] = useState('');
  const timers = useRef<number[]>([]);
  const cleanupRef = useRef<(() => void) | null>(null);
  const say = useCallback((message: string) => {
    setToast(message);
    timers.current.push(window.setTimeout(() => setToast(''), 3200));
  }, []);
  const { peers, setTask } = usePresence({ enabled: !!signedIn && role !== 'Management', name: signedIn, role });

  useEffect(() => { setTask(TASK_BY_TAB[tab] ?? ''); }, [tab, setTask]);
  useEffect(() => () => { timers.current.forEach((timer) => window.clearTimeout(timer)); }, []);
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenu(false);
        setKudosFor(null);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  useEffect(() => {
    (async () => {
      if (hasSupabase && supabase) {
        const { data } = await supabase.auth.getSession();
        const uid = data.session?.user.id;
        if (uid) {
          setUserId(uid);
          const { data: profile } = await supabase.from('profiles').select('display_name, app_role').eq('id', uid).maybeSingle();
          setRole(isRole(profile?.app_role) ? profile.app_role : 'Employee');
          setSignedIn(profile?.display_name || data.session!.user.email?.split('@')[0] || 'Guest');
        }
        const { data: subscription } = supabase.auth.onAuthStateChange((event) => {
          if (event === 'SIGNED_OUT') {
            setSignedIn('');
            setUserId(null);
          }
        });
        cleanupRef.current = () => subscription.subscription.unsubscribe();
      } else {
        try { localStorage.removeItem('dinig.user'); } catch { /* storage unavailable */ }
        setSignedIn('');
      }
      setAuthReady(true);
    })();
    return () => { cleanupRef.current?.(); };
  }, [setRole]);

  const enterApp = (name: string, accountRole: Role = 'Employee', accountId: string | null = null) => {
    setSignedIn(name);
    setUserId(accountId);
    setRole(accountRole);
    setTab('Home');
  };

  if (!authReady) return null;
  if (!signedIn) return <Landing onEnter={enterApp} />;

  const sendKudos = (amount: number, message: string) => {
    if (!kudosFor || amount > beans) return;
    setBeans(beans - amount);
    setKudos([{ id: Date.now(), to: kudosFor, n: amount, msg: message }, ...kudos]);
    setKudosFor(null);
    say(`Sent ${amount} kape beans to ${kudosFor}. Thank you!`);
  };

  const icon = (item: Tab) => TAB_ICON[item];
  const tiles: LauncherTile[] = [
    { id: 'Dashboard', title: 'Dashboard', desc: 'Your role-based priorities and outcomes.', icon: icon('Dashboard'), meta: ROLE_LABEL[role], size: 'col-span-2 md:col-span-6 lg:col-span-5 lg:row-span-2', ruby: true },
    { id: 'Connect', title: 'Connect', desc: 'Lakad-Usap, Pugay, buddy check-ins and groups.', icon: icon('Connect'), size: 'col-span-1 md:col-span-3 lg:col-span-3' },
    { id: 'WorkHub', title: 'WorkHub', desc: 'Records, tasks and SOPs in one place.', icon: icon('WorkHub'), size: 'col-span-1 md:col-span-3 lg:col-span-3' },
    { id: 'Knowledge', title: 'Knowledge', desc: 'Concern routing, conflict center and the repository.', icon: icon('Knowledge'), size: 'col-span-1 md:col-span-2 lg:col-span-4' },
    { id: 'Suggestion Inbox', title: 'Suggestion Inbox', desc: 'Read and reply to anonymous suggestions.', icon: icon('Suggestion Inbox'), size: 'col-span-1 md:col-span-2 lg:col-span-4' },
    { id: 'Grievances', title: 'Grievances', desc: 'Submit a confidential concern and follow private HR updates.', icon: icon('Grievances'), size: 'col-span-1 md:col-span-2 lg:col-span-4' },
    { id: 'Overview', title: 'Overview', desc: 'About DINIG and the anonymous suggestion box.', icon: icon('Overview'), size: 'col-span-2 md:col-span-2 lg:col-span-4' },
    { id: 'People', title: 'People', desc: `${COORDS.length} teammates`, icon: icon('People'), size: 'col-span-1 md:col-span-3 lg:col-span-6' },
    { id: 'Team', title: 'Team', desc: 'Team directory and roles.', icon: icon('Team'), size: 'col-span-1 md:col-span-3 lg:col-span-6' },
    { id: 'Reports', title: 'Reports', desc: 'Generate operational and outcome reports.', icon: icon('Reports'), size: 'col-span-1 md:col-span-3 lg:col-span-6' },
  ];
  const visibleTiles = tiles.filter((tile) => ROLE_TABS[role].includes(tile.id as Tab));
  const goTo = (destination: Go) => {
    if (role === 'Management') return;
    if (destination.person) {
      setSelected(destination.person);
      setTab('People');
      return;
    }
    const next = destination.tab ?? (destination.room ? ROOM_TAB[destination.room] : undefined);
    if (next && ROLE_TABS[role].includes(next as Tab)) setTab(next as Tab);
  };
  const navGroups = DOCK_GROUPS
    .map((group) => group.filter((item) => ROLE_TABS[role].includes(item)))
    .filter((group) => group.length > 0)
    .map((group) => group.map((item): DockItem => ({ id: item, label: item, icon: TAB_ICON[item] })));

  return (
    <div className="flex h-screen flex-col bg-[#F6F3F4] font-sans text-neutral-900 md:pl-[4.75rem]">
      <Sidebar groups={navGroups} active={tab} onPick={(id) => setTab(id as Tab)} />
      <div className="md:hidden"><Dock groups={navGroups} active={tab} onPick={(id) => setTab(id as Tab)} /></div>

      <header className="glass-header relative z-30 flex h-14 shrink-0 items-center gap-3 border-b border-white/25 bg-[#2B000E]/30 px-3 text-white backdrop-blur-2xl">
        <button onClick={() => setTab('Home')} aria-label="Go to Home" className="flex items-center gap-2 text-left">
          <Logo size={34} />
          <div className="leading-none"><div className="text-lg font-semibold tracking-tight text-white">dinig</div><div className="text-[10px] font-medium text-white/70">rewilding minds</div></div>
          <span className="rounded-full border border-white/40 bg-white/20 px-2 py-0.5 text-[10px] font-semibold text-white">Beta</span>
        </button>
        <div className="ml-3 hidden items-center gap-2 text-sm font-semibold text-white/90 md:flex" aria-live="polite">
          <span className="text-white/60">/</span>{icon(tab)}{tab}
        </div>
        <div className="relative ml-auto">
          <button onClick={() => setMenu(!menu)} className="flex items-center gap-2 rounded-full border border-white/40 bg-white/20 py-1 pl-1 pr-3 text-xs font-semibold text-white backdrop-blur-xl transition hover:bg-white/30" aria-haspopup="menu" aria-expanded={menu}>
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-xs font-bold text-[#B8003F]">{signedIn ? initials(signedIn) : <User size={14} />}</span>
            <span className="hidden sm:inline">{signedIn || ROLE_LABEL[role]}</span><ChevronDown size={14} />
          </button>
          {menu && (
            <div role="menu" className="liquid-menu modal-in absolute right-0 top-11 w-60 rounded-3xl p-2 text-[#2B2B33] shadow-2xl ring-1 ring-black/5">
              <p className="px-2 py-2 text-xs text-neutral-600">Signed in as <b>{ROLE_LABEL[role]}</b></p>
              <div className="mt-1 border-t border-white/60 pt-1">
                <button role="menuitem" onClick={() => {
                  setMenu(false);
                  say('Signing out…');
                  if (hasSupabase && supabase) void supabase.auth.signOut();
                  try { localStorage.removeItem('dinig.user'); } catch { /* storage unavailable */ }
                  setSignedIn('');
                  setUserId(null);
                }} className="flex w-full items-center gap-2 rounded-2xl px-3 py-2 text-left text-sm font-bold text-[#B8003F] hover:bg-white/60">
                  <LogOut size={15} />Log out
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      <div className="relative flex min-h-0 flex-1">
        <main className="min-w-0 flex-1 overflow-y-auto p-3 pb-28 md:p-6">
          <div key={tab} className={`tab-panel mx-auto space-y-4 ${tab === 'Dashboard' ? 'max-w-[1500px]' : 'max-w-6xl'}`}>
            {tab === 'Home' && <Launcher name={signedIn} roleLabel={ROLE_LABEL[role]} role={role} tiles={visibleTiles} onOpen={(id) => setTab(id as Tab)} />}
            {tab === 'Dashboard' && (
              <>
                {role === 'Employee' ? (
                  <EmployeeDashboard userId={userId} onOpenGrievances={() => setTab('Grievances')} onOpenWorkHub={() => setTab('WorkHub')} />
                ) : (
                  <>
                    <RoleDashboard name={signedIn} role={role} onGo={goTo} />
                    {role !== 'Management' && <HomeDashboard name={signedIn} roleLabel={ROLE_LABEL[role]} role={role} kudos={kudos} beans={beans} ideas={ideas} scrolls={scrolls} events={events} peers={peers} onGo={goTo} />}
                  </>
                )}
              </>
            )}
            {tab === 'Overview' && (
              <>
                <section className="glass-tile ruby flex flex-col items-center gap-4 p-8 text-center text-white md:flex-row md:text-left">
                  <Logo size={84} />
                  <div>
                    <h1 className="text-3xl font-semibold tracking-tight">DINIG: Digital Interaction Network for Inclusive Growth</h1>
                    <p className="mt-1 text-white/90">Bridging Gaps, Building Connections. “Dinig” means listening.</p>
                    <p className="mt-2 text-sm text-white/80">The people responsible for making employees feel heard also deserve to be heard.</p>
                  </div>
                </section>
                <AnonymousFeedbackBox />
              </>
            )}
            {tab === 'People' && (
              <PeopleDirectory
                peers={peers}
                selectedId={selected}
                query={query}
                onQuery={setQuery}
                onSelect={setSelected}
                onMessage={(name) => window.dispatchEvent(new CustomEvent('dinig:open-chat', { detail: { name } }))}
                onKudos={setKudosFor}
              />
            )}
            {tab === 'Team' && (
              <>
                <PageTitle icon={icon('Team')} title="Team" sub="Team directory and current availability." />
                <div className="glass-tile p-2">
                  {Array.from(new Set(COORDS.map((person) => person.team))).map((team) => {
                    const members = COORDS.filter((person) => person.team === team);
                    return (
                      <section key={team} className="px-2 pb-2 pt-3">
                        <h2 className="flex items-center gap-2 px-2 pb-1 text-sm font-semibold text-neutral-900">
                          <i className="h-2.5 w-2.5 rounded-full" style={{ background: members[0].teamColor }} />
                          {team}<span className="font-normal text-neutral-600">{members.length}</span>
                        </h2>
                        {members.map((person) => {
                          const peer = peers.find((item) => item.avatar === person.id);
                          const status = peer?.status ?? 'away';
                          return (
                            <div key={person.id} className="flex items-center justify-between rounded-2xl px-2 py-2 text-sm hover:bg-white/45">
                              <span className="flex items-center gap-2.5">
                                <span className="flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-semibold ring-2 ring-white/80" style={{ background: person.color, color: contrastTextColor(person.color) }}>{initials(person.name)}</span>
                                {person.name}
                              </span>
                              <span className="flex items-center gap-1.5 text-xs font-semibold text-neutral-700">
                                <i className="h-2 w-2 rounded-full" style={{ background: PRESENCE_COLOR[status] }} />{peer ? status : 'not active'}
                              </span>
                            </div>
                          );
                        })}
                      </section>
                    );
                  })}
                </div>
              </>
            )}
            {tab === 'Connect' && <ConnectHub role={role} myName={signedIn} />}
            {tab === 'WorkHub' && <WorkHub role={role} myName={signedIn} userId={userId} />}
            {tab === 'Knowledge' && <KnowledgeHub role={role} myName={signedIn} />}
            {tab === 'Suggestion Inbox' && <SuggestionInbox myName={signedIn} />}
            {tab === 'Grievances' && role !== 'Management' && <Grievances role={role} userId={userId} />}
            {tab === 'Reports' && role === 'Manager' && <ReportsHub role={role} name={signedIn} ideas={ideas} kudos={kudos} scrolls={scrolls} events={events} />}
            <PublicFooter compact />
          </div>
        </main>

        {toast && <div role="status" className="toast-in pointer-events-none absolute bottom-40 left-1/2 z-50 -translate-x-1/2 rounded-full px-4 py-2 text-sm font-semibold text-white shadow-xl" style={{ background: '#5E0020' }}>{toast}</div>}
        {kudosFor && role !== 'Management' && (
          <div className="modal-in absolute inset-0 z-50 flex items-center justify-center bg-black/35 p-4" role="dialog" aria-modal="true" aria-label={`Send recognition to ${kudosFor}`}>
            <KudosCard name={kudosFor} beans={beans} onSend={sendKudos} onClose={() => setKudosFor(null)} />
          </div>
        )}
        {role !== 'Management' && <Messenger me={signedIn} peers={peers.map((peer) => ({ name: peer.name, status: peer.status, self: peer.self }))} />}
      </div>
    </div>
  );
}
