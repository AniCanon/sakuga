import { useRef, useState, type PointerEvent, type RefObject } from 'react';

/* How far a finger goes, in CSS px, before a press is no longer a tap */
const TOUCH_SLOP = 8;

/* Seeking by pointer: the value follows the pointer from press to release (pointer capture) and is never eased.
   `settled` runs once when the press ends, with true when the system took the pointer away. With `swipes`, for a control whose CSS
   leaves vertical panning to the page (touch-action pan-y), a finger seeks only once it is TOUCH_SLOP away and more sideways than up
   or down, or on a tap: any other touch changes nothing. A mouse and a pen answer at once. */
export function usePointerSeek(ref: RefObject<HTMLElement>, seek: (fraction: number) => void, settled?: (cancelled: boolean) => void, swipes?: boolean) {
  const [dragging, setDragging] = useState(false), held = useRef(false);
  /* A finger down that has neither dragged nor lifted: where it landed, and the furthest it has been from there */
  const waiting = useRef<{ x: number; y: number; far: number } | null>(null);
  function at(e: PointerEvent) {
    const r = ref.current!.getBoundingClientRect();
    return r.width ? Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) : 0;
  }
  function begin(e: PointerEvent) {
    waiting.current = null;
    setDragging(true);
    seek(at(e));
  }
  function move(e: PointerEvent) {
    if (!held.current) return;
    const from = waiting.current;
    if (!from) { seek(at(e)); return; }
    const aside = Math.abs(e.clientX - from.x), along = Math.abs(e.clientY - from.y);
    from.far = Math.max(from.far, Math.hypot(aside, along));
    if (aside >= TOUCH_SLOP && aside > along) begin(e);
  }
  function end(e: PointerEvent) {
    if (!held.current) return;
    const from = waiting.current;
    if (from && e.type === 'pointerup' && Math.max(from.far, Math.hypot(e.clientX - from.x, e.clientY - from.y)) < TOUCH_SLOP) begin(e);
    waiting.current = null;
    held.current = false;
    setDragging(false);
    if (settled) settled(e.type === 'pointercancel');
  }
  return {
    dragging,
    handlers: {
      onPointerDown(e: PointerEvent<HTMLElement>) {
        if (e.button) return;
        held.current = true;
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* capture is a nicety; seeking works without it */ }
        if (swipes && e.pointerType === 'touch') waiting.current = { x: e.clientX, y: e.clientY, far: 0 };
        else begin(e);
      },
      onPointerMove: move,
      onPointerUp: end,
      onPointerCancel: end,
      onLostPointerCapture: end,
    },
  };
}
