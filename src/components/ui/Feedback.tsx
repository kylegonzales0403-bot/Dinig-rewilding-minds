import { useEffect, useState, type ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ToastItem {
  id: number;
  message: string;
  tone: 'success' | 'info' | 'error';
}

let toastSeq = 0;
let pushToastExternal: ((message: string, tone?: ToastItem['tone']) => void) | null = null;

export function pushToast(message: string, tone: ToastItem['tone'] = 'success') {
  pushToastExternal?.(message, tone);
}

export function ToastHost() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    pushToastExternal = (message, tone = 'success') => {
      const id = ++toastSeq;
      setToasts(t => [...t.slice(-3), { id, message, tone }]);
      setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3600);
    };
    return () => { pushToastExternal = null; };
  }, []);

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[9999] flex flex-col gap-2 items-center pointer-events-none" role="status" aria-live="polite">
      {toasts.map(t => (
        <div
          key={t.id}
          className={cn(
            'pointer-events-auto flex items-center gap-2 px-3 py-2 rounded-lg border-[3px] border-ink shadow-btn text-sm font-semibold bg-parchment-light text-ink toast-in',
            t.tone === 'success' && 'border-l-[8px] border-l-grass',
            t.tone === 'info' && 'border-l-[8px] border-l-sky',
            t.tone === 'error' && 'border-l-[8px] border-l-banner'
          )}
        >
          {t.tone === 'success' ? <CheckCircle2 className="w-4 h-4 text-grass-dark" /> : t.tone === 'error' ? <X className="w-4 h-4 text-banner-dark" /> : <Info className="w-4 h-4 text-sky-dark" />}
          {t.message}
        </div>
      ))}
    </div>
  );
}

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[9000] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-ink/50" onClick={onClose} />
      <div className="relative parchment-card w-full max-w-md max-h-[85vh] overflow-auto scrollbar-thin">
        <div className="flex items-center justify-between border-b-[3px] border-ink bg-parchment-dark rounded-t-[11px] px-3 py-2">
          <h3 className="font-display text-ink">{title}</h3>
          <button type="button" onClick={onClose} className="p-1 rounded border-2 border-ink bg-parchment-light" aria-label="Close dialog">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-3">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmButton({ onConfirm, children, className, confirmText = 'Are you sure?', disabled }: { onConfirm: () => void; children: ReactNode; className?: string; confirmText?: string; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)} disabled={disabled}>
        {children}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Please confirm">
        <p className="text-sm text-ink/80">{confirmText}</p>
        <div className="flex gap-2 mt-3 justify-end">
          <button type="button" className="ghost-btn" onClick={() => setOpen(false)}>Cancel</button>
          <button type="button" className="banner-btn" onClick={() => { setOpen(false); onConfirm(); }}>
            <AlertTriangle className="w-4 h-4" /> Yes, continue
          </button>
        </div>
      </Modal>
    </>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded bg-ink/10 border border-ink/20', className)} aria-hidden />;
}

export function EmptyStateInline({ text }: { text: string }) {
  return <p className="text-xs text-ink/60 italic text-center py-4">{text}</p>;
}
