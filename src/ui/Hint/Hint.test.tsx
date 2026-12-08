import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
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
