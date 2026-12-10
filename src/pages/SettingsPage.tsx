import { useState } from 'react';
import { useStore } from '@/store';
import { BuildingPageHeader, PageBody } from '@/components/PageChrome';
import { ConfirmButton, pushToast } from '@/components/ui/Feedback';
import { Card } from '@/components/ui/Data';
import type { Profile } from '@/store';

const THEME_SWATCHES: { key: Profile['theme']; color: string; label: string }[] = [
  { key: 'ember', color: '#E8743B', label: 'Forge Ember' },
  { key: 'grass', color: '#6BAA4F', label: 'Town Green' },
  { key: 'sky', color: '#5FB2DD', label: 'Crier Blue' },
  { key: 'banner', color: '#C8433A', label: 'Banner Red' },
];

export function SettingsPage() {
  const { profile, setProfile, resetDemo, reducedMotion, setReducedMotion, logOut } = useStore();
  const [name, setName] = useState(profile.companyName);
  const [initial, setInitial] = useState(profile.logoInitial);

  return (
    <>
      <BuildingPageHeader title="Settings" subtitle="Company identity, theme, and demo controls" tone="#8C8F98" icon={<span className="text-lg">⚙️</span>} />
      <PageBody className="space-y-4 max-w-3xl">
        <Card title="Company identity">
          <div className="flex flex-wrap items-end gap-3">
            <label className="text-xs font-semibold text-ink/70 flex-1 min-w-[12rem]">
              Company name
              <input value={name} onChange={e => setName(e.target.value)} className="block w-full mt-1 text-sm bg-parchment border-2 border-ink rounded-lg px-2 py-1.5" aria-label="Company name" />
            </label>
            <label className="text-xs font-semibold text-ink/70">
              Logo initial
              <input value={initial} maxLength={2} onChange={e => setInitial(e.target.value)} className="block w-16 mt-1 text-sm bg-parchment border-2 border-ink rounded-lg px-2 py-1.5 text-center" aria-label="Logo initial" />
            </label>
            <div className="flex items-center gap-2 pb-0.5">
              <span className="w-11 h-11 rounded-lg border-[3px] border-ink flex items-center justify-center font-display text-lg text-parchment-light" style={{ background: '#7A4B2A' }}>
                {initial || 'R'}
              </span>
              <span className="text-xs text-ink/60">logo preview</span>
            </div>
          </div>
          <button
            type="button"
            className="ember-btn self-start"
            onClick={() => { setProfile({ companyName: name.trim() || 'Rewilding Minds', logoInitial: initial.trim() || 'R' }); pushToast('Company identity saved'); }}
          >
            Save identity
          </button>
        </Card>

        <Card title="Theme color">
          <div className="flex flex-wrap gap-2">
            {THEME_SWATCHES.map(t => (
              <button
                key={t.key}
                type="button"
                onClick={() => { setProfile({ theme: t.key }); pushToast(`Theme: ${t.label}`, 'info'); }}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg border-[3px] border-ink text-xs font-semibold transition-transform hover:-translate-y-0.5 ${profile.theme === t.key ? 'ring-2 ring-offset-1 ring-ink' : ''}`}
                aria-pressed={profile.theme === t.key}
              >
                <span className="w-5 h-5 rounded-full border-2 border-ink" style={{ background: t.color }} />
                {t.label}
              </button>
            ))}
          </div>
        </Card>

        <Card title="Accessibility">
          <label className="flex items-center gap-2 text-sm font-semibold text-ink">
            <input type="checkbox" checked={reducedMotion} onChange={e => setReducedMotion(e.target.checked)} className="w-4 h-4 accent-[#E8743B]" />
            Reduce motion (pauses wandering villagers, flying scrolls, and ambient effects)
          </label>
        </Card>

        <Card title="Demo data">
          <p className="text-xs text-ink/70">Restores every dashboard, scroll, and vote back to the original sample state. Your sign-in stays.</p>
          <div className="flex gap-2">
            <ConfirmButton
              className="banner-btn"
              confirmText="Reset all demo data back to the original sample state?"
              onConfirm={() => { resetDemo(); pushToast('Demo data reset'); }}
            >
              Reset demo data
            </ConfirmButton>
            <button type="button" className="ghost-btn" onClick={() => logOut()}>Sign out</button>
          </div>
        </Card>
      </PageBody>
    </>
  );
}
