import { useEffect, useLayoutEffect, useReducer, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { tokenEase, tokenMs } from '../../internal/motion';
import { posAt, type RowSize, type Stop } from './rowLayout';

/* Each page rises a step after the one nearer the middle, six steps at most */
const ROW_STEP_MS = 30, ROW_STEPS = 6;
/* A drag shorter than this is a press; a flick runs on by this much of its speed; the wheel rests after this long */
const DRAG_PX = 6, FLICK_MS = 180, FLICK_TRAIL_MS = 90, WHEEL_REST_MS = 140;

type Moving = 'pos' | 'open' | 'rise';
interface Glide { from: number; to: number; ms: number; ease: (x: number) => number; at: number | null }
interface Motion {
  /** The stop in the middle of the row; between two while it moves. */
  pos: number;
  /** 0 shut, 1 open. */
  open: number;
  /** How long the pages have been rising, in ms. */
  rise: number;
  /** The stop the reader was on before the row moved, marked on the slider. */
  from: number;
  go: Partial<Record<Moving, Glide>>;
  raf: number;
  held: false | 'slider' | 'row' | 'wheel';
  grab: { x: number; pos: number; trail: [number, number][] } | null;
  /** The row was dragged since it was last pressed, so the press that ends here isn't one. */
  moved: boolean;
  wheelTo?: number;
  wheelT?: ReturnType<typeof setTimeout>;
  /** Focus goes to the open page once it's drawn. */
  follow: boolean;
}

/* The browser may have let the pointer go already; a drag inside the element works without it */
function capture(e: PointerEvent<HTMLElement>) {
  try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* as above */ }
}

/** Whether the viewer asks for less motion, kept as it changes. */
function useCalm(): boolean {
  const query = () => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null);
  const [calm, setCalm] = useState(() => !!query()?.matches);
  useEffect(() => {
    const q = query();
    if (!q?.addEventListener) return undefined;
    const change = () => setCalm(q.matches);
    q.addEventListener('change', change);
    return () => q.removeEventListener('change', change);
  }, []);
  return calm;
}

/* The row's motion, read once from the tokens: it opens on ease-enter, closes on ease-exit and settles on ease-standard */
const readTimes = () => ({
  openMs: tokenMs('--motion-slow', 360), closeMs: tokenMs('--motion-base', 240), settleMs: tokenMs('--motion-base', 240), calmMs: tokenMs('--motion-instant', 100),
  enter: tokenEase('--ease-enter'), exit: tokenEase('--ease-exit'), settle: tokenEase('--ease-standard'),
});

export interface RowOptions {
  stops: Stop[];
  /** The stop the reader is on. */
  index: number;
  rtl: boolean;
  open: boolean;
  size: RowSize;
  /** A board holds the row still. */
  still: boolean;
  onGo(page: number): void;
  onOpen(open: boolean): void;
}

/* The slider and the row of pages are one thing in two sizes: both show `pos`, and dragging either moves both. Wherever it settles,
   that page opens, and only then. The slider's own keys are here; Left, Right, Home and End are the reader's. */
