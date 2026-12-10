import { useState } from 'react';
import { useStore } from '@/store';
import { pushToast } from '@/components/ui/Feedback';
import type { Role } from '@/data/types';

const DEMO_ACCOUNTS: { email: string; name: string; role: Role; label: string }[] = [
  { email: 'aly@rewilding.ph', name: 'Aly Santos', role: 'coordinator', label: 'HR Coordinator' },
  { email: 'lorna@rewilding.ph', name: 'Sup. Lorna', role: 'manager', label: 'HR Manager / Supervisor' },
  { email: 'rina@rewilding.ph', name: 'Chef Rina', role: 'management', label: 'Management' },
];

export function LoginPage() {
  const { logIn, profile } = useStore();
  const [selected, setSelected] = useState(0);
  const [busy, setBusy] = useState(false);

  const account = DEMO_ACCOUNTS[selected];

  const handleLogin = () => {
    setBusy(true);
    setTimeout(() => {
      logIn({ email: account.email, name: account.name, role: account.role });
      pushToast(`Welcome, ${account.name.split(' ')[0]}!`);
    }, 500);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-grass-dark p-4">
      <div className="w-full max-w-md">
        <div className="flex items-center justify-center gap-3 mb-4">
          <svg viewBox="0 0 40 40" className="w-12 h-12" aria-hidden>
            <path d="M20 3 35 9v11c0 8-7 13-15 17C12 33 5 28 5 20V9z" fill="#C8433A" stroke="#2B2438" strokeWidth="2.6" />
            <path d="M13 18c3-4.5 11-4.5 14 0-3 5-11 5-14 0z" fill="#F4E4C1" stroke="#2B2438" strokeWidth="1.8" />
            <circle cx="20" cy="19" r="1.8" fill="#2B2438" />
          </svg>
          <div>
            <h1 className="font-display text-3xl text-parchment-light text-shadow-outline">DINIG</h1>
            <p className="text-xs text-parchment-dark">Bridging Gaps, Building Connections</p>
          </div>
        </div>

        <form
          className="parchment-card p-4 space-y-3"
          onSubmit={e => {
            e.preventDefault();
            handleLogin();
          }}
        >
          <div className="text-center">
            <p className="font-display text-ink">Sign in to {profile.companyName}</p>
            <p className="text-xs text-ink/60">Demo mode — pick an account, no password needed.</p>
          </div>

          <fieldset className="space-y-2">
            <legend className="sr-only">Demo accounts</legend>
            {DEMO_ACCOUNTS.map((a, i) => (
              <label
                key={a.email}
                className={`flex items-center gap-2.5 p-2.5 rounded-lg border-[3px] cursor-pointer transition-colors ${selected === i ? 'border-forge bg-ember-light' : 'border-ink/40 bg-parchment hover:bg-parchment-dark'}`}
              >
                <input
                  type="radio"
                  name="account"
                  className="accent-[#E8743B]"
                  checked={selected === i}
                  onChange={() => setSelected(i)}
                />
                <span className="w-9 h-9 rounded-full border-2 border-ink flex items-center justify-center font-display text-sm text-ink" style={{ background: ['#E8743B', '#8C8F98', '#7A4B2A'][i] }}>
                  {a.name.split(' ').map(w => w[0]).join('').slice(0, 2)}
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-semibold text-ink">{a.name}</span>
                  <span className="block text-[11px] text-ink/60">{a.label} · {a.email}</span>
                </span>
              </label>
            ))}
          </fieldset>

          <button type="submit" className="banner-btn w-full" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
          <p className="text-[10px] text-ink/50 text-center">
            Conceptual dashboard using sample data. No real accounts or credentials.
          </p>
        </form>
      </div>
    </div>
  );
}
