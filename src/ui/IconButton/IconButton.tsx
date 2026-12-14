import { forwardRef, useState, type AnchorHTMLAttributes, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cx } from '../../internal/cx';
import { useReason } from '../../internal/reason';
import { Hint } from '../Hint/Hint';
import { Icon, type IconName } from '../Icon/Icon';
import '../../base.css';
import './IconButton.css';

type Native = Omit<ButtonHTMLAttributes<HTMLButtonElement> & AnchorHTMLAttributes<HTMLAnchorElement>, 'children' | 'className'>;

export interface IconButtonProps extends Native {
  /** Leave out when passing custom children (the CC box). */
  icon?: IconName;
  /** Required accessible name, e.g. "Share EBA". */
  label: string;
  /** solid on desktop, media over video or pages, plain inside a bar, primary for the one action as an icon alone, outline for the ringed circle beside a Button outline. */
  variant?: 'solid' | 'media' | 'plain' | 'primary' | 'outline';
  /** `md` (44 px, default), `sm` (36 px) for a stepper or tool inside a dense row, or `lg` (52 px) for the desktop action rail. */
  size?: 'sm' | 'md' | 'lg';
  /** Pixels, or a size token: SearchField's clear passes var(--search-clear-icon-size), where index.d.ts still says number. */
  iconSize?: number | string;
  /** Makes it a toggle (aria-pressed). A link is never a toggle: a pressed link is the current one (aria-current). */
  pressed?: boolean;
  /** Something waits behind it, e.g. unread notifications on the bell: the state dot on the glyph's corner. Say how many in the label. */
  attention?: boolean;
  /** With `disabled`: why, in one sentence. The control then keeps its place in the tab order, does nothing, and shows the reason over it on hover, focus and a press. */
  reason?: string;
  /** The reason shown now (a board). */
  reasonOpen?: boolean;
  /** Renders a link instead of a button, for an icon that goes somewhere (Back, Open in Cut). With disabled it stays a button. */
  href?: string;
  /** Shows its name over it on hover and keyboard focus (Hint). */
  hint?: boolean;
  /** The key that does the same ("T", "⌘Z"): shown in its Hint, and set as aria-keyshortcuts. */
  keys?: string;
  /** Where its Hint shows: top (default), bottom, start or end. */
  hintSide?: 'top' | 'bottom' | 'start' | 'end';
  /** The hint shown now (a board). */
  hintOpen?: boolean;
  /** Drawn in place of the icon (the CC box). */
  children?: ReactNode;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * IconButton is a circular control holding one icon, with a required accessible `label`.
 *
 * Not for an action whose meaning needs a word (`Button`); a glyph that only decorates (`Icon`); asking Maki (`AskMaki`).
 *
 * Accessibility: A button (a link with `href`): Tab reaches it, Enter activates it, and Space does too on a button; the icon is
 * hidden. Name it with `label`; without one it has no name, and with `pressed` set it is a toggle announced "pressed" or "not
 * pressed". A link is never a toggle: a pressed link is said to be the current one (`aria-current`) and keeps the pressed look.
 * With `href` and `disabled` it is a disabled button. With `disabled` and `reason` it keeps its place in the tab order and is
 * `aria-disabled`: Enter, Space and a press run nothing, its ring is drawn whole, and its reason is read after its name. With `keys` it reports the shortcut (`aria-keyshortcuts`); the hint itself
 * is hidden from screen readers, since the name already says it. In forced colours it keeps an edge, and pressed takes Highlight. A `ref` reaches
 * the button (or link), so a part can hand focus back to it.
 *
 * @version 1.8
 * @see README.md for when to use it, its states and its accessibility in full.
 */
export const IconButton = forwardRef<HTMLButtonElement & HTMLAnchorElement, IconButtonProps>(function IconButton(
  { icon, label, variant, size, className, iconSize, pressed, attention, children, hint, keys, hintSide, hintOpen, reason, reasonOpen, ...rest },
  ref,
) {
  /* The glyph settles in once each time it is turned on: a new key mounts a new icon with is-flip */
  const [flip, setFlip] = useState({ on: !!pressed, n: 0 });
  if (!!pressed !== flip.on) setFlip({ on: !!pressed, n: flip.n + (pressed ? 1 : 0) });
  /* A disabled link is drawn as a disabled button; a link is never pressed, so a pressed link says it is the current one */
  const off = useReason({ ...rest, reason, reasonOpen }, label);
  const link = !!rest.href && !rest.disabled;
  if (keys) rest['aria-keyshortcuts'] = keys;
  if (!link) delete rest.href;
  if (!link && rest.type === undefined) rest.type = 'button';
  if (pressed !== undefined && !link) rest['aria-pressed'] = pressed ? 'true' : 'false';
  if (link && pressed) rest['aria-current'] = 'true';
  const Tag = link ? 'a' : 'button';
  const button = (
    <Tag
      ref={ref}
      className={cx('sk-ib', 'sk-ib--' + (variant || 'solid'), size === 'sm' && 'sk-ib--sm', size === 'lg' && 'sk-ib--lg', attention && 'is-attention', link && pressed && 'is-pressed', className)}
      aria-label={label}
      {...rest}
      {...off.attrs}
    >
      {children || <Icon key={flip.n} className={flip.n ? 'is-flip' : undefined} name={icon!} size={iconSize || 'var(--icon-button-icon-size)'} />}
      {off.words}
    </Tag>
  );
  /* Off, its name shows with the reason, so its own hint stays away */
  return hint || keys || hintOpen ? <Hint label={label} keys={keys} side={hintSide} open={off.off ? false : hintOpen || undefined}>{button}</Hint> : button;
});
