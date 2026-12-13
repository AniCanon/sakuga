import { useRef, type AnchorHTMLAttributes, type ButtonHTMLAttributes, type ChangeEvent, type ElementType, type MouseEvent, type ReactNode } from 'react';
import { cx } from '../../internal/cx';
import { useBusy } from '../../internal/busy';
import { useReason } from '../../internal/reason';
import { useWords } from '../../internal/words';
import { Icon, type IconName } from '../Icon/Icon';
import { useLoader } from '../../internal/loader';
import '../../base.css';
import '../Loader/Loader.css';
import './Button.css';

type Native = Omit<ButtonHTMLAttributes<HTMLButtonElement> & AnchorHTMLAttributes<HTMLAnchorElement>, 'children' | 'className'>;

/** A value after the label, behind a hairline: what the action costs, in whatever unit the product counts. */
export interface ButtonTrailing {
  /** What sits after the label, behind the hairline ("~100"). */
  value: ReactNode;
  /** Drawn before the value, at buttonIconSize(size). It must hide itself from a screen reader (aria-hidden); the label speaks for it. */
  mark?: ReactNode;
  /** Read after the value, e.g. "Fragments", so "~100" is heard as "~100 Fragments". */
  label?: string;
}

export interface ButtonProps extends Native {
  /** media and media-secondary sit over video or artwork and never change with the theme.
   *  destructive: the one action that confirms a deletion or takes access away, in the dialog that asks for it. */
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'media' | 'media-secondary' | 'destructive';
  /** `lg` for hero actions, `md` by default, `sm` for desktop-only secondary actions. */
  size?: 'sm' | 'md' | 'lg';
  /** pill on phones; rounded (radius-md) on desktop. */
  shape?: 'rounded' | 'pill';
  /** An icon before the label. */
  icon?: IconName;
  /** An icon after the label. */
  iconEnd?: IconName;
  /** Takes its column's width; a label longer than the column wraps onto a second line, with the trailing value kept beside it. */
  fullWidth?: boolean;
  /** With `disabled`: why, in one sentence. The control then keeps its place in the tab order, does nothing, and shows the reason over it on hover, focus and a press. */
  reason?: string;
  /** The reason shown now (a board). */
  reasonOpen?: boolean;
  /** A value after the label, behind the hairline: what the action costs, in whatever unit the product counts. AniCanon's fragment price is AniCanonKit.SpendButton. */
  trailing?: ButtonTrailing;
  /** Waiting on the server: the fill and the tab stop stay, a second press does nothing, and after --button-busy-delay the loader takes the icon's place. */
  busy?: boolean;
  /** What is happening while busy, the label's verb in -ing with its object: "Plan the shoot" → "Planning the shoot…". Shown and announced once. */
  busyLabel?: string;
  /** Announced when busy ends, when the screen itself says nothing new: "Shoot planned". */
  doneLabel?: string;
  /** File picking: pressing the button opens the system's file picker, and the files chosen come back here (never empty). The button stays the one
   *  control; there is no visible file input. */
  onFiles?: (files: File[]) => void;
  /** With onFiles: the kinds of file offered, as the input's accept ("image/*", ".png,.jpg"). */
  accept?: string;
  /** With onFiles: more than one file at a time. */
  multiple?: boolean;
  /** Renders as another element, such as a router's link. */
  as?: ElementType;
  /** The label: what happens, in sentence case. */
  children?: ReactNode;
  /** Extra class on the root element. */
  className?: string;
}

/** The icon size a button of this size draws its icons and trailing mark at. */
export function buttonIconSize(size: ButtonProps['size'] = 'md'): string {
  return size === 'lg' ? 'var(--button-icon-size-lg)' : 'var(--button-icon-size)';
}

const drop = (e: MouseEvent) => {
  e.preventDefault();
  e.stopPropagation();
};

