import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';

afterEach(cleanup);
import { SlideBars } from './SlideBars';

const slides = [{ label: 'EBA' }, { label: 'Pub Club' }, { label: 'Bad Memories' }];

describe('SlideBars', () => {
  it('names each bar and presses the current one, as one Tab stop', () => {
    render(<SlideBars slides={slides} current={1} />);
    expect(screen.getByRole('group', { name: 'Slides' })).toBeTruthy();
    const bar = screen.getByRole('button', { name: 'Show Pub Club' });
    expect(bar.getAttribute('aria-pressed')).toBe('true');
    expect(bar.tabIndex).toBe(0);
    expect(screen.getByRole('button', { name: 'Show EBA' }).tabIndex).toBe(-1);
  });

  it('shows a slide on a press, and the arrows, Home and End move through them', () => {
    const onPick = vi.fn();
    render(<SlideBars slides={slides} current={0} onPick={onPick} />);
    fireEvent.click(screen.getByRole('button', { name: 'Show Bad Memories' }));
    expect(onPick).toHaveBeenLastCalledWith(2);
    const bar = screen.getByRole('button', { name: 'Show EBA' });
    fireEvent.keyDown(bar, { key: 'ArrowRight' });
    expect(onPick).toHaveBeenLastCalledWith(1);
    fireEvent.keyDown(bar, { key: 'ArrowLeft' });
    expect(onPick).toHaveBeenLastCalledWith(2);
    fireEvent.keyDown(bar, { key: 'End' });
    expect(onPick).toHaveBeenLastCalledWith(2);
  });

  it('says Pause, then Play, and stops the fill while paused', () => {
    const onPause = vi.fn();
    const { container, rerender } = render(<SlideBars slides={slides} current={0} onPause={onPause} />);
    fireEvent.click(screen.getByRole('button', { name: 'Pause slideshow' }));
    expect(onPause).toHaveBeenCalled();
    expect(container.querySelector('.sk-slides__fill.is-running')).toBeTruthy();
    rerender(<SlideBars slides={slides} current={0} onPause={onPause} paused />);
    expect(screen.getByRole('button', { name: 'Play slideshow' })).toBeTruthy();
    expect(container.querySelector('.sk-slides__fill.is-running')).toBeNull();
  });
  it('held stops the fill where it is and keeps the viewer\'s Pause; the viewer\'s pause still turns it to Play', () => {
    const { container, rerender } = render(<SlideBars slides={slides} current={0} onPause={() => {}} held />);
    const fill = container.querySelector('.sk-slides__fill')!;
    expect(fill.classList.contains('is-running')).toBe(true);
    expect(fill.classList.contains('is-held')).toBe(true);
    expect(screen.getByRole('button', { name: 'Pause slideshow' })).toBeTruthy();
    rerender(<SlideBars slides={slides} current={0} onPause={() => {}} />);
    expect(container.querySelector('.sk-slides__fill')!.classList.contains('is-held')).toBe(false);
    rerender(<SlideBars slides={slides} current={0} onPause={() => {}} held paused />);
    expect(container.querySelector('.sk-slides__fill.is-held')).toBeNull();
    expect(screen.getByRole('button', { name: 'Play slideshow' })).toBeTruthy();
  });
});
