import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Popover } from './Popover';

beforeEach(() => vi.useFakeTimers());
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

function Menu({ onKeyDown }: { onKeyDown?: () => void }) {
  const [open, set] = useState(false);
  return (
    <div style={{ position: 'relative' }}>
      <button type="button" aria-expanded={open} onClick={() => set(!open)}>The Professor</button>
      <Popover open={open} label="The Professor" onClose={() => set(false)} onKeyDown={onKeyDown}>
        <b>The Professor</b>
        <button type="button">Open in Story</button>
      </Popover>
      <p>Outside</p>
    </div>
  );
}

describe('Popover', () => {
  /* jsdom lays nothing out: every control counts as shown, as it would on a page */
  beforeEach(() => { vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue([{}] as unknown as DOMRectList); });

  it('is a dialog named by its label; role changes the role', () => {
    render(<><Popover label="The Professor">Held in London.</Popover><Popover label="Actions" role="menu">x</Popover></>);
    expect(screen.getByRole('dialog', { name: 'The Professor' }).className).toBe('sk-popover is-anchored');
    expect(screen.getByRole('menu', { name: 'Actions' })).toBeTruthy();
  });

  it('with onClose takes focus while open, on its first control', () => {
    render(<Menu />);
    const opener = screen.getByRole('button', { name: 'The Professor' });
    opener.focus();
    fireEvent.click(opener);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Open in Story' }));
  });

  it('takes focus itself when it has no control', () => {
    function Note() { const [open, set] = useState(false); return <><button type="button" onClick={() => set(true)}>Note</button><Popover open={open} label="Note" onClose={() => set(false)}>Just words</Popover></>; }
    render(<Note />);
    screen.getByRole('button').focus();
    fireEvent.click(screen.getByRole('button'));
    const d = screen.getByRole('dialog');
    expect(document.activeElement).toBe(d);
    expect(d.getAttribute('tabindex')).toBe('-1');
  });

  it('Escape runs onClose after the caller’s keys, its exit plays, and focus goes back to what opened it', () => {
    const keys = vi.fn();
    render(<Menu onKeyDown={keys} />);
    const opener = screen.getByRole('button', { name: 'The Professor' });
    opener.focus();
    fireEvent.click(opener);
    fireEvent.keyDown(screen.getByRole('button', { name: 'Open in Story' }), { key: 'Escape' });
    expect(keys).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('dialog').className).toBe('sk-popover is-anchored is-leaving');
    expect(document.activeElement).toBe(opener);
    act(() => { vi.advanceTimersByTime(400); });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('a press outside runs onClose, and focus stays where that press put it', () => {
    render(<Menu />);
    const opener = screen.getByRole('button', { name: 'The Professor' });
    opener.focus();
    fireEvent.click(opener);
    const outside = screen.getByText('Outside');
    outside.tabIndex = -1;
    fireEvent.pointerDown(outside);
    outside.focus();
    act(() => { vi.advanceTimersByTime(400); });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(outside);
  });

  it('with onClose the surface is always focusable by script, never by Tab, so a press on its words keeps focus in it', () => {
    render(<Menu />);
    fireEvent.click(screen.getByRole('button', { name: 'The Professor' }));
    const d = screen.getByRole('dialog');
    expect(d.getAttribute('tabindex')).toBe('-1');
    d.focus();
    act(() => { vi.advanceTimersByTime(400); });
    expect(screen.getByRole('dialog').className).toBe('sk-popover is-anchored');
  });

  it('focus leaving it by Tab runs onClose, and focus stays where Tab put it', () => {
    render(<Menu />);
    const opener = screen.getByRole('button', { name: 'The Professor' });
    opener.focus();
    fireEvent.click(opener);
    const outside = screen.getByText('Outside');
    outside.tabIndex = 0;
    act(() => { outside.focus(); });
    act(() => { vi.advanceTimersByTime(400); });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(outside);
  });

  it('a surface opened from inside it taking focus closes it too; focus returning to the control that opened it is left to that control', () => {
    function WithDialog() {
      const [open, set] = useState(true), [asked, ask] = useState(false);
      return (
        <>
          <button type="button" onClick={() => set(!open)}>The Professor</button>
          <Popover open={open} label="The Professor" onClose={() => set(false)}><button type="button" onClick={() => ask(true)}>Delete</button></Popover>
          {asked && <div role="alertdialog" aria-label="Delete him?" tabIndex={-1} ref={(el) => el?.focus()} />}
        </>
      );
    }
    const opener = document.createElement('button');
    document.body.append(opener);
    render(<WithDialog />);
    const toggle = screen.getByRole('button', { name: 'The Professor' });
    /* Focus back on the opener (its own press) leaves the toggling to it */
    toggle.focus();
    screen.getByRole('button', { name: 'Delete' }).focus();
    toggle.focus();
    expect(screen.getByRole('dialog').className).toBe('sk-popover is-anchored');
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    act(() => { vi.advanceTimersByTime(400); });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('alertdialog'));
    opener.remove();
  });

  it('without onClose it never moves focus (a hover card)', () => {
    render(<><button type="button">Mention</button><Popover label="Card"><button type="button">Open</button></Popover></>);
    const m = screen.getByRole('button', { name: 'Mention' });
    m.focus();
    cleanup();
    render(<><button type="button">Mention</button></>);
    screen.getByRole('button', { name: 'Mention' }).focus();
    render(<Popover label="Card"><button type="button">Open</button></Popover>);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Mention' }));
  });

  it('lines up with the anchor’s start or end edge with align, and floats free with anchored false', () => {
    render(<><Popover label="A" align="end">a</Popover><Popover label="B" anchored={false}>b</Popover></>);
    expect(screen.getByRole('dialog', { name: 'A' }).className).toBe('sk-popover is-anchored is-end');
    expect(screen.getByRole('dialog', { name: 'B' }).className).toBe('sk-popover');
  });
});

