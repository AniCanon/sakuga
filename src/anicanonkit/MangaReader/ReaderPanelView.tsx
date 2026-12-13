import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { Button, IconButton } from '@anicanon/sakuga/ui';
import { cx } from '../../internal/cx';
import { useWords } from '../../internal/words';
import type { ReaderPanel } from './MangaReader';
import { clearOf, panelCorner, playSpot, readerBars, type Box, type Corner } from './panelSpots';
import { stillNow } from './still';
import { words as ownWords } from './words';

/* Where the buttons stand: `at` the play's classes, the rest how far each group moves from where its CSS puts it */
interface Place { at: string; lift: number; rest: number; ctl: number; side: number; left: boolean; alone: boolean }
const HOME: Place = { at: '', lift: 0, rest: 0, ctl: 0, side: 0, left: false, alone: false };
const moved = (x: number, y: number) => (x || y ? `translate(${x}px,${y}px)` : undefined);

/* A moving panel on its page, played the way it was published: in place, silent and looping (the viewer can turn on its sound), in
   place with a full-screen play, or full screen only. One that doesn't autoplay, or any under reduced motion, waits for a press. The
   video is clipped to the panel's shape; its buttons stay inside the panel's box, so a slant never cuts one off. A panel set to
   start with its sound on plays silent if the browser refuses that, and its button offers the sound; one whose sound is never
   offered in place stays silent there, since sound with no button to stop it is never right. `bars` when the reader's bars can lie over
   the page, `rest` when a phone's controls are away. */
