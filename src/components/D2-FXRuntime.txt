import { useEffect } from 'react';

/**
 * <FX /> — mount once near the root of the app (after fx.css is imported).
 * It upgrades EXISTING components without editing them:
 *   .bento cards      -> cursor spotlight + glowing border + gentle 3D tilt
 *   primary buttons   -> shine sweep, press feedback, click ripple, magnetic pull
 *   cards below fold  -> scroll reveal (fade, rise, un-blur)
 *   whole page        -> ambient aurora + grain, scroll progress bar, pointer parallax
 * Everything is skipped for prefers-reduced-motion; tilt/magnetic are skipped on touch screens.
 * Opt out on any element with data-fx="off".
 */
const PRIMARY = /bg-\[#B8003F\]|from-\[#B8003F\]|bg-\[#1B1B22\]|bg-\[#5E0020\]|bg-neutral-900|bg-\[#F2A93B\]/;

export default function FX() {
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    const root = document.documentElement;
    const cleanups: Array<() => void> = [];

    /* ---------- classify: tag buttons, queue reveals ---------- */
    const io = reduce ? null : new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const el = e.target as HTMLElement;
        io?.unobserve(el);
        el.style.transitionDelay = `${Math.min(Number(el.dataset.fxI ?? 0), 5) * 70}ms`;
        el.classList.add('fx-in');
        window.setTimeout(() => { el.classList.remove('fx-pre', 'fx-in'); el.style.transitionDelay = ''; }, 1000);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    let batch = 0;

    const scan = (node: ParentNode) => {
      node.querySelectorAll<HTMLElement>('button, a').forEach((b) => {
        if (b.classList.contains('fx-btn') || b.dataset.fx === 'off' || !PRIMARY.test(b.className)) return;
        if (/\b(fixed|absolute|sticky)\b/.test(b.className) || b.querySelector(':scope > .absolute')) return; // floating buttons and buttons with badges stay untouched
        b.classList.add('fx-btn');
      });
      if (!io) return;
      node.querySelectorAll<HTMLElement>('.bento').forEach((c) => {
        if (c.dataset.fxSeen || c.closest('.stagger') || c.dataset.fx === 'off') return;
        c.dataset.fxSeen = '1';
        if (c.getBoundingClientRect().top < window.innerHeight * 0.95) return; // already on screen: no flash
        c.dataset.fxI = String(batch++ % 6);
        c.classList.add('fx-pre');
        io.observe(c);
      });
    };
    scan(document.body);
    const mo = new MutationObserver((muts) => {
      let dirty = false;
      muts.forEach((m) => m.addedNodes.forEach((n) => { if (n.nodeType === 1) dirty = true; }));
      if (dirty) window.requestAnimationFrame(() => { batch = 0; scan(document.body); });
    });
    mo.observe(document.body, { childList: true, subtree: true });
    cleanups.push(() => { mo.disconnect(); io?.disconnect(); });

    if (!reduce) {
      /* ---------- pointer: spotlight, tilt, magnetic, parallax ---------- */
      let raf = 0;
      let last: PointerEvent | null = null;
      let tilted: HTMLElement | null = null;
      let pulled: HTMLElement | null = null;
      const reset = (el: HTMLElement | null, kind: 'tilt' | 'pull') => {
        if (!el) return;
        if (kind === 'tilt') el.style.transform = '';
        else { el.style.removeProperty('--tx'); el.style.removeProperty('--ty'); }
      };
      const tick = () => {
        raf = 0;
        const e = last; if (!e) return;
        root.style.setProperty('--px', (e.clientX / window.innerWidth - 0.5).toFixed(3));
        root.style.setProperty('--py', (e.clientY / window.innerHeight - 0.5).toFixed(3));
        const t = e.target as Element | null;
        const card = (t?.closest?.('.bento') as HTMLElement | null) ?? null;
        if (card && card.dataset.fx !== 'off') {
          const r = card.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
          card.style.setProperty('--mx', `${x}px`); card.style.setProperty('--my', `${y}px`);
          if (!coarse && card.classList.contains('bento-hover') && card.dataset.fxTilt !== 'off') {
            const max = r.width * r.height > 150000 ? 1.8 : 6;           // big panels barely move, KPI cards lean in
            card.style.transform = `perspective(1000px) rotateX(${(((y / r.height) - 0.5) * -2 * max).toFixed(2)}deg) rotateY(${(((x / r.width) - 0.5) * 2 * max).toFixed(2)}deg) translateY(-3px)`;
            if (tilted && tilted !== card) reset(tilted, 'tilt');
            tilted = card;
          }
        } else if (tilted) { reset(tilted, 'tilt'); tilted = null; }
        const btn = (t?.closest?.('.fx-btn') as HTMLElement | null) ?? null;
        if (btn && !coarse) {
          const r = btn.getBoundingClientRect();
          if (r.width >= 96) {
            btn.style.setProperty('--tx', `${(((e.clientX - r.left) / r.width - 0.5) * 8).toFixed(1)}px`);
            btn.style.setProperty('--ty', `${(((e.clientY - r.top) / r.height - 0.5) * 6).toFixed(1)}px`);
          }
          if (pulled && pulled !== btn) reset(pulled, 'pull');
          pulled = btn;
        } else if (pulled) { reset(pulled, 'pull'); pulled = null; }
      };
      const onMove = (e: PointerEvent) => { last = e; if (!raf) raf = window.requestAnimationFrame(tick); };
      const onLeave = () => { reset(tilted, 'tilt'); reset(pulled, 'pull'); tilted = pulled = null; };
      const onDown = (e: PointerEvent) => {
        const b = (e.target as Element | null)?.closest?.('.fx-btn') as HTMLElement | null;
        if (!b) return;
        const r = b.getBoundingClientRect();
        b.style.setProperty('--rx', `${e.clientX - r.left}px`); b.style.setProperty('--ry', `${e.clientY - r.top}px`);
        b.classList.remove('fx-rip'); void b.offsetWidth; b.classList.add('fx-rip');
        b.addEventListener('animationend', () => b.classList.remove('fx-rip'), { once: true });
      };
      document.addEventListener('pointermove', onMove, { passive: true });
      document.addEventListener('pointerdown', onDown, { passive: true });
      document.documentElement.addEventListener('pointerleave', onLeave);
      cleanups.push(() => { document.removeEventListener('pointermove', onMove); document.removeEventListener('pointerdown', onDown); document.documentElement.removeEventListener('pointerleave', onLeave); if (raf) cancelAnimationFrame(raf); });
    }

    /* ---------- scroll progress (window or the main scroll container) ---------- */
    let sraf = 0;
    const onScroll = (e: Event) => {
      if (sraf) return;
      sraf = window.requestAnimationFrame(() => {
        sraf = 0;
        const t = e.target === document ? document.documentElement : (e.target as HTMLElement);
        const max = t.scrollHeight - t.clientHeight;
        if (max > 200) root.style.setProperty('--sp', Math.min(1, Math.max(0, t.scrollTop / max)).toFixed(4));
      });
    };
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    cleanups.push(() => { document.removeEventListener('scroll', onScroll, { capture: true } as EventListenerOptions); if (sraf) cancelAnimationFrame(sraf); });

    return () => cleanups.forEach((f) => f());
  }, []);

  return (
    <>
      <div className="fx-aurora" aria-hidden="true"><i /><i /><i /></div>
      <div className="fx-grain" aria-hidden="true" />
      <div className="fx-progress" aria-hidden="true" />
    </>
  );
}
