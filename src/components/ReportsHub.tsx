import { useMemo, useState } from 'react';
import { Download, FileText, Printer } from 'lucide-react';
import type { DashboardEvent, Idea, Kudo, Role, Scroll } from '@/data/dinig';
import { GHOST, PRIMARY } from '@/data/engage';
import { Panel, Seg } from '@/components/insights/Kit';
import { PageHead } from '@/components/insights/Viz';
import {
  OVERDUE_DAYS, feedbackState, suggestedTheme, useEngagement,
} from '@/lib/engagement';
import type { FReply } from '@/lib/engagement';
import { useSystemReportData } from '@/lib/systemReportData';

const TYPES = [
  'Dashboard overview', 'Feedback status', 'Response times', 'Engagement',
  'Suggested themes', 'WorkHub', 'Connect', 'Knowledge', 'All system reports',
] as const;
type RType = (typeof TYPES)[number];
type Period = 7 | 30 | 90 | 'all';
type Cell = string | number;
type ReportTable = { head: string[]; rows: Cell[][] };
type ReportSection = { title: string; table: ReportTable };

const CATALOG = [
  ['Dashboard overview', 'Current reportable HR indicators, operational counts, and source notes.'],
  ['Feedback status', 'Anonymous feedback status, age, first response, and overdue follow-up.'],
  ['Response times', 'First response time and reply count for each feedback item in the period.'],
  ['Engagement', 'Weekly goals, HR response signals, and privacy-safe Lakad-Usap aggregates.'],
  ['Suggested themes', 'Keyword-based suggested themes for concerns; these are not verified causes.'],
  ['WorkHub', 'Employee records, reassignment handovers, tasks, and standard procedures.'],
  ['Connect', 'Plan & Done, blockers, team-visible recognition, check-ins, buddies, awards, and groups.'],
  ['Knowledge', 'Concern routing, conflict cases, and knowledge repository entries.'],
  ['All system reports', 'One CSV/PDF packet with every reportable module, dashboard summary, and source limitations.'],
] as const;

