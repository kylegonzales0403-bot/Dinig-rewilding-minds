import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SampleDataBadge } from '@/components/ui';

export function BuildingPageHeader({
  title,
  subtitle,
  icon,
  tone = '#E8743B',
  children,
}: {
  title: string;
  subtitle: string;
  icon: ReactNode;
  tone?: string;
  children?: ReactNode;
}) {
  return (
    <div className="border-b-[3px] border-ink bg-wood text-parchment-light">
      <div className="px-4 sm:px-6 py-4 flex flex-wrap items-center gap-3">
        <Link
          to="/"
          className="ghost-btn shrink-0"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Town
        </Link>
        <div
          className="flex items-center justify-center w-11 h-11 rounded-lg border-[3px] border-ink shrink-0"
          style={{ backgroundColor: tone }}
        >
          {icon}
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-xl sm:text-2xl leading-tight text-shadow-outline">{title}</h1>
          <p className="text-xs sm:text-sm text-parchment-dark">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2">{children}</div>
      </div>
    </div>
  );
}

export function PageBody({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('flex-1 px-4 sm:px-6 py-5 max-w-6xl w-full mx-auto', className)}>{children}</div>
  );
}

export function SectionCard({
  title,
  action,
  children,
  className,
  badge,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  badge?: ReactNode;
}) {
  return (
    <section className={cn('parchment-card p-4 flex flex-col gap-3', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-lg text-ink flex items-center gap-2">
          {title}
          {badge}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function SampleBadgeLine() {
  return (
    <div className="flex justify-end">
      <SampleDataBadge />
    </div>
  );
}
