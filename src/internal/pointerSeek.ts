import { useRef, useState, type PointerEvent, type RefObject } from 'react';

/* Seeking by pointer: the value follows the pointer from press to release (pointer capture) and is never eased.
   `settled` runs once when the press ends, however it ends. With `swipes`, for a control whose CSS leaves vertical panning to the
   page (touch-action pan-y), a finger seeks only once it moves sideways, or on a tap: a swipe up or down scrolls and changes nothing. */
export function usePointerSeek(ref: RefObject<HTMLElement>, seek: (fraction: number) => void, settled?: () => void, swipes?: boolean) {
  const [dragging, setDragging] = useState(false), held = useRef(false), waiting = useRef<{ x: number; y: number } | null>(null);
  function at(e: PointerEvent) {
    const r = ref.current!.getBoundingClientRect();
    return r.width ? Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) : 0;
  }
  function begin(e: PointerEvent) {
    waiting.current = null;
    setDragging(true);
    seek(at(e));
  }
  function end(e: PointerEvent) {
    if (!held.current) return;
    if (waiting.current && e.type === 'pointerup') begin(e);
    waiting.current = null;
    held.current = false;
    setDragging(false);
    if (settled) settled();
  }
  return {
    dragging,
    handlers: {
      onPointerDown(e: PointerEvent<HTMLElement>) {
        if (e.button) return;
        held.current = true;
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* capture is a nicety; seeking works without it */ }
        if (swipes && e.pointerType === 'touch') waiting.current = { x: e.clientX, y: e.clientY };
        else begin(e);
      },
      onPointerMove(e: PointerEvent) {
        const from = waiting.current;
        if (!held.current || (from && Math.abs(e.clientX - from.x) <= Math.abs(e.clientY - from.y))) return;
        if (from) begin(e); else seek(at(e));
      },
      onPointerUp: end,
      onPointerCancel: end,
      onLostPointerCapture: end,
    },
  };
}
