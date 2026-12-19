import type { MouseEventHandler, ReactNode } from 'react';
import { cx } from '../../internal/cx';
import { slots } from '../../internal/slots';
import { Icon, type IconName } from '../Icon/Icon';
import { boardClass, type InspectorBoard } from './board';
import '../../base.css';
import './Inspector.css';

export interface InspectorItemProps {
  /** Its name. */
  title: string;
  /** A second line; makes it the taller row. */
  sub?: string;
  /** A fact, at its end. */
  value?: string;
  /** A picture before it. */
  image?: string;
  /** A number before it. */
  number?: number;
  /** An icon before it. */
  icon?: IconName;
  /** A letter before it, where there is no picture. */
  initial?: string;
  /** What is before it is round: a face. */
  round?: boolean;
  /** The icon stands on no fill. */
  plain?: boolean;
  /** Dimmed, and can't be pressed: it's held elsewhere, as a panel another panel draws. Still read out. */
  muted?: boolean;
  /** Makes it a toggle: this one is selected. */
  selected?: boolean;
  /** Called on a press anywhere on the row. */
  onClick?: MouseEventHandler;
  /** Can't be pressed now. */
  disabled?: boolean;
  /** Controls at its end. */
  children?: ReactNode;
  /** Extra class on the root element. */
  className?: string;
  /** Drawn in one state (a board). */
  board?: InspectorBoard;
}

/**
 * A thing a section holds: a picture, a number or an icon, its name and a fact. `sub` makes it taller, with a second line.
 *
 * @version 1.2.1
 */
export function InspectorItem({ title, sub, value, image, number, icon, initial, round, plain, muted, selected, onClick, disabled, children, className, board }: InspectorItemProps) {
  const press = onClick && !disabled && !muted, end = slots(children).body;
  const name = [title, sub, value].filter(Boolean).join(', ');
  return (
    <div
      className={cx('sk-insp__item', sub && 'is-tall', selected && 'is-on', muted && 'is-muted', press && 'is-press', boardClass(board), className)}
      {...(muted ? { role: 'group', 'aria-label': name, 'aria-disabled': true } : null)}
    >
      {press && <button type="button" className="sk-insp__itemhit" aria-label={name} aria-pressed={selected} onClick={onClick} />}
      {image ? <img className={cx('sk-insp__lead', round && 'is-round')} src={image} alt="" />
        : number !== undefined ? <span className="sk-insp__lead is-number">{number}</span>
          : icon || initial ? <span className={cx('sk-insp__lead is-empty', round && 'is-round', plain && 'is-plain')}>{initial || <Icon name={icon!} size="var(--inspector-icon-size)" />}</span> : null}
      <span className="sk-insp__itemwords">
        <span className="sk-insp__words">{title}</span>
        {sub && <span className="sk-insp__sub">{sub}</span>}
      </span>
      {value !== undefined && <span className="sk-insp__fact">{value}</span>}
      {end && <span className="sk-insp__itemend">{end}</span>}
    </div>
  );
}

export interface InspectorNoteProps {
  /** What went wrong. */
  title: string;
  /** What it cost, or what to do. */
  text?: string;
  /** Drawn before it (default `warning`). */
  icon?: IconName;
}

/** What went wrong here and what it cost, in the section it happened in; read out as it arrives. */
export function InspectorNote({ title, text, icon = 'warning' }: InspectorNoteProps) {
  return (
    <div className="sk-insp__said" role="status">
      <b><Icon name={icon} size="var(--inspector-icon-size)" />{title}</b>
      {text && <span>{text}</span>}
    </div>
  );
}
