import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ToolPreview } from './ToolPreview';

afterEach(cleanup);

describe('ToolPreview', () => {
  it('draws a box with four handles and its tag, all hidden from screen readers', () => {
    const { container } = render(<ToolPreview box={{ x: 8, y: 40, w: 44, h: 28 }} label="New panel" className="x" />);
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toBe('sk-toolpv x');
    expect(root.getAttribute('aria-hidden')).toBe('true');
    const box = root.querySelector('.sk-toolpv__box') as HTMLElement;
    expect([box.style.left, box.style.top, box.style.width, box.style.height]).toEqual(['8%', '40%', '44%', '28%']);
    expect([...box.querySelectorAll('i')].map((i) => i.className)).toEqual(['is-nw', 'is-ne', 'is-sw', 'is-se']);
    expect(box.querySelector('.sk-toolpv__tag')!.textContent).toBe('New panel');
    expect(root.querySelector('svg')).toBeNull();
  });

  it('draws a line with a dot at its end, tagged there when there is no box', () => {
    const { container } = render(<ToolPreview line={{ from: { x: 10, y: 20 }, to: { x: 60, y: 70 } }} label="Drag the tail" />);
    const line = container.querySelector('line')!;
    expect(['x1', 'y1', 'x2', 'y2'].map((a) => line.getAttribute(a))).toEqual(['10', '20', '60', '70']);
    expect((container.querySelector('.sk-toolpv__end') as HTMLElement).style.left).toBe('60%');
    const tag = container.querySelector('.sk-toolpv__tag.is-free') as HTMLElement;
    expect(tag.textContent).toBe('Drag the tail');
    expect(tag.style.top).toBe('70%');
  });
});
