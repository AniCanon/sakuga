import type { ReactNode } from 'react';
import { Icon, type IconName } from '@anicanon/sakuga/ui';
import { cx } from '../../internal/cx';
import { slots } from '../../internal/slots';
import { useWords } from '../../internal/words';
import { words as ownWords } from './words';
import '../../base.css';
import './MangaPage.css';
import { pictureNet } from '../../internal/picture';

type Area = { x: number; y: number; w: number; h: number };

/** Manga: a frame of a page's layout, in percent of the page. Laid out unless drawing, waiting or failed. */
export interface MangaFrame {
  /** From the page's left, in percent. */
  x?: number;
  /** From the page's top, in percent. */
  y?: number;
  /** Its width, in percent of the page. */
  w?: number;
  /** Its height, in percent of the page. */
  h?: number;
  /** A slanted or shaped panel: its corners in percent of the page, in order. x, y, w and h may then be left out. */
  points?: { x: number; y: number }[];
  /** Sits over its neighbours with a paper keyline round it. */
  inset?: boolean;
  /** The frame's own picture, cut to its shape (a template previewed with the page's pictures). */
  image?: string;
  /** "4.2"; shown with `numbers`. */
  number?: string;
  /** A frame only laid out says nothing; `drawing`, `waiting` and `failed` say so inside it. */
  state?: 'laid-out' | 'drawing' | 'waiting' | 'failed';
  /** Replaces "Drawing…", "Waiting" or "Couldn’t draw". */
  label?: string;
}

/** Manga: something about one spot on the page, drawn over it and read with the page's name. */
export interface MangaMarker {
  /** From the page's left, in percent. */
  x: number;
  /** From the page's top, in percent. */
  y: number;
  /** warning: look again (continuity, a script that changed). motion: the panel moves in the reader. moment: the panel has its own story moment. */
  tone?: 'warning' | 'motion' | 'moment';
  /** Read with the page; shown on it unless `short` is given. */
  label: string;
  /** What the page shows when the label is long ("5.1", "Moves · 5 s"). */
  short?: string;
  /** In place of the tone's own icon. */
  icon?: IconName;
}

/** Manga: one page at its size (1448 × 2048), its art once drawn or its layout's frames before. With title or meta it becomes a figure with a caption under it. */
/** Manga: a pixel label over the page, in percent of it: `text` shown, `label` read. */
export interface MangaMeasure {
  /** Its centre from the page's left, in percent. */
  x: number;
  /** Its centre from the page's top, in percent. */
  y: number;
  /** What it shows ("130 px"). */
  text: string;
  /** What a screen reader hears ("Margin 130 px"); else `text`. */
  label?: string;
}

export interface MangaPageProps {
  /** The margins as a dashed box, in percent from the left and right (x) and top and bottom (y). */
  margins?: { x: number; y: number };
  /** Pixel labels over the page: `text` shown, `label` read. */
  measures?: MangaMeasure[];
  /** A tag under the page: what it shows ("Preview · Place, then people", "Custom · gutters kept"). */
  tag?: string;
  /** The area an edit redraws, in percent. Slot: slot="action" beside the caption. */
  mask?: Area;
  /** Names the masked area for screen readers and its caption. */
  maskLabel?: string;
  /** The page's width in px; its height follows `ratio`. */
  width?: number;
  /** Height over width; defaults to the page's 1448 × 2048. */
  ratio?: number;
  /** The drawn page. Without it the page shows its `frames` as laid out. */
  image?: string;
  /** The page's frames, in percent of the page, for a page only laid out. */
  frames?: MangaFrame[];
  /** Prints each frame's number (4.2) inside it. */
  numbers?: boolean;
  /** Something about one spot (to look again, a panel that moves, its own story moment), drawn over the page and read with it. */
  markers?: MangaMarker[];
  /** A layout proposed but not accepted (the Director's, Maki's): dashed in the accent, numbered, over the page. */
  proposal?: MangaFrame[];
  /** Rings the page: the one open beside the wall or strip. */
  selected?: boolean;
  /** A page not made yet, e.g. the back cover. */
  blank?: boolean;
  /** One item selected on the page, with handles, in percent. */
  selection?: Area;
  /** Names the selected item for screen readers. */
  selectionLabel?: string;
  /** Names the page for screen readers ("Page 4"). */
  label?: string;
  /** Describes the drawn page; decorative without it. */
  alt?: string;
  /** The caption under the page ("Page 4"). */
  title?: string;
  /** A quiet line under the title: its stage in words. */
  meta?: string;
  /** The caption's alignment: the right page of a spread reads from its outer edge. */
  align?: 'end';
  /** Drawn over the page: lettering, an editor's overlay. */
  children?: ReactNode;
  /** Extra class on the root element. */
  className?: string;
}

