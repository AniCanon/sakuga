import { useEffect, useRef, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { cx } from '../../internal/cx';
import { useDrag, type DragState } from '../../internal/drag';
import { prefersReducedMotion } from '../../internal/motion';
import '../../base.css';
import './SlideStage.css';

/** One slide: its picture and the picture's words. */
export interface SlideStageSlide {
  /** The picture. Without it the frame shows the `stage-fill` colour. */
  image?: string;
  /** The picture's words; only the current slide's are read. */
  alt?: string;
  /** A stable key for the slide. */
  key?: string;
  /** Where the picture sits in the frame (object-position), e.g. "70% 30%". */
  position?: string;
}

export interface SlideStageProps {
  /** One per slide, in order: its picture and the picture's words (only the current one is read). */
  slides: SlideStageSlide[];
  /** The slide showing. */
  current: number;
  /** A swipe, or Left and Right with focus inside, picked this slide. */
  onPick?: (index: number) => void;
  /** A finger or the pointer is down on it (true) or let go (false): the app holds its time, never its pause. */
  onHold?: (held: boolean) => void;
  /** Turning past the last slide goes to the first, and back. Default true. */
  loop?: boolean;
  /** A picture failed to load. */
  onImageError?: (index: number) => void;
  /** Over the pictures: the scrim, the words, SlideBars. */
  children?: ReactNode;
  /** Extra class on the root element. */
  className?: string;
  /** Inline style on the root element. */
  style?: CSSProperties;
}

/* A swipe's own state on top of the drag's: its axis, the stage's width, whether motion is reduced, how far it went and the slide
   coming in */
type Swipe = DragState & { axis?: 'x' | 'y'; w?: number; still?: boolean; dx?: number; nb?: number };

const FIELDS = 'input,textarea,select,[contenteditable="true"],[contenteditable="plaintext-only"]';

/**
 * SlideStage draws a slideshow's pictures and turns them with a swipe. Home's featured hero uses it.
 *
 * Not for the bars that pick a slide and show its time (`SlideBars`, inside it); a row of cards (`Shelf`).
 *
 * Accessibility: SlideStage adds no role of its own. The app's section names the carousel (`aria-roledescription="carousel"`), and
 * `SlideBars` is how a keyboard or screen reader picks a slide. Only the current picture is read out. Left and Right also work on the
 * desk while focus is inside. A swipe can always be done another way: the bars are pressable.
 *
 * @version 1.0
 * @see README.md for when to use it, its states and its accessibility in full.
 */
export function SlideStage({ slides, current, onPick, onHold, loop = true, onImageError, children, className, style }: SlideStageProps) {
  const list = slides || [], n = list.length, cur = Math.max(0, Math.min(current || 0, n - 1));
  const art = useRef<HTMLDivElement>(null), settle = useRef<ReturnType<typeof setTimeout>>(), hold = useRef(onHold);
  hold.current = onHold;
  const to = (d: number) => { const i = cur + d; if (loop) return (i + n) % n; return i < 0 || i >= n ? -1 : i; };
  const pick = (i: number) => { if (i >= 0 && i !== cur) onPick?.(i); };
  const layer = (i: number | undefined) => (i !== undefined && i >= 0 && art.current ? (art.current.children[i] as HTMLElement | undefined) ?? null : null);
  const num = (el: HTMLElement, name: string, d: number) => parseFloat(getComputedStyle(el).getPropertyValue(name)) || d;
  const clear = (els: (HTMLElement | null)[]) => {
    els.forEach((el) => { if (!el) return; el.style.transition = 'none'; el.style.transform = ''; el.style.opacity = ''; });
    requestAnimationFrame(() => els.forEach((el) => { if (el) el.style.transition = ''; }));
  };
  useEffect(() => () => clearTimeout(settle.current), []);
  const drag = useDrag({
    can: (e) => n > 1 && !(e.target as Element).closest(FIELDS + ',.sk-slides'),
    start: (st, e) => {
      const s = st as Swipe;
      s.axis = Math.abs(e.clientX - s.x) >= Math.abs(e.clientY - s.y) ? 'x' : 'y';
      s.w = s.el.offsetWidth || 1;
      s.still = prefersReducedMotion();
      clearTimeout(settle.current);
    },
    move: (e, st) => {
      const s = st as Swipe;
      if (s.axis !== 'x') return;
      let dx = e.clientX - s.x;
      const d = dx < 0 ? 1 : -1, nb = to(d);
      if (nb < 0) dx = dx * num(s.el, '--stage-swipe-resist', 0.25);
      s.dx = dx;
      if (s.still) return;
      const c = layer(cur), m = nb >= 0 ? layer(nb) : null;
      if (s.nb !== undefined && s.nb !== nb) clear([layer(s.nb)]);
      s.nb = nb;
      if (c) { c.style.transition = 'none'; c.style.transform = 'translateX(' + dx + 'px)'; }
      if (m) { m.style.transition = 'none'; m.style.opacity = '1'; m.style.transform = 'translateX(' + (dx + d * (s.w || 0)) + 'px)'; }
    },
    end: (_e, st) => {
      const s = st as Swipe;
      if (s.axis !== 'x') return;
      const w = s.w || 0, d = (s.dx || 0) < 0 ? 1 : -1, nb = to(d), far = nb >= 0 && Math.abs(s.dx || 0) > w * num(s.el, '--stage-swipe-commit', 0.33);
      const c = layer(cur), m = layer(s.nb);
      if (s.still) { if (far) pick(nb); return; }
      if (c) c.style.transition = '';
      if (m) m.style.transition = '';
      if (far) {
        if (c) c.style.transform = 'translateX(' + -d * w + 'px)';
        if (m) m.style.transform = 'translateX(0)';
        pick(nb);
      } else {
        if (c) c.style.transform = '';
        if (m) m.style.transform = 'translateX(' + d * w + 'px)';
      }
      settle.current = setTimeout(() => clear([c, m]), num(s.el, '--stage-swipe-ms', 240));
    },
    cancel: (_e, st) => {
      const s = st as Swipe;
      const c = layer(cur), m = layer(s.nb);
      if (c) { c.style.transition = ''; c.style.transform = ''; }
      if (m) { m.style.transition = ''; m.style.transform = 'translateX(' + ((s.dx || 0) < 0 ? 1 : -1) * (s.w || 0) + 'px)'; }
      settle.current = setTimeout(() => clear([c, m]), num(s.el, '--stage-swipe-ms', 240));
    },
  });
  const down = (e: ReactPointerEvent<HTMLDivElement>) => {
    drag.handlers.onPointerDown(e);
    if (!hold.current || e.button) return;
    hold.current(true);
    const up = (u: PointerEvent) => {
      if (u.pointerId !== e.pointerId) return;
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      hold.current?.(false);
    };
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };
  const keys = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.defaultPrevented || n < 2 || e.altKey || e.ctrlKey || e.metaKey || (e.target as Element).closest(FIELDS)) return;
    const i = e.key === 'ArrowRight' ? to(1) : e.key === 'ArrowLeft' ? to(-1) : -2;
    if (i === -2) return;
    e.preventDefault();
    pick(i);
  };
  return (
    <div className={cx('sk-slidestage', drag.dragging && 'is-dragging', className)} style={style} onPointerDown={down} onKeyDown={keys}>
      <div ref={art} className="sk-slidestage__art">
        {list.map((s, i) => {
          const on = i === cur;
          return (
            <div key={s.key != null ? s.key : i} className={cx('sk-slidestage__slide', on && 'is-shown')}>
              {s.image && (
                <img className="sk-slidestage__img" src={s.image} alt={on ? s.alt || '' : ''} aria-hidden={on ? undefined : 'true'} draggable={false}
                  style={s.position ? { objectPosition: s.position } : undefined} onError={onImageError ? () => onImageError(i) : undefined} />
              )}
            </div>
          );
        })}
      </div>
      {children}
    </div>
  );
}
