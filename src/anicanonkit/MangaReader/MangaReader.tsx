import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type FocusEvent, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from 'react';
import { Button, IconButton } from '@anicanon/sakuga/ui';
import { cx } from '../../internal/cx';
import { slots } from '../../internal/slots';
import { announce } from '../../internal/live';
import { pictureNet } from '../../internal/picture';
import { useWords } from '../../internal/words';
import { MangaPage } from '../MangaPage/MangaPage';
import { PageFinder, type PagesForm } from './PageFinder';
import { ReaderFull } from './ReaderFull';
import { ReaderOptions, ReaderSheet, type ReaderAction } from './ReaderOptions';
import { ReaderPanelView } from './ReaderPanelView';
import { ReadNext, type NextIssue } from './ReadNext';
import { readerStops, type ReaderForm } from './rowLayout';
import { usePageShapes } from './usePageShapes';
import { words as ownWords } from './words';
import '../../base.css';
import '../../ui/IconButton/IconButton.css';
import '../../ui/Menu/Menu.css';
import './MangaReader.css';

export type { ReaderAction } from './ReaderOptions';
export type { PagesForm } from './PageFinder';

/** One page of an issue in the reader: its art, and the panels that move, placed in percent of the page. */
export interface ReaderPage {
  /** The page's art. */
  image?: string;
  /** A small picture for the row of pages; the art otherwise. */
  thumb?: string;
  /** Its height over its width (2048 / 1448), kept everywhere the reader draws it. Left out, it is the issue's `ratio`, else read from the picture once that has loaded. */
  ratio?: number;
  /** Describes the page; "Page {n}" otherwise. */
  alt?: string;
  /** Moving panels over the art, in percent of the page, each played the way it was published. */
  panels?: ReaderPanel[];
  /** A clear picture the page's size with what is drawn above its clips: balloons, captions, sound effects. */
  over?: string;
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
  /** Where the panel has words: boxes in percent of the panel, one per balloon, caption or sound effect, tails included. Its buttons stand clear of them. */
  words?: { x: number; y: number; w: number; h: number }[];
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
  /** Under the title when there is no `series` ("Issue 1 · Aya Mori"). */
  meta?: string;
  /** The series' name, under the title. */
  series?: string;
  /** The series' logo. */
  logo?: string;
  /** The pages; page 0 is the cover. */
  pages: ReaderPage[];
  /** The pages' height over their width, for an issue whose pages share one shape; a page's own `ratio` wins. */
  ratio?: number;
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
  /** The next issue in the series. An issue with no `end` gets an end page that offers it; an `end` offers it itself. */
  next?: NextIssue;
  /** The reader's own actions (Like, Save, Share): in the bar before Reading options on a desk; in Reading options on a phone, unless compactActions. slot="actions" does the same. */
  actions?: ReactNode;
  /** On a phone, what Reading options shows under the direction in place of `actions`: rows such as Like and My list, or your own. */
  compactActions?: ReactNode | (ReaderAction | ReactNode)[];
  /** Runs on close and on Escape. */
  onClose?(): void;
  /** Where close goes: the issue's or the series' page. */
  closeHref?: string;
  /** One page or two. `auto`, the default, shows two where the window is wider than tall. With onLayout it is the person's pick; `spread` is its forced form for a board. */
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
  /** Draws Reading options open (a board). */
  optionsOpen?: boolean;
  /** Drives the row of pages; with onPagesOpen. */
  pagesOpen?: boolean;
  /** Called as the row of pages opens or closes. */
  onPagesOpen?(open: boolean): void;
  /** Draws the row of pages held still (a board). */
  pagesForm?: PagesForm;
  /** Extra class on the root element. */
  className?: string;
  /** Inline style on the root element. */
  style?: CSSProperties;
}

/** How close a desk reader is: scale 1 is the page size; x and y are the point in view, as fractions of the pages. */
export interface ReaderZoom { scale: number; x: number; y: number }

