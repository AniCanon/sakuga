import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { liveRegion } from '../../internal/live';
import { MangaReader } from './MangaReader';

/* jsdom has no PointerEvent: a mouse event with an id stands in, so a press carries where it was */
beforeAll(() => {
  class PointerEventLike extends MouseEvent {
    pointerId: number;
    constructor(type: string, init: PointerEventInit = {}) { super(type, init); this.pointerId = init.pointerId ?? 0; }
  }
  if (!('PointerEvent' in window)) Object.assign(window, { PointerEvent: PointerEventLike });
});
/* jsdom has no Element.scrollBy: a filled width scrolls the stage */
beforeEach(() => { Element.prototype.scrollBy = () => {}; vi.useFakeTimers(); });
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

const pages = Array.from({ length: 6 }, (_, k) => ({ image: `/page-${k}.jpg`, alt: k === 0 ? 'The Winter, cover' : undefined }));
const issue = { title: 'The Winter', meta: 'Issue 1', series: 'Bad Memories', pages, total: 5 };
const region = () => screen.getByRole('region', { name: 'The Winter, reader' });
const spread = () => document.querySelector('.sk-reader__spread') as HTMLElement;

describe('MangaReader on a desk', () => {
  it('says the cover with a plural count', () => {
    render(<MangaReader {...issue} total={1} compact={false} spread defaultPage={1} />);
    fireEvent.keyDown(region(), { key: 'Home' });
    act(() => { vi.advanceTimersByTime(500); });
    expect(liveRegion()!.textContent).toBe('Cover · 1 page');
  });

  it('opens Reading options from the bar: pages, page size and direction, focus on the current choice', () => {
    render(<MangaReader {...issue} compact={false} defaultPage={1} />);
    const btn = screen.getByRole('button', { name: 'Reading options' });
    expect(btn.getAttribute('aria-expanded')).toBe('false');
    btn.focus();
    fireEvent.click(btn);
    const dialog = screen.getByRole('dialog', { name: 'Reading options' });
    expect(btn.getAttribute('aria-expanded')).toBe('true');
    expect(Array.from(dialog.querySelectorAll('[role="radiogroup"]')).map((g) => g.getAttribute('aria-label'))).toEqual(['Pages', 'Page size', 'Reading direction']);
    expect(document.activeElement?.textContent).toBe('Two pages');
    fireEvent.keyDown(dialog, { key: 'Escape' });
    act(() => { vi.advanceTimersByTime(500); });
    expect(screen.queryByRole('dialog', { name: 'Reading options' })).toBeNull();
    expect(document.activeElement).toBe(btn);
  });

  it('shows one page when picked, stays open, and hands it to onLayout', () => {
    const onLayout = vi.fn();
    render(<MangaReader {...issue} compact={false} defaultPage={1} onLayout={onLayout} />);
    expect(screen.getByRole('group', { name: 'Page 1, Page 2' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Reading options' }));
    fireEvent.click(screen.getByRole('radio', { name: 'One page' }));
    expect(screen.getByRole('dialog', { name: 'Reading options' })).toBeTruthy();
    expect(onLayout).toHaveBeenCalledWith('one');
    expect(screen.getByRole('group', { name: 'Page 1' })).toBeTruthy();
  });

  it('fills the width, two pages still two; Space reads down and turns at the bottom', () => {
    const onFit = vi.fn(), onPage = vi.fn();
    render(<MangaReader {...issue} compact={false} defaultPage={1} onFit={onFit} onPage={onPage} />);
    fireEvent.click(screen.getByRole('button', { name: 'Reading options' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Fill the width' }));
    expect(onFit).toHaveBeenCalledWith('width');
    expect(region().classList.contains('is-fill')).toBe(true);
    expect(screen.getByRole('group', { name: 'Page 1, Page 2' })).toBeTruthy();
    const stage = document.querySelector('.sk-reader__stage') as HTMLElement;
    Object.defineProperties(stage, { clientHeight: { value: 500, configurable: true }, scrollHeight: { value: 1500, configurable: true } });
    const by = vi.spyOn(stage, 'scrollBy');
    fireEvent.keyDown(region(), { key: ' ' });
    expect(by).toHaveBeenLastCalledWith({ top: 400 });
    fireEvent.keyDown(region(), { key: 'ArrowUp' });
    expect(by).toHaveBeenLastCalledWith({ top: -400 });
    stage.scrollTop = 1000;
    fireEvent.keyDown(region(), { key: ' ' });
    expect(onPage).toHaveBeenLastCalledWith(3);
  });

  it('keeps the keys when the focused control leaves with its page: End, then the end page, then back', () => {
    const onPage = vi.fn();
    const moving = pages.map((p, k) => (k === 1 ? { ...p, failed: { onRetry: () => undefined } } : p));
    render(<MangaReader {...issue} pages={moving} end={<p>The end</p>} compact={false} spread={false} defaultPage={1} onPage={onPage} />);
    const control = screen.getByRole('button', { name: 'Try again' });
    act(() => control.focus());
    fireEvent.keyDown(control, { key: 'End' });
    expect(document.activeElement).toBe(region());
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' });
    expect(onPage).toHaveBeenLastCalledWith(6);
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowLeft' });
    expect(onPage).toHaveBeenLastCalledWith(5);
  });

  it('keeps the keys after Whole page, which leaves as it is pressed', () => {
    const onPage = vi.fn();
    render(<MangaReader {...issue} compact={false} spread={false} defaultPage={1} onPage={onPage} />);
    fireEvent.keyDown(region(), { key: '+' });
    const whole = screen.getByRole('button', { name: 'Whole page' });
    act(() => whole.focus());
    fireEvent.click(whole);
    expect(document.activeElement).toBe(region());
  });

  it('takes no focus when a page turns with focus elsewhere', () => {
    const { rerender } = render(<><button type="button">Outside</button><MangaReader {...issue} compact={false} spread={false} page={1} /></>);
    const outside = screen.getByRole('button', { name: 'Outside' });
    outside.focus();
    rerender(<><button type="button">Outside</button><MangaReader {...issue} compact={false} spread={false} page={3} /></>);
    expect(document.activeElement).toBe(outside);
  });

  it('looks closer with + and steps back with -, 0 and Escape; the level is said once it settles', () => {
    const onZoom = vi.fn(), onClose = vi.fn();
    render(<MangaReader {...issue} compact={false} spread defaultPage={1} onZoom={onZoom} onClose={onClose} />);
    fireEvent.keyDown(region(), { key: '+' });
    expect(onZoom).toHaveBeenLastCalledWith({ scale: 1.5, x: 0.5, y: 0.5 });
    expect(region().classList.contains('is-zoomed')).toBe(true);
    expect(spread().style.transform).toBe('scale(1.5) translate(0%, 0%)');
    expect(screen.getByText('1.5×')).toBeTruthy();
    fireEvent.keyDown(region(), { key: '=' });
    expect(onZoom).toHaveBeenLastCalledWith({ scale: 2, x: 0.5, y: 0.5 });
    act(() => { vi.advanceTimersByTime(500); });
    expect(liveRegion()!.textContent).toBe('Zoomed in 2×');
    fireEvent.keyDown(region(), { key: '-' });
    expect(onZoom).toHaveBeenLastCalledWith({ scale: 1.5, x: 0.5, y: 0.5 });
    fireEvent.keyDown(region(), { key: 'Escape' });
    expect(onZoom).toHaveBeenLastCalledWith({ scale: 1, x: 0.5, y: 0.5 });
    expect(onClose).not.toHaveBeenCalled();
    expect(region().classList.contains('is-zoomed')).toBe(false);
    fireEvent.keyDown(region(), { key: '+' });
    fireEvent.keyDown(region(), { key: '0' });
    expect(onZoom).toHaveBeenLastCalledWith({ scale: 1, x: 0.5, y: 0.5 });
  });

  it('a double-click looks closer at that point, a pill goes back to the whole page, and a turn leaves the zoom', () => {
    const onZoom = vi.fn();
    render(<MangaReader {...issue} compact={false} spread defaultPage={1} onZoom={onZoom} />);
    vi.spyOn(spread(), 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 1000, height: 700, right: 1000, bottom: 700, x: 0, y: 0, toJSON: () => ({}) });
    fireEvent.doubleClick(document.querySelector('.sk-reader__stage')!, { clientX: 900, clientY: 350 });
    expect(onZoom).toHaveBeenLastCalledWith({ scale: 2, x: 0.7, y: 0.5 });
    fireEvent.click(screen.getByRole('button', { name: 'Whole page' }));
    expect(onZoom).toHaveBeenLastCalledWith({ scale: 1, x: 0.5, y: 0.5 });
    fireEvent.keyDown(region(), { key: '+' });
    fireEvent.keyDown(region(), { key: 'ArrowRight' });
    expect(onZoom).toHaveBeenLastCalledWith({ scale: 1, x: 0.5, y: 0.5 });
  });

  it('lets its controls go after 2.5 s still, and brings them back on a move', () => {
    render(<MangaReader {...issue} compact={false} spread />);
    fireEvent.pointerMove(region());
    act(() => { vi.advanceTimersByTime(2600); });
    expect(region().classList.contains('is-bare')).toBe(true);
    fireEvent.pointerMove(region());
    expect(region().classList.contains('is-bare')).toBe(false);
  });

  it('lets its controls go when opened and left alone', () => {
    render(<MangaReader {...issue} compact={false} spread />);
    expect(region().classList.contains('is-bare')).toBe(false);
    act(() => { vi.advanceTimersByTime(2600); });
    expect(region().classList.contains('is-bare')).toBe(true);
  });

  it('a drag pans a zoomed page and never turns it; a pinch zooms at the pointer', () => {
    const onZoom = vi.fn(), onPage = vi.fn();
    render(<MangaReader {...issue} compact={false} spread defaultPage={1} onZoom={onZoom} onPage={onPage} />);
    vi.spyOn(spread(), 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 1000, height: 700, right: 1000, bottom: 700, x: 0, y: 0, toJSON: () => ({}) });
    const stage = document.querySelector('.sk-reader__stage') as HTMLElement;
    fireEvent.keyDown(region(), { key: '=' });
    fireEvent.keyDown(region(), { key: '=' });
    fireEvent.pointerDown(stage, { clientX: 500, clientY: 350, pointerId: 1 });
    fireEvent.pointerMove(stage, { clientX: 400, clientY: 280, pointerId: 1 });
    expect(onZoom).toHaveBeenLastCalledWith({ scale: 2, x: 0.6, y: 0.6 });
    expect(region().classList.contains('is-panning')).toBe(true);
    fireEvent.pointerUp(stage, { clientX: 100, clientY: 280, pointerId: 1 });
    expect(region().classList.contains('is-panning')).toBe(false);
    expect(onPage).not.toHaveBeenCalled();
    fireEvent.wheel(stage, { deltaY: 100 });
    expect(onZoom).toHaveBeenLastCalledWith({ scale: 2, x: 0.6, y: 0.6 });
    fireEvent.wheel(stage, { deltaY: -100, ctrlKey: true, clientX: 500, clientY: 350 });
    expect(onZoom.mock.lastCall![0].scale).toBe(4);
  });

  it('keeps its bar while a key’s focus is in it; focus a press left there lets it go', () => {
    render(<MangaReader {...issue} compact={false} spread />);
    const slider = screen.getByRole('slider', { name: 'Page' });
    slider.focus();
    const matches = vi.spyOn(slider, 'matches').mockImplementation((q) => q === ':focus-visible');
    fireEvent.keyDown(slider, { key: 'Shift' });
    act(() => { vi.advanceTimersByTime(3000); });
    expect(region().classList.contains('is-bare')).toBe(false);
    matches.mockImplementation(() => false);
    fireEvent.pointerMove(region());
    act(() => { vi.advanceTimersByTime(3000); });
    expect(region().classList.contains('is-bare')).toBe(true);
  });

  it('Space on a button presses the button, never reads down', () => {
    render(<MangaReader {...issue} compact={false} defaultPage={1} defaultFit="width" />);
    const by = vi.spyOn(document.querySelector('.sk-reader__stage')!, 'scrollBy');
    fireEvent.keyDown(screen.getByRole('button', { name: 'Pages' }), { key: ' ' });
    expect(by).not.toHaveBeenCalled();
  });

  it('keeps its controls while Reading options is open', () => {
    render(<MangaReader {...issue} compact={false} spread />);
    fireEvent.click(screen.getByRole('button', { name: 'Reading options' }));
    act(() => { vi.advanceTimersByTime(3000); });
    expect(region().classList.contains('is-bare')).toBe(false);
  });

  it('never zooms on a phone', () => {
    const onZoom = vi.fn();
    render(<MangaReader {...issue} compact spread={false} defaultPage={1} onZoom={onZoom} />);
    fireEvent.keyDown(region(), { key: '+' });
    expect(onZoom).not.toHaveBeenCalled();
    expect(region().classList.contains('is-zoomed')).toBe(false);
  });

  it('draws a board: a forced zoom, Reading options open and the controls at rest', () => {
    render(<MangaReader {...issue} compact={false} spread defaultPage={1} zoom={{ scale: 2, x: 0.25, y: 0.625 }} optionsOpen chrome={false} />);
    expect(spread().style.transform).toBe('scale(2) translate(25%, -12.5%)');
    expect(screen.getByRole('dialog', { name: 'Reading options' })).toBeTruthy();
    expect(region().classList.contains('is-bare')).toBe(true);
  });
});
