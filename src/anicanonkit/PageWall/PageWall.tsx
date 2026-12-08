import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { cx } from '../../internal/cx';
import { announce } from '../../internal/live';
import { useRoving } from '../../internal/roving';
import { useUid } from '../../internal/uid';
import { MoreWrap, type CardMenu } from '../../ui/MoreWrap/MoreWrap';
import { MangaPage, type MangaPageProps } from '../MangaPage/MangaPage';
import { fragmentPrice } from '../fragmentPrice';
import { useWords } from '../../internal/words';
import { words as ownWords } from './words';
import '../../base.css';
import '../IssueStrip/IssueStrip.css';
import './PageWall.css';

/** A page's ⋯: Menu rows, each of which may cost Fragments. */
export type WallMenu = Omit<CardMenu, 'items'> & {
  /** As on Menu; `cost` ("~68") draws the fragment mark and the amount at the row's end, read as "~68 Fragments". */
  items: (CardMenu['items'][number] & { cost?: string })[];
};

/** A page on the wall: a MangaPage with its stage and its own ⋯. */
export type WallPage = MangaPageProps & {
  /** 0–4: how many of `steps` it has passed. */
  stage?: number;
  /** The page's ⋯ (Add after, Rename, Delete): a Menu beside the page, never inside it. */
  menu?: WallMenu;
};

/** Manga: every page at once, in spreads, each with its caption and its stage; with onSelect, menu and onMove the editor's page rail. */
export interface PageWallProps {
  /** The issue's spreads, each one or two pages, as for IssueStrip; each page adds `title`, `meta`, `stage` and its own `menu`. */
  spreads: WallPage[][];
  /** Makes each page a button; called with its place in the issue's page order. The open page is `selected`. */
  onSelect?: (page: number) => void;
  /**
   * Makes pages movable: dragged, or Alt and an arrow. Called with places in the issue's page order; the app re-pairs the
   * spreads. Returns whether the page moves: only a move the app takes is said aloud and keeps focus on the page.
   */
  onMove?: (from: number, to: number) => boolean;
  /** A ⋯ for every page, from the page and its place. */
  menu?: (page: MangaPageProps, index: number) => WallMenu | undefined;
  /** Each page's width in px. */
  size?: number;
  /** Spreads to a row (3 on desktop). */
  columns?: number;
  /** Default: Laid out, Drawn, Lettered, Proofed. */
  steps?: string[];
  /** Names the stage of a page that has passed none of `steps`. Default: Not laid out. */
  notStarted?: string;
  /** Names the wall for screen readers. */
  label?: string;
  /** Extra class on the root element. */
  className?: string;
}

type Drop = { k: number; after: boolean };

/**
 * PageWall is every page of the issue at once, in spreads, each with its caption and how far it has come: zoomed out past Fit in
 * the manga editor, and as its page rail.
 *
 * Not for placing a page in its issue while editing (`IssueStrip`); editing a page (`EditorShell`); what still stands before
 * Publish (`Readiness`); one page on its own (`MangaPage`).
 *
 * Accessibility: Without `onSelect` or `onMove`, not focusable; a list named by `label` (default "The whole issue") with a spread
 * per item: each page is an image named by its `label`, `alt` or `title`, then its title, meta and stage (an image named by its
 * step) read as text, with a "Page turn" separator between spreads; a page that has passed no step is "Not laid out". With `onSelect` or `onMove` each page is a button named by
 * its title, the current one `aria-current="page"`; the arrows move between pages, Home and End to the ends. With `onMove`, Alt
 * and an arrow moves the focused page (mirrored in right-to-left); when `onMove` takes the move, focus stays on it and "{name}
 * moved to place {place} of {count}" is said aloud; each page tells how ("Alt and an arrow key move it"). Each ⋯ is its own Tab stop, named "More for
 * {name}". In forced colours the drop line is Highlight.
 *
 * @version 1.3
 * @see README.md for when to use it, its states and its accessibility in full.
 */
