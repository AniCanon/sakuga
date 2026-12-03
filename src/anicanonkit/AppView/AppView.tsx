import { Children, type ReactNode } from 'react';
import { TextLink } from '@anicanon/sakuga/ui';
import { cx } from '../../internal/cx';
import { useWords } from '../../internal/words';
import { words as ownWords } from './words';
import '../../base.css';
import './AppView.css';
import { pictureNet } from '../../internal/picture';

export interface AppViewProps {
  /** What the view is about. */
  title?: string;
  /** The line above the title ("EBA · Season 1 · Episode 3"). */
  eyebrow?: string;
  /** A 16:9 still beside the names. */
  image?: string;
  /** Open in AniCanon's address; its label is "Open in AniCanon" unless `openLabel`. */
  href?: string;
  /** Replaces "Open in AniCanon". */
  openLabel?: string;
  /** A hairline and the card's corner, when the host asks for one. */
  border?: boolean;
  /** The host's whole pane, with more room around it. */
  fullscreen?: boolean;
  /** Quiet words at the foot ("Balance after: 1,240"). */
  note?: ReactNode;
  /** At most two; a third is dropped. */
  actions?: ReactNode;
  /** While it loads: the region is busy. */
  busy?: boolean;
  /** Names the region; the title by default. */
  label?: string;
  /** The view's body, between the header and the foot. */
  children?: ReactNode;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * AppView is the frame an AniCanon view sits in when it appears inside another app's chat, as an MCP App in Claude or ChatGPT.
 *
 * Not for a panel inside AniCanon (`Panel` or `SidePanel`); a dialog inside AniCanon (`Dialog`).
 *
 * Accessibility: A region named by `label` or the title, busy while it loads; the header's names are text, Open in AniCanon a
 * link that says which episode; the actions are buttons after the body in reading order.
 *
 * @version 1.0
 * @see README.md for when to use it, its states and its accessibility in full.
 */
export function AppView({ title, eyebrow, image, href, openLabel, border, fullscreen, note, actions, busy, label, children, className }: AppViewProps) {
  const tx = useWords(ownWords);
  const acts = Children.toArray(actions).slice(0, 2);
  const open = href && (
    <TextLink href={href} className="sk-appview__open" aria-label={openLabel ? undefined : tx('openInApp') + (title ? ', ' + title : '')}>
      {openLabel || tx('openInApp')}
    </TextLink>
  );
  return (
    <section
      className={cx('sk-appview', border && 'sk-appview--border', fullscreen && 'sk-appview--full', className)}
      aria-label={label || title}
      aria-busy={busy ? 'true' : undefined}
    >
      {(title || eyebrow || open) && (
        <header className="sk-appview__head">
          {image && <img {...pictureNet} className="sk-appview__still" src={image} alt="" />}
          <span className="sk-appview__names">
            {eyebrow && <span className="sk-appview__eyebrow">{eyebrow}</span>}
            {title && <span className="sk-appview__title">{title}</span>}
          </span>
          {open}
        </header>
      )}
      <div className="sk-appview__body">{children}</div>
      {(note || acts.length > 0) && (
        <footer className="sk-appview__foot">
          {note && <span className="sk-appview__note">{note}</span>}
          {acts.length > 0 && <span className="sk-appview__acts">{acts}</span>}
        </footer>
      )}
    </section>
  );
}
