import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Mark } from './Mark';
import { Mark as KitMark } from '../index';

afterEach(cleanup);

describe('Mark', () => {
  it('is AniCanonKit’s Mark', () => {
    expect(KitMark).toBe(Mark);
  });

  it('draws the ring, the crescent and the moon dot still, hidden from screen readers, at its size', () => {
    const { container } = render(<Mark size={28} />);
    const mark = container.firstElementChild as HTMLElement;
    expect(mark.className).toBe('sk-mark');
    expect(mark.getAttribute('aria-hidden')).toBe('true');
    expect(mark.style.width).toBe('28px');
    expect(mark.querySelector('.sk-mark__ring')).not.toBeNull();
    expect(mark.querySelectorAll('.sk-mark__moon')).toHaveLength(2);
    expect(mark.querySelector('.sk-loader__arc')).toBeNull();
    expect(mark.getAttribute('role')).toBeNull();
  });
});