export function PageWall({ spreads: given, onSelect, onMove, menu: menuOf, size, columns, steps: names, notStarted, label, className }: PageWallProps) {
  const tx = useWords(ownWords);
  const priced = (m: WallMenu | undefined): CardMenu | undefined =>
    m && { ...m, items: m.items.map(({ cost, ...it }) => (cost ? { ...it, trailing: fragmentPrice(cost, 'var(--menu-item-icon-size)', tx) } : it)) };
  const w = size || 104, cols = columns || 3, steps = names || [tx('wallLaidOut'), tx('wallDrawn'), tx('wallLettered'), tx('wallProofed')], spreads = given || [];
  const live = !!(onSelect || onMove);
  const box = useRef<HTMLDivElement>(null), drag = useRef<{ n: number; x: number; y: number; on: boolean } | null>(null), target = useRef<Drop | null>(null);
  const [drop, setDrop] = useState<Drop | null>(null);
  const hintId = useUid('sk-wall-hint');
  const flat = spreads.flat();
  const rove = useRoving(box, { selector: '.sk-wall__pick', axis: 'both', active: '[aria-current="page"]' });
  const nameOf = (p: MangaPageProps) => p.label || p.alt || p.title || tx('pageTitle');
  function move(from: number, to: number) {
    if (!onMove || to < 0 || to >= flat.length || to === from || !onMove(from, to)) return false;
    announce(tx('pageMovedTo', { name: nameOf(flat[from]), place: to + 1, count: flat.length }));
    return true;
  }
  function keys(e: KeyboardEvent<HTMLDivElement>) {
    const n = +((e.target as HTMLElement).getAttribute('data-n') ?? NaN);
    if (e.altKey && onMove && /^Arrow/.test(e.key) && !isNaN(n)) {
      e.preventDefault();
      let by = e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 1;
      if (document.dir === 'rtl' && /Left|Right/.test(e.key)) by = -by;
      if (!move(n, n + by)) return;
      const el = box.current;
      setTimeout(() => {
        const t = el && el.querySelector<HTMLElement>('.sk-wall__pick[data-n="' + (n + by) + '"]');
        if (t) t.focus();
      }, 0);
      return;
    }
    rove(e);
  }
  /* A drag starts past a few pixels; the page under the pointer takes a line on the side it would land */
  function down(e: PointerEvent, n: number) {
    if (!onMove || e.button !== 0) return;
    drag.current = { n, x: e.clientX, y: e.clientY, on: false };
  }
  useEffect(() => {
    if (!onMove) return;
    function over(e: globalThis.PointerEvent) {
      const d = drag.current;
      if (!d) return;
      if (!d.on && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 4) return;
      d.on = true;
      let best: (Drop & { dist: number }) | null = null;
      box.current!.querySelectorAll<HTMLElement>('.sk-wall__pick').forEach((el) => {
        const r = el.getBoundingClientRect(), k = +el.getAttribute('data-n')!, dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), dist = dx * dx + dy * dy;
        if (!best || dist < best.dist) best = { k, dist, after: Math.abs(dx) * r.height > Math.abs(dy) * r.width ? dx > 0 : dy > 0 };
      });
      const found = best as (Drop & { dist: number }) | null;
      target.current = found ? { k: found.k, after: found.after } : null;
      setDrop(target.current);
    }
    function up() {
      const d = drag.current;
      drag.current = null;
      const t = target.current;
      target.current = null;
      setDrop(null);
      if (d && d.on && t) {
        let to = t.k + (t.after ? 1 : 0);
        if (to > d.n) to -= 1;
        move(d.n, to);
      }
    }
    window.addEventListener('pointermove', over);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointermove', over);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  });
  let at = 0;
  return (
    <div ref={box} className={cx('sk-wall', live && 'is-live', className)} style={{ gridTemplateColumns: 'repeat(' + cols + ', max-content)' }} role="list" aria-label={label || tx('wholeIssue')} onKeyDown={live ? keys : undefined}>
      {onMove && <span id={hintId} className="sk-sr">{tx('pageMoveHint')}</span>}
      {spreads.map((sp, i) => {
        const rowEnd = (i + 1) % cols === 0 || i === spreads.length - 1;
        return (
          <div key={i} className="sk-wall__cell" role="listitem">
            <div className="sk-wall__spread">
              {sp.map((p, j) => {
                const n = at++;
                const { menu: own, stage, ...page } = p;
                let pic = <MangaPage {...page} width={w} title={undefined} meta={undefined} label={p.label || p.alt || p.title} />;
                const dz = drop && drop.k === n ? (drop.after ? 'is-drop-after' : 'is-drop-before') : drop && drag.current && drag.current.on && drag.current.n === n ? 'is-lifted' : null;
                if (live) {
                  pic = (
                    <button type="button" className="sk-wall__pick" data-n={n} aria-label={nameOf(p)} aria-current={p.selected ? 'page' : undefined} aria-describedby={onMove ? hintId : undefined}
                      onClick={() => { if (drag.current && drag.current.on) return; if (onSelect) onSelect(n); }}
                      onPointerDown={(e) => down(e, n)}
                      onDragStart={(e) => { if (onMove) e.preventDefault(); }}>
                      {pic}
                    </button>
                  );
                }
                const menu = priced(own || (menuOf && menuOf(page, n)));
                const more = menu && <MoreWrap menu={menu} name={nameOf(p)} className="sk-wall__more" align="start" />;
                return (
                  <div key={j} className={cx('sk-wall__page', dz)} style={{ width: w }}>
                    {pic}
                    <div className="sk-wall__cap">
                      {more ? <div className="sk-wall__head"><b>{p.title}</b>{more}</div> : p.title && <b>{p.title}</b>}
                      {p.meta && <span>{p.meta}</span>}
                      {stage !== undefined && (
                        <span className="sk-wall__stage" role="img" aria-label={stage > 0 ? steps[Math.min(stage, steps.length) - 1] : notStarted || tx('wallNotStarted')}>
                          {steps.map((_, k) => <i key={k} className={k < stage ? 'is-on' : undefined} />)}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            {!rowEnd && <span className="sk-istrip__turn" role="separator" aria-label={tx('pageTurn')} />}
          </div>
        );
      })}
    </div>
  );
}
