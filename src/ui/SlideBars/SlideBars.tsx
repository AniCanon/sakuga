import { useRef, type KeyboardEvent, type ReactNode } from 'react';
import { cx } from '../../internal/cx';
import { useWords } from '../../internal/words';
import { IconButton } from '../IconButton/IconButton';
import { words as ownWords } from './words';
import '../../base.css';
import '../IconButton/IconButton.css';
// The track is the Progress atom's height
import '../Progress/Progress.css';
import './SlideBars.css';

export interface SlideBarsProps {
  /** One per slide; `label` names it ("Show" and the label). */
  slides: { label: string }[];
  /** The slide showing. */
  current: number;
  /** A bar pressed, or the arrows, Home or End: the slide to show. */
  onPick?: (index: number) => void;
  /** The viewer paused: the current bar full and still, the button reads Play. */
  paused?: boolean;
  /**
   * The page holds the slideshow (pointer or focus on the hero, a layer open over it, the tab hidden): the fill stops where it is
   * and goes on from there when the hold ends; the button keeps the viewer's own state.
   */
  held?: boolean;
  /** With it, the pause (and play) button sits after the bars. */
  onPause?: () => void;
  /** The slide's time in ms; default 9000 (`slides-duration`). */
  duration?: number;
  /** Restarts the current bar's fill when the same slide shows again. */
  cycle?: number;
  /** Names the group. Default "Slides". */
  label?: string;
  /** More controls after the pause (Unmute trailer). */
  children?: ReactNode;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * SlideBars picks the slide a slideshow shows: a bar per slide, at the hero's foot, with the slideshow's pause beside them.
 *
 * Not for pages of a list (`Pagination`); moving through a video (`Scrubber`); steps of a flow (`Stepper`); a row of cards that
 * pages sideways (`Shelf`).
 *
 * Accessibility: A group named by `label` (default "Slides"); each bar is a button named "Show" and the slide's label,
 * `aria-pressed` on the current one; the bars are one Tab stop that the arrow keys, Home and End move through, showing each
 * slide as they go; the pause is a button after them, "Pause slideshow" or "Play slideshow". Gap: the slide that shows is not
 * announced; the page's hero region says it.
 *
 * @version 1.1
 * @see README.md for when to use it, its states and its accessibility in full.
 */
export function SlideBars(props: SlideBarsProps) {
  const tx = useWords(ownWords);
  const list = props.slides || [], cur = Math.max(0, Math.min(props.current || 0, list.length - 1));
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const pick = (i: number, focus?: boolean) => { props.onPick?.(i); if (focus) refs.current[i]?.focus(); };
  // The bars are one Tab stop: the arrows move to the previous or next slide and show it, Home and End the first and last
  const keys = (e: KeyboardEvent) => {
    const n = list.length;
    if (!n) return;
    let i: number;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') i = (cur + 1) % n;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') i = (cur - 1 + n) % n;
    else if (e.key === 'Home') i = 0;
    else if (e.key === 'End') i = n - 1;
    else return;
    e.preventDefault();
    pick(i, true);
  };
  const run = !props.paused;
  return (
    <div className={cx('sk-slides', props.className)} role="group" aria-label={props.label || tx('slides')}>
      <div className="sk-slides__bars" onKeyDown={keys}>
        {list.map((s, i) => {
          const on = i === cur;
          return (
            <button key={i} ref={(el) => { refs.current[i] = el; }} type="button" className={cx('sk-slides__bar', on && 'is-current')} tabIndex={on ? 0 : -1}
              aria-pressed={on} aria-label={tx('showSlide', { name: s.label })} onClick={() => pick(i)}>
              <span className="sk-slides__track" aria-hidden="true">
                {/* A new key restarts the fill: a new slide, the same one shown again (`cycle`), or the slideshow running again */}
                {on && <span key={run ? `run${i}-${props.cycle || 0}` : 'still'} className={cx('sk-slides__fill', run && 'is-running', run && props.held && 'is-held')}
                  style={run && props.duration ? { animationDuration: props.duration + 'ms' } : undefined} />}
              </span>
            </button>
          );
        })}
      </div>
      {props.onPause && <IconButton variant="media" icon={props.paused ? 'play' : 'pause'} iconSize="var(--slides-pause-icon-size)" label={props.paused ? tx('playSlides') : tx('pauseSlides')} onClick={props.onPause} />}
      {props.children}
    </div>
  );
}
