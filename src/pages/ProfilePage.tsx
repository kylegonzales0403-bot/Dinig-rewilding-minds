import { useStore } from '@/store';
import { BuildingPageHeader, PageBody, SectionCard } from '@/components/PageChrome';
import { pushToast } from '@/components/ui/Feedback';
import { coordinators, currentUser } from '@/data/mockData';
import { ShieldAvatar } from '@/components/ui';
import type { Role } from '@/data/types';

const roleLabels: Record<Role, string> = {
  coordinator: 'HR Coordinator',
  manager: 'HR Manager / Supervisor',
  management: 'Management',
};

export function ProfilePage() {
  const { profile, setProfile, kapeBeans, kudosLedger, pushCrier } = useStore();
  const me = coordinators.find(c => c.name.startsWith(profile.displayName.split(' ')[0])) || currentUser;
  const given = kudosLedger.filter(k => k.from === currentUser.name).length;

  return (
    <>
      <BuildingPageHeader title="My Profile" subtitle="Your name, role, and kape bean wallet" tone="#7A4B2A" icon={<ShieldAvatar coord={me} size={30} />} />
      <PageBody className="space-y-4 max-w-3xl">
        <SectionCard title="Who you are">
          <div className="flex items-center gap-3">
            <ShieldAvatar coord={me} size={64} />
            <div className="flex-1 min-w-0 space-y-1.5">
              <label className="block text-xs font-semibold text-ink/70">
                Display name
                <input
                  value={profile.displayName}
                  onChange={e => setProfile({ displayName: e.target.value })}
                  className="block w-full mt-0.5 text-sm bg-parchment border-2 border-ink rounded-lg px-2 py-1.5"
                  aria-label="Display name"
                />
              </label>
              <label className="block text-xs font-semibold text-ink/70">
                Role
                <select
                  value={profile.jobTitle}
                  onChange={e => setProfile({ jobTitle: e.target.value })}
                  className="block w-full mt-0.5 text-sm bg-parchment border-2 border-ink rounded-lg px-2 py-1.5"
                  aria-label="Job title"
                >
                  <option>HR Coordinator</option>
                  <option>HR Manager / Supervisor</option>
                  <option>Management</option>
                </select>
              </label>
              <label className="block text-xs font-semibold text-ink/70">
                Email
                <input
                  value={profile.email}
                  onChange={e => setProfile({ email: e.target.value })}
                  className="block w-full mt-0.5 text-sm bg-parchment border-2 border-ink rounded-lg px-2 py-1.5"
                  aria-label="Email"
                />
              </label>
            </div>
          </div>
          <button
            type="button"
            className="ember-btn self-start"
            onClick={() => { pushToast('Profile saved'); pushCrier(`${profile.displayName} updated their profile.`, 'social'); }}
          >
            Save profile
          </button>
        </SectionCard>

        <SectionCard title="Kape Beans wallet" badge={<span className="status-chip bg-ember">{kapeBeans} beans</span>}>
          <p className="text-xs text-ink/70">
            You earn beans weekly and spend 5 per kudos on the Tavern wall or the town map. Current role:{' '}
            <strong>{roleLabels[useStore().role]}</strong>.
          </p>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="bg-parchment border-2 border-ink rounded-lg p-2">
              <p className="font-display text-xl">{kapeBeans}</p>
              <p className="text-[10px] text-ink/60">beans left</p>
            </div>
            <div className="bg-parchment border-2 border-ink rounded-lg p-2">
              <p className="font-display text-xl">{given}</p>
              <p className="text-[10px] text-ink/60">kudos given</p>
            </div>
            <div className="bg-parchment border-2 border-ink rounded-lg p-2">
              <p className="font-display text-xl">{kudosLedger.length * 5}</p>
              <p className="text-[10px] text-ink/60">beans spent</p>
            </div>
          </div>
        </SectionCard>

        {kudosLedger.length > 0 && (
          <SectionCard title="Your kudos history">
            <ul className="space-y-1.5">
              {kudosLedger.slice(0, 6).map(k => (
                <li key={k.id} className="text-xs bg-parchment border-2 border-ink rounded-lg px-2 py-1.5">
                  <strong>To {k.to}</strong> — “{k.message}” <span className="text-ink/50">(−{k.cost} beans)</span>
                </li>
              ))}
            </ul>
          </SectionCard>
        )}
      </PageBody>
    </>
  );
}
