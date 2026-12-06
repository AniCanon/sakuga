import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { focusPos, type SubjectPoint } from '../../internal/subject';
import { MediaCard } from '../MediaCard/MediaCard';
import { Thumb } from '../Thumb/Thumb';
import { FocusPoint } from './FocusPoint';

/* jsdom has no PointerEvent: a mouse event with an id stands in, so a press carries where it was */
beforeAll(() => {
  class PointerEventLike extends MouseEvent {
    pointerId: number;
    constructor(type: string, init: PointerEventInit = {}) { super(type, init); this.pointerId = init.pointerId ?? 0; }
  }
  if (!('PointerEvent' in window)) Object.assign(window, { PointerEvent: PointerEventLike });
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

function Live({ start, onChange }: { start: SubjectPoint; onChange?: (v: SubjectPoint) => void }) {
  const [v, set] = useState(start);
  return <FocusPoint image="/art.jpg" value={v} onChange={(n) => { set(n); onChange?.(n); }} />;
}

describe('FocusPoint', () => {
  it('is a slider read as its point and described by its keys', () => {
    render(<FocusPoint image="/art.jpg" value={{ x: 0.31, y: 0.55 }} />);
    const ring = screen.getByRole('slider', { name: 'Who must stay in view' });
    expect(ring.getAttribute('aria-valuetext')).toBe('31% across, 55% down');
    expect(ring.getAttribute('aria-valuenow')).toBe('31');
    expect(ring.style.left).toBe('31%');
    expect(ring.style.top).toBe('55%');
    expect(document.getElementById(ring.getAttribute('aria-describedby')!)?.textContent).toBe('Drag the point, or use the arrow keys; Shift moves it further.');
  });

  it('moves 1% with an arrow, 10% with Shift, and stays on the picture', () => {
    const seen = vi.fn();
    render(<Live start={{ x: 0.5, y: 0.95 }} onChange={seen} />);
    const ring = screen.getByRole('slider');
    fireEvent.keyDown(ring, { key: 'ArrowRight' });
    expect(seen).toHaveBeenLastCalledWith({ x: 0.51, y: 0.95 });
    fireEvent.keyDown(ring, { key: 'ArrowDown', shiftKey: true });
    expect(seen).toHaveBeenLastCalledWith({ x: 0.51, y: 1 });
    fireEvent.keyDown(ring, { key: 'ArrowLeft', shiftKey: true });
    expect(seen).toHaveBeenLastCalledWith({ x: 0.41, y: 1 });
  });

  it('puts the point where the picture is pressed, and follows a drag', () => {
    const seen = vi.fn();
    const { container } = render(<Live start={{ x: 0.5, y: 0.5 }} onChange={seen} />);
    const stage = container.querySelector('.sk-focuspt__stage') as HTMLElement;
    vi.spyOn(stage, 'getBoundingClientRect').mockReturnValue({ left: 100, top: 50, width: 400, height: 200, right: 500, bottom: 250, x: 100, y: 50, toJSON: () => ({}) });
    fireEvent.pointerDown(stage, { clientX: 200, clientY: 100, pointerId: 1 });
    expect(seen).toHaveBeenLastCalledWith({ x: 0.25, y: 0.25 });
    fireEvent.pointerMove(stage, { clientX: 600, clientY: 150, pointerId: 1 });
    expect(seen).toHaveBeenLastCalledWith({ x: 1, y: 0.5 });
    fireEvent.pointerUp(stage, { pointerId: 1 });
    seen.mockClear();
    fireEvent.pointerMove(stage, { clientX: 300, clientY: 150, pointerId: 1 });
    expect(seen).not.toHaveBeenCalled();
  });
});

describe('focus on a crop', () => {
  it('turns the point into object-position', () => {
    expect(focusPos({ x: 0.3, y: 0.456 })).toBe('30% 45.6%');
    expect(focusPos(undefined)).toBeUndefined();
  });

  it('keeps the point in a Thumb, an imageStyle object-position winning', () => {
    const { container, rerender } = render(<Thumb image="/art.jpg" alt="Art" focus={{ x: 0.2, y: 0.7 }} />);
    expect((container.querySelector('img') as HTMLImageElement).style.objectPosition).toBe('20% 70%');
    rerender(<Thumb image="/art.jpg" alt="Art" focus={{ x: 0.2, y: 0.7 }} imageStyle="object-position:10% 10%" />);
    expect((container.querySelector('img') as HTMLImageElement).style.objectPosition).toBe('10% 10%');
  });

  it('keeps the point in a MediaCard, imagePosition winning', () => {
    const { container, rerender } = render(<MediaCard kind="episode" title="Ep 1" image="/art.jpg" focus={{ x: 0.6, y: 0.4 }} />);
    expect((container.querySelector('.sk-card__img') as HTMLImageElement).style.objectPosition).toBe('60% 40%');
    rerender(<MediaCard kind="episode" title="Ep 1" image="/art.jpg" focus={{ x: 0.6, y: 0.4 }} imagePosition="0% 0%" />);
    expect((container.querySelector('.sk-card__img') as HTMLImageElement).style.objectPosition).toBe('0% 0%');
  });
});
