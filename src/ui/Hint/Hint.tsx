import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { cx } from '../../internal/cx';
import { cssLength } from '../../internal/cssLength';
import { follow, lift } from '../../internal/lift';
import { motionMs } from '../../internal/motion';
import '../../base.css';
import './Hint.css';

export interface HintProps {
  /** The control's name ("Dialogue"). */
  label: string;
  /** The key that does the same ("T", "⌘Z"). */
  keys?: string;
  /** Where it shows: over the control (default), under it, or at its start or end (`end` beside a vertical rail). */
  side?: 'top' | 'bottom' | 'start' | 'end';
  /** Shown now (a board). */
  open?: boolean;
  /** The control it names. */
  children: ReactNode;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Hint is a control's name and the key that does the same, over it: shown on hover after `hint-delay` and at once on keyboard
 * focus, gone when the pointer leaves, focus moves or Escape is pressed. It never takes focus.
 *
 * Not for what a field controls (`FieldHelp`); anything to press or read at length (`Popover`); words that must always show (write
 * them on the control).
 *
 * Accessibility: The hint is hidden from screen readers: the control's own name says it, and `keys` sets `aria-keyshortcuts` on an
 * `IconButton`. It shows on keyboard focus as on hover, and Escape hides it without moving focus. It holds still under reduced
 * motion. In forced colours it has a border.
 *
 * @version 1.1
 * @see README.md for when to use it, its states and its accessibility in full.
 */
export function Hint({ label, keys, side, open: shown, children, className }: HintProps) {
  const [on, setOn] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const open = shown !== undefined ? shown : on;
  function show(now: boolean) {
    clearTimeout(timer.current);
    if (now) setOn(true);
    else timer.current = setTimeout(() => setOn(true), motionMs('--hint-delay'));
  }
  function hide() {
    clearTimeout(timer.current);
    setOn(false);
  }
  useEffect(() => () => clearTimeout(timer.current), []);
  const tip = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = tip.current;
    if (!open || !el || !el.parentElement || !lift(el)) return undefined;
    const wrap = el.parentElement, place = () => placeHint(el, wrap, side || 'top');
    place();
    return follow(el, place);
  }, [open, side]);
  return (
    <span
      className={cx('sk-hintwrap', 'is-' + (side || 'top'), className)}
      onPointerEnter={() => show(false)}
      onPointerLeave={hide}
      onFocus={(e) => {
        if ((e.target as HTMLElement).matches?.(':focus-visible')) show(true);
      }}
      onBlur={hide}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          e.stopPropagation();
          hide();
        }
      }}
    >
      {children}
      {open && (
        <span ref={tip} className="sk-hint" aria-hidden="true">
          <b>{label}</b>
          {keys && <kbd>{keys}</kbd>}
        </span>
      )}
    </span>
  );
}

/* In the top layer, against the window: on its side of the control, turned to the other side where that runs off the window,
   and kept inside it along the control */
function placeHint(el: HTMLElement, wrap: HTMLElement, side: NonNullable<HintProps['side']>) {
  const a = wrap.getBoundingClientRect(), gap = cssLength(el, '--hint-offset'), m = cssLength(el, '--hint-edge-margin');
  const vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight, w = el.offsetWidth, h = el.offsetHeight;
  const css = getComputedStyle(wrap), rtl = css.direction === 'rtl';
  const along = css.getPropertyValue('--hint-align').trim() === 'start' ? (rtl ? a.right - w : a.left) : a.left + (a.width - w) / 2;
  let to = side === 'start' ? (rtl ? 'right' : 'left') : side === 'end' ? (rtl ? 'left' : 'right') : side;
  if (to === 'top' && a.top - gap - h < m) to = 'bottom';
  else if (to === 'bottom' && a.bottom + gap + h > vh - m) to = 'top';
  else if (to === 'left' && a.left - gap - w < m) to = 'right';
  else if (to === 'right' && a.right + gap + w > vw - m) to = 'left';
  const clamp = (v: number, size: number, max: number) => Math.max(m, Math.min(v, max - m - size));
  const left = to === 'left' ? a.left - gap - w : to === 'right' ? a.right + gap : clamp(along, w, vw);
  const top = to === 'top' ? a.top - gap - h : to === 'bottom' ? a.bottom + gap : clamp(a.top + (a.height - h) / 2, h, vh);
  el.style.left = Math.round(left) + 'px';
  el.style.top = Math.round(top) + 'px';
}
