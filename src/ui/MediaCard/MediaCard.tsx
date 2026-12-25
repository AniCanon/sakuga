import { useRef, type ReactNode } from 'react';
import { cx } from '../../internal/cx';
import { focusPos, type SubjectPoint } from '../../internal/subject';
import { lightAt, lightLayer, lightRest } from '../../internal/light';
import { tokenPx } from '../../internal/size';
import { Badge } from '../Badge/Badge';
import { Icon } from '../Icon/Icon';
import { Progress } from '../Progress/Progress';
import { textOf } from '../../internal/text';
import { useLoader } from '../../internal/loader';
import { useMark } from '../../internal/mark';
import { useWords } from '../../internal/words';
import { useImage } from '../../internal/picture';
import { words as ownWords } from './words';
import { MoreWrap, type CardMenu } from '../MoreWrap/MoreWrap';
import { PreviewWrap, type CardPreview } from './PreviewWrap';
import '../../base.css';
import '../MoreWrap/MoreWrap.css';
import './MediaCard.css';

export interface MediaCardProps {
  /** Sets the frame ratio: episode 16:9, short 9:16, manga 1:1.414, series 2:3 (the series' poster, its `logo` at the foot). wide, tall, page and poster are the same four frames for anything else: no play disc without `play`, no spine. */
  kind: 'wide' | 'tall' | 'page' | 'poster' | 'episode' | 'short' | 'manga' | 'series';
  /** The artwork. Leave it out while there is no picture: the frame is a well with the app's mark (`<Sakuga mark>`) over
   *  `placeholder` (default "No picture yet", a manga "No cover yet"), or the series' `logo` when given. */
  image?: string;
  /** The words in the well while there is no image. */
  placeholder?: string;
  /** Names the artwork; decorative without it. */
  alt?: string;
  /** Where the art's subject sits, as CSS object-position, so the crop keeps it. */
  imagePosition?: string;
  /** The subject's point (0–1 across and down), kept in view by the crop; imagePosition wins. */
  focus?: SubjectPoint;
  /** The art's baked light map: it glows with its own highlights under the pointer, at its centre under keyboard focus (light on art). */
  lightMap?: string;
  /** On wherever there is a lightMap; false turns it off on a surface that must stay still. */
  light?: boolean;
  /** The card's title, under the art. */
  title?: ReactNode;
  /** A quiet line under the title. */
  meta?: ReactNode;
  /** m:ss, shown as a Badge. */
  duration?: string;
  /** A short's view count ("1.2M views"), as a Badge. */
  count?: string;
  /** A Badge over the art (manga pass New). */
  badge?: ReactNode;
  /** The series logo laid over the artwork (Continue watching); with no image it fills the well in place of the mark and words. */
  logo?: string;
  /** Names the series logo. */
  logoAlt?: string;
  /** Its picture is on the way: the well holds the app's loader, no words, and the card is busy. */
  loading?: boolean;
  /** 0–1 watched, or read for a manga. */
  progress?: number;
  /** The meta line says this one waits for you (takes to review, a plan to approve, ready to publish): it reads in the text colour with the accent dot. */
  attention?: boolean;
  /** Where it opens; without it the card reads as text. */
  href?: string;
  /** The link's name, when its content in order does not say it. */
  label?: string;
  /** The card's width, in px or CSS; a small number px gives a smaller frame. */
  width?: number | string;
  /** Where a pointer hovers: resting on the card, or keyboard focus waiting as long, opens a raised surface grown out of it with a
   *  muted `video` (never under reduced motion) or the picture, the title, `facts` joined by a middle dot, `text` (three lines) and
   *  the card's own `actions`. Tab goes from the card into the actions; Escape closes it. Never where nothing hovers. */
  preview?: CardPreview;
  /** Two lines of what happens (an episode's synopsis), under the meta; the rest is cut. */
  summary?: string;
  /** A linked episode or short shows a play disc at its frame's centre under the pointer and keyboard focus; false leaves it out (a card that opens a page, not the player). */
  play?: boolean;
  /** row: the frame beside its title, meta and summary (an episode list); below a 520 px row the frame shrinks and the summary runs under both. */
  layout?: 'card' | 'row';
  /** With layout="row": at the row's end, outside the card's link (Remind me on a premiere). */
  action?: ReactNode;
  /** Draws the preview open and still, for a board. */
  previewOpen?: boolean;
  /** Its ⋯ (Rename, Delete): on the picture's top corner, beside the card's link and never inside it, opening a Menu; a short's time moves to the picture's foot. */
  menu?: CardMenu;
  /** Extra class on the root element. */
  className?: string;
}

