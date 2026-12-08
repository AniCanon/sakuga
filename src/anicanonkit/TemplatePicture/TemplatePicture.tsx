import { Fragment } from 'react';
import { cx } from '../../internal/cx';
import { useUid } from '../../internal/uid';
import type { MangaFrame } from '../MangaPage/MangaPage';
import '../../base.css';
import './TemplatePicture.css';

export interface TemplatePictureProps {
  /** The template's frames, as on MangaPage (with `points` and `inset`). */
  frames?: MangaFrame[];
  /** The index of the frame the template is built round, drawn in screentone. */
  focus?: number;
  /** Extra class on the root element. */
  className?: string;
}

const PW = 70, PH = 99;
const n = (v: number) => v.toFixed(2);
function path(f: MangaFrame) {
  if (f.points) return 'M' + f.points.map((q) => n((q.x / 100) * PW) + ' ' + n((q.y / 100) * PH)).join('L') + 'Z';
  const x = ((f.x ?? 0) / 100) * PW, y = ((f.y ?? 0) / 100) * PH, w = ((f.w ?? 0) / 100) * PW, h = ((f.h ?? 0) / 100) * PH;
  return 'M' + n(x) + ' ' + n(y) + 'h' + n(w) + 'v' + n(h) + 'h' + n(-w) + 'Z';
}

/**
 * TemplatePicture is a page template's picture alone: its frames on paper, the `focus` frame in screentone, an `inset` frame
 * with its keyline. `TemplateTiles` draws one in each tile; use it alone where a template is shown elsewhere (the page's layout
 * row in an inspector).
 *
 * Not for choosing a template (`TemplateTiles`); the page itself (`MangaPage`).
 *
 * Accessibility: Hidden from screen readers; name the template in the words beside it.
 *
 * @version 1.0
 * @see README.md for when to use it, its states and its accessibility in full.
 */
export function TemplatePicture({ frames, focus, className }: TemplatePictureProps) {
  const id = useUid('sk-tone');
  return (
    <svg className={cx('sk-tplpic', className)} viewBox={'0 0 ' + PW + ' ' + PH} aria-hidden="true">
      <defs>
        <pattern id={id} width={2.4} height={2.4} patternUnits="userSpaceOnUse">
          <rect width={2.4} height={2.4} className="sk-tplpic__paper" />
          <circle cx={1.2} cy={1.2} r={0.55} className="sk-tplpic__dot" />
        </pattern>
      </defs>
      <rect width={PW} height={PH} className="sk-tplpic__paper" />
      {(frames || []).map((f, i) => (
        <Fragment key={i}>
          {f.inset && <path d={path(f)} className="sk-tplpic__keyline" />}
          <path d={path(f)} className={cx('sk-tplpic__frame', i === focus && 'is-focus')} fill={i === focus ? 'url(#' + id + ')' : undefined} />
        </Fragment>
      ))}
    </svg>
  );
}
