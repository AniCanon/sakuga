import { useLayoutEffect, useRef, useState } from 'react';
import { cx } from '../../internal/cx';
import { useWords } from '../../internal/words';
import { words as ownWords } from './words';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';
import { CastAvatar } from '../CastAvatar/CastAvatar';
import { Icon } from '../Icon/Icon';
import { IconButton } from '../IconButton/IconButton';
import { Menu, type MenuProps } from '../Menu/Menu';
import '../../base.css';
import './Comment.css';

export interface CommentProps {
  /** Who wrote it. */
  name: string;
  /** Their face; without it, `initial`. */
  image?: string;
  /** Shown in the circle until there is a face. */
  initial?: string;
  /** Their page: the face is a link to it. */
  href?: string;
  /** When, already worded: "2 h", "Yesterday". */
  time?: string;
  /** The words; they wrap anywhere and keep their line breaks. */
  text: string;
  /** Lines shown before Read more. Default 4; 0 shows it all. */
  lines?: number;
  /** The like count, already worded: "1.2K". */
  likes?: string | number;
  /** The viewer liked it: the heart is pressed. */
  liked?: boolean;
  /** Called when the heart is pressed. Without it the likes are only read: a still heart and the count, and nothing when there are none. */
  onLike?: () => void;
  /** The viewer wrote it: the heart is named for this comment, not for them. */
  own?: boolean;
  /** Beside the name: "Creator" on a creator's own comment. */
  badge?: string;
  /** Above the comment a creator pins: "Pinned by Aya Mori". */
  pinned?: string;
  /** Hidden by the owner or an editor, as its author sees it: "Only you can see this. The creator hid it.", or these words. Nobody else is sent it. */
  hidden?: boolean | string;
  /** The comment's own ⋯: Report, or Delete on your own. */
  menu?: { label?: string; items: MenuProps['items']; open?: boolean };
  /** Dimmed, "Posting…", while it posts. */
  pending?: boolean;
  /** It couldn't be posted: says so, with Try again. */
  failed?: { onRetry?: () => void };
  /** Extra class on the root element. */
  className?: string;
}

/**
 * One comment on an episode, a short or an issue: the face, the name and when, the words (clamped, with Read more), a like and
 * the comment's own ⋯. Flat: a reply is a comment of its own.
 *
 * Accessibility: an article named "Comment by {name}". The like is a toggle button named "Like {name}’s comment", pressed when
 * liked; the count beside it is hidden, since the button says it. Without `onLike` there is no button, and the likes read as "12 likes". The ⋯ is a button named "More for {name}’s comment" with a
 * menu popup. Read more is a button. A hidden comment says so in a line above it, with an eye; its like and ⋯ stay.
 *
 * @version 1.2
 * @see README.md for when to use it, its states and its accessibility in full.
 */
export function Comment(props: CommentProps) {
  const tx = useWords(ownWords);
  const lines = props.lines === undefined ? 4 : props.lines;
  const [open, setOpen] = useState(false), [clamped, setClamped] = useState(false), [menuOpen, setMenuOpen] = useState(false);
  const text = useRef<HTMLParagraphElement>(null);
  useLayoutEffect(() => {
    const el = text.current;
    if (el && lines && !open) setClamped(el.scrollHeight > el.clientHeight + 1);
  }, [props.text, lines, open]);
  const name = props.name || '', likes = props.likes;
  const moreLabel = props.menu ? props.menu.label || tx('commentMore', { name }) : '';
  const more = props.menu && (
    <span className="sk-comment__menu">
      <IconButton variant="plain" icon="more" label={moreLabel} aria-haspopup="menu" aria-expanded={menuOpen ? 'true' : 'false'} onClick={() => setMenuOpen(!menuOpen)} />
      {(menuOpen || props.menu.open) && <Menu label={moreLabel} items={props.menu.items} align="end" onClose={() => setMenuOpen(false)} />}
    </span>
  );
  const foot = props.failed
    ? <div className="sk-comment__foot"><span className="sk-comment__state">{tx('postFailed')}</span><Button variant="ghost" size="sm" onClick={props.failed.onRetry}>{tx('tryAgain')}</Button></div>
    : props.pending
      ? <div className="sk-comment__foot"><span className="sk-comment__state">{tx('posting')}</span></div>
      : props.onLike ? (
        <div className="sk-comment__foot">
          <IconButton variant="plain" icon="heart" pressed={!!props.liked} label={props.own ? tx('likeOwnComment') : tx('likeComment', { name })} onClick={props.onLike} />
          {likes ? <span className="sk-comment__count" aria-hidden="true">{likes}</span> : null}
        </div>
      ) : likes && likes !== '0' ? (
        /* Nothing to press: the likes are only read, and with none there is nothing to say */
        <div className="sk-comment__likes">
          <Icon name="heart" size="var(--icon-size-sm)" />
          <span aria-hidden="true">{likes}</span>
          <span className="sk-sr">{tx('likesCount', { count: likes })}</span>
        </div>
      ) : null;
  const cut = !!lines && !open;
  return (
    <article className={cx('sk-comment', props.pending && 'is-pending', props.className)} aria-label={tx('commentBy', { name })}>
      <CastAvatar size={36} image={props.image} initial={props.initial || name.charAt(0)} label={name} href={props.href} />
      <div className="sk-comment__body">
        {props.hidden && (
          <span className="sk-comment__pinned sk-comment__hidden">
            <Icon name="eye" size="var(--comment-hidden-icon-size)" />
            {props.hidden === true ? tx('commentHidden') : props.hidden}
          </span>
        )}
        {props.pinned && <span className="sk-comment__pinned">{props.pinned}</span>}
        <div className="sk-comment__head">
          <span className="sk-comment__name">{name}</span>
          {props.badge && <Badge variant="neutral">{props.badge}</Badge>}
          {props.time && <span className="sk-comment__time">{props.time}</span>}
          {more}
        </div>
        <p ref={text} className={cx('sk-comment__text', cut && 'is-clamped')} style={cut ? { WebkitLineClamp: lines } : undefined}>{props.text}</p>
        {clamped && !open && <button type="button" className="sk-comment__more" onClick={() => setOpen(true)}>{tx('readMore')}</button>}
        {foot}
      </div>
    </article>
  );
}
