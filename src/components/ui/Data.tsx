import { useMemo, useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function Card({ title, action, children, className, badge }: { title?: string; action?: ReactNode; children: ReactNode; className?: string; badge?: ReactNode }) {
  return (
    <section className={cn('parchment-card p-4 flex flex-col gap-3', className)}>
      {(title || action) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {title && <h2 className="font-display text-lg text-ink flex items-center gap-2">{title}{badge}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, value, sub, tone = 'ember' }: { label: string; value: string | number; sub?: string; tone?: 'ember' | 'forge' | 'grass' | 'sky' | 'banner' }) {
  const tones: Record<string, string> = { ember: 'bg-ember', forge: 'bg-forge', grass: 'bg-grass-light', sky: 'bg-sky', banner: 'bg-banner-light' };
  return (
    <div className={cn('parchment-card p-3 flex flex-col gap-0.5 border-b-[6px]', tones[tone])}>
      <span className="text-xs font-semibold text-ink/70 uppercase tracking-wide">{label}</span>
      <span className="font-display text-2xl text-ink">{value}</span>
      {sub && <span className="text-xs text-ink/70">{sub}</span>}
    </div>
  );
}

export function ProgressBar({ value, max = 100, color = '#E8743B', label }: { value: number; max?: number; color?: string; label?: string }) {
  const pct = Math.min(100, Math.round((value / max) * 100));
  return (
    <div className="w-full">
      <div className="flex justify-between text-[11px] font-semibold text-ink/70">
        <span>{label}</span>
        <span>{pct}%</span>
      </div>
      <div className="h-3 rounded-full border-2 border-ink bg-parchment overflow-hidden" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label || 'progress'}>
        <div className="h-full transition-all duration-500" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  );
}

export interface Column<T> {
  key: string;
  label: string;
  render?: (row: T) => ReactNode;
  sortable?: boolean;
  getSortValue?: (row: T) => string | number;
}

export function DataTable<T extends { id: string }>({ columns, rows, pageSize = 8, emptyText = 'Walang laman — nothing here yet.' }: { columns: Column<T>[]; rows: T[]; pageSize?: number; emptyText?: string }) {
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [dir, setDir] = useState<1 | -1>(1);
  const [page, setPage] = useState(0);

  const sorted = useMemo(() => {
    if (!sortKey) return rows;
    const col = columns.find(c => c.key === sortKey);
    if (!col?.getSortValue) return rows;
    return [...rows].sort((a, b) => {
      const va = col.getSortValue!(a);
      const vb = col.getSortValue!(b);
      return (va < vb ? -1 : va > vb ? 1 : 0) * dir;
    });
  }, [rows, sortKey, dir, columns]);

  const pages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const view = sorted.slice(page * pageSize, page * pageSize + pageSize);

  return (
    <div className="space-y-2">
      <div className="overflow-x-auto scrollbar-thin">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="bg-wood text-parchment-light">
              {columns.map(c => (
                <th key={c.key} className="p-1.5 border-2 border-ink text-left whitespace-nowrap">
                  {c.sortable ? (
                    <button type="button" className="underline decoration-dotted" onClick={() => { setSortKey(c.key); setDir(prev => (sortKey === c.key ? (prev === 1 ? -1 : 1) : 1)); }}>
                      {c.label} {sortKey === c.key ? (dir === 1 ? '▲' : '▼') : ''}
                    </button>
                  ) : c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {view.map(row => (
              <tr key={row.id} className="odd:bg-parchment">
                {columns.map(c => (
                  <td key={c.key} className="p-1.5 border-2 border-ink">{c.render ? c.render(row) : String((row as Record<string, unknown>)[c.key] ?? '')}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {sorted.length === 0 && <p className="text-xs text-ink/60 italic">{emptyText}</p>}
      {pages > 1 && (
        <div className="flex items-center gap-2 justify-end text-xs">
          <button type="button" className="ghost-btn" disabled={page === 0} onClick={() => setPage(p => p - 1)}>Prev</button>
          <span className="font-semibold">{page + 1} / {pages}</span>
          <button type="button" className="ghost-btn" disabled={page >= pages - 1} onClick={() => setPage(p => p + 1)}>Next</button>
        </div>
      )}
    </div>
  );
}
