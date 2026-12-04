import { readFileSync } from 'node:fs';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Sheet } from './Sheet';

beforeEach(() => {
  /* jsdom lays nothing out and has no window focus: every control counts as shown, and the page as the one the person is in */
  vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue([{}] as unknown as DOMRectList);
  vi.spyOn(document, 'hasFocus').mockReturnValue(true);
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

const css = readFileSync('src/ui/Sheet/Sheet.css', 'utf8');

function Audio({ onClose = () => {} }: { onClose?: () => void }) {
  const [audio, setAudio] = useState('English');
  return (
    <Sheet open title="Audio and subtitles" onClose={onClose}>
      <Sheet.Group title="Audio">
        {['Japanese', 'English'].map((x) => <Sheet.Option key={x} selected={audio === x} onSelect={() => setAudio(x)}>{x}</Sheet.Option>)}
      </Sheet.Group>
    </Sheet>
  );
}

describe('Sheet', () => {
  it('is a modal dialog named by its title, and draws nothing while closed', () => {
    const { rerender } = render(<Sheet open={false} title="Audio">x</Sheet>);
    expect(screen.queryByRole('dialog')).toBeNull();
    rerender(<Sheet open title="Audio">x</Sheet>);
    const d = screen.getByRole('dialog', { name: 'Audio' });
    expect(d.getAttribute('aria-modal')).toBe('true');
  });

  it('starts focus on the chosen option, and each option is a toggle with its check hidden', () => {
    render(<Audio />);
    const chosen = screen.getByRole('button', { name: 'English', pressed: true });
    expect(document.activeElement).toBe(chosen);
    expect(screen.getByRole('button', { name: 'Japanese', pressed: false })).toBeTruthy();
    expect(screen.getByRole('group', { name: 'Audio' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Japanese' }));
    expect(screen.getByRole('button', { name: 'Japanese', pressed: true })).toBeTruthy();
  });

  it('with no chosen option, starts focus on a selected chip', () => {
    render(
      <Sheet open title="Outfit for Kiko">
        <button type="button" aria-pressed="false">casual</button>
        <button type="button" aria-pressed="true">transformed</button>
      </Sheet>,
    );
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'transformed' }));
  });

  it('closes on Done, on the scrim, and on Escape', () => {
    const onClose = vi.fn();
    render(<Audio onClose={onClose} />);
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    fireEvent.click(document.querySelector('.sk-sheet-scrim')!);
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it('drops Done with doneLabel null, and names it with doneLabel', () => {
    const { rerender } = render(<Sheet open title="Sé station" doneLabel={null}>x</Sheet>);
    expect(screen.queryByRole('button', { name: 'Done' })).toBeNull();
    rerender(<Sheet open title="Sé station" doneLabel="Close">x</Sheet>);
    expect(screen.getByRole('button', { name: 'Close' })).toBeTruthy();
  });

  it('sits on the screen, not the page', () => {
    expect(css).toMatch(/\.sk-sheet\{[^}]*position:fixed/);
  });
  it('its groups sit in a body that scrolls between the handle and Done', () => {
    render(<Audio />);
    const sheet = screen.getByRole('dialog', { name: 'Audio and subtitles' });
    expect([...sheet.children].map((c) => c.className)).toEqual(['sk-sheet__handle', 'sk-sheet__body', 'sk-sheet__done']);
    expect(sheet.querySelector('.sk-sheet__body > [role="group"]')).not.toBeNull();
    expect(css).toContain('.sk-sheet__body{flex:1 1 auto;min-height:0;overflow-y:auto');
  });
});

describe('Sheet, dragged', () => {
  let now = 0;
  beforeEach(() => {
    now = 1_000_000;
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    /* A sheet 400 tall: a quarter of it is 100 */
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(400);
  });
  const touch = (el: Element, type: 'touchStart' | 'touchMove' | 'touchEnd', y: number) =>
    fireEvent[type](el, type === 'touchEnd' ? { touches: [] } : { touches: [{ clientY: y }] });
  /* A drag from y 100 down through the given points, each 20 ms on, past the first half second of rising */
  function drag(from: Element, ...ys: number[]) {
    now += 600;
    touch(from, 'touchStart', 100);
    for (const y of ys) {
      now += 20;
      touch(from, 'touchMove', y);
    }
    touch(from, 'touchEnd', 0);
  }

  it('closes past a quarter of its height, following the finger on the way, and lightens the scrim with it', () => {
    const onClose = vi.fn();
    render(<Audio onClose={onClose} />);
    const sheet = screen.getByRole('dialog');
    now += 600;
    touch(sheet, 'touchStart', 100);
    now += 400;
    touch(sheet, 'touchMove', 180);
    expect(sheet.style.transform).toBe('translateY(80px)');
    expect((document.querySelector('.sk-sheet-scrim') as HTMLElement).style.opacity).toBe('0.8');
    expect(sheet.hasAttribute('data-dragging')).toBe(true);
    now += 400;
    touch(sheet, 'touchMove', 210);
    touch(sheet, 'touchEnd', 0);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes on a quick flick down, short of a quarter', () => {
    const onClose = vi.fn();
    render(<Audio onClose={onClose} />);
    drag(screen.getByRole('dialog'), 120, 150);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('springs back when let go short and slow, or while moving back up', () => {
    const onClose = vi.fn();
    render(<Audio onClose={onClose} />);
    const sheet = screen.getByRole('dialog');
    now += 600;
    touch(sheet, 'touchStart', 100);
    now += 1000;
    touch(sheet, 'touchMove', 150);
    touch(sheet, 'touchEnd', 0);
    drag(sheet, 300, 280);
    expect(onClose).not.toHaveBeenCalled();
    expect(sheet.style.transform).toBe('');
  });

  it('resists a pull up, moving less than the finger', () => {
    render(<Audio />);
    const sheet = screen.getByRole('dialog');
    now += 600;
    touch(sheet, 'touchStart', 300);
    now += 20;
    touch(sheet, 'touchMove', 100);
    const moved = Number(/translateY\((-?[\d.]+)px\)/.exec(sheet.style.transform)![1]);
    expect(moved).toBeLessThan(0);
    expect(moved).toBeGreaterThan(-60);
  });

  it('never starts in its first half second, from a field, or from anything marked data-sk-no-drag', () => {
    const onClose = vi.fn();
    render(
      <Sheet open title="Note" onClose={onClose}>
        <input aria-label="Note" />
        <div data-sk-no-drag>scrubber</div>
      </Sheet>,
    );
    const sheet = screen.getByRole('dialog');
    touch(sheet, 'touchStart', 100);
    now += 20;
    touch(sheet, 'touchMove', 300);
    touch(sheet, 'touchEnd', 0);
    drag(screen.getByRole('textbox', { name: 'Note' }), 300);
    drag(screen.getByText('scrubber'), 300);
    expect(onClose).not.toHaveBeenCalled();
    expect(sheet.style.transform).toBe('');
  });

  it('with a mouse, drags only by the handle', () => {
    /* jsdom has no PointerEvent: a MouseEvent that carries its pointerType */
    class Pointer extends MouseEvent {
      pointerType: string;
      constructor(type: string, init: PointerEventInit = {}) {
        super(type, init);
        this.pointerType = init.pointerType ?? 'mouse';
      }
    }
    vi.stubGlobal('PointerEvent', Pointer);
    const onClose = vi.fn();
    render(<Audio onClose={onClose} />);
    const sheet = screen.getByRole('dialog');
    now += 600;
    fireEvent.pointerDown(screen.getByRole('button', { name: 'English' }), { pointerType: 'mouse', button: 0, clientY: 100 });
    fireEvent.pointerMove(window, { clientY: 300 });
    fireEvent.pointerUp(window);
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.pointerDown(sheet.querySelector('.sk-sheet__handle')!, { pointerType: 'mouse', button: 0, clientY: 100 });
    now += 20;
    fireEvent.pointerMove(window, { clientY: 300 });
    fireEvent.pointerUp(window);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('while not closable, resists a drag down and springs back, and the scrim and Escape leave it open; Done still closes', () => {
    const onClose = vi.fn();
    render(<Sheet open closable={false} title="Note" onClose={onClose}>x</Sheet>);
    const sheet = screen.getByRole('dialog');
    now += 600;
    touch(sheet, 'touchStart', 100);
    now += 20;
    touch(sheet, 'touchMove', 300);
    const moved = Number(/translateY\(([\d.]+)px\)/.exec(sheet.style.transform)![1]);
    expect(moved).toBeGreaterThan(0);
    expect(moved).toBeLessThan(60);
    touch(sheet, 'touchEnd', 0);
    fireEvent.click(document.querySelector('.sk-sheet-scrim')!);
    fireEvent.keyDown(sheet, { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('reads its resistance from sheet-drag-resistance, and lets the body pan while the sheet takes the rest', () => {
    expect(css).toContain('--sheet-drag-resistance:8');
    expect(css).toContain('.sk-sheet{touch-action:none}.sk-sheet__body{touch-action:pan-y}');
  });
});
