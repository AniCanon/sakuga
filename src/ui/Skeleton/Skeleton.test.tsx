import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { Skeleton } from './Skeleton';

afterEach(cleanup);

describe('Skeleton', () => {
  it('is hidden from screen readers', () => {
    const { container } = render(<Skeleton ratio="16/9" />);
    expect(container.firstElementChild?.getAttribute('aria-hidden')).toBe('true');
  });

  it('draws text lines, the last one shorter', () => {
    const { container } = render(<Skeleton lines={3} />);
    const lines = container.querySelectorAll('.sk-skeleton--line');
    expect(lines).toHaveLength(3);
    expect(lines[2].classList.contains('is-last')).toBe(true);
    expect(lines[0].classList.contains('is-last')).toBe(false);
    // One line is a whole line, never cut short
    const one = render(<Skeleton lines={1} />).container.querySelector('.sk-skeleton--line');
    expect(one?.classList.contains('is-last')).toBe(false);
  });

  it("draws a picture's block in its shape, and a portrait round", () => {
    const { container } = render(<Skeleton ratio="16/9" width={240} />);
    const block = container.querySelector<HTMLElement>('.sk-skeleton')!;
    expect(block.style.aspectRatio).toBe('16/9');
    expect(block.style.width).toBe('240px');
    expect(render(<Skeleton round width={40} height={40} />).container.querySelector('.sk-skeleton--round')).toBeTruthy();
  });
});
