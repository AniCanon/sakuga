import { Children, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { cx } from '../../internal/cx';
import { prefersReducedMotion, tokenEase, tokenMs } from '../../internal/motion';
import { useWords } from '../../internal/words';
import { IconButton } from '../IconButton/IconButton';
import { words as ownWords } from './words';
import '../../base.css';
import '../IconButton/IconButton.css';
import './Shelf.css';

export interface ShelfProps {
  /** Names the row (a region). */
  label: string;
  /** Cards a page holds; a fraction (2.4) shows the next one's edge. Default 4. */
  columns?: number;
  /** Runs the row past its column to the screen's edges (the page gutter, px or a length), cards still starting at the gutter. */
  bleed?: number | string;
  /** The cards. */
  children: ReactNode;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Shelf is a row of cards that turns a page at a time: the shelves of Home (Continue watching, New episodes, a series' posters).
 *
 * Not for cards that all fit or wrap into rows (a grid in the layout); a creator's productions with their menus (a grid of
 * `MediaCard`s); frames in the editor (`LayerStrip` or `Thumb`s).
 *
 * Accessibility: A region named by `label` holding a list; each card is a list item, and Tab walks every card while the
 * browser brings it into view. Back and More are buttons named "Back" and "More" for the pointer, kept out of the Tab order
 * because Tab already reaches every card.
 *
 * @version 1.0
 * @see README.md for when to use it, its states and its accessibility in full.
 */
export function Shelf({ label, columns = 4, bleed, children, className }: ShelfProps) {
  const tx = useWords(ownWords);
  const track = useRef<HTMLDivElement>(null), anim = useRef(0);
  const [ends, setEnds] = useState<[boolean, boolean]>([true, false]);
  const seen = useRef(ends);

  function check() {
    const t = track.current;
    if (!t) return;
    const start = t.scrollLeft <= 1, end = t.scrollLeft + t.clientWidth >= t.scrollWidth - 1;
    if (start !== seen.current[0] || end !== seen.current[1]) {
      seen.current = [start, end];
      setEnds([start, end]);
    }
  }
  useEffect(() => {
    check();
    const t = track.current, ro = t && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(check) : null;
    if (ro && t) ro.observe(t);
    return () => {
      ro?.disconnect();
      cancelAnimationFrame(anim.current);
    };
  }, []);

  /* A full page, landing on a card's start: scripted, since a smooth scroll can't take the shelf's own time and easing */
  function turn(dir: 1 | -1) {
    const t = track.current;
    if (!t) return;
    const gap = parseFloat(getComputedStyle(t).columnGap) || 0, from = t.scrollLeft;
    const to = Math.max(0, Math.min(from + dir * (t.clientWidth + gap), t.scrollWidth - t.clientWidth));
    cancelAnimationFrame(anim.current);
    if (prefersReducedMotion()) {
      t.scrollLeft = to;
      return;
    }
    const duration = tokenMs('--shelf-turn-duration', 560), ease = tokenEase('--shelf-turn-easing');
    let start = 0;
    t.style.scrollSnapType = 'none';
    const step = (ms: number) => {
      if (!start) start = ms;
      const k = Math.min(1, (ms - start) / duration);
      t.scrollLeft = from + (to - from) * ease(k);
      if (k < 1) anim.current = requestAnimationFrame(step);
      else {
        t.style.scrollSnapType = '';
        check();
      }
    };
    anim.current = requestAnimationFrame(step);
  }

  const style = { '--shelf-columns': columns } as CSSProperties & Record<string, string | number>;
  if (bleed !== undefined) style['--shelf-bleed'] = typeof bleed === 'number' ? `${bleed}px` : bleed;
  return (
    <section className={cx('sk-shelf', bleed !== undefined && 'sk-shelf--bleed', className)} aria-label={label} style={style}>
      <div ref={track} className="sk-shelf__track" role="list" onScroll={check}>
        {Children.toArray(children).map((child, i) => (
          <div key={i} role="listitem" className="sk-shelf__item">
            {child}
          </div>
        ))}
      </div>
      <span className="sk-shelf__turn sk-shelf__turn--back" hidden={ends[0] || undefined}>
        <IconButton variant="media" icon="chevron-left" label={tx('shelfBack')} tabIndex={-1} onClick={() => turn(-1)} />
      </span>
      <span className="sk-shelf__turn sk-shelf__turn--more" hidden={ends[1] || undefined}>
        <IconButton variant="media" icon="chevron-right" label={tx('shelfMore')} tabIndex={-1} onClick={() => turn(1)} />
      </span>
    </section>
  );
}
