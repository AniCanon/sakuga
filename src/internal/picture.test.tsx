import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { MakiFace, Pic, pictureNet } from './picture';

afterEach(cleanup);

describe('picture fallbacks', () => {
  it('Pic draws its fallback once the picture fails, and tries again for a new address', () => {
    const { container, rerender } = render(<Pic src="a.jpg" fallback={<span className="well" />} />);
    fireEvent.error(container.querySelector('img')!);
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('.well')).toBeTruthy();
    rerender(<Pic src="b.jpg" fallback={<span className="well" />} />);
    expect(container.querySelector('img')!.getAttribute('src')).toBe('b.jpg');
  });

  it('Maki’s face falls back to M in a flat circle, hidden', () => {
    const { container } = render(<MakiFace src="maki.png" className="face" />);
    fireEvent.error(container.querySelector('img')!);
    const m = container.querySelector('.sk-pic-initial')!;
    expect(m.textContent).toBe('M');
    expect(m.getAttribute('aria-hidden')).toBe('true');
    expect(m.className).toContain('face');
  });

  it('the net marks a failed picture broken, and clears the mark when one loads', () => {
    const { container } = render(<img {...pictureNet} src="x.jpg" alt="" />);
    const img = container.querySelector('img')!;
    fireEvent.error(img);
    expect(img.hasAttribute('data-sk-broken')).toBe(true);
    fireEvent.load(img);
    expect(img.hasAttribute('data-sk-broken')).toBe(false);
  });
});
