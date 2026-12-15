import { useLayoutEffect, useRef, type CSSProperties, type KeyboardEvent, type KeyboardEventHandler, type ReactNode } from 'react';
import { cx } from '../../internal/cx';
import { useFocusScope } from '../../internal/focus';
import { usePresence } from '../../internal/presence';
import { cssLength } from '../../internal/cssLength';
import { follow, lift, placedAgainst, unlift } from '../../internal/lift';
import { isPhone, usePageLock } from '../../internal/pageLock';
import '../../base.css';
import './Popover.css';

export interface PopoverProps {
  /** The surface's id, for a control's aria-controls (SideNav's switcher). */
  id?: string;
  /** false plays its exit, then it unmounts. Default true. */
  open?: boolean;
  /** Keys pressed inside it, before its own Escape. */
  onKeyDown?: KeyboardEventHandler;
  /** With it, the popover takes focus while open; Escape or a press outside runs it, and focus goes back. */
  onClose?: () => void;
  /**
   * Pinned under what opened it (default): wrap that in a relative container and put the Popover inside. It stays inside the
   * window: it moves sideways off an edge, opens above where there is more room there, and scrolls where neither side holds it.
   * `false` places it by `style`.
   */
  anchored?: boolean;
  /** Anchored with its own width, lined up with the anchor's start or end edge (default: the anchor's width). */
  align?: 'start' | 'end';
  /** Names the surface for screen readers. */
  label?: string;
  /** The surface's role (default dialog), e.g. menu. */
  role?: string;
  /** Inline style on the root element. */
  style?: CSSProperties;
  /** Its content: a menu, a small form, a hover card. */
  children?: ReactNode;
  /** Extra class on the root element. */
  className?: string;
}

/* With onClose it takes focus while open: Escape or a press outside closes it and focus goes back. Without, it never moves focus,
   so a hover card stays where the pointer put it. */
/**
 * Popover is a raised surface that floats over the page: a menu, a hover card, a small form.
 *
 * Not for a list of options with search (`Picker`); a task that needs the page's whole attention (`Dialog`); the same choices
 * on a phone (`Sheet`).
 *
 * Accessibility: A dialog named by `label` (`role` changes the role). With `onClose` it takes focus while open (the current
 * choice, else its first control, else itself), and a press on its words keeps focus inside; Escape, a press outside or Tab out of it runs `onClose`,
 * and after Escape focus goes back to what opened it; without `onClose` it never moves focus.
 *
 * @version 1.5
 * @see README.md for when to use it, its states and its accessibility in full.
 */
export function Popover({ id, open, onKeyDown, onClose, anchored, align, label, role, style, children, className }: PopoverProps) {
  const p = usePresence(open !== false, '--popover-leaving-drop-out-animation'), box = useRef<HTMLDivElement>(null);
  usePageLock(p.mounted && anchored !== false && isPhone());
  const keys = useFocusScope(box, {
    open: open !== false && !!onClose, onClose, outside: true,
    /* A list's selected option is left to the list (Picker keeps focus in its search field) */
    first: (b) => b.querySelector<HTMLElement>('[aria-pressed="true"], [aria-checked="true"]'),
  });
  useLayoutEffect(() => {
    const el = box.current;
    if (!p.mounted || !el) return undefined;
    if (anchored === false) { unlift(el); return undefined; }
    if (isPhone()) {
      unlift(el);
      /* One its CSS draws as a sheet has its place already */
      if (getComputedStyle(el).position === 'fixed') return undefined;
      const slide = () => slideInside(el);
      slide();
      window.addEventListener('resize', slide);
      return () => window.removeEventListener('resize', slide);
    }
    const lifted = lift(el);
    const fit = lifted ? () => fitLifted(el, align) : () => fitInPlace(el);
    fit();
    const stop = lifted ? follow(el, fit) : (window.addEventListener('resize', fit), () => window.removeEventListener('resize', fit));
    if (document.fonts && document.fonts.status !== 'loaded') void document.fonts.ready.then(() => { if (box.current === el) fit(); });
    return stop;
  }, [p.mounted, align, anchored]);
  if (!p.mounted) return null;
  const onKey = onKeyDown || onClose ? (e: KeyboardEvent) => { if (onKeyDown) onKeyDown(e); if (onClose) keys(e); } : undefined;
  return (
    <div ref={box} id={id} className={cx('sk-popover', anchored !== false && 'is-anchored', align && 'is-' + align, p.leaving && 'is-leaving', className)} role={role || 'dialog'} aria-label={label} style={style} onKeyDown={onKey}>
      {children}
    </div>
  );
}

