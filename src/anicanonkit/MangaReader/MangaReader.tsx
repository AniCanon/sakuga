import { Fragment, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from 'react';
import { Button, Dialog, IconButton, List, ListRow, MediaCard, Popover, SegmentedControl, Thumb, VideoPlayer } from '@anicanon/sakuga/ui';
import { cx } from '../../internal/cx';
import { slots } from '../../internal/slots';
import { announce } from '../../internal/live';
import { useWords } from '../../internal/words';
import { MangaPage } from '../MangaPage/MangaPage';
import { words as ownWords } from './words';
import '../../base.css';
import '../../ui/IconButton/IconButton.css';
import '../../ui/Thumb/Thumb.css';
import './MangaReader.css';
import { pictureNet } from '../../internal/picture';

/** One page of an issue in the reader: its art, and the panels that move, placed in percent of the page. */
export interface ReaderPage {
  /** The page's art. */
  image?: string;
  /** A smaller picture for the pages strip; the art otherwise. */
  thumb?: string;
  /** Describes the page; "Page {n}" otherwise. */
  alt?: string;
  /** Moving panels over the art, in percent of the page, each played the way it was published. */
  panels?: ReaderPanel[];
  /** It didn't load: its frame keeps its place and says so, with Try again. */
  failed?: { onRetry?: () => void };
}

/** A moving panel, placed in percent of its page, played the way it was published. */
export interface ReaderPanel {
  /** Its left edge, in percent of the page. */
  x: number;
  /** Its top edge, in percent of the page. */
  y: number;
  /** Its width, in percent of the page. */
  w: number;
  /** Its height, in percent of the page. */
  h: number;
  /** The video it plays in place. */
  src: string;
  /** Its still: shown before it plays, and alone when it plays full screen only. */
  poster?: string;
  /** Names the panel, here and full screen ("Page 2, panel 1"). */
  alt?: string;
  /** The panel's shape: points [x, y] in percent of the panel, for a slanted or cut panel. Left out, it plays as its box. */
  clip?: [number, number][];
  /** It has sound: it plays silent, and the viewer can turn the sound on. Full screen it plays with sound. */
  sound?: boolean;
  /** false: with `sound`, it starts with its sound on (silent still if the browser won't allow it). */
  muted?: boolean;
  /** false: with `sound`, it plays silent in place with no sound button, whatever `muted` says; full screen it has its sound. */
  unmute?: boolean;
  /** false: plays once and stays on its last frame. */
  loop?: boolean;
  /** inline: plays in place (the default). both: in place, and full screen on a press. fullscreen: the still, and plays full screen only. */
  mode?: 'inline' | 'both' | 'fullscreen';
  /** false: waits for a press to play. Reduced motion waits too. */
  autoplay?: boolean;
  /** The full-screen video, when it differs from the inline one. */
  fullSrc?: string;
}

export interface MangaReaderProps {
  /** The issue's title. */
  title: string;
  /** "Issue 1 · Aya Mori". */
  meta?: string;
  /** The series' name: the logo's words. */
  series?: string;
  /** The series' logo. */
  logo?: string;
  /** The pages; page 0 is the cover. */
  pages: ReaderPage[];
  /** Pages in the issue, the number after the cover; the pages' count otherwise. */
  total?: number;
  /** Drives the open page; with onPage. */
  page?: number;
  /** The page it opens on. */
  defaultPage?: number;
  /** Called with the page turned to. */
  onPage?(page: number): void;
  /** The issue's own direction, where the viewer starts. */
  defaultDirection?: 'ltr' | 'rtl';
  /** Drives the direction; with onDirection. */
  direction?: 'ltr' | 'rtl';
  /** Called with the direction chosen. */
  onDirection?(dir: 'ltr' | 'rtl'): void;
  /** The issue's end, a page after the last that the reader turns onto: likes, My list, Share, Comments. It scrolls on its own; back returns to the last page. */
  end?: ReactNode;
  /** Slot: `slot="end"`, the end page given as a child, as on a canvas. `end` wins when both are given. */
  children?: ReactNode;
  /** The next issue in the series: Read next. */
  next?: { title: string; meta?: string; image?: string; href?: string; onClick?(): void };
  /** The reader's own actions (Like, Save, Share): in the header before the direction on a desk; in Reading options on a phone, unless compactActions. */
  actions?: ReactNode;
  /** On a phone, what Reading options shows under the direction in place of `actions`: rows such as Like and My list. */
  compactActions?: ReactNode;
  /** Runs on close and on Escape. */
  onClose?(): void;
  /** Where close goes: the issue's or the series' page. */
  closeHref?: string;
  /** One page or two. `auto`, the default, shows two where the window is wider than tall and the page size is the whole page. With onLayout it is the person's pick; `spread` is its forced form for a board. */
  layout?: 'auto' | 'one' | 'two';
  /** The layout it opens with. */
  defaultLayout?: 'auto' | 'one' | 'two';
  /** Called with one page or two, picked in Reading options. */
  onLayout?(layout: 'one' | 'two'): void;
  /** On a desk: the whole page in the window's height, or the page filling the width (at most 1100 px a page) and scrolled down. */
  fit?: 'page' | 'width';
  /** The page size it opens with. */
  defaultFit?: 'page' | 'width';
  /** Called with the page size picked in Reading options. */
  onFit?(fit: 'page' | 'width'): void;
  /** On a desk, how close the page is: scale 1 is the page size; x and y are the point in view, as fractions of the pages. Double-click, + and -, or a pinch change it. */
  zoom?: ReaderZoom;
  /** Called as the zoom changes. */
  onZoom?(zoom: ReaderZoom): void;
  /** Forces the phone form (a board); otherwise from its own size. */
  compact?: boolean;
  /** Forces two pages (a board); otherwise from the layout and where a spread fits. */
  spread?: boolean;
  /** Forces the controls shown or hidden (a board). On a desk, false is the reader at rest, its controls gone. */
  chrome?: boolean;
  /** Draws Reading options open on a desk (a board). */
  optionsOpen?: boolean;
  /** Extra class on the root element. */
  className?: string;
  /** Inline style on the root element. */
  style?: CSSProperties;
}

/** How close a desk reader is: scale 1 is the page size; x and y are the point in view, as fractions of the pages. */
export interface ReaderZoom { scale: number; x: number; y: number }

const READER_COMPACT_W = 900, READER_COMPACT_H = 600, PAGE_W = 1448, PAGE_H = 2048;
/* Fill the width stops at this page width; + and - step through these; a pinch or the wheel goes up to the max. The desk's controls
   leave after the idle time */
const READER_FILL_MAX = 1100, READER_ZOOMS = [1, 1.5, 2, 3], READER_ZOOM_MAX = 4, READER_IDLE_MS = 2500;
const NO_ZOOM: ReaderZoom = { scale: 1, x: 0.5, y: 0.5 };

/** A page's width over its height, as the strip draws it (1 / 1.414). */
const READER_PAGE = 1 / 1.414;

const stillNow = () => typeof window !== 'undefined' && !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

/* A moving panel on its page, played the way it was published: in place, silent and looping (the viewer can turn on its sound), in
   place with a full-screen play, or full screen only. One that doesn't autoplay, or any under reduced motion, waits for a press. The
   video is clipped to the panel's shape; its buttons stay inside the panel's box, so a slant never cuts one off. A panel set to
   start with its sound on plays silent if the browser refuses that, and its button offers the sound; one whose sound is never
   offered in place stays silent there, since sound with no button to stop it is never right. */
function ReaderPanelView({ panel, paused, onOpen }: { panel: ReaderPanel; paused: boolean; onOpen: (panel: ReaderPanel) => void }) {
  const tx = useWords(ownWords);
  const v = useRef<HTMLVideoElement>(null);
  const mode = panel.mode || 'inline';
  const [still] = useState(stillNow);
  const waits = still || panel.autoplay === false;
  const audible = !!panel.sound && panel.unmute !== false;
  const [on, setOn] = useState(!waits), [quiet, setQuiet] = useState(!audible || panel.muted !== false);
  // Its sound is set before it plays, so a browser that won't play it with sound says so to the play
  useEffect(() => { if (v.current) v.current.muted = quiet; }, [quiet]);
  useEffect(() => {
    const el = v.current;
    if (!el) return;
    if (!on || paused) { el.pause(); return; }
    el.play()?.catch(() => {
      if (el.muted) return;
      el.muted = true;
      setQuiet(true);
      el.play()?.catch(() => {});
    });
  }, [on, paused]);
  const shape: CSSProperties | undefined = panel.clip && panel.clip.length > 2 ? { clipPath: 'polygon(' + panel.clip.map((c) => c[0] + '% ' + c[1] + '%').join(', ') + ')' } : undefined;
  const stop = (fn: () => void) => (e: MouseEvent) => { e.stopPropagation(); fn(); };
  const open = () => onOpen(panel);
  const box = { left: panel.x + '%', top: panel.y + '%', width: panel.w + '%', height: panel.h + '%' };
  if (mode === 'fullscreen') {
    return (
      <span className="sk-reader__panel is-still" style={box}>
        {panel.poster && <img src={panel.poster} alt="" style={shape} />}
        <span className="sk-reader__panelmid">
          <Button variant="media-secondary" icon="fullscreen" aria-label={tx('playPanelFull')} onClick={stop(open)}>{tx('playFullScreen')}</Button>
        </span>
      </span>
    );
  }
  return (
    <span className="sk-reader__panel" style={box}>
      <video ref={v} src={panel.src} poster={panel.poster} muted loop={panel.loop !== false} playsInline preload="metadata" aria-label={panel.alt} style={shape} />
      {waits && !on && (
        <span className="sk-reader__panelmid">
          <IconButton variant="media" size="lg" icon="play" label={tx('playPanel')} onClick={stop(() => setOn(true))} />
        </span>
      )}
      {((waits && on) || audible || mode === 'both') && (
        <span className="sk-reader__panelctl">
          {waits && on && <IconButton variant="media" icon="pause" label={tx('pausePanel')} onClick={stop(() => setOn(false))} />}
          {audible && (
            <IconButton variant="media" icon={quiet ? 'volume-off' : 'volume'} pressed={!quiet} label={tx(quiet ? 'soundOn' : 'soundOff')} onClick={stop(() => setQuiet(!quiet))} />
          )}
          {mode === 'both' && <IconButton variant="media" icon="fullscreen" label={tx('playPanelFull')} onClick={stop(open)} />}
        </span>
      )}
    </span>
  );
}

/* A panel played full screen over the reader: its name and the issue's, Close (or Escape), and the clip in VideoPlayer with its own
   sound, time and pause. It starts playing, with sound when the panel has it; closing returns the press to where it was. */
function ReaderFull({ panel, title, onClose }: { panel: ReaderPanel; title: string; onClose: () => void }) {
  const tx = useWords(ownWords);
  const closeRef = useRef<HTMLButtonElement & HTMLAnchorElement>(null), back = useRef(typeof document !== 'undefined' ? (document.activeElement as HTMLElement | null) : null);
  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
    const b = back.current;
    return () => { b?.focus?.({ preventScroll: true }); };
  }, []);
  const keys = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onClose(); } };
  const ratio = panel.w > 0 && panel.h > 0 ? (panel.w / panel.h) * READER_PAGE : undefined;
  return (
    <div className="sk-reader__full" role="dialog" aria-modal="true" aria-label={tx('panelFull', { name: panel.alt || '' })} onKeyDown={keys}>
      <div className="sk-reader__fullbar">
        <span className="sk-reader__names">
          {panel.alt && <span className="sk-reader__title">{panel.alt}</span>}
          {title && <span className="sk-reader__meta">{title}</span>}
        </span>
        <span className="sk-reader__gap" />
        <IconButton ref={closeRef} variant="media" icon="close" label={tx('close')} onClick={onClose} />
      </div>
      <div className="sk-reader__fullroom">
        {/* onMedia makes the source the reader's own (VideoPlayer sets none then), so it is set here before playing */}
        <VideoPlayer src={panel.fullSrc || panel.src} poster={panel.poster} ratio={ratio} muted={!panel.sound} alt={panel.alt} fill
          onMedia={(el) => { if (!el) return; el.src = panel.fullSrc || panel.src; el.play()?.catch(() => {}); }} />
      </div>
    </div>
  );
}

