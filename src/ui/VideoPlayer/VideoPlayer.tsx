import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type ReactNode, type SyntheticEvent } from 'react';
import { cx } from '../../internal/cx';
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
  /** Drawn over the picture, under the controls, taking no press: the app's own captions in each track's style. Or a child with
   *  slot="overlay". */
  overlay?: ReactNode;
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
  cues?: { start: number; end: number; text: string }[];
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

interface VideoState { playing: boolean; time: number; dur: number; buf: number; loading: boolean; ended: boolean; muted: boolean; full: boolean; shown: boolean; cc: boolean; menu: boolean; w: number }

type TrackOption = PickerOption & { value: string; kind: 'audio' | 'subtitles' };

/* A length the track can use: a live or not-yet-known stream reports Infinity or NaN */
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
 * VideoPlayer plays a clip or an episode where it is shown: its picture, with play, the track, sound and full screen over it. An
 * episode (`step`, `title`, `chapters`, captions or `tracks`) adds back and forward, the chapter, captions, Skip intro and Audio and
 * subtitles, and takes its phone form below 600 px of its own width.
 *
 * Not for the frame being edited, with its guides (`Monitor`); a clip in a grid or a strip (`MediaCard` or `Thumb`); only the
 * playhead under a picture (`Scrubber`); hearing a voice line or a take's sound (`AudioPlayer`); a manga issue (`MangaReader`).
 *
 * Accessibility: A group named "{name}, video". Tab reaches play or pause ("Play {name}", "Pause {name}" or "Play {name} again"), an
 * episode's back and forward ("Back 10 seconds"), the seek slider ("Seek in {name}"), mute, the captions toggle ("Captions",
 * pressed while on), Audio and subtitles (expanded while open; the Picker is a listbox in two groups, the chosen ones selected) and
 * full screen. With focus anywhere in the player, Space or K plays and pauses, M mutes, F goes full screen, C turns captions on and
 * off, J and L step, Left and Right move; keyboard focus inside keeps the controls shown (a pointer's focus lets them fade); the
 * large play hands its focus to play or pause. The loader is named "Loading {name}". Gaps: the time is read through the slider
 * only, with no live update while it plays; captions are drawn text, not a text track a screen reader's own captions can read.
 *
 * @version 2.2
 * @see README.md for when to use it, its states and its accessibility in full.
 */
export function VideoPlayer(props: VideoPlayerProps) {
  const AppLoader = useLoader();
  const tx = useWords(ownWords);
  const root = useRef<HTMLDivElement>(null), vid = useRef<HTMLVideoElement>(null), idle = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const langBtn = useRef<HTMLButtonElement & HTMLAnchorElement>(null);
  const [s, setS] = useState<VideoState>({ playing: false, time: props.time || 0, dur: props.duration || 0, buf: 0, loading: false, ended: false, muted: !!props.muted, full: false, shown: true, cc: true, menu: false, w: 0 });
  const set = (o: Partial<VideoState>) => setS((p) => ({ ...p, ...o }));
  /* Its own video: `src`, or a source the app attaches to the element onMedia hands it (hls.js, a MediaSource) */
  const own = !!props.onMedia, src = !!props.src || own, name = props.name || props.title || props.alt || '';
  const onMedia = useRef(props.onMedia);
  onMedia.current = props.onMedia;
  /* Called once as the element arrives and with null as it leaves, never again on a new onMedia, so an inline function does not
     tear down and attach the source on every render */
  const media = useCallback((el: HTMLVideoElement | null) => {
    (vid as { current: HTMLVideoElement | null }).current = el;
    if (onMedia.current) onMedia.current(el);
  }, []);
  /* `startAt` is where each source begins, once: a seek or a replay afterwards is the viewer's */
  const begun = useRef(false);
  const playing = props.playing !== undefined ? !!props.playing : s.playing;
  const loading = props.loading !== undefined ? !!props.loading : s.loading;
  const ended = props.ended !== undefined ? !!props.ended : s.ended;
  const time = props.time !== undefined && !src ? props.time : s.time, dur = s.dur || props.duration || 0;
  /* An episode (step, title, chapters, captions, tracks) takes its phone form below 600 px of its own width */
  const episode = !!(props.step || props.title || props.chapters || props.cues || props.caption || props.tracks);
  useLayoutEffect(() => {
    const el = root.current;
    if (!el || !episode || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => set({ w: el.clientWidth }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [episode]);
  const compact = episode && (props.compact !== undefined ? !!props.compact : s.w > 0 && s.w < VIDEO_COMPACT);
  /* The controls stay while the pointer moves, keyboard focus is inside or Audio and subtitles is open, and go after it rests */
  function wake() {
    clearTimeout(idle.current);
    if (!s.shown) set({ shown: true });
    idle.current = setTimeout(() => { const r = root.current; if (r && !r.querySelector(':focus-visible') && !r.querySelector('.sk-video__tracks')) set({ shown: false }); }, VIDEO_IDLE_MS);
  }
  useEffect(() => () => clearTimeout(idle.current), []);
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
  function keys(e: KeyboardEvent<HTMLDivElement>) {
    const target = e.target as HTMLElement;
    if (target.closest('.sk-video__tracks')) return;
    if (target.closest('input,textarea,[role="slider"]') && e.key !== 'k' && e.key !== 'm' && e.key !== 'f') return;
    const k = e.key.toLowerCase();
    if ((k === ' ' && !target.closest('button')) || k === 'k') { e.preventDefault(); toggle(); }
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
    set({ dur: d });
    if (begun.current) return;
    begun.current = true;
    const at = props.startAt && props.startAt > 0 ? (d ? Math.min(props.startAt, d) : props.startAt) : 0;
    if (at) { v.currentTime = at; set({ time: at }); }
  }
  const picture = src
    ? <video ref={media} className="sk-video__media" src={own ? undefined : props.src} poster={props.poster} playsInline preload="metadata" muted={muted} loop={!!props.loop} aria-label={props.alt}
        onPlay={() => { set({ playing: true, ended: false }); wake(); }} onPause={() => set({ playing: false })}
        onTimeUpdate={(e) => { const v = el(e), b = v.buffered; set({ time: v.currentTime, buf: b && b.length ? b.end(b.length - 1) : 0 }); if (props.onTime) props.onTime(v.currentTime); }}
        onLoadedMetadata={loaded} onDurationChange={(e) => set({ dur: videoLength(el(e)) })}
        onEmptied={() => { begun.current = false; set({ playing: false, time: 0, dur: 0, buf: 0, loading: false, ended: false }); }}
        onWaiting={() => set({ loading: true })} onPlaying={() => set({ loading: false })} onCanPlay={() => set({ loading: false })}
        onEnded={() => { set({ playing: false, ended: true }); if (props.onEnded) props.onEnded(); }}
        onProgress={(e) => { const b = el(e).buffered; if (b && b.length) set({ buf: b.end(b.length - 1) }); }} />
    : props.poster ? <img {...pictureNet} className="sk-video__media" src={props.poster} alt={props.alt || ''} /> : null;
  const playLabel = ended ? tx('playAgain', { name }) : tx(playing ? 'pause' : 'play', { name });
  const line = videoAt(props.cues, time, (c) => c.start);
  const cue = props.caption || (line && time < line.end ? line.text : '');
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
  /* An episode shows the large play before it starts and when it has ended; a clip whenever it is paused */
  const showBig = !compact && !playing && (!episode || ended || time === 0);
  const pick = menu && groups && (compact
    ? <Dialog open title={tx('audioAndSubtitles')} onClose={() => tracks(false)} className="sk-video__tracks sk-video__tracks--sheet"><Picker label={tx('audioAndSubtitles')} groups={groups} anchored={false} onSelect={chose} /></Dialog>
    : <div className="sk-video__tracks" data-theme="dark"><Picker label={tx('audioAndSubtitles')} groups={groups} anchored={false} onSelect={chose} onClose={() => tracks(false)} /></div>);
  const overlay = props.overlay || slots(props.children).get('overlay');
  const style = { ...(props.ratio ? { '--video-ratio': props.ratio } : {}), ...props.style } as CSSProperties;
  const player = (
    <div ref={root} className={cx('sk-video', episode && 'sk-video--episode', compact && 'is-compact', playing && 'is-playing', shown && 'is-shown', s.full && 'is-full', props.className)} role="group" aria-label={tx('videoNamed', { name })}
      style={style} tabIndex={-1} onKeyDown={keys} onPointerMove={wake} onFocus={wake}>
      {picture}
      <span className="sk-video__dim" aria-hidden="true" />
      {/* The app's own layer over the picture (its captions in each track's authored style): under the controls, taking no press */}
      {overlay && <div className="sk-video__overlay">{overlay}</div>}
      <button type="button" className="sk-video__surface" tabIndex={-1} aria-hidden="true" onClick={compact ? () => { if (s.shown && playing) set({ shown: false }); else wake(); } : toggle} />
      {hasCc && cc && cue && <div className="sk-video__cap"><Caption size={compact ? 'md' : 'lg'}>{cue}</Caption></div>}
      {skip && !compact && <div className="sk-video__skipwrap">{skip}</div>}
      {loading
        ? <div className="sk-video__wait"><AppLoader size="var(--video-loader-size)" label={tx('loadingItem', { name })} /></div>
        : showBig && <div className="sk-video__mid">{big}</div>}
      {controls}
      {pick}
    </div>
  );
  return props.fill ? <div className="sk-video-room">{player}</div> : player;
}