/**
 * Button runs an action with a text label: Play, Follow, Remind me, Done.
 *
 * Not for an action inside a sentence or a row of text (`TextLink`); an action that one glyph says better than a word
 * (`IconButton`); narrowing what a feed shows (`Chip`); switching between views of the same thing (`SegmentedControl`); a
 * choice whose options each need a picture or a line of explanation (`OptionTiles`); signing in with Apple or Google
 * (`ProviderButton`); an action that spends fragments (AniCanonKit's `SpendButton`).
 *
 * Accessibility: A native button (a link with `href`): with `onFiles` it is still read as a button by its label, and the file input behind it is out of the tab order and hidden from screen readers; Tab reaches it, Enter activates it, and Space does too on a button;
 * `disabled` takes a button out of the tab order. With `disabled` and `reason` it keeps its place in the tab order and is `aria-disabled`: Enter, Space and a press run nothing, its ring is drawn whole, and its reason is read after its name. A screen reader hears its text (or `aria-label`), with `trailing`'s value and
 * its `label` read after it ("~100 fragments"); icons and the mark are hidden. With `href` and `disabled` it is drawn as a
 * disabled button, out of the tab order, since a link cannot be disabled. With `busy` it keeps focus and its place in the tab
 * order but is `aria-disabled`, so Enter, Space and a click do nothing; after the delay a screen reader hears `busyLabel` once
 * (or "Save, working" without it), and `doneLabel` when it ends; a wait shorter than the delay says nothing. In forced colours
 * it keeps an edge in ButtonText, and a disabled one turns GrayText.
 *
 * @version 1.4
 * @see README.md for when to use it, its states and its accessibility in full.
 */
export function Button({ variant = 'primary', size = 'md', shape, icon, iconEnd, fullWidth, trailing, busy: busyProp, busyLabel, doneLabel, onFiles, accept, multiple, as, reason, reasonOpen, className, children, ...rest }: ButtonProps) {
  const AppLoader = useLoader();
  const tx = useWords();
  const ref = useRef<HTMLElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  /* A disabled link is drawn as a disabled button: an anchor cannot be disabled, and would stay focusable and clickable */
  const off = useReason({ ...rest, reason, reasonOpen });
  const link = !!rest.href && !rest.disabled;
  if (!link) delete rest.href;
  const Tag: ElementType = off.off ? 'button' : as || (link ? 'a' : 'button');
  if (Tag === 'button' && rest.type === undefined) rest.type = 'button';
  const iconSize = buttonIconSize(size);
  const busy = !!busyProp && !rest.disabled;
  const named = rest['aria-label'] || (typeof children === 'string' ? children : '');
  const b = useBusy(busy, ref, busyLabel || (named ? tx('busyItem', { label: named }) : ''), doneLabel);
  if (onFiles && !busy && !rest.disabled) {
    const own = rest.onClick;
    rest.onClick = (e: MouseEvent<HTMLButtonElement & HTMLAnchorElement>) => {
      own?.(e);
      if (!e.defaultPrevented) picker.current?.click();
    };
  }
  const held = busy ? { 'aria-disabled': true as const, onClick: drop, style: b.shown && b.width ? { minWidth: b.width, ...rest.style } : rest.style } : {};
  const lead = b.shown ? (
    <span className="sk-btn__loader" aria-hidden="true">
      <AppLoader size="var(--button-busy-loader-size)" />
    </span>
  ) : (
    icon && <Icon name={icon} size={iconSize} />
  );
  const button = (
    <Tag
      ref={ref}
      className={cx('sk-btn', 'sk-btn--' + variant, 'sk-btn--' + size, shape === 'pill' && 'sk-btn--pill', fullWidth && 'sk-btn--full', busy && 'is-busy', className)}
      {...rest}
      {...off.attrs}
      {...held}
    >
      {lead}
      {b.shown && busyLabel ? busyLabel : children}
      {!b.shown && iconEnd && <Icon name={iconEnd} size={iconSize} />}
      {trailing && (
        <span className="sk-btn__cost">
          {trailing.mark}
          {trailing.value}
          {trailing.label && <span className="sk-sr">{' ' + trailing.label}</span>}
        </span>
      )}
      {off.words}
    </Tag>
  );
  if (!onFiles) return button;
  const picked = (e: ChangeEvent<HTMLInputElement>) => {
    const list = Array.from(e.target.files || []);
    e.target.value = '';
    if (list.length) onFiles(list);
  };
  return (
    <>
      {button}
      {/* The input is never shown or reached by Tab: the button is the control, and the picker is the system's */}
      <input ref={picker} type="file" accept={accept} multiple={multiple} hidden tabIndex={-1} aria-hidden="true" onChange={picked} />
    </>
  );
}