describe('Popover in the window', () => {
  beforeEach(() => {
    vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue([{}] as unknown as DOMRectList);
    Object.defineProperty(document.documentElement, 'clientWidth', { value: 1000, configurable: true });
    Object.defineProperty(window, 'innerHeight', { value: 768, configurable: true });
  });
  /* jsdom lays nothing out: the popover's layout box and its anchor's rectangle are given */
  function place(box: { left: number; top: number; width: number; height: number }, anchor?: { top: number; bottom: number }) {
    const own = (el: HTMLElement) => el.classList.contains('sk-popover');
    vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockImplementation(function (this: HTMLElement) { return own(this) ? box.left : 0; });
    vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function (this: HTMLElement) { return own(this) ? box.top : 0; });
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) { return own(this) ? box.width : 0; });
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) { return own(this) ? box.height : 0; });
    if (anchor) vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ left: 0, right: 0, width: 0, height: anchor.bottom - anchor.top, x: 0, y: anchor.top, ...anchor, toJSON: () => ({}) });
  }
  const pop = () => screen.getByRole('dialog', { name: 'Options' });

  it('slides back in from past the side, keeping the edge margin', () => {
    place({ left: 900, top: 100, width: 300, height: 200 });
    render(<div><Popover label="Options">x</Popover></div>);
    expect(pop().style.getPropertyValue('--popover-shift')).toBe('-208px');
    expect(pop().hasAttribute('data-side')).toBe(false);
  });

  it('opens above when it runs past the bottom and there is more room above', () => {
    place({ left: 10, top: 600, width: 200, height: 400 }, { top: 560, bottom: 596 });
    render(<div><Popover label="Options">x</Popover></div>);
    expect(pop().getAttribute('data-side')).toBe('above');
    expect(pop().style.maxHeight).toBe('');
  });

  it('keeps the room below and scrolls when that side has more', () => {
    place({ left: 10, top: 300, width: 200, height: 700 }, { top: 260, bottom: 296 });
    render(<div><Popover label="Options">x</Popover></div>);
    expect(pop().hasAttribute('data-side')).toBe(false);
    expect(pop().style.maxHeight).toBe('460px');
  });

  it('places nothing when not anchored', () => {
    place({ left: 900, top: 100, width: 300, height: 200 });
    render(<Popover label="Options" anchored={false}>x</Popover>);
    expect(pop().style.getPropertyValue('--popover-shift')).toBe('');
  });

  it('opens on the current choice, not the first control', () => {
    function Choices() {
      const [open, set] = useState(false);
      return (
        <div>
          <button type="button" onClick={() => set(true)}>Options</button>
          {open && (
            <Popover label="Options" onClose={() => set(false)}>
              <button type="button" aria-pressed="false">Two pages</button>
              <button type="button" aria-pressed="true">One page</button>
            </Popover>
          )}
        </div>
      );
    }
    render(<Choices />);
    const opener = screen.getByRole('button', { name: 'Options' });
    opener.focus();
    fireEvent.click(opener);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'One page' }));
  });
});