const READER_COMPACT_W = 900, READER_COMPACT_H = 600;
/* Fill the width stops at this page width; + and - step through these; a pinch or the wheel goes up to the max. The desk's bar
   leaves after the idle time */
const READER_FILL_MAX = 1100, READER_ZOOMS = [1, 1.5, 2, 3], READER_ZOOM_MAX = 4, READER_IDLE_MS = 2500;
const NO_ZOOM: ReaderZoom = { scale: 1, x: 0.5, y: 0.5 };
/* Keys typed into a field, or meant for a dialog, menu or list inside the reader (the end page's comments), stay theirs */
const KEEPS_KEYS = '.sk-dialog,.sk-sheet,.sk-popover,input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="menu"],[role="listbox"]';

interface ReaderState {
  page: number; dir: 'ltr' | 'rtl'; chrome: boolean; opts: boolean; row: boolean; full: boolean; w: number; h: number;
  layout: 'auto' | 'one' | 'two'; fit: 'page' | 'width'; zoom: ReaderZoom; idle: boolean; panning?: boolean;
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
 * Pages (pressed while the row is open), full screen and each page of the row ("Go to pages 3–4", the open one the current page) are
 * buttons. The slider is named "Page" and reads the place. Opened by a key, the row puts focus on the open page and gives it back to
 * Pages when it closes; its pages are one stop in the tab order. Reading options is a dialog of radio groups that opens on the current
 * choice, a sheet on a phone, where the middle of the page is a button that shows or hides the bars. Video panels start silent, the
 * viewer can turn a panel's sound on, and full screen is a dialog that takes focus and gives it back on close; under reduced motion no
 * panel plays until asked.
 *
 * @version 2.0
 * @see README.md for when to use it, its states and its accessibility in full.
 */
export function MangaReader(props: MangaReaderProps) {
  const tx = useWords(ownWords);
  const root = useRef<HTMLDivElement>(null), stage = useRef<HTMLDivElement>(null), spreadEl = useRef<HTMLDivElement>(null), optsButton = useRef<HTMLButtonElement & HTMLAnchorElement>(null);
  const [room, setRoom] = useState({ w: 0, h: 0 });
  const pages = props.pages || [], last = pages.length - 1, total = props.total || last;
  /* The end page: the issue's own, or Read next alone where there is only a next issue */
  const sl = slots(props.children), actions = props.actions || sl.get('actions');
  const endNode = props.end || sl.get('end') || (props.next && <ReadNext next={props.next} />), hasEnd = !!endNode, endK = last + 1;
  const [s, setS] = useState<ReaderState>({
    page: props.defaultPage || 0, dir: props.defaultDirection || 'ltr', chrome: true, opts: false, row: false, full: false, w: 0, h: 0,
    layout: props.defaultLayout || 'auto', fit: props.defaultFit || 'page', zoom: NO_ZOOM, idle: false,
  });
  const swipe = useRef<{ x: number; y: number } | 'shut' | null>(null), pan = useRef<{ x: number; y: number; zx: number; zy: number } | null>(null);
  const idleT = useRef<ReturnType<typeof setTimeout>>(), sayT = useRef<ReturnType<typeof setTimeout>>();
  const wheelRef = useRef<((e: WheelEvent) => void) | null>(null);
  const set = (o: Partial<ReaderState>) => setS((p) => ({ ...p, ...o }));
  /* The panel playing full screen over the reader, if any; the panels on the page wait while it plays */
  const [fullPanel, setFullPanel] = useState<{ panel: ReaderPanel; page: number } | null>(null);
  useLayoutEffect(() => {
    const el = root.current, sg = stage.current;
    if (!el || !sg || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => set({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    /* The room the pages have: the stage less its padding */
    const ro2 = new ResizeObserver(() => {
      const cs = getComputedStyle(sg), pad = (side: 'Left' | 'Right' | 'Top' | 'Bottom') => parseFloat(cs[`padding${side}`]) || 0;
      setRoom({ w: sg.clientWidth - pad('Left') - pad('Right'), h: sg.clientHeight - pad('Top') - pad('Bottom') });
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
  const compact = props.compact !== undefined ? !!props.compact : s.w > 0 && (s.w < READER_COMPACT_W || s.h < READER_COMPACT_H), sideways = s.w > s.h;
  /* Two pages where the window is wider than tall; upright on a phone, one */
  const layout = props.layout || s.layout, fit = compact ? 'page' : (props.fit || s.fit);
  const spread = props.spread !== undefined ? !!props.spread : layout !== 'one' && (!compact || sideways);
  const form: ReaderForm = !compact ? 'desk' : spread || sideways ? 'side' : 'upright';
  const zoom = compact ? NO_ZOOM : (props.zoom || s.zoom), zoomed = zoom.scale > 1;
  const optsOpen = props.optionsOpen !== undefined ? !!props.optionsOpen : s.opts, rowOpen = props.pagesOpen !== undefined ? !!props.pagesOpen : s.row;
  /* On a desk the bar leaves while the person reads and comes back on a move or a key; it stays while the row or Reading options is open */
  const busy = useRef(false);
  busy.current = optsOpen || rowOpen;
  const chrome = props.chrome !== undefined ? !!props.chrome : busy.current || (compact ? s.chrome : !s.idle);
  /* `end` is one more step after the last page: the page index past the last */
  const onEnd = hasEnd && raw > last;
  const page = spread && raw > 1 && raw % 2 === 0 && !onEnd ? raw - 1 : Math.max(0, Math.min(last, raw));
  const shown = spread && page > 0 ? [page, page + 1].filter((k) => k <= last) : [page];
  const shape = usePageShapes(pages, props.ratio, onEnd ? [] : shown);
  function go(k: number) {
    k = Math.max(0, Math.min(hasEnd ? endK : last, k));
    if (k <= last) k = spread && k > 1 && k % 2 === 0 ? k - 1 : k;
    if (k === (onEnd ? endK : page)) return;
    if (props.page === undefined) set({ page: k });
    if (props.onPage) props.onPage(k);
    setZoom(1);
    if (stage.current) stage.current.scrollTop = 0;
  }
  function setRow(open: boolean) {
    if (open === rowOpen) return;
    set(open ? { row: true, opts: false } : { row: false });
    if (props.onPagesOpen) props.onPagesOpen(open);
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
  function step(way: number) {
    const up = READER_ZOOMS.filter((z) => z > zoom.scale), down = READER_ZOOMS.filter((z) => z < zoom.scale);
    setZoom(way > 0 ? (up.length ? up[0] : READER_ZOOM_MAX) : (down.length ? down[down.length - 1] : 1));
  }
  function pickLayout(l: 'one' | 'two') {
    if (!props.layout) set(onEnd ? { layout: l } : { layout: l, page: shown[0] });
    if (props.onLayout) props.onLayout(l);
    setZoom(1);
  }
  function pickFit(f: 'page' | 'width') {
    if (!props.fit) set({ fit: f });
    if (props.onFit) props.onFit(f);
    setZoom(1);
    if (stage.current) stage.current.scrollTop = 0;
  }
  function pickDir(d: 'ltr' | 'rtl') {
    if (!props.direction) set({ dir: d });
    if (props.onDirection) props.onDirection(d);
  }
  /* A key's focus in the bar keeps it, and a held slider; focus a press left there doesn't */
  function wake() {
    if (compact) return;
    if (s.idle) set({ idle: false });
    clearTimeout(idleT.current);
    idleT.current = setTimeout(() => {
      const r = root.current, a = document.activeElement;
      if (busy.current || r?.querySelector('.sk-reader__slider.is-dragging') || (a && r?.contains(a) && a.closest('.sk-reader__foot') && a.matches(':focus-visible'))) return;
      set({ idle: true });
    }, READER_IDLE_MS);
  }
  /* A desk reader opened and left alone lets its bar go too, and so does one whose row or options were just put away */
  useEffect(() => { if (props.chrome === undefined && !compact) wake(); }, [compact, rowOpen, optsOpen]);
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
  function full() {
    const r = root.current;
    if (!r) return;
    const p = document.fullscreenElement === r ? document.exitFullscreen() : r.requestFullscreen?.();
    p?.catch(() => {});
  }
  function keys(e: KeyboardEvent<HTMLDivElement>) {
    const on = e.target as HTMLElement, k = e.key;
    if (e.defaultPrevented || on.closest(KEEPS_KEYS)) return;
    if (k === 'ArrowLeft') { e.preventDefault(); left(); }
    else if (k === 'ArrowRight') { e.preventDefault(); right(); }
    else if (k === 'Home') { e.preventDefault(); go(0); }
    else if (k === 'End') { e.preventDefault(); go(last); }
    else if (k === 'f' || k === 'F') { e.preventDefault(); full(); }
    else if (!compact && !onEnd && (k === '+' || k === '=')) { e.preventDefault(); step(1); }
    else if (!compact && !onEnd && k === '-') { e.preventDefault(); step(-1); }
    else if (!compact && k === '0') { e.preventDefault(); setZoom(1); }
    else if (k === 'Escape' && rowOpen) { e.preventDefault(); setRow(false); }
    else if (k === 'Escape' && zoomed) { e.preventDefault(); setZoom(1); }
    else if (!compact && !onEnd && fit === 'width' && !zoomed && (k === 'ArrowDown' || k === 'ArrowUp' || (k === ' ' && !on.closest('button,a'))) && stage.current) {
      /* Filling the width, the page is read downward: Space at the bottom turns it */
      const sg = stage.current, by = sg.clientHeight * 0.8 * (k === 'ArrowUp' || e.shiftKey ? -1 : 1);
      e.preventDefault();
      if (k === ' ' && by > 0 && sg.scrollTop + sg.clientHeight >= sg.scrollHeight - 2) fwd(); else sg.scrollBy({ top: by });
    }
    else if (k === 'Escape' && props.onClose && !document.fullscreenElement) props.onClose();
  }
  const name = (k: number) => (k === 0 ? tx('coverPage') : tx('pageNumber', { n: k }));
  const label = onEnd ? tx('readerEnd') : shown.length === 2 ? tx('pagesOfTotal', { from: shown[0], to: shown[1], total }) : page === 0 ? tx('coverOfTotal', { count: total }) : tx('pageOf', { n: page, total });
  const said = useRef(label);
  useEffect(() => { if (said.current !== label) { said.current = label; announce(label); } }, [label]);
  const ordered = rtl ? shown.slice().reverse() : shown;
  /* Whole pages at their own shape, as tall as the room allows, side by side at one height; or across the width, never over the limit each */
  const across = ordered.reduce((sum, k) => sum + shape(k), 0), tallest = room.w / across;
  const tall = fit === 'width' && !onEnd ? Math.min(READER_FILL_MAX / Math.max(...ordered.map(shape)), tallest) : Math.min(room.h, tallest);
  wheelRef.current = compact || onEnd ? null : (e: WheelEvent) => zoomAt(zoom.scale * Math.exp(-e.deltaY * 0.01), e.clientX, e.clientY);
  const leaves = ordered.map((k, i) => {
    /* A whole width read back through its shape can land a hair under itself */
    const pg = pages[k] || {}, own = { width: Math.max(1, Math.floor(tall * shape(k) + 1e-6)), ratio: 1 / shape(k) }, side = ordered.length === 2 && (i === 0 ? 'is-left' : 'is-right');
    if (pg.failed) {
      return (
        <span key={k} className="sk-reader__failedpage">
          <MangaPage className={cx('sk-reader__page is-failed', side)} blank label={name(k)} {...own} />
          <span className="sk-reader__failed" role="alert">
            <span>{tx('pageFailed')}</span>
            <Button variant="media-secondary" size="sm" onClick={pg.failed.onRetry}>{tx('tryAgain')}</Button>
          </span>
        </span>
      );
    }
    return (
      <MangaPage key={k} className={cx('sk-reader__page', side)} image={pg.image} label={pg.alt || name(k)} {...own}>
        {(pg.panels || []).filter((pn) => pn.src).map((pn, j) => <ReaderPanelView key={j} panel={pn} bars={!zoomed && fit !== 'width'} rest={compact && !chrome} paused={!!fullPanel} onOpen={(panel) => setFullPanel({ panel, page: shape(k) })} />)}
        {/* Only over a clip: the flat page already holds it. One that doesn't load leaves the page as it was */}
        {pg.over && (pg.panels || []).some((pn) => pn.src) && (
          <img key={pg.over} {...pictureNet} className="sk-reader__over" src={pg.over} alt="" aria-hidden="true" draggable={false} />
        )}
      </MangaPage>
    );
  });
  /* A control can leave as it is used (a page's with the page, Whole page as the zoom ends). The reader takes its focus, or the keys
     would go nowhere; after paint, so a surface that closes has given focus back first */
  const focused = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const was = focused.current;
    if (!was || was.isConnected) return;
    focused.current = null;
    if (document.activeElement === document.body) root.current?.focus({ preventScroll: true });
  });
  const stops = readerStops({ count: pages.length, spread, end: hasEnd, shape });
  const finder = stops.length > 0 && (
    <PageFinder stops={stops} index={Math.max(0, stops.findIndex((q) => (onEnd ? !q.pages.length : q.pages.includes(page))))} rtl={rtl} total={total} form={form} width={s.w} open={rowOpen} board={props.pagesForm}
      shape={shape} thumb={(k) => (pages[k].failed ? undefined : pages[k].thumb || pages[k].image)} onGo={go} onOpen={setRow} />
  );
  const under = props.series || props.meta;
  const close = <IconButton variant="plain" icon="back" label={tx('closeReader')} hint={!compact} onClick={props.onClose} href={props.closeHref} />;
  const names = (
    <span className="sk-reader__names">
      <h1 className="sk-reader__title" title={props.title}>{props.title}</h1>
      {under && <span className="sk-reader__meta" title={under}>{under}</span>}
    </span>
  );
  const shutOptions = () => { set({ opts: false }); optsButton.current?.focus({ preventScroll: true }); };
  const options = (
    <ReaderOptions compact={compact} open={optsOpen} button={optsButton} onOpen={(open) => { if (open) setRow(false); set({ opts: open }); }} onClose={shutOptions} spread={spread} onLayout={pickLayout} fit={fit} onFit={pickFit} dir={dir} onDir={pickDir} />
  );
  const turn = (side: 'left' | 'right') => {
    const on = side === 'left' ? leftOn : rightOn, forward = side === 'left' ? rtl : !rtl;
    return (
      <IconButton className={cx('sk-reader__turn', 'is-' + side)} variant="plain" size="lg" icon={side === 'left' ? 'back' : 'forward'} iconSize="var(--reader-turn-icon-size)"
        label={tx(forward ? 'nextPage' : 'previousPage')} aria-disabled={on ? undefined : 'true'} onClick={side === 'left' ? left : right} />
    );
  };
  /* A swipe turns the page; on a phone a press at the sides turns it too, in the middle it shows or hides the bars */
  const presses = {
    onPointerDown: (e: PointerEvent<HTMLDivElement>) => {
      wake();
      if (rowOpen) { swipe.current = 'shut'; return; }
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
    onPointerCancel: () => { swipe.current = null; pan.current = null; if (s.panning) set({ panning: false }); },
    onDoubleClick: (e: MouseEvent<HTMLDivElement>) => {
      if (compact || onEnd || (e.target as HTMLElement).closest('.sk-reader__panel,.sk-reader__failed')) return;
      if (zoomed) setZoom(1); else zoomAt(2, e.clientX, e.clientY);
    },
    onPointerUp: (e: PointerEvent<HTMLDivElement>) => {
      if (pan.current) { pan.current = null; set({ panning: false }); return; }
      const sw = swipe.current;
      swipe.current = null;
      if (!sw) return;
      /* A press on the page puts the row away, and on a phone the bars with it */
      if (sw === 'shut') { setRow(false); if (compact && !onEnd) set({ chrome: false }); return; }
      const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { if (dx < 0) right(); else left(); return; }
      if (!compact || onEnd || (e.target as HTMLElement).closest('.sk-reader__panelctl,.sk-reader__panelmid,.sk-reader__failed button') || !stage.current) return;
      const b = stage.current.getBoundingClientRect(), x = (e.clientX - b.left) / b.width;
      if (x < 0.28) left(); else if (x > 0.72) right(); else set({ chrome: !s.chrome });
    },
    /* A key that reaches a control on the page: the row gets out of its way */
    onFocus: (e: FocusEvent<HTMLDivElement>) => { if (rowOpen && e.target.matches(':focus-visible')) setRow(false); },
  };
  return (
    <div ref={root} data-theme="dark" className={cx('sk-reader', 'is-' + form, compact && 'is-compact', spread && 'is-spread', props.pagesForm && 'is-board', !chrome && !onEnd && 'is-bare', onEnd && 'is-end',
      !compact && fit === 'width' && !onEnd && 'is-fill', zoomed && !onEnd && 'is-zoomed', s.panning && 'is-panning', props.className)} role="region"
      aria-label={tx('readerNamed', { name: props.title || '' })} tabIndex={-1} onKeyDown={(e) => { wake(); keys(e); }}
      onPointerMove={props.chrome === undefined ? () => { if (!pan.current) wake(); } : undefined} onFocus={(e) => { focused.current = e.target; if (props.chrome === undefined) wake(); }} onBlur={() => { focused.current = null; }} style={props.style}>
      {form === 'upright' && <header className="sk-reader__head">{close}{names}{options}</header>}
      <div ref={stage} className="sk-reader__stage" {...presses}>
        {onEnd
          ? <div className="sk-reader__end" role="group" aria-label={tx('readerEnd')}>{endNode}</div>
          : (
            <div ref={spreadEl} className="sk-reader__spread" role="group" aria-label={shown.map(name).join(', ')}
              style={{ transform: zoomed ? `scale(${zoom.scale}) translate(${(0.5 - zoom.x) * 100}%, ${(0.5 - zoom.y) * 100}%)` : undefined }}>{leaves}</div>
          )}
        {compact && !onEnd && <button type="button" className="sk-reader__chrome" aria-label={tx(chrome ? 'hideReaderControls' : 'showReaderControls')} onClick={() => { setRow(false); set({ chrome: !chrome }); }} />}
      </div>
      {!compact && turn('left')}
      {!compact && turn('right')}
      <footer className="sk-reader__foot">
        {form === 'upright' && finder}
        {form === 'side' && <>{close}{names}{finder}{options}</>}
        {form === 'desk' && (
          <>
            <span className="sk-reader__lead">{close}{props.logo && <img {...pictureNet} className="sk-reader__logo" src={props.logo} alt="" />}{names}</span>
            {finder}
            <span className="sk-reader__actions">
              {actions}
              {options}
              <IconButton variant="plain" icon="fullscreen" pressed={s.full} label={tx('fullScreen')} hint onClick={full} />
            </span>
          </>
        )}
      </footer>
      {compact && <ReaderSheet open={optsOpen} onClose={shutOptions} actions={actions} rows={props.compactActions} dir={dir} onDir={pickDir} />}
      {!compact && zoomed && !onEnd && (
        <div className="sk-reader__zoom">
          <span className="sk-reader__zoomlevel">{tx('zoomLevel', { n: Math.round(zoom.scale * 10) / 10 })}</span>
          <Button variant="media-secondary" size="sm" onClick={() => setZoom(1)}>{tx('wholePage')}</Button>
        </div>
      )}
      {fullPanel && <ReaderFull {...fullPanel} title={props.title} onClose={() => setFullPanel(null)} />}
    </div>
  );
}
