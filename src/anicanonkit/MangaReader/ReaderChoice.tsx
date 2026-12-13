import { useRef } from 'react';
import { Icon, type IconName } from '@anicanon/sakuga/ui';
import { useRoving } from '../../internal/roving';

export interface ReaderChoiceProps<V extends string> {
  label: string;
  value: V;
  options: { value: V; icon: IconName; label: string }[];
  onChange(value: V): void;
}

/* One of Reading options' short lists, the choice in force checked. It stays open, so a choice is seen on the page behind it */
export function ReaderChoice<V extends string>({ label, value, options, onChange }: ReaderChoiceProps<V>) {
  const box = useRef<HTMLDivElement>(null), keys = useRoving(box, { selector: '[role="radio"]', axis: 'y', active: '[aria-checked="true"]', select: true });
  return (
    <div ref={box} role="radiogroup" aria-label={label} className="sk-reader__choice" onKeyDown={keys}>
      <p className="sk-reader__choicename" aria-hidden="true">{label}</p>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button key={o.value} type="button" role="radio" aria-checked={on} tabIndex={on ? 0 : -1} className="sk-menu__item" onClick={() => onChange(o.value)}>
            <Icon name={o.icon} size="var(--menu-item-icon-size)" />
            <span className="sk-menu__label">{o.label}</span>
            {on && <Icon name="check" size="var(--menu-item-icon-size)" className="sk-menu__check" />}
          </button>
        );
      })}
    </div>
  );
}
