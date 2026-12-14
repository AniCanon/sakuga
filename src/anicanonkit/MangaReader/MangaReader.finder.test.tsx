import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { MangaReader, type MangaReaderProps } from './MangaReader';

/* jsdom lays nothing out and has no PointerEvent: the reader is told it is 1280 × 800 and its slider 100 px wide */
let calm = false;
beforeAll(() => {
  class PointerEventLike extends MouseEvent {
    pointerId: number;
    constructor(type: string, init: PointerEventInit = {}) { super(type, init); this.pointerId = init.pointerId ?? 0; }
  }
  if (!('PointerEvent' in window)) Object.assign(window, { PointerEvent: PointerEventLike });
});
beforeEach(() => {
  calm = false;
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'Date'] });
  vi.stubGlobal('ResizeObserver', class {
    constructor(private cb: () => void) {}
    observe() { this.cb(); }
    disconnect() {}
  });
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: calm && q.includes('reduced-motion'), addEventListener() {}, removeEventListener() {} }));
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(1280);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(800);
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 100, height: 28, right: 100, bottom: 28, x: 0, y: 0, toJSON: () => ({}) });
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

const pages = Array.from({ length: 11 }, (_, k) => ({ image: `/page-${k}.jpg`, ratio: 2048 / 1448 }));
const issue: MangaReaderProps = { title: 'The Winter', series: 'Bad Memories', pages, total: 10, compact: false, end: <p>Thanks for reading</p> };
const region = () => screen.getByRole('region', { name: 'The Winter, reader' });
const slider = () => screen.getByRole('slider', { name: 'Page' });
const pagesButton = () => screen.getByRole('button', { name: 'Pages' });
const row = () => document.querySelector('.sk-reader__row') as HTMLElement;
const opened = () => row().getAttribute('aria-hidden') !== 'true';
const run = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
const read = (props: Partial<MangaReaderProps> = {}) => { const onPage = vi.fn(); render(<MangaReader {...issue} onPage={onPage} {...props} />); return onPage; };
/* A drag on the slider, from one percent of it to another */
const drag = (from: number, to: number) => {
  fireEvent.pointerDown(slider(), { clientX: from, pointerId: 1 });
  fireEvent.pointerMove(slider(), { clientX: to, pointerId: 1 });
};

