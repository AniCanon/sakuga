import { Fragment, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from 'react';
import { Button, Dialog, IconButton, List, ListRow, MediaCard, SegmentedControl, Thumb } from '@anicanon/sakuga/ui';
import { cx } from '../../internal/cx';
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
  /** Video panels over the art, in percent of the page; each plays in place, silent and looping. */
  panels?: { x: number; y: number; w: number; h: number; src: string; poster?: string; alt?: string }[];
  /** It didn't load: its frame keeps its place and says so, with Try again. */
  failed?: { onRetry?: () => void };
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
  /** Forces the phone form (a board); otherwise from its own size. */
  compact?: boolean;
  /** Forces two pages (a board); otherwise where a spread fits. */
  spread?: boolean;
  /** Forces the controls shown or hidden on a phone (a board). */
  chrome?: boolean;
  /** Extra class on the root element. */
  className?: string;
  /** Inline style on the root element. */
  style?: CSSProperties;
}

const READER_COMPACT_W = 900, READER_COMPACT_H = 600, PAGE_W = 1448, PAGE_H = 2048;

const stillNow = () => typeof window !== 'undefined' && !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

/* A page's video panel plays in place, silent and looping; under reduced motion it stays still with a play of its own */
function ReaderPanel({ panel }: { panel: NonNullable<ReaderPage['panels']>[number] }) {
  const tx = useWords(ownWords);
  const v = useRef<HTMLVideoElement>(null);
  const [still] = useState(stillNow);
  const [on, setOn] = useState(!still);
  useEffect(() => {
    const el = v.current;
    if (!el) return;
    if (on) el.play()?.catch(() => {}); else el.pause();
  }, [on]);
  return (
    <span className="sk-reader__panel" style={{ left: panel.x + '%', top: panel.y + '%', width: panel.w + '%', height: panel.h + '%' }}>
      <video ref={v} src={panel.src} poster={panel.poster} muted loop playsInline preload="metadata" aria-label={panel.alt} />
      {still && (
        <IconButton className="sk-reader__panelplay" variant="media" icon={on ? 'pause' : 'play'} label={tx(on ? 'pausePanel' : 'playPanel')}
          onClick={(e: MouseEvent) => { e.stopPropagation(); setOn(!on); }} />
      )}
    </span>
  );
}

interface ReaderState { page: number; dir: 'ltr' | 'rtl'; chrome: boolean; opts: boolean; full: boolean; w: number; h: number }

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
 * and Reading options is a dialog. Video panels are silent; under reduced motion they do not play until asked.
 *
 * @version 1.4
 * @see README.md for when to use it, its states and its accessibility in full.
 */
export function MangaReader(props: MangaReaderProps) {
  const tx = useWords(ownWords);
  const root = useRef<HTMLDivElement>(null), stage = useRef<HTMLDivElement>(null), stripRef = useRef<HTMLElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null), optBtn = useRef<HTMLButtonElement & HTMLAnchorElement>(null);
  const [room, setRoom] = useState({ w: 0, h: 0 });
  const pages = props.pages || [], last = pages.length - 1, total = props.total || last, hasEnd = !!props.end, endK = last + 1;
  const [s, setS] = useState<ReaderState>({ page: props.defaultPage || 0, dir: props.defaultDirection || 'ltr', chrome: true, opts: false, full: false, w: 0, h: 0 });
  const set = (o: Partial<ReaderState>) => setS((p) => ({ ...p, ...o }));
  useLayoutEffect(() => {
    const el = root.current, sg = stage.current;
    if (!el || !sg || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => set({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    /* The room the pages have: the stage less its padding and, on a desk, the turn buttons beside the spread */
    const ro2 = new ResizeObserver(() => {
      const cs = getComputedStyle(sg);
      let tw = 0;
      sg.querySelectorAll<HTMLElement>(':scope > .sk-reader__turn').forEach((t) => { tw += t.offsetWidth + parseFloat(cs.columnGap || '0'); });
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
  const raw = props.page !== undefined ? props.page : s.page, dir = props.direction || s.dir, rtl = dir === 'rtl';
  const compact = props.compact !== undefined ? !!props.compact : s.w > 0 && (s.w < READER_COMPACT_W || s.h < READER_COMPACT_H);
  /* Two pages where a spread fits (wider than it is tall); upright on a phone, one */
  const spread = props.spread !== undefined ? !!props.spread : !compact || s.w > s.h;
  const chrome = props.chrome !== undefined ? !!props.chrome : (!compact || s.chrome);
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
  }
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
    else if (k === 'Escape' && props.onClose && !document.fullscreenElement) props.onClose();
  }
  const name = (k: number) => (k === 0 ? tx('coverPage') : tx('pageNumber', { n: k }));
  const label = onEnd ? tx('readerEnd') : shown.length === 2 ? tx('pagesOfTotal', { from: shown[0], to: shown[1], total }) : page === 0 ? tx('coverOfTotal', { total }) : tx('pageOf', { n: page, total });
  const short = onEnd ? tx('readerEnd') : shown.length === 2 ? shown[0] + '–' + shown[1] + ' / ' + total : page === 0 ? tx('coverPage') : page + ' / ' + total;
  const ordered = rtl ? shown.slice().reverse() : shown;
  /* MangaPage at the largest width the room holds for this many pages, at the page's trim */
  const pw = Math.max(1, Math.floor(Math.min(room.h * PAGE_W / PAGE_H, room.w / ordered.length)));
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
        {(pg.panels || []).filter((pn) => pn.src).map((pn, j) => <ReaderPanel key={j} panel={pn} />)}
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
  const next = nx && (!compact || !canFwd) && (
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
    onPointerDown: (e: PointerEvent<HTMLDivElement>) => { swipe.current = { x: e.clientX, y: e.clientY }; },
    onPointerUp: (e: PointerEvent<HTMLDivElement>) => {
      const sw = swipe.current;
      swipe.current = null;
      if (!sw) return;
      const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { if (dx < 0) right(); else left(); return; }
      if (!compact || onEnd || (e.target as HTMLElement).closest('.sk-reader__panelplay') || !stage.current) return;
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
        {seg}
        <IconButton variant="media" icon="fullscreen" pressed={s.full} label={tx('fullScreen')} onClick={full} />
      </header>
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
    <div ref={root} data-theme="dark" className={cx('sk-reader', compact && 'is-compact', spread && 'is-spread', !chrome && !onEnd && 'is-bare', onEnd && 'is-end', props.className)} role="region"
      aria-label={tx('readerNamed', { name: props.title || '' })} tabIndex={-1} onKeyDown={keys} style={props.style}>
      {head}
      <div ref={stage} className="sk-reader__stage" {...swipes}>
        {!compact && turn('left')}
        {onEnd
          ? <div className="sk-reader__end" role="group" aria-label={tx('readerEnd')}>{props.end}</div>
          : <div className="sk-reader__spread" role="group" aria-label={shown.map(name).join(', ')} style={{ '--reader-pages': ordered.length } as CSSProperties}>{leaves}</div>}
        {!compact && turn('right')}
        {compact && !onEnd && <button type="button" className="sk-reader__chrome" aria-label={tx(chrome ? 'hideReaderControls' : 'showReaderControls')} onClick={() => set({ chrome: !s.chrome })} />}
      </div>
      {foot}
      {opts}
    </div>
  );
}