const csvCell = (value: unknown) => {
  let text = value == null ? '' : String(value);
  if (/^\s*[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
};

function downloadCsv(filename: string, rows: unknown[][]) {
  const content = `\uFEFF${rows.map((row) => row.map(csvCell).join(',')).join('\r\n')}`;
  const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function sectionRows(sections: ReportSection[]): unknown[][] {
  return sections.flatMap(({ title, table }) => [
    [title],
    table.head,
    ...table.rows,
    [],
  ]);
}

function fieldText(value: unknown): Cell {
  if (value == null) return '';
  if (typeof value === 'string' || typeof value === 'number') return value;
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  return JSON.stringify(value) ?? String(value);
}

function recordTable<T extends object>(rows: T[], fields: readonly (keyof T)[]): ReportTable {
  return {
    head: fields.map((field) => String(field).replace(/_/g, ' ')),
    rows: rows.map((row) => fields.map((field) => fieldText(row[field]))),
  };
}

/** Reports are manager-only and export every loaded row while respecting database row-level access. */
export default function ReportsHub({
  role, name, ideas, kudos, scrolls, events,
}: {
  role: Role;
  name: string;
  ideas: Idea[];
  kudos: Kudo[];
  scrolls: Scroll[];
  events: DashboardEvent[];
}) {
  const e = useEngagement(role);
  const system = useSystemReportData(role);
  const [type, setType] = useState<RType>('Dashboard overview');
  const [days, setDays] = useState<Period>(30);
  const [confidentialityConfirmed, setConfidentialityConfirmed] = useState(false);
  const rep = useMemo(() => {
    const feedbackItems = e.live ? e.items : [];
    const feedbackReplies = e.live ? e.replies : [];
    const now = Date.now();
    const cutoff = days === 'all' ? Number.NEGATIVE_INFINITY : now - days * 864e5;
    const inPeriod = (value: string) => {
      const time = Date.parse(value);
      return Number.isFinite(time) && time >= cutoff && time <= now;
    };
    const items = feedbackItems.filter((item) => inPeriod(item.created_at));
    const itemIds = new Set(items.map((item) => item.id));
    const replies = feedbackReplies.filter((reply) => itemIds.has(reply.feedback_id));
    const repliesByItem = new Map<string, FReply[]>();
    for (const reply of replies) {
      const existing = repliesByItem.get(reply.feedback_id) ?? [];
      existing.push(reply);
      repliesByItem.set(reply.feedback_id, existing);
    }
    const states = items.map((item) => ({
      item,
      state: feedbackState(item, e.replies),
      replies: repliesByItem.get(item.id) ?? [],
    }));
    const responseHours = states.map(({ state }) => state.responseHours).filter((value): value is number => value != null);
    const avgResponse = responseHours.length
      ? Math.round(responseHours.reduce((sum, value) => sum + value, 0) / responseHours.length)
      : null;
    const goals = e.goals.filter((goal) => inPeriod(goal.created_at));
    const repliedCount = states.filter(({ state }) => state.replied).length;
    const overdueCount = states.filter(({ state }) => state.overdue).length;
    const noReplyCount = states.filter(({ state, item }) => !state.replied && item.status !== 'Resolved').length;
    const today = new Date().toISOString().slice(0, 10);
    const openTasks = system.tasks.filter((task) => task.status !== 'Done');
    const overdueTasks = openTasks.filter((task) => task.due_date < today);
    const openReassignments = system.reassignments.filter((entry) => entry.status !== 'Completed');
    const activeRecords = system.employeeRecords.filter((record) => record.status === 'Active');
    const dashboard: ReportTable = {
      head: ['Dashboard indicator', 'Value', 'Data quality / scope'],
      rows: [
        ['Feedback received', e.live ? items.length : 'Unavailable', 'Live Supabase data only; demo records are excluded.'],
        ['Feedback resolved', e.live ? items.filter((item) => item.status === 'Resolved').length : 'Unavailable', 'Live Supabase data only; filtered by selected period.'],
        ['Open feedback', e.live ? items.filter((item) => item.status !== 'Resolved').length : 'Unavailable', 'Live Supabase data only; filtered by selected period.'],
        ['Average first response', !e.live ? 'Unavailable' : avgResponse == null ? 'No data' : `${avgResponse} hours`, `${responseHours.length} answered live items in the selected period.`],
        [`Overdue follow-ups (${OVERDUE_DAYS}+ days)`, e.live ? overdueCount : 'Unavailable', 'Unresolved feedback by age; this does not confirm an automated escalation ran.'],
        ['Feedback awaiting first reply', e.live ? noReplyCount : 'Unavailable', 'Derived from live anonymous feedback and replies.'],
        ['Active WorkHub employee records', activeRecords.length, 'Current snapshot; all available records, not date-filtered.'],
        ['Open WorkHub tasks', openTasks.length, 'Current snapshot; all available records, not date-filtered.'],
        ['Overdue open WorkHub tasks', overdueTasks.length, 'Current snapshot; tasks due before today and not marked Done.'],
        ['Open reassignments', openReassignments.length, 'Current snapshot; all available records, not date-filtered.'],
        ['Weekly goals completed', `${goals.filter((goal) => goal.done).length} / ${goals.length}`, 'Filtered by selected period.'],
        ['Lakad-Usap completed this month', system.aggregates.lakadMonthCount ?? 'Unavailable', 'Privacy-safe team aggregate; individual pair details are not exported.'],
        ['Pugay items this month', system.aggregates.pugayMonthCount ?? 'Unavailable', 'Privacy-safe team aggregate; private messages are not exported.'],
        ['Program ideas', ideas.length, 'Dashboard data stored on this device; may include demo entries.'],
        ['Kape beans given', kudos.reduce((sum, item) => sum + item.n, 0), 'Dashboard data stored on this device; no event timestamps are available.'],
        ['Feedback progress scrolls', scrolls.length, 'Dashboard-local data; may include demo or previously saved entries.'],
        ['Scheduled calendar entries', events.length, 'Dashboard-local entries; generated sample activities are excluded.'],
        ['Engagement index', 'Not reportable as an organization-wide measure', 'Pulse data is not connected and Lakad-Usap details are participant-scoped.'],
        ['Pulse participation', 'No data', 'No reportable pulse-response dataset is connected.'],
        ['Comprehension and satisfaction', 'Excluded', 'Dashboard visuals use generated sample values, not verified survey results.'],
        ['Online presence', 'Excluded', 'Ephemeral presence is not exported or used as an HR performance measure.'],
      ],
    };
    const feedbackStatus: ReportTable = {
      head: ['Feedback ID', 'Category', 'Status', 'Submitted at', 'Age (days)', 'First response at', 'Response hours', 'Reply count', 'Overdue'],
      rows: states.map(({ item, state, replies: itemReplies }) => [
        item.id, item.category, item.status, item.created_at,
        Math.floor(state.ageDays), itemReplies[0]?.created_at ?? 'No reply',
        state.responseHours == null ? 'No reply' : Math.round(state.responseHours),
        itemReplies.length, state.overdue ? 'Yes' : 'No',
      ]),
    };
    const responseTimes: ReportTable = {
      head: ['Feedback ID', 'Category', 'Status', 'Submitted at', 'First response at', 'Response hours', 'Reply count', 'Overdue'],
      rows: states.map(({ item, state, replies: itemReplies }) => [
        item.id, item.category, item.status, item.created_at, itemReplies[0]?.created_at ?? 'No reply',
        state.responseHours == null ? 'No reply' : Math.round(state.responseHours),
        itemReplies.length, state.overdue ? 'Yes' : 'No',
      ]),
    };
    const engagement: ReportTable = {
      head: ['Signal', 'Result', 'Source / limitation'],
      rows: [
        ['Plan & Done completion', goals.length ? `${goals.filter((goal) => goal.done).length} / ${goals.length}` : 'No data', 'HR-readable goal records in the selected period.'],
        ['Anonymous feedback answered', items.length ? `${repliedCount} / ${items.length}` : 'No data', 'Derived from feedback and reply records in the selected period.'],
        ['Lakad-Usap completed this month', system.aggregates.lakadMonthCount ?? 'Unavailable', 'Aggregate only; participant-level invitation details are not exported.'],
        ['Weekly pulse participation', 'No data', 'No live pulse-response dataset is connected.'],
      ],
    };
    const causes = new Map<string, number>();
    for (const item of items) {
      if (item.category === 'Concern') {
        const theme = suggestedTheme(item.content);
        causes.set(theme, (causes.get(theme) ?? 0) + 1);
      }
    }
    const root: ReportTable = {
      head: ['Suggested theme (keyword-based)', 'Count'],
      rows: [...causes].sort((a, b) => b[1] - a[1]).map(([theme, count]) => [theme, count]),
    };
    const repliesTable: ReportTable = {
      head: ['Feedback ID', 'Reply date'],
      rows: replies.map((reply) => [reply.feedback_id, reply.created_at]),
    };
    const goalsTable: ReportTable = {
      head: ['Goal ID', 'Created at', 'Employee', 'Week starting', 'Goal', 'Completed', 'Completed at'],
      rows: goals.map((goal) => [
        goal.id, goal.created_at, goal.author_name, goal.week_start, goal.goal,
        goal.done ? 'Yes' : 'No', goal.done_at ?? '',
      ]),
    };
    const lakadSummary: ReportTable = {
      head: ['Measure', 'Value', 'Scope'],
      rows: [
        ['Completed Lakad-Usap invitations this month', system.aggregates.lakadMonthCount ?? 'Unavailable', 'Server-provided team aggregate; no participant details.'],
        ['Individual invitation records', 'Not included', 'Database policy limits these details to the two people involved.'],
      ],
    };
    const workhubSections: ReportSection[] = [
      { title: 'WorkHub employee records (current snapshot)', table: recordTable(system.employeeRecords, ['id', 'created_at', 'name', 'team', 'position', 'assignment', 'status', 'docs', 'notes']) },
      { title: 'WorkHub reassignments (current tracker)', table: recordTable(system.reassignments, ['id', 'created_at', 'employee_id', 'employee_name', 'from_assignment', 'to_assignment', 'reason', 'status', 'checklist', 'effective_date', 'notified_at']) },
      { title: 'WorkHub tasks (current tracker)', table: recordTable(system.tasks, ['id', 'created_at', 'title', 'owner', 'due_date', 'status', 'related']) },
      { title: 'WorkHub standard procedures', table: recordTable(system.sops, ['id', 'created_at', 'title', 'category', 'owner', 'steps']) },
    ];
    const connectSections: ReportSection[] = [
      { title: 'Weekly goals', table: goalsTable },
      { title: 'Plan & Done notes', table: recordTable(system.notes.filter((row) => inPeriod(row.created_at)), ['id', 'created_at', 'author_name', 'week_start', 'done', 'plan', 'ask_call']) },
      { title: 'Plan & Done blockers', table: recordTable(system.blockers.filter((row) => inPeriod(row.created_at)), ['id', 'created_at', 'note_id', 'author_name', 'blocker', 'ask_call', 'resolved']) },
      { title: 'Pugay team-visible thanks', table: recordTable(system.thanks.filter((row) => inPeriod(row.created_at)), ['id', 'created_at', 'from_name', 'to_name', 'message', 'tag', 'visibility']) },
      { title: 'Pugay monthly aggregate', table: { head: ['Measure', 'Value', 'Scope'], rows: [['All Pugay entries this month', system.aggregates.pugayMonthCount ?? 'Unavailable', 'Team aggregate only; private thanks are excluded from detail rows.']] } },
      { title: 'e-Padala nominations', table: recordTable(system.nominations.filter((row) => inPeriod(row.created_at)), ['id', 'created_at', 'quarter', 'nominee_name', 'reason', 'nominated_by_name']) },
      { title: 'e-Padala awards', table: recordTable(system.awards.filter((row) => inPeriod(row.created_at)), ['id', 'created_at', 'quarter', 'recipient_name', 'message', 'amount', 'redeemed']) },
      { title: 'Buddy and check-in records', table: recordTable(system.checkins.filter((row) => inPeriod(row.created_at)), ['id', 'created_at', 'requester_name', 'with_name', 'when_at', 'topic', 'status', 'note', 'action_items']) },
      { title: 'Buddy pairs (current snapshot)', table: recordTable(system.buddies, ['id', 'created_at', 'member_name', 'buddy_name', 'kind', 'started_on']) },
      { title: 'Interest groups (current snapshot)', table: recordTable(system.groups, ['id', 'created_at', 'name', 'blurb', 'created_by', 'members']) },
      { title: 'Interest-group posts', table: recordTable(system.posts.filter((row) => inPeriod(row.created_at)), ['id', 'created_at', 'group_id', 'author_name', 'content']) },
      { title: 'Lakad-Usap (privacy-safe reporting)', table: lakadSummary },
    ];
    const knowledgeSections: ReportSection[] = [
      { title: 'Concern routing', table: recordTable(system.routes.filter((row) => inPeriod(row.created_at)), ['id', 'created_at', 'feedback_id', 'assignee', 'level', 'due_at']) },
      { title: 'Conflict cases (sensitive HR records)', table: recordTable(system.cases.filter((row) => inPeriod(row.created_at)), ['id', 'created_at', 'ref', 'reporter_name', 'kind', 'details', 'wants_mediation', 'status', 'session_at', 'resolution']) },
      { title: 'Knowledge repository (current entries)', table: recordTable(system.knowledge, ['id', 'created_at', 'title', 'category', 'concern', 'resolution', 'lesson']) },
    ];
    const ideasTable: ReportTable = {
      head: ['Idea ID', 'Program idea', 'Votes', 'Status', 'Mine'],
      rows: ideas.map((idea) => [idea.id, idea.t, idea.votes, idea.status, idea.mine ? 'Yes' : 'No']),
    };
    const kudosTable: ReportTable = {
      head: ['Kudos ID', 'Recipient', 'Kape beans', 'Message'],
      rows: kudos.map((item) => [item.id, item.to, item.n, item.msg]),
    };
    const scrollsTable = recordTable(scrolls, ['id', 'type', 'text', 'stage', 'anon', 'rating']);
    const eventsTable = recordTable(events, ['id', 't', 'date', 'host', 'budget']);
    const reportSources: ReportTable = {
      head: ['Dataset', 'Source', 'Loaded records', 'Notes'],
      rows: [
        ['Anonymous feedback', e.sourceModes.feedback, e.live ? e.items.length : 'Excluded', e.live ? 'No submitter identity is stored.' : 'Device/demo records are excluded from report measurements.'],
        ['Feedback replies', e.sourceModes.replies, e.live ? e.replies.length : 'Excluded', e.live ? 'Replies contain no author identity.' : 'Device/demo records are excluded from report measurements.'],
        ['Weekly goals', e.sourceModes.goals, e.goals.length, 'Full-row HR report access.'],
        ['Lakad-Usap invitation detail', e.sourceModes.invitations, 'Not exported', 'Participant-scoped; privacy-safe aggregate reported separately.'],
        ...system.sources.map((source) => [source.dataset, source.mode, source.records, source.error || 'Loaded']),
        ['Program ideas', 'device/local', ideas.length, 'Dashboard-local data; may contain demo entries.'],
        ['Dashboard kudos', 'device/local', kudos.length, 'Dashboard-local data; no event timestamps.'],
        ['Feedback progress scrolls', 'device/local', scrolls.length, 'Dashboard-local data; may include demo or previously saved entries.'],
        ['Calendar entries', 'device/local', events.length, 'Dashboard-local entries; generated sample activities excluded.'],
        ['Lakad monthly aggregate', supabaseLabel(system.aggregates.lakadMonthCount), system.aggregates.lakadMonthCount ?? 'Unavailable', system.aggregates.error || 'Privacy-safe server aggregate.'],
        ['Pugay monthly aggregate', supabaseLabel(system.aggregates.pugayMonthCount), system.aggregates.pugayMonthCount ?? 'Unavailable', system.aggregates.error || 'Privacy-safe server aggregate.'],
      ],
    };
    const limitations: ReportTable = {
      head: ['Scope / limitation', 'Details'],
      rows: [
        ['Date range', 'The selected period applies to dated activity. Current WorkHub records, tasks, SOPs, buddy pairs, groups, and knowledge entries are exported as current snapshots.'],
        ['Anonymous feedback', 'Submitter identity is not stored and is not included.'],
        ['Lakad-Usap', 'Individual invitation records are participant-scoped under database policy. Only the server-provided monthly team total is included.'],
        ['Pugay', 'Only team-visible thanks are exported as details. Private messages are excluded; the monthly aggregate may include all entries.'],
        ['Private conversations and presence', 'Chat messages, online status, and task presence are excluded from HR reports.'],
        ['Dashboard sample metrics', 'Generated trends, pulse participation, comprehension, and satisfaction values are not exported as measured results.'],
        ['Device-local dashboard data', 'Program ideas and kudos currently come from this browser and may include demo/sample entries.'],
        ['Dashboard-local records', 'Feedback progress scrolls and calendar entries are browser-local and may include demo or previously saved entries.'],
        ['Sensitive HR data', 'The package includes employee notes, conflict case details, blockers, and check-in notes visible to this HR account. Store and share it securely.'],
      ],
    };
    const dashboardSections: ReportSection[] = [
      { title: 'Dashboard indicators', table: dashboard },
      { title: 'Program ideas (device-local dashboard data)', table: ideasTable },
      { title: 'Kudos (device-local dashboard data)', table: kudosTable },
      { title: 'Feedback progress scrolls (device-local dashboard data)', table: scrollsTable },
      { title: 'Calendar entries (device-local dashboard data)', table: eventsTable },
    ];
    const summarySections: ReportSection[] = [
      { title: 'Dashboard indicators', table: dashboard },
      { title: 'Feedback status', table: feedbackStatus },
      { title: 'Engagement signals', table: engagement },
    ];
    const completeSections: ReportSection[] = [
      ...dashboardSections,
      { title: 'Anonymous feedback status', table: feedbackStatus },
      { title: 'Feedback replies', table: repliesTable },
      { title: 'Response times', table: responseTimes },
      { title: 'Engagement signals', table: engagement },
      { title: 'Suggested themes for concerns', table: root },
      ...workhubSections,
      ...connectSections,
      ...knowledgeSections,
      { title: 'Data sources and load status', table: reportSources },
      { title: 'Privacy, provenance, and limitations', table: limitations },
    ];
    const sectionsByType: Record<RType, ReportSection[]> = {
      'Dashboard overview': dashboardSections,
      'Feedback status': [{ title: 'Feedback status', table: feedbackStatus }, { title: 'Feedback replies', table: repliesTable }],
      'Response times': [{ title: 'Response times', table: responseTimes }],
      Engagement: [{ title: 'Engagement signals', table: engagement }, { title: 'Weekly goals', table: goalsTable }, { title: 'Lakad-Usap', table: lakadSummary }],
      'Suggested themes': [{ title: 'Suggested themes for concerns', table: root }],
      WorkHub: workhubSections,
      Connect: connectSections,
      Knowledge: knowledgeSections,
      'All system reports': completeSections,
    };
    return {
      dashboard,
      summarySections,
      completeSections,
      selectedSections: sectionsByType[type],
    };
  }, [
    days, e.live, e.items, e.replies, e.goals, e.sourceModes.feedback,
    e.sourceModes.goals, e.sourceModes.invitations, e.sourceModes.replies,
    system, type, ideas, kudos, scrolls, events,
  ]);

  const periodLabel = days === 'all' ? 'All available time' : `Last ${days} days`;
  const sourceModes = [
    e.sourceModes.feedback, e.sourceModes.replies, e.sourceModes.goals, e.sourceModes.invitations,
    ...system.sources.map((source) => source.mode),
  ];
  const cloudSources = sourceModes.filter((mode) => mode === 'cloud').length;
  const deviceSources = sourceModes.length - cloudSources;
  const sourceLabel = cloudSources && deviceSources
    ? 'Supabase records + device-local dashboard data'
    : cloudSources ? 'Supabase records' : 'Device/local data (may include demo records)';
  const reportErrors = [
    e.error,
    ...system.sources.filter((source) => source.error).map((source) => `${source.dataset}: ${source.error}`),
  ].filter(Boolean);
  const loading = e.loading || system.loading;

  const downloadSelected = () => {
    const rows: unknown[][] = [
      ['DINIG report', type],
      ['Period', periodLabel],
      ['Prepared by', name],
      ['Generated at', new Date().toISOString()],
      ['Data source', sourceLabel],
      ['Privacy', 'Confidential HR report. Free-text feedback and reply content are excluded from report tables. Handle all included records securely.'],
      [],
      ...sectionRows(rep.selectedSections),
    ];
    downloadCsv(`dinig-${type.toLowerCase().replace(/ /g, '-')}-${days === 'all' ? 'all-time' : `${days}d`}.csv`, rows);
  };
  const downloadComplete = () => {
    const rows: unknown[][] = [
      ['DINIG complete system report package'],
      ['Period', periodLabel],
      ['Prepared by', name],
      ['Generated at', new Date().toISOString()],
      ['Data source', sourceLabel],
      ['Privacy', 'Confidential HR report. Feedback and reply text, chat, presence, Lakad-Usap participant details, and private Pugay messages are excluded. Handle included records securely.'],
      [],
      ...sectionRows(rep.completeSections),
    ];
    downloadCsv(`dinig-all-system-reports-${days === 'all' ? 'all-time' : `${days}d`}.csv`, rows);
  };

  const Tbl = ({ head, rows }: ReportTable) => (
    <div className="mt-2 overflow-x-auto">
      <table className="w-full min-w-max border-collapse text-left text-xs">
        <thead><tr>{head.map((column) => <th key={column} className="border-b border-neutral-300 py-1 pr-3 font-semibold capitalize">{column}</th>)}</tr></thead>
        <tbody>
          {rows.map((row, i) => <tr key={i}>{row.map((cell, j) => <td key={j} className="max-w-[360px] whitespace-pre-wrap break-words border-b border-neutral-100 py-1 pr-3 align-top">{cell}</td>)}</tr>)}
          {!rows.length && <tr><td className="py-2 text-neutral-500" colSpan={head.length}>No data in this period.</td></tr>}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="space-y-4">
      <style>{`@media print{body *{visibility:hidden}#report-sheet,#report-sheet *{visibility:visible}#report-sheet{position:absolute;left:0;top:0;width:100%;max-height:none;overflow:visible;background:#fff;color:#000;padding:24px}#report-sheet table{page-break-inside:auto}#report-sheet thead{display:table-header-group}#report-sheet tr{page-break-inside:avoid;page-break-after:auto}}`}</style>
      <PageHead title="Reports" sub="Export period-based and full-system HR reports across the dashboards and operational modules." />
      <Panel title="Generate a report" hint="The selected report can be printed to PDF or downloaded as CSV. Use All system reports for a full, sectioned export.">
        <div className="flex flex-wrap items-center gap-2">
          <Seg label="Report" value={type} onChange={setType} options={TYPES.map((value) => ({ v: value, l: value }))} />
          <Seg label="Period" value={days} onChange={setDays} options={[
            { v: 7, l: '7D' }, { v: 30, l: '30D' }, { v: 90, l: '90D' }, { v: 'all', l: 'All time' },
          ]} />
          <button className={PRIMARY} disabled={loading || !!reportErrors.length || !confidentialityConfirmed} onClick={() => window.print()}><Printer size={13} />Print / Save PDF</button>
          <button className={GHOST} disabled={loading || !!reportErrors.length || !confidentialityConfirmed} onClick={downloadSelected}><Download size={13} />Download selected CSV</button>
          <button className={GHOST} disabled={loading || !!reportErrors.length || !confidentialityConfirmed} onClick={downloadComplete}><Download size={13} />Download all reports CSV</button>
        </div>
        <label className="mt-3 flex max-w-4xl items-start gap-2 text-xs leading-relaxed text-neutral-700">
          <input
            type="checkbox"
            className="mt-0.5 accent-[#B8003F]"
            checked={confidentialityConfirmed}
            onChange={(event) => setConfidentialityConfirmed(event.target.checked)}
          />
          <span>I will handle this confidential HR report securely, share it only with authorized people, and verify its data source and scope before use.</span>
        </label>
        <p className="mt-2 text-[11px] text-neutral-500">{periodLabel} · {sourceLabel}. Current operational/reference tables are included as snapshots.</p>
        {loading && <p role="status" className="mt-2 text-xs text-neutral-600">Loading every report source…</p>}
        {!!reportErrors.length && <p role="alert" className="mt-2 text-xs font-semibold text-rose-700">Some report sources failed to load; exports are disabled to avoid an incomplete report. {reportErrors.join(' ')}</p>}
        {!e.live && <p role="status" className="mt-2 text-xs text-amber-800">Feedback measures are unavailable; local demo submissions and replies are excluded from report tables and exports.</p>}
        {system.aggregates.error && <p role="alert" className="mt-2 text-xs font-semibold text-amber-700">Monthly privacy-safe team totals are unavailable: {system.aggregates.error}</p>}
      </Panel>
      <Panel title="Available reports and data scope" hint="The full package respects Supabase row-level security and excludes private or ephemeral data.">
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {CATALOG.map(([title, description]) => (
            <li key={title} className="rounded-xl border border-white/80 bg-white/45 p-3">
              <h3 className="text-xs font-semibold text-neutral-900">{title}</h3>
              <p className="mt-1 text-[11px] leading-relaxed text-neutral-600">{description}</p>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[11px] text-neutral-600">
          The full report includes sensitive HR notes and case details. Anonymous submitter identities are not stored; private chat, online presence, participant-level Lakad-Usap details, and private Pugay messages are not exported.
        </p>
        <p className="mt-1 text-[11px] text-neutral-500">
          Pulse participation, satisfaction, comprehension, and generated trend charts are not treated as verified results. Device-local ideas and kudos may contain demo data.
        </p>
      </Panel>
      <section id="report-sheet" className="glass-tile p-5">
        <div className="flex items-center gap-2 text-neutral-900"><FileText size={18} /><h2 className="text-lg font-semibold">DINIG {type}</h2></div>
        <p className="text-[11px] text-neutral-500">{periodLabel} · prepared by {name} · {new Date().toLocaleDateString()} · {sourceLabel}</p>
        <p className="mt-1 text-[11px] font-semibold text-neutral-600">Confidential HR report · share only with authorized people.</p>
        {rep.selectedSections.map(({ title, table }) => (
          <div key={title} className="mt-4"><h3 className="text-sm font-semibold capitalize">{title}</h3><Tbl {...table} /></div>
        ))}
      </section>
    </div>
  );
}

function supabaseLabel(value: number | null): string {
  return value == null ? 'Unavailable' : 'Supabase aggregate';
}