/* In the top layer, against the window: under the box it hangs from (its width, or its own lined up with that box's start or
   end), moved sideways off an edge, opened above where there is more room there, and scrolled where neither side holds it */
function fitLifted(el: HTMLElement, align: PopoverProps['align']) {
  el.removeAttribute('data-side'); el.style.maxHeight = '';
  const m = cssLength(el, '--popover-edge-margin') || 8, gap = cssLength(el, '--popover-anchored-top');
  const at = placedAgainst(el), r = at.getBoundingClientRect();
  const boxLeft = r.left + at.clientLeft, boxTop = r.top + at.clientTop, boxWidth = at.clientWidth, boxBottom = boxTop + at.clientHeight;
  if (align) el.style.removeProperty('width'); else el.style.width = boxWidth + 'px';
  const vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight, w = el.offsetWidth;
  const left = Math.max(m, Math.min(align === 'end' ? boxLeft + boxWidth - w : boxLeft, vw - m - w));
  const below = vh - m - (boxBottom + gap), above = boxTop - gap - m;
  let top = boxBottom + gap;
  if (el.offsetHeight > below && above > below) {
    el.setAttribute('data-side', 'above');
    if (el.offsetHeight > above) el.style.maxHeight = Math.floor(above) + 'px';
    top = boxTop - gap - el.offsetHeight;
  } else if (el.offsetHeight > below) el.style.maxHeight = Math.floor(below) + 'px';
  el.style.left = Math.round(left) + 'px';
  el.style.top = Math.round(top) + 'px';
}

const edgeMargin = (el: HTMLElement) => parseFloat(getComputedStyle(el).getPropertyValue('--popover-edge-margin')) || 8;
/* Layout boxes, not the drawn one: the drop-in animation's transform never moves what is measured */
function laidOut(el: HTMLElement) {
  const op = el.offsetParent, opr = op ? op.getBoundingClientRect() : { left: 0, top: 0 };
  return { left: opr.left + (op ? op.clientLeft : 0) + el.offsetLeft, top: opr.top + (op ? op.clientTop : 0) + el.offsetTop };
}

/* Moved sideways off an edge of the window, from where its CSS puts it */
function slideInside(el: HTMLElement) {
  el.style.removeProperty('--popover-shift');
  const m = edgeMargin(el), { left } = laidOut(el), right = left + el.offsetWidth, vw = document.documentElement.clientWidth;
  let dx = 0;
  if (right > vw - m) dx = vw - m - right;
  if (left + dx < m) dx = m - left;
  if (dx) el.style.setProperty('--popover-shift', Math.round(dx) + 'px');
}

/* Where the browser has no top layer: kept inside the window from where its CSS puts it */
function fitInPlace(el: HTMLElement) {
  el.removeAttribute('data-side'); el.style.maxHeight = '';
  slideInside(el);
  const m = edgeMargin(el), { top } = laidOut(el), height = el.offsetHeight, vh = window.innerHeight;
  const below = vh - m - top;
  if (height <= below) return;
  const at = el.parentElement ? el.parentElement.getBoundingClientRect() : { top, bottom: top }, above = at.top - (top - at.bottom) - m;
  if (above > below) { el.setAttribute('data-side', 'above'); if (height > above) el.style.maxHeight = Math.floor(above) + 'px'; }
  else el.style.maxHeight = Math.floor(below) + 'px';
}
