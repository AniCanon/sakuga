import { Fragment, useRef, type MouseEvent, type MouseEventHandler } from 'react';
import { cx } from '../../internal/cx';
import { GoLink } from '../../internal/link';
import { useRoving } from '../../internal/roving';
import { Icon, type IconName } from '../Icon/Icon';
import type { ButtonTrailing } from '../Button/Button';
import { Popover } from '../Popover/Popover';
import '../../base.css';
import './Menu.css';

/** A menu behind a control (a ⋯): rows of an icon and a label, each a link (href) or an action (onClick), left-aligned. One Tab stop; arrows, Home and End move; Escape closes it back to its control. */
export interface MenuProps {
  /** Names the menu: "More for Smith". */
  label: string;
  /** A row each. `tone: 'danger'` for a row that can't be taken back; `separated` puts a rule before it. */
  items: {
    label: string;
    icon?: IconName;
    href?: string;
    onClick?: MouseEventHandler;
    /** Can't be taken back (Delete): the danger tone. */
    tone?: 'danger';
    /** One choice among several: true draws a check at its end and it reads as checked; false reads as not checked. Left out, the item is an action. */
    checked?: boolean;
    /** A rule before it, to set it apart. */
    separated?: boolean;
    disabled?: boolean;
    /** A value at the row's end, as on Button: what the action costs, its mark hidden from a screen reader and its label read after the value. */
    trailing?: ButtonTrailing;
  }[];
  /** As on Popover: whether it shows. */
  open?: boolean;
  /** Runs on Escape, a press outside and after a row is chosen; focus goes back to the control. */
  onClose?: () => void;
  /** As on Popover: sits under what opened it. */
  anchored?: boolean;
  /** As on Popover: lines up with the start or end edge of what opened it, at its own width. */
  align?: 'start' | 'end';
  /** Extra class on the root element. */
  className?: string;
}

/* A menu behind a control (a ⋯): rows of an icon and a label, each a link or an action, left-aligned. One Tab stop: the arrows,
   Home and End move through it, Escape closes it and focus returns to the control that opened it. A row that can't be taken back
   (Delete) takes the danger tone and sits after a rule. */
/**
 * A menu behind a control, most often a ⋯ `IconButton`: rows of an icon and a label, left-aligned, each a link (`href`) or an
 * action (`onClick`). It is a `Popover` with the role of a menu, so it drops from its control, plays open and close with sound
 * on, and leaves as a Popover does.
 *
 * Accessibility: A menu named by `label`, its rows menu items (a link or a button) and one Tab stop: Up and Down move and wrap,
 * Home and End go to the first and last, Enter or Space chooses, Escape closes it and focus goes back to the control that
 * opened it. A row with `checked` is a menu item radio, read as checked or not checked. A disabled row is skipped and said as
 * unavailable; the rule is a separator. A row's `trailing` value is read after its label, its mark hidden. In forced colours the focused row keeps its ring and the check is drawn, both in
 * Highlight.
 *
 * @version 1.4
 * @see README.md for when to use it, its states and its accessibility in full.
 */
export function Menu({ label, items, open, onClose, anchored, align, className }: MenuProps) {
  const box = useRef<HTMLDivElement>(null);
  const keys = useRoving(box, { selector: '[role^="menuitem"]', axis: 'y', active: '[data-first]' });
  /* A row without an icon keeps its label in line with the rows that have one */
  const icons = items.some((it) => it.icon);
  return (
    <Popover open={open} onClose={onClose} role="menu" label={label} align={align} anchored={anchored} className={cx('sk-menu', className)} onKeyDown={keys}>
      <div ref={box} className="sk-menu__items" role="none">
        {items.map((it, i) => {
          const run = (e: MouseEvent<HTMLElement>) => {
            if (it.disabled) { e.preventDefault(); return; }
            if (it.onClick) it.onClick(e);
            if (onClose) onClose();
          };
          return (
            <Fragment key={i}>
              {it.separated && i > 0 && <div role="separator" className="sk-menu__rule" />}
              <GoLink href={it.href} onClick={run} role={it.checked === undefined ? 'menuitem' : 'menuitemradio'}
                aria-checked={it.checked === undefined ? undefined : it.checked ? 'true' : 'false'} className={cx('sk-menu__item', it.tone === 'danger' && 'is-danger')}
                aria-disabled={it.disabled ? 'true' : undefined} tabIndex={it.disabled ? -1 : undefined} data-first={i === 0 ? '' : undefined}>
                {it.icon ? <Icon name={it.icon} size="var(--menu-item-icon-size)" /> : icons && <span className="sk-menu__icon-space" aria-hidden="true" />}
                <span className="sk-menu__label">{it.label}</span>
                {it.trailing && (
                  <span className="sk-menu__cost">
                    {it.trailing.mark}
                    {it.trailing.value}
                    {it.trailing.label && <span className="sk-sr">{' ' + it.trailing.label}</span>}
                  </span>
                )}
                {it.checked && <Icon name="check" size="var(--menu-item-icon-size)" className="sk-menu__check" />}
              </GoLink>
            </Fragment>
          );
        })}
      </div>
    </Popover>
  );
}
