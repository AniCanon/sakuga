import type { ReactNode } from 'react';
import { cx } from '../../internal/cx';
import { useWords } from '../../internal/words';
import { words as ownWords } from './words';
import '../../base.css';
import './PeerPointer.css';

export interface PeerPointerProps {
  /** Their first name, on the tag. */
  name: string;
  /** Percent of the page, from its left. Left out (with `y`), it flows in place. */
  x?: number;
  /** Percent of the page, from its top. */
  y?: number;
  /** Which of the four peer inks: one per person, in the order they joined; a fifth takes 1 again. Default 1. */
  ink?: number;
  /** Their note, said once as it arrives. */
  note?: string;
  /** When it came ("now"). */
  time?: string;
  /** The field you write a note in, at your own pointer. */
  children?: ReactNode;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * PeerPointer is someone else working on the same page: an arrow in their ink, their first name on a tag, and their note under it
 * while it lasts. It sits inside a positioned page (MangaPage, a Monitor) at `x` and `y`, in percent; left out, it flows in place.
 *
 * Not for who is on the issue at all (`Presence`); a note that stays on a page or a take (`Comment`, or `Slip` for a check).
 *
 * Accessibility: The arrow and the tag are hidden from screen readers; who is here is said by Presence. A note is a status, read
 * once as "Note from Ana" and its words, politely. In forced colours the arrow and tag are CanvasText and the note has a border.
 *
 * @version 1.2
 * @see README.md for when to use it, its states and its accessibility in full.
 */
export function PeerPointer({ name, x, y, ink, note, time, children, className }: PeerPointerProps) {
  const tx = useWords(ownWords);
  const placed = x != null && y != null;
  return (
    <div
      className={cx('sk-peer', ink && ink > 1 ? 'is-ink-' + (((ink - 1) % 4) + 1) : null, !placed && 'is-inline', className)}
      style={placed ? { left: x + '%', top: y + '%' } : undefined}
    >
      <svg className="sk-peer__arrow" viewBox="0 0 16 16" aria-hidden="true"><path d="M1.5 1.5l12 6.4-5.4 1.5-2.8 5.1z" /></svg>
      <div className="sk-peer__under">
        <span className="sk-peer__tag" aria-hidden={children ? undefined : 'true'}>{name}</span>
        {note && (
          <div className="sk-peer__note" role="status" aria-label={tx('noteFrom', { name })}>
            <span>{note}</span>
            <small>{time ? name + ' · ' + time : name}</small>
          </div>
        )}
        {children && <div className="sk-peer__note is-writing">{children}</div>}
      </div>
    </div>
  );
}
