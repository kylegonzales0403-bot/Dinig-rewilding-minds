import { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { useStore, STAGE_FILIPINO } from '@/store';
import { BuildingPageHeader, PageBody, SectionCard } from '@/components/PageChrome';
import { DataTable, type Column } from '@/components/ui/Data';
import { Chip, SampleDataBadge } from '@/components/ui';
import { pushToast } from '@/components/ui/Feedback';
import { announcements } from '@/data/mockData';
import type { FeedbackScroll } from '@/data/types';

type ReportTab = 'feedback' | 'announcements';

function exportCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const csv = [headers.map(esc).join(','), ...rows.map(r => r.map(esc).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
  pushToast(`Exported ${filename}`);
}

export function ReportsPage() {
  const { feedback, profile } = useStore();
  const [tab, setTab] = useState<ReportTab>('feedback');

  const feedbackCols: Column<FeedbackScroll>[] = useMemo(
    () => [
      { key: 'title', label: 'Feedback', sortable: true, getSortValue: r => r.title, render: r => <span className="font-semibold">{r.title}</span> },
      { key: 'author', label: 'From', sortable: true, getSortValue: r => r.authorName },
      { key: 'type', label: 'Type', sortable: true, getSortValue: r => r.type, render: r => <Chip label={r.type} /> },
      { key: 'stage', label: 'Stage', sortable: true, getSortValue: r => STAGE_FILIPINO[r.stage], render: r => <Chip label={r.stage} /> },
      { key: 'date', label: 'Submitted', sortable: true, getSortValue: r => r.submittedAt, render: r => r.submittedAt },
    ],
    []
  );

  const annCols = useMemo(
    () => [
      { key: 'title', label: 'Announcement', sortable: true, getSortValue: (a: (typeof announcements)[number]) => a.title, render: (a: (typeof announcements)[number]) => <span className="font-semibold">{a.title}</span> },
      { key: 'ack', label: 'Acknowledged', sortable: true, getSortValue: (a: (typeof announcements)[number]) => a.acknowledged, render: (a: (typeof announcements)[number]) => `${a.acknowledged}/${a.delivered}` },
      { key: 'und', label: 'Understood', sortable: true, getSortValue: (a: (typeof announcements)[number]) => a.understood },
      { key: 'hrs', label: 'Avg hrs to ack', sortable: true, getSortValue: (a: (typeof announcements)[number]) => a.avgHoursToAck, render: (a: (typeof announcements)[number]) => `${a.avgHoursToAck}h` },
    ],
    []
  );

  const doExport = () => {
    if (tab === 'feedback') {
      exportCsv(
        `${profile.companyName}-feedback-report.csv`,
        ['Title', 'From', 'Type', 'Stage', 'Submitted'],
        feedback.map(f => [f.title, f.authorName, f.type, STAGE_FILIPINO[f.stage], f.submittedAt])
      );
    } else {
      exportCsv(
        `${profile.companyName}-announcements-report.csv`,
        ['Announcement', 'Acknowledged', 'Understood', 'Avg hours to acknowledge'],
        announcements.map(a => [a.title, `${a.acknowledged}/${a.delivered}`, a.understood, `${a.avgHoursToAck}h`])
      );
    }
  };

  return (
    <>
      <BuildingPageHeader title="Reports" subtitle="Sortable, exportable records across every dashboard" tone="#5FB2DD" icon={<Printer className="w-6 h-6 text-ink" />}>
        <SampleDataBadge />
      </BuildingPageHeader>

      <PageBody className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setTab('feedback')} className={`ghost-btn ${tab === 'feedback' ? 'bg-ember' : ''}`} aria-pressed={tab === 'feedback'}>Feedback ledger</button>
          <button type="button" onClick={() => setTab('announcements')} className={`ghost-btn ${tab === 'announcements' ? 'bg-ember' : ''}`} aria-pressed={tab === 'announcements'}>Announcement reach</button>
          <div className="ml-auto flex gap-2">
            <button type="button" className="ember-btn" onClick={doExport}>
              <Download className="w-4 h-4" /> Export CSV
            </button>
            <button type="button" className="ghost-btn" onClick={() => { pushToast('Opening print view…', 'info'); window.print(); }}>
              <Printer className="w-4 h-4" /> Print
            </button>
          </div>
        </div>

        <SectionCard title={tab === 'feedback' ? 'Feedback ledger' : 'Announcement reach'}>
          {tab === 'feedback' ? (
            <DataTable columns={feedbackCols} rows={feedback} pageSize={8} />
          ) : (
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            <DataTable columns={annCols as any} rows={announcements} pageSize={8} />
          )}
        </SectionCard>

        <p className="text-[11px] text-ink/60">Conceptual dashboard using sample data.</p>
      </PageBody>
    </>
  );
}
