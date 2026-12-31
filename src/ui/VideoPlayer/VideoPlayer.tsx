import { Children, Fragment, isValidElement, useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type MutableRefObject, type ReactNode, type SyntheticEvent } from 'react';
import { cx } from '../../internal/cx';
import { cssLength } from '../../internal/cssLength';
import { useWords } from '../../internal/words';
import { words as ownWords } from './words';
import { Button } from '../Button/Button';
import { Caption } from '../Caption/Caption';
import { Dialog } from '../Dialog/Dialog';
import { IconButton } from '../IconButton/IconButton';
import { Picker, type PickerOption } from '../Picker/Picker';
import { fmt } from '../../internal/time';
import { slots } from '../../internal/slots';
import { useLoader } from '../../internal/loader';
import { Scrubber } from '../Scrubber/Scrubber';
import '../../base.css';
import '../Button/Button.css';
import '../Caption/Caption.css';
import '../Dialog/Dialog.css';
import '../IconButton/IconButton.css';
import '../Picker/Picker.css';
import '../Scrubber/Scrubber.css';
import '../Text/Text.css';
import './VideoPlayer.css';
import { pictureNet } from '../../internal/picture';

export interface VideoPlayerProps {
  /** The video; with it the player plays its own. */
  src?: string;
  /** The app owns the source: called with the player's `<video>` once it is in the page and with null as it leaves; attach hls.js,
   *  a MediaSource or `video.src` there. The player never sets `src` then, and its state still reads from the element. */
  onMedia?: (video: HTMLVideoElement | null) => void;
  /** Its own video: where each source begins, in seconds (resume). */
  startAt?: number;
  /** Every time update of its own video, in seconds. */
  onTime?: (time: number) => void;
  /** Its own video has played to the end. */
  onEnded?: () => void;
  /** Drawn on the picture (the letterboxed rect), under the controls, taking no press. Never turns captions on. Or a child with
   *  slot="overlay". */
  overlay?: ReactNode;
  /** Draws the line of `cues` (or `caption`) that is on now, the app's way, on the picture, in place of the plain Caption; the
   *  player keeps the timing, the captions toggle and C. The whole cue comes back, with any fields of the app's own. */
  renderCue?: (cue: { start?: number; end?: number; text: string; [key: string]: unknown }) => ReactNode;
  /** It couldn't load: the message ("The video didn’t load." by default) and its action over a dimmed picture, with no play,
   *  controls or captions. Its own video's error shows it too, with Try again; `null` keeps it out. */
  failed?: { message?: string; action?: { label?: string; onClick?: () => void; busy?: boolean } } | null;
  /** Shown once it has ended (Up next, Watch again): over the dimmed picture, inside the player, so it stays in full screen; the
   *  controls, captions, Skip intro, the overlay and the keys go while it shows. Or a child with slot="end". */
  end?: ReactNode;
  /** Shown while the viewer has it paused partway: over the picture, clear of the controls, the caption and Skip intro, taking
   *  presses, inside the player, so it stays in full screen. Never before it first plays, while it waits for frames, once it has
   *  ended or failed, or in the phone form. */
  paused?: ReactNode;
  /** The frame shown before it plays, and the picture without `src`. */
  poster?: string;
  /** Names it in every control: "Play {name}". */
  name?: string;
  /** Describes the picture. */
  alt?: string;
  /** Takes its column's height, as large as its shape allows, centred. */
  fill?: boolean;
  /** Its shape as a number; 16:9 by default. */
  ratio?: number;
  /** Plays it again from the start. */
  loop?: boolean;
  /** Starts it silent. */
  muted?: boolean;
  /** Without `src`: whether it plays. */
  playing?: boolean;
  /** Without `src`: the playhead, in seconds. */
  time?: number;
  /** Without `src`: its length, in seconds. */
  duration?: number;
  /** Without `src`: how much has loaded, in seconds. */
  buffered?: number;
  /** Without `src`: waiting for frames. */
  loading?: boolean;
  /** Without `src`: it has played to the end. */
  ended?: boolean;
  /** Called with the state play or pause asks for. */
  onToggle?: (playing: boolean) => void;
  /** Called with the new playhead, in seconds. */
  onSeek?: (seconds: number) => void;
  /** Called with the new mute. */
  onMute?: (muted: boolean) => void;
  /** An episode: back and forward by this many seconds (J and L), Left and Right by 5. */
  step?: number;
  /** Named in the bar, with the chapter it is in. */
  title?: string;
  /** Where each chapter starts, in seconds, and its name: marks on the track, and the chapter named in the bar. */
  chapters?: { at: number; title: string }[];
  /** The subtitle lines; captions are on unless `captions` is false. */
  cues?: { start: number; end: number; text: string; [key: string]: unknown }[];
  /** One fixed subtitle line, for a board. */
  caption?: string;
  /** Whether captions show; with onCaptions. */
  captions?: boolean;
  /** Called with captions on or off. */
  onCaptions?: (on: boolean) => void;
  /** Skip intro: shown from `from` until `to`, where a press takes it. */
  skip?: { label: string; from?: number; to: number };
  /** Called when Skip is pressed, after the seek. */
  onSkip?: () => void;
  /** Audio and subtitles to choose from. */
  tracks?: { audio?: { label: string; value: string }[]; subtitles?: { label: string; value: string }[] };
  /** The audio track chosen. */
  audio?: string;
  /** The subtitles chosen. */
  subtitles?: string;
  /** Called with a track chosen. */
  onTrack?: (kind: 'audio' | 'subtitles', value: string) => void;
  /** Drives whether Audio and subtitles is open; with onTracksOpen. */
  tracksOpen?: boolean;
  /** Called when Audio and subtitles opens or closes. */
  onTracksOpen?: (open: boolean) => void;
  /** Forces the phone form; otherwise below 600 px of its own width. */
  compact?: boolean;
  /** The phone form's top-left control (Minimise). Or a child with slot="start". */
  start?: ReactNode;
  /** slot="start" and slot="overlay" are read. */
  children?: ReactNode;
  /** Extra class on the player. */
  className?: string;
  /** Inline style on the player. */
  style?: CSSProperties;
}

