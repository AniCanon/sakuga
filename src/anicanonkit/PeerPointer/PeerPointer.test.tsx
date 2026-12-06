import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { PeerPointer } from './PeerPointer';

afterEach(cleanup);

describe('PeerPointer', () => {
  it('sits at x and y in percent, its arrow and tag hidden, its note a status read as "Note from" them', () => {
    const { container, getByRole } = render(<PeerPointer name="Ana" x={40} y={22} ink={2} note="This panel next?" time="now" />);
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toBe('sk-peer is-ink-2');
    expect(root.style.left).toBe('40%');
    expect(root.style.top).toBe('22%');
    expect(root.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
    expect(root.querySelector('.sk-peer__tag')!.getAttribute('aria-hidden')).toBe('true');
    const status = getByRole('status', { name: 'Note from Ana' });
    expect(status.textContent).toBe('This panel next?Ana · now');
  });

  it('flows in place without x and y, and a fifth person takes the first ink again', () => {
    const { container } = render(<PeerPointer name="Bo" ink={5} />);
    expect(container.firstElementChild!.className).toBe('sk-peer is-ink-1 is-inline');
    expect(container.querySelector('[role="status"]')).toBeNull();
  });

  it('holds the field you write a note in, with the tag read', () => {
    const { container } = render(<PeerPointer name="You"><input aria-label="Note" /></PeerPointer>);
    expect(container.querySelector('.sk-peer__note.is-writing input')).not.toBeNull();
    expect(container.querySelector('.sk-peer__tag')!.hasAttribute('aria-hidden')).toBe(false);
  });
});