describe('Popover in the top layer', () => {
  const shown = vi.fn();
  beforeEach(() => {
    vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue([{}] as unknown as DOMRectList);
    Object.defineProperty(document.documentElement, 'clientWidth', { value: 1000, configurable: true });
    Object.defineProperty(document.documentElement, 'clientHeight', { value: 600, configurable: true });
    /* jsdom has no popover API: showing one is only recorded */
    shown.mockReset();
    Object.defineProperty(HTMLElement.prototype, 'showPopover', { value: shown, configurable: true });
    Object.defineProperty(HTMLElement.prototype, 'hidePopover', { value: vi.fn(), configurable: true });
  });
  afterEach(() => {
    delete (HTMLElement.prototype as Partial<HTMLElement>).showPopover;
    delete (HTMLElement.prototype as Partial<HTMLElement>).hidePopover;
  });
  /* jsdom lays nothing out: the box it hangs from and its own size are given */
  let anchor = { left: 100, top: 50, width: 200, height: 32 };
  function place(box: typeof anchor, size: { width: number; height: number }) {
    anchor = box;
    const own = (el: HTMLElement) => el.classList.contains('sk-popover');
    const wrap = (el: Element) => el instanceof HTMLElement && el.dataset.wrap !== undefined;
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) { return own(this) ? size.width : 0; });
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) { return own(this) ? size.height : 0; });
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) { return wrap(this) ? anchor.width : 0; });
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(function (this: HTMLElement) { return wrap(this) ? anchor.height : 0; });
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const r = wrap(this) ? anchor : { left: 0, top: 0, width: 0, height: 0 };
      return { ...r, x: r.left, y: r.top, right: r.left + r.width, bottom: r.top + r.height, toJSON: () => ({}) };
    });
  }
  function Anchored({ align, onClose }: { align?: 'start' | 'end'; onClose?: () => void }) {
    return (
      <div className="rail" style={{ overflow: 'auto' }}>
        <div data-wrap="" style={{ position: 'relative' }}>
          <button type="button">More</button>
          <Popover label="Options" align={align} onClose={onClose}><button type="button">Rename</button></Popover>
        </div>
      </div>
    );
  }
  const pop = () => screen.getByRole('dialog', { name: 'Options' });

  it('is drawn in the top layer, under the box it hangs from and as wide, so a scroll box it sits in never cuts it off', () => {
    place({ left: 100, top: 50, width: 200, height: 32 }, { width: 200, height: 120 });
    render(<Anchored />);
    expect(shown).toHaveBeenCalledTimes(1);
    expect(pop().getAttribute('popover')).toBe('manual');
    expect(pop().hasAttribute('data-lifted')).toBe(true);
    expect([pop().style.left, pop().style.top, pop().style.width]).toEqual(['100px', '82px', '200px']);
  });

  it('lined up with an edge, moves left off the window’s right edge, keeping the margin', () => {
    place({ left: 900, top: 50, width: 32, height: 32 }, { width: 240, height: 120 });
    render(<Anchored align="start" />);
    expect(pop().style.width).toBe('');
    expect(pop().style.left).toBe('752px');
  });

  it('opens above when there is more room there, and scrolls where neither side holds it', () => {
    place({ left: 10, top: 520, width: 32, height: 32 }, { width: 200, height: 200 });
    render(<Anchored align="end" />);
    expect(pop().getAttribute('data-side')).toBe('above');
    expect([pop().style.left, pop().style.top]).toEqual(['8px', '320px']);
    cleanup();
    place({ left: 10, top: 250, width: 32, height: 32 }, { width: 200, height: 700 });
    render(<Anchored align="start" />);
    expect(pop().hasAttribute('data-side')).toBe(false);
    expect(pop().style.maxHeight).toBe('310px');
  });

  it('stays with its box while the page or a rail scrolls, but not when its own list scrolls', () => {
    place({ left: 100, top: 50, width: 200, height: 32 }, { width: 200, height: 120 });
    const { container } = render(<Anchored />);
    anchor = { ...anchor, top: 10 };
    fireEvent.scroll(pop());
    expect(pop().style.top).toBe('82px');
    fireEvent.scroll(container.querySelector('.rail')!);
    expect(pop().style.top).toBe('42px');
    anchor = { ...anchor, top: 0 };
    fireEvent(window, new Event('resize'));
    expect(pop().style.top).toBe('32px');
  });

  it('keeps taking focus, and Escape still closes it back to what opened it', () => {
    function Open() {
      const [open, set] = useState(false);
      return (
        <div data-wrap="" style={{ position: 'relative' }}>
          <button type="button" onClick={() => set(true)}>More</button>
          <Popover open={open} label="Options" onClose={() => set(false)}><button type="button">Rename</button></Popover>
        </div>
      );
    }
    place({ left: 100, top: 50, width: 200, height: 32 }, { width: 200, height: 120 });
    render(<Open />);
    const opener = screen.getByRole('button', { name: 'More' });
    opener.focus();
    fireEvent.click(opener);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Rename' }));
    fireEvent.keyDown(screen.getByRole('button', { name: 'Rename' }), { key: 'Escape' });
    expect(document.activeElement).toBe(opener);
  });

  describe('on a phone', () => {
    beforeEach(() => vi.stubGlobal('matchMedia', (q: string) => ({ matches: q === '(max-width: 767px)', addEventListener() {}, removeEventListener() {} })));
    afterEach(() => vi.unstubAllGlobals());
    const at = (left: number, width: number) => {
      place({ left: 0, top: 50, width: 32, height: 32 }, { width, height: 120 });
      vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(390);
      vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockReturnValue(left);
    };

    it('slides back inside the window from either side, where its CSS puts it', () => {
      at(-60, 240);
      render(<Anchored align="end" />);
      expect(pop().hasAttribute('data-lifted')).toBe(false);
      expect(pop().style.getPropertyValue('--popover-shift')).toBe('68px');
      cleanup();
      at(200, 240);
      render(<Anchored align="start" />);
      expect(pop().style.getPropertyValue('--popover-shift')).toBe('-58px');
    });

    it('leaves one drawn as a sheet alone', () => {
      at(-60, 240);
      const styles = window.getComputedStyle;
      vi.spyOn(window, 'getComputedStyle').mockImplementation((el, p) => {
        const s = styles.call(window, el, p);
        return el.classList.contains('sk-popover') ? Object.assign(Object.create(s), { position: 'fixed', getPropertyValue: (n: string) => (n === 'position' ? 'fixed' : s.getPropertyValue(n)) }) : s;
      });
      render(<Anchored align="end" />);
      expect(pop().style.getPropertyValue('--popover-shift')).toBe('');
    });
  });

  it('stays in the page on a browser with no top layer', () => {
    delete (HTMLElement.prototype as Partial<HTMLElement>).showPopover;
    place({ left: 100, top: 50, width: 200, height: 32 }, { width: 200, height: 120 });
    render(<Anchored />);
    expect(pop().hasAttribute('popover')).toBe(false);
    expect(pop().style.left).toBe('');
  });
});
