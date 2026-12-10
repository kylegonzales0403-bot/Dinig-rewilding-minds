import { motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import type { Coordinator } from '@/data/types';

export function ParchmentCard({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('parchment-card p-4', className)}>{children}</div>;
}

export function BannerHeader({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className="relative inline-block">
      <div className={cn('banner-header', className)}>{children}</div>
      <div className="absolute -bottom-[10px] left-1/2 -translate-x-1/2 w-0 h-0 border-l-[10px] border-r-[10px] border-t-[10px] border-l-transparent border-r-transparent border-t-ink" />
      <div className="absolute -bottom-[7px] left-1/2 -translate-x-1/2 w-0 h-0 border-l-[7px] border-r-[7px] border-t-[7px] border-l-transparent border-r-transparent border-t-banner" />
    </div>
  );
}

export function WaxSeal({ children, className, color = '#C8433A' }: { children: ReactNode; className?: string; color?: string }) {
  return (
    <span
      className={cn('inline-flex items-center justify-center min-w-[22px] h-[22px] px-1 rounded-full font-display text-[11px] text-parchment-light border-2 border-ink shadow-[0_2px_0_0_#2B2438]', className)}
      style={{ backgroundColor: color }}
    >
      {children}
    </span>
  );
}

const chipColors: Record<string, string> = {
  Submitted: 'bg-stone-light text-ink',
  Acknowledged: 'bg-sky text-ink',
  'Response Given': 'bg-ember text-ink',
  'Action Plan': 'bg-forge text-ink',
  Implemented: 'bg-grass-light text-ink',
  Verified: 'bg-grass text-parchment-light',
  Approved: 'bg-ember text-ink',
  Scheduled: 'bg-sky text-ink',
  Done: 'bg-grass text-parchment-light',
  Proposed: 'bg-stone-light text-ink',
  Continue: 'bg-grass text-parchment-light',
  Improve: 'bg-ember text-ink',
  Replace: 'bg-banner text-parchment-light',
  concern: 'bg-banner-light text-ink',
  suggestion: 'bg-sky text-ink',
  opinion: 'bg-ember-light text-ink',
  appreciation: 'bg-grass-light text-ink',
};

export function Chip({ label, className }: { label: string; className?: string }) {
  return (
    <span className={cn('status-chip', chipColors[label] || 'bg-parchment text-ink', className)}>
      {label}
    </span>
  );
}

export function ShieldAvatar({
  coord,
  size = 40,
  className,
}: {
  coord: Coordinator;
  size?: number;
  className?: string;
}) {
  return (
    <span
      className={cn('relative inline-flex items-center justify-center shrink-0', className)}
      style={{ width: size, height: size }}
      title={coord.name}
    >
      <svg viewBox="0 0 40 44" width={size} height={size} className="drop-shadow-[0_2px_0_rgba(43,36,56,0.25)]">
        <path
          d="M20 2 37 8v14c0 9-7 15-17 20C10 37 3 31 3 22V8z"
          fill={coord.color}
          stroke="#2B2438"
          strokeWidth="3"
        />
        <circle cx="20" cy="16" r="7" fill={coord.skin} stroke="#2B2438" strokeWidth="2" />
        <path d="M13 15c1-5 13-5 14 0-2-2-12-2-14 0z" fill={coord.hair} />
        <circle cx="17.5" cy="17" r="1.2" fill="#2B2438" />
        <circle cx="22.5" cy="17" r="1.2" fill="#2B2438" />
        <path d="M17.5 20.5c1.5 1.2 3.5 1.2 5 0" stroke="#2B2438" strokeWidth="1.4" fill="none" strokeLinecap="round" />
        <path d="M12 28c2.5 3 5.5 4.5 8 4.5s5.5-1.5 8-4.5" fill={coord.color} stroke="#2B2438" strokeWidth="2" />
      </svg>
      {coord.online && (
        <span
          className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-grass border-2 border-ink"
          style={{ width: size > 32 ? 12 : 8, height: size > 32 ? 12 : 8 }}
        />
      )}
    </span>
  );
}

export function ScrollIcon({ className, sealed = false }: { className?: string; sealed?: boolean }) {
  return (
    <svg viewBox="0 0 32 24" className={className} width={28} height={20}>
      <rect x="3" y="3" width="26" height="18" rx="3" fill="#FBF0DA" stroke="#2B2438" strokeWidth="2.5" />
      <line x1="8" y1="9" x2="24" y2="9" stroke="#2B2438" strokeWidth="1.6" />
      <line x1="8" y1="13" x2="20" y2="13" stroke="#2B2438" strokeWidth="1.6" />
      {sealed && <circle cx="24" cy="16" r="3.4" fill="#C8433A" stroke="#2B2438" strokeWidth="1.4" />}
    </svg>
  );
}

export function FlyingScroll({
  x,
  y,
  sealed = false,
  label,
}: {
  x: number | string;
  y: number | string;
  sealed?: boolean;
  label?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.4 }}
      animate={{
        opacity: [0, 1, 1, 0],
        scale: [0.4, 1, 1, 0.8],
        x: 0,
        y: 0,
      }}
      exit={{ opacity: 0 }}
      transition={{ duration: 2.4, times: [0, 0.15, 0.85, 1] }}
      className="absolute z-30 flex flex-col items-center pointer-events-none"
      style={{ left: x, top: y }}
    >
      <motion.div animate={{ rotate: [-8, 8, -8] }} transition={{ duration: 0.8, repeat: Infinity }}>
        <ScrollIcon sealed={sealed} />
      </motion.div>
      {label && (
        <span className="mt-0.5 text-[10px] font-semibold text-ink bg-parchment-light/95 border-2 border-ink rounded px-1.5">
          {label}
        </span>
      )}
    </motion.div>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-8 px-4 border-[3px] border-dashed border-ink/30 rounded-card">
      <span className="font-display text-ink/60 text-lg">{title}</span>
      {hint && <span className="text-sm text-ink/60 mt-1">{hint}</span>}
    </div>
  );
}

export function SampleDataBadge() {
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-full border-2 border-ink/40 bg-parchment/60 text-[10px] font-semibold text-ink/60 uppercase tracking-wide">
      Sample data
    </span>
  );
}

export function StatTile({ label, value, sub, tone = 'ember' }: { label: string; value: string | number; sub?: string; tone?: 'ember' | 'forge' | 'grass' | 'sky' | 'banner' }) {
  const tones: Record<string, string> = {
    ember: 'bg-ember',
    forge: 'bg-forge',
    grass: 'bg-grass-light',
    sky: 'bg-sky',
    banner: 'bg-banner-light',
  };
  return (
    <div className={cn('parchment-card p-3 flex flex-col gap-0.5 border-b-[6px]', tones[tone])}>
      <span className="text-xs font-semibold text-ink/70 uppercase tracking-wide">{label}</span>
      <span className="font-display text-2xl text-ink">{value}</span>
      {sub && <span className="text-xs text-ink/70">{sub}</span>}
    </div>
  );
}