const VIDEO_IDLE_MS = 2500, VIDEO_COMPACT = 600;
/* How long a seek may take before what is shown while paused gives way */
const VIDEO_SEEK_WAIT_MS = 250;
/* How far apart two reads of one moment can be: a video put back lands on a frame near it, and an app hears the time four times a second */
const SAME_MOMENT_S = 0.25;
/* What `paused` really holds, null for nothing. Words alone, in a fragment too, get an element of their own, so a press on them is
   not one on the video */
function pausedParts(node: ReactNode): ReactNode {
  const parts = Children.toArray(node).map((part, i) => {
    if (typeof part === 'string' || typeof part === 'number') return part === '' ? null : <span key={'words-' + i}>{part}</span>;
    if (!isValidElement<{ children?: ReactNode }>(part) || part.type !== Fragment) return part;
    const inner = pausedParts(part.props.children);
    return inner && <Fragment key={part.key}>{inner}</Fragment>;
  }).filter(Boolean);
  return parts.length ? parts : null;
}

interface VideoState { playing: boolean; time: number; dur: number; buf: number; loading: boolean; ended: boolean; muted: boolean; full: boolean; shown: boolean; cc: boolean; menu: boolean; w: number; h: number; nat: number; err: boolean; halted: boolean; foot: number; tight: boolean; over: boolean; late: boolean }

type TrackOption = PickerOption & { value: string; kind: 'audio' | 'subtitles' };

/* A length the track can use: a live or not-yet-known stream reports Infinity or NaN */
/* Names `from` in `left` when focus was in it, the part it stands in, as that part goes: it stands first there, so its cleanup runs with the rest still in the page.
   `last` is what had focus last in anything it opened elsewhere in the page */
function LeavesFocus({ from, left, last }: { from: string; left: MutableRefObject<string>; last?: MutableRefObject<EventTarget | null> }) {
  useLayoutEffect(() => () => { const now = document.activeElement; if (now && (now.closest(from) || now === last?.current)) left.current = from; }, [from, left, last]);
  return null;
}
function videoLength(v: HTMLVideoElement): number {
  const d = v.duration;
  return isFinite(d) && d > 0 ? d : 0;
}

/* The line a time falls in: the last of `list` whose `at` (or `start`) it has reached */
function videoAt<T>(list: T[] | undefined, t: number, at: (item: T) => number): T | null {
  let out: T | null = null;
  (list || []).forEach((c) => { if (t >= at(c)) out = c; });
  return out;
}

