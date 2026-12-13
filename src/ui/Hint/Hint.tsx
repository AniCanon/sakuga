import { useRef, type ReactNode } from 'react';
import { cx } from '../../internal/cx';
import { useTip, useTipPlace } from '../../internal/tip';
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
 * `IconButton`. It shows on keyboard focus as on hover, and Escape hides it without moving focus. That Escape is the hint's alone,
 * wherever focus is: the panel or dialog around it closes on the next one. It holds still under reduced motion. In forced colours it
 * has a border.
 *
 * @version 1.1
 * @see README.md for when to use it, its states and its accessibility in full.
 */
export function Hint({ label, keys, side, open: shown, children, className }: HintProps) {
  const t = useTip(shown === undefined), tip = useRef<HTMLSpanElement>(null);
  const open = shown !== undefined ? shown : t.on;
  useTipPlace(tip, open, side);
  return (
    <span
      className={cx('sk-hintwrap', 'is-' + (side || 'top'), className)}
      onPointerEnter={() => t.show(false)}
      onPointerLeave={t.hide}
      onFocus={(e) => { if ((e.target as HTMLElement).matches?.(':focus-visible')) t.show(true); }}
      onBlur={t.hide}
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
