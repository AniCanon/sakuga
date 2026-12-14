import { describe, expect, it } from 'vitest';
import { pageAt, posAt, readerStops, rowCells, ROW_SIZES } from './rowLayout';

const manga = () => 1448 / 2048;
const ends = (cells: ReturnType<typeof rowCells>) => cells.flatMap((c) => (c ? [[c.x, c.x + c.width]] : []));

describe('the row of pages, laid out', () => {
  it('two at a time: the cover alone, facing pages together, an odd last page alone, then the end', () => {
    expect(readerStops({ count: 6, spread: true, end: true, shape: manga }).map((s) => s.pages)).toEqual([[0], [1, 2], [3, 4], [5], []]);
    expect(readerStops({ count: 4, spread: false, end: false, shape: manga }).map((s) => s.first)).toEqual([0, 1, 2, 3]);
  });

  it('a place on the slider is the same place on the row, though a spread is two pages and the cover one', () => {
    const stops = readerStops({ count: 61, spread: true, end: true, shape: manga });
    expect(pageAt(stops, 0)).toBe(0);
    expect(pageAt(stops, 1)).toBe(1);
    expect(pageAt(stops, 2)).toBe(3);
    expect(pageAt(stops, 1.5)).toBe(2);
    for (const pos of [0, 0.4, 1, 7.25, 30, stops.length - 1]) expect(posAt(stops, pageAt(stops, pos))).toBeCloseTo(pos, 6);
  });

  it('the open page stands in the middle at 136 px, the others at 104, 12 px apart and wider beside the open one', () => {
    const stops = readerStops({ count: 9, spread: false, end: false, shape: manga });
    const cells = rowCells({ stops, pos: 4, size: ROW_SIZES.desk, width: 1280, dir: 1 });
    const open = cells[4]!, next = cells[5]!, far = cells[6]!;
    expect(open.height).toBe(136);
    expect(next.height).toBe(104);
    expect(open.x + open.width / 2).toBeCloseTo(640, 6);
    expect(next.x - (open.x + open.width)).toBeCloseTo(12 * 1.8, 6);
    expect(far.x - (next.x + next.width)).toBeCloseTo(12, 6);
  });

  it('never lets two pages touch, wherever it stands between two, in either direction', () => {
    const stops = readerStops({ count: 30, spread: true, end: true, shape: (k) => [0.707, 1.5, 0.5625, 1][k % 4] });
    for (const dir of [1, -1] as const) {
      for (let pos = 0; pos <= stops.length - 1; pos += 0.13) {
        const at = ends(rowCells({ stops, pos, size: ROW_SIZES.upright, width: 390, dir })).sort((a, b) => a[0] - b[0]);
        for (let i = 1; i < at.length; i++) expect(at[i][0] - at[i - 1][1]).toBeGreaterThanOrEqual(ROW_SIZES.upright.gap - 1e-6);
      }
    }
  });

  it('right to left, the next page stands to the left', () => {
    const stops = readerStops({ count: 5, spread: false, end: false, shape: manga });
    const cells = rowCells({ stops, pos: 2, size: ROW_SIZES.desk, width: 1280, dir: -1 });
    expect(cells[3]!.x).toBeLessThan(cells[2]!.x);
  });

  it('draws only the pages near the middle', () => {
    const stops = readerStops({ count: 200, spread: false, end: true, shape: manga });
    const cells = rowCells({ stops, pos: 100, size: ROW_SIZES.desk, width: 1280, dir: 1 });
    expect(cells.filter(Boolean).length).toBeLessThan(24);
    expect(cells[0]).toBeNull();
  });
});