/* Manga: a page as the creator sees it. The picture once drawn; the frames of its layout before, a frame being drawn saying so.
   A selected region keeps its handles while the rest of the page dims; a caption reads under the page. Laying out from a template,
   the margins show as a dashed box, their sizes and the gutter's in pixel labels, and a tag under the page says what it shows. */
const SEL_HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
const pct = (b: Partial<Area>) => ({ left: b.x + '%', top: b.y + '%', width: b.w + '%', height: b.h + '%' });
/* A polygon frame lays out in its bounding box; its points are re-said in that box for the clip and the outline */
const bound = (f: MangaFrame): Partial<Area> => {
  if (!f.points) return f;
  const xs = f.points.map((q) => q.x), ys = f.points.map((q) => q.y), x = Math.min(...xs), y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x || 1, h: Math.max(...ys) - y || 1 };
};
const local = (points: { x: number; y: number }[], b: Partial<Area>) => points.map((q) => [((q.x - b.x!) / b.w!) * 100, ((q.y - b.y!) / b.h!) * 100]);
const outline = (poly: number[][]) => (
  <svg className="sk-mpage__poly" viewBox="0 0 100 100" preserveAspectRatio="none"><polygon points={poly.map((q) => q[0].toFixed(2) + ',' + q[1].toFixed(2)).join(' ')} /></svg>
);

/**
 * MangaPage draws one page of an issue at its size (1448 × 2048): its art once drawn, or its layout's frames before.
 *
 * Not for the issue's pages as the reader turns them (`IssueStrip`); every page with its stage at once (`PageWall`); an issue
 * on a shelf (`MediaCard`).
 *
 * Accessibility: Not focusable; read as one image named by `label`, `alt` or `title` (else "Page"), followed by "selected", how
 * many frames are drawing, waiting or couldn’t be drawn, how many are proposed, each marker's label, each measure's `label`
 * (else its `text`), the `tag`, the area to redraw (`maskLabel`) and the item selected (`selectionLabel`), and with
 * `title` or `meta` it sits in a figure captioned by them, where the `action` slot takes focus.
 *
 * @version 1.5
 * @see README.md for when to use it, its states and its accessibility in full.
 */
