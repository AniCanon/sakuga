import type { CSSProperties } from 'react';
import { cx } from '../../internal/cx';
import { pictureNet } from '../../internal/picture';
import '../../base.css';
import '../ToolPreview/ToolPreview.css';
import './MangaFigure.css';

type Area = { x: number; y: number; w: number; h: number };

export interface MangaFigureProps {
  /** The figure, cut out. */
  image: string;
  /** Where it stands, in percent of the page. Default 30 × 50 at the top left. */
  box?: Area;
  /** The frame it stands in, in percent of the page: it is cut at that frame's sides and bottom and stands out of its top. */
  panel?: Area;
  /** Degrees it is turned. */
  rotate?: number;
  /** Mirrors it. */
  flip?: boolean;
  /** Puts it under handles and a rotate handle. */
  selected?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

const at = (a: Area) => ({ left: a.x + '%', top: a.y + '%', width: a.w + '%', height: a.h + '%' });

/**
 * MangaFigure is a character drawn over the page's panels, not inside one: their figure stands across the frames, as a manga
 * does for an entrance. It sits inside a positioned page, in percent of it.
 *
 * Not for a character inside one panel: that is the panel's own drawing; a cast member's picture in a list (`Thumb`).
 *
 * Accessibility: Hidden from screen readers; the page's Layers list names it, and that is where it is reached by keyboard. In
 * forced colours its selection is Highlight.
 *
 * @version 1.0
 * @see README.md for when to use it, its states and its accessibility in full.
 */
export function MangaFigure({ image, box, panel: p, rotate, flip, selected, className }: MangaFigureProps) {
  const b = box || { x: 0, y: 0, w: 30, h: 50 };
  const pic = <img {...pictureNet} className="sk-mfig__img" src={image} alt="" style={flip ? { transform: 'scaleX(-1)' } : undefined} />;
  const inner = p ? (
    <span className="sk-mfig__clip" style={at(p)}>
      <span className="sk-mfig__at" style={at({ x: ((b.x - p.x) / p.w) * 100, y: ((b.y - p.y) / p.h) * 100, w: (b.w / p.w) * 100, h: (b.h / p.h) * 100 })}>{pic}</span>
    </span>
  ) : (
    <span className="sk-mfig__at" style={at(b)}>{pic}</span>
  );
  return (
    <span className={cx('sk-mfig', className)} aria-hidden="true" style={rotate ? ({ '--mfig-rotate': rotate + 'deg' } as CSSProperties) : undefined}>
      {inner}
      {selected && (
        <span className="sk-mfig__sel" style={at(b)}>
          {(['nw', 'ne', 'sw', 'se'] as const).map((k) => <i key={k} className={'is-' + k} />)}
          <b className="sk-mfig__rot" />
        </span>
      )}
    </span>
  );
}
