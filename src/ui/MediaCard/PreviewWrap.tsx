import { Fragment, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { cx } from '../../internal/cx';
import { prefersReducedMotion, tokenMs } from '../../internal/motion';
import { tokenPx } from '../../internal/size';
import { useWords } from '../../internal/words';
import { words as ownWords } from './words';
import { pictureNet } from '../../internal/picture';

/** What a card says before it is opened: its picture or a muted clip, the title, facts, a few lines and its own actions. */
export interface CardPreview {
  /** A muted clip that loops; never under reduced motion, where the still picture shows. */
  video?: string;
  /** The picture; the card's own when left out. */
  image?: string;
  /** Where the picture's subject sits, as CSS object-position. */
  imagePosition?: string;
  /** The series' logo over the picture. */
  logo?: string;
  /** What it is: the episode's or the series' name. */
  title?: ReactNode;
  /** Joined by a middle dot: "E4", "22 min", "13+". */
  facts?: string[];
  /** Three lines of what it is. */
  text?: string;
  /** The card's own actions: Play, Follow, More info. */
  actions?: ReactNode;
  /** Names the surface. Default "Preview of" and the title. */
  label?: string;
}

type State = 'open' | 'still' | 'leaving' | null;

/* A card's preview. Where a pointer hovers, resting on the card (media-card-preview-delay) or keyboard focus waiting as long
   opens a raised surface grown out of the card. It sits inside the card's wrapper, so Tab goes from the card into its actions
   and leaving both closes it; Escape closes it and gives focus back to the card; a scroll or a resize closes it. Where nothing
   hovers it never opens: a tap follows the card. `open` draws it open, still, for a board */
export function PreviewWrap({
  preview,
  open: openStill,
  name,
  image,
  className,
  style,
  children,
}: {
  preview: CardPreview;
  open?: boolean;
  name?: string;
  image?: string;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const tx = useWords(ownWords);
  const wrap = useRef<HTMLDivElement>(null), timer = useRef(0), surfRef = useRef<HTMLDivElement>(null);
  const [state, set] = useState<State>(openStill ? 'still' : null);
  const now = useRef<State>(state);
  now.current = state;
  const [pos, setPos] = useState<(CSSProperties & { top: number; transformOrigin: string }) | null>(null);
  const quiet = prefersReducedMotion();
  // Whether the pointer is over the card's wrap now; a wait opens the preview only if it still is
  const inside = useRef(false);
  const waitingScroll = useRef(() => stopWaiting());
  const card = () => wrap.current?.querySelector<HTMLElement>('.sk-card') ?? null;

  function place(): boolean {
    const frame = card()?.querySelector('.sk-card__frame');
    if (!frame) return false;
    const r = frame.getBoundingClientRect(), vw = document.documentElement.clientWidth || window.innerWidth, edge = tokenPx('--media-card-preview-edge', 16);
    const grow = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--media-card-preview-grow')) || 1.5;
    const w = Math.max(r.width * grow, tokenPx('--media-card-preview-min-width', 320));
    const fh = (w * 9) / 16, x = Math.max(edge, Math.min(r.left + r.width / 2 - w / 2, vw - w - edge)), y = Math.max(edge, r.top + r.height / 2 - fh / 2);
    setPos({
      left: x,
      top: y,
      width: w,
      ['--media-card-preview-from' as string]: String(Math.min(1, r.width / w)),
      transformOrigin: `${Math.round(r.left + r.width / 2 - x)}px ${Math.round(r.top + r.height / 2 - y)}px`,
    });
    return true;
  }
  /* Only ever for the card under the pointer or holding focus: a wait that ends after the page moved the card away opens nothing */
  function here(): boolean {
    return inside.current || !!wrap.current?.contains(document.activeElement);
  }
  function open() {
    stopWaiting();
    if (here() && place()) set('open');
  }
  /* A scroll while waiting moves the card from under the pointer: the wait ends */
  function stopWaiting() {
    window.clearTimeout(timer.current);
    timer.current = 0;
    window.removeEventListener('scroll', waitingScroll.current, true);
  }
  function later() {
    stopWaiting();
    if (now.current === 'open' || now.current === 'still') return;
    window.addEventListener('scroll', waitingScroll.current, true);
    timer.current = window.setTimeout(open, tokenMs('--media-card-preview-delay', 360));
  }
  function shut(back: boolean) {
    stopWaiting();
    if (back) card()?.focus();
    if (now.current !== 'open' && now.current !== 'still') return;
    if (quiet || now.current === 'still') {
      set(null);
      return;
    }
    set('leaving');
    timer.current = window.setTimeout(() => set(null), tokenMs('--media-card-preview-out-duration', 250));
  }

  useLayoutEffect(() => {
    if (openStill && place()) set('still');
    // place() reads the card as it lies; it runs again when a board asks for the preview open
  }, [openStill]);
  /* Kept inside the window's foot too: once drawn, a preview that would run past it moves up */
  useLayoutEffect(() => {
    const el = surfRef.current;
    if (!el || !pos || state === 'leaving') return;
    const edge = tokenPx('--media-card-preview-edge', 16), height = el.offsetHeight, vh = window.innerHeight, top = pos.top;
    if (top + height > vh - edge) {
      const next = Math.max(edge, vh - edge - height), [ox, oy] = pos.transformOrigin.split(' ');
      setPos({ ...pos, top: next, transformOrigin: `${ox} ${parseFloat(oy) + top - next}px` });
    }
  }, [state, pos]);
  useEffect(() => {
    if (state !== 'open') return undefined;
    const go = () => shut(false);
    window.addEventListener('scroll', go, true);
    window.addEventListener('resize', go);
    return () => {
      window.removeEventListener('scroll', go, true);
      window.removeEventListener('resize', go);
    };
    // shut reads only refs and setters
  }, [state]);
  useEffect(() => () => stopWaiting(), []);

  const hovers = typeof window === 'undefined' || !window.matchMedia || window.matchMedia('(hover: hover)').matches;
  const facts = (preview.facts || []).filter(Boolean);
  const picture = preview.image || image;
  const surface = state && pos && (
    <div
      ref={surfRef}
      className={cx('sk-preview', state === 'leaving' && 'is-leaving', state === 'still' && 'is-still')}
      role="group"
      aria-label={preview.label || tx('previewOf', { name: name ?? '' })}
      style={pos}
    >
      <div className="sk-preview__frame">
        {preview.video && !quiet ? (
          <video
            src={preview.video}
            poster={picture}
            autoPlay
            loop
            playsInline
            aria-hidden="true"
            ref={(v) => {
              if (!v) return;
              v.muted = true;
              void v.play?.()?.catch(() => undefined);
            }}
          />
        ) : (
          picture && <img {...pictureNet} src={picture} alt="" style={preview.imagePosition ? { objectPosition: preview.imagePosition } : undefined} />
        )}
        {preview.logo && <img {...pictureNet} className="sk-preview__logo" src={preview.logo} alt="" />}
      </div>
      <div className="sk-preview__body">
        {preview.title && <span className="sk-preview__title">{preview.title}</span>}
        {facts.length > 0 && (
          <span className="sk-preview__facts">
            {facts.map((fact, i) => (
              <Fragment key={i}>
                {i > 0 && <span aria-hidden="true" className="sk-preview__dot">·</span>}
                <span>{fact}</span>
              </Fragment>
            ))}
          </span>
        )}
        {preview.text && <p className="sk-preview__text">{preview.text}</p>}
        {preview.actions && <div className="sk-preview__actions">{preview.actions}</div>}
      </div>
    </div>
  );
  return (
    <div
      ref={wrap}
      className={cx('sk-preview-wrap', className)}
      style={style}
      onPointerEnter={(e) => {
        if (e.pointerType === 'touch') return;
        inside.current = true;
        if (hovers) later();
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === 'touch') return;
        inside.current = false;
        shut(false);
      }}
      onFocus={(e) => {
        const c = card();
        if (c && e.target === c && c.matches?.(':focus-visible')) later();
      }}
      onBlur={(e) => {
        if (!wrap.current || !wrap.current.contains(e.relatedTarget as Node | null)) shut(false);
      }}
      onKeyDown={(e: KeyboardEvent) => {
        if (e.key === 'Escape' && (now.current === 'open' || now.current === 'still' || timer.current)) {
          e.stopPropagation();
          shut(true);
        }
      }}
    >
      {children}
      {surface}
    </div>
  );
}