export function ReaderPanelView({ panel, bars, rest, paused, onOpen }: { panel: ReaderPanel; bars: boolean; rest: boolean; paused: boolean; onOpen: (panel: ReaderPanel) => void }) {
  const tx = useWords(ownWords);
  const v = useRef<HTMLVideoElement>(null), el = useRef<HTMLSpanElement>(null);
  const mode = panel.mode || 'inline';
  const [still] = useState(stillNow);
  const waits = still || panel.autoplay === false;
  const audible = !!panel.sound && panel.unmute !== false;
  const [on, setOn] = useState(!waits), [quiet, setQuiet] = useState(!audible || panel.muted !== false);
  const [place, setPlace] = useState(HOME);
  const playSize = useRef<[number, number] | null>(null), corner = useRef<Corner | null>(null), rested = useRef(false);
  // Its sound is set before it plays, so a browser that won't play it with sound says so to the play
  useEffect(() => { if (v.current) v.current.muted = quiet; }, [quiet]);
  useEffect(() => {
    const video = v.current;
    if (!video) return;
    if (!on || paused) { video.pause(); return; }
    video.play()?.catch(() => {
      if (video.muted) return;
      video.muted = true;
      setQuiet(true);
      video.play()?.catch(() => {});
    });
  }, [on, paused]);
  const waiting = waits && !on, words = panel.words;
  useLayoutEffect(() => {
    const r = el.current;
    if (!r) return undefined;
    let woke = rested.current && !rest, wait = 0;
    const was = r.offsetWidth;
    rested.current = rest;
    const put = () => {
      const W = r.offsetWidth, H = r.offsetHeight;
      if (!W) return;
      const mid = r.querySelector<HTMLElement>('.sk-reader__panelmid'), play = mid && (mid.firstElementChild as HTMLElement | null), ctl = r.querySelector<HTMLElement>('.sk-reader__panelctl');
      const g = parseFloat(getComputedStyle(ctl || mid || r)[ctl ? 'right' : 'paddingLeft']) || 0, over = bars ? readerBars(r) : [];
      const cb: Box | null = ctl && [ctl.offsetLeft, ctl.offsetTop, ctl.offsetLeft + ctl.offsetWidth, ctl.offsetTop + ctl.offsetHeight];
      /* A panel slimmer than its buttons, at the page's edge: the page cuts what leaves it */
      const page = r.offsetParent as HTMLElement | null, top = -r.offsetTop, foot = page ? page.offsetHeight - r.offsetTop : H;
      const kept = (a: number, b: number) => (a < top ? top - a : b > foot ? foot - b : 0);
      let up = cb ? clearOf(cb, over, g) || kept(cb[1], cb[3]) : 0, side = cb ? Math.max(0, -r.offsetLeft - cb[0]) : 0;
      if (play) playSize.current = [play.offsetWidth, play.offsetHeight];
      if (ctl && cb && words && words.length) {
        /* At rest on a phone the buttons are gone and the page grows: they keep their corner while they fade, and choose again once
           the page has its size back */
        if (!corner.current || !(rest || (woke && W === was))) {
          const one = (ctl.firstElementChild as HTMLElement).offsetWidth, n = ctl.childElementCount + (waiting ? 1 : 0), each = one + (parseFloat(getComputedStyle(ctl).columnGap) || 0);
          corner.current = panelCorner(W, H, one + each * (n - 1), waits && n > 1 ? one + each * (n - 2) : 0, cb[3] - cb[1], g, words, over, panel.clip, waits ? playSize.current : null);
        }
      } else corner.current = null;
      const to = corner.current || {};
      if (cb && (to.left || to.top)) {
        const x = to.left ? g : cb[0], y = to.top ? g : cb[1];
        side = x - cb[0];
        up = y - cb[1] + clearOf([x, y, x + cb[2] - cb[0], y + cb[3] - cb[1]], over, g);
      }
      const at: Box | null = cb && [cb[0] + side, cb[1] + up, cb[2] + side, cb[3] + up];
      const s = play ? playSpot(W, H, play.offsetWidth, play.offsetHeight, g, words || [], at, over, panel.clip) : null;
      const resting = play && play.offsetHeight > H ? kept((H - play.offsetHeight) / 2, (H + play.offsetHeight) / 2) : 0;
      const next: Place = { at: s ? (s.at === null ? cx('is-crowded', s.beside) : s.at) : '', lift: (s && s.lift) || resting, rest: resting, ctl: up, side, left: !!to.left, alone: !!s && s.alone };
      setPlace((o) => (JSON.stringify(o) === JSON.stringify(next) ? o : next));
    };
    if (woke) wait = requestAnimationFrame(() => { wait = requestAnimationFrame(() => { woke = false; put(); }); });
    put();
    if (typeof ResizeObserver === 'undefined') return () => cancelAnimationFrame(wait);
    const ro = new ResizeObserver(put), root = r.closest('.sk-reader');
    ro.observe(r);
    if (root) ro.observe(root);
    return () => { cancelAnimationFrame(wait); ro.disconnect(); };
  }, [mode, waits, on, audible, words, panel.clip, bars, rest]);
  const shape: CSSProperties | undefined = panel.clip && panel.clip.length > 2 ? { clipPath: 'polygon(' + panel.clip.map((c) => c[0] + '% ' + c[1] + '%').join(', ') + ')' } : undefined;
  const stop = (fn: () => void) => (e: MouseEvent) => { e.stopPropagation(); fn(); };
  const open = () => onOpen(panel);
  const box = { left: panel.x + '%', top: panel.y + '%', width: panel.w + '%', height: panel.h + '%' };
  const mid = cx('sk-reader__panelmid', place.at), midStyle = { '--reader-panel-move': moved(0, place.lift), '--reader-panel-rest': moved(0, place.rest) } as CSSProperties;
  if (mode === 'fullscreen') {
    return (
      <span ref={el} className="sk-reader__panel is-still" style={box}>
        {panel.poster && <img src={panel.poster} alt="" style={shape} />}
        <span className={mid} style={midStyle}>
          <Button variant="media-secondary" icon="fullscreen" aria-label={tx('playPanelFull')} onClick={stop(open)}>{tx('playFullScreen')}</Button>
        </span>
      </span>
    );
  }
  /* On a left corner the pause joins on the inside too, so sound and full screen stay put */
  const pause = waits && on && <IconButton variant="media" icon="pause" label={tx('pausePanel')} onClick={stop(() => setOn(false))} />;
  return (
    <span ref={el} className="sk-reader__panel" style={box}>
      <video ref={v} src={panel.src} poster={panel.poster} muted loop={panel.loop !== false} playsInline preload="metadata" aria-label={panel.alt} style={shape} />
      {waiting && (
        <span className={mid} style={midStyle}>
          <IconButton variant="media" size="lg" icon="play" label={tx('playPanel')} onClick={stop(() => setOn(true))} />
        </span>
      )}
      {((waits && on) || audible || mode === 'both') && (
        <span className="sk-reader__panelctl" style={{ '--reader-panel-move': moved(place.side, place.ctl), visibility: place.alone ? 'hidden' : undefined } as CSSProperties}>
          {!place.left && pause}
          {audible && (
            <IconButton variant="media" icon={quiet ? 'volume-off' : 'volume'} pressed={!quiet} label={tx(quiet ? 'soundOn' : 'soundOff')} onClick={stop(() => setQuiet(!quiet))} />
          )}
          {mode === 'both' && <IconButton variant="media" icon="fullscreen" label={tx('playPanelFull')} onClick={stop(open)} />}
          {place.left && pause}
        </span>
      )}
    </span>
  );
}
