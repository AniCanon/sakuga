import { cx } from '../../internal/cx';
import { pictureNet } from '../../internal/picture';
import { useWords } from '../../internal/words';
import { words as ownWords } from './words';
import '../../base.css';
import './Presence.css';

/** Someone on the issue now. */
export interface PresencePerson {
  /** Their name, read as "{name} is here". */
  name: string;
  /** Shown when there is no `image`; default their name's first letter. */
  initial?: string;
  /** Their face. */
  image?: string;
  /** Their peer ink, 1–4, the same as their PeerPointer and CommentPin; default their place in the list. */
  ink?: number;
}

export interface PresenceProps {
  /** Who is here now, the newest last. */
  people: PresencePerson[];
  /** Dots before the rest are a count. Default 3. */
  max?: number;
  /** Names the list. Default "Who’s here". */
  label?: string;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Presence is who is working on the same issue right now: a dot for each person in their peer ink, with their initial or face,
 * in the editor's header. Past `max` (default 3) the rest are a count, "+2".
 *
 * Not for where each of them is on the page (`PeerPointer`); a series' cast (`CastStack`); a comment someone left
 * (`CommentPin`).
 *
 * Accessibility: A list named "Who’s here" (or `label`): each person reads "{name} is here", and the count "2 more here". The
 * initials and faces are hidden; the dots are never focusable. In forced colours each dot has a border.
 *
 * @version 1.0
 * @see README.md for when to use it, its states and its accessibility in full.
 */
export function Presence({ people: given, max: most, label, className }: PresenceProps) {
  const tx = useWords(ownWords);
  const people = given || [], max = most || 3, shown = people.slice(0, max), rest = people.length - shown.length;
  return (
    <ul className={cx('sk-presence', className)} aria-label={label || tx('whoIsHere')}>
      {shown.map((p, i) => (
        <li key={i} className={cx('sk-presence__dot', 'is-ink-' + ((((p.ink || i + 1) - 1) % 4) + 1))} title={tx('isHere', { name: p.name })}>
          {p.image ? <img {...pictureNet} src={p.image} alt="" /> : <span aria-hidden="true">{p.initial || String(p.name || '').charAt(0)}</span>}
          <span className="sk-sr">{tx('isHere', { name: p.name })}</span>
        </li>
      ))}
      {rest > 0 && (
        <li className="sk-presence__dot is-more">
          <span aria-hidden="true">{'+' + rest}</span>
          <span className="sk-sr">{tx('moreHere', { count: rest })}</span>
        </li>
      )}
    </ul>
  );
}
