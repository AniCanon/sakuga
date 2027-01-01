import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SliderRow, type SliderRowProps } from './SliderRow';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

const db = (v: number) => (v === 0 ? 'Off' : Math.round((v - 100) / 10) + ' dB');
function Live({ start = 70, onChange }: { start?: number; onChange?: (v: number) => void }) {
  const [v, set] = useState(start);
  return <SliderRow label="Volume" value={v} readout={db(v)} onChange={(x) => { set(x); onChange?.(x); }} />;
}

/* A pointer event jsdom can dispatch: its MouseEvent carries the position, the id is added */
function pointer(type: string, target: EventTarget, x: number, y = 2, pointerType = 'mouse') {
  const e = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0 });
  Object.defineProperties(e, { pointerId: { value: 1 }, pointerType: { value: pointerType } });
  act(() => { target.dispatchEvent(e); });
}

describe('SliderRow', () => {
  it('is a slider named by its label that Tab reaches, its value spoken as the readout', () => {
    render(<Live />);
    const s = screen.getByRole('slider', { name: 'Volume' });
    expect(s.tabIndex).toBe(0);
    expect(s.getAttribute('aria-valuenow')).toBe('70');
    expect(s.getAttribute('aria-valuemin')).toBe('0');
    expect(s.getAttribute('aria-valuemax')).toBe('100');
    expect(s.getAttribute('aria-valuetext')).toBe('-3 dB');
    expect(s.className).toBe('sk-slidertrack is-live');
    expect(screen.getByText('-3 dB').tagName).toBe('B');
  });

  it('hides its label and readout beside the slider, so each is heard once, from the slider', () => {
    const { container } = render(<Live />);
    expect(container.querySelector('.sk-sliderrow__label')!.getAttribute('aria-hidden')).toBe('true');
    expect(container.querySelector('.sk-sliderrow__value')!.getAttribute('aria-hidden')).toBe('true');
  });

  it('arrows move it by 1, 10 with Shift, Page Up and Page Down by 10, Home and End to the ends', () => {
    const changed = vi.fn();
    render(<Live start={50} onChange={changed} />);
    const s = screen.getByRole('slider');
    const key = (k: string, shift = false) => fireEvent.keyDown(s, { key: k, shiftKey: shift });
    key('ArrowRight'); key('ArrowUp'); key('ArrowLeft', true); key('PageUp'); key('PageDown'); key('ArrowDown'); key('End'); key('Home');
    expect(changed.mock.calls.map((c) => c[0])).toEqual([51, 52, 42, 52, 42, 41, 100, 0]);
    expect(s.getAttribute('aria-valuetext')).toBe('Off');
  });

  it('follows the pointer along the track', () => {
    const changed = vi.fn();
    render(<Live onChange={changed} />);
    const s = screen.getByRole('slider');
    vi.spyOn(s, 'getBoundingClientRect').mockReturnValue({ left: 100, width: 200, top: 0, height: 4, right: 300, bottom: 4, x: 100, y: 0, toJSON() {} } as DOMRect);
    pointer('pointerdown', s, 150);
    expect(s.className).toBe('sk-slidertrack is-live is-dragging');
    pointer('pointermove', s, 250);
    pointer('pointerup', s, 250);
    expect(changed.mock.calls.map((c) => c[0])).toEqual([25, 75]);
    expect(s.className).toBe('sk-slidertrack is-live');
  });

  it('reads as read-only without onChange, and disabled leaves the tab order, marked disabled', () => {
    render(<><SliderRow label="Exposure" value={55} readout="+0.2" /><SliderRow label="Glow" value={0} readout="Off" disabled /></>);
    const ro = screen.getByRole('slider', { name: 'Exposure' });
    expect(ro.getAttribute('aria-readonly')).toBe('true');
    expect(ro.className).toBe('sk-slidertrack');
    fireEvent.keyDown(ro, { key: 'ArrowRight' });
    expect(ro.getAttribute('aria-valuenow')).toBe('55');
    const off = screen.getByRole('slider', { name: 'Glow' });
    expect(off.tabIndex).toBe(-1);
    expect(off.getAttribute('aria-disabled')).toBe('true');
    expect(off.parentElement!.className).toBe('sk-sliderrow is-off');
  });

  /* −100 to 100 on a track 200 px wide from x = 0: a value stands at x = value + 100 */
  function Ranged({ value = 0, onChange, onSettle, ...rest }: Partial<SliderRowProps>) {
    const [v, set] = useState(value);
    return <SliderRow label="Warmth" min={-100} max={100} value={v} readout={String(v)} onChange={(x) => { set(x); onChange?.(x); }} onSettle={onSettle} {...rest} />;
  }
  function ranged(props: Partial<SliderRowProps> = {}) {
    const changed = vi.fn(), settled = vi.fn();
    const view = render(<Ranged onChange={changed} onSettle={settled} {...props} />);
    const s = screen.getByRole('slider');
    vi.spyOn(s, 'getBoundingClientRect').mockReturnValue({ left: 0, width: 200, top: 0, height: 4, right: 200, bottom: 4, x: 0, y: 0, toJSON() {} } as DOMRect);
    return { s, changed, settled, root: view.container.firstElementChild!, given: () => changed.mock.calls.map((c) => c[0]) };
  }

  it('runs from min to max by step, on the track and by the keys', () => {
    const { s, given } = ranged({ step: 50 });
    expect([s.getAttribute('aria-valuemin'), s.getAttribute('aria-valuemax')]).toEqual(['-100', '100']);
    pointer('pointerdown', s, 30);
    pointer('pointerup', s, 30);
    expect(given()).toEqual([-50]);
    for (const key of ['ArrowRight', 'PageUp', 'Home']) fireEvent.keyDown(s, { key });
    fireEvent.keyDown(s, { key: 'ArrowRight', shiftKey: true });
    expect(given()).toEqual([-50, 0, 50, -100, -50]);
  });

  it('on a long track Page Up and Shift with an arrow both move ten steps', () => {
    const { s, given } = ranged();
    fireEvent.keyDown(s, { key: 'PageUp' });
    fireEvent.keyDown(s, { key: 'ArrowLeft', shiftKey: true });
    expect(given()).toEqual([10, 0]);
  });

  it('marks where it began, with a line to the knob, only once it has moved', () => {
    const { s, root } = ranged({ start: -20, value: -20 });
    const mark = () => s.querySelector<HTMLElement>('.sk-slidertrack__start'), line = () => s.querySelector<HTMLElement>('.sk-slidertrack__line');
    expect(root.className).toBe('sk-sliderrow has-start');
    expect([mark(), line()]).toEqual([null, null]);
    pointer('pointerdown', s, 140);
    expect(mark()!.style.left).toBe('40%');
    expect(line()!.style.left).toBe('40%');
    pointer('pointermove', s, 20);
    expect(line()!.style.left).toBe('10%');
  });

  it('a drag rests on the start within 3 of it, and the keys never do', () => {
    const { s, given } = ranged({ start: 0, value: 40 });
    pointer('pointerdown', s, 104);
    pointer('pointermove', s, 103);
    pointer('pointermove', s, 97);
    pointer('pointermove', s, 96);
    pointer('pointerup', s, 96);
    expect(given()).toEqual([4, 0, 0, -4]);
    for (let i = 0; i < 5; i++) fireEvent.keyDown(s, { key: 'ArrowRight' });
    expect(given().slice(4)).toEqual([-3, -2, -1, 0, 1]);
  });

  it('on a fine track it rests within three steps, so its first values can still be reached', () => {
    const { s, given } = ranged({ min: 0, max: 1, step: 0.01, start: 0.5, value: 0.9 });
    pointer('pointerdown', s, 106);
    pointer('pointermove', s, 108);
    expect(given()).toEqual([0.5, 0.54]);
  });

  it('without a start nothing rests and nothing is marked', () => {
    const { s, root, given } = ranged({ value: 40 });
    pointer('pointerdown', s, 102);
    expect(given()).toEqual([2]);
    expect(root.className).toBe('sk-sliderrow');
    expect(s.children.length).toBe(1);
  });

  it('onSettle hears once, with the last value, when a drag ends, however it ends', () => {
    const { s, settled } = ranged();
    pointer('pointerdown', s, 120);
    pointer('pointermove', s, 150);
    expect(settled).not.toHaveBeenCalled();
    pointer('pointerup', s, 150);
    pointer('lostpointercapture', s, 150);
    expect(settled.mock.calls).toEqual([[50]]);
    pointer('pointerdown', s, 130);
    pointer('lostpointercapture', s, 130);
    expect(settled.mock.calls).toEqual([[50], [30]]);
  });

  it('a swipe the page takes leaves what an arrow key changed before it, with or without onSettle', () => {
    for (const onSettle of [undefined, vi.fn()]) {
      const { s } = ranged({ onSettle });
      fireEvent.keyDown(s, { key: 'ArrowRight' });
      fireEvent.keyUp(s, { key: 'ArrowRight' });
      pointer('pointerdown', s, 150, 2, 'touch');
      pointer('pointercancel', s, 0, 0, 'touch');
      expect(s.getAttribute('aria-valuenow')).toBe('1');
      pointer('pointerdown', s, 150);
      pointer('pointercancel', s, 0, 0);
      expect(s.getAttribute('aria-valuenow')).toBe('1');
      cleanup();
    }
  });

  it('a drag the system cancels puts the value back and settles nothing', () => {
    const { s, settled } = ranged();
    for (const type of ['mouse', 'pen', 'touch']) {
      pointer('pointerdown', s, 120, 2, type);
      pointer('pointermove', s, 160, 2, type);
      expect(s.getAttribute('aria-valuenow')).toBe('60');
      pointer('pointercancel', s, 0, 0, type);
      pointer('lostpointercapture', s, 0, 0, type);
      expect(s.getAttribute('aria-valuenow')).toBe('0');
    }
    expect(settled).not.toHaveBeenCalled();
  });

  it('a held key settles once when it is let go, or when focus leaves first; what moves nothing settles nothing', () => {
    const { s, settled } = ranged({ value: 98 });
    for (let i = 0; i < 4; i++) fireEvent.keyDown(s, { key: 'ArrowRight' });
    fireEvent.keyUp(s, { key: 'Shift' });
    expect(settled).not.toHaveBeenCalled();
    fireEvent.keyUp(s, { key: 'ArrowRight' });
    expect(settled.mock.calls).toEqual([[100]]);
    fireEvent.keyDown(s, { key: 'End' });
    fireEvent.keyUp(s, { key: 'End' });
    fireEvent.keyUp(s, { key: 'Tab' });
    pointer('pointerdown', s, 200);
    pointer('pointerup', s, 200);
    expect(settled).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(s, { key: 'Home' });
    fireEvent.blur(s);
    fireEvent.keyUp(s, { key: 'Home' });
    expect(settled.mock.calls).toEqual([[100], [-100]]);
  });

  it('lg marks the row large and keeps one slider with its name and readout', () => {
    const { root } = ranged({ size: 'lg', start: 0 });
    expect(root.className).toBe('sk-sliderrow has-start is-lg');
    expect(screen.getAllByRole('slider', { name: 'Warmth' })).toHaveLength(1);
  });

  it('says spoken in place of the readout, which still shows; without it the readout is said', () => {
    const { container, rerender } = render(<SliderRow label="Warmth" value={40} readout="+40" spoken="plus 40" />);
    expect(screen.getByRole('slider').getAttribute('aria-valuetext')).toBe('plus 40');
    expect(container.querySelector('.sk-sliderrow__value')!.textContent).toBe('+40');
    rerender(<SliderRow label="Warmth" value={40} readout="+40" />);
    expect(screen.getByRole('slider').getAttribute('aria-valuetext')).toBe('+40');
  });

  it('valueWidth sets the readout\'s width on a row, never on a large one; without it the row carries nothing of it', () => {
    const { container, rerender } = render(<SliderRow label="Warmth" value={40} readout="Warm" valueWidth="4.5rem" />);
    const row = () => container.firstElementChild!, value = () => container.querySelector<HTMLElement>('.sk-sliderrow__value')!;
    expect([row().className, value().style.width]).toEqual(['sk-sliderrow has-value-width', '4.5rem']);
    rerender(<SliderRow label="Warmth" value={40} readout="Warm" valueWidth="4.5rem" size="lg" />);
    expect([row().className, value().style.width]).toEqual(['sk-sliderrow is-lg', '']);
    rerender(<SliderRow label="Warmth" value={40} readout="Warm" />);
    expect([row().className, value().style.width]).toEqual(['sk-sliderrow', '']);
  });

  it('a finger moves it sideways or with a tap; a swipe the page takes changes and settles nothing', () => {
    const { s, settled } = ranged();
    const touch = (type: string, x: number, y: number) => pointer(type, s, x, y, 'touch');
    touch('pointerdown', 180, 2);
    touch('pointermove', 182, 20);
    touch('pointercancel', 182, 20);
    expect([s.getAttribute('aria-valuenow'), settled.mock.calls.length]).toEqual(['0', 0]);
    touch('pointerdown', 120, 2);
    touch('pointerup', 120, 2);
    touch('pointerdown', 120, 2);
    touch('pointermove', 127, 2);
    expect(s.getAttribute('aria-valuenow')).toBe('20');
    touch('pointermove', 150, 8);
    touch('pointermove', 170, 60);
    touch('pointerup', 170, 60);
    expect(settled.mock.calls).toEqual([[20], [70]]);
  });
});
