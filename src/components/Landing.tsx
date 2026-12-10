import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowLeft, ArrowRight, Eye, EyeOff, MailCheck, ShieldCheck, X } from 'lucide-react';
import { Logo } from './OfficeCards';
import QLanding from './QLanding';

import { supabase } from '../lib/supabase';
import { DEMO_ACCOUNTS } from '@/data/demoAccounts';
import { isRole } from '@/data/dinig';
import type { Role } from '@/data/dinig';

type Mode = 'landing' | 'login' | 'signup' | 'forgot' | 'reset';
const LOCAL_DEMO_ENABLED = import.meta.env.DEV;



const PRIVACY_SECTIONS = [
  { t: 'What we collect', d: 'Real accounts use your name and work email. Local demo accounts use fictional identities and fixed test credentials only.' },
  { t: 'How it is protected', d: 'Real accounts use Supabase authentication, which stores passwords as one-way hashes. Local demo accounts are fictional test credentials only and must never be used for real people.' },
  { t: 'Who can see your data', d: 'Suggestions are stored without an account ID, but details in the message may identify you. Grievances and employee files are linked to your account: you can see your own file and cases, assigned HR Coordinators can work on their cases, and HR Managers oversee all cases and maintain employee files.' },
  { t: 'Your rights', d: 'You can update your profile at any time, and you may ask for your account to be removed. Forgot your password? Use "Forgot password?" on the login screen — a reset link goes only to your own email.' },
  { t: 'No selling, ever', d: 'Your information is never sold, rented or shared with advertisers. It stays inside DINIG, used only to run the office you signed up for.' },
];

