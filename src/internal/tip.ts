import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { cssLength } from './cssLength';
import { follow, lift } from './lift';
import { motionMs } from './motion';

export type TipSide = 'top' | 'bottom' | 'start' | 'end';

/* Escape while a tip shows puts away the tip and nothing else, wherever focus is: it is heard before the panel or dialog the
   control sits in. */
function useTipEscape(on: boolean, hide: () => void) {
  const run = useRef(hide);
  run.current = hide;
  useEffect(() => {
    if (!on) return undefined;
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      run.current();
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, [on]);
}

/** A tip shown on hover after `hint-delay` and at once on keyboard focus; gone on leave, blur or Escape. Only while live: a tip
 *  held shut never remembers a hover, to show by itself later. */
export function useTip(live: boolean) {
  const [on, setOn] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  function show(now: boolean) {
    clearTimeout(timer.current);
    if (!live) return;
    if (now) setOn(true);
    else timer.current = setTimeout(() => setOn(true), motionMs('--hint-delay'));
  }
  function hide() {
    clearTimeout(timer.current);
    setOn(false);
  }
  useEffect(() => { if (!live) hide(); }, [live]);
  useEffect(() => () => clearTimeout(timer.current), []);
  useTipEscape(live && on, hide);
  return { on: live && on, show, hide };
}

/** Draws an open tip in the top layer against its parent, the control, and keeps it there. */
export function useTipPlace(tip: RefObject<HTMLElement>, open: boolean, side: TipSide = 'top') {
  useLayoutEffect(() => {
    const el = tip.current, by = el && el.parentElement;
    if (!open || !el || !by || !lift(el)) return undefined;
    const place = () => placeTip(el, by, side);
    place();
    /* Measured in the fallback face it would sit a few pixels off once its own arrives */
    if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(() => { if (tip.current === el) place(); });
    return follow(el, place);
  }, [open, side]);
}

/** Places a tip against its parent now, lifted into the top layer, for a tip that moves with the pointer and is placed again on every
    render; false where the browser has no popover API. */
export function placeTipNow(el: HTMLElement, side: TipSide = 'top'): boolean {
  const by = el.parentElement;
  if (!by || !lift(el)) return false;
  placeTip(el, by, side);
  return true;
}

/* Against the window: on its side of the control, turned to the other side where that runs off the window, and kept inside it
   along the control */
function placeTip(el: HTMLElement, by: HTMLElement, side: TipSide) {
  const a = by.getBoundingClientRect(), gap = cssLength(el, '--hint-offset'), m = cssLength(el, '--hint-edge-margin');
  const vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight, w = el.offsetWidth, h = el.offsetHeight;
  const css = getComputedStyle(by), rtl = css.direction === 'rtl';
  const along = css.getPropertyValue('--hint-align').trim() === 'start' ? (rtl ? a.right - w : a.left) : a.left + (a.width - w) / 2;
  let to = side === 'start' ? (rtl ? 'right' : 'left') : side === 'end' ? (rtl ? 'left' : 'right') : side;
  if (to === 'top' && a.top - gap - h < m) to = 'bottom';
  else if (to === 'bottom' && a.bottom + gap + h > vh - m) to = 'top';
  else if (to === 'left' && a.left - gap - w < m) to = 'right';
  else if (to === 'right' && a.right + gap + w > vw - m) to = 'left';
  const clamp = (v: number, size: number, max: number) => Math.max(m, Math.min(v, max - m - size));
  const left = to === 'left' ? a.left - gap - w : to === 'right' ? a.right + gap : clamp(along, w, vw);
  const top = to === 'top' ? a.top - gap - h : to === 'bottom' ? a.bottom + gap : clamp(a.top + (a.height - h) / 2, h, vh);
  el.style.left = Math.round(left) + 'px';
  el.style.top = Math.round(top) + 'px';
}
