import { useEffect, type RefObject } from 'react';
import { motionMs, prefersReducedMotion } from '../../internal/motion';

/* What never starts a drag: fields, sliders, and anything that drags sideways or scrubs on its own */
const NO_DRAG = '[data-sk-no-drag],input,textarea,select,[role="slider"],[contenteditable="true"]';

interface Drag {
  y0: number;
  t0: number;
  y: number;
  t: number;
  dir: number;
  off: number;
  sc: HTMLElement | null;
  live: boolean;
}

/* The nearest scrolling body between the press and the sheet, which scrolls before the sheet moves */
function scrollerOf(target: Element, sheet: HTMLElement): HTMLElement | null {
  for (let n: Element | null = target; n && n !== sheet; n = n.parentElement) {
    if (n instanceof HTMLElement && n.scrollHeight > n.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(n).overflowY)) return n;
  }
  return null;
}

/**
 * A Sheet follows a drag down and closes past a quarter of its height or on a quick flick; short of that, or moving back up, it
 * springs back. Pulled up, or down while not `closable`, it resists. A touch drags from anywhere that is not a field, a slider,
 * `data-sk-no-drag` or a body with room to scroll up; a mouse or pen drags by the handle. `close` holds what closing runs.
 */
export function useSheetDrag(
  boxRef: RefObject<HTMLDivElement | null>,
  scrimRef: RefObject<HTMLDivElement | null>,
  on: boolean,
  close: RefObject<(() => void) | null | undefined>,
  closable: boolean,
): void {
  useEffect(() => {
    const el = boxRef.current;
    if (!on || !el) return undefined;
    const openAt = Date.now();
    let lastScroll = 0;
    let st: Drag | null = null;
    const num = (name: string, fallback: number) => {
      const v = parseFloat(getComputedStyle(el).getPropertyValue(name));
      return Number.isNaN(v) ? fallback : v;
    };
    const resist = (d: number) => Math.max(0, num('--sheet-drag-resistance', 8) * (Math.log(d + 1) - 2));

    function begin(y: number, target: EventTarget | null, handleOnly: boolean) {
      if (Date.now() - openAt < 500 || !(target instanceof Element)) return;
      if (target.closest(NO_DRAG)) return;
      if (handleOnly && !target.closest('.sk-sheet__handle')) return;
      if (window.getSelection && String(window.getSelection())) return;
      const now = Date.now();
      st = { y0: y, t0: now, y, t: now, dir: 0, off: 0, sc: scrollerOf(target, el!), live: false };
    }

    function place(off: number, animate: boolean, ms = 0) {
      const scrim = scrimRef.current;
      const h = el!.offsetHeight || 1;
      el!.style.transition = animate ? `transform ${ms}ms var(--sheet-easing)` : 'none';
      el!.style.transform = off ? `translateY(${off}px)` : '';
      if (scrim) {
        scrim.style.transition = animate ? `opacity ${ms}ms var(--sheet-easing)` : 'none';
        scrim.style.opacity = off > 0 ? String(Math.max(0, 1 - off / h)) : '';
      }
    }

    function move(y: number, ev?: Event) {
      if (!st) return;
      const dy = y - st.y0;
      const now = Date.now();
      if (!st.live) {
        /* Claim a downward start at once where the sheet may take it, before the browser commits the touch to a pan */
        if (dy > 0 && ev?.cancelable && (!st.sc || (st.sc.scrollTop <= 0 && now - lastScroll >= 100))) ev.preventDefault();
        if (Math.abs(dy) < 4) return;
        if (st.sc && (st.sc.scrollTop > 0 || dy < 0 || now - lastScroll < 100)) {
          st = null;
          return;
        }
        st.live = true;
        el!.setAttribute('data-dragging', '');
      }
      if (ev?.cancelable) ev.preventDefault();
      st.dir = y - st.y;
      st.y = y;
      st.t = now;
      st.off = dy > 0 && closable ? dy : (dy > 0 ? 1 : -1) * resist(Math.abs(dy));
      place(st.off, false);
    }

    function end() {
      const s = st;
      st = null;
      if (!s || !s.live) return;
      el!.removeAttribute('data-dragging');
      const h = el!.offsetHeight || 1;
      const speed = (s.y - s.y0) / Math.max(1, s.t - s.t0);
      const closing = closable && s.off > 0 && s.dir >= 0 && (speed > 0.4 || s.off >= h * 0.25);
      const still = prefersReducedMotion();
      const closeMs = motionMs('--sheet-close-duration');
      if (closing) {
        const gone = h + num('--sheet-inset', 8) + 24;
        if (!still) {
          const ms = Math.max(120, Math.round((closeMs * (gone - s.off)) / gone));
          /* An attribute, not a class: React rewrites className as it marks the sheet leaving */
          el!.setAttribute('data-flung', '');
          scrimRef.current?.setAttribute('data-flung', '');
          place(gone, true, ms);
          if (scrimRef.current) scrimRef.current.style.opacity = '0';
        }
        close.current?.();
        return;
      }
      if (still) {
        place(0, false);
        return;
      }
      place(0, true, closeMs);
      setTimeout(() => {
        if (!st && !el!.hasAttribute('data-flung')) {
          el!.style.transition = '';
          if (scrimRef.current) scrimRef.current.style.transition = '';
        }
      }, closeMs + 30);
    }

    const ts = (e: TouchEvent) => {
      if (e.touches.length === 1) begin(e.touches[0].clientY, e.target, false);
      else st = null;
    };
    const tm = (e: TouchEvent) => {
      if (st && e.touches.length === 1) move(e.touches[0].clientY, e);
    };
    const te = () => end();
    const pd = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || e.button !== 0) return;
      begin(e.clientY, e.target, true);
      if (!st) return;
      const pm = (ev: PointerEvent) => move(ev.clientY, ev);
      const pu = () => {
        window.removeEventListener('pointermove', pm);
        window.removeEventListener('pointerup', pu);
        window.removeEventListener('pointercancel', pu);
        end();
      };
      window.addEventListener('pointermove', pm);
      window.addEventListener('pointerup', pu);
      window.addEventListener('pointercancel', pu);
    };
    const sc = () => {
      lastScroll = Date.now();
    };
    el.addEventListener('touchstart', ts, { passive: true });
    el.addEventListener('touchmove', tm, { passive: false });
    el.addEventListener('touchend', te);
    el.addEventListener('touchcancel', te);
    el.addEventListener('pointerdown', pd);
    el.addEventListener('scroll', sc, true);
    return () => {
      el.removeEventListener('touchstart', ts);
      el.removeEventListener('touchmove', tm);
      el.removeEventListener('touchend', te);
      el.removeEventListener('touchcancel', te);
      el.removeEventListener('pointerdown', pd);
      el.removeEventListener('scroll', sc, true);
    };
  }, [on, closable, boxRef, scrimRef, close]);
}
