import { Fragment } from 'react';
import type { DockItem } from '@/components/Dock';

/** Left navigation rail (desktop). Icons only, with the dock's lift-and-scale hover and a name tooltip. */
export default function Sidebar({ groups, active, onPick }: { groups: DockItem[][]; active: string; onPick: (id: string) => void }) {
  return (
    <nav aria-label="Main navigation" className="sidebar-glass fixed bottom-3 left-3 top-[4.25rem] z-40 hidden w-[3.75rem] flex-col gap-1 overflow-visible rounded-3xl border border-white/30 bg-[#2B000E]/55 p-2 text-white shadow-2xl backdrop-blur-2xl md:flex">
      {groups.map((g, gi) => (
        <Fragment key={gi}>
          {gi > 0 && <span className="sidebar-sep" aria-hidden="true" />}
          {g.map((it) => (
            <button key={it.id} type="button" onClick={() => onPick(it.id)} aria-label={it.label} aria-current={active === it.id ? 'page' : undefined}
              className="dock-item rail-item mx-auto h-11 w-11 rounded-2xl">
              {it.icon}
              <span className="dock-tip rail-tip" role="tooltip">{it.label}</span>
            </button>
          ))}
        </Fragment>
      ))}
    </nav>
  );
}