interface ReaderState {
  page: number; dir: 'ltr' | 'rtl'; chrome: boolean; opts: boolean; full: boolean; w: number; h: number;
  layout: 'auto' | 'one' | 'two'; fit: 'page' | 'width'; zoom: ReaderZoom; idle: boolean; deskOpts: boolean; panning?: boolean;
}

/**
 * MangaReader reads an issue as it was drawn: the cover alone, then the pages in spreads where two fit (one page on a phone held
 * upright), in the issue's reading direction, which the viewer can change. A media surface, dark in both themes.
 *
 * Not for the issue as the editor sees it, with its page turns (`IssueStrip`); one page at its trim in the editor (`MangaPage`);
 * an episode (`VideoPlayer`).
 *
 * Accessibility: A region named "{title}, reader", taking the keys while focus is in it. The open page or pages are a group named
 * for them, each picture named by its `alt`; the count is said through Sakuga's live region as it changes. Close, the turns ("Next
 * page", "Previous page", named for the direction they go; at the first or last page they say they are unavailable and keep focus),
 * the direction (a group of two pressed buttons), full screen and each strip thumbnail ("Go to page 3", the open one pressed) are
 * buttons; the strip keeps the open page in view. On a phone, the middle of the page is a button that shows or hides the controls,
 * and Reading options is a dialog. Video panels start silent, the viewer can turn a panel's sound on, and full screen is a dialog that
 * takes focus and gives it back on close; under reduced motion no panel plays until asked.
 *
 * @version 1.7
 * @see README.md for when to use it, its states and its accessibility in full.
 */
