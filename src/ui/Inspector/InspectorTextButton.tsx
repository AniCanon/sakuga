import type { MouseEventHandler } from 'react';
import { cx } from '../../internal/cx';
import { useReason } from '../../internal/reason';
import { Icon, type IconName } from '../Icon/Icon';
import { boardClass, type InspectorBoard } from './board';
import '../../base.css';
import './Inspector.css';

export interface InspectorAction {
  /** Its words. */
  label: string;
  /** Drawn before them. */
  icon?: IconName;
  /** Called on a press. */
  onClick?: MouseEventHandler;
  /** Makes it a toggle: its choice is in force. */
  pressed?: boolean;
  /** For one that opens or folds something (Show all): whether that is open now. */
  expanded?: boolean;
  /** At its end: "Free". */
  note?: string;
  /** Drawn before the note. */
  noteIcon?: IconName;
  /** `danger` for what deletes something. */
  tone?: 'danger';
  /** Can't be used yet. */
  disabled?: boolean;
  /** With `disabled`: why, in one sentence, shown on hover and focus. */
  reason?: string;
  /** The reason shown now (a board). */
  reasonOpen?: boolean;
  /** Drawn in one state (a board). */
  board?: InspectorBoard;
}

/** One small button of the side panel. */
export function InspectorTextButton({ label, icon, onClick, pressed, expanded, note, noteIcon, tone, disabled, reason, reasonOpen, board }: InspectorAction) {
  const off = useReason({ disabled, reason, reasonOpen }, undefined, 'bottom');
  return (
    <button
      type="button" className={cx('sk-insp__act', tone && 'is-' + tone, pressed && 'is-on', boardClass(board))}
      disabled={disabled} aria-pressed={pressed} aria-expanded={expanded} onClick={onClick} {...off.attrs}
    >
      {icon && <Icon name={icon} size="var(--inspector-icon-size)" />}
      <span>{label}</span>
      {note && <span className="sk-insp__actnote">{noteIcon && <Icon name={noteIcon} size="var(--icon-size-xs)" />}{note}</span>}
      {off.words}
    </button>
  );
}