const FRAMES: Partial<Record<MediaCardProps['kind'], 'episode' | 'short' | 'manga' | 'series'>> = { wide: 'episode', tall: 'short', page: 'manga', poster: 'series' };

/**
 * MediaCard shows one episode, short or manga issue: its artwork at its real shape, then a title and a metadata line.
 *
 * Not for a picture in a frame, such as a take or a library item (`Thumb`); an episode or an issue announced but not out yet
 * (`PremiereSlot`); a page of an issue in the editor (`MangaPage`); a cast member on the cast page (`CastCard`).
 *
 * Accessibility: With `href` it is a link that Tab reaches and Enter follows, named by `label` if given, else by its content
 * in order (any artwork and logo alt text, badge, duration, count, title, meta) ending with "waiting for you" when `attention`
 * is set and "watched 40%" from `progress` ("read 40%" for a manga); without `href` the same reads as text. The artwork's alt is `alt` and the logo's
 * `logoAlt` (both empty by default), and the spine, scrim, light and progress bar are hidden. With no `image`, the well's words,
 * or the logo's `logoAlt`, are read with the card; the mark is hidden. With `loading` the card is `aria-busy` and the loader in
 * the well is hidden; the page says once that it is loading. With `preview`, the surface is a group named "Preview of" and the
 * title, after the card in the Tab order; it opens on focus as on hover, and Escape closes it. With `summary`, its text is read after
 * the meta, all of it. With `layout="row"`, `action` is its own Tab stop after the card. With `menu`, its ⋯ is a button after the link, named "More for" and the title, with a menu popup: Tab reaches it after the card.
 *
 * @version 1.16
 * @see README.md for when to use it, its states and its accessibility in full.
 */
