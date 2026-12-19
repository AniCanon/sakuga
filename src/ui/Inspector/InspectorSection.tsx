import type { MouseEventHandler, ReactNode } from 'react';
import { cx } from '../../internal/cx';
import { useLoader } from '../../internal/loader';
import { useReason } from '../../internal/reason';
import { slots } from '../../internal/slots';
import { useUid } from '../../internal/uid';
import { Icon, type IconName } from '../Icon/Icon';
import { boardClass, type InspectorBoard } from './board';
import '../../base.css';
import './Inspector.css';

export interface InspectorSectionProps {
  /** Names the section, as its heading. */
  title?: string;
  /** The first section: the name of what is selected. */
  lead?: boolean;
  /** Its state, or how many it holds. */
  note?: ReactNode;
  /** A spinner before the note. */
  busy?: boolean;
  /** Heading level; 2 for `lead`, otherwise 3. */
  level?: 1 | 2 | 3 | 4 | 5 | 6;
  /** Its rows. slot="link" sits beside the title (an `InspectorLink`), slot="actions" at its end (icon buttons). */
  children?: ReactNode;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * A part of the side panel, named by its title: the first (`lead`) is the selected thing, the others hold its rows.
 *
 * @version 1.2.1
 */
export function InspectorSection({ title, lead, note, busy, level, children, className }: InspectorSectionProps) {
  const sl = slots(children), tools = sl.get('actions'), Loader = useLoader(), Heading = `h${level || (lead ? 2 : 3)}` as 'h2';
  return (
    <section className={cx('sk-insp__sec', lead && 'is-lead', className)} aria-label={title}>
      {title && (
        <div className="sk-insp__head">
          <Heading className="sk-insp__title">{title}</Heading>
          {note !== undefined && <span className="sk-insp__note">{busy && <Loader size="var(--icon-size-xs)" />}{note}</span>}
          {sl.get('link')}
          {tools && <span className="sk-insp__tools">{tools}</span>}
        </div>
      )}
      {sl.body}
    </section>
  );
}

export interface InspectorLinkProps {
  /** Where the words come from: "Script 5.3". */
  label: string;
  /** Its choice is open. */
  open?: boolean;
  /** Can't be used now. */
  disabled?: boolean;
  /** Opens the choice. */
  onClick?: MouseEventHandler;
  /** Its `InspectorPicker`. */
  children?: ReactNode;
  /** Drawn in one state (a board). */
  board?: InspectorBoard;
}

/** Beside a section's title: where its words come from, opening the `InspectorPicker` given as its child. */
export function InspectorLink({ label, open, disabled, onClick, children, board }: InspectorLinkProps) {
  return (
    <>
      <button
        type="button" className={cx('sk-insp__link', open && 'is-open', boardClass(board))}
        aria-haspopup="dialog" aria-expanded={!!open} disabled={disabled} onClick={onClick}
      >
        <span>{label}</span>
        <Icon name="chevron-down" size="var(--icon-size-xs)" />
      </button>
      {children}
    </>
  );
}

export interface InspectorRowProps {
  /** Its name, on the left. */
  label: string;
  /** What it is set to; the value opens its choice. Without it, the children are the control. */
  value?: ReactNode;
  /** Its choice is open. */
  open?: boolean;
  /** Opens its choice. */
  onClick?: MouseEventHandler;
  /** A colour before the value. */
  swatch?: string;
  /** A picture before the value. */
  image?: string;
  /** The picture is round: a face. */
  round?: boolean;
  /** An icon before the value. */
  icon?: IconName;
  /** A spinner before the value. */
  busy?: boolean;
  /** Can't be used yet: dimmed, in place. */
  disabled?: boolean;
  /** With `disabled`: why, in one sentence, shown on hover and focus. */
  reason?: string;
  /** The reason shown now (a board). */
  reasonOpen?: boolean;
  /** Where the reason shows: over the value (default) or under it. */
  reasonSide?: 'top' | 'bottom';
  /** The control, or what belongs beside the value (a border's width). slot="picker" holds its `InspectorPicker`. */
  children?: ReactNode;
  /** Extra class on the root element. */
  className?: string;
  /** Drawn in one state (a board). */
  board?: InspectorBoard;
}

/** A name and its value. With `value` it is a choice, plain until it is pointed at; without, its children are the control. */
export function InspectorRow({ label, value, open, onClick, swatch, image, round, icon, busy, disabled, reason, reasonOpen, reasonSide, children, className, board }: InspectorRowProps) {
  const off = useReason({ disabled, reason, reasonOpen }, undefined, reasonSide), id = useUid('sk-insp'), Loader = useLoader();
  const sl = slots(children), pick = value !== undefined && value !== null;
  return (
    <div className={cx('sk-insp__row', pick && sl.main.length > 0 && 'has-more', disabled && 'is-off', className)}>
      <span id={id + '-n'} className="sk-insp__name">{label}</span>
      <div className="sk-insp__cell">
        {pick && (
          <button
            type="button" className={cx('sk-insp__value', open && 'is-open', boardClass(board))} aria-labelledby={`${id}-n ${id}-v`}
            aria-haspopup="dialog" aria-expanded={!!open} disabled={disabled} onClick={onClick} {...off.attrs}
          >
            {busy && <Loader size="var(--icon-size-xs)" />}
            {swatch && <span className="sk-insp__swatch" style={{ background: swatch }} />}
            {image && <img className={cx('sk-insp__pic', round && 'is-round')} src={image} alt="" />}
            {icon && <Icon name={icon} size="var(--inspector-icon-size)" />}
            <span id={id + '-v'} className="sk-insp__words">{value}</span>
            <Icon name="chevron-down" size="var(--icon-size-xs)" className="sk-insp__chev" />
            {off.words}
          </button>
        )}
        {sl.body}
      </div>
      {sl.get('picker')}
    </div>
  );
}