/**
 * VideoPlayer plays a video where it is shown: its picture, with play, the track, sound and full screen over it. An episode
 * (`step`, `title`, `chapters`, captions or `tracks`) adds back and forward, the chapter, captions, Skip intro and Audio and
 * subtitles, and takes its phone form below 600 px of its own width.
 *
 * Not for a clip in a grid or a strip (`MediaCard` or `Thumb`); only the playhead under a picture (`Scrubber`); hearing a voice
 * line or a take's sound (`AudioPlayer`).
 *
 * Accessibility: A group named "{name}, video". Tab reaches play or pause ("Play {name}", "Pause {name}" or "Play {name}
 * again"), an episode's back and forward ("Back 10 seconds"), the seek slider ("Seek in {name}"), mute, the captions toggle
 * ("Captions", pressed while on), Audio and subtitles (expanded while open; the Picker is a listbox in two groups, the chosen
 * ones selected) and full screen. With focus anywhere in the player, Space or K plays and pauses, M mutes, F goes full screen,
 * C turns captions on and off, J and L step, Left and Right move; keyboard focus inside keeps the controls shown (a pointer's
 * focus lets them fade); the large play hands its focus to play or pause. The loader is named "Loading {name}". Failed, the
 * message is an alert and its action the one thing Tab reaches. Ended with `end`, it is a group named "{name} has ended"; focus
 * inside the player moves to its first button. What `paused` holds comes after the controls in Tab order, its buttons keep Space and
 * Enter, and the player's other keys work from it; as it goes, focus inside it moves to play or pause. Gaps: the time is read through the slider only, with no live update while it
 * plays; captions are drawn text, not a text track a screen reader's own captions can read.
 *
 * @version 2.6
 * @see README.md for when to use it, its states and its accessibility in full.
 */
