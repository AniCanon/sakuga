import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { cx } from '../../internal/cx';
import { useChangeEnd } from '../../internal/changeEnd';
import { decimalComma } from '../../internal/decimal';
import { useDrag } from '../../internal/drag';
import { announce } from '../../internal/live';
import { useWords } from '../../internal/words';
import { SliderTrack } from '../SliderRow/SliderRow';
import { boardClass, type InspectorBoard } from './board';
import { InspectorRow } from './InspectorSection';
import '../../base.css';
import '../SliderRow/SliderRow.css';
import './Inspector.css';
import './InspectorSlider.css';

/* A number as the field writes it: the locale's decimals, a true minus, its unit */
const written = (n: number, unit: string, locale: string) =>
  new Intl.NumberFormat(locale, { useGrouping: false, maximumFractionDigits: 2 }).format(n).replace(/^-/, '−') + unit;

/** Takes a number or words; `onChange` hands back the same kind. */
export interface InspectorFieldProps<V extends number | string = number | string> {
  /** Names the field. */
  label: string;
  /** The number, or the words. */
  value: V;
  /** Called with a number all along a drag, on an arrow key and when a typed one is kept; with words on Enter or leaving the field. */
  onChange?: (value: V extends number ? number : string) => void;
  /** A whole change is over, to save and undo as one: a drag let go, an arrow released, what was typed kept. Not when Escape put it back. */
  onChangeEnd?: (value: V extends number ? number : string) => void;
  /** The letter or word before the value. On a number it is also the grip that drags it. */
  prefix?: string;
  /** Written after a number: "%", " px". */
  unit?: string;
  /** The least a number can be. */
  min?: number;
  /** The most a number can be. */
  max?: number;
  /** What one pixel of a drag and one press of an arrow change a number by (default 1). */
  step?: number;
  /** Shown while it is empty. */
  placeholder?: string;
  /** Can't be changed now. */
  disabled?: boolean;
  /** Extra class on the root element. */
  className?: string;
  /** Drawn in one state (a board). */
  board?: InspectorBoard;
}

/**
 * One typed value. A number also takes a drag on its letter, the arrow keys, and Shift for ten steps at a time; Escape puts it back.
 *
 * @version 1.2.1
 */
