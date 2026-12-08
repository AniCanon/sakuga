import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { MangaFigure } from './MangaFigure';

afterEach(cleanup);

describe('MangaFigure', () => {
  it('stands free over the page at its box, hidden from screen readers', () => {
    const { container } = render(<MangaFigure image="f.png" box={{ x: 10, y: 20, w: 30, h: 40 }} className="x" />);
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toBe('sk-mfig x');
    expect(root.getAttribute('aria-hidden')).toBe('true');
    expect(root.querySelector('.sk-mfig__clip')).toBeNull();
    const at = root.querySelector('.sk-mfig__at') as HTMLElement;
    expect([at.style.left, at.style.top, at.style.width, at.style.height]).toEqual(['10%', '20%', '30%', '40%']);
    expect(root.querySelector('.sk-mfig__sel')).toBeNull();
  });

  it('in a panel it is cut by that frame, placed in percent of it', () => {
    const { container } = render(<MangaFigure image="f.png" box={{ x: 30, y: 20, w: 40, h: 60 }} panel={{ x: 10, y: 40, w: 80, h: 50 }} />);
    const clip = container.querySelector('.sk-mfig__clip') as HTMLElement;
    expect([clip.style.left, clip.style.top, clip.style.width, clip.style.height]).toEqual(['10%', '40%', '80%', '50%']);
    const at = clip.querySelector('.sk-mfig__at') as HTMLElement;
    expect([at.style.left, at.style.top, at.style.width, at.style.height]).toEqual(['25%', '-40%', '50%', '120%']);
  });

  it('turns, mirrors, and takes handles and a rotate handle when selected', () => {
    const { container } = render(<MangaFigure image="f.png" rotate={12} flip selected />);
    const root = container.firstElementChild as HTMLElement;
    expect(root.style.getPropertyValue('--mfig-rotate')).toBe('12deg');
    expect((root.querySelector('img') as HTMLElement).style.transform).toBe('scaleX(-1)');
    expect(root.querySelectorAll('.sk-mfig__sel i')).toHaveLength(4);
    expect(root.querySelector('.sk-mfig__rot')).not.toBeNull();
  });
});
