import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CommentPin } from './CommentPin';

afterEach(cleanup);

describe('CommentPin', () => {
  it('is a pin at x and y in its writer’s ink, named by who left it and the replies, its face and count hidden', () => {
    const { container } = render(<CommentPin name="Ana" ink={2} x={62} y={30} count={2} />);
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toBe('sk-cpin is-ink-2');
    expect(root.style.left).toBe('62%');
    expect(root.style.top).toBe('30%');
    const pin = screen.getByRole('button', { name: 'Comment from Ana, 2 replies' });
    expect(pin.getAttribute('aria-expanded')).toBe('false');
    expect(pin.querySelector('.sk-cpin__count')!.textContent).toBe('3');
    expect(pin.querySelector('[aria-hidden="true"]')!.textContent).toBe('A');
  });

  it('a press opens the thread as a dialog named Comments, Resolve at its foot; Escape closes it and focuses the pin', () => {
    const onResolve = vi.fn();
    render(<CommentPin name="Bo" onResolve={onResolve}><p>The rain starts here.</p></CommentPin>);
    const pin = screen.getByRole('button', { name: 'Comment from Bo' });
    fireEvent.click(pin);
    const thread = screen.getByRole('dialog', { name: 'Comments' });
    expect(pin.getAttribute('aria-controls')).toBe(thread.id);
    fireEvent.click(screen.getByRole('button', { name: 'Resolve' }));
    expect(onResolve).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(thread, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(pin);
  });

  it('opened from outside tells onOpenChange and opens on the start side', () => {
    const onOpenChange = vi.fn();
    const { container } = render(<CommentPin name="Cy" open side="start" title="Notes" onOpenChange={onOpenChange} />);
    expect(container.firstElementChild!.className).toBe('sk-cpin is-start is-open');
    expect(screen.getByRole('dialog', { name: 'Notes' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Comment from Cy' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(screen.getByRole('dialog', { name: 'Notes' })).toBeTruthy();
  });
});