export function VideoPlayer(props: VideoPlayerProps) {
  const AppLoader = useLoader();
  const tx = useWords(ownWords);
  const root = useRef<HTMLDivElement>(null), vid = useRef<HTMLVideoElement>(null), idle = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const langBtn = useRef<HTMLButtonElement & HTMLAnchorElement>(null);
  const [s, setS] = useState<VideoState>({ playing: false, time: props.time || 0, dur: props.duration || 0, buf: 0, loading: false, ended: false, muted: !!props.muted, full: false, shown: true, cc: true, menu: false, w: 0, h: 0, nat: 0, err: false, halted: false, foot: 0, tight: false, over: false, late: false });
  const set = (o: Partial<VideoState>) => setS((p) => ({ ...p, ...o }));
  /* Its own video: `src`, or a source the app attaches to the element onMedia hands it (hls.js, a MediaSource) */
  const own = !!props.onMedia, src = !!props.src || own, name = props.name || props.title || props.alt || '';
  const onMedia = useRef(props.onMedia);
  onMedia.current = props.onMedia;
  /* Stopped, a seek to what has not loaded waits without the video saying so (`waiting` is for one that plays) */
  const seekWait = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  /* Called once as the element arrives and with null as it leaves, never again on a new onMedia, so an inline function does not
     tear down and attach the source on every render */
  const media = useCallback((el: HTMLVideoElement | null) => {
    (vid as { current: HTMLVideoElement | null }).current = el;
    /* The pause was that element's: the next one shows it only once `moved` knows the video again */
    if (!el) { begun.current = false; ran.current = false; clearTimeout(seekWait.current); seekWait.current = undefined; setS((p) => (p.halted || p.late ? { ...p, halted: false, late: false } : p)); }
    if (onMedia.current) onMedia.current(el);
  }, []);
  /* `startAt` is where each source begins, once: a seek or a replay afterwards is the viewer's */
  const begun = useRef(false);
  /* Where the viewer paused it, and which video, by its name: that one loaded again there (a fresh address) is still paused by them */
  const rest = useRef<{ at: number; name: string; waits?: boolean } | null>(null);
  /* Whether this source has played: `play` is only the press, and one paused again before any of it came was never watched */
  const ran = useRef(false);
  const playing = props.playing !== undefined ? !!props.playing : s.playing;
  const loading = props.loading !== undefined ? !!props.loading : s.loading;
  const ended = props.ended !== undefined ? !!props.ended : s.ended;
  const time = props.time !== undefined && !src ? props.time : s.time, dur = s.dur || props.duration || 0;
  /* An episode (step, title, chapters, captions, tracks) takes its phone form below 600 px of its own width */
  const episode = !!(props.step || props.title || props.chapters || props.cues || props.caption || props.tracks);
  /* The app's own layers over the picture: `overlay`, and the lines renderCue draws */
  const overlay = props.overlay || slots(props.children).get('overlay'), drawn = !!props.renderCue, layer = !!overlay || drawn;
  const pausedPart = pausedParts(props.paused), holds = pausedPart !== null;
  useLayoutEffect(() => {
    const el = root.current;
    if (!el || !(episode || layer || holds) || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => set({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [episode, layer, holds]);
  const compact = episode && (props.compact !== undefined ? !!props.compact : s.w > 0 && s.w < VIDEO_COMPACT);
  /* The controls stay while the pointer moves, keyboard focus is inside or Audio and subtitles is open, and go after it rests */
  function wake() {
    clearTimeout(idle.current);
    if (!s.shown) set({ shown: true });
    idle.current = setTimeout(() => { const r = root.current; if (r && !r.querySelector(':focus-visible') && !r.querySelector('.sk-video__tracks')) set({ shown: false }); }, VIDEO_IDLE_MS);
  }
  function sought() { clearTimeout(seekWait.current); seekWait.current = undefined; setS((p) => (p.late ? { ...p, late: false } : p)); }
  useEffect(() => () => { clearTimeout(idle.current); clearTimeout(seekWait.current); }, []);
  useEffect(() => {
    const onFull = () => set({ full: document.fullscreenElement === root.current });
    document.addEventListener('fullscreenchange', onFull);
    return () => document.removeEventListener('fullscreenchange', onFull);
  }, []);
  function toggle() {
    const v = vid.current;
    if (v) { if (v.paused || v.ended) v.play()?.catch(() => {}); else v.pause(); }
    if (props.onToggle) props.onToggle(!playing);
    wake();
  }
  /* A seek away from the end is no longer ended: play says Play, not Play again */
  function seek(t: number) {
    t = Math.max(0, Math.min(dur, t));
    const v = vid.current;
    if (!s.halted) rest.current = null;
    if (v) v.currentTime = t; else set({ time: t });
    if (t < dur) set({ ended: false });
    if (props.onSeek) props.onSeek(t);
  }
  /* The large play goes as it plays, so focus moves to the controls' play or pause rather than falling out of the player */
  function start(e: MouseEvent<HTMLElement>) {
    const had = document.activeElement === e.currentTarget;
    toggle();
    const b = root.current?.querySelector<HTMLElement>('.sk-video__play');
    if (had && b) b.focus({ preventScroll: true });
  }
  const muted = props.muted !== undefined && !src ? !!props.muted : s.muted;
  function mute() { const m = !muted; if (vid.current) vid.current.muted = m; set({ muted: m }); if (props.onMute) props.onMute(m); }
  function full() {
    const r = root.current;
    if (!r) return;
    /* A phone that can only show the video itself full screen (iPhone): the app's text tracks on the element carry the captions */
    const v = vid.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    const el = r as HTMLDivElement & { webkitRequestFullscreen?: () => Promise<void> | void };
    const go = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!go && document.fullscreenElement !== r) { if (v && v.webkitEnterFullscreen) v.webkitEnterFullscreen(); return; }
    const p = document.fullscreenElement === r ? document.exitFullscreen() : go.call(el);
    (p as Promise<void> | undefined)?.catch?.(() => {});
  }
  /* Failed: the app's `failed`, or its own video's error (Try again loads it again); `failed={null}` keeps it out */
  const failed = props.failed !== undefined
    ? props.failed
    : s.err ? { action: { label: tx('tryAgain'), onClick: () => { const v = vid.current; set({ err: false }); if (v) v.load(); } } } : null;
  /* Ended, with the app's end screen: it replaces everything that answers a press, as failed does */
  const endNode = props.end !== undefined ? props.end : slots(props.children).get('end');
  const ending = !failed && ended && endNode != null && endNode !== false, off = !!failed || ending;
  /* Paused partway by the viewer, with something of the app's to show. The phone form's own controls take its place */
  const pausing = holds && !off && !(src && s.err) && !compact && !playing && !loading && !s.late && !ended && time > 0 && (!src || s.halted);
  const inSight = pausing && !s.tight;
  const cc = props.captions !== undefined ? !!props.captions : s.cc, hasCc = !!(props.cues || props.caption);
  function captions() { set({ cc: !cc }); if (props.onCaptions) props.onCaptions(!cc); wake(); }
  const menu = props.tracksOpen !== undefined ? !!props.tracksOpen : s.menu;
  /* Audio and subtitles closes back to its button */
  function tracks(open: boolean) {
    set({ menu: open });
    if (props.onTracksOpen) props.onTracksOpen(open);
    if (!open && langBtn.current) langBtn.current.focus({ preventScroll: true });
  }
  const step = props.step || 0;
  const pausedBox = useRef<HTMLDivElement>(null);
  /* The last key that came through the app's part: what it draws elsewhere in the player sends its keys here through it too */
  const pausedKey = useRef<Event | null>(null);
  function keys(e: KeyboardEvent<HTMLDivElement>) {
    const target = e.target as HTMLElement;
    if (off || target.closest('.sk-video__tracks')) return;
    /* A menu or field the app opens from its part, drawn elsewhere in the page, still sends its keys here, as does a player in it */
    if (target.closest('.sk-video') !== e.currentTarget) return;
    const area = pausedBox.current;
    if (pausedKey.current === e.nativeEvent) {
      /* What is typed in the app's part, or answered there, is the app's; the browser's own shortcuts stay its own */
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || target.closest('input,textarea,select,audio,video,[contenteditable]')) return;
      /* On the part itself, Space scrolls it while there is more of it, and Left and Right too where it is wider than its space */
      if (area && target === area && ((e.key === ' ' && area.scrollHeight > area.clientHeight + 1) || ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && area.scrollWidth > area.clientWidth + 1))) return;
    }
    if (target.closest('input,textarea,[role="slider"]') && e.key !== 'k' && e.key !== 'm' && e.key !== 'f') return;
    const k = e.key.toLowerCase();
    if ((k === ' ' && !target.closest('button,summary')) || k === 'k') { e.preventDefault(); toggle(); }
    else if (k === 'm') { e.preventDefault(); mute(); }
    else if (k === 'f') { e.preventDefault(); full(); }
    else if (k === 'c' && hasCc) { e.preventDefault(); captions(); }
    else if ((k === 'j' || k === 'l') && step) { e.preventDefault(); seek(time + (k === 'l' ? step : -step)); }
    else if ((k === 'arrowleft' || k === 'arrowright') && !target.closest('[role="slider"]')) { e.preventDefault(); seek(time + (k === 'arrowright' ? 1 : -1) * (step ? 5 : 1)); }
    wake();
  }
  const shown = !playing || loading || s.shown || menu;
  /* A press outside Audio and subtitles closes it (the phone's Dialog closes itself) */
  useEffect(() => {
    if (!menu || compact) return undefined;
    const away = (e: PointerEvent) => {
      const t = e.target as Element;
      if (root.current && !t.closest('.sk-video__tracks') && !(langBtn.current && langBtn.current.contains(t))) tracks(false);
    };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- tracks reads the latest props through its own closure
  }, [menu, compact]);
  const el = (e: SyntheticEvent<HTMLVideoElement>) => e.currentTarget;
  function loaded(e: SyntheticEvent<HTMLVideoElement>) {
    const v = el(e), d = videoLength(v);
    set({ dur: d, nat: v.videoWidth && v.videoHeight ? v.videoWidth / v.videoHeight : 0 });
    if (begun.current) return;
    begun.current = true;
    const at = props.startAt && props.startAt > 0 ? (d ? Math.min(props.startAt, d) : props.startAt) : 0;
    if (at) { v.currentTime = at; set({ time: at }); }
    /* A pause comes back only to the same video that starts where it was, so a later seek there is not that pause.
       A source the app attaches can be put there by the app a moment later, so it waits for that, and the viewer's own seek ends the wait */
    const was = rest.current, same = !!was && !!name && was.name === name && was.at > 0, waits = own && props.startAt === undefined;
    if (was && same && waits) was.waits = true;
    else if (was && !(same && at > 0 && Math.abs(at - was.at) < SAME_MOMENT_S)) rest.current = null;
  }
  /* It moved while it stood still: the viewer's own pause goes on from there, or comes back with the first frame of a reload that
     starts there (`loaded`) */
  function moved(e: SyntheticEvent<HTMLVideoElement>) {
    const v = el(e);
    const was = rest.current;
    if (!was || !v.paused || v.ended) return;
    if (s.halted) was.at = v.currentTime;
    else if (was.name !== name) rest.current = null;
    /* The time is the new one before its frame is there */
    else if (v.seeking) return;
    else if (v.currentTime > 0 && Math.abs(v.currentTime - was.at) < SAME_MOMENT_S) { ran.current = true; rest.current = { at: v.currentTime, name }; set({ halted: true, time: v.currentTime }); }
    else if (!was.waits) rest.current = null;
  }
  const picture = src
    ? <video ref={media} className="sk-video__media" src={own ? undefined : props.src} poster={props.poster} playsInline preload="metadata" muted={muted} loop={!!props.loop} aria-label={props.alt}
        onPlay={() => { rest.current = null; set({ playing: true, ended: false, halted: false }); wake(); }}
        onPause={(e) => { const v = el(e), by = !v.ended && ran.current; if (by) rest.current = { at: v.currentTime, name }; set({ playing: false, halted: by, time: v.currentTime }); }}
        onSeeking={(e) => { const v = el(e); if (v.paused && !seekWait.current) seekWait.current = setTimeout(() => { if (v.seeking) set({ late: true }); }, VIDEO_SEEK_WAIT_MS); }}
        onSeeked={(e) => { sought(); moved(e); }} onLoadedData={moved}
        onTimeUpdate={(e) => { const v = el(e), b = v.buffered; set({ time: v.currentTime, buf: b && b.length ? b.end(b.length - 1) : 0 }); if (props.onTime) props.onTime(v.currentTime); }}
        onLoadedMetadata={loaded} onDurationChange={(e) => set({ dur: videoLength(el(e)) })}
        onResize={(e) => { const v = el(e); if (v.videoWidth && v.videoHeight) set({ nat: v.videoWidth / v.videoHeight }); }}
        onEmptied={() => { begun.current = false; ran.current = false; sought(); set({ playing: false, time: 0, dur: 0, buf: 0, loading: false, ended: false, nat: 0, halted: false }); }}
        onLoadStart={() => set({ err: false })} onError={() => set({ err: true, loading: false, playing: false })}
        onWaiting={() => set({ loading: true })} onPlaying={() => { ran.current = true; set({ loading: false }); }} onCanPlay={() => set({ loading: false })}
        onEnded={() => { rest.current = null; set({ playing: false, ended: true, halted: false }); if (props.onEnded) props.onEnded(); }}
        onProgress={(e) => { const b = el(e).buffered; if (b && b.length) set({ buf: b.end(b.length - 1) }); }} />
    : props.poster
      ? <img {...pictureNet} className="sk-video__media" src={props.poster} alt={props.alt || ''}
          onLoad={(e) => { pictureNet.onLoad(e); const i = e.currentTarget; if (i.naturalWidth && i.naturalHeight) set({ nat: i.naturalWidth / i.naturalHeight }); }} />
      : null;
  const playLabel = ended ? tx('playAgain', { name }) : tx(playing ? 'pause' : 'play', { name });
  const at = videoAt(props.cues, time, (c) => c.start);
  const line = props.caption ? { text: props.caption } : at && time < at.end ? at : null, cue = line ? line.text : '';
  /* The picture inside the player: object-fit contain's rect, from the video's (or the poster's) own shape, else `ratio` */
  const shape = s.nat || props.ratio || 16 / 9;
  let box: Record<string, string> | null = null;
  if ((layer || pausing) && s.w > 0 && s.h > 0) {
    const bw = s.w / s.h > shape ? s.h * shape : s.w, bh = bw / shape;
    box = { '--video-picture-x': (s.w - bw) / 2 + 'px', '--video-picture-y': (s.h - bh) / 2 + 'px', '--video-picture-width': bw + 'px', '--video-picture-height': bh + 'px' };
  }
  const chapter = videoAt(props.chapters, time, (c) => c.at);
  const skip = props.skip && time >= (props.skip.from || 0) && time < props.skip.to && (
    <Button className="sk-video__skip" variant="media-secondary" shape="pill" size={compact ? 'sm' : undefined} onClick={() => { seek(props.skip!.to); if (props.onSkip) props.onSkip(); }}>{props.skip.label}</Button>
  );
  const tr = props.tracks;
  const groups = tr ? [
    tr.audio && tr.audio.length ? { title: tx('audioTrack'), options: tr.audio.map((o): TrackOption => ({ label: o.label, value: o.value, kind: 'audio', selected: o.value === props.audio })) } : null,
    tr.subtitles && tr.subtitles.length ? { title: tx('subtitlesTrack'), options: tr.subtitles.map((o): TrackOption => ({ label: o.label, value: o.value, kind: 'subtitles', selected: o.value === props.subtitles })) } : null,
  ].filter((g): g is { title: string; options: TrackOption[] } => !!g) : null;
  const chose = (o: PickerOption) => { const t = o as TrackOption; if (props.onTrack) props.onTrack(t.kind, t.value); };
  const big = <IconButton className="sk-video__big" variant="media" icon="play" iconSize="var(--video-big-icon-size)" label={playLabel} onClick={start} />;
  const playBtn = <IconButton className="sk-video__play" variant="media" size={compact ? 'lg' : undefined} iconSize={compact ? 'var(--video-compact-play-icon-size)' : undefined} icon={playing ? 'pause' : 'play'} label={playLabel} onClick={toggle} />;
  const back = step > 0 && <IconButton variant="media" icon="skip-back" label={tx('backSeconds', { count: step })} onClick={() => seek(time - step)} />;
  const fwd = step > 0 && <IconButton variant="media" icon="skip-forward" label={tx('forwardSeconds', { count: step })} onClick={() => seek(time + step)} />;
  const ccBtn = hasCc && <IconButton variant="media" icon="captions" pressed={cc} label={tx('captions')} onClick={captions} />;
  const langB = groups && groups.length > 0 && (
    <IconButton ref={langBtn} variant="media" icon="language" label={tx('audioAndSubtitles')} aria-expanded={menu ? 'true' : 'false'} aria-haspopup="dialog" onClick={() => tracks(!menu)} />
  );
  const muteBtn = <IconButton variant="media" icon={muted ? 'volume-off' : 'volume'} pressed={muted} label={tx('mute', { name })} onClick={mute} />;
  const fullBtn = <IconButton variant="media" icon="fullscreen" pressed={s.full} label={tx('fullScreen')} onClick={full} />;
  const scrub = (
    <Scrubber value={time} max={dur || 1} buffered={s.buf || props.buffered} step={step ? 5 : 1}
      markers={(props.chapters || []).filter((c) => c.at > 0).map((c) => c.at)} showTimes={compact ? false : undefined}
      label={tx('seekIn', { name })} onChange={seek} />
  );
  const named = episode && !compact && props.title && (
    <span className="sk-video__named"><span className="sk-video__title">{props.title}</span>{chapter && chapter.title && <span className="sk-video__chapter">{' · ' + tx('chapterNamed', { name: chapter.title })}</span>}</span>
  );
  const controls = compact
    ? (
      <Fragment>
        <div className="sk-video__top"><span className="sk-video__start">{props.start || slots(props.children).get('start')}</span><span className="sk-video__gap" />{skip}{ccBtn}{langB}</div>
        {!loading && <div className="sk-video__transport">{back}{playBtn}{fwd}</div>}
        <div className="sk-video__controls">
          <div className="sk-video__row"><span className="sk-video__time">{fmt(time) + ' / ' + fmt(dur)}</span><span className="sk-video__track">{scrub}</span>{fullBtn}</div>
        </div>
      </Fragment>
    )
    : (
      <div className="sk-video__controls">
        {scrub}
        <div className="sk-video__row">{playBtn}{back}{fwd}{episode && muteBtn}{named}<span className="sk-video__gap" />{ccBtn}{langB}{!episode && muteBtn}{fullBtn}</div>
      </div>
    );
  /* An episode shows the large play before it starts and when it has ended; a clip whenever it is paused with nothing of the app's */
  const showBig = !off && !compact && !playing && !inSight && (!episode || ended || time === 0);
  const pick = !off && menu && groups && (compact
    ? <Dialog open title={tx('audioAndSubtitles')} onClose={() => tracks(false)} className="sk-video__tracks sk-video__tracks--sheet"><Picker label={tx('audioAndSubtitles')} groups={groups} anchored={false} onSelect={chose} /></Dialog>
    : <div className="sk-video__tracks" data-theme="dark"><Picker label={tx('audioAndSubtitles')} groups={groups} anchored={false} onSelect={chose} onClose={() => tracks(false)} /></div>);
  const style = { ...(props.ratio ? { '--video-ratio': props.ratio } : {}), ...box, ...(pausing && s.foot ? { '--video-paused-foot': s.foot + 'px' } : {}), ...props.style } as CSSProperties;
  /* The end screen takes focus from inside the player, so a keyboard viewer lands on Up next, not on a control that went. Read as
     it renders, while the control that had focus is still in the page */
  const endFocus = useRef(false), wasEnding = useRef(false);
  if (ending !== wasEnding.current) {
    if (ending) endFocus.current = !!(root.current && root.current.contains(document.activeElement));
    wasEnding.current = ending;
  }
  useEffect(() => {
    const r = root.current;
    if (!ending || !r || !endFocus.current) return;
    const f = r.querySelector<HTMLElement>('.sk-video__end button, .sk-video__end a[href], .sk-video__end [tabindex]:not([tabindex="-1"])');
    (f || r).focus({ preventScroll: true });
  }, [ending]);
  /* The controls, where they reach higher than what stands over them starts, and that, a caption of any length or Skip intro, are measured as they change, so the app's part ends above
     them; with no room left for one control it is taken out, with anything it opened elsewhere in the page, and what doesn't fit is scrolled, by the keyboard too */
  const room = useRef({ foot: 0, tight: false, over: false }), measured = useRef<(() => void) | null>(null), said = cc && hasCc && !drawn ? cue : '', skips = !!skip;
  useLayoutEffect(() => { room.current = { foot: s.foot, tight: s.tight, over: s.over }; });
  useLayoutEffect(() => {
    const r = root.current, area = pausedBox.current;
    if (!pausing || !r || !area) return undefined;
    const parts = Array.from(r.querySelectorAll<HTMLElement>(':scope > .sk-video__cap,:scope > .sk-video__skipwrap'));
    const bar = r.querySelector<HTMLElement>(':scope > .sk-video__controls'), first = bar?.firstElementChild as HTMLElement | null | undefined;
    const measure = () => {
      const least = cssLength(r, '--video-paused-min', true);
      const higher = bar && first ? bar.offsetHeight - first.offsetTop - cssLength(r, '--video-cap-offset', true) : 0;
      const foot = Math.max(0, higher, ...parts.map((e) => e.offsetHeight)), tight = r.clientHeight > 0 && area.offsetHeight < least;
      const more = area.scrollHeight > area.clientHeight + 1 || area.scrollWidth > area.clientWidth + 1;
      /* Told only when it differs from what is shown: with another update still waiting, one that says the same makes a new state
         each time, and this runs again on every one */
      const now = room.current;
      if (now.foot !== foot || now.tight !== tight || now.over !== more) set({ foot, tight, over: more });
    };
    measured.current = measure;
    if (typeof ResizeObserver === 'undefined') return () => { measured.current = null; };
    const ro = new ResizeObserver(measure);
    let watched = new Set<Element>();
    const watch = () => {
      const now = new Set<Element>([area, ...Array.from(area.querySelectorAll('*')), ...parts, ...(bar ? [bar] : [])]);
      watched.forEach((e) => { if (!now.has(e)) ro.unobserve(e); });
      now.forEach((e) => { if (!watched.has(e)) ro.observe(e); });
      watched = now;
    };
    watch();
    /* What is inside can outgrow it without any of those boxes changing, and can be put in later */
    const mo = new MutationObserver(() => { watch(); measure(); });
    mo.observe(area, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'open'] });
    area.addEventListener('load', measure, true);
    return () => { measured.current = null; ro.disconnect(); mo.disconnect(); area.removeEventListener('load', measure, true); };
  }, [pausing, said, skips, props.paused]);
  /* A `style` or `className` can change the least height with no box changing */
  useLayoutEffect(() => { measured.current?.(); });
  /* As it goes, focus inside it moves to play or pause, or to what a failure offers, as does the large play's when it comes and takes its place (the end screen
     takes its own, and what was open elsewhere counts), so the keys go on working */
  const leftFocus = useRef(''), pausedLast = useRef<EventTarget | null>(null);
  useLayoutEffect(() => {
    const r = root.current, now = document.activeElement, from = leftFocus.current;
    const lost = (from === '.sk-video__paused' || (from && holds)) && (!now || now === document.body);
    leftFocus.current = '';
    if (!r) return;
    if (ending) { if (lost) endFocus.current = true; return; }
    if (lost || (s.tight && pausedBox.current?.contains(now))) (r.querySelector<HTMLElement>('.sk-video__play,.sk-video__failed button') || r).focus({ preventScroll: true });
  });
  const player = (
    <div ref={root} className={cx('sk-video', episode && 'sk-video--episode', compact && 'is-compact', playing && 'is-playing', shown && !off && 'is-shown', failed && 'is-failed', ending && 'is-ending', s.full && 'is-full', props.className)} role="group" aria-label={tx('videoNamed', { name })}
      style={style} tabIndex={-1} onKeyDown={keys} onPointerMove={wake} onFocus={wake}>
      {picture}
      <span className="sk-video__dim" aria-hidden="true" />
      {/* The app's own layers, on the picture itself: `overlay`, and the line renderCue draws while captions are on. Under the
          controls, taking no press */}
      {layer && (
        <div className="sk-video__picture">
          {!ending && overlay && <div className="sk-video__overlay">{overlay}</div>}
          {!off && drawn && hasCc && cc && line && <div className="sk-video__overlay sk-video__lines">{props.renderCue!(line)}</div>}
        </div>
      )}
      {!off && <button type="button" className="sk-video__surface" tabIndex={-1} aria-hidden="true" onClick={compact ? () => { if (s.shown && playing) set({ shown: false }); else wake(); } : toggle} />}
      {!off && !drawn && hasCc && cc && cue && <div className="sk-video__cap"><Caption size={compact ? 'md' : 'lg'}>{cue}</Caption></div>}
      {skip && !off && !compact && <div className="sk-video__skipwrap">{skip}</div>}
      {failed
        ? (
          <div className="sk-video__failed" role="alert">
            <p className="sk-video__failmsg">{failed.message || tx('videoFailed')}</p>
            {failed.action && (
              <Button variant="media-secondary" shape="pill" size={compact ? 'sm' : undefined} busy={failed.action.busy} onClick={failed.action.onClick}>
                {failed.action.label || tx('tryAgain')}
              </Button>
            )}
          </div>
        )
        : ending
          ? <div className="sk-video__end" role="group" aria-label={tx('videoEnded', { name })} data-theme="dark">{endNode}</div>
          : loading
          ? <div className="sk-video__wait"><AppLoader size="var(--video-loader-size)" label={tx('loadingItem', { name })} /></div>
          : showBig && <div className="sk-video__mid"><LeavesFocus from=".sk-video__big" left={leftFocus} />{big}</div>}
      {!off && controls}
      {pausing && <div ref={pausedBox} onKeyDown={(e) => { pausedKey.current = e.nativeEvent; }} onFocus={(e) => { pausedLast.current = e.target; }} className={cx('sk-video__paused', s.tight && 'is-tight', s.over && 'is-over', s.over && 'sk-focus')} data-theme="dark" tabIndex={s.over ? 0 : undefined}>{!s.tight && <><LeavesFocus from=".sk-video__paused" left={leftFocus} last={pausedLast} />{pausedPart}</>}</div>}
      {pick}
    </div>
  );
  return props.fill ? <div className="sk-video-room">{player}</div> : player;
}
