import { readFileSync } from 'node:fs';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SlideStage } from './SlideStage';

afterEach(cleanup);

const slides = [{ image: 'a.jpg', alt: 'EBA' }, { image: 'b.jpg', alt: 'Pub Club', position: '70% 30%' }, { image: 'c.jpg', alt: 'Bad Memories' }];
const css = readFileSync('src/ui/SlideStage/SlideStage.css', 'utf8');

describe('SlideStage', () => {
  it('adds no role, reads only the current picture and keeps the others hidden', () => {
    const { container } = render(<SlideStage slides={slides} current={1}><p>Over</p></SlideStage>);
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toBe('sk-slidestage');
    expect(root.getAttribute('role')).toBeNull();
    const imgs = root.querySelectorAll('img');
    expect([...imgs].map((i) => i.getAttribute('alt'))).toEqual(['', 'Pub Club', '']);
    expect([...imgs].map((i) => i.getAttribute('aria-hidden'))).toEqual(['true', null, 'true']);
    expect(root.querySelectorAll('.sk-slidestage__slide')[1].className).toContain('is-shown');
    expect(imgs[1].style.objectPosition).toBe('70% 30%');
    expect(root.textContent).toBe('Over');
  });

  it('Left and Right pick a slide, looping by default; a field inside keeps its arrows', () => {
    const onPick = vi.fn();
    const { container, rerender } = render(<SlideStage slides={slides} current={0} onPick={onPick}><input aria-label="Field" /></SlideStage>);
    const root = container.firstElementChild as HTMLElement;
    fireEvent.keyDown(root, { key: 'ArrowRight' });
    expect(onPick).toHaveBeenLastCalledWith(1);
    fireEvent.keyDown(root, { key: 'ArrowLeft' });
    expect(onPick).toHaveBeenLastCalledWith(2);
    fireEvent.keyDown(root.querySelector('input')!, { key: 'ArrowRight' });
    expect(onPick).toHaveBeenCalledTimes(2);
    rerender(<SlideStage slides={slides} current={0} onPick={onPick} loop={false} />);
    fireEvent.keyDown(root, { key: 'ArrowLeft' });
    expect(onPick).toHaveBeenCalledTimes(2);
  });

  it('a trackpad’s sideways swipe turns one slide per gesture, and a vertical one leaves the page to scroll', () => {
    vi.useFakeTimers();
    try {
      const onPick = vi.fn();
      const { container } = render(<SlideStage slides={slides} current={0} onPick={onPick} />);
      const root = container.firstElementChild as HTMLElement;
      // A mostly vertical wheel is the page's: not taken, nothing turns
      expect(fireEvent.wheel(root, { deltaX: 4, deltaY: 30 })).toBe(true);
      expect(onPick).not.toHaveBeenCalled();
      // One sideways gesture, however long, turns one slide; it is taken, so the browser never goes back a page
      expect(fireEvent.wheel(root, { deltaX: 40 })).toBe(false);
      fireEvent.wheel(root, { deltaX: 40 });
      fireEvent.wheel(root, { deltaX: 40 });
      expect(onPick).toHaveBeenCalledTimes(1);
      expect(onPick).toHaveBeenLastCalledWith(1);
      // Still for longer than --stage-wheel-gap: the next swipe is a new gesture, and a swipe right goes back
      vi.advanceTimersByTime(300);
      fireEvent.wheel(root, { deltaX: -40 });
      expect(onPick).toHaveBeenCalledTimes(2);
      expect(onPick).toHaveBeenLastCalledWith(2);
      // A pinch (ctrlKey) is left alone
      vi.advanceTimersByTime(300);
      expect(fireEvent.wheel(root, { deltaX: 40, ctrlKey: true })).toBe(true);
      expect(onPick).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it('one slide turns nowhere', () => {
    const onPick = vi.fn();
    const { container } = render(<SlideStage slides={[slides[0]]} current={0} onPick={onPick} />);
    fireEvent.keyDown(container.firstElementChild!, { key: 'ArrowRight' });
    expect(onPick).not.toHaveBeenCalled();
  });

  it('says which picture failed to load', () => {
    const onImageError = vi.fn();
    const { container } = render(<SlideStage slides={slides} current={0} onImageError={onImageError} />);
    fireEvent.error(container.querySelectorAll('img')[2]);
    expect(onImageError).toHaveBeenCalledWith(2);
  });

  it('holds while a pointer is down and lets go on that pointer’s release', () => {
    /* jsdom has no PointerEvent, so pointers carry no id without this */
    class Pointer extends MouseEvent { pointerId: number; constructor(type: string, init: PointerEventInit = {}) { super(type, init); this.pointerId = init.pointerId ?? 0; } }
    vi.stubGlobal('PointerEvent', Pointer);
    const onHold = vi.fn();
    const { container } = render(<SlideStage slides={slides} current={0} onHold={onHold} />);
    fireEvent.pointerDown(container.firstElementChild!, { pointerId: 3, button: 0 });
    expect(onHold).toHaveBeenLastCalledWith(true);
    window.dispatchEvent(new Pointer('pointerup', { pointerId: 4 }));
    expect(onHold).toHaveBeenCalledTimes(1);
    window.dispatchEvent(new Pointer('pointerup', { pointerId: 3 }));
    vi.unstubAllGlobals();
    expect(onHold).toHaveBeenLastCalledWith(false);
  });

  it('keeps its motion still when reduced motion is asked for', () => {
    expect(css).toContain('@media (prefers-reduced-motion:reduce)');
  });
});