describe('finding a page', () => {
  it('says where you are: a slider named "Page" that reads the place, beside the same words', () => {
    read({ defaultPage: 3 });
    expect(slider().getAttribute('aria-valuetext')).toBe('3–4 of 10');
    expect(slider().getAttribute('aria-valuenow')).toBe('3');
    expect(slider().getAttribute('aria-valuemax')).toBe('11');
    expect(document.querySelector('.sk-reader__count')!.textContent).toBe('3–4 of 10');
    fireEvent.keyDown(region(), { key: 'Home' });
    run(300);
    expect(slider().getAttribute('aria-valuetext')).toBe('Cover');
  });

  it('Pages opens the row and closes it again', () => {
    const onPagesOpen = vi.fn();
    read({ defaultPage: 3, onPagesOpen });
    expect(opened()).toBe(false);
    fireEvent.click(pagesButton());
    run(700);
    expect(opened()).toBe(true);
    expect(pagesButton().getAttribute('aria-pressed')).toBe('true');
    expect(within(row()).getByRole('button', { name: 'Go to pages 3–4' }).getAttribute('aria-current')).toBe('page');
    fireEvent.click(pagesButton());
    run(300);
    expect(opened()).toBe(false);
    expect(onPagesOpen.mock.calls).toEqual([[true], [false]]);
  });

  for (const still of [false, true]) {
    it(`a drag of the slider opens the row at once, and one page once it's let go${still ? ', under reduced motion' : ''}`, () => {
      calm = still;
      const onPage = read({ defaultPage: 1 });
      drag(9, 62);
      run(500);
      expect(opened()).toBe(true);
      expect(onPage).not.toHaveBeenCalled();
      expect(slider().getAttribute('aria-valuetext')).toBe('7–8 of 10');
      expect(screen.getByRole('group', { name: 'Page 1, Page 2' })).toBeTruthy();
      fireEvent.pointerUp(slider(), { pointerId: 1 });
      run(300);
      expect(onPage.mock.calls).toEqual([[7]]);
      expect(screen.getByRole('group', { name: 'Page 7, Page 8' })).toBeTruthy();
      expect(opened()).toBe(true);
    });
  }

  it('right to left, the slider fills from the right', () => {
    const onPage = read({ defaultPage: 1, defaultDirection: 'rtl' });
    drag(91, 38);
    fireEvent.pointerUp(slider(), { pointerId: 1 });
    run(300);
    expect(onPage.mock.calls).toEqual([[7]]);
  });

  it('a drag the browser takes back opens nothing', () => {
    const onPage = read({ defaultPage: 1 });
    drag(9, 62);
    fireEvent.pointerCancel(slider(), { pointerId: 1 });
    run(300);
    expect(onPage).not.toHaveBeenCalled();
    expect(slider().getAttribute('aria-valuetext')).toBe('1–2 of 10');
  });

  it('a press on a page opens it and puts the row away; on the open page it only puts it away', () => {
    const onPage = read({ defaultPage: 3 });
    fireEvent.click(pagesButton());
    run(700);
    fireEvent.click(within(row()).getByRole('button', { name: 'Go to pages 5–6' }), { detail: 1 });
    run(300);
    expect(onPage.mock.calls).toEqual([[5]]);
    expect(opened()).toBe(false);
    fireEvent.click(pagesButton());
    run(700);
    fireEvent.click(within(row()).getByRole('button', { name: 'Go to pages 5–6' }), { detail: 1 });
    run(300);
    expect(onPage).toHaveBeenCalledTimes(1);
    expect(opened()).toBe(false);
  });

  it('a drag of the row moves it and never counts as a press; the next key press does', () => {
    const onPage = read({ defaultPage: 3 });
    fireEvent.click(pagesButton());
    run(700);
    const room = document.querySelector('.sk-reader__rowroom')!, leaf = () => within(row()).getByRole('button', { name: 'Go to pages 5–6' });
    fireEvent.pointerDown(room, { clientX: 600, pointerId: 1 });
    fireEvent.pointerMove(room, { clientX: 440, pointerId: 1 });
    run(200);
    fireEvent.pointerUp(room, { clientX: 440, pointerId: 1 });
    fireEvent.click(leaf(), { detail: 1 });
    run(400);
    expect(opened()).toBe(true);
    expect(onPage).toHaveBeenCalledTimes(1);
    fireEvent.click(within(row()).getByRole('button', { name: 'Go to the end' }), { detail: 0 });
    run(400);
    expect(onPage).toHaveBeenLastCalledWith(11);
    expect(opened()).toBe(false);
  });

  it('the wheel moves the row and opens one page once it rests', () => {
    const onPage = read({ defaultPage: 1 });
    fireEvent.click(pagesButton());
    run(700);
    for (let i = 0; i < 4; i++) fireEvent.wheel(row(), { deltaY: 60 });
    run(100);
    expect(onPage).not.toHaveBeenCalled();
    run(400);
    expect(onPage).toHaveBeenCalledTimes(1);
  });

  it('on the slider Up and Down are one step and Page Up and Page Down five; Left and Right turn the way the pages lie', () => {
    const onPage = read({ defaultPage: 1, spread: false, defaultDirection: 'rtl' });
    const press = (key: string) => { fireEvent.keyDown(slider(), { key }); run(300); return onPage.mock.lastCall![0]; };
    expect(press('ArrowUp')).toBe(2);
    expect(press('PageUp')).toBe(7);
    expect(press('ArrowDown')).toBe(6);
    expect(press('PageDown')).toBe(1);
    expect(press('ArrowLeft')).toBe(2);
    expect(press('ArrowRight')).toBe(1);
  });

  it('opened by a key, the row takes focus to the open page, keeps it as the pages turn, and gives it back', () => {
    const onClose = vi.fn();
    read({ defaultPage: 3, onClose });
    pagesButton().focus();
    fireEvent.click(pagesButton(), { detail: 0 });
    run(700);
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Go to pages 3–4');
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' });
    run(300);
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Go to pages 5–6');
    expect(row().querySelectorAll('[tabindex="0"]')).toHaveLength(1);
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    run(300);
    expect(opened()).toBe(false);
    expect(document.activeElement).toBe(pagesButton());
    expect(onClose).not.toHaveBeenCalled();
  });

  it('Escape puts away the row, then the zoom, then the reader', () => {
    const onClose = vi.fn(), onZoom = vi.fn();
    read({ defaultPage: 3, onClose, onZoom });
    fireEvent.keyDown(region(), { key: '+' });
    fireEvent.click(pagesButton(), { detail: 1 });
    run(700);
    fireEvent.keyDown(region(), { key: 'Escape' });
    run(300);
    expect(opened()).toBe(false);
    expect(onZoom).toHaveBeenLastCalledWith(expect.objectContaining({ scale: 1.5 }));
    fireEvent.keyDown(region(), { key: 'Escape' });
    expect(onZoom).toHaveBeenLastCalledWith(expect.objectContaining({ scale: 1 }));
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.keyDown(region(), { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('the bar stays while the row is open, and leaves once it is put away', () => {
    read({ defaultPage: 3 });
    fireEvent.click(pagesButton(), { detail: 1 });
    run(4000);
    expect(region().classList.contains('is-bare')).toBe(false);
    fireEvent.click(pagesButton(), { detail: 1 });
    run(4000);
    expect(region().classList.contains('is-bare')).toBe(true);
  });

  it('a press on the page puts the row away and turns nothing; on a phone the bars go with it', () => {
    const onPage = read({ defaultPage: 3, compact: true, spread: false });
    fireEvent.click(pagesButton());
    run(700);
    const stage = document.querySelector('.sk-reader__stage')!;
    fireEvent.pointerDown(stage, { clientX: 95, clientY: 10 });
    fireEvent.pointerUp(stage, { clientX: 95, clientY: 10 });
    run(300);
    expect(opened()).toBe(false);
    expect(region().classList.contains('is-bare')).toBe(true);
    expect(onPage).not.toHaveBeenCalled();
  });

  it('an app can hold the row open or shut', () => {
    const onPagesOpen = vi.fn();
    read({ defaultPage: 3, pagesOpen: true, onPagesOpen });
    expect(opened()).toBe(true);
    fireEvent.click(pagesButton());
    run(300);
    expect(onPagesOpen).toHaveBeenLastCalledWith(false);
    expect(opened()).toBe(true);
  });

  it('a page whose picture fails is a plain tile with its number', () => {
    read({ defaultPage: 3, pages: pages.map((p, k) => (k === 5 ? { ...p, failed: {} } : p)) });
    fireEvent.click(pagesButton());
    run(700);
    const tile = within(row()).getByRole('button', { name: 'Go to pages 5–6' });
    expect(tile.querySelectorAll('img')).toHaveLength(1);
    expect(tile.textContent).toBe('5–6');
    fireEvent.error(tile.querySelector('img')!);
    expect(tile.querySelectorAll('img')).toHaveLength(0);
  });

  it('an issue of one page has a slider with nowhere to go', () => {
    const onPage = read({ pages: pages.slice(0, 1), total: 1, end: undefined });
    drag(10, 90);
    fireEvent.pointerUp(slider(), { pointerId: 1 });
    run(300);
    expect(onPage).not.toHaveBeenCalled();
    expect(slider().getAttribute('aria-valuetext')).toBe('Cover');
  });
});
