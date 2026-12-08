import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Button } from '@anicanon/sakuga/ui';
import { cx } from '../../internal/cx';
import { pictureNet } from '../../internal/picture';
import { useUid } from '../../internal/uid';
import { useWords } from '../../internal/words';
import { words as ownWords } from './words';
import '../../base.css';
import '../PeerPointer/PeerPointer.css';
import './CommentPin.css';

export interface CommentPinProps {
  /** Who left it, read as "Comment from {name}". */
  name: string;
  /** Shown when there is no `image`; default their name's first letter. */
  initial?: string;
  /** Their face. */
  image?: string;
  /** Their peer ink, 1–4, the same as their PeerPointer and Presence dot. */
  ink?: number;
  /** Percent of the page, from its left. */
  x?: number;
  /** Percent of the page, from its top. */
  y?: number;
  /** Replies after the first comment; the pin shows how many comments there are in all. */
  count?: number;
  /** Opens the thread on the pin's start side, for a pin near the page's end edge. Default `end`. */
  side?: 'start' | 'end';
  /** Whether the thread is open; left out, a press opens and closes it. */
  open?: boolean;
  /** Called when a press, or Escape, opens or closes it. */
  onOpenChange?: (open: boolean) => void;
  /** Adds Resolve at the thread's foot. */
  onResolve?: () => void;
  /** Names the pin in place of "Comment from {name}, {count} replies". */
  label?: string;
  /** Names the thread. Default "Comments". */
  title?: string;
  /** The thread: Comments, then a CommentField to reply. */
  children?: ReactNode;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * CommentPin is a comment left on one spot of a page or a frame: a pin in its writer's ink where it was left, with their initial
 * or face, and the thread beside it while it is open. It sits inside a positioned page (`MangaPage`, a `Monitor`) at `x` and
 * `y`, in percent.
 *
 * Not for a short live note that fades (`PeerPointer`); a note on a whole page or take, not one spot (`Comment` in the
 * inspector); a check to tick (`Slip`).
 *
 * Accessibility: The pin is a button named "Comment from {name}", with "{count} replies" when there are any, that says whether
 * its thread is open. The thread is a dialog named "Comments" (or `title`); Escape closes it and gives focus back to the pin.
 * The face and count on the pin are hidden; the pin keeps a 44px target. In forced colours the pin has a border.
 *
 * @version 1.0
 * @see README.md for when to use it, its states and its accessibility in full.
 */
export function CommentPin({ name, initial, image, ink, x, y, count, side, open: given, onOpenChange, onResolve, label, title, children, className }: CommentPinProps) {
  const tx = useWords(ownWords);
  const [own, setOwn] = useState(false);
  const id = useUid('sk-cpin');
  const pin = useRef<HTMLButtonElement>(null);
  const open = given !== undefined ? given : own;
  function set(next: boolean) {
    if (onOpenChange) onOpenChange(next);
    if (given === undefined) setOwn(next);
  }
  const n = count || 0;
  const named = label || tx('commentFrom', { name }) + (n > 0 ? ', ' + tx('commentReplies', { count: n }) : '');
  function keys(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key !== 'Escape') return;
    e.stopPropagation();
    set(false);
    pin.current?.focus();
  }
  return (
    <div
      className={cx('sk-cpin', ink && ink > 1 ? 'is-ink-' + (((ink - 1) % 4) + 1) : null, side === 'start' && 'is-start', open && 'is-open', className)}
      style={x != null ? { left: x + '%', top: y + '%' } : undefined}
    >
      <button ref={pin} type="button" className="sk-cpin__pin" aria-label={named} aria-expanded={open ? 'true' : 'false'} aria-controls={open ? id : undefined} onClick={() => set(!open)}>
        {image ? <img {...pictureNet} src={image} alt="" /> : <span aria-hidden="true">{initial || String(name || '').charAt(0)}</span>}
        {n > 0 && <span className="sk-cpin__count" aria-hidden="true">{n + 1}</span>}
      </button>
      {open && (
        <div id={id} role="dialog" aria-label={title || tx('commentThread')} className="sk-cpin__thread" onKeyDown={keys}>
          {children}
          {onResolve && (
            <div className="sk-cpin__foot">
              <Button variant="ghost" size="sm" onClick={onResolve}>{tx('resolve')}</Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
