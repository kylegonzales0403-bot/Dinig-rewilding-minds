import { useState } from 'react';
import { Facebook, Instagram, Mail, Phone, X } from 'lucide-react';
import { Logo } from './OfficeCards';

const to = (id: string) => (id === 'top' ? window.scrollTo({ top: 0, behavior: 'smooth' }) : document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
const NAV: [string, string][] = [['Home', 'top'], ['About Us', 'about'], ['Features', 'features'], ['How It Works', 'how']];

export function PublicNav() {
  return (
    <nav aria-label="Site" className="hidden items-center gap-1 md:flex">
      {NAV.map(([l, id]) => <button key={id} onClick={() => to(id)} className="rounded-full px-3 py-1.5 text-sm font-semibold text-[#5E0020] transition hover:bg-[#5E0020]/10">{l}</button>)}
    </nav>
  );
}

const FEATS: [string, string][] = [
  ['Home dashboard', 'One landing screen with HR metrics, a live activity feed and shortcuts to every section.'],
  ['Anonymous suggestion box', 'Employees speak up without a name attached; HR replies and tracks each item to resolution.'],
  ['People directory', 'Find teammates, check availability, open direct conversations and send recognition.'],
  ['Engagement insights', 'Pulse surveys, response times and engagement trends that show whether HR is making a difference.'],
];
const STEPS: [string, string][] = [
  ['Employees', 'Use your private employee dashboard, review your own employee file, submit a confidential grievance or an anonymous suggestion, and get updates from HR.'],
  ['HR', 'HR Coordinators work assigned grievances and can review employee records. HR Managers oversee all cases, assign grievances, maintain employee records and review reports.'],
  ['Everyone', 'Follow the DINIG cycle from TINIG (voice) to UNLAD (improve) and watch the metrics move.'],
];

export function PublicSections() {
  return (
    <div className="relative z-10">
      <section id="about" className="scroll-mt-4 px-4 py-10 sm:px-8">
        <div className="mx-auto max-w-6xl overflow-hidden rounded-3xl text-white shadow-lg" style={{ backgroundImage: 'linear-gradient(90deg,rgba(43,0,14,.97),rgba(43,0,14,.93) 55%,rgba(43,0,14,.88)),url(/uploads/Homepage-share-tile.png)', backgroundSize: 'cover', backgroundPosition: 'center' }}>
          <div className="max-w-xl p-8 sm:p-12">
            <h2 className="text-2xl font-extrabold sm:text-3xl">About DINIG</h2>
            <p className="mt-3 text-sm leading-relaxed text-white/90">DINIG (Digital Interaction Network for Inclusive Growth) is a workplace platform built with Rewilding Minds. “Dinig” means listening: it gives employees a safe way to be heard and gives HR the tools to respond, act and measure the result.</p>
          </div>
        </div>
      </section>
      <section id="features" className="scroll-mt-4 px-4 py-6 sm:px-8">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-2xl font-extrabold">Features</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATS.map(([t, d]) => <div key={t} className="rounded-2xl border border-[#F0E2E4] bg-white p-4 shadow-sm"><div className="text-sm font-extrabold text-[#B8003F]">{t}</div><p className="mt-1 text-xs leading-relaxed text-slate-600">{d}</p></div>)}
          </div>
        </div>
      </section>
      <section id="how" className="scroll-mt-4 px-4 py-6 sm:px-8">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-2xl font-extrabold">How it works</h2>
          <ol className="mt-4 grid gap-4 md:grid-cols-3">
            {STEPS.map(([t, d], i) => <li key={t} className="rounded-2xl border border-[#F0E2E4] bg-white p-4 shadow-sm"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#B8003F] text-xs font-extrabold text-white">{i + 1}</span><div className="mt-2 text-sm font-extrabold">{t}</div><p className="mt-1 text-xs leading-relaxed text-slate-600">{d}</p></li>)}
          </ol>
        </div>
      </section>
    </div>
  );
}

type Page = { title: string; items: [string, string][]; faq?: boolean };
const PAGES: Record<string, Page> = {
  terms: { title: 'Terms and Conditions', items: [
    ['Acceptable use', 'Use DINIG only for work-related communication. Harassment, hate speech and sharing other people’s private data are not allowed.'],
    ['Your account', 'Keep your password private. You are responsible for activity under your account.'],
    ['Anonymous suggestions', 'Anonymous does not mean unmoderated. Threats or abuse may be removed by HR.'],
    ['Changes', 'These terms may be updated; continued use means you accept the update. (Draft for a school project, to be reviewed before real use.)'],
  ] },
  help: { title: 'Help Center', items: [
    ['Getting started', 'Sign up on the landing page, then you land on Home. Use Quick access to reach any section.'],
    ['Send a suggestion', 'Home → Overview → Anonymous suggestion box. Pick a type, write your message and press Send anonymously.'],
    ['Can’t log in?', 'Use “Forgot password?” on the login screen. A reset link goes to your email.'],
    ['Still stuck?', 'Open Contact Us and reach HR or system support.'],
  ] },
  contact: { title: 'Contact Us', items: [
    ['Phone', '1300 788 912 (Rewilding Minds)'],
    ['Website', 'rewildingminds.com.au/contact-us'],
    ['HR / system support', 'Submit a confidential grievance for a private case conversation, or use the anonymous suggestion box for general feedback.'],
  ] },
  privacy: { title: 'Privacy Policy', items: [
    ['What we collect', 'Your name, work email, password (stored hashed) and the messages or kudos you choose to share.'],
    ['Suggestions', 'Stored without a name or account link. Message content may still identify the person who submitted it; avoid including identifying details.'],
    ['Never sold', 'Your information is never sold or shared with advertisers.'],
  ] },
  faq: { title: 'FAQs', faq: true, items: [
    ['How do I sign up?', 'Choose “Get started free” on the landing page and enter your name, work email and password.'],
    ['How do I reset my password?', 'On the login screen choose “Forgot password?”, enter your email and follow the link we send.'],
    ['Is my suggestion really anonymous?', 'The suggestion row is stored without an account ID, but message content may identify you. Avoid names and identifying details. Use a confidential grievance if you need a private response.'],
    ['How do kape beans work?', 'Beans are points you give coworkers as thanks. Open People, choose a teammate, and select Send kudos.'],
  ] },
};
const LINKS: [string, string][] = [['Terms and Conditions', 'terms'], ['Help Center', 'help'], ['Contact Us', 'contact'], ['Privacy Policy', 'privacy'], ['FAQs', 'faq']];

export function PublicFooter({ compact, onPrivacy }: { compact?: boolean; onPrivacy?: () => void }) {
  const [open, setOpen] = useState('');
  const pg = PAGES[open];
  return (
    <footer className={`relative z-10 border-t border-[#F0E2E4] bg-white/80 px-4 py-6 ${compact ? 'mt-2' : 'mt-8'}`}>
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 md:flex-row md:justify-between">
        <div className="flex items-center gap-2"><Logo size={30} /><div className="text-xs leading-tight"><b className="text-sm">dinig</b><br />by Rewilding Minds</div></div>
        <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs font-semibold text-slate-600">
          {LINKS.map(([l, id]) => <li key={id}><button onClick={() => (id === 'privacy' && onPrivacy ? onPrivacy() : setOpen(id))} className="transition hover:text-[#B8003F] hover:underline">{l}</button></li>)}
        </ul>
        <div className="flex items-center gap-2 text-[#5E0020]">
          <a aria-label="Facebook" href="https://www.facebook.com/rewildingminds" target="_blank" rel="noreferrer" className="rounded-full p-2 transition hover:bg-[#5E0020]/10"><Facebook size={16} /></a>
          <a aria-label="Instagram" href="https://www.instagram.com/rewildingminds/" target="_blank" rel="noreferrer" className="rounded-full p-2 transition hover:bg-[#5E0020]/10"><Instagram size={16} /></a>
          <a aria-label="Call 1300 788 912" href="tel:1300788912" className="rounded-full p-2 transition hover:bg-[#5E0020]/10"><Phone size={16} /></a>
          <a aria-label="Contact page" href="https://rewildingminds.com.au/contact-us/" target="_blank" rel="noreferrer" className="rounded-full p-2 transition hover:bg-[#5E0020]/10"><Mail size={16} /></a>
        </div>
      </div>
      <p className="mt-3 text-center text-[11px] text-slate-400">Made for remote HR Coordinators – because you also deserve to be heard.</p>
      {pg && (
        <div role="dialog" aria-modal="true" aria-label={pg.title} className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setOpen('')}>
          <div className="modal-in relative max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setOpen('')} aria-label="Close" className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400 hover:bg-slate-100"><X size={18} /></button>
            <h2 className="text-lg font-extrabold">{pg.title}</h2>
            <div className="mt-4 space-y-2.5">
              {pg.items.map(([t, d]) => pg.faq
                ? <details key={t} className="rounded-2xl bg-[#FFF9F5] p-3 ring-1 ring-[#F0E2E4]"><summary className="cursor-pointer text-sm font-bold">{t}</summary><p className="mt-1 text-xs leading-relaxed text-slate-600">{d}</p></details>
                : <div key={t} className="rounded-2xl bg-[#FFF9F5] p-3 ring-1 ring-[#F0E2E4]"><div className="text-sm font-bold">{t}</div><p className="mt-1 text-xs leading-relaxed text-slate-600">{d}</p></div>)}
            </div>
          </div>
        </div>
      )}
    </footer>
  );
}
