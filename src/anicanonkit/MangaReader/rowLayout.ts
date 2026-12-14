/** A stop on the row of pages: the cover, a page, two facing ones, or the end (no pages). */
export interface Stop {
  /** The page it opens. */
  first: number;
  /** The pages it shows, in reading order. */
  pages: number[];
  /** Its width over its height. */
  wide: number;
}

/** The row's sizes in px: the pages beside the open one, the open one, and the space between. */
export interface RowSize { rest: number; open: number; gap: number }
export type ReaderForm = 'desk' | 'upright' | 'side';
export const ROW_SIZES: Record<ReaderForm, RowSize> = {
  desk: { rest: 104, open: 136, gap: 12 },
  upright: { rest: 104, open: 136, gap: 10 },
  side: { rest: 72, open: 92, gap: 10 },
};
/** The line under the pages for their numbers, and the room over the open one. */
export const ROW_FOOT = 30, ROW_HEAD = 14;
/* A page this far past the edge isn't drawn */
const ROW_SPARE = 120;

/** The stops of an issue: the cover alone, then each page, or two facing ones, then the end. */
export function readerStops({ count, spread, end, shape }: { count: number; spread: boolean; end: boolean; shape: (page: number) => number }): Stop[] {
  const stops: Stop[] = [];
  for (let k = 0; k < count; k += stops[stops.length - 1].pages.length) {
    const pages = spread && k > 0 && k < count - 1 ? [k, k + 1] : [k];
    stops.push({ first: k, pages, wide: pages.reduce((sum, p) => sum + shape(p), 0) });
  }
  if (end) stops.push({ first: count, pages: [], wide: shape(0) });
  return stops;
}

/* Stops are not evenly spaced on the slider: a spread is two pages, the cover one */
/** The page a place on the row stands at; both may fall between two. */
export function pageAt(stops: Stop[], pos: number): number {
  const a = Math.floor(pos), b = Math.min(a + 1, stops.length - 1);
  return stops[a].first + (stops[b].first - stops[a].first) * (pos - a);
}

/** The place on the row of a page on the slider. */
export function posAt(stops: Stop[], page: number): number {
  for (let i = 0; i < stops.length - 1; i++) {
    if (page <= stops[i + 1].first) return i + (page - stops[i].first) / (stops[i + 1].first - stops[i].first);
  }
  return stops.length - 1;
}

export interface Cell {
  x: number;
  width: number;
  height: number;
  /** 1 for the page in the middle, down to 0 one stop away. */
  near: number;
}

/** Where each stop stands with `pos` in the middle of the row; null for one too far off to be seen. `dir` is -1 right to left. */
export function rowCells({ stops, pos, size, width, dir }: { stops: Stop[]; pos: number; size: RowSize; width: number; dir: 1 | -1 }): (Cell | null)[] {
  const near = stops.map((_, i) => { const n = Math.max(0, 1 - Math.abs(i - pos)); return n * n * (3 - 2 * n); });
  let x = 0;
  const cells = stops.map((s, i) => {
    const height = size.rest + (size.open - size.rest) * near[i], w = s.wide * height, middle = x + w / 2;
    x += w + size.gap * (1 + 0.8 * Math.max(near[i], near[i + 1] || 0));
    return { middle, width: w, height };
  });
  const a = Math.floor(pos), b = Math.min(a + 1, stops.length - 1), centre = cells[a].middle + (cells[b].middle - cells[a].middle) * (pos - a);
  return cells.map((c, i) => {
    const at = width / 2 + dir * (c.middle - centre) - c.width / 2;
    return at + c.width < -ROW_SPARE || at > width + ROW_SPARE ? null : { x: at, width: c.width, height: c.height, near: near[i] };
  });
}