export function InspectorField<V extends number | string>({ label, value, onChange, onChangeEnd, prefix, unit = '', min, max, step = 1, placeholder, disabled, className, board }: InspectorFieldProps<V>) {
  const tx = useWords(), input = useRef<HTMLInputElement>(null), from = useRef(0), dropped = useRef(false);
  const num = typeof value === 'number' ? value : null, live = !!onChange && !disabled;
  const shown = num === null ? String(value ?? '') : written(num, unit, tx.locale);
  const change = useChangeEnd(onChangeEnd as ((value: number | string) => void) | undefined);
  const set = (v: number | string) => { change.step(value, v); (onChange as ((value: number | string) => void) | undefined)?.(v); };
  const fit = (n: number) => +Math.min(max ?? Infinity, Math.max(min ?? -Infinity, n)).toFixed(4);
  useEffect(() => { if (input.current && input.current.value !== shown) input.current.value = shown; }, [shown]);

  function commit() {
    const el = input.current;
    if (!el || el.value === shown) return;
    if (num === null) { set(el.value); change.finish(); return; }
    let typed = el.value.replace('−', '-');
    if (decimalComma(tx.locale)) typed = typed.replace(/\./g, '').replace(',', '.');
    const n = parseFloat(typed.replace(/[^0-9.+-]/g, ''));
    if (live && isFinite(n) && fit(n) !== num) { set(fit(n)); change.finish(); }
    else el.value = shown;
  }

  const drag = useDrag({
    can: () => num !== null && live,
    start: () => { from.current = num!; dropped.current = false; },
    move: (e, s) => {
      if (dropped.current) return;
      const n = fit(from.current + Math.round(e.clientX - s.x) * step * (e.shiftKey ? 10 : 1));
      if (n !== num) set(n);
    },
    end: () => { change.finish(); announce(label + ' ' + (input.current?.value ?? shown)); },
    cancel: () => { set(from.current); change.finish(); },
  });
  /* Escape while dragging puts the number back; the rest of that drag does nothing */
  const back = useRef(() => {});
  back.current = () => { dropped.current = true; set(from.current); change.finish(); };
  useEffect(() => {
    if (!drag.dragging) return undefined;
    const key = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      back.current();
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, [drag.dragging]);

  function keys(e: KeyboardEvent<HTMLInputElement>) {
    const el = e.currentTarget;
    if (e.key === 'Enter') { commit(); if (num === null) el.blur(); return; }
    if (e.key === 'Escape' && el.value !== shown) { e.stopPropagation(); el.value = shown; el.select(); return; }
    if (num === null || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
    e.preventDefault();
    /* Typed and not yet handed over: the arrow hands it over first, so a step never starts from the old number */
    if (el.value !== shown) commit();
    else if (live) set(fit(num + (e.key === 'ArrowUp' ? 1 : -1) * step * (e.shiftKey ? 10 : 1)));
  }

  return (
    <label className={cx('sk-insp__field', num !== null && 'is-number', drag.dragging && 'is-drag', disabled && 'is-off', boardClass(board), className)}>
      {prefix && <span className="sk-insp__letter" aria-hidden="true" {...(num === null ? null : drag.handlers)}>{prefix}</span>}
      <input
        ref={input} aria-label={label} defaultValue={shown} placeholder={placeholder} disabled={disabled} readOnly={!onChange}
        {...(num === null ? null : { inputMode: 'decimal' as const, role: 'spinbutton', 'aria-valuenow': num, 'aria-valuetext': shown, 'aria-valuemin': min, 'aria-valuemax': max })}
        onFocus={(e) => { if (num !== null) e.currentTarget.select(); }} onBlur={() => { commit(); change.finish(); }} onKeyDown={keys} onKeyUp={change.finish}
      />
    </label>
  );
}

export interface InspectorFieldsProps {
  /** Names the group: "Position and size". */
  label: string;
  /** Two across in place of four. */
  columns?: 2;
  /** Its `InspectorField`s. */
  children: ReactNode;
  /** Extra class on the root element. */
  className?: string;
}

/** Fields side by side: four across, or two with `columns`. */
export function InspectorFields({ label, columns, children, className }: InspectorFieldsProps) {
  return <div className={cx('sk-insp__fields', columns && 'is-' + columns, className)} role="group" aria-label={label}>{children}</div>;
}

export interface InspectorTextProps {
  /** Names the text box. */
  label: string;
  /** Its words. */
  value: string;
  /** Called with the words as they are typed. */
  onChange?: (value: string) => void;
  /** Called with the words as the box is left, if they changed: to save and undo as one. */
  onChangeEnd?: (value: string) => void;
  /** Lines it starts with (default 1); it grows with its words. */
  rows?: number;
  /** Shown while it is empty. */
  placeholder?: string;
  /** Can't be changed now. */
  disabled?: boolean;
  /** Drawn in one state (a board). */
  board?: InspectorBoard;
}

/** A text box in the side panel. */
export function InspectorText({ label, value, onChange, onChangeEnd, rows = 1, placeholder, disabled, board }: InspectorTextProps) {
  const change = useChangeEnd(onChangeEnd);
  return (
    <textarea
      className={cx('sk-insp__text', boardClass(board))} aria-label={label} rows={rows} style={{ '--inspector-text-rows': rows } as object}
      value={value} placeholder={placeholder} disabled={disabled} readOnly={!onChange}
      onChange={(e) => { change.step(value, e.target.value); onChange?.(e.target.value); }} onBlur={change.finish}
    />
  );
}

export interface InspectorSliderProps {
  /** Its name, on the left. */
  label: string;
  /** The number, from `min` to `max`. */
  value: number;
  /** Called with each new number, all along a drag. */
  onChange?: (value: number) => void;
  /** A whole change is over, to save and undo as one: a drag let go, an arrow released, a typed number kept. */
  onChangeEnd?: (value: number) => void;
  /** The least (default 0). */
  min?: number;
  /** The most (default 100). */
  max?: number;
  /** What an arrow changes the number by, and what a drag rounds to (default 1). */
  step?: number;
  /** Written after the number: " px". */
  unit?: string;
  /** Can't be moved now. */
  disabled?: boolean;
  /** Drawn in one state (a board). */
  board?: InspectorBoard;
}

/** A slider and its number, one value: a drag on one moves the other. */
export function InspectorSlider({ label, value, onChange, onChangeEnd, min = 0, max = 100, step = 1, unit = '', disabled, board }: InspectorSliderProps) {
  const tx = useWords(), change = useChangeEnd(onChangeEnd);
  const move = (n: number) => { change.step(value, n); onChange?.(n); };
  return (
    <InspectorRow label={label}>
      <div
        className={cx('sk-insp__slide', disabled && 'is-off', boardClass(board))}
        onPointerUp={change.finish} onPointerCancel={change.finish} onKeyUp={change.finish} onBlur={change.finish}
      >
        <span className="sk-insp__filled" aria-hidden="true" style={{ '--inspector-filled': (value - min) / (max - min) } as object} />
        <SliderTrack
          label={label} value={value} readout={written(value, unit, tx.locale)} min={min} max={max} step={step}
          onChange={onChange && !disabled ? move : undefined} disabled={disabled}
        />
        <InspectorField label={label} value={value} unit={unit} min={min} max={max} step={step} onChange={onChange} onChangeEnd={onChangeEnd} disabled={disabled} />
      </div>
    </InspectorRow>
  );
}
