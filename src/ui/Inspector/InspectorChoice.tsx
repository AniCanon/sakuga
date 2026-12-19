import { useRef } from 'react';
import { cx } from '../../internal/cx';
import { useRoving } from '../../internal/roving';
import { Hint } from '../Hint/Hint';
import { Icon, type IconName } from '../Icon/Icon';
import { InspectorTextButton, type InspectorAction } from './InspectorTextButton';
import '../../base.css';
import './Inspector.css';

export interface InspectorChoiceProps {
  /** Names the choice. */
  label: string;
  /** The one in force. */
  value: string;
  /** Called with the value chosen. */
  onChange?: (value: string) => void;
  /** The pictures to choose from, each with its name. */
  options: {
    /** Its value. */
    value: string;
    /** Its picture. */
    icon: IconName;
    /** Its name. */
    label: string;
    /** Can't be chosen now. */
    disabled?: boolean;
  }[];
  /** None can be chosen now. */
  disabled?: boolean;
  /** The value drawn pointed at (a board). */
  hover?: string;
  /** The value drawn focused (a board). */
  focus?: string;
}

/**
 * A few pictures of one choice; the one in force says its name, the others on hover.
 *
 * @version 1.2.1
 */
export function InspectorChoice({ label, value, onChange, options, disabled, hover, focus }: InspectorChoiceProps) {
  const box = useRef<HTMLDivElement>(null), rove = useRoving(box, { selector: '[role=radio]', select: true });
  return (
    <div ref={box} className="sk-insp__choice" role="radiogroup" aria-label={label} onKeyDown={rove}>
      {options.map((o) => {
        const on = o.value === value;
        /* Wrapped whether or not it is in force: taking the wrapper off as it is chosen would rebuild the button and lose its focus */
        return (
          <Hint key={o.value} label={o.label} open={on ? false : hover === o.value || undefined}>
            <button
              type="button" role="radio" aria-checked={on} aria-label={o.label} disabled={disabled || o.disabled}
              className={cx('sk-insp__opt', hover === o.value && 'is-hover', focus === o.value && 'is-focus')}
              onClick={() => { if (!on) onChange?.(o.value); }}
            >
              <Icon name={o.icon} size="var(--inspector-icon-size)" />
              {on && <span>{o.label}</span>}
            </button>
          </Hint>
        );
      })}
    </div>
  );
}

export interface InspectorActionsProps {
  /** Names the group: "Picture". */
  label: string;
  /** The buttons. */
  items: InspectorAction[];
  /** Two by two in place of a row. */
  columns?: 2;
  /** Each as wide as the row allows, its words at the start. */
  wide?: boolean;
}

/** Small buttons in a row, or two by two. */
export function InspectorActions({ label, items, columns, wide }: InspectorActionsProps) {
  return (
    <div className={cx('sk-insp__acts', columns === 2 && 'is-2', wide && 'is-wide')} role="group" aria-label={label}>
      {items.map((item, i) => <InspectorTextButton key={i} {...item} />)}
    </div>
  );
}

/** A way to line things up. */
export type InspectorAlignTo = 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom';

export interface InspectorAlignProps {
  /** Names the group: "Line up". */
  label: string;
  /** Left, centre, right, then top, middle, bottom, in that order, each with its name. */
  options: {
    /** Where to. */
    value: InspectorAlignTo;
    /** Its name. */
    label: string;
  }[];
  /** Called with where to line up. */
  onAlign?: (value: InspectorAlignTo) => void;
  /** None can be used now. */
  disabled?: boolean;
}

/** The six ways to line things up. */
export function InspectorAlign({ label, options, onAlign, disabled }: InspectorAlignProps) {
  return (
    <div className="sk-insp__align" role="group" aria-label={label}>
      {[options.slice(0, 3), options.slice(3, 6)].map((set, i) => (
        <div key={i} className="sk-insp__aligns">
          {set.map((o) => (
            <Hint key={o.value} label={o.label}>
              <button type="button" className="sk-insp__alignto" aria-label={o.label} disabled={disabled} onClick={() => onAlign?.(o.value)}>
                <Icon name={`align-${o.value}`} size="var(--inspector-icon-size)" />
              </button>
            </Hint>
          ))}
        </div>
      ))}
    </div>
  );
}
