import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { TemplatePicture } from './TemplatePicture';

afterEach(cleanup);

describe('TemplatePicture', () => {
  it('draws each frame on paper, hidden, the focus frame in screentone', () => {
    const { container } = render(<TemplatePicture frames={[{ x: 0, y: 0, w: 50, h: 50 }, { x: 50, y: 0, w: 50, h: 100 }]} focus={1} className="x" />);
    const svg = container.querySelector('svg')!;
    expect(svg.getAttribute('class')).toBe('sk-tplpic x');
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(svg.getAttribute('viewBox')).toBe('0 0 70 99');
    const frames = [...svg.querySelectorAll('.sk-tplpic__frame')];
    expect(frames[0].getAttribute('d')).toBe('M0.00 0.00h35.00v49.50h-35.00Z');
    expect(frames[0].getAttribute('fill')).toBeNull();
    const tone = svg.querySelector('pattern')!.id;
    expect(frames[1].getAttribute('class')).toBe('sk-tplpic__frame is-focus');
    expect(frames[1].getAttribute('fill')).toBe('url(#' + tone + ')');
  });

  it('draws a shaped frame from its points and an inset frame with its keyline', () => {
    const { container } = render(<TemplatePicture frames={[{ points: [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 50 }], inset: true }]} />);
    expect(container.querySelector('.sk-tplpic__keyline')!.getAttribute('d')).toBe('M0.00 0.00L70.00 0.00L70.00 49.50Z');
    expect(container.querySelectorAll('.sk-tplpic__frame')).toHaveLength(1);
  });
});
