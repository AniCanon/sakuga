import { cx } from '../../internal/cx';
import '../../base.css';
import './ToolPreview.css';

type Point = { x: number; y: number };

export interface ToolPreviewProps {
  /** The box being drawn, in percent of the page: an accent outline with four corner handles. */
  box?: { x: number; y: number; w: number; h: number };
  /** A line being dragged, in percent of the page: dashed from one point to another, with a dot at its end. */
  line?: { from: Point; to: Point };
  /** Tags the box, else the line's end ("New panel 6.3 · 44 × 28%"). */
  label?: string;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * ToolPreview is what a tool is making, drawn on the page while it works and gone when it lets go: the box of a new panel with
 * its size, or the line of a balloon's tail being dragged. It sits inside a positioned page, in percent of it.
 *
 * Not for an item already made and selected (`MangaPage` `selection`); a layout offered to accept or decline (`MangaPage`
 * `proposal`).
 *
 * Accessibility: Hidden from screen readers, since it follows the pointer; the tool says what it made when it lets go. In forced
 * colours the outline is Highlight.
 *
 * @version 1.0
 * @see README.md for when to use it, its states and its accessibility in full.
 */
export function ToolPreview({ box: b, line: l, label, className }: ToolPreviewProps) {
  return (
    <span className={cx('sk-toolpv', className)} aria-hidden="true">
      {b && (
        <span className="sk-toolpv__box" style={{ left: b.x + '%', top: b.y + '%', width: b.w + '%', height: b.h + '%' }}>
          {(['nw', 'ne', 'sw', 'se'] as const).map((k) => <i key={k} className={'is-' + k} />)}
          {label && <span className="sk-toolpv__tag">{label}</span>}
        </span>
      )}
      {l && (
        <svg className="sk-toolpv__line" viewBox="0 0 100 100" preserveAspectRatio="none">
          <line x1={l.from.x} y1={l.from.y} x2={l.to.x} y2={l.to.y} />
        </svg>
      )}
      {l && <span className="sk-toolpv__end" style={{ left: l.to.x + '%', top: l.to.y + '%' }} />}
      {l && !b && label && <span className="sk-toolpv__tag is-free" style={{ left: l.to.x + '%', top: l.to.y + '%' }}>{label}</span>}
    </span>
  );
}