export default function Landing({ onEnter }: { onEnter: (name: string, role?: Role, userId?: string | null) => void }) {
  const [mode, setMode] = useState<Mode>('landing');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  useEffect(() => {
    if (!supabase) return;
    const db = supabase;
    const { data: sub } = db.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') { setMode('reset'); setErr(''); setNotice(''); }
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const go = (m: Mode) => {
    if (!supabase && m === 'signup') {
      setMode('login');
      setErr('Local demo account creation is disabled. Choose a preconfigured demo account below.');
      setNotice('');
      return;
    }
    setMode(m);
    setErr('');
    setNotice('');
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErr('');
    const mail = email.trim().toLowerCase();
    if (mode === 'forgot') {
      if (!mail.includes('@')) return setErr('Please enter a valid email address.');
      if (!supabase) {
        setNotice('Password reset is unavailable for local demo accounts. Use one of the credentials in the demo account list.');
        return;
      }
      setBusy(true);
      try {
        const { error } = await supabase.auth.resetPasswordForEmail(mail, { redirectTo: window.location.origin });
        if (error) throw error;
        setNotice('Reset link sent. Check your inbox — the link lets you set a new password.');
      } catch (e2) {
        setErr(e2 instanceof Error ? e2.message : 'Could not send the reset link. Try again.');
      } finally { setBusy(false); }
      return;
    }
    if (mode === 'reset') {
      if (pass.length < 6) return setErr('New password must be at least 6 characters.');
      if (!supabase) return setErr('Password reset needs the connected database.');
      setBusy(true);
      try {
        const { error } = await supabase.auth.updateUser({ password: pass });
        if (error) throw error;
        const { data } = await supabase.auth.getUser();
        const mail2 = data.user?.email || '';
        const { data: prof } = await supabase.from('profiles').select('display_name, app_role').eq('id', data.user!.id).maybeSingle();
        onEnter(prof?.display_name || mail2.split('@')[0], isRole(prof?.app_role) ? prof.app_role : 'Employee', data.user?.id ?? null);
      } catch (e2) {
        setErr(e2 instanceof Error ? e2.message : 'Could not update the password. Try again.');
      } finally { setBusy(false); }
      return;
    }
    if (mode === 'signup') {
      if (!name.trim()) return setErr('Please enter your name.');
      if (!mail.includes('@')) return setErr('Please enter a valid email address.');
      if (pass.length < 6) return setErr('Password must be at least 6 characters.');
    } else if (!mail.includes('@') || !pass) {
      return setErr('Please enter your email and password.');
    }
    if (LOCAL_DEMO_ENABLED) {
      const account = DEMO_ACCOUNTS.find((item) => item.email === mail && item.password === pass);
      if (account) {
        onEnter(account.name, account.role);
        return;
      }
    }
    if (!supabase) {
      if (mode === 'signup') {
        return setErr('Local demo account creation is disabled. Use one of the preconfigured accounts.');
      }
      return setErr('Authentication is not configured. Start the app in development mode for demo accounts or configure Supabase.');
    }
    setBusy(true);
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({ email: mail, password: pass, options: { data: { display_name: name.trim() } } });
        if (error) throw error;
        if (!data.user) throw new Error('Account creation did not return a user. Please try again.');
        if (!data.session) {
          setMode('login');
          setPass('');
          setNotice('Account created. Check your work email to confirm it, then log in.');
          return;
        }
        onEnter(name.trim(), 'Employee', data.user.id);
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email: mail, password: pass });
        if (error) throw error;
        const { data: prof } = await supabase
          .from('profiles')
          .select('display_name, app_role')
          .eq('id', data.user!.id)
          .maybeSingle();
        onEnter(prof?.display_name || mail.split('@')[0], isRole(prof?.app_role) ? prof.app_role : 'Employee', data.user!.id);
      }
    } catch (e2) {
      const msg = e2 instanceof Error ? e2.message : 'Something went wrong. Try again.';
      setErr(msg.includes('already registered') ? 'That email already has an account. Log in instead.' : msg);
    } finally {
      setBusy(false);
    }
  };

  const field = 'liquid-input w-full rounded-xl border border-[#F0E2E4] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#B8003F] focus:ring-2 focus:ring-[#B8003F]/20 transition';
  const grad = 'linear-gradient(135deg,#F2A93B,#E8503A 60%,#B8003F)';

  const privacyLine = (
    <button type="button" onClick={() => setShowPrivacy(true)} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#16A34A]/8 px-3 py-2.5 text-center text-[11px] font-semibold leading-snug text-[#166534] ring-1 ring-[#16A34A]/25 transition hover:bg-[#16A34A]/15">
      <ShieldCheck size={16} className="shield-pulse shrink-0 text-[#16A34A]" />
      <span>
        Your information is protected and kept confidential.{' '}
        <span className="font-bold underline decoration-[#16A34A]/50 underline-offset-2">Read our Privacy Policy</span>
      </span>
    </button>
  );

  const privacyModal = showPrivacy ? (
    <div role="dialog" aria-modal="true" aria-label="Privacy policy" className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setShowPrivacy(false)}>
      <div className="liquid-glass modal-in relative max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#F0E2E4] bg-white p-6 shadow-2xl sm:p-8" onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={() => setShowPrivacy(false)} aria-label="Close privacy policy" className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600">
          <X size={18} />
        </button>
        <div className="flex items-center gap-2.5">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#16A34A]/12">
            <ShieldCheck size={24} className="shield-pulse text-[#16A34A]" />
          </span>
          <div>
            <h2 className="text-lg font-extrabold leading-tight">Privacy & Data Protection</h2>
            <p className="text-xs text-slate-500">How DINIG keeps your information safe.</p>
          </div>
        </div>
        <div className="mt-4 space-y-3.5">
          {PRIVACY_SECTIONS.map((s) => (
            <div key={s.t} className="rounded-2xl bg-[#FFF9F5] p-3.5 ring-1 ring-[#F0E2E4]">
              <div className="text-sm font-extrabold text-[#166534]">{s.t}</div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{s.d}</p>
            </div>
          ))}
          <p className="text-center text-[11px] font-semibold text-[#16A34A]">Your information is protected and kept confidential.</p>
        </div>
        <button type="button" onClick={() => setShowPrivacy(false)} className="mt-5 w-full rounded-xl py-2.5 text-sm font-extrabold text-white shadow transition hover:brightness-110" style={{ background: grad }}>
          Got it
        </button>
      </div>
    </div>
  ) : null;

  if ((mode as string) === 'landing') {
    return (
      <>
        <QLanding onLogin={() => go('login')} onSignup={() => go('signup')} onPrivacy={() => setShowPrivacy(true)} />
        {privacyModal}
      </>
    );
  }

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#FFF9F5] text-[#2B2B33]">
      <header className="rise-in relative z-10 flex items-center justify-between px-4 py-3 sm:px-8">
        <div className="flex items-center gap-2">
          <Logo size={38} />
          <div className="leading-none">
            <div className="text-xl font-extrabold tracking-tight">dinig</div>
            <div className="text-[9px] uppercase tracking-widest text-[#5E0020]/60">rewilding minds</div>
          </div>
        </div>
        {mode === 'landing' ? (
          <button onClick={() => go('login')} className="flex items-center gap-1.5 rounded-full border-2 border-[#5E0020] px-4 py-1.5 text-sm font-bold text-[#5E0020] transition hover:bg-[#5E0020] hover:text-white">
            Log in <ArrowRight size={14} />
          </button>
        ) : (
          <button onClick={() => go('landing')} className="flex items-center gap-1.5 rounded-full border-2 border-[#5E0020]/30 px-4 py-1.5 text-sm font-bold text-[#5E0020] transition hover:border-[#5E0020]">
            <ArrowLeft size={14} /> Home
          </button>
        )}
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-8 sm:px-8 lg:py-12">
        <div className="login-glass grid w-full max-w-5xl overflow-hidden rounded-[2rem] border-[3px] border-[#163F3A] bg-white shadow-[0_24px_70px_-28px_rgba(22,63,58,0.55)] lg:min-h-[620px] lg:grid-cols-2">
          <section className="flex items-center justify-center p-6 sm:p-10 lg:p-14">
            <div className="w-full max-w-md">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#B8003F] text-sm font-black text-white shadow-sm">D</span>
                <div className="leading-none">
                  <div className="text-lg font-extrabold tracking-tight text-[#173F3A]">dinig</div>
                  <div className="mt-1 text-[9px] font-semibold uppercase tracking-[0.18em] text-[#173F3A]/55">Rewilding Minds</div>
                </div>
              </div>
              <div className="mt-12">
                <h1 className="text-3xl font-extrabold tracking-tight text-[#172A2A] sm:text-4xl">{mode === 'signup' ? 'Create your account' : mode === 'login' ? 'Welcome back!' : mode === 'forgot' ? 'Reset your password' : 'Set a new password'}</h1>
                <p className="mt-2 text-sm text-slate-500">
                  {mode === 'signup' ? 'Join your organization in one connected workspace.'
                    : mode === 'login' ? 'Please log in to your account.'
                    : mode === 'forgot' ? 'Enter your work email and we’ll send you a reset link.'
                    : 'Choose a new password for your account.'}
                </p>
              </div>
              {mode !== 'landing' && (
                <form onSubmit={submit} className="mt-8">
                  {mode === 'signup' && (
                    <label className="block">
                      <span className="mb-1.5 block text-xs font-bold text-slate-600">Full name</span>
                      <input className={field} value={name} onChange={(e) => setName(e.target.value)} placeholder="Juan dela Cruz" autoComplete="name" />
                    </label>
                  )}
                  {mode !== 'reset' && (
                    <label className="mt-4 block">
                      <span className="mb-1.5 block text-xs font-bold text-slate-600">Work email</span>
                      <input className={field} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@rewildingminds.ph" autoComplete="email" />
                    </label>
                  )}
                  {mode === 'login' && supabase && (
                    <div className="mt-2 text-right">
                      <button type="button" onClick={() => go('forgot')} className="text-xs font-bold text-[#B8003F] transition hover:underline">Forgot password?</button>
                    </div>
                  )}
                  {mode !== 'forgot' && (
                    <label className="mt-4 block">
                      <span className="mb-1.5 block text-xs font-bold text-slate-600">{mode === 'reset' ? 'New password' : 'Password'}</span>
                      <span className="relative block">
                        <input className={field + ' pr-10'} type={show ? 'text' : 'password'} value={pass} onChange={(e) => setPass(e.target.value)} placeholder="••••••••" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
                        <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 transition hover:text-slate-600">{show ? <EyeOff size={15} /> : <Eye size={15} />}</button>
                      </span>
                    </label>
                  )}
                  {err && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-[#B8003F]">{err}</p>}
                  {notice && <p role="status" className="mt-3 flex items-start gap-2 rounded-lg bg-[#16A34A]/10 px-3 py-2 text-xs font-semibold text-[#166534]"><MailCheck size={14} className="mt-0.5 shrink-0 text-[#16A34A]" />{notice}</p>}
                  <button type="submit" disabled={busy} className="mt-6 w-full rounded-xl py-3 text-sm font-extrabold text-white shadow transition hover:-translate-y-0.5 hover:brightness-110 disabled:translate-y-0 disabled:opacity-50" style={{ background: grad }}>{busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : mode === 'login' ? 'Log in' : mode === 'forgot' ? 'Send reset link' : 'Save new password'}</button>
                  {mode === 'forgot' && <button type="button" onClick={() => go('login')} className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border-2 border-slate-200 py-2.5 text-sm font-bold text-slate-600 transition hover:bg-slate-50"><ArrowLeft size={14} /> Back to log in</button>}
                  {supabase && (mode === 'login' || mode === 'signup') && <p className="mt-5 text-center text-xs text-slate-500">{mode === 'signup' ? 'Already have an account? ' : 'New to DINIG? '}<button type="button" onClick={() => go(mode === 'signup' ? 'login' : 'signup')} className="font-bold text-[#B8003F] transition hover:underline">{mode === 'signup' ? 'Log in' : 'Create account'}</button></p>}
                  {mode !== 'reset' && privacyLine}
                </form>
              )}
              {LOCAL_DEMO_ENABLED && mode === 'login' && (
                <details className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3">
                  <summary className="cursor-pointer text-xs font-bold text-amber-950">Local demo accounts — testing only</summary>
                  <p className="mt-2 text-[11px] leading-relaxed text-amber-900">These fictional credentials are embedded for local testing. Never use them for real accounts or deploy them as authentication.</p>
                  <div className="mt-2 max-h-56 space-y-1 overflow-y-auto pr-1">
                    {DEMO_ACCOUNTS.map((account) => (
                      <button key={account.email} type="button" onClick={() => { setEmail(account.email); setPass(account.password); setErr(''); }} className="block w-full rounded-lg bg-white p-2 text-left text-[11px] hover:bg-amber-100">
                        <span className="block font-bold text-neutral-800">{account.name} · {account.role}</span>
                        <span className="mt-0.5 block break-all text-neutral-600">Email: {account.email}</span>
                        <span className="block break-all font-mono text-neutral-600">Password: {account.password}</span>
                      </button>
                    ))}
                  </div>
                </details>
              )}
            </div>
          </section>
          <aside className="relative hidden min-h-[620px] overflow-hidden lg:block" style={{ backgroundImage: "linear-gradient(150deg, rgba(6,49,38,0.06), rgba(5,49,39,0.22)), url('/uploads/cropped-Untitled-design-1.jpg')", backgroundPosition: 'center', backgroundSize: 'cover' }} aria-label="Rewilding Minds nature artwork">
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#073C30]/80 via-[#073C30]/20 to-transparent p-8 pt-32 text-white">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/75">Rewilding Minds</p>
              <p className="mt-2 max-w-xs text-2xl font-semibold leading-tight">A place where every voice is heard.</p>
            </div>
            <div className="absolute bottom-7 right-7 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#176256] shadow-lg" aria-hidden="true"><ArrowRight size={18} /></div>
          </aside>
        </div>
      </main>
      {privacyModal}
    </div>
  );
}
