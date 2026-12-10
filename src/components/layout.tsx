import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Beer,
  Bell,
  Flag,
  Hammer,
  Landmark,
  Lock,
  Megaphone,
  Menu,
  Moon,
  Scroll,
  Sun,
  Swords,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useStore } from '@/store';
import { places } from '@/data/places';
import { currentUser, coordinators } from '@/data/mockData';
import type { Role, TownPlace, StoreSnapshot } from '@/data/types';
import { cn } from '@/lib/utils';
import { ShieldAvatar, WaxSeal } from '@/components/ui';

const icons: Record<string, typeof Landmark> = {
  landmark: Landmark,
  megaphone: Megaphone,
  hammer: Hammer,
  users: Users,
  scroll: Scroll,
  swords: Swords,
  beer: Beer,
  flag: Flag,
};

const roleLabels: Record<Role, string> = {
  coordinator: 'HR Coordinator',
  manager: 'HR Manager / Supervisor',
  management: 'Management',
};

function PlaceIcon({ place, className }: { place: TownPlace; className?: string }) {
  const Icon = icons[place.icon] || Landmark;
  return <Icon className={className} strokeWidth={2.4} />;
}

export function TopBar() {
  const { role, setRole, night, setNight, reducedMotion, setReducedMotion, crier, kapeBeans, profile } = useStore();
  const [notifOpen, setNotifOpen] = useState(false);
  const [seenCount, setSeenCount] = useState(crier.length);
  const unread = Math.max(0, crier.length - seenCount);

  const openNotifs = () => {
    setNotifOpen(o => !o);
    setSeenCount(crier.length);
  };

  return (
    <header className="sticky top-0 z-40 bg-wood-dark text-parchment-light border-b-[3px] border-ink shadow-[0_3px_0_0_rgba(43,36,56,0.35)]">
      <div className="flex items-center gap-3 px-3 sm:px-5 h-16">
        <Link to="/" className="flex items-center gap-2.5 group shrink-0" aria-label="DINIG home">
          <svg viewBox="0 0 40 40" className="w-10 h-10 group-hover:rotate-[-6deg] transition-transform" aria-hidden>
            <path d="M20 3 35 9v11c0 8-7 13-15 17C12 33 5 28 5 20V9z" fill="#C8433A" stroke="#2B2438" strokeWidth="2.6" />
            <path d="M13 18c3-4.5 11-4.5 14 0-3 5-11 5-14 0z" fill="#F4E4C1" stroke="#2B2438" strokeWidth="1.8" />
            <circle cx="20" cy="19" r="1.8" fill="#2B2438" />
            <path d="M8 14c2-3 5-4.5 7-4.8M32 14c-2-3-5-4.5-7-4.8" stroke="#F4E4C1" strokeWidth="2" fill="none" strokeLinecap="round" />
          </svg>
          <span className="hidden sm:flex flex-col leading-tight">
            <span className="font-display text-xl tracking-wide">DINIG</span>
            <span className="text-[10px] text-parchment-dark opacity-90 -mt-0.5">Bridging Gaps, Building Connections</span>
          </span>
        </Link>

        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setReducedMotion(!reducedMotion)}
            className="p-2 rounded-lg border-2 border-ink/60 bg-wood hover:bg-wood-light transition-colors"
            title={reducedMotion ? 'Motion is reduced' : 'Motion is on'}
            aria-pressed={reducedMotion}
            aria-label="Toggle reduced motion"
          >
            {reducedMotion ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>
          <button
            type="button"
            onClick={() => setNight(!night)}
            className="p-2 rounded-lg border-2 border-ink/60 bg-wood hover:bg-wood-light transition-colors"
            aria-label={night ? 'Switch to day' : 'Switch to night'}
          >
            {night ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={openNotifs}
              className="relative p-2 rounded-lg border-2 border-ink/60 bg-wood hover:bg-wood-light transition-colors"
              aria-label={`Notifications, ${unread} unread`}
            >
              <Bell className="w-5 h-5" />
              {unread > 0 && (
                <span className="absolute -top-1 -right-1">
                  <WaxSeal>{unread}</WaxSeal>
                </span>
              )}
            </button>
            <AnimatePresence>
              {notifOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="absolute right-0 mt-2 w-72 max-h-80 overflow-auto scrollbar-thin parchment-card p-2 z-50"
                  role="dialog"
                  aria-label="Recent town activity"
                >
                  <p className="px-2 py-1 font-display text-sm text-ink/80">Latest from the Crier</p>
                  {crier.slice(-6).reverse().map(ev => (
                    <div key={ev.id} className="px-2 py-1.5 text-xs border-t border-ink/10 text-inkSoft">
                      {ev.text}
                      <span className="block text-[10px] text-ink/50">{ev.time}</span>
                    </div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <label className="sr-only" htmlFor="role-switcher">Switch role</label>
          <select
            id="role-switcher"
            value={role}
            onChange={e => setRole(e.target.value as Role)}
            className="hidden md:block text-sm font-semibold bg-parchment text-ink border-2 border-ink rounded-lg px-2 py-1.5 cursor-pointer"
          >
            <option value="coordinator">HR Coordinator</option>
            <option value="manager">HR Manager / Supervisor</option>
            <option value="management">Management</option>
          </select>

          <span className="hidden xl:flex items-center gap-1 px-2 py-1 rounded-lg border-2 border-ink/60 bg-wood text-xs font-semibold" title="Your kape beans" aria-label={`${kapeBeans} kape beans`}>
            ☕ {kapeBeans}
          </span>

          <Link to="/profile" className="hidden sm:flex items-center gap-2 pl-2 border-l-2 border-ink/40" aria-label="Open my profile">
            <ShieldAvatar coord={currentUser} size={36} />
            <span className="text-xs leading-tight hidden lg:block">
              <span className="block font-semibold">{profile.displayName.split(' ')[0]}</span>
              <span className="block opacity-75">{roleLabels[role]}</span>
            </span>
          </Link>
        </div>
      </div>
      <div className="md:hidden px-3 pb-2">
        <select
          value={role}
          onChange={e => setRole(e.target.value as Role)}
          className="w-full text-sm font-semibold bg-parchment text-ink border-2 border-ink rounded-lg px-2 py-1.5"
          aria-label="Switch role"
        >
          <option value="coordinator">HR Coordinator</option>
          <option value="manager">HR Manager / Supervisor</option>
          <option value="management">Management</option>
        </select>
      </div>
    </header>
  );
}

export function TownDirectory({ onNavigate }: { onNavigate?: () => void }) {
  const { role, feedback, ideas, chat, banners, clarifications } = useStore();
  const location = useLocation();

  const ctx: StoreSnapshot = useMemo(
    () => ({ role, feedback, ideas, crier: [], chat, banners, clarifications }),
    [role, feedback, ideas, chat, banners, clarifications]
  );

  return (
    <nav aria-label="Town Directory" className="flex flex-col gap-1.5">
      <p className="font-display text-sm text-parchment-dark/90 px-1 pb-1 uppercase tracking-wider">Town Directory</p>
      {places.map(place => {
        const locked = !place.primaryFor.includes(role);
        const isPrimary = place.primaryFor.includes(role);
        const badge = place.id === 'town-crier' ? clarifications.filter(c => !c.replied).length : 0;
        return (
          <NavLink
            key={place.id}
            to={locked ? location.pathname : place.path}
            onClick={e => {
              if (locked) e.preventDefault();
              else onNavigate?.();
            }}
            className={cn(
              'group relative flex items-start gap-2.5 rounded-lg border-[3px] px-2.5 py-2 transition-all duration-150',
              locked
                ? 'border-ink/30 bg-wood-dark/60 opacity-70 cursor-not-allowed'
                : location.pathname === place.path
                  ? 'border-ink bg-parchment text-ink shadow-btn-sm'
                  : 'border-ink/50 bg-wood text-parchment-light hover:bg-wood-light hover:border-ink'
            )}
            aria-disabled={locked}
            title={locked ? 'For HR Managers & Management' : place.purpose}
          >
            <PlaceIcon place={place} className={cn('w-5 h-5 mt-0.5 shrink-0', locked ? 'text-ink/50' : location.pathname === place.path ? 'text-forge' : 'text-ember')} />
            <span className="flex-1 min-w-0">
              <span className={cn('flex items-center gap-1.5 text-sm font-semibold', locked && 'text-ink/50')}>
                {place.name}
                {locked && <Lock className="w-3.5 h-3.5" aria-label="Locked role" />}
                {badge > 0 && !locked && <WaxSeal>{badge}</WaxSeal>}
              </span>
              <span className={cn('block text-[11px] leading-snug', locked ? 'text-ink/40' : location.pathname === place.path ? 'text-ink/70' : 'text-parchment-dark/80')}>
                {locked ? 'For HR Managers' : place.statusLine(ctx)}
              </span>
              {isPrimary && !locked && (
                <span className="inline-block mt-0.5 text-[9px] font-bold uppercase tracking-wide text-grass-dark">
                  Primary for you
                </span>
              )}
            </span>
          </NavLink>
        );
      })}
    </nav>
  );
}

export function TownCrierFeed() {
  const { crier } = useStore();
  const kinds: Record<string, { color: string; label: string }> = {
    ack: { color: 'bg-sky', label: 'Ack' },
    response: { color: 'bg-banner-light', label: 'Response' },
    event: { color: 'bg-ember', label: 'Event' },
    social: { color: 'bg-grass-light', label: 'Social' },
    forge: { color: 'bg-forge', label: 'Forge' },
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2 pb-2">
        <Volume2 className="w-4 h-4 text-ember" />
        <p className="font-display text-sm text-parchment-dark uppercase tracking-wider">Town Crier Feed</p>
      </div>
      <div className="flex-1 overflow-auto scrollbar-thin pr-1 space-y-1.5">
        {crier.slice(-14).reverse().map(ev => (
          <motion.div
            key={ev.id}
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex gap-2 items-start bg-wood-dark/70 border-2 border-ink/40 rounded-lg p-2"
          >
            <span className={cn('mt-1 w-2.5 h-2.5 rounded-full border border-ink shrink-0', kinds[ev.kind]?.color)} aria-hidden />
            <p className="text-[11px] leading-snug text-parchment-light">
              {ev.text}
              <span className="block text-[9px] text-parchment-dark/70">{ev.time}</span>
            </p>
          </motion.div>
        ))}
      </div>
      <div className="pt-2 flex flex-col gap-1">
        <span className="text-[9px] text-parchment-dark/60 leading-snug">
          {coordinators.filter(c => c.online).length} villagers online
        </span>
        <div className="flex flex-wrap gap-x-3 text-[10px] underline text-parchment-dark/70">
          <Link to="/reports" className="hover:text-parchment-light">Reports</Link>
          <Link to="/profile" className="hover:text-parchment-light">My profile</Link>
          <Link to="/settings" className="hover:text-parchment-light">Settings</Link>
        </div>
      </div>
    </div>
  );
}

export function ShellLayout({ children }: { children: React.ReactNode }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const location = useLocation();
  useEffect(() => setDrawerOpen(false), [location.pathname]);

  return (
    <div className="min-h-screen flex flex-col bg-grass-dark">
      <TopBar />
      <div className="flex-1 flex">
        <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-wood-dark border-r-[3px] border-ink p-3 sticky top-16 h-[calc(100vh-4rem)] overflow-auto scrollbar-thin">
          <TownDirectory />
        </aside>

        <AnimatePresence>
          {drawerOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-40 bg-ink/50 lg:hidden"
                onClick={() => setDrawerOpen(false)}
              />
              <motion.aside
                initial={{ x: -280 }}
                animate={{ x: 0 }}
                exit={{ x: -280 }}
                transition={{ type: 'tween', duration: 0.2 }}
                className="fixed left-0 top-0 bottom-0 z-50 w-72 bg-wood-dark border-r-[3px] border-ink p-3 overflow-auto scrollbar-thin lg:hidden"
              >
                <div className="flex items-center justify-between pb-2">
                  <span className="font-display text-parchment-light">Directory</span>
                  <button type="button" onClick={() => setDrawerOpen(false)} className="p-1.5 rounded border-2 border-ink/50 bg-wood" aria-label="Close directory">
                    <X className="w-4 h-4 text-parchment-light" />
                  </button>
                </div>
                <TownDirectory onNavigate={() => setDrawerOpen(false)} />
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        <main className="flex-1 min-w-0 flex flex-col">{children}</main>

        <aside className="hidden xl:flex w-72 shrink-0 flex-col bg-wood-dark border-l-[3px] border-ink p-3 sticky top-16 h-[calc(100vh-4rem)]">
          <TownCrierFeed />
        </aside>
      </div>

      <button
        type="button"
        onClick={() => setDrawerOpen(true)}
        className="lg:hidden fixed bottom-4 right-4 z-30 flex items-center gap-2 px-4 py-3 rounded-full bg-forge text-ink font-display border-[3px] border-ink shadow-btn"
        aria-label="Open town directory"
      >
        <Menu className="w-5 h-5" /> Directory
      </button>
    </div>
  );
}
