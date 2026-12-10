import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ArrowRightLeft, BellRing, BookOpen, Briefcase, CheckCircle2, Circle, ClipboardList, FolderOpen, Plus, Send, ShieldCheck } from 'lucide-react';
import { COORDS, initials } from '@/data/dinig';
import type { Role } from '@/data/dinig';
import {
  AMBER, CRIMSON, EMERALD, GHOST, HANDOVER_ITEMS, INPUT, LABEL, PRIMARY, REASSIGN_STEPS, ROSE, SEED_RECORDS, SEED_REASSIGN, SEED_SOPS, SEED_TASKS, SKY,
  blankDocs, daysUntil, fmtDate, isHr, useTable,
} from '@/data/engage';
import type { EmployeeRecord, ReassignStatus, Reassignment, Sop, TableApi, WorkTask } from '@/data/engage';
import { EMP_STATUS } from '@/data/engage';
import { supabase } from '@/lib/supabase';
import { Avatar, Callout, CountUp, Empty, Frame, LockedPanel, Meter, Panel, Pill, Row, Seg, Stat } from '@/components/insights/Kit';
import { PageHead } from '@/components/insights/Viz';

type Sub = 'Records' | 'Reassignments' | 'Tasks' | 'SOPs';
const SUBS: Sub[] = ['Records', 'Reassignments', 'Tasks', 'SOPs'];
const STATUS_COLOR: Record<string, string> = { Active: EMERALD, 'On reassignment': AMBER, 'On leave': SKY, Separated: '#A3A3A3' };
const TASK_COLOR: Record<string, string> = { 'To do': '#737373', 'In progress': SKY, Done: EMERALD };
const TASK_STATES: WorkTask['status'][] = ['To do', 'In progress', 'Done'];

const gapsOf = (r: EmployeeRecord): string[] => [
  ...r.docs.filter((d) => !d.done).map((d) => d.name),
  ...(r.assignment.trim() ? [] : ['Current assignment']),
  ...(r.position.trim() ? [] : ['Position']),
];
const docPct = (r: EmployeeRecord): number => (r.docs.length ? Math.round((r.docs.filter((d) => d.done).length / r.docs.length) * 100) : 0);
const stepIndex = (s: ReassignStatus): number => (s === 'Completed' ? REASSIGN_STEPS.length : REASSIGN_STEPS.indexOf(s));

const ModeNote = ({ mode, error }: { mode: 'cloud' | 'device'; error: string }) => (
  <>
    {mode === 'device' && <Callout tone="sky" title="Saved on this device only.">Apply the WorkHub database migration to share these records with the whole team.</Callout>}
    {error && <p role="alert" className="text-xs font-semibold text-rose-600">{error}</p>}
  </>
);

/* ───────────────────────── Employee records ───────────────────────── */

