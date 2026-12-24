import { Fragment, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { cx } from '../../internal/cx';
import { useMark } from '../../internal/mark';
import { prefersReducedMotion, tokenMs } from '../../internal/motion';
import { tokenPart, tokenPx } from '../../internal/size';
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

interface Box { x: number; y: number; w: number; h: number }

/* The card's frame and the preview's, in window coordinates; `from` and `to` are the logo's places inside each frame */
interface Shape {
  left: number;
  top: number;
  w: number;
  frame: number;
  /** 0 until the preview's words have been drawn and read. */
  h: number;
  card: Box;
  radius: string;
  /** What the card shows now: its picture, its logo in the well, or the words that say it has none. */
  base?: string;
  basePosition?: string;
  well: boolean;
  none?: string;
  from?: Box;
  to?: Box;
}

/* Shared by every card on the page: a preview opens sooner while another is open or has only just closed */
let previewsOpen = 0, previewShutAt = -Infinity;
/* px per ms: a pointer passing over, not choosing */
const PREVIEW_FAST = 0.6;

/* Where an object-fit: contain picture is really drawn inside its box */
function drawnIn(img: HTMLImageElement, box: Box, alignX: number, alignY: number): Box {
  const k = Math.min(box.w / img.naturalWidth, box.h / img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k;
  return { x: box.x + (box.w - w) * alignX, y: box.y + (box.h - h) * alignY, w, h };
}

/* A card's preview: the card becomes it. The surface starts exactly on the card's frame, wearing the card's own picture and logo, and
   that one shape widens to the preview: the logo travels to the corner, the key art comes in over the card's, the words stand where
   they are read. Everything reads one registered number, --card-preview-p (0 the card, 1 the preview), so leaving halfway turns round
   from where it is. It opens once the pointer slows on the card (media-card-preview-delay), sooner while another is open or has only
   just closed (-delay-next), or when keyboard focus has rested there (-delay-focus). A pointer passing over, and a page scrolled under
   a still pointer, open nothing. It sits inside the card's wrapper, so Tab goes from the card into its actions and leaving both closes
   it; Escape closes it and gives focus back to the card; a scroll or a resize closes it. Where nothing hovers it never opens.
   `open` draws it open, still, for a board */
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
  const tx = useWords(ownWords), Brand = useMark();
  const wrap = useRef<HTMLDivElement>(null), body = useRef<HTMLDivElement>(null), timer = useRef(0), end = useRef(0);
  const [state, setState] = useState<State>(null);
  const now = useRef<State>(null);
  const [shape, setShape] = useState<Shape | null>(null);
  const [readySrc, setReady] = useState<string | null>(null);
  // The key art that loaded only once the preview was up: it fades in, where art already here comes in with the shape
  const [lateSrc, setLate] = useState<string | null>(null);
  // Whether the pointer is over the card's wrap now, and where it last was
  const inside = useRef(false), last = useRef({ x: 0, y: 0, t: 0 });
  const waitingScroll = useRef(() => stopWaiting());
  const quiet = prefersReducedMotion();
  const picture = preview.image || image;
  const card = () => wrap.current?.querySelector<HTMLElement>('.sk-card') ?? null;

  /* Read by handlers and timers between two renders, so it changes at once */
  function set(next: State) {
    now.current = next;
    setState(next);
  }

  function measure(): Shape | null {
    const frame = card()?.querySelector<HTMLElement>('.sk-card__frame');
    if (!frame) return null;
    const r = frame.getBoundingClientRect(), edge = tokenPx('--media-card-preview-edge', 16), vw = document.documentElement.clientWidth || window.innerWidth;
    const grow = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--media-card-preview-grow')) || 1.5;
    const w = Math.round(Math.max(r.width * grow, tokenPx('--media-card-preview-min-width', 320))), fh = Math.round((w * 9) / 16);
    const out: Shape = {
      left: Math.max(edge, Math.min(r.left + r.width / 2 - w / 2, vw - w - edge)),
      top: r.top,
      w,
      frame: fh,
      h: 0,
      card: { x: r.left, y: r.top, w: r.width, h: r.height },
      radius: getComputedStyle(frame.querySelector('.sk-clip') ?? frame).borderRadius || '0px',
      well: !!frame.querySelector('.sk-card__none--logo'),
      none: frame.querySelector('.sk-card__none:not(.sk-card__none--logo)')?.textContent ?? undefined,
    };
    const img = frame.querySelector<HTMLImageElement>('.sk-card__img');
    if (img?.naturalWidth) {
      out.base = img.src;
      out.basePosition = getComputedStyle(img).objectPosition;
    }
    const over = frame.querySelector<HTMLImageElement>('.sk-card__logo'), logo = over ?? frame.querySelector<HTMLImageElement>('.sk-card__none-logo');
    if (logo?.naturalWidth && preview.logo) {
      const b = logo.getBoundingClientRect(), series = !!frame.closest('.sk-card--series');
      const inset = tokenPx('--media-card-preview-logo-inset', 12), height = fh * tokenPart('--media-card-preview-logo-height', 0.3);
      out.from = drawnIn(logo, { x: b.left - r.left, y: b.top - r.top, w: b.width, h: b.height }, over && !series ? 0 : 0.5, over ? 1 : 0.5);
      out.to = drawnIn(logo, { x: inset, y: fh - inset - height, w: w * tokenPart('--media-card-preview-logo-max-width', 0.55), h: height }, 0, 1);
    }
    return out;
  }

  function open(still: boolean) {
    stopWaiting();
    if (!still && !inside.current && !wrap.current?.contains(document.activeElement)) return;
    if (now.current === 'open') return;
    if (now.current === 'leaving') {
      window.clearTimeout(end.current);
      previewsOpen++;
      set('open');
      return;
    }
    const measured = measure();
    if (!measured) return;
    if (!still) previewsOpen++;
    setShape(measured);
    set(still ? 'still' : 'open');
  }

  /* The preview's height is its words': read once, then the whole is placed over the card and inside the window */
  useLayoutEffect(() => {
    const el = wrap.current, words = body.current;
    if (!el || !words || !shape || !state) return;
    if (!shape.h) {
      const edge = tokenPx('--media-card-preview-edge', 16), h = shape.frame + words.offsetHeight, c = shape.card;
      const want = c.y + (c.h - (c.h > shape.frame ? h : shape.frame)) / 2;
      setShape({ ...shape, h, top: Math.max(edge, Math.min(want, window.innerHeight - edge - h)) });
      return;
    }
    // The browser draws the card's own shape first, so the number has somewhere to start from
    void getComputedStyle(el).getPropertyValue('--card-preview-p');
    el.setAttribute('data-preview', state);
  }, [state, shape]);

  /* A scroll while waiting moves the card from under the pointer: the wait ends */
  function stopWaiting() {
    window.clearTimeout(timer.current);
    timer.current = 0;
    window.removeEventListener('scroll', waitingScroll.current, true);
  }
  function wait(ms: number) {
    stopWaiting();
    window.addEventListener('scroll', waitingScroll.current, true);
    timer.current = window.setTimeout(() => open(false), ms);
  }
  function rest() {
    const warm = previewsOpen > 0 || performance.now() - previewShutAt < tokenMs('--media-card-preview-warm', 360);
    return warm ? tokenMs('--media-card-preview-delay-next', 60) : tokenMs('--media-card-preview-delay', 100);
  }
  function shut(back: boolean) {
    if (back) card()?.focus();
    // After the focus, which starts a wait of its own: Escape would open the preview again
    stopWaiting();
    if (now.current !== 'open') return;
    previewsOpen = Math.max(0, previewsOpen - 1);
    previewShutAt = performance.now();
    set('leaving');
    end.current = window.setTimeout(gone, tokenMs('--media-card-preview-out-duration', 160) + 40);
  }
  function gone() {
    wrap.current?.removeAttribute('data-preview');
    setShape(null);
    setLate(null);
    set(null);
  }

  useLayoutEffect(() => {
    if (openStill) open(true);
    else if (now.current === 'still') gone();
    // open() reads the card as it lies; it runs again when a board asks for the preview open
  }, [openStill]);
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
  useEffect(() => () => {
    stopWaiting();
    window.clearTimeout(end.current);
    if (now.current === 'open') {
      previewsOpen = Math.max(0, previewsOpen - 1);
      now.current = null;
    }
  }, []);

  /* It opens when the pointer slows on the card. A page scrolled under a still pointer moves nothing, so opens nothing */
  function moved(e: PointerEvent) {
    if (!hovers || e.pointerType === 'touch') return;
    const before = last.current, dt = e.timeStamp - before.t, distance = Math.hypot(e.clientX - before.x, e.clientY - before.y);
    last.current = { x: e.clientX, y: e.clientY, t: e.timeStamp };
    if (!inside.current || now.current === 'open' || now.current === 'still') return;
    const fast = dt > 0 && dt < 80 && distance / dt > PREVIEW_FAST;
    if (now.current === 'leaving') {
      if (distance > 0 && !fast) open(false);
      return;
    }
    if (distance > 0 && (!timer.current || fast)) wait(rest());
  }

  const hovers = typeof window === 'undefined' || !window.matchMedia || window.matchMedia('(hover: hover)').matches;
  const facts = (preview.facts || []).filter(Boolean);
  let surface: ReactNode = null;
  if (shape && state) {
    const { card: c, from, to } = shape;
    const vars: Record<string, string | number> = {
      left: shape.left, top: shape.top,
      '--w': `${shape.w}px`, '--h': `${shape.h}px`, '--fh': `${shape.frame}px`, '--w0': `${c.w}px`, '--h0': `${c.h}px`,
      '--x0': `${c.x - shape.left}px`, '--y0': `${c.y - shape.top}px`, '--r0': shape.radius,
    };
    if (from && to) {
      Object.assign(vars, {
        '--lfx': `${from.x}px`, '--lfy': `${from.y}px`, '--ltx': `${to.x}px`, '--lty': `${to.y}px`,
        '--lw': `${to.w}px`, '--lh': `${to.h}px`, '--ls': from.w / to.w,
      });
    }
    const same = !!picture && shape.base === new URL(picture, document.baseURI).href && !preview.imagePosition;
    const ready = !!picture && readySrc === picture;
    surface = (
      <div className="sk-preview" role="group" aria-label={preview.label || tx('previewOf', { name: name ?? '' })} style={vars as CSSProperties}>
        <div className="sk-preview__clip">
          <div className="sk-preview__body" ref={body}>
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
        <div className={cx('sk-preview__frame', shape.well && 'is-well')}>
          {shape.base && <img className="sk-preview__base" src={shape.base} alt="" style={{ objectPosition: shape.basePosition }} />}
          {/* A card with no picture goes on saying so */}
          {shape.none && !ready && (
            <span className="sk-card__none sk-preview__none" aria-hidden="true">
              {Brand && <Brand size="var(--card-none-mark-size)" />}
              <span>{shape.none}</span>
            </span>
          )}
          {/* The card's own picture or logo stays until the key art is here: never an empty box */}
          {picture && !same && (
            <img
              className={cx('sk-preview__art', ready && 'is-ready', lateSrc === picture && 'is-late')}
              src={picture}
              alt=""
              style={preview.imagePosition ? { objectPosition: preview.imagePosition } : undefined}
              ref={(img) => { if (img?.complete && img.naturalWidth && !ready) setReady(picture); }}
              onLoad={() => {
                if (!ready) setLate(picture);
                setReady(picture);
              }}
            />
          )}
          {preview.video && !quiet && (
            <video
              className="sk-preview__video"
              src={preview.video}
              autoPlay
              loop
              playsInline
              aria-hidden="true"
              onPlaying={(e) => e.currentTarget.classList.add('is-ready')}
              ref={(v) => {
                if (!v) return;
                v.muted = true;
                void v.play?.()?.catch(() => undefined);
              }}
            />
          )}
          {preview.logo && <img {...pictureNet} className={cx('sk-preview__logo', !from && 'is-put')} src={preview.logo} alt="" />}
        </div>
      </div>
    );
  }
  return (
    <div
      ref={wrap}
      className={cx('sk-preview-wrap', className)}
      style={style}
      onPointerEnter={(e) => {
        if (!hovers || e.pointerType === 'touch') return;
        inside.current = true;
        if (picture) new Image().src = picture;
        last.current = { x: e.clientX, y: e.clientY, t: e.timeStamp };
        if ((e.movementX || e.movementY) && now.current !== 'open' && now.current !== 'still') wait(rest());
      }}
      onPointerMove={moved}
      onPointerLeave={(e) => {
        if (e.pointerType === 'touch') return;
        inside.current = false;
        shut(false);
      }}
      onFocus={(e) => {
        const c = card();
        if (c && e.target === c && c.matches?.(':focus-visible')) wait(tokenMs('--media-card-preview-delay-focus', 360));
      }}
      onBlur={(e) => {
        if (!wrap.current?.contains(e.relatedTarget as Node | null)) shut(false);
      }}
      onKeyDown={(e: KeyboardEvent) => {
        if (e.key === 'Escape' && (now.current === 'open' || timer.current)) {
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
