import { describe, expect, it } from 'vitest';
import { clearOf, panelCorner, playSpot, type Box } from './panelSpots';

/* A panel 400 × 300; buttons 44 px with an 8 px gap, 8 px from the edge; the play is 52 px */
const W = 400, H = 300, one = 44, two = 96, three = 148, g = 8, play: [number, number] = [52, 52];
const middle = { x: 35, y: 35, w: 30, h: 30 }, bottomLeft = { x: 0, y: 75, w: 40, h: 25 }, bottomRight = { x: 55, y: 75, w: 45, h: 25 }, topRight = { x: 55, y: 0, w: 45, h: 25 }, topLeft = { x: 0, y: 0, w: 40, h: 25 };
const pairAt: Box = [W - g - two, H - g - one, W - g, H - g];
const corner = (words: typeof middle[], o: { bars?: Box[]; clip?: [number, number][]; waits?: boolean } = {}) =>
  panelCorner(W, H, o.waits ? three : two, o.waits ? two : 0, one, g, words, o.bars || [], o.clip, o.waits ? play : null);

describe('the buttons beside a caption', () => {
  it('keep bottom right unless the words are there, then take bottom left, top right, top left in turn', () => {
    expect(corner([])).toEqual({});
    expect(corner([topLeft, middle])).toEqual({});
    expect(corner([bottomRight])).toEqual({ left: true });
    expect(corner([bottomRight, bottomLeft])).toEqual({ top: true });
    expect(corner([bottomRight, bottomLeft, topRight])).toEqual({ left: true, top: true });
    expect(corner([bottomRight, bottomLeft, topRight, topLeft])).toEqual({});
  });

  it('never take a corner outside the panel’s slant', () => {
    expect(corner([bottomRight], { clip: [[0, 0], [100, 0], [100, 100], [40, 100]] })).toEqual({ top: true });
  });

  it('a waiting panel keeps room for its pause: the corner fits the wider group', () => {
    /* Two buttons clear this caption, three would not */
    const beside = { x: 28, y: 80, w: 10, h: 15 };
    expect(corner([bottomRight, beside])).toEqual({ left: true });
    expect(corner([bottomRight, beside], { waits: true })).toEqual({ top: true });
  });
});

describe('the play of a panel that waits', () => {
  const spot = (words: typeof middle[], ctl: Box | null = null, bars: Box[] = []) => playSpot(W, H, play[0], play[1], g, words, ctl, bars, undefined);

  it('stands in the middle, or where the middle has words in the first clear corner', () => {
    expect(spot([]).at).toBe('');
    expect(spot([middle]).at).toBe('is-bottom is-left');
    expect(spot([middle, bottomLeft]).at).toBe('is-top is-right');
    expect(spot([middle, bottomLeft, topRight]).at).toBe('is-top is-left');
  });

  it('never stands on the panel’s other buttons, and has them wait where both can’t stand', () => {
    expect(spot([middle, bottomLeft, topRight, topLeft], pairAt)).toMatchObject({ at: 'is-bottom is-right', alone: true });
  });

  it('with words everywhere says so, and stands clear of the buttons', () => {
    expect(spot([{ x: 0, y: 0, w: 100, h: 100 }], pairAt)).toMatchObject({ at: null, beside: '', alone: false });
  });

  it('stepping clear of the bar never lands it on the other buttons', () => {
    /* The bar covers the panel's top; from the middle of a low panel the play would step down onto the buttons */
    const low = 120, bar: Box = [-500, -60, 900, 40], ctl: Box = [140, low - g - one, 260, low - g];
    const s = playSpot(W, low, 52, 52, g, [], ctl, [bar], undefined);
    const x = s.at === '' ? (W - 52) / 2 : s.at!.includes('is-left') ? g : W - g - 52, y = (s.at === '' ? (low - 52) / 2 : s.at!.includes('is-top') ? g : low - g - 52) + s.lift;
    expect(x < ctl[2] && x + 52 > ctl[0] && y < ctl[3] && y + 52 > ctl[1]).toBe(false);
    expect(y).toBeGreaterThanOrEqual(bar[3]);
  });
});

describe('clear of the reader’s bars', () => {
  it('steps down from the top bar and up from the bottom one, and not at all between them', () => {
    const bars: Box[] = [[-100, -100, 900, 20], [-100, 280, 900, 400]];
    expect(clearOf([10, 5, 54, 49], bars, g)).toBe(23);
    expect(clearOf([10, 250, 54, 294], bars, g)).toBe(-22);
    expect(clearOf([10, 100, 54, 144], bars, g)).toBe(0);
  });
});
