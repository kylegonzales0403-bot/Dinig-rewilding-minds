import { useCallback, useEffect, useMemo, useState } from 'react';
import { Bell, Check, ChevronRight, CircleAlert, FileText, MessageSquare, Send, ShieldCheck } from 'lucide-react';
import type { Role } from '@/data/dinig';
import { supabase } from '@/lib/supabase';
import { fmtDate, fmtDateTime, INPUT, LABEL, PRIMARY, GHOST } from '@/data/engage';
import { Empty, Panel, Pill } from '@/components/insights/Kit';
import { PageHead } from '@/components/insights/Viz';

type GrievanceStatus = 'Received' | 'In review' | 'Awaiting employee' | 'Resolved';
type Grievance = {
  id: string;
  employee_id: string;
  assigned_to: string | null;
  category: string;
  subject: string;
  details: string;
  status: GrievanceStatus;
  created_at: string;
  updated_at: string;
};
type CaseMessage = { id: string; grievance_id: string; author_id: string; content: string; created_at: string };
type GrievanceEvent = {
  id: string;
  grievance_id: string;
  actor_id: string | null;
  event_type: 'status' | 'assignment';
  old_status: GrievanceStatus | null;
  new_status: GrievanceStatus | null;
  old_assigned_to: string | null;
  new_assigned_to: string | null;
  created_at: string;
};
type Notification = { id: string; grievance_id: string; kind: string; message: string; read_at: string | null; created_at: string };
type Profile = { id: string; display_name: string; app_role: string };

const STATUSES: GrievanceStatus[] = ['Received', 'In review', 'Awaiting employee', 'Resolved'];
const CATEGORIES = ['Workplace conduct', 'Harassment or discrimination', 'Pay or benefits', 'Workload or scheduling', 'Workplace safety', 'Other'];
const EMPTY_CASES: Grievance[] = [];
const colorFor = (status: GrievanceStatus) => status === 'Resolved' ? '#10B981' : status === 'Received' ? '#F59E0B' : '#0EA5E9';

