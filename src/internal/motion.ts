export type MotionName = 'instant' | 'fast' | 'base' | 'slow' | 'slower';

const MOTION_MS: Record<MotionName, number> = { instant: 100, fast: 160, base: 240, slow: 360, slower: 560 };

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/* Motion timing read from the motion tokens, so the components and tokens.css agree. Reduced motion: every move is a
   motion-instant fade. A name starting with -- is a component's own animation token: its moment lasts the first time in it. */
export function motionMs(name: MotionName | `--${string}`): number {
  try {
    if (prefersReducedMotion()) name = 'instant';
    const rootStyle = getComputedStyle(document.documentElement);
    if (name.startsWith('--')) {
      const t = rootStyle.getPropertyValue(name).match(/(\d*\.?\d+)(ms|s)\b/);
      if (t) return t[2] === 'ms' ? parseFloat(t[1]) : parseFloat(t[1]) * 1000;
      return MOTION_MS.base;
    }
    const raw = rootStyle.getPropertyValue('--motion-' + name).trim();
    const v = parseFloat(raw);
    if (v > 0) return /ms$/.test(raw) ? v : v * 1000;
  } catch {
    /* No document (server rendering): the scale's own value */
  }
  return MOTION_MS[name as MotionName] ?? MOTION_MS.base;
}

/** A time token in ms ("560ms", "0.56s"), read as it resolves on the page; `fallback` without a document or a value. */
export function tokenMs(name: `--${string}`, fallback: number): number {
  try {
    const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    const v = parseFloat(raw);
    if (!(v >= 0)) return fallback;
    return /ms$/.test(raw) ? v : /s$/.test(raw) ? v * 1000 : v;
  } catch {
    return fallback;
  }
}

/** An easing token (a cubic-bezier) as a function of 0–1, for motion a script drives (a Shelf's page turn). */
export function tokenEase(name: `--${string}`): (x: number) => number {
  let m: RegExpExecArray | null = null;
  try {
    m = /cubic-bezier\(([^)]+)\)/.exec(getComputedStyle(document.documentElement).getPropertyValue(name));
  } catch {
    m = null;
  }
  const [x1, y1, x2, y2] = m ? m[1].split(',').map(parseFloat) : [0.2, 0, 0, 1];
  const at = (a: number, b: number, t: number) => 3 * a * t * (1 - t) * (1 - t) + 3 * b * t * t * (1 - t) + t * t * t;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0, hi = 1, t = x;
    for (let i = 0; i < 24; i++) {
      t = (lo + hi) / 2;
      if (at(x1, x2, t) < x) lo = t;
      else hi = t;
    }
    return at(y1, y2, t);
  };
}
