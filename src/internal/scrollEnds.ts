import { useLayoutEffect, useRef, useState, type RefObject } from 'react';

/*
 * A scroller's ends that have more past them: 'is-more-above', 'is-more-below' (a hairline each, drawn by the scroller's own CSS).
 * The effect runs after every commit, so it sets state only when the ends differ from what is shown: an update with nothing to
 * change, queued behind one React is holding back, would keep every later render busy and loop.
 */
export function useScrollEnds(ref: RefObject<HTMLElement>) {
  const [ends, setEnds] = useState('');
  const shown = useRef(ends);
  useLayoutEffect(() => {
    shown.current = ends;
    const el = ref.current;
    if (!el) return;
    const mark = () => {
      const more = ((el.scrollTop > 1 ? 'is-more-above ' : '') + (el.scrollTop + el.clientHeight < el.scrollHeight - 1 ? 'is-more-below' : '')).trim();
      if (more === shown.current) return;
      shown.current = more;
      setEnds(more);
    };
    mark();
    el.addEventListener('scroll', mark, { passive: true });
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(mark) : null;
    if (ro) { ro.observe(el); Array.from(el.children).forEach((c) => ro.observe(c)); } else window.addEventListener('resize', mark);
    return () => { el.removeEventListener('scroll', mark); if (ro) ro.disconnect(); else window.removeEventListener('resize', mark); };
  });
  return ends;
}
