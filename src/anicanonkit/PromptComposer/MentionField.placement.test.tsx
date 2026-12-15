import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PromptComposer } from './PromptComposer';

afterEach(cleanup);

const mentions = { cast: Array.from({ length: 20 }, (_, i) => ({ id: 'c' + i, name: 'Member ' + i })) };
const at = (top: number, left: number) => ({ top, bottom: top + 20, left, right: left + 8, width: 8, height: 20, x: left, y: top, toJSON() {} }) as DOMRect;

/** jsdom has no layout: the @ sits where `caret` says, the list wants `tall` px, and the popover API is stubbed. */
async function withLayout(caret: { rect: DOMRect }, tall: number, run: () => Promise<void>) {
  const proto = HTMLElement.prototype as unknown as { showPopover?: () => void };
  const had = proto.showPopover, matches = Element.prototype.matches, rect = Range.prototype.getBoundingClientRect;
  const height = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight');
  const open = new WeakSet<Element>();
  proto.showPopover = function (this: HTMLElement) { open.add(this); };
  Element.prototype.matches = function (this: Element, s: string) { return s === ':popover-open' ? open.has(this) : matches.call(this, s); };
  Range.prototype.getBoundingClientRect = () => caret.rect;
  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { configurable: true, get(this: HTMLElement) { return this.classList.contains('sk-composer__menu') ? tall : 0; } });
  try { await run(); } finally {
    proto.showPopover = had; Element.prototype.matches = matches; Range.prototype.getBoundingClientRect = rect;
    if (height) Object.defineProperty(HTMLElement.prototype, 'offsetHeight', height);
  }
}

/* A value given to a field being written in keeps the caret at its end, which opens the list */
async function typeAt(variant?: 'plain') {
  const { rerender } = render(<PromptComposer variant={variant} onChange={() => undefined} promptLabel="Take prompt" mentions={mentions} value="" />);
  act(() => screen.getByRole('textbox', { name: 'Take prompt' }).focus());
  rerender(<PromptComposer variant={variant} onChange={() => undefined} promptLabel="Take prompt" mentions={mentions} value="Meet @" />);
  await act(async () => undefined);
  return document.querySelector('.sk-composer__menu') as HTMLElement;
}

describe('PromptComposer @ list placement', () => {
  it('opens in the top layer, fixed, above the line when the whole list fits there, so a scrolling column cannot cut it off', async () => {
    await withLayout({ rect: at(500, 300) }, 200, async () => {
      const menu = await typeAt();
      expect(menu.getAttribute('popover')).toBe('manual');
      expect(menu.matches(':popover-open')).toBe(true);
      expect(menu.classList.contains('is-below')).toBe(false);
      expect(menu.style.bottom).toBe(window.innerHeight - 500 + 'px');
      expect(menu.style.top).toBe('');
    });
  });

  it('with no room above for the whole list, opens on the side with more room and caps itself to it', async () => {
    const h = window.innerHeight;
    await withLayout({ rect: at(100, 40) }, h * 2, async () => {
      const menu = await typeAt();
      expect(menu.classList.contains('is-below')).toBe(true);
      expect(menu.style.top).toBe('120px');
      expect(menu.style.maxHeight).toBe(h - 120 + 'px');
    });
  });

  it('is placed again when a column scrolls', async () => {
    const caret = { rect: at(500, 40) };
    await withLayout(caret, 200, async () => {
      const menu = await typeAt();
      const first = menu.style.bottom;
      caret.rect = at(400, 40);
      act(() => { window.dispatchEvent(new Event('scroll')); });
      expect(menu.style.bottom).not.toBe(first);
      expect(menu.style.bottom).toBe(window.innerHeight - 400 + 'px');
    });
  });

  it('variant="plain": opens under the field and as wide as it, and above it only when there is more room there', async () => {
    const frame = (top: number) => vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      return (this.classList.contains('sk-composer') ? { ...at(top, 24), bottom: top + 80, right: 312, width: 288, height: 80 } : { ...at(0, 0), width: 0, height: 0 }) as DOMRect;
    });
    const h = window.innerHeight;
    frame(300);
    await withLayout({ rect: at(340, 200) }, 200, async () => {
      const menu = await typeAt('plain');
      expect(menu.classList.contains('is-below')).toBe(true);
      expect([menu.style.left, menu.style.top, menu.style.width]).toEqual(['24px', '380px', '288px']);
    });
    cleanup();
    frame(h - 120);
    await withLayout({ rect: at(h - 100, 200) }, 200, async () => {
      const menu = await typeAt('plain');
      expect(menu.classList.contains('is-below')).toBe(false);
      expect(menu.style.bottom).toBe('120px');
    });
    vi.restoreAllMocks();
  });
});
