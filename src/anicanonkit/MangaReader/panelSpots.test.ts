import { afterEach, describe, expect, it, vi } from 'vitest';
import { clearOf, readerBars, type Bar } from './panelSpots';

const foot: Bar = { box: [-50, 300, 600, 360], side: 'foot' }, head: Bar = { box: [-50, -20, 600, 40], side: 'head' };

describe('a panel’s buttons and the reader’s bars', () => {
  it('one bar at the foot alone lifts them over it, and leaves what already stands clear', () => {
    expect(clearOf([400, 310, 490, 354], [foot], 8)).toBe(292 - 354);
    expect(clearOf([400, 200, 490, 244], [foot], 8)).toBe(0);
  });

  it('between two bars they step the nearer way', () => {
    expect(clearOf([400, 10, 490, 54], [head, foot], 8)).toBe(38);
    expect(clearOf([400, 310, 490, 354], [head, foot], 8)).toBe(-62);
  });

  it('a narrow bar is still a bar: how wide it is says nothing', () => {
    expect(clearOf([0, 310, 90, 354], [{ box: [0, 300, 100, 360], side: 'foot' }], 8)).toBe(-62);
  });

  it('a turn beside the page is stepped over only where they meet', () => {
    const turn: Bar = { box: [480, 200, 520, 240] };
    expect(clearOf([400, 190, 490, 234], [turn], 8)).toBe(192 - 234);
    expect(clearOf([300, 190, 390, 234], [turn], 8)).toBe(0);
  });
});

describe('where the bars are', () => {
  afterEach(() => { document.body.innerHTML = ''; vi.restoreAllMocks(); });
  it('a bar still sliding counts where it will stand; the turns where they are', () => {
    document.body.innerHTML = '<div class="sk-reader"><div class="sk-reader__head"></div><button class="sk-reader__turn"></button><i id="panel"></i><div class="sk-reader__foot"></div></div>';
    const at = (q: string, r: [number, number, number, number], o: [number, number, number, number]) => {
      const el = document.querySelector<HTMLElement>(q)!;
      el.getBoundingClientRect = () => ({ left: r[0], top: r[1], right: r[2], bottom: r[3] }) as DOMRect;
      const [offsetLeft, offsetTop, offsetWidth, offsetHeight] = o;
      Object.entries({ offsetLeft, offsetTop, offsetWidth, offsetHeight }).forEach(([k, value]) => Object.defineProperty(el, k, { value }));
      return el;
    };
    at('.sk-reader', [10, 20, 400, 820], [0, 0, 390, 800]);
    at('.sk-reader__head', [10, -30, 400, 18], [0, 0, 390, 48]);
    at('.sk-reader__foot', [10, 820, 400, 872], [0, 748, 390, 52]);
    at('.sk-reader__turn', [14, 400, 50, 436], [99, 99, 9, 9]);
    expect(readerBars(at('#panel', [30, 120, 130, 220], [0, 0, 100, 100]))).toEqual([
      { box: [-20, -100, 370, -52], side: 'head' },
      { box: [-20, 648, 370, 700], side: 'foot' },
      { box: [-16, 280, 20, 316] },
    ]);
  });
});
