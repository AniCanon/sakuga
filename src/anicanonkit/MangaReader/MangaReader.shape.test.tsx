import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MangaReader, type MangaReaderProps, type ReaderPage } from './MangaReader';

/* jsdom lays nothing out: the stage's room is given, and the reader measures it as it mounts */
let room = { w: 1000, h: 800 };
beforeEach(() => {
  Element.prototype.scrollTo = () => {};
  vi.stubGlobal('ResizeObserver', class { constructor(private run: () => void) {} observe() { this.run(); } disconnect() {} });
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(() => room.w);
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockImplementation(() => room.h);
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(() => Promise.resolve());
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const read = (pages: ReaderPage[], props: Partial<MangaReaderProps> = {}) => {
  const { container } = render(<><style>{'.sk-reader__stage{padding:0}'}</style><MangaReader title="Lap One" pages={pages} compact={false} defaultPage={1} {...props} /></>);
  return Array.from(container.querySelectorAll<HTMLElement>('.sk-reader__spread .sk-mpage')).map((p) => [parseFloat(p.style.width), parseFloat(p.style.height)]);
};
const issue = (...ratios: (number | undefined)[]): ReaderPage[] => [{ image: '/cover.jpg' }, ...ratios.map((ratio, k) => ({ image: `/p${k + 1}.jpg`, ratio }))];

describe('a page at its own shape', () => {
  it('without one is drawn at the manga page’s, as before', () => {
    expect(read(issue(undefined), { spread: false })).toEqual([[565, 799]]);
    cleanup();
    expect(read(issue(undefined, undefined), { spread: true })).toEqual([[500, 707], [500, 707]]);
  });

  const shapes: [string, number, [number, number]][] = [
    ['a US comic', 2048 / 1332, [520, 800]],
    ['4:5', 1350 / 1080, [640, 800]],
    ['9:16', 1920 / 1080, [450, 800]],
    ['square', 1, [800, 800]],
  ];
  shapes.forEach(([name, ratio, size]) => it(`${name}: one page fills the room’s height, nothing beside it`, () => {
    expect(read(issue(ratio), { spread: false })).toEqual([size]);
  }));

  it('two wide pages are held by the room’s width', () => {
    expect(read(issue(1, 1), { spread: true })).toEqual([[500, 500], [500, 500]]);
    cleanup();
    expect(read(issue(1.25, 1.25), { spread: true })).toEqual([[500, 625], [500, 625]]);
  });

  it('two pages of different shapes stand at one height, inside the room', () => {
    const [a, b] = read(issue(2, 1), { spread: true });
    expect(Math.abs(a[1] - b[1])).toBeLessThanOrEqual(2);
    expect(a[0] + b[0]).toBeLessThanOrEqual(1000);
    expect(b[0]).toBeGreaterThan(a[0] * 1.9);
  });

  it('filling the width, each page takes its share of it', () => {
    expect(read(issue(1.25), { spread: false, fit: 'width' })).toEqual([[1000, 1250]]);
  });

  it('a page that didn’t load keeps its own shape', () => {
    const pages = issue(1.25);
    pages[1].failed = {};
    expect(read(pages, { spread: false })).toEqual([[640, 800]]);
  });

  it('a shape that can’t be one is ignored', () => {
    for (const bad of [0, -1, NaN, Infinity]) {
      expect(read(issue(bad), { spread: false })).toEqual([[565, 799]]);
      cleanup();
    }
  });

  it('a panel played full screen has the shape it has on its page', () => {
    const pages = issue(2);
    pages[1].panels = [{ x: 0, y: 0, w: 50, h: 50, src: '/a.mp4', mode: 'both', alt: 'Page 1, panel 1' }];
    read(pages, { spread: false });
    fireEvent.click(screen.getByRole('button', { name: 'Play this panel full screen' }));
    const player = screen.getByRole('dialog').querySelector<HTMLElement>('.sk-video')!;
    expect(player.style.getPropertyValue('--video-ratio')).toBe('0.5');
  });
});
