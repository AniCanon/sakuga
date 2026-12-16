import type { ReactNode } from 'react';
import { cx } from '../../internal/cx';
import { FieldHelp } from '../FieldHelp/FieldHelp';
import { Icon } from '../Icon/Icon';
import { useWords } from '../../internal/words';
import '../../base.css';
import './TextField.css';

/** What every labelled field (TextField, Select, DateField) draws around its control. */
export interface FieldShellProps {
  /** The field's name, above it. Without one the placeholder names the field (search fields). */
  label?: string;
  /** One line under the control. */
  hint?: string;
  /** Adds " · optional" after the label. */
  optional?: boolean;
  /** A FieldHelp tooltip beside the label. */
  help?: { title?: string; text: ReactNode };
  /** The widest it grows, in pixels. */
  maxWidth?: number;
  /** Extra class on the root element. */
  className?: string;
}

/** A field that can be off for now, or name what to fix (TextField, Select). */
export interface FieldStateProps {
  /** Can't be changed now: the control is natively disabled, and it and the label are dimmed. The hint never is: say why there, or nearby. */
  disabled?: boolean;
  /** What to fix, in words ("The series already has Issue 3. Pick another number."): rings the control in the danger colour, marks it invalid and takes the hint's place under it. */
  error?: string;
}

export function fieldShell(props: FieldShellProps & FieldStateProps, control: ReactNode, id: string) {
  const tx = useWords();
  return (
    <div className={cx('sk-tf', props.disabled && 'is-disabled', props.className)} style={props.maxWidth ? { maxWidth: props.maxWidth } : undefined}>
      {props.label && (
        <label className="sk-tf__label" htmlFor={id}>
          <span id={id + '-name'}>{props.label}</span>
          {props.optional && <span className="sk-tf__opt" id={id + '-opt'}>{' · ' + tx('optional')}</span>}
          {props.help && <FieldHelp label={props.label} title={props.help.title}>{props.help.text}</FieldHelp>}
        </label>
      )}
      {control}
      {props.error
        ? <span className="sk-tf__error" id={id + '-error'}><Icon name="warning" size="var(--field-error-icon-size)" /><span>{props.error}</span></span>
        : props.hint && <span className="sk-tf__hint" id={id + '-hint'}>{props.hint}</span>}
    </div>
  );
}

/* The control is named by the label's words (and "optional") alone, so a help button inside the label stays out of its name */
export function fieldAria(props: FieldShellProps & FieldStateProps, id: string) {
  return {
    'aria-labelledby': props.label ? id + '-name' + (props.optional ? ' ' + id + '-opt' : '') : undefined,
    'aria-describedby': props.error ? id + '-error' : props.hint ? id + '-hint' : undefined,
    'aria-invalid': props.error ? ('true' as const) : undefined,
  };
}
