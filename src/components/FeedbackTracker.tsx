import { ArrowUpCircle, Check } from 'lucide-react';
import { ESCALATE_DAYS, feedbackState } from '@/lib/engagement';
import type { FItem, FReply } from '@/lib/engagement';

/** Status tracking for one grievance: Submitted -> In review -> Responded (response time) -> Resolved, with auto-escalation. */
export default function FeedbackTracker({ item, replies }: { item: FItem; replies: FReply[] }) {
  const f = feedbackState(item, replies);
  const steps = [
    { l: 'Submitted', on: true },
    { l: 'In review', on: item.status !== 'Pending' || f.replied },
    { l: f.responseHours != null ? `Responded in ${f.responseHours < 1 ? '<1' : Math.round(f.responseHours)}h` : 'Responded', on: f.replied },
    { l: 'Resolved', on: item.status === 'Resolved' },
  ];
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px]" aria-label="Status tracking">
      {steps.map((s, i) => (
        <span key={s.l} className="inline-flex items-center gap-1.5">
          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold ${s.on ? 'bg-emerald-100 text-emerald-800' : 'bg-neutral-100 text-neutral-400'}`}>{s.on && <Check size={10} />}{s.l}</span>
          {i < steps.length - 1 && <span className="text-neutral-300">›</span>}
        </span>
      ))}
      {f.escalated && <span className="inline-flex items-center gap-1 rounded-full bg-[#B8003F] px-2 py-0.5 font-semibold text-white"><ArrowUpCircle size={11} />Escalated to Management ({ESCALATE_DAYS}+ days)</span>}
    </div>
  );
}