export function MangaReader(props: MangaReaderProps) {
  const tx = useWords(ownWords);
  const root = useRef<HTMLDivElement>(null), stage = useRef<HTMLDivElement>(null), stripRef = useRef<HTMLElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null), optBtn = useRef<HTMLButtonElement & HTMLAnchorElement>(null);
  const [room, setRoom] = useState({ w: 0, h: 0 });
  const pages = props.pages || [], last = pages.length - 1, total = props.total || last, endNode = props.end || slots(props.children).get('end'), hasEnd = !!endNode, endK = last + 1;
  const [s, setS] = useState<ReaderState>({
    page: props.defaultPage || 0, dir: props.defaultDirection || 'ltr', chrome: true, opts: false, full: false, w: 0, h: 0,
    layout: props.defaultLayout || 'auto', fit: props.defaultFit || 'page', zoom: NO_ZOOM, idle: false, deskOpts: false,
  });
  const spreadEl = useRef<HTMLDivElement>(null), pan = useRef<{ x: number; y: number; zx: number; zy: number } | null>(null);
  const idleT = useRef<ReturnType<typeof setTimeout>>(), sayT = useRef<ReturnType<typeof setTimeout>>(), deskOptBtn = useRef<HTMLButtonElement & HTMLAnchorElement>(null);
  const wheelRef = useRef<((e: WheelEvent) => void) | null>(null);
  const set = (o: Partial<ReaderState>) => setS((p) => ({ ...p, ...o }));
  /* The panel playing full screen over the reader, if any; the panels on the page wait while it plays */
  const [fullPanel, setFullPanel] = useState<ReaderPanel | null>(null);
  useLayoutEffect(() => {
    const el = root.current, sg = stage.current;
    if (!el || !sg || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => set({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    /* The room the pages have: the stage less its padding and, on a desk, the turn buttons beside the spread */
    const ro2 = new ResizeObserver(() => {
      const cs = getComputedStyle(sg);
      let tw = 0;
      /* On a desk the turns float over the stage, so they take no room */
      sg.querySelectorAll<HTMLElement>(':scope > .sk-reader__turn').forEach((t) => { if (getComputedStyle(t).position !== 'absolute') tw += t.offsetWidth + parseFloat(cs.columnGap || '0'); });
      setRoom({ w: sg.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - tw, h: sg.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) });
    });
    ro2.observe(sg);
    return () => { ro.disconnect(); ro2.disconnect(); };
  }, []);
  useEffect(() => {
    const onFull = () => set({ full: document.fullscreenElement === root.current });
    document.addEventListener('fullscreenchange', onFull);
    return () => document.removeEventListener('fullscreenchange', onFull);
  }, []);
  /* Ctrl or Cmd with the wheel (a trackpad's pinch) zooms the page; React's wheel listener is passive, so it is added here */
  useEffect(() => {
    const sg = stage.current;
    if (!sg) return undefined;
    const wheel = (e: WheelEvent) => { if (!(e.ctrlKey || e.metaKey) || !wheelRef.current) return; e.preventDefault(); wheelRef.current(e); };
    sg.addEventListener('wheel', wheel, { passive: false });
    return () => { sg.removeEventListener('wheel', wheel); clearTimeout(idleT.current); clearTimeout(sayT.current); };
  }, []);
  const raw = props.page !== undefined ? props.page : s.page, dir = props.direction || s.dir, rtl = dir === 'rtl';
  const compact = props.compact !== undefined ? !!props.compact : s.w > 0 && (s.w < READER_COMPACT_W || s.h < READER_COMPACT_H);
  const layout = props.layout || s.layout, fit = compact ? 'page' : (props.fit || s.fit);
  /* Two pages where a spread fits (wider than it is tall); upright on a phone, one. Filling the width is one page at a time */
  const spread = props.spread !== undefined ? !!props.spread : layout === 'one' ? false : layout === 'two' ? (!compact || s.w > s.h) : fit === 'width' ? false : !compact || s.w > s.h;
  const zoom = compact ? NO_ZOOM : (props.zoom || s.zoom), zoomed = zoom.scale > 1;
  const optsOpen = props.optionsOpen !== undefined ? !!props.optionsOpen : s.deskOpts;
  /* On a desk the controls leave while the person reads, and come back on a move, a key or focus */
  const chrome = props.chrome !== undefined ? !!props.chrome : compact ? s.chrome : (!s.idle || optsOpen);
  /* `end` is one more step after the last page: the page index past the last */
  const onEnd = hasEnd && raw > last;
  const page = spread && raw > 1 && raw % 2 === 0 && !onEnd ? raw - 1 : Math.max(0, Math.min(last, raw));
  const shown = spread && page > 0 ? [page, page + 1].filter((k) => k <= last) : [page];
  function go(k: number) {
    k = Math.max(0, Math.min(hasEnd ? endK : last, k));
    if (k <= last) k = spread && k > 1 && k % 2 === 0 ? k - 1 : k;
    if (k === (onEnd ? endK : page)) return;
    if (props.page === undefined) set({ page: k });
    if (props.onPage) props.onPage(k);
    setZoom(1);
    if (stage.current) stage.current.scrollTop = 0;
  }
  function setZoom(scale: number, x?: number, y?: number) {
    scale = Math.max(1, Math.min(READER_ZOOM_MAX, scale));
    const half = 0.5 / scale;
    const z = scale === 1 ? NO_ZOOM : { scale, x: Math.max(half, Math.min(1 - half, x === undefined ? zoom.x : x)), y: Math.max(half, Math.min(1 - half, y === undefined ? zoom.y : y)) };
    if (z.scale === zoom.scale && z.x === zoom.x && z.y === zoom.y) return;
    if (!props.zoom) set({ zoom: z });
    if (props.onZoom) props.onZoom(z);
    /* Said once the zoom settles, never per wheel tick or pinch frame, as a rounded level */
    if (z.scale !== zoom.scale) {
      clearTimeout(sayT.current);
      sayT.current = setTimeout(() => announce(z.scale === 1 ? tx('zoomedOut') : tx('zoomedIn', { n: Math.round(z.scale * 10) / 10 })), 400);
    }
  }
  /* The point under the pointer stays under it: f is its place on the pages, the new centre moves toward it by the change in scale */
  function zoomAt(scale: number, cx0: number, cy0: number) {
    const el = spreadEl.current;
    if (!el) { setZoom(scale); return; }
    const b = el.getBoundingClientRect(), r = zoom.scale / Math.max(1, Math.min(READER_ZOOM_MAX, scale));
    const fx = (cx0 - b.left) / b.width, fy = (cy0 - b.top) / b.height;
    setZoom(scale, fx - (fx - zoom.x) * r, fy - (fy - zoom.y) * r);
  }
  function step(dir: number) {
    const up = READER_ZOOMS.filter((z) => z > zoom.scale), down = READER_ZOOMS.filter((z) => z < zoom.scale);
    setZoom(dir > 0 ? (up.length ? up[0] : READER_ZOOM_MAX) : (down.length ? down[down.length - 1] : 1));
  }
  function pickLayout(v: string) {
    const l = v === 'one' ? 'one' : 'two';
    if (!props.layout) set({ layout: l, page: shown[0] });
    if (props.onLayout) props.onLayout(l);
    setZoom(1);
  }
  function pickFit(v: string) {
    const f = v === 'width' ? 'width' : 'page';
    if (!props.fit) set({ fit: f });
    if (props.onFit) props.onFit(f);
    setZoom(1);
    if (stage.current) stage.current.scrollTop = 0;
  }
  /* The controls stay while focus is in them or in Reading options */
  function wake() {
    if (compact) return;
    if (s.idle) set({ idle: false });
    clearTimeout(idleT.current);
    idleT.current = setTimeout(() => {
      const r = root.current, a = document.activeElement;
      if (r && a && r.contains(a) && a.closest('.sk-reader__head,.sk-reader__foot,.sk-popover')) return;
      set({ idle: true });
    }, READER_IDLE_MS);
  }
  /* A desk reader opened and left alone lets its controls go too */
  useEffect(() => { if (props.chrome === undefined && !compact) wake(); }, [compact]);
  const canFwd = !onEnd && (shown[shown.length - 1] < last || hasEnd), canBack = onEnd || page > 0;
  const fwd = () => {
    if (!canFwd) return;
    if (shown[shown.length - 1] >= last) go(endK);
    else go(spread ? (page === 0 ? 1 : page + 2) : page + 1);
  };
  const bwd = () => {
    if (!canBack) return;
    if (onEnd) go(last);
    else go(spread ? (page <= 1 ? 0 : page - 2) : page - 1);
  };
  /* Left and Right turn the way the pages lie, so in right-to-left Left goes forward */
  const left = rtl ? fwd : bwd, right = rtl ? bwd : fwd, leftOn = rtl ? canFwd : canBack, rightOn = rtl ? canBack : canFwd;
  function pickDir(v: string) {
    const d = v === 'rtl' ? 'rtl' : 'ltr';
    if (!props.direction) set({ dir: d });
    if (props.onDirection) props.onDirection(d);
  }
  function full() {
    const r = root.current;
    if (!r) return;
    const p = document.fullscreenElement === r ? document.exitFullscreen() : r.requestFullscreen?.();
    p?.catch(() => {});
  }
  function keys(e: KeyboardEvent<HTMLDivElement>) {
    /* Keys typed into a field, or already taken by a menu or list inside the reader (the end page's comments), stay theirs */
    if (e.defaultPrevented || (e.target as HTMLElement).closest('.sk-dialog,.sk-seg,input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="menu"],[role="listbox"]')) return;
    const k = e.key;
    if (k === 'ArrowLeft') { e.preventDefault(); left(); }
    else if (k === 'ArrowRight') { e.preventDefault(); right(); }
    else if (k === 'Home') { e.preventDefault(); go(0); }
    else if (k === 'End') { e.preventDefault(); go(last); }
    else if (k === 'f' || k === 'F') { e.preventDefault(); full(); }
    else if (!compact && !onEnd && (k === '+' || k === '=')) { e.preventDefault(); step(1); }
    else if (!compact && !onEnd && k === '-') { e.preventDefault(); step(-1); }
    else if (!compact && k === '0') { e.preventDefault(); setZoom(1); }
    else if (k === 'Escape' && zoomed) { e.preventDefault(); setZoom(1); }
    else if (!compact && fit === 'width' && !zoomed && (k === 'ArrowDown' || k === 'ArrowUp' || k === ' ') && stage.current) {
      /* Filling the width, the page is read downward: Space at the bottom turns it */
      const sg = stage.current, by = sg.clientHeight * 0.8 * (k === 'ArrowUp' || e.shiftKey ? -1 : 1);
      e.preventDefault();
      if (k === ' ' && by > 0 && sg.scrollTop + sg.clientHeight >= sg.scrollHeight - 2) fwd(); else sg.scrollBy({ top: by });
    }
    else if (k === 'Escape' && props.onClose && !document.fullscreenElement) props.onClose();
  }
  const name = (k: number) => (k === 0 ? tx('coverPage') : tx('pageNumber', { n: k }));
  const label = onEnd ? tx('readerEnd') : shown.length === 2 ? tx('pagesOfTotal', { from: shown[0], to: shown[1], total }) : page === 0 ? tx('coverOfTotal', { count: total }) : tx('pageOf', { n: page, total });
  const short = onEnd ? tx('readerEnd') : shown.length === 2 ? shown[0] + '–' + shown[1] + ' / ' + total : page === 0 ? tx('coverPage') : page + ' / ' + total;
  const ordered = rtl ? shown.slice().reverse() : shown;
  /* MangaPage at the largest width the room holds for this many pages, at the page's trim */
  const pw = Math.max(1, Math.floor(fit === 'width' && !onEnd ? Math.min(READER_FILL_MAX, room.w / ordered.length) : Math.min(room.h * PAGE_W / PAGE_H, room.w / ordered.length)));
  wheelRef.current = compact || onEnd ? null : (e: WheelEvent) => zoomAt(zoom.scale * Math.exp(-e.deltaY * 0.01), e.clientX, e.clientY);
  const leaves = ordered.map((k, i) => {
    const pg = pages[k] || {};
    if (pg.failed) {
      return (
        <span key={k} className="sk-reader__failedpage">
          <MangaPage className={cx('sk-reader__page is-failed', ordered.length === 2 && (i === 0 ? 'is-left' : 'is-right'))} blank label={name(k)} width={pw} />
          <span className="sk-reader__failed" role="alert">
            <span>{tx('pageFailed')}</span>
            <Button variant="media-secondary" size="sm" onClick={pg.failed.onRetry}>{tx('tryAgain')}</Button>
          </span>
        </span>
      );
    }
    return (
      <MangaPage key={k} className={cx('sk-reader__page', ordered.length === 2 && (i === 0 ? 'is-left' : 'is-right'))} image={pg.image} label={pg.alt || name(k)} width={pw}>
        {(pg.panels || []).filter((pn) => pn.src).map((pn, j) => <ReaderPanelView key={j} panel={pn} paused={!!fullPanel} onOpen={setFullPanel} />)}
      </MangaPage>
    );
  });
  const said = useRef(label);
  useEffect(() => { if (said.current !== label) { said.current = label; announce(label); } }, [label]);
  const dirs = [{ label: tx('leftToRight'), value: 'ltr' }, { label: tx('rightToLeft'), value: 'rtl' }];
  const seg = <SegmentedControl variant="media" label={tx('readingDirection')} options={dirs} value={dir} onChange={pickDir} fullWidth={compact} />;
  /* The pages strip: every page on a desk; on a phone a window of eight round the open page, the open one larger */
  let all = pages.map((_, k) => k);
  if (compact && !spread) {
    const W = 8, from = Math.max(0, Math.min(pages.length - W, page - 3));
    all = all.slice(Math.max(0, from), Math.max(0, from) + W);
  }
  if (rtl) all = all.slice().reverse();
  useEffect(() => {
    const el = stripRef.current, c = el && el.querySelector<HTMLElement>('.sk-reader__thumb.is-current');
    if (!el || !c) return;
    const to = c.offsetLeft - (el.clientWidth - c.offsetWidth) / 2;
    el.scrollTo({ left: Math.max(0, to), behavior: stillNow() ? 'auto' : 'smooth' });
  }, [page, rtl, compact]);
  const strip = (
    <nav ref={stripRef} className="sk-reader__strip" aria-label={tx('pages')}>
      {all.map((k) => {
        const cur = !onEnd && shown.indexOf(k) >= 0;
        return (
          <span key={k} className={cx('sk-reader__thumb', cur && 'is-current')}>
            <Thumb image={pages[k].thumb || pages[k].image} placeholder={k === 0 ? tx('coverPage') : String(k)} ratio="1 / 1.414" selected={cur}
              label={tx('goToPage', { name: name(k).toLowerCase() })} aria-current={cur ? 'page' : undefined} onClick={() => go(k)} />
          </span>
        );
      })}
    </nav>
  );
  const nx = props.next;
  const next = nx && (!compact || (!canFwd && !onEnd)) && (
    <div className="sk-reader__next">
      {/* A row is a list item, so it stands in a list of one, named for what it offers */}
      <List label={tx('readNext')}>
      <ListRow title={nx.title} href={nx.href} onClick={nx.onClick}>
        <span slot="lead"><MediaCard kind="manga" image={nx.image} width={compact ? 44 : 56} /></span>
        <span slot="main">
          <span className="sk-reader__nextnames">
            <span className="sk-reader__eyebrow">{tx('readNext')}</span>
            <span className="sk-reader__nexttitle">{nx.title}</span>
            {nx.meta && <span className="sk-reader__meta">{nx.meta}</span>}
          </span>
        </span>
      </ListRow>
      </List>
    </div>
  );
  const logo = props.logo && <img {...pictureNet} className="sk-reader__logo" src={props.logo} alt={props.series || ''} />;
  const close = <IconButton variant="media" icon="back" label={tx('closeReader')} onClick={props.onClose} href={props.closeHref} />;
  const live = (
    <span className="sk-reader__count" data-label={label}>
      {compact ? <Fragment><span aria-hidden="true">{short}</span><span className="sk-sr">{label}</span></Fragment> : label}
    </span>
  );
  const turn = (side: 'left' | 'right') => {
    const on = side === 'left' ? leftOn : rightOn, forward = side === 'left' ? rtl : !rtl;
    return (
      <IconButton className="sk-reader__turn" variant="media" size="lg" icon={side === 'left' ? 'back' : 'forward'} iconSize="var(--reader-turn-icon-size)"
        label={tx(forward ? 'nextPage' : 'previousPage')} aria-disabled={on ? undefined : 'true'} onClick={side === 'left' ? left : right} />
    );
  };
  /* A swipe turns the page; on a phone a press at the sides turns it too, in the middle it shows or hides the controls */
  const swipes = {
    onPointerDown: (e: PointerEvent<HTMLDivElement>) => {
      wake();
      /* Zoomed in, a drag moves the page under the window */
      if (zoomed && !compact && !(e.target as HTMLElement).closest('button,a,.sk-reader__panel')) {
        pan.current = { x: e.clientX, y: e.clientY, zx: zoom.x, zy: zoom.y };
        e.currentTarget.setPointerCapture?.(e.pointerId);
        return;
      }
      swipe.current = { x: e.clientX, y: e.clientY };
    },
    onPointerMove: (e: PointerEvent<HTMLDivElement>) => {
      const p0 = pan.current, el = spreadEl.current;
      if (!p0 || !el) return;
      const b = el.getBoundingClientRect();
      if (!s.panning) set({ panning: true });
      setZoom(zoom.scale, p0.zx - (e.clientX - p0.x) / b.width, p0.zy - (e.clientY - p0.y) / b.height);
    },
    onDoubleClick: (e: MouseEvent<HTMLDivElement>) => {
      if (compact || onEnd || (e.target as HTMLElement).closest('.sk-reader__panel,.sk-reader__turn,.sk-reader__failed')) return;
      if (zoomed) setZoom(1); else zoomAt(2, e.clientX, e.clientY);
    },
    onPointerUp: (e: PointerEvent<HTMLDivElement>) => {
      if (pan.current) { pan.current = null; set({ panning: false }); return; }
      const sw = swipe.current;
      swipe.current = null;
      if (!sw) return;
      const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { if (dx < 0) right(); else left(); return; }
      if (!compact || onEnd || (e.target as HTMLElement).closest('.sk-reader__panelctl,.sk-reader__panelmid') || !stage.current) return;
      const b = stage.current.getBoundingClientRect(), x = (e.clientX - b.left) / b.width;
      if (x < 0.28) left(); else if (x > 0.72) right(); else set({ chrome: !s.chrome });
    },
  };
  const opts = compact && (
    <Dialog open={s.opts} title={tx('readingOptions')} className="sk-reader__opts" onClose={() => { set({ opts: false }); optBtn.current?.focus({ preventScroll: true }); }}>
      <div className="sk-reader__optgroup">
        <span className="sk-reader__optlabel">{tx('readingDirection')}</span>
        {!spread && <p className="sk-reader__opthint">{tx('turnSideways')}</p>}
        {seg}
      </div>
      {(props.compactActions || props.actions) && (
        <div className="sk-reader__optgroup sk-reader__optactions">{props.compactActions || <span className="sk-reader__actions">{props.actions}</span>}</div>
      )}
    </Dialog>
  );
  const head = compact
    ? chrome && (
      <header className="sk-reader__bar">
        {close}
        {/* The capsule holds the whole title and where the reader is; on its side the count is the pager's. The actions are in Reading options */}
        <span className="sk-reader__capsule"><h1 className="sk-reader__title">{props.title}</h1><span className="sk-reader__gap" />{!spread && live}</span>
        <IconButton ref={optBtn} variant="media" icon="settings" label={tx('readingOptions')} aria-haspopup="dialog" aria-expanded={s.opts ? 'true' : 'false'} onClick={() => set({ opts: !s.opts })} />
      </header>
    )
    : (
      <header className="sk-reader__head">
        {close}
        {logo}
        <span className="sk-reader__names"><h1 className="sk-reader__title">{props.title}</h1>{props.meta && <span className="sk-reader__meta">{props.meta}</span>}</span>
        <span className="sk-reader__gap" />
        {live}
        <span className="sk-reader__gap" />
        {props.actions && <span className="sk-reader__actions">{props.actions}</span>}
        <span className="sk-reader__optwrap">
          <IconButton ref={deskOptBtn} variant="media" icon="settings" label={tx('readingOptions')} aria-haspopup="dialog" aria-expanded={optsOpen ? 'true' : 'false'}
            onClick={() => set({ deskOpts: !optsOpen })} />
          {optsOpen && (
            <Popover anchored align="end" label={tx('readingOptions')} className="sk-reader__deskopts"
              onClose={() => { set({ deskOpts: false }); deskOptBtn.current?.focus({ preventScroll: true }); }}>
              <div className="sk-reader__optgroup">
                <span className="sk-reader__optlabel">{tx('readingDirection')}</span>
                <SegmentedControl label={tx('readingDirection')} options={dirs} value={dir} onChange={pickDir} fullWidth />
              </div>
              <div className="sk-reader__optgroup">
                <span className="sk-reader__optlabel">{tx('readerPages')}</span>
                <SegmentedControl label={tx('readerPages')} options={[{ label: tx('twoPages'), value: 'two' }, { label: tx('onePage'), value: 'one' }]} value={spread ? 'two' : 'one'} onChange={pickLayout} fullWidth />
              </div>
              <div className="sk-reader__optgroup">
                <span className="sk-reader__optlabel">{tx('pageSize')}</span>
                <SegmentedControl label={tx('pageSize')} options={[{ label: tx('wholePage'), value: 'page' }, { label: tx('fillWidth'), value: 'width' }]} value={fit} onChange={pickFit} fullWidth />
              </div>
            </Popover>
          )}
        </span>
        <IconButton variant="media" icon="fullscreen" pressed={s.full} label={tx('fullScreen')} onClick={full} />
      </header>
    );
  const zoomPill = !compact && zoomed && !onEnd && (
    <div className="sk-reader__zoom">
      <span className="sk-reader__zoomlevel">{tx('zoomLevel', { n: Math.round(zoom.scale * 10) / 10 })}</span>
      <Button variant="media-secondary" size="sm" onClick={() => setZoom(1)}>{tx('wholePage')}</Button>
    </div>
  );
  const foot = compact
    ? chrome && (
      <div className="sk-reader__dock">
        {next}
        {spread
          ? (
            <span className="sk-reader__pager">
              {live}
              <IconButton variant="media" icon="back" label={tx(rtl ? 'nextPage' : 'previousPage')} aria-disabled={leftOn ? undefined : 'true'} onClick={left} />
              <IconButton variant="media" icon="forward" label={tx(rtl ? 'previousPage' : 'nextPage')} aria-disabled={rightOn ? undefined : 'true'} onClick={right} />
            </span>
          )
          : strip}
      </div>
    )
    : <footer className="sk-reader__foot">{strip}{next}</footer>;
  return (
    <div ref={root} data-theme="dark" className={cx('sk-reader', compact && 'is-compact', spread && 'is-spread', !chrome && !onEnd && 'is-bare', onEnd && 'is-end',
      !compact && fit === 'width' && !onEnd && 'is-fill', zoomed && !onEnd && 'is-zoomed', s.panning && 'is-panning', props.className)} role="region"
      aria-label={tx('readerNamed', { name: props.title || '' })} tabIndex={-1} onKeyDown={(e) => { wake(); keys(e); }}
      onPointerMove={props.chrome === undefined ? () => { if (!pan.current) wake(); } : undefined} onFocus={props.chrome === undefined ? wake : undefined} style={props.style}>
      {head}
      <div ref={stage} className="sk-reader__stage" {...swipes}>
        {!compact && turn('left')}
        {onEnd
          ? <div className="sk-reader__end" role="group" aria-label={tx('readerEnd')}>{endNode}</div>
          : (
            <div ref={spreadEl} className="sk-reader__spread" role="group" aria-label={shown.map(name).join(', ')}
              style={{ '--reader-pages': ordered.length, transform: zoomed ? `scale(${zoom.scale}) translate(${(0.5 - zoom.x) * 100}%, ${(0.5 - zoom.y) * 100}%)` : undefined } as CSSProperties}>{leaves}</div>
          )}
        {!compact && turn('right')}
        {compact && !onEnd && <button type="button" className="sk-reader__chrome" aria-label={tx(chrome ? 'hideReaderControls' : 'showReaderControls')} onClick={() => set({ chrome: !s.chrome })} />}
      </div>
      {foot}
      {opts}
      {zoomPill}
      {fullPanel && <ReaderFull panel={fullPanel} title={props.title} onClose={() => setFullPanel(null)} />}
    </div>
  );
}
