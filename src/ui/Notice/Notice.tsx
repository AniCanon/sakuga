import { useEffect, type ReactNode } from 'react';
import { cx } from '../../internal/cx';
import { announce, statusWords } from '../../internal/live';
import { Icon, type IconName } from '../Icon/Icon';
import '../../base.css';
import './Notice.css';

export interface NoticeProps {
  /** `info` (default) or `attention`. */
  tone?: 'info' | 'attention';
  /** Pinned to the foot of the window over the page, a region named by its title: a choice the page waits on, such as cookie consent. Its actions take their own row when narrow. */
  floating?: boolean;
  /** Defaults by tone: info, or warning for attention. */
  icon?: IconName;
  /** Drawn in place of the icon, e.g. a Loader. */
  media?: ReactNode;
  /** Bold, on its own line above the text; alone, it is the one line. Titles take no full stop. */
  title?: string;
  /** The line of context. */
  text?: string;
  /** The action, usually a small Button: beside the words while they keep about 56 spaces (`notice-body-min-width`), under them when the Notice is narrower. */
  children?: ReactNode;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * A single line of context inside a page: something to know (info) or something that needs action (attention), with an optional
 * action on the right, or under the words when it is narrow. Not for errors that block, use the page state for those.
 *
 * Not for confirming that something finished (`Toast`); a failure where the content should be (`EmptyState`); a correction
 * pinned to work on a sheet (`Slip`).
 *
 * Accessibility: Not focusable itself; the title and text read in place, the icon is hidden, and any action in it takes focus.
 * With `tone` "attention" it says its title and text once, through the page’s one live region, when it appears, with a full stop
 * between them when the title has none: a status role on words there from the start is rarely read. A loader passed as `media` keeps its name. A `floating` notice is a region
 * named by its title.
 *
 * @version 1.3
 * @see README.md for when to use it, its states and its accessibility in full.
 */
export function Notice({ tone = 'info', floating, icon, media, title, text, children, className }: NoticeProps) {
  /* An attention notice says itself once, through the page's one live region: a status role on words there from the start is rarely read */
  useEffect(() => { if (tone === 'attention') announce(statusWords(title, text)); }, [tone, title, text]);
  return (
    <div
      className={cx('sk-notice', 'sk-notice--' + tone, floating && 'sk-notice--floating', className)}
      role={floating ? 'region' : undefined}
      aria-label={floating ? title : undefined}
    >
      {media
        ? <span className="sk-notice__icon">{media}</span>
        : <span className="sk-notice__icon" aria-hidden="true"><Icon name={icon || (tone === 'attention' ? 'warning' : 'info')} size="var(--notice-icon-size)" /></span>}
      {/* The words and the action share a wrapping row: the action sits beside the words while they keep --notice-body-min-width,
          and drops under them, in line with the words, when the Notice is narrower */}
      <span className="sk-notice__main">
        <span className="sk-notice__body">
          {title && <b className={text ? 'sk-notice__title' : undefined}>{title}</b>}
          {title && text ? ' ' : null}
          {text && <span className="sk-notice__text">{text}</span>}
        </span>
        {children && <span className="sk-notice__action">{children}</span>}
      </span>
    </div>
  );
}
