import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject } from 'react';
import { cx } from '../../internal/cx';
import { follow } from '../../internal/lift';
import { usePointerSeek } from '../../internal/pointerSeek';
import { sliderProps } from '../../internal/slider';
import { placeTipNow } from '../../internal/tip';
import { tc } from '../../internal/time';
import { useWords, type WordKey } from '../../internal/words';
import { words as ownWords } from './words';
import '../../base.css';
import '../../ui/Hint/Hint.css';
import './ProgramBar.css';

export interface ProgramBarSection {
  /** Names the scene ("#2 INT. The roof — Night"), in its card and when said. */
  label: string;
  start: number;
  length: number;
  /** `cut` (default), `partial` (with gaps, its pictures dimmed) or `missing` (not cut yet, an empty box). */
  state?: 'cut' | 'partial' | 'missing';
  /** On its chip; its place, counting from 1, without it. */
  number?: string | number;
  /** A still from its cut, repeated across it. A scene not cut yet shows no picture. */
  image?: string;
}

export interface ProgramBarProps {
  /** The cut's length so far, in seconds. */
  duration: number;
  /** Its planned length, in seconds, which the bar spans; `duration` without it. */
  planned?: number;
  /** The total read as text at the bar's end ("12:40 of 14:00"). */
  total?: string;
  /** Where the playhead is, in seconds. */
  playhead?: number;
  /** A press or drag on the bar, or the playhead as a slider (an arrow a second, Shift ten, Page Up and Page Down a scene): the new
      time in seconds, never past `duration`. */
  onSeek?: (seconds: number) => void;
  /** Default 1/24. */
  seekStep?: number;
  /** The slider's name. Default "Seek". */
  seekLabel?: string;
  /** The part the Timeline shows, in seconds. */
  window?: { start: number; length: number };
  /** The scenes in order, in planned proportion. */
  sections?: ProgramBarSection[];
  /** Numbered notes from screening, at their time; `done` once handled. */
  marks?: { at: number; label: string; done?: boolean }[];
  /** Names the group; "The whole timeline" without it. */
  label?: string;
  /** Extra class on the root element. */
  className?: string;
}

const PBAR_STATE: Record<string, WordKey> = { partial: 'partlyCut', missing: 'notCutYet' };

/* Inside a 2 px edge, so the first and last scenes keep their corners */
const at = (t: number, P: number) => 'calc(var(--pbar-edge) + (100% - 2 * var(--pbar-edge)) * ' + (t / P) + ')';
const span = (len: number, P: number, less: number) => 'max(1px, calc((100% - 2 * var(--pbar-edge)) * ' + (len / P) + ' - ' + less + 'px))';
const num = (s: ProgramBarSection, k: number) => (s.number !== undefined ? String(s.number) : String(k + 1));
/* A chip shows only where its number fits */
const chipFits = (text: string, w: number, px: number) => !px || w >= Math.max(26, 16 + 7 * text.length);

/* The track's width, so the strip fits the room it has */
function usePbarWidth(ref: RefObject<HTMLElement>, on: boolean) {
  const [w, set] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    set(el.clientWidth);
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => set(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, [on]);
  return w;
}

type Block =
  | { joined: true; start: number; length: number; said: ReactNode[]; key: number }
  | { joined?: false; s: ProgramBarSection; k: number; w: number; roomy: boolean; said: ReactNode[] };

/**
 * ProgramBar is the whole cut at a glance, as a filmstrip: every scene in planned proportion, showing its own pictures, with the
 * window the Timeline shows, the playhead, and numbered note `marks` from screening. A mark sits on its own rail above the bar,
 * its number centred in its badge, with a hairline down to its exact point, so it never covers a scene. A scene not cut yet is an
 * empty box; a partly cut one shows its pictures dimmed; scenes not cut yet too thin to see join into one box. Pointing at a scene
 * rings it and shows a card with its still, its name and its times; the readout starts with the scene the playhead is in.
 *
 * Not for the cut's tracks to edit (`Timeline`); the playhead of an episode or a short being watched (`Scrubber`); how far
 * something being made has come (`Progress`); moving through the story in story order (`StoryScrubber`).
 *
 * Accessibility: Not focusable without `onSeek`; a group named by `label` (default "The whole timeline"). Each scene's `label` is
 * read with "partly cut" or "not cut yet", and a joined box reads every scene in it. Mark labels are read with "done", the window
 * as "Timeline shows 0:30 to 1:00", the playhead as "Playhead at 0:42", then the readout. The chips and the card are not read,
 * because the labels already say what they show. With `onSeek` the playhead is a slider named "Seek" (`seekLabel`) whose value
 * reads "Playhead at 0:42"; Page Up and Page Down move a scene at a time. In forced colours every scene has an edge, the lit
 * scene a Highlight outline and the playhead Highlight.
 *
 * @version 2.0
 * @see README.md for when to use it, its states and its accessibility in full.
 */