export function MediaCard(props: MediaCardProps) {
  const tx = useWords(ownWords);
  const Waiting = useLoader(), Brand = useMark();
  /* wide, tall, page and poster are the frames alone; the older kinds also say what the thing is */
  const plain = FRAMES[props.kind];
  const kind = plain || props.kind || 'episode', crop = props.imagePosition || props.focus ? { objectPosition: props.imagePosition || focusPos(props.focus) } : undefined;
  const pic = useImage(props.image), logoPic = useImage(props.logo);
  const frameRef = useRef<HTMLDivElement>(null), lit = props.light !== false && !!props.lightMap && !!pic.src;
  const Tag = props.href ? 'a' : 'div', row = props.layout === 'row';
  const small = typeof props.width === 'number' && kind !== 'manga'
    && (props.width <= tokenPx('--media-card-frame-xs-max', 64) ? 'sk-card__frame--xs' : props.width <= tokenPx('--media-card-frame-sm-max', 160) ? 'sk-card__frame--sm' : null);
  const words = (
    <>
      {props.title && <span className="sk-card__title">{props.title}</span>}
      {props.meta && <span className={cx('sk-card__meta', props.attention && 'is-attention')}>{props.meta}</span>}
      {props.attention && <span className="sk-sr">{', ' + tx('waitingForYou')}</span>}
      {props.progress !== undefined && <span className="sk-sr">{', ' + tx(kind === 'manga' ? 'readPercent' : 'watchedPercent', { percent: Math.round(props.progress * 100) })}</span>}
    </>
  );
  const card = (
    <Tag className={cx('sk-card', 'sk-card--' + kind, row && 'sk-card--row', !props.menu && !props.preview && !row && props.className)} href={props.href} aria-label={props.label} aria-busy={props.loading ? 'true' : undefined} style={props.width && !props.menu && !props.preview && !row ? { width: props.width } : undefined}
      onFocus={lit ? () => lightRest(frameRef.current) : undefined}>
      <div ref={frameRef} className={cx('sk-card__frame', small, lit && 'has-light')} onPointerEnter={lit ? lightAt : undefined} onPointerMove={lit ? lightAt : undefined}>
        <span className="sk-clip">
          {pic.src ? <img className="sk-card__img" src={pic.src} alt={props.alt || ''} style={crop} onError={pic.fail} />
            // No picture: the well says so, with the app's mark; the series' logo when the card knows it; the loader while it comes
            : props.loading ? <span className="sk-card__none" aria-hidden="true"><Waiting size="var(--card-none-mark-size)" /></span>
            : logoPic.src ? <span className="sk-card__none sk-card__none--logo"><img className="sk-card__none-logo" src={logoPic.src} alt={props.logoAlt || ''} onError={logoPic.fail} /></span>
            : <span className="sk-card__none">{Brand && <Brand size="var(--card-none-mark-size)" />}<span>{props.placeholder || tx(plain ? 'cardNoPicture' : kind === 'manga' ? 'noCoverYet' : kind === 'series' ? 'noPosterYet' : 'cardNoPicture')}</span></span>}
          {lit && lightLayer(props.lightMap!, crop)}
          {kind === 'manga' && !plain && props.image && <span className="sk-card__spine" aria-hidden="true" />}
          {props.logo && props.image && <span className="sk-card__scrim" aria-hidden="true" />}
          {logoPic.src && pic.src && <img className="sk-card__logo" src={logoPic.src} alt={props.logoAlt || ''} onError={logoPic.fail} />}
          {/* A linked episode or short says it plays: a play disc at the frame's centre under the pointer and keyboard focus */}
          {props.href && props.image && (plain ? props.play === true : props.play !== false && (kind === 'episode' || kind === 'short')) && <span className="sk-card__play" aria-hidden="true"><Icon name="play" size="var(--media-card-play-icon-size)" /></span>}
          {props.badge && <span className="sk-card__tl">{props.badge}</span>}
          {props.duration && <span className={kind === 'short' && !props.menu ? 'sk-card__tl' : 'sk-card__br'}><Badge>{props.duration}</Badge></span>}
          {props.count && <span className="sk-card__bl"><Badge>{props.count}</Badge></span>}
          {props.progress !== undefined && <span className="sk-card__progress" aria-hidden="true"><Progress value={Math.round(props.progress * 100)} tone="media" label={tx(kind === 'manga' ? 'read' : 'watched')} /></span>}
        </span>
      </div>
      {row ? <span className="sk-card__words">{words}</span> : words}
      {props.summary && <span className="sk-card__summary">{props.summary}</span>}
    </Tag>
  );
  // row: the frame beside its words (an episode list), and the row's action outside the card's link
  if (row) {
    return (
      <div className={cx('sk-cardrow', props.className)} style={props.width ? { width: props.width } : undefined}>
        <div className="sk-cardrow__in">{card}{props.action && <div className="sk-cardrow__action">{props.action}</div>}</div>
      </div>
    );
  }
  const named = typeof props.title === 'string' ? props.title : textOf(props.title);
  // With a preview the card sits in the preview's wrap, which takes its class and width; a ⋯ sits beside the link inside it
  if (props.preview) {
    return (
      <PreviewWrap preview={props.preview} open={props.previewOpen} name={named || props.logoAlt || props.alt} image={props.image}
        className={cx('sk-card-wrap', props.className)} style={props.width ? { width: props.width } : undefined}>
        {props.menu ? <MoreWrap menu={props.menu} name={named} className="" variant="media" align="end">{card}</MoreWrap> : card}
      </PreviewWrap>
    );
  }
  if (!props.menu) return card;
  // The ⋯ sits beside the link, on the wrap, which takes the card's class and width
  return (
    <MoreWrap menu={props.menu} name={named} className={cx('sk-card-wrap', props.className)} variant="media" align="end"
      style={props.width ? { width: props.width } : undefined}>
      {card}
    </MoreWrap>
  );
}