export function MangaPage(props: MangaPageProps) {
  const tx = useWords(ownWords);
  const { margins, tag, mask, maskLabel, image, numbers, selected, blank, selection: s, selectionLabel, label, alt, title, meta, align, children, className } = props;
  const w = props.width || 120, ratio = props.ratio || 2048 / 1448, frames = props.frames || [], sl = slots(children);
  /* One picture to a screen reader, so its name carries what it shows: how many frames are drawing or waiting, whether it is selected,
     and the area an edit redraws or the item under handles */
  const proposal = props.proposal || [], measures = props.measures || [];
  const counts: Record<string, number> = {};
  frames.forEach((f) => { if (f.state && f.state !== 'laid-out') counts[f.state] = (counts[f.state] || 0) + 1; });
  const said = [label || alt || title || tx('pageTitle'), selected && tx('selected')].concat(Object.keys(counts).map((k) => k === 'drawing' ? tx('framesDrawing', { count: counts[k] }) : k === 'waiting' ? tx('framesWaiting', { count: counts[k] }) : k === 'failed' ? tx('framesFailed', { count: counts[k] }) : tx('frames', { count: counts[k] }) + ' ' + k.replace('-', ' ')),
    mask && (maskLabel || tx('redrawMarked')), s && (selectionLabel || tx('itemSelected')), proposal.length > 0 && tx('proposedFrames', { count: proposal.length })).concat((props.markers || []).map((m) => m.label),
    measures.map((m) => m.label || m.text), tag);
  /* The class goes on the outermost element only: the figure, else the wrapper the labels and the tag need, else the page */
  const tagged = !!tag || measures.length > 0;
  let page = (
    <span className={cx('sk-mpage', selected && 'is-selected', blank && 'is-blank', !title && !meta && !tagged && className)} style={{ width: w, height: Math.round(w * ratio) }} role="img" aria-label={said.filter(Boolean).join(', ')}>
      {image && <img {...pictureNet} className="sk-mpage__img" src={image} alt="" />}
      {frames.map((f, i) => {
        const bx = bound(f), poly = f.points && local(f.points, bx);
        return (
          <span key={i} className={cx('sk-mpage__frame', f.state && 'is-' + f.state, poly && 'is-poly', f.inset && 'is-inset', f.image && 'has-image')} style={pct(bx)}>
            {f.image && (
              <span className="sk-mpage__fpic" style={poly ? { clipPath: 'polygon(' + poly.map((q) => q[0].toFixed(2) + '% ' + q[1].toFixed(2) + '%').join(',') + ')' } : undefined}>
                <img {...pictureNet} src={f.image} alt="" />
              </span>
            )}
            {poly && outline(poly)}
            {numbers && f.number && <b>{f.number}</b>}
            {f.state === 'failed' && w >= 96 && <Icon name="warning" size="var(--mpage-failed-icon-size)" />}
            {f.state && f.state !== 'laid-out' && w >= 96 && (f.state !== 'failed' || (w * bx.w!) / 100 >= 72) && (
              <small>{f.label || (f.state === 'drawing' ? tx('drawingNow') : f.state === 'waiting' ? tx('waiting') : f.state === 'failed' ? tx('notDrawn') : '')}</small>
            )}
          </span>
        );
      })}
      {proposal.map((f, i) => {
        const bx = bound(f), poly = f.points && local(f.points, bx);
        return (
          <span key={'p' + i} className={cx('sk-mpage__prop', poly && 'is-poly')} style={pct(bx)}>
            {poly && outline(poly)}
            {w >= 96 && f.number && <b>{f.number}</b>}
          </span>
        );
      })}
      {mask && <span className="sk-mpage__mask" style={pct(mask)} />}
      {margins && <span className="sk-mpage__guide" style={{ left: margins.x + '%', right: margins.x + '%', top: margins.y + '%', bottom: margins.y + '%' }} />}
      {/* Markers say something about one spot: drawn over the art, said with the page's name, never a Tab stop of their own */}
      {(props.markers || []).map((m, i) => {
        const tone = m.tone || 'warning', icon = m.icon || (tone === 'motion' ? 'motion' : tone === 'moment' ? 'clock' : 'warning');
        return (
          <span key={'m' + i} className={cx('sk-mpage__marker', 'is-' + tone)} style={{ left: m.x + '%', top: m.y + '%' }} aria-hidden="true">
            <Icon name={icon} size="var(--mpage-marker-icon-size)" />{w >= 96 && m.label && <span>{m.short || m.label}</span>}
          </span>
        );
      })}
      {s && (
        <span className="sk-mpage__sel" style={pct(s)}>
          {SEL_HANDLES.map((k) => <span key={k} className={'sk-mpage__h is-' + k} />)}
        </span>
      )}
      {sl.body}
    </span>
  );
  /* Pixel labels may run past the paper's edge (the margin's sits half outside), and the tag stands under the page: both outside its clip */
  if (tagged) {
    page = (
      <span className={cx('sk-mpage-tagged', !title && !meta && className)} style={{ width: w }}>
        {page}
        {measures.map((m, i) => <span key={'g' + i} className="sk-mpage__measure" style={{ left: m.x + '%', top: m.y + '%' }} aria-hidden="true">{m.text}</span>)}
        {tag && <span className="sk-mpage__tag" aria-hidden="true">{tag}</span>}
      </span>
    );
  }
  if (!title && !meta) return page;
  return (
    <figure className={cx('sk-mpage-fig', align === 'end' && 'is-end', className)}>
      {page}
      <figcaption className="sk-mpage__cap" style={{ width: w }}>
        <span className="sk-mpage__captext">{title && <b>{title}</b>}{meta && <span>{meta}</span>}</span>
        {sl.get('action')}
      </figcaption>
    </figure>
  );
}