function useGrievanceData(role: Role, userId: string | null) {
  const [cases, setCases] = useState<Grievance[]>(EMPTY_CASES);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    if (!supabase || !userId) {
      setCases([]);
      setNotifications([]);
      setProfiles([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    const [{ data: caseRows, error: caseError }, { data: profileRows, error: profileError }] = await Promise.all([
      supabase.from('employee_grievances').select('*').order('updated_at', { ascending: false }),
      supabase.from('profiles').select('id, display_name, app_role'),
    ]);
    if (caseError) {
      setError('Could not load grievances. Confirm the latest Supabase migration is applied and try again.');
      setCases([]);
      setLoading(false);
      return;
    }
    if (profileError) {
      setError('Grievances loaded, but employee names could not be resolved.');
    }
    setCases((caseRows ?? []) as Grievance[]);
    setProfiles((profileRows ?? []) as Profile[]);
    if (role === 'Employee') {
      const { data: noticeRows, error: noticeError } = await supabase
        .from('employee_notifications').select('*').order('created_at', { ascending: false }).limit(50);
      if (noticeError) setError('Could not load your notifications.');
      setNotifications((noticeRows ?? []) as Notification[]);
    } else {
      setNotifications([]);
    }
    setLoading(false);
  }, [role, userId]);

  useEffect(() => { void refresh(); }, [refresh]);

  useEffect(() => {
    if (!supabase || !userId) return;
    const channel = supabase.channel(`grievances-${userId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'employee_grievances' }, () => { void refresh(); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'employee_grievance_messages' }, () => { void refresh(); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'employee_notifications', filter: `recipient_id=eq.${userId}` }, () => { void refresh(); })
      .subscribe();
    return () => { void supabase?.removeChannel(channel); };
  }, [refresh, userId]);

  const markAllRead = async () => {
    if (!supabase || !userId) return;
    const { error: updateError } = await supabase.from('employee_notifications')
      .update({ read_at: new Date().toISOString() }).eq('recipient_id', userId).is('read_at', null);
    if (updateError) {
      setError('Could not mark notifications as read. Please try again.');
      return;
    }
    await refresh();
  };

  return { cases, notifications, profiles, loading, error, setError, refresh, markAllRead };
}

export function EmployeeDashboard({ userId, onOpenGrievances, onOpenWorkHub }: {
  userId: string | null;
  onOpenGrievances: () => void;
  onOpenWorkHub: () => void;
}) {
  const data = useGrievanceData('Employee', userId);
  const unread = data.notifications.filter((item) => !item.read_at).length;
  const activeCases = data.cases.filter((item) => item.status !== 'Resolved').length;
  return (
    <div className="space-y-4">
      <PageHead title="Your employee dashboard" sub="A private place for your employee file, workplace concerns, and updates from HR." />
      {!supabase || !userId ? (
        <div role="status" className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Sign in with an authenticated employee account and connect the approved database to view private files, submit grievances, and receive notifications. Demo data is not used for confidential reports.
        </div>
      ) : (
        <>
          {data.error && <p role="alert" className="text-sm font-medium text-rose-700">{data.error}</p>}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="glass-tile p-4"><div className="text-xs font-semibold text-neutral-600">Active grievances</div><div className="mt-1 text-3xl font-semibold text-[#B8003F]">{activeCases}</div></div>
            <div className="glass-tile p-4"><div className="text-xs font-semibold text-neutral-600">Unread updates</div><div className="mt-1 text-3xl font-semibold text-[#B8003F]">{unread}</div></div>
            <button type="button" onClick={onOpenWorkHub} className="glass-tile p-4 text-left"><div className="text-xs font-semibold text-neutral-600">Employee file</div><div className="mt-1 flex items-center gap-2 text-sm font-semibold text-[#B8003F]">Open your file <ChevronRight size={15} /></div></button>
          </div>
          <Panel title="Updates from HR" hint="Only your grievance updates are shown here" action={unread > 0 ? <button className={GHOST} onClick={() => void data.markAllRead()}><Check size={13} />Mark all read</button> : undefined}>
            {data.loading ? <p className="text-sm text-neutral-500">Loading your updates…</p> : data.notifications.length ? (
              <ul className="divide-y divide-neutral-100">
                {data.notifications.slice(0, 6).map((item) => (
                  <li key={item.id} className="flex items-start gap-3 py-3">
                    <Bell size={16} className={item.read_at ? 'mt-0.5 text-neutral-400' : 'mt-0.5 text-[#B8003F]'} />
                    <div className="min-w-0 flex-1"><p className="text-sm text-neutral-800">{item.message}</p><p className="mt-1 text-xs text-neutral-500">{fmtDateTime(item.created_at)}</p></div>
                    {!item.read_at && <span className="mt-1 h-2 w-2 rounded-full bg-[#B8003F]" aria-label="Unread" />}
                  </li>
                ))}
              </ul>
            ) : <Empty>No updates yet. HR updates about your grievance will appear here.</Empty>}
            <button type="button" onClick={onOpenGrievances} className={`${PRIMARY} mt-2`}>Open grievances <ChevronRight size={14} /></button>
          </Panel>
        </>
      )}
      <p className="text-xs text-neutral-500">Anonymous suggestions are separate from confidential grievances. Grievances are linked to your account so you can follow the response.</p>
    </div>
  );
}

export default function Grievances({ role, userId }: { role: Role; userId: string | null }) {
  const data = useGrievanceData(role, userId);
  const [selectedId, setSelectedId] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [subject, setSubject] = useState('');
  const [details, setDetails] = useState('');
  const [reply, setReply] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const isEmployee = role === 'Employee';
  const isManager = role === 'Manager';
  const selected = data.cases.find((item) => item.id === selectedId) ?? data.cases[0];
  const profileMap = useMemo(() => new Map(data.profiles.map((profile) => [profile.id, profile])), [data.profiles]);
  const coordinators = data.profiles.filter((profile) => profile.app_role === 'Coordinator');
  const [messages, setMessages] = useState<CaseMessage[]>([]);
  const [events, setEvents] = useState<GrievanceEvent[]>([]);
  const setDataError = data.setError;

  useEffect(() => {
    if (!supabase || !selected) { setMessages([]); setEvents([]); return; }
    let active = true;
    void Promise.all([
      supabase.from('employee_grievance_messages').select('*').eq('grievance_id', selected.id).order('created_at'),
      supabase.from('employee_grievance_events').select('*').eq('grievance_id', selected.id).order('created_at', { ascending: false }),
    ]).then(([{ data: messageRows, error: messageError }, { data: eventRows, error: eventError }]) => {
        if (!active) return;
        if (messageError) { setDataError('Could not load the grievance conversation.'); setMessages([]); }
        else setMessages((messageRows ?? []) as CaseMessage[]);
        if (eventError) { setDataError('Could not load grievance history.'); setEvents([]); }
        else setEvents((eventRows ?? []) as GrievanceEvent[]);
      });
    return () => { active = false; };
  }, [selected, setDataError]);

  const submitGrievance = async () => {
    const cleanSubject = subject.trim();
    const cleanDetails = details.trim();
    if (!supabase || !userId || !cleanSubject || !cleanDetails || submitting) return;
    setSubmitting(true);
    const { data: made, error: submitError } = await supabase.from('employee_grievances')
      .insert({ employee_id: userId, category, subject: cleanSubject, details: cleanDetails })
      .select('*').single();
    setSubmitting(false);
    if (submitError || !made) {
      setDataError('Your grievance was not saved. Please try again or contact HR through an approved channel.');
      return;
    }
    setSubject('');
    setDetails('');
    setSelectedId(made.id);
    await data.refresh();
  };

  const sendReply = async () => {
    if (!supabase || !userId || !selected || !reply.trim() || submitting) return;
    setSubmitting(true);
    const { error: replyError } = await supabase.from('employee_grievance_messages')
      .insert({ grievance_id: selected.id, author_id: userId, content: reply.trim() });
    setSubmitting(false);
    if (replyError) {
      setDataError('Your message was not sent. Confirm that you are allowed to access this case and try again.');
      return;
    }
    setReply('');
    const { data: rows } = await supabase.from('employee_grievance_messages')
      .select('*').eq('grievance_id', selected.id).order('created_at');
    setMessages((rows ?? []) as CaseMessage[]);
  };

  const updateCase = async (patch: { status?: GrievanceStatus; assigned_to?: string | null }) => {
    if (!supabase || !selected) return;
    const { data: updated, error: updateError } = await supabase.from('employee_grievances')
      .update(patch).eq('id', selected.id).select('*').maybeSingle();
    if (updateError || !updated) {
      setDataError('The case update was not saved. Check your access and try again.');
      return;
    }
    await data.refresh();
  };

  if (!supabase || !userId) {
    return (
      <div className="space-y-3">
        <PageHead title="Confidential grievances" sub="Submit and follow up on a workplace concern privately." />
        <div role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Confidential grievances require an authenticated account and the latest Supabase migration. They are not saved to this browser or demo storage.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHead title="Confidential grievances" sub={isEmployee ? 'Submit a workplace concern and follow its status through a private case conversation.' : isManager ? 'Review all cases, assign them to HR Coordinators, and oversee resolution.' : 'Work only on grievances assigned to you. HR Managers oversee assignments and all cases.'} />
      {data.error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">{data.error}</p>}
      {isEmployee && (
        <Panel title="Submit a grievance" hint="Your report is linked to your account and visible only to you and authorized HR staff.">
          <div className="grid gap-3 md:grid-cols-2">
            <div><label className={LABEL} htmlFor="grievance-category">Category</label><select id="grievance-category" className={INPUT} value={category} onChange={(event) => setCategory(event.target.value)}>{CATEGORIES.map((item) => <option key={item}>{item}</option>)}</select></div>
            <div><label className={LABEL} htmlFor="grievance-subject">Subject</label><input id="grievance-subject" className={INPUT} maxLength={160} value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="Briefly describe the issue" /></div>
            <div className="md:col-span-2"><label className={LABEL} htmlFor="grievance-details">What happened?</label><textarea id="grievance-details" className={`${INPUT} min-h-28 resize-y`} maxLength={5000} value={details} onChange={(event) => setDetails(event.target.value)} placeholder="Share relevant details, dates, and what support you are seeking." /></div>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="flex items-start gap-2 text-xs text-neutral-600"><ShieldCheck size={15} className="mt-0.5 shrink-0 text-emerald-700" />This is confidential, not anonymous. For immediate danger or emergencies, use the appropriate urgent support channel.</p>
            <button type="button" className={PRIMARY} disabled={!subject.trim() || !details.trim() || submitting} onClick={() => void submitGrievance()}><Send size={14} />{submitting ? 'Submitting…' : 'Submit confidentially'}</button>
          </div>
        </Panel>
      )}
      <div className="grid items-start gap-4 lg:grid-cols-12">
        <Panel className="lg:col-span-4" title={isEmployee ? 'Your cases' : 'Case queue'} hint={isManager ? 'All submitted grievances' : isEmployee ? 'Only you can see your submissions' : 'Cases assigned to you'}>
          {data.loading ? <p className="text-sm text-neutral-500">Loading cases…</p> : data.cases.length ? (
            <ul className="space-y-2">
              {data.cases.map((item) => (
                <li key={item.id}>
                  <button type="button" aria-pressed={selected?.id === item.id} onClick={() => setSelectedId(item.id)} className={`w-full rounded-xl border p-3 text-left transition ${selected?.id === item.id ? 'border-[#B8003F] bg-rose-50/70' : 'border-neutral-200 bg-white hover:bg-neutral-50'}`}>
                    <span className="flex items-start justify-between gap-2"><span className="min-w-0"><span className="block truncate text-sm font-semibold text-neutral-900">{item.subject}</span><span className="mt-1 block text-xs text-neutral-500">{isEmployee ? item.category : profileMap.get(item.employee_id)?.display_name ?? 'Employee'} · {fmtDate(item.created_at)}</span></span><Pill color={colorFor(item.status)}>{item.status}</Pill></span>
                  </button>
                </li>
              ))}
            </ul>
          ) : <Empty>{isEmployee ? 'No grievances submitted yet.' : 'No cases are currently visible to your role.'}</Empty>}
        </Panel>
        <Panel className="lg:col-span-8" title={selected?.subject ?? 'Select a grievance'} hint={selected ? `${selected.category} · Submitted ${fmtDate(selected.created_at)}` : 'Case details and messages'}>
          {!selected ? <Empty>Select a case to review its details.</Empty> : (
            <div className="space-y-4">
              <div className="rounded-xl bg-neutral-50 p-3 text-sm leading-relaxed text-neutral-800 whitespace-pre-wrap">{selected.details}</div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-600">
                <Pill color={colorFor(selected.status)}>{selected.status}</Pill>
                {!isEmployee && <span>Reported by {profileMap.get(selected.employee_id)?.display_name ?? 'Employee'}</span>}
                {isEmployee && <span>Assigned to {selected.assigned_to ? profileMap.get(selected.assigned_to)?.display_name ?? 'HR Coordinator' : 'Not assigned yet'}</span>}
                <span className="ml-auto">Updated {fmtDate(selected.updated_at)}</span>
              </div>
              {!isEmployee && (
                <div className="flex flex-wrap gap-3 rounded-xl border border-neutral-200 p-3">
                  <div><label className={LABEL} htmlFor="grievance-status">Case status</label><select id="grievance-status" className={`${INPUT} min-w-48`} value={selected.status} onChange={(event) => void updateCase({ status: event.target.value as GrievanceStatus })}>{STATUSES.map((status) => <option key={status}>{status}</option>)}</select></div>
                  {isManager && <div><label className={LABEL} htmlFor="grievance-assignee">Assigned HR Coordinator</label><select id="grievance-assignee" className={`${INPUT} min-w-56`} value={selected.assigned_to ?? ''} onChange={(event) => void updateCase({ assigned_to: event.target.value || null })}><option value="">Unassigned</option>{coordinators.map((profile) => <option key={profile.id} value={profile.id}>{profile.display_name}</option>)}</select></div>}
                </div>
              )}
              <section aria-label="Grievance history" className="rounded-xl border border-neutral-200 p-3">
                <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-neutral-900"><FileText size={15} />Case history</h3>
                {events.length ? (
                  <ol className="space-y-2">
                    {events.map((event) => {
                      const actor = event.actor_id === userId ? 'You' : profileMap.get(event.actor_id ?? '')?.display_name ?? 'HR';
                      const description = event.event_type === 'status'
                        ? `Status changed from ${event.old_status ?? 'unknown'} to ${event.new_status ?? 'unknown'}.`
                        : `Assignment changed from ${event.old_assigned_to ? profileMap.get(event.old_assigned_to)?.display_name ?? 'HR Coordinator' : 'unassigned'} to ${event.new_assigned_to ? profileMap.get(event.new_assigned_to)?.display_name ?? 'HR Coordinator' : 'unassigned'}.`;
                      return <li key={event.id} className="flex flex-wrap items-baseline gap-x-2 text-xs text-neutral-700"><span className="font-semibold">{actor}</span><span>{description}</span><time className="text-neutral-400">{fmtDateTime(event.created_at)}</time></li>;
                    })}
                  </ol>
                ) : <p className="text-xs text-neutral-500">No case changes recorded yet.</p>}
              </section>
              <section aria-label="Private case conversation">
                <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-neutral-900"><MessageSquare size={15} />Private case conversation</h3>
                <ul className="max-h-72 space-y-2 overflow-y-auto rounded-xl border border-neutral-100 bg-white p-3">
                  {messages.map((message) => (
                    <li key={message.id} className={`max-w-[90%] rounded-xl p-3 text-sm ${message.author_id === userId ? 'ml-auto bg-rose-50 text-neutral-800' : 'bg-neutral-100 text-neutral-800'}`}>
                      <p className="mb-1 text-[11px] font-semibold text-neutral-500">{message.author_id === userId ? 'You' : profileMap.get(message.author_id)?.display_name ?? 'HR'} · {fmtDateTime(message.created_at)}</p>
                      <p className="whitespace-pre-wrap">{message.content}</p>
                    </li>
                  ))}
                  {!messages.length && <li className="py-3 text-center text-xs text-neutral-500"><FileText size={14} className="mx-auto mb-1" />No messages yet. Use this private thread for case updates.</li>}
                </ul>
                {selected.status !== 'Resolved' && (
                  <div className="mt-3 flex items-end gap-2">
                    <label className="sr-only" htmlFor="grievance-reply">Write a private case message</label>
                    <textarea id="grievance-reply" className={`${INPUT} min-h-12 resize-y`} maxLength={5000} value={reply} onChange={(event) => setReply(event.target.value)} placeholder="Write a private update…" />
                    <button type="button" className={PRIMARY} disabled={!reply.trim() || submitting} onClick={() => void sendReply()}><Send size={14} />Send</button>
                  </div>
                )}
              </section>
            </div>
          )}
        </Panel>
      </div>
      {isEmployee && data.notifications.length > 0 && (
        <Panel title="Notifications" hint={`${data.notifications.filter((item) => !item.read_at).length} unread update(s)`} action={data.notifications.some((item) => !item.read_at) ? <button className={GHOST} onClick={() => void data.markAllRead()}><Check size={13} />Mark read</button> : undefined}>
          <ul className="space-y-2">{data.notifications.slice(0, 8).map((item) => <li key={item.id} className="flex items-start gap-2 text-sm"><CircleAlert size={14} className="mt-0.5 text-[#B8003F]" /><span className="flex-1">{item.message}</span><button type="button" className="text-xs text-[#B8003F] underline" onClick={() => setSelectedId(item.grievance_id)}>Open case</button><time className="shrink-0 text-xs text-neutral-500">{fmtDate(item.created_at)}</time></li>)}</ul>
        </Panel>
      )}
    </div>
  );
}