function Records({ api, hr, canEdit, userId }: { api: TableApi<EmployeeRecord>; hr: boolean; canEdit: boolean; userId: string | null }) {
  const [f, setF] = useState({ employeeId: '', name: '', team: '', position: 'HR Coordinator', assignment: '' });
  const [busy, setBusy] = useState(false);
  const [employees, setEmployees] = useState<{ id: string; display_name: string }[]>([]);
  const rows = hr ? api.rows : userId ? api.rows.filter((r) => r.employee_id === userId) : [];

  useEffect(() => {
    if (!canEdit || !supabase) return;
    let active = true;
    void supabase.from('profiles').select('id, display_name, app_role').eq('app_role', 'Employee').order('display_name')
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setEmployees([]);
          return;
        }
        setEmployees((data ?? []).map((p) => ({ id: p.id, display_name: p.display_name })));
      });
    return () => { active = false; };
  }, [canEdit]);

  const create = async () => {
    if (!f.name.trim() || busy) return;
    setBusy(true);
    const made = await api.add({ employee_id: f.employeeId || null, name: f.name.trim(), team: f.team.trim(), position: f.position.trim(), assignment: f.assignment.trim(), status: 'Active', docs: blankDocs(false), notes: '' });
    setBusy(false);
    if (made) setF({ employeeId: '', name: '', team: '', position: 'HR Coordinator', assignment: '' });
  };
  const importRoster = async () => {
    setBusy(true);
    for (const c of COORDS) {
      await api.add({ employee_id: null, name: c.name, team: c.team, position: c.role, assignment: `${c.team} desk`, status: 'Active', docs: blankDocs(false), notes: '' });
    }
    setBusy(false);
  };
  const toggleDoc = (r: EmployeeRecord, i: number) => {
    if (!canEdit) return;
    void api.update(r.id, { docs: r.docs.map((d, j) => (j === i ? { ...d, done: !d.done } : d)) });
  };

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      {canEdit && (
        <Panel className="lg:col-span-4" title="Add an employee record" hint="One place for profile, assignment and documents">
          <div className="space-y-2.5">
            {employees.length > 0 && <div><label className={LABEL} htmlFor="wh-employee">Link to employee account</label><select id="wh-employee" className={INPUT} value={f.employeeId} onChange={(e) => { const employee = employees.find((p) => p.id === e.target.value); setF({ ...f, employeeId: e.target.value, name: employee?.display_name ?? f.name }); }}><option value="">Unlinked record</option>{employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.display_name}</option>)}</select></div>}
            <div><label className={LABEL} htmlFor="wh-name">Full name</label><input id="wh-name" className={INPUT} list="wh-names" value={f.name} onChange={(e) => setF({ ...f, employeeId: '', name: e.target.value })} placeholder="e.g. Kate Carange" /><datalist id="wh-names">{COORDS.map((c) => <option key={c.id} value={c.name} />)}</datalist></div>
            <div className="grid grid-cols-2 gap-2">
              <div><label className={LABEL} htmlFor="wh-team">Team</label><input id="wh-team" className={INPUT} value={f.team} onChange={(e) => setF({ ...f, team: e.target.value })} placeholder="Onboarding" /></div>
              <div><label className={LABEL} htmlFor="wh-pos">Position</label><input id="wh-pos" className={INPUT} value={f.position} onChange={(e) => setF({ ...f, position: e.target.value })} /></div>
            </div>
            <div><label className={LABEL} htmlFor="wh-asg">Current assignment</label><input id="wh-asg" className={INPUT} value={f.assignment} onChange={(e) => setF({ ...f, assignment: e.target.value })} placeholder="Where they are assigned now" /></div>
            <button className={`${PRIMARY} w-full`} disabled={!f.name.trim() || busy} onClick={create}><Plus size={13} />Save record</button>
          </div>
          <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-snug text-neutral-500"><ShieldCheck size={13} className="mt-0.5 shrink-0 text-emerald-600" />Only HR can edit records. Employees see their own record only. Collect only what is needed (Data Privacy Act).</p>
        </Panel>
      )}
      <Panel className={hr ? 'lg:col-span-8' : 'lg:col-span-12'} title={hr ? 'Employee records' : 'My record'} hint={hr ? `${rows.length} on file · click a document to mark it received` : 'Maintained by HR'}>
        {api.loading && <Empty>Loading records…</Empty>}
        {!api.loading && rows.length === 0 && (
          <div className="py-4 text-center">
            <Empty>{hr ? 'No records yet.' : 'HR has not created your record yet.'}</Empty>
            {hr && <button className={GHOST} disabled={busy} onClick={importRoster}><FolderOpen size={13} />Import the 8 DINIG coordinators</button>}
          </div>
        )}
        <ul className="space-y-3">
          {rows.map((r) => {
            const gaps = gapsOf(r);
            return (
              <li key={r.id} className="rounded-xl border border-neutral-200 bg-white p-3">
                <div className="flex flex-wrap items-center gap-3">
                  <Avatar text={initials(r.name)} color={COORDS.find((c) => c.name === r.name)?.color ?? CRIMSON} size={34} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-neutral-900">{r.name}</div>
                    <div className="truncate text-[11px] text-neutral-500">{r.position}{r.team ? ` · ${r.team}` : ''} · Assigned to <b className="font-semibold text-neutral-700">{r.assignment || 'unassigned'}</b></div>
                  </div>
                  {canEdit ? (
                    <select aria-label={`Status of ${r.name}`} className="rounded-lg border border-neutral-200 bg-white px-2 py-1 text-[11px] font-semibold" value={r.status} onChange={(e) => void api.update(r.id, { status: e.target.value as EmployeeRecord['status'] })}>
                      {EMP_STATUS.map((s) => <option key={s}>{s}</option>)}
                    </select>
                  ) : <Pill color={STATUS_COLOR[r.status]}>{r.status}</Pill>}
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <Meter label="Documents complete" value={docPct(r)} color={docPct(r) === 100 ? EMERALD : AMBER} />
                  <div className="flex flex-wrap gap-1.5">
                    {r.docs.map((d, i) => (
                      <button key={d.name} type="button" disabled={!canEdit} onClick={() => toggleDoc(r, i)} className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ${d.done ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-amber-50 text-amber-800 ring-amber-200'} ${canEdit ? 'cursor-pointer hover:brightness-95' : 'cursor-default'}`} aria-pressed={d.done}>
                        {d.done ? <CheckCircle2 size={11} /> : <Circle size={11} />}{d.name}
                      </button>
                    ))}
                  </div>
                </div>
                {gaps.length > 0 && <p className="mt-2 flex items-start gap-1.5 text-[11px] text-amber-700"><AlertTriangle size={12} className="mt-0.5 shrink-0" />Missing information: {gaps.join(', ')}</p>}
              </li>
            );
          })}
        </ul>
      </Panel>
    </div>
  );
}

