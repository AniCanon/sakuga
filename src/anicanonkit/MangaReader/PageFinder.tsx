import { useEffect, useState, type CSSProperties } from 'react';
import { IconButton } from '@anicanon/sakuga/ui';
import { cx } from '../../internal/cx';
import { useWords } from '../../internal/words';
import { pageAt, ROW_FOOT, ROW_HEAD, ROW_SIZES, rowCells, type ReaderForm, type Stop } from './rowLayout';
import { useRow } from './useRow';
import { words as ownWords } from './words';

/** For a board only: the row of pages held still. */
export interface PagesForm {
  /** The place in the middle, from 0; it may fall between two (18.35). */
  at?: number;
  /** How far open the row is, 0 to 1. */
  open?: number;
  /** The place the mark on the slider keeps. */
  from?: number;
  /** The slider drawn as held. */
  drag?: boolean;
  /** A page of the row, the slider or Pages drawn under the pointer. */
  hover?: number | 'slider' | 'pages';
  /** A page of the row, the slider or Pages drawn with a key's focus. */
  focus?: number | 'slider' | 'pages';
}

/* The pages beside the open one are this bright, and rise this far as the row opens */
const ROW_DIM = 0.88, ROW_RISE = 28;

/* A page's small picture: plain until it has loaded, and plain if it never does */
function LeafPicture({ src, wide }: { src?: string; wide: number }) {
  const [at, setAt] = useState<'wait' | 'ready' | 'failed'>('wait');
  useEffect(() => setAt('wait'), [src]);
  return (
    <span className="sk-reader__leafpage" style={{ flexGrow: wide * 100 }}>
      {src && at !== 'failed' && (
        <img src={src} alt="" draggable={false} className={at === 'ready' ? 'is-ready' : undefined} ref={(n) => { if (n?.complete && n.naturalWidth && at === 'wait') setAt('ready'); }}
          onLoad={() => setAt('ready')} onError={() => setAt('failed')} />
      )}
    </span>
  );
}

export interface PageFinderProps {
  stops: Stop[];
  index: number;
  rtl: boolean;
  total: number;
  form: ReaderForm;
  /** The reader's width. */
  width: number;
  open: boolean;
  board?: PagesForm;
  /** A page's width over its height. */
  shape(page: number): number;
  /** A page's small picture; none for one that didn't load. */
  thumb(page: number): string | undefined;
  onGo(page: number): void;
  onOpen(open: boolean): void;
}

/* Finding a page: the slider, where you are, and Pages, which grows the bar up into a row of pages */
export function PageFinder({ stops, index, rtl, total, form, width, open, board, shape, thumb, onGo, onOpen }: PageFinderProps) {
  const tx = useWords(ownWords), size = ROW_SIZES[form], last = stops.length - 1, max = stops[last].first || 1;
  const r = useRow({ stops, index, rtl, open, size, still: !!board, onGo, onOpen });
  const pos = board?.at !== undefined ? Math.max(0, Math.min(last, board.at)) : r.pos, shown = board ? board.open ?? (open ? 1 : 0) : r.open, from = board ? board.from : r.from;
  const tall = size.open + ROW_FOOT + ROW_HEAD, at = Math.round(pos), cur = stops[at];
  const word = !cur.pages.length ? tx('readerEnd') : cur.first === 0 ? tx('coverPage') : tx('pageOfShort', { page: cur.pages.join('–'), total });
  const along = (p: number) => { const f = pageAt(stops, p) / max; return (rtl ? 1 - f : f) * 100 + '%'; }, done = along(pos);
  const mark = from !== undefined ? Math.min(1, Math.abs(from - pos)) * shown : 0;
  const nameOf = (s: Stop) => {
    const name = !s.pages.length ? tx('readerEnd') : s.pages.length === 2 ? tx('pagesRange', { from: s.pages[0], to: s.pages[1] }) : s.first === 0 ? tx('coverPage') : tx('pageNumber', { n: s.first });
    return tx('goToPage', { name: name.charAt(0).toLowerCase() + name.slice(1) });
  };
  const cells = shown > 0.001 && width > 0 ? rowCells({ stops, pos, size, width, dir: rtl ? -1 : 1 }) : [];
  return (
    <>
      <div className="sk-reader__finder">
        <div ref={r.slider} className={cx('sk-reader__slider', (r.dragging || board?.drag) && 'is-dragging', board?.focus === 'slider' && 'is-focus', board?.hover === 'slider' && 'is-hover')}
          role="slider" tabIndex={0} aria-label={tx('readerPage')} aria-valuemin={0} aria-valuemax={stops[last].first} aria-valuenow={cur.first} aria-valuetext={word} {...r.onSlider}>
          <span className="sk-reader__track">
            <span className="sk-reader__fill" style={rtl ? { left: done, right: 0 } : { left: 0, width: done }} />
            {mark > 0.01 && <span className="sk-reader__from" style={{ left: along(from!), opacity: mark }} />}
            <span className="sk-reader__knob" style={{ left: done }} />
          </span>
        </div>
        <span className="sk-reader__count" aria-hidden="true">{word}</span>
        <IconButton ref={r.button} variant="plain" icon="pages" label={tx('readerPages')} hint hintSide="top" hintOpen={board?.hover === 'pages' || undefined} pressed={open}
          className={board?.focus === 'pages' ? 'is-focus' : undefined} onClick={(e) => r.toggle(e.detail)} />
      </div>
      <div ref={r.row} className="sk-reader__row" role="group" aria-label={tx('readerPages')} aria-hidden={open ? undefined : 'true'} style={{ height: tall, visibility: shown > 0.001 ? 'visible' : 'hidden' }}>
        <div className="sk-reader__rowroom" style={r.calm ? { opacity: shown } : { transform: `translateY(${((1 - shown) * tall).toFixed(2)}px)` }} {...r.onRow}>
          {cells.map((c, i) => {
            if (!c) return null;
            const s = stops[i], risen = board ? 1 : r.risen(i), end = !s.pages.length;
            return (
              <button key={i} type="button" className={cx('sk-reader__leaf', i === at && 'is-here', end && 'is-end', board?.hover === i && 'is-hover', board?.focus === i && 'is-focus')}
                aria-label={nameOf(s)} aria-current={i === index ? 'page' : undefined} tabIndex={i === index ? 0 : -1} onClick={(e) => r.press(i, e.detail)}
                style={{ width: c.width, height: c.height, transform: `translate(${c.x.toFixed(2)}px,${((1 - risen) * ROW_RISE).toFixed(2)}px)`, opacity: risen, '--leaf-dim': ROW_DIM + (1 - ROW_DIM) * c.near } as CSSProperties}>
                <span className="sk-reader__leafpic">
                  {end ? <b>{tx('readerEnd')}</b> : (rtl ? s.pages.slice().reverse() : s.pages).map((k) => <LeafPicture key={k} src={thumb(k)} wide={shape(k)} />)}
                </span>
                {!end && <span className="sk-reader__leafno">{s.first === 0 ? tx('coverPage') : s.pages.join('–')}</span>}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}