export function ProgramBar({ duration, planned, total, playhead, onSeek, seekStep, seekLabel, window: win, sections, marks, label, className }: ProgramBarProps) {
  const tx = useWords(ownWords);
  const D = duration || 1, P = planned || D, secs = sections || [];
  const pct = (t: number) => (t / P * 100) + '%';
  /* onSeek: a press on the bar moves the playhead there and a drag scrubs; only what is cut can be reached, a frame at a time */
  const track = useRef<HTMLDivElement>(null), tip = useRef<HTMLSpanElement>(null), seekable = !!onSeek, fr = seekStep || 1 / 24;
  const toFrame = (v: number) => Math.min(D, Math.max(0, Math.round(v / fr) * fr));
  const scrub = usePointerSeek(track, (f) => { if (onSeek) onSeek(toFrame(f * P)); });
  const ph = playhead || 0;
  const [hover, setHover] = useState<number | null>(null);
  const [focused, setFocused] = useState(false);
  /* It only repeats the ruler unless it holds scenes, planned time not cut yet, notes, or the window of a zoomed timeline */
  const carries = secs.length > 0 || (marks || []).length > 0 || (planned || 0) > (duration || 0) + 1e-6
    || (!!win && win.length < P - 1e-6);
  const W = usePbarWidth(track, carries), px = W > 4 ? (W - 4) / P : 0;
  /* A scene's start snapped to a frame may sit a frame early: sceneAt allows one */
  const sceneAt = (t: number) => { let k = -1; for (let n = 0; n < secs.length; n++) if (secs[n].start <= t + fr) k = n; return k < 0 ? 0 : k; };
  /* At the end of what is cut the playhead is still in the last cut scene, not the first one waiting */
  const phScene = sceneAt(D > 2 * fr && ph >= D - fr / 2 ? D - 2 * fr : ph);
  const tipAt = hover !== null ? hover : focused && secs.length ? ph : null;
  const tipScene = tipAt === null || !secs.length ? -1 : hover !== null ? sceneAt(hover) : phScene;
  /* Placed again on every render: the card follows the pointer from scene to scene */
  const placeNow = () => { if (tip.current) placeTipNow(tip.current, 'top'); };
  useLayoutEffect(placeNow);
  const tipOpen = tipScene >= 0;
  useEffect(() => (tipOpen && tip.current ? follow(tip.current, placeNow) : undefined), [tipOpen]);
  if (!carries) return null;

  const lit: Record<number, boolean> = {};
  if (hover !== null && secs.length) lit[sceneAt(hover)] = true;
  if (focused && secs.length) lit[phScene] = true;
  /* Every scene keeps its own block and pictures; a gap parts scenes only where it is wide enough, and scenes not cut yet that are
     too thin to see each join into one */
  const blocks: Block[] = [];
  let run: Extract<Block, { joined: true }> | null = null;
  secs.forEach((s, k) => {
    const w = s.length * px, roomy = !px || w >= 6, missing = s.state === 'missing';
    const said = <span key={'s' + k} className="sk-sr">{s.label + (s.state && PBAR_STATE[s.state] ? ', ' + tx(PBAR_STATE[s.state]) : '')}</span>;
    if (missing && !roomy && !lit[k]) {
      if (run) { run.length += s.length; run.said.push(said); return; }
      run = { joined: true, start: s.start, length: s.length, said: [said], key: k };
      blocks.push(run);
      return;
    }
    run = null;
    blocks.push({ s, k, w, roomy, said: [said] });
  });
  const last = secs.length - 1;
  /* Page Up goes to the next scene's start (or the end of what is cut), Page Down back to this scene's start, or the one before */
  const onPageKey = (e: KeyboardEvent) => {
    if (!secs.length || (e.key !== 'PageUp' && e.key !== 'PageDown')) return;
    e.preventDefault();
    e.stopPropagation();
    const k = phScene;
    const to = e.key === 'PageUp' ? (k < last ? secs[k + 1].start : D) : ph > secs[k].start + 0.5 || k === 0 ? secs[k].start : secs[k - 1].start;
    onSeek!(toFrame(to));
  };
  const hoverAt = (e: PointerEvent) => {
    const r = track.current!.getBoundingClientRect();
    if (r.width) setHover(Math.min(P, Math.max(0, (e.clientX - r.left) / r.width * P)));
  };
  /* Both listen to the pointer: a drag scrubs and the card follows it */
  const handlers = {
    ...(seekable ? scrub.handlers : null),
    ...(secs.length ? {
      onPointerMove: (e: PointerEvent<HTMLElement>) => { if (seekable) scrub.handlers.onPointerMove(e); hoverAt(e); },
      onPointerLeave: () => setHover(null),
    } : null),
  };
  const cutTip = tipScene >= 0 ? secs[tipScene] : null;
  const slider = seekable ? sliderProps({ label: seekLabel || tx('seek'), value: ph, max: D, step: 1, shiftStep: 10, page: 10, text: tx('playheadAt', { time: tc(ph) }), onChange: (v) => { onSeek!(toFrame(v)); } }) : null;
  const image = (src: string) => 'url(' + JSON.stringify(src) + ')';

  return (
    <div className={cx('sk-pbar', className)} role="group" aria-label={label || tx('wholeCut')}>
      <div ref={track} className={cx('sk-pbar__track', seekable && 'is-seekable', scrub.dragging && 'is-scrubbing')} {...handlers}>
        {blocks.map((b) => {
          if (b.joined) return <span key={'r' + b.key} className="sk-pbar__sec is-missing is-joined" style={{ left: at(b.start, P), width: span(b.length, P, 2) }}>{b.said}</span>;
          const { s, k } = b, text = num(s, k), missing = s.state === 'missing';
          return (
            <span key={k} className={cx('sk-pbar__sec', 'is-' + (s.state || 'cut'), lit[k] && 'is-lit', k === 0 && 'is-first', k === last && 'is-last')}
              style={{ left: at(s.start, P), width: span(s.length, P, b.roomy ? 2 : 0), backgroundImage: s.image && !missing ? image(s.image) : undefined }}>
              {chipFits(text, b.w, px) && <b aria-hidden="true">{text}</b>}{b.said}
            </span>
          );
        })}
        {win && (
          <span className="sk-pbar__window" style={{ left: 'calc(' + at(win.start, P) + ' - var(--pbar-edge))', width: 'calc((100% - 2 * var(--pbar-edge)) * ' + (win.length / P) + ' + 2 * var(--pbar-edge))' }}>
            <span className="sk-sr">{tx('timelineShows', { start: tc(win.start), end: tc(win.start + win.length) })}</span>
          </span>
        )}
        {(marks || []).map((m, i) => <span key={'m' + i} className={cx('sk-pbar__mark', m.done && 'is-done')} style={{ left: pct(m.at) }} title={m.label}>{m.label}{m.done && <span className="sk-sr">{', ' + tx('doneState')}</span>}</span>)}
        {hover !== null && <span className="sk-pbar__ptr" style={{ left: at(hover, P) }} aria-hidden="true" />}
        {slider
          ? <span className="sk-pbar__playhead" style={{ left: at(ph, P) }} {...slider}
              onKeyDown={(e) => { onPageKey(e); if (!e.defaultPrevented) slider.onKeyDown?.(e); }}
              onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) setFocused(true); }} onBlur={() => setFocused(false)} />
          : playhead !== undefined && <span className="sk-pbar__playhead" style={{ left: at(playhead, P) }}><span className="sk-sr">{tx('playheadAt', { time: tc(playhead) })}</span></span>}
        {cutTip && tipAt !== null && (
          <span className="sk-pbar__at" style={{ left: at(tipAt, P) }} aria-hidden="true">
            <span ref={tip} className="sk-hint sk-pbar__tip">
              {cutTip.image && cutTip.state !== 'missing' && <i style={{ backgroundImage: image(cutTip.image) }} />}
              <span>
                <b>{cutTip.label}</b>
                <span>{tc(cutTip.start) + '–' + tc(cutTip.start + cutTip.length) + (cutTip.state === 'missing' ? ' · ' + tx('notCutYet') : '')}</span>
                {hover === null && <kbd>PgUp</kbd>}{hover === null && <kbd>PgDn</kbd>}
              </span>
            </span>
          </span>
        )}
      </div>
      {(secs.length > 0 || total) && (
        <span className="sk-pbar__total">
          {secs.length > 0 && <em>{tx('sceneOf', { n: num(secs[phScene], phScene), total: secs.length })}</em>}
          {secs.length > 0 && total ? ' · ' : null}{total}
        </span>
      )}
    </div>
  );
}