/* ───────────────────────── Reassignment tracker + digital handover ───────────────────────── */

function Reassignments({ re, rec, hr, canEdit, me }: { re: TableApi<Reassignment>; rec: TableApi<EmployeeRecord>; hr: boolean; canEdit: boolean; me: string }) {
  const [f, setF] = useState({ employee: '', to: '', reason: '', date: '' });
  const [busy, setBusy] = useState(false);
  const rows = hr ? re.rows : re.rows.filter((r) => r.employee_name === me);
  const chosen = rec.rows.find((r) => r.id === f.employee);

  const start = async () => {
    if (!chosen || !f.to.trim() || busy) return;
    setBusy(true);
    const made = await re.add({
      employee_id: chosen.id, employee_name: chosen.name, from_assignment: chosen.assignment, to_assignment: f.to.trim(), reason: f.reason.trim(),
      status: 'Request', checklist: HANDOVER_ITEMS.map((label) => ({ label, done: false })), effective_date: f.date || null, notified_at: null,
    });
    if (made) {
      await rec.update(chosen.id, { status: 'On reassignment' });
      setF({ employee: '', to: '', reason: '', date: '' });
    }
    setBusy(false);
  };

  const advance = async (r: Reassignment) => {
    const i = stepIndex(r.status);
    if (i >= REASSIGN_STEPS.length - 1) {
      await re.update(r.id, { status: 'Completed' });
      await rec.update(r.employee_id, { assignment: r.to_assignment, status: 'Active' });
      return;
    }
    const patch: Partial<Reassignment> = { status: REASSIGN_STEPS[i + 1] };
    if (REASSIGN_STEPS[i] === 'Notify') patch.notified_at = new Date().toISOString();
    await re.update(r.id, patch);
  };
  const toggleItem = (r: Reassignment, i: number) => void re.update(r.id, { checklist: r.checklist.map((c, j) => (j === i ? { ...c, done: !c.done } : c)) });

  if (!hr && rows.length === 0) return <LockedPanel title="Reassignment Tracker" min="Manager" />;

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      {canEdit && (
        <Panel className="lg:col-span-4" title="Step 1 · Reassignment request" hint="Record the move before it happens">
          <div className="space-y-2.5">
            <div>
              <label className={LABEL} htmlFor="ra-emp">Employee</label>
              <select id="ra-emp" className={INPUT} value={f.employee} onChange={(e) => setF({ ...f, employee: e.target.value })}>
                <option value="">Choose from records…</option>
                {rec.rows.filter((r) => r.status !== 'Separated').map((r) => <option key={r.id} value={r.id}>{r.name} — {r.assignment || 'unassigned'}</option>)}
              </select>
            </div>
            {chosen && <p className="rounded-lg bg-neutral-50 p-2 text-[11px] text-neutral-600">Current assignment: <b>{chosen.assignment || 'none recorded'}</b></p>}
            <div><label className={LABEL} htmlFor="ra-to">New assignment</label><input id="ra-to" className={INPUT} value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} placeholder="Where they are going" /></div>
            <div><label className={LABEL} htmlFor="ra-why">Reason</label><input id="ra-why" className={INPUT} value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} placeholder="Coverage, request, project…" /></div>
            <div><label className={LABEL} htmlFor="ra-date">Effective date</label><input id="ra-date" type="date" className={INPUT} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></div>
            <button className={`${PRIMARY} w-full`} disabled={!chosen || !f.to.trim() || busy} onClick={start}><ArrowRightLeft size={13} />Start reassignment</button>
          </div>
        </Panel>
      )}
      <Panel className={hr ? 'lg:col-span-8' : 'lg:col-span-12'} title="Reassignment tracker" hint="Request → Verify → Handover → Notify → Update record">
        {rows.length === 0 && <Empty>No reassignments yet. Start one and the five steps will guide HR.</Empty>}
        <ul className="space-y-3">
          {rows.map((r) => {
            const idx = stepIndex(r.status);
            const rcd = rec.rows.find((x) => x.id === r.employee_id);
            const gaps = rcd ? gapsOf(rcd) : [];
            const left = r.checklist.filter((c) => !c.done).length;
            const cur = r.status === 'Completed' ? null : REASSIGN_STEPS[idx];
            return (
              <li key={r.id} className="rounded-xl border border-neutral-200 bg-white p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-neutral-900">{r.employee_name}</span>
                  <span className="text-xs text-neutral-500">{r.from_assignment || '—'} → <b className="text-neutral-800">{r.to_assignment}</b></span>
                  <span className="ml-auto flex items-center gap-1.5">{r.effective_date && <span className="text-[11px] text-neutral-400">Effective {fmtDate(r.effective_date)}</span>}<Pill color={r.status === 'Completed' ? EMERALD : AMBER}>{r.status === 'Completed' ? 'Completed' : `Step ${idx + 1} of 5`}</Pill></span>
                </div>
                {r.reason && <p className="mt-0.5 text-[11px] text-neutral-500">Reason: {r.reason}</p>}
                <ol className="mt-3 flex items-center gap-1" aria-label="Reassignment progress">
                  {REASSIGN_STEPS.map((s, i) => (
                    <li key={s} className="flex flex-1 flex-col gap-1">
                      <span className="h-1.5 rounded-full" style={{ background: i < idx ? EMERALD : i === idx ? CRIMSON : '#E5E5E5' }} />
                      <span className={`truncate text-[10px] font-semibold ${i === idx ? 'text-[#B8003F]' : 'text-neutral-400'}`}>{s}</span>
                    </li>
                  ))}
                </ol>

                {cur === 'Verify' && (
                  <div className="mt-3 rounded-lg bg-neutral-50 p-2.5 text-xs">
                    <b className="text-neutral-800">Information verification</b>
                    {gaps.length === 0 ? <p className="mt-1 text-emerald-700">Records are complete. Nothing is missing.</p> : <p className="mt-1 text-amber-700">Still missing: {gaps.join(', ')}. Update the employee record, or continue and keep it on the reminder list.</p>}
                  </div>
                )}
                {cur === 'Handover' && (
                  <div className="mt-3 rounded-lg bg-neutral-50 p-2.5">
                    <b className="text-xs text-neutral-800">Digital handover checklist <span className="font-normal text-neutral-500">· required before you can continue</span></b>
                    <ul className="mt-1.5 space-y-1">
                      {r.checklist.map((c, i) => (
                        <li key={c.label}>
                          <label className="flex cursor-pointer items-start gap-2 text-xs text-neutral-700">                          <input type="checkbox" className="mt-0.5 accent-[#B8003F]" checked={c.done} disabled={!canEdit} onChange={() => toggleItem(r, i)} />{c.label}</label>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {cur === 'Notify' && <p className="mt-3 rounded-lg bg-neutral-50 p-2.5 text-xs text-neutral-700">Will notify <b>{r.employee_name}</b>, the current supervisor and the <b>{r.to_assignment}</b> team about the move and their new responsibilities.</p>}
                {cur === 'Update record' && <p className="mt-3 rounded-lg bg-neutral-50 p-2.5 text-xs text-neutral-700">{r.notified_at ? `Notifications sent ${fmtDate(r.notified_at)}. ` : ''}Completing will set the new assignment. The previous assignment (<b>{r.from_assignment || 'none'}</b>) stays on this reassignment record for reference.</p>}
                {r.status === 'Completed' && <p className="mt-3 text-xs text-emerald-700">Done. Record updated; the previous assignment is kept here for authorized staff.</p>}

                {canEdit && cur && (
                  <div className="mt-3 flex justify-end">
                    <button className={PRIMARY} disabled={cur === 'Handover' && left > 0} onClick={() => void advance(r)}>
                      {cur === 'Request' && 'Verify information'}
                      {cur === 'Verify' && 'Continue to handover'}
                      {cur === 'Handover' && (left > 0 ? `${left} item${left > 1 ? 's' : ''} left` : 'Handover complete')}
                      {cur === 'Notify' && <><Send size={12} />Send notifications</>}
                      {cur === 'Update record' && 'Complete reassignment'}
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </Panel>
    </div>
  );
}

/* ───────────────────────── Task & responsibility tracker ───────────────────────── */

function Tasks({ api, hr, me }: { api: TableApi<WorkTask>; hr: boolean; me: string }) {
  const [f, setF] = useState({ title: '', owner: '', due: '', related: '' });
  const rows = hr ? api.rows : api.rows.filter((t) => t.owner === me);
  const create = async () => {
    if (!f.title.trim() || !f.owner || !f.due) return;
    const made = await api.add({ title: f.title.trim(), owner: f.owner, due_date: f.due, status: 'To do', related: f.related.trim() });
    if (made) setF({ title: '', owner: '', due: '', related: '' });
  };
  return (
    <div className="grid gap-4 lg:grid-cols-12">
      {hr && (
        <Panel className="lg:col-span-4" title="Assign a task" hint="Clear owner, clear deadline">
          <div className="space-y-2.5">
            <div><label className={LABEL} htmlFor="tk-t">Task</label><input id="tk-t" className={INPUT} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="What needs to happen?" /></div>
            <div><label className={LABEL} htmlFor="tk-o">Owner</label><select id="tk-o" className={INPUT} value={f.owner} onChange={(e) => setF({ ...f, owner: e.target.value })}><option value="">Choose…</option>{COORDS.map((c) => <option key={c.id}>{c.name}</option>)}</select></div>
            <div className="grid grid-cols-2 gap-2">
              <div><label className={LABEL} htmlFor="tk-d">Due date</label><input id="tk-d" type="date" className={INPUT} value={f.due} onChange={(e) => setF({ ...f, due: e.target.value })} /></div>
              <div><label className={LABEL} htmlFor="tk-r">Related to</label><input id="tk-r" className={INPUT} value={f.related} onChange={(e) => setF({ ...f, related: e.target.value })} placeholder="Optional" /></div>
            </div>
            <button className={`${PRIMARY} w-full`} disabled={!f.title.trim() || !f.owner || !f.due} onClick={create}><Plus size={13} />Add task</button>
          </div>
        </Panel>
      )}
      <div className={`grid gap-4 md:grid-cols-3 ${hr ? 'lg:col-span-8' : 'lg:col-span-12'}`}>
        {TASK_STATES.map((st) => {
          const col = rows.filter((t) => t.status === st);
          return (
            <Panel key={st} title={st} hint={`${col.length} task${col.length === 1 ? '' : 's'}`}>
              {col.length === 0 && <Empty>Nothing here.</Empty>}
              <ul className="space-y-2">
                {col.map((t) => {
                  const d = daysUntil(t.due_date);
                  const late = st !== 'Done' && d < 0;
                  return (
                    <li key={t.id} className="rounded-xl border border-neutral-200 bg-white p-2.5">
                      <p className="text-[13px] font-medium leading-snug text-neutral-900">{t.title}</p>
                      <p className="mt-1 text-[11px] text-neutral-500">{t.owner}{t.related ? ` · ${t.related}` : ''}</p>
                      <div className="mt-1.5 flex items-center justify-between gap-2">
                        <Pill color={late ? ROSE : d <= 3 && st !== 'Done' ? AMBER : TASK_COLOR[st]}>{late ? `Overdue ${Math.abs(d)}d` : `Due ${fmtDate(t.due_date)}`}</Pill>
                        {(hr || t.owner === me) && (
                          <select aria-label={`Move ${t.title}`} className="rounded-md border border-neutral-200 bg-white px-1.5 py-0.5 text-[11px]" value={t.status} onChange={(e) => void api.update(t.id, { status: e.target.value as WorkTask['status'] })}>
                            {TASK_STATES.map((s) => <option key={s}>{s}</option>)}
                          </select>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </Panel>
          );
        })}
      </div>
    </div>
  );
}

/* ───────────────────────── Standard Operating Procedures ───────────────────────── */

function Sops({ api, hr }: { api: TableApi<Sop>; hr: boolean }) {
  const [f, setF] = useState({ title: '', category: '', steps: '' });
  const [open, setOpen] = useState('');
  const create = async () => {
    const steps = f.steps.split('\n').map((s) => s.trim()).filter(Boolean);
    if (!f.title.trim() || steps.length === 0) return;
    const made = await api.add({ title: f.title.trim(), category: f.category.trim(), owner: 'HR', steps });
    if (made) setF({ title: '', category: '', steps: '' });
  };
  const loadStarters = async () => { for (const s of SEED_SOPS) await api.add({ title: s.title, category: s.category, owner: s.owner, steps: s.steps }); };
  return (
    <div className="grid gap-4 lg:grid-cols-12">
      {hr && (
        <Panel className="lg:col-span-4" title="Write a procedure" hint="So recurring work never depends on one person">
          <div className="space-y-2.5">
            <div><label className={LABEL} htmlFor="sp-t">Title</label><input id="sp-t" className={INPUT} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="e.g. Handling a leave request" /></div>
            <div><label className={LABEL} htmlFor="sp-c">Category</label><input id="sp-c" className={INPUT} value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} placeholder="Reassignment, Onboarding…" /></div>
            <div><label className={LABEL} htmlFor="sp-s">Steps (one per line)</label><textarea id="sp-s" className={`${INPUT} h-28 resize-y`} value={f.steps} onChange={(e) => setF({ ...f, steps: e.target.value })} /></div>
            <button className={`${PRIMARY} w-full`} disabled={!f.title.trim() || !f.steps.trim()} onClick={create}><Plus size={13} />Publish SOP</button>
          </div>
        </Panel>
      )}
      <Panel className={hr ? 'lg:col-span-8' : 'lg:col-span-12'} title="Standard operating procedures" hint="The same steps, every time">
        {api.rows.length === 0 && (
          <div className="py-4 text-center"><Empty>No procedures published yet.</Empty>{hr && <button className={GHOST} onClick={loadStarters}><BookOpen size={13} />Add the 3 starter SOPs</button>}</div>
        )}
        <ul className="space-y-2">
          {api.rows.map((s) => (
            <li key={s.id} className="rounded-xl border border-neutral-200 bg-white">
              <button type="button" className="flex w-full items-center gap-2 p-3 text-left" aria-expanded={open === s.id} onClick={() => setOpen(open === s.id ? '' : s.id)}>
                <BookOpen size={15} className="text-[#B8003F]" />
                <span className="min-w-0 flex-1 truncate text-sm font-semibold text-neutral-900">{s.title}</span>
                {s.category && <Pill color={CRIMSON}>{s.category}</Pill>}
              </button>
              {open === s.id && (
                <ol className="space-y-1.5 border-t border-neutral-100 px-4 py-3 text-xs text-neutral-700">
                  {s.steps.map((st, i) => <li key={st} className="flex gap-2"><span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#B8003F]/10 text-[10px] font-bold text-[#B8003F]">{i + 1}</span><span className="pt-0.5">{st}</span></li>)}
                </ol>
              )}
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

/* ───────────────────────── WorkHub shell ───────────────────────── */

export default function WorkHub({ role, myName, userId }: { role: Role; myName: string; userId: string | null }) {
  const hr = isHr(role);
  const [sub, setSub] = useState<Sub>('Records');
  const visibleSubs = role === 'Employee' ? ['Records'] as Sub[] : SUBS;
  const rec = useTable<EmployeeRecord>('workhub_records', SEED_RECORDS, role);
  const re = useTable<Reassignment>('workhub_reassignments', SEED_REASSIGN, role);
  const tk = useTable<WorkTask>('workhub_tasks', SEED_TASKS, role);
  const sop = useTable<Sop>('workhub_sops', SEED_SOPS, role);

  const canManageRecords = role === 'Manager';
  const myRecs = useMemo(
    () => canManageRecords ? rec.rows : userId ? rec.rows.filter((r) => r.employee_id === userId) : [],
    [canManageRecords, rec.rows, userId],
  );
  const myTasks = hr ? tk.rows : tk.rows.filter((t) => t.owner === myName);
  const open = re.rows.filter((r) => r.status !== 'Completed');
  const complete = myRecs.length ? Math.round(myRecs.reduce((a, r) => a + docPct(r), 0) / myRecs.length) : 0;
  const dueSoon = myTasks.filter((t) => t.status !== 'Done' && daysUntil(t.due_date) <= 3).length;

  // Automated reminders are worked out from the data itself: nothing is tracked about people.
  const reminders = useMemo(() => {
    const out: { tone: 'rose' | 'amber' | 'sky'; text: string }[] = [];
    myTasks.filter((t) => t.status !== 'Done').forEach((t) => {
      const d = daysUntil(t.due_date);
      if (d < 0) out.push({ tone: 'rose', text: `Overdue by ${Math.abs(d)} day${Math.abs(d) > 1 ? 's' : ''}: ${t.title} (${t.owner})` });
      else if (d <= 3) out.push({ tone: 'amber', text: `Due ${d === 0 ? 'today' : `in ${d} day${d > 1 ? 's' : ''}`}: ${t.title} (${t.owner})` });
    });
    if (hr) {
      open.forEach((r) => {
        const left = r.checklist.filter((c) => !c.done).length;
        if (left > 0) out.push({ tone: 'amber', text: `${r.employee_name}'s reassignment: ${left} handover item${left > 1 ? 's' : ''} still open` });
      });
    }
    const incomplete = myRecs.filter((r) => gapsOf(r).length > 0).length;
    if (incomplete > 0) out.push({ tone: 'sky', text: hr ? `${incomplete} employee record${incomplete > 1 ? 's have' : ' has'} missing information` : 'Your record has missing documents. Please send them to HR.' });
    return out;
  }, [myTasks, open, myRecs, hr]);

  const mode = rec.mode === 'cloud' && re.mode === 'cloud' && tk.mode === 'cloud' && sop.mode === 'cloud' ? 'cloud' : 'device';
  const error = rec.error || re.error || tk.error || sop.error;

  return (
    <div className="space-y-4">
      <PageHead
        eyebrow={<><Briefcase size={12} />TINIG · Express · operations hub</>}
        title="WorkHub"
        sub="Employee records, reassignments, tasks and procedures in one place, so nothing is lost when people move."
        right={<Seg label="WorkHub section" value={sub} onChange={setSub} options={visibleSubs.map((v) => ({ v, l: v }))} />}
      />
      <Frame>
        <Row cols="grid-cols-2 lg:grid-cols-4">
          <Stat label="Records complete" foot={hr ? 'average across all records' : 'your documents'} icon={<FolderOpen size={13} />} color={EMERALD}><CountUp value={complete} suffix="%" /></Stat>
          <Stat label="Open reassignments" foot="in progress" icon={<ArrowRightLeft size={13} />} color={AMBER}><CountUp value={hr ? open.length : open.filter((r) => r.employee_name === myName).length} /></Stat>
          <Stat label="Tasks due soon" foot="within 3 days or overdue" icon={<ClipboardList size={13} />} color={ROSE}><CountUp value={dueSoon} /></Stat>
          <Stat label="Procedures" foot="published SOPs" icon={<BookOpen size={13} />} color={SKY}><CountUp value={sop.rows.length} /></Stat>
        </Row>
        <ModeNote mode={mode} error={error} />
        {reminders.length > 0 && (
          <Panel title="Automatic reminders" hint="Pending tasks, incomplete documents and upcoming deadlines">
            <ul className="grid gap-2 md:grid-cols-2">
              {reminders.slice(0, 8).map((r, i) => (
                <li key={`${r.text}-${i}`} className="flex items-start gap-2 text-xs text-neutral-700"><BellRing size={13} className="mt-0.5 shrink-0" style={{ color: r.tone === 'rose' ? ROSE : r.tone === 'amber' ? AMBER : SKY }} />{r.text}</li>
              ))}
            </ul>
          </Panel>
        )}
        {sub === 'Records' && <Records api={rec} hr={hr} canEdit={canManageRecords} userId={userId} />}
        {sub === 'Reassignments' && <Reassignments re={re} rec={rec} hr={hr} canEdit={canManageRecords} me={myName} />}
        {sub === 'Tasks' && <Tasks api={tk} hr={hr} me={myName} />}
        {sub === 'SOPs' && <Sops api={sop} hr={hr} />}
        <p className="text-[11px] leading-snug text-neutral-400">Technology alone will not fix this. Keep one standard reassignment procedure, one person who updates records, a mandatory handover checklist, and a regular record review.</p>
      </Frame>
    </div>
  );
}
