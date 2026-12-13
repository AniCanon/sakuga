import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { IconButton } from '../IconButton/IconButton';
import { Hint } from './Hint';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('Hint', () => {
  it('shows the name and key over the control after hint-delay on hover, hidden from screen readers, and goes when the pointer leaves', () => {
    vi.useFakeTimers();
    const { container } = render(<Hint label="Dialogue" keys="T"><button type="button">D</button></Hint>);
    const wrap = container.firstElementChild!;
    expect(wrap.className).toBe('sk-hintwrap is-top');
    fireEvent.pointerEnter(wrap);
    expect(container.querySelector('.sk-hint')).toBeNull();
    act(() => vi.advanceTimersByTime(400));
    const hint = container.querySelector('.sk-hint')!;
    expect(hint.getAttribute('aria-hidden')).toBe('true');
    expect(hint.querySelector('b')!.textContent).toBe('Dialogue');
    expect(hint.querySelector('kbd')!.textContent).toBe('T');
    fireEvent.pointerLeave(wrap);
    expect(container.querySelector('.sk-hint')).toBeNull();
  });

  it('hides on Escape without moving focus, and never takes focus itself', () => {
    const { container, getByRole } = render(<Hint label="Zoom in" open={undefined}><button type="button">+</button></Hint>);
    const button = getByRole('button');
    button.focus();
    fireEvent.pointerEnter(container.firstElementChild!);
    const { container: open } = render(<Hint label="Zoom in" side="end" open><button type="button">+</button></Hint>);
    expect(open.querySelector('.sk-hintwrap')!.className).toBe('sk-hintwrap is-end');
    expect(open.querySelector('.sk-hint [tabindex]')).toBeNull();
    fireEvent.keyDown(button, { key: 'Escape' });
    expect(document.activeElement).toBe(button);
  });

  it('comes with an IconButton through hint and keys, which set aria-keyshortcuts', () => {
    const { container, getByRole } = render(<IconButton icon="type" label="Dialogue" keys="T" hintOpen />);
    expect(getByRole('button', { name: 'Dialogue' }).getAttribute('aria-keyshortcuts')).toBe('T');
    expect(container.querySelector('.sk-hint kbd')!.textContent).toBe('T');
    const { container: plain } = render(<IconButton icon="type" label="Dialogue" />);
    expect(plain.querySelector('.sk-hintwrap')).toBeNull();
  });
});

describe('Hint in the top layer', () => {
  beforeEach(() => {
    Object.defineProperty(document.documentElement, 'clientWidth', { value: 1000, configurable: true });
    Object.defineProperty(document.documentElement, 'clientHeight', { value: 600, configurable: true });
    /* jsdom has no popover API: showing one is only recorded */
    Object.defineProperty(HTMLElement.prototype, 'showPopover', { value: vi.fn(), configurable: true });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    delete (HTMLElement.prototype as Partial<HTMLElement>).showPopover;
  });
  /* jsdom lays nothing out: the control's box and the hint's size are given (its offset and margin read as 0) */
  let control = { left: 500, top: 100, width: 40, height: 40 };
  function place(box: typeof control, size = { width: 100, height: 30 }) {
    control = box;
    const tip = (el: HTMLElement) => el.classList.contains('sk-hint');
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) { return tip(this) ? size.width : 0; });
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) { return tip(this) ? size.height : 0; });
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const r = this.classList.contains('sk-hintwrap') ? control : { left: 0, top: 0, width: 0, height: 0 };
      return { ...r, x: r.left, y: r.top, right: r.left + r.width, bottom: r.top + r.height, toJSON: () => ({}) };
    });
  }
  const at = (c: HTMLElement) => { const h = c.querySelector<HTMLElement>('.sk-hint')!; return [h.style.left, h.style.top]; };

  it('is drawn in the top layer on its side of the control, so the panel it sits in never cuts it off', () => {
    place({ left: 500, top: 100, width: 40, height: 40 });
    const { container } = render(<Hint label="Not on the layout" side="start" open><button type="button">3</button></Hint>);
    const hint = container.querySelector('.sk-hint')!;
    expect(hint.getAttribute('popover')).toBe('manual');
    expect(hint.hasAttribute('data-lifted')).toBe(true);
    expect(at(container)).toEqual(['400px', '105px']);
  });

  it('turns to the other side where its own runs off the window', () => {
    place({ left: 20, top: 10, width: 40, height: 40 });
    const { container: start } = render(<Hint label="Panel" side="start" open><button type="button">P</button></Hint>);
    expect(at(start)).toEqual(['60px', '15px']);
    const { container: top } = render(<Hint label="Panel" open><button type="button">P</button></Hint>);
    expect(at(top)).toEqual(['0px', '50px']);
  });

  it('is kept inside the window along the control', () => {
    place({ left: 980, top: 300, width: 20, height: 40 });
    const { container } = render(<Hint label="Preview" side="bottom" open><button type="button">E</button></Hint>);
    expect(at(container)).toEqual(['900px', '340px']);
  });

  it('stays with the control while what holds it scrolls', () => {
    place({ left: 500, top: 100, width: 40, height: 40 });
    const { container } = render(<div className="rail"><Hint label="Panel" side="end" open><button type="button">P</button></Hint></div>);
    control = { ...control, top: 60 };
    fireEvent.scroll(container.querySelector('.rail')!);
    expect(at(container)).toEqual(['540px', '65px']);
  });

  it('stays beside its control on a browser with no top layer', () => {
    delete (HTMLElement.prototype as Partial<HTMLElement>).showPopover;
    place({ left: 500, top: 100, width: 40, height: 40 });
    const { container } = render(<Hint label="Panel" open><button type="button">P</button></Hint>);
    expect(container.querySelector('.sk-hint')!.hasAttribute('popover')).toBe(false);
    expect(at(container)).toEqual(['', '']);
  });

  it('starts where its control starts when a part sets --hint-align: start, in either direction', () => {
    place({ left: 500, top: 100, width: 40, height: 40 });
    const { container } = render(<><style>{'.sk-hintwrap.from-start{--hint-align:start}.sk-hintwrap.rtl{direction:rtl}'}</style><Hint label="Page 1 of 5" className="from-start" open><button type="button">P</button></Hint></>);
    expect(at(container)).toEqual(['500px', '70px']);
    const { container: rtl } = render(<Hint label="Page 1 of 5" className="from-start rtl" open><button type="button">P</button></Hint>);
    expect(at(rtl)).toEqual(['440px', '70px']);
  });
});
