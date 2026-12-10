import type { ReactNode } from 'react';

export type DockItem = { id: string; label: string; icon: ReactNode; badge?: number };

/**
 * Apple-style floating dock. One icon button per section of the app, grouped by thin separators.
 * Hover (or keyboard focus) lifts the icon and shows its name; the current section is lit.
 */
export default function Dock({ groups, active, onPick }: { groups: DockItem[][]; active: string; onPick: (id: string) => void }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-3 z-40 flex justify-start pl-3 md:justify-center md:pl-0">
      <nav aria-label="App sections" className="dock pointer-events-auto max-w-[calc(100vw-5.75rem)] md:max-w-none">
        {groups.map((g, gi) => (
          <div key={gi} className="flex items-end gap-1.5">
            {gi > 0 && <span className="dock-sep" aria-hidden="true" />}
            {g.map((it) => (
              <button
                key={it.id}
                type="button"
                onClick={() => onPick(it.id)}
                aria-label={it.label}
                aria-current={active === it.id ? 'page' : undefined}
                className="dock-item"
              >
                {it.icon}
                <span className="dock-tip" role="tooltip">{it.label}</span>
                {it.badge ? <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-white px-1 text-[10px] font-bold text-[#B8003F]">{it.badge}</span> : null}
              </button>
            ))}
          </div>
        ))}
      </nav>
    </div>
  );
}
