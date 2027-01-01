import { useRef, type KeyboardEvent } from 'react';
import { cx } from '../../internal/cx';
import { usePointerSeek } from '../../internal/pointerSeek';
import { sliderProps } from '../../internal/slider';
import '../../base.css';
import './SliderRow.css';

export interface SliderRowProps {
  /** What it sets; names the slider. */
  label: string;
  /** Where it stands on the track, from `min` to `max`. */
  value: number;
  /** As people read it: "+0.2", "−3 dB", or a word ("Loud"). */
  readout: string;
  /** What a screen reader hears for the value, where signs or short forms read badly aloud: "plus 40" for "+40". It hears `readout` when left out. */
  spoken?: string;
  /** The track's first value. Default 0. */
  min?: number;
  /** The track's last value. Default 100. */
  max?: number;
  /** What one arrow key moves it by, and what a drag rounds to. Default 1. */
  step?: number;
  /** Where it began, for a setting that starts somewhere: once the value has moved, a mark stands there with a line from it to the knob, and a drag that comes within 3 of it rests on it. */
  start?: number;
  /** `lg` sets the name and the readout above the track, with a larger knob on a 44 px target: one setting at a time, under a finger. */
  size?: 'lg';
  /** A width of its own for the readout, such as "4.5rem", so every row of a set has a track of one length: the readout stands at the end and wraps to a second line when it is longer, and the row grows with the page's text size. Not used with `size="lg"`. */
  valueWidth?: `${number}rem`;
  /** Can't be moved. */
  disabled?: boolean;
  /** Makes the track draggable and arrow-key operable; called with the value, from `min` to `max`. */
  onChange?: (value: number) => void;
  /** Called once with the value when a change is finished: the drag ended, or the key was let go. For an undo step or a save. */
  onSettle?: (value: number) => void;
  /** Extra class on the root element. */
  className?: string;
}

interface SliderTrackProps extends Omit<SliderRowProps, 'className' | 'size' | 'valueWidth'> {
  /* What Shift with an arrow, and Page Up and Page Down, move it by */
  leap?: number;
}

/* How near to its start a drag rests on it; never more than three steps, so a fine track keeps its first values */
const REST = 3;

/* Page Up and Page Down on a track: a tenth of it, in whole steps */
const tenth = (span: number, step: number) => Math.max(step, Math.round(span / 10 / step) * step);

/* The track alone, for a control that draws its own label and readout: 0–100, or `min` to `max` by `step` */
export function SliderTrack({ value, label, readout, spoken, onChange, onSettle, disabled, min = 0, max = 100, step = 1, start, leap }: SliderTrackProps) {
  const within = (n: number) => Math.max(min, Math.min(max, n || 0));
  const v = within(value), live = !!onChange && !disabled, ref = useRef<HTMLSpanElement>(null);
  const span = max - min, tidy = (n: number) => +Math.min(max, n).toFixed(4);
  const from = start === undefined ? v : within(start), at = (n: number) => (span ? ((n - min) / span) * 100 : 0) + '%';
  /* The change under way: the last value given out, and the key that holds it, until onSettle hears of it */
  const moved = useRef<number | null>(null), key = useRef<string | null>(null);
  const change = (n: number) => {
    if (n !== v || moved.current !== null) moved.current = n;
    onChange!(n);
  };
  const settle = () => {
    const n = moved.current;
    moved.current = key.current = null;
    if (n !== null && onSettle) onSettle(n);
  };
  /* A pointer the system takes away was no choice: the value goes back to where the press found it */
  const grabbed = useRef<number | null>(null);
  const release = (cancelled: boolean) => {
    const back = grabbed.current, n = moved.current;
    grabbed.current = null;
    if (!cancelled) { settle(); return; }
    if (back === null) return;
    moved.current = key.current = null;
    if (n !== null && n !== back) onChange!(back);
  };
  const drag = usePointerSeek(ref, (f) => {
    if (grabbed.current === null) grabbed.current = v;
    const n = tidy(min + Math.round((f * span) / step) * step);
    change(start !== undefined && tidy(Math.abs(n - from)) <= tidy(Math.min(REST, REST * step)) ? from : n);
  }, release, true);
  const slider = sliderProps({
    label, value: v, min, max, step, shiftStep: leap ?? step * 10, page: leap ?? tenth(span, step), text: spoken ?? readout, disabled,
    onChange: onChange && ((n) => change(tidy(n))),
  });
  const keys = live && onSettle ? {
    onKeyDown(e: KeyboardEvent) {
      slider.onKeyDown!(e);
      if (e.defaultPrevented) key.current = e.key;
    },
    onKeyUp(e: KeyboardEvent) { if (e.key === key.current) settle(); },
    /* A key let go somewhere else is never heard here */
    onBlur() { if (key.current) settle(); },
  } : null;
  return (
    <span
      ref={ref} className={cx('sk-slidertrack', live && 'is-live', drag.dragging && 'is-dragging')}
      {...slider}
      {...keys}
      {...(live ? drag.handlers : null)}
    >
      {v !== from && (
        <>
          <span className="sk-slidertrack__line" style={{ left: at(Math.min(v, from)), right: `calc(100% - ${at(Math.max(v, from))})` }} />
          <span className="sk-slidertrack__start" style={{ left: at(from) }} />
        </>
      )}
      <span className="sk-slidertrack__thumb" style={{ left: at(v) }} />
    </span>
  );
}

/**
 * SliderRow is a labelled value on a track: the name, the track (0–100, or `min` to `max` by `step`) and the readout as a
 * person reads it (`+0.2`, `−3 dB`, `100%`, or a word). `disabled` dims the track. `start` marks where the value began.
 *
 * Not for a value where one unit matters, such as 1px or 2° (`NumberField`); one setting on or off (`Switch`); the playhead of
 * an episode or a short (`Scrubber`).
 *
 * Accessibility: A slider named by `label` that Tab reaches, its value spoken as `spoken`, or as the `readout` without it
 * (the name and readout beside it are hidden, so neither is read twice); with `onChange`, arrows move it by one `step` (ten with Shift, or one on a track of
 * few steps), Page Up and Page Down by ten in the same way, and Home and End to either end. The keys never rest on `start`.
 * Without `onChange` it reads as read-only, and `disabled` takes it out of the tab order and marks it disabled.
 *
 * @version 1.1
 * @see README.md for when to use it, its states and its accessibility in full.
 */
export function SliderRow({ size, valueWidth, className, ...track }: SliderRowProps) {
  const { label, readout, disabled, start, min = 0, max = 100, step = 1 } = track;
  const lg = size === 'lg', width = lg ? undefined : valueWidth;
  return (
    <div className={cx('sk-sliderrow', start !== undefined && 'has-start', lg && 'is-lg', width && 'has-value-width', disabled && 'is-off', className)}>
      <span className="sk-sliderrow__label" aria-hidden="true">{label}</span>
      <SliderTrack {...track} leap={Math.min(step * 10, tenth(max - min, step))} />
      <b className="sk-sliderrow__value" aria-hidden="true" style={width && { width }}>{readout}</b>
    </div>
  );
}
