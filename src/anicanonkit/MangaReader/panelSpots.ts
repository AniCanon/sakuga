import type { ReaderPanel } from './MangaReader';

/** [left, top, right, bottom] in the panel's own pixels. */
export type Box = [number, number, number, number];
type Words = NonNullable<ReaderPanel['words']>;
type Clip = ReaderPanel['clip'];

const meet = (a: Box, b: Box) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
const within = (b: Box, W: number, H: number) => b[0] >= 0 && b[1] >= 0 && b[2] <= W && b[3] <= H;
const wordBoxes = (words: Words, W: number, H: number): Box[] => words.map((b) => [(b.x * W) / 100, (b.y * H) / 100, ((b.x + b.w) * W) / 100, ((b.y + b.h) * H) / 100]);

/** The reader's bars and turns that float over the page, seen from this panel. */
export function readerBars(panel: HTMLElement): Box[] {
  const root = panel.closest('.sk-reader'), p = panel.getBoundingClientRect();
  if (!root) return [];
  return Array.from(root.querySelectorAll(':scope>.sk-reader__head,:scope>.sk-reader__foot,.sk-reader__turn'), (n): Box => {
    const r = n.getBoundingClientRect();
    return [r.left - p.left, r.top - p.top, r.right - p.left, r.bottom - p.top];
  });
}

/** How far a box moves up or down to stand clear of the bars; the nearer way, and only onto the part of the window the bars leave. */
export function clearOf(box: Box, bars: Box[], gap: number): number {
  const tall = box[3] - box[1], wide = bars.filter((b) => b[2] - b[0] > 3 * tall).sort((a, b) => a[1] - b[1]);
  let lo = -Infinity, hi = Infinity, by = 0;
  if (wide.length) {
    lo = wide[0][3] + gap;
    hi = wide.length > 1 ? wide[wide.length - 1][1] - gap : Infinity;
  }
  if (box[1] < lo) by = lo - box[1];
  else if (box[3] > hi) by = hi - box[3];
  for (const b of bars) {
    if (wide.includes(b)) continue;
    const at: Box = [box[0], box[1] + by, box[2], box[3] + by];
    if (meet(at, b)) by += b[1] - gap - at[3];
  }
  return by;
}

/* All four corners of the box inside the panel's shape */
function inShape(clip: Clip, W: number, H: number, b: Box): boolean {
  if (!clip || clip.length < 3) return true;
  return [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]]].every(([x, y]) => {
    const px = (x / W) * 100, py = (y / H) * 100;
    let c = false;
    for (let i = 0, j = clip.length - 1; i < clip.length; j = i++) {
      const a = clip[i], d = clip[j];
      if (a[1] > py !== d[1] > py && px < ((d[0] - a[0]) * (py - a[1])) / (d[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  });
}

/** Where a waiting panel's play stands: `at` its classes ('' the middle, null where every place has words), `lift` how far it steps
 *  clear of the bars while they show, `beside` the place it rests at when crowded, `alone` when the other buttons wait until it plays. */
export interface PlaySpot { at: string | null; lift: number; beside?: string; alone: boolean }

/** The middle, else the first corner clear of the panel's words, of its other buttons and the reader's bars, and inside its shape.
 *  Measured, so a phone and a desk can differ. Where only a bar is in the way, the place is kept and the play steps clear of it. */
export function playSpot(W: number, H: number, w: number, h: number, g: number, words: Words, ctl: Box | null, bars: Box[], clip: Clip): PlaySpot {
  const said = wordBoxes(words, W, H), ctls = ctl ? [ctl] : [];
  const L = g, R = W - g - w, T = g, B = H - g - h;
  const spots = ([['', (W - w) / 2, (H - h) / 2], ['is-bottom is-left', L, B], ['is-top is-right', R, T], ['is-top is-left', L, T], ['is-bottom is-right', R, B]] as [string, number, number][])
    .map(([at, x, y]) => ({ at, box: [x, y, x + w, y + h] as Box }));
  const clear = (taken: Box[]) => spots.filter((s, k) => !taken.some((t) => meet(s.box, t)) && (!k || (within(s.box, W, H) && inShape(clip, W, H, s.box))));
  /* Stepping clear of the bars never puts it on the other buttons */
  const apart = ({ box }: { box: Box }) => {
    const up = clearOf(box, bars, g);
    return !ctls.some((t) => meet([box[0], box[1] + up, box[2], box[3] + up], t));
  };
  let free = clear(said.concat(ctls)).filter(apart);
  const alone = !free.length && !!ctl;
  if (alone) free = clear(said);
  if (!free.length) {
    const beside = clear(ctls).filter(apart)[0];
    return { at: null, lift: clearOf((beside || spots[0]).box, bars, g), beside: beside ? beside.at : '', alone: !beside && !!ctl };
  }
  const open = free.find((s) => !bars.some((t) => meet(s.box, t)));
  return open ? { at: open.at, lift: 0, alone } : { at: free[0].at, lift: clearOf(free[0].box, bars, g), alone };
}

export interface Corner { left?: boolean; top?: boolean }

/** Which corner the panel's other buttons take: their own (bottom right) unless it has words, then the first of bottom left, top right
 *  and top left that is clear of the words and the bars, and inside the shape. None clear: their own. A waiting panel gains a pause
 *  when it plays, so the corner is chosen for that wider group (`wide`) and for the play beside it: pressing play never moves them.
 *  `pair` is their width while the panel waits. */
export function panelCorner(W: number, H: number, wide: number, pair: number, h: number, g: number, words: Words, bars: Box[], clip: Clip, play: [number, number] | null): Corner {
  const said = wordBoxes(words, W, H), own: Corner = {};
  const at = (c: Corner, w: number): Box => {
    const x = c.left ? g : W - g - w, y = c.top ? g : H - g - h, up = clearOf([x, y, x + w, y + h], bars, g);
    return [x, y + up, x + w, y + h + up];
  };
  const beside = (c: Corner) => (play && pair ? playSpot(W, H, play[0], play[1], g, words, at(c, pair), bars, clip) : null);
  if (!said.some((t) => meet(at(own, wide), t))) return own;
  const mine = beside(own);
  return [{ left: true }, { top: true }, { left: true, top: true }].find((c) => {
    const b = at(c, wide), p = beside(c);
    return within(b, W, H) && inShape(clip, W, H, b) && !said.concat(bars).some((t) => meet(b, t))
      && (!p || !mine || mine.alone || (!p.alone && (p.at !== null || mine.at === null)));
  }) || own;
}