export function useRow(o: RowOptions) {
  const { stops, index, rtl, open, size, still } = o;
  const now = useRef(o);
  now.current = o;
  const calm = useCalm(), dir = rtl ? -1 : 1, last = stops.length - 1;
  const [times] = useState(readTimes), force = useReducer((n: number) => n + 1, 0)[1], [dragging, setDragging] = useState(false);
  const m = useRef<Motion>({ pos: index, open: open ? 1 : 0, rise: open ? Infinity : 0, from: index, go: {}, raf: 0, held: false, grab: null, moved: false, follow: false }).current;
  const slider = useRef<HTMLDivElement>(null), row = useRef<HTMLDivElement>(null), button = useRef<HTMLButtonElement & HTMLAnchorElement>(null);
  const clamp = (p: number) => Math.max(0, Math.min(last, p));

  function tick(t: number) {
    m.raf = 0;
    for (const k of Object.keys(m.go) as Moving[]) {
      const g = m.go[k]!;
      if (g.at === null) g.at = t;
      const u = (t - g.at) / g.ms;
      if (u >= 1) { m[k] = g.to; delete m.go[k]; }
      else m[k] = g.from + (g.to - g.from) * g.ease(Math.max(0, u));
    }
    force();
    if (Object.keys(m.go).length) m.raf = requestAnimationFrame(tick);
  }
  function glide(k: Moving, to: number, ms: number, ease: (x: number) => number) {
    if (!ms || m[k] === to) { m[k] = to; delete m.go[k]; force(); return; }
    m.go[k] = { from: m[k], to, ms, ease, at: null };
    if (!m.raf) m.raf = requestAnimationFrame(tick);
  }
  const rest = (to: number) => glide('pos', to, calm ? 0 : times.settleMs, times.settle);
  function put(p: number) { delete m.go.pos; m.pos = calm ? Math.round(clamp(p)) : clamp(p); force(); }
  function settle(p: number, flick = false) {
    const to = Math.round(clamp(p));
    m.held = false;
    if (flick) glide('pos', to, calm ? 0 : times.openMs, times.enter); else rest(to);
    if (to !== now.current.index) now.current.onGo(now.current.stops[to].first);
  }
  const live = useRef({ put, settle, clamp });
  live.current = { put, settle, clamp };

  useEffect(() => () => { cancelAnimationFrame(m.raf); clearTimeout(m.wheelT); m.raf = 0; }, []);
  /* One page or two is another row: it starts on the open page rather than gliding there */
  useLayoutEffect(() => { m.pos = index; m.from = index; delete m.go.pos; force(); }, [stops.length, rtl]);
  useLayoutEffect(() => {
    if (!m.held && m.go.pos?.to !== index) rest(index);
    /* A key turned the page from inside the row: focus goes with it */
    if (row.current?.contains(document.activeElement)) { m.follow = true; force(); }
  }, [index]);
  const first = useRef(true);
  useLayoutEffect(() => {
    if (first.current) { first.current = false; return; }
    if (still) return;
    if (open) {
      if (!m.held) m.from = index;
      m.rise = 0;
      if (!calm) glide('rise', times.openMs + ROW_STEP_MS * ROW_STEPS, times.openMs + ROW_STEP_MS * ROW_STEPS, (u) => u);
      glide('open', 1, calm ? times.calmMs : times.openMs, calm ? times.settle : times.enter);
    } else {
      m.follow = false;
      if (row.current?.contains(document.activeElement)) button.current?.focus({ preventScroll: true });
      glide('open', 0, calm ? times.calmMs : times.closeMs, calm ? times.settle : times.exit);
    }
  }, [open]);
  useLayoutEffect(() => {
    if (!m.follow || !open) return;
    const at = row.current?.querySelector<HTMLElement>('[aria-current]');
    if (!at || getComputedStyle(at).visibility === 'hidden') return;
    m.follow = false;
    at.focus({ preventScroll: true });
  });

  /* What a drag or the wheel moves the row by, in px, for one stop */
  const pitch = last > 0 ? (stops.reduce((sum, s) => sum + s.wide, 0) / stops.length) * size.rest + size.gap : 1;
  /* React's wheel listener is passive, so it is added here */
  useEffect(() => {
    const el = row.current;
    if (!el || !open) return undefined;
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      const by = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX * dir : e.deltaY) * (e.deltaMode === 1 ? 16 : 1);
      m.held = 'wheel';
      m.wheelTo = live.current.clamp((m.wheelTo ?? m.pos) + by / pitch);
      live.current.put(m.wheelTo);
      clearTimeout(m.wheelT);
      m.wheelT = setTimeout(() => { m.wheelTo = undefined; live.current.settle(m.pos); }, WHEEL_REST_MS);
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, [open, dir, pitch]);

  function seek(e: PointerEvent) {
    const r = slider.current!.getBoundingClientRect(), f = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    put(posAt(stops, (rtl ? 1 - f : f) * stops[last].first));
  }
  const onSlider = {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (e.button) return;
      m.held = 'slider';
      if (!open) m.from = index;
      setDragging(true);
      capture(e);
      seek(e);
      o.onOpen(true);
    },
    onPointerMove: (e: PointerEvent) => { if (m.held === 'slider') seek(e); },
    onPointerUp: () => { if (m.held !== 'slider') return; setDragging(false); settle(m.pos); },
    onPointerCancel: () => { if (m.held !== 'slider') return; setDragging(false); m.held = false; rest(index); },
    onKeyDown: (e: KeyboardEvent) => {
      const by = ({ ArrowUp: 1, ArrowDown: -1, PageUp: 5, PageDown: -5 } as Record<string, number>)[e.key];
      if (!by) return;
      e.preventDefault();
      e.stopPropagation();
      settle(index + by);
    },
  };
  const onRow = {
    onPointerDown: (e: PointerEvent) => { if (e.button) return; m.grab = { x: e.clientX, pos: m.pos, trail: [[e.timeStamp, e.clientX]] }; m.moved = false; },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const g = m.grab;
      if (!g) return;
      const dx = e.clientX - g.x;
      if (!m.moved) {
        if (Math.abs(dx) < DRAG_PX) return;
        m.moved = true;
        m.held = 'row';
        capture(e);
      }
      g.trail = g.trail.filter(([t]) => e.timeStamp - t < FLICK_TRAIL_MS);
      g.trail.push([e.timeStamp, e.clientX]);
      put(g.pos - (dx * dir) / pitch);
    },
    onPointerUp: () => {
      const g = m.grab;
      m.grab = null;
      if (!g || !m.moved) return;
      const [a, b] = [g.trail[0], g.trail[g.trail.length - 1]], speed = b[0] > a[0] ? (b[1] - a[1]) / (b[0] - a[0]) : 0;
      settle(m.pos - (dir * speed * FLICK_MS) / pitch, true);
    },
    onPointerCancel: () => { const g = m.grab; m.grab = null; if (g && m.moved) settle(m.pos); },
  };
  return {
    slider, row, button, calm, dragging, onSlider, onRow,
    pos: clamp(m.pos), open: m.open, from: clamp(m.from),
    /** How far the stop has risen, 0 to 1. */
    risen: (i: number) => (calm ? 1 : times.enter((m.rise - Math.min(ROW_STEPS, Math.abs(i - m.pos)) * ROW_STEP_MS) / times.openMs)),
    /** A page of the row pressed. A drag that ends on one isn't a press; a key always is (its click has no `detail`). */
    press: (i: number, detail: number) => { if (m.moved && detail) { m.moved = false; return; } settle(i); o.onOpen(false); },
    /** Pages pressed. Opened by a key, the row takes focus to the open page. */
    toggle: (detail: number) => { if (!open && !detail) m.follow = true; o.onOpen(!open); },
  };
}
