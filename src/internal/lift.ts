/* A floating surface (a Popover, a Hint) drawn in the browser's top layer, so a scroll box or an overflow it sits in never cuts it
   off. It stays where it is in the tree, so its theme, its tokens, focus and a press inside it work as before; only where it is
   drawn changes, placed against the window from the box it hangs from. */

/** Draws el in the top layer, once; false where the browser has no popover API, and el stays where its CSS puts it. */
export function lift(el: HTMLElement): boolean {
  if (typeof el.showPopover !== 'function') return false;
  if (el.hasAttribute('data-lifted')) return true;
  el.setAttribute('data-lifted', '');
  el.setAttribute('popover', 'manual');
  el.showPopover();
  return true;
}

/** Back in the page's flow, where its CSS places it. */
export function unlift(el: HTMLElement) {
  if (!el.hasAttribute('data-lifted')) return;
  el.removeAttribute('data-lifted');
  if (typeof el.hidePopover === 'function') el.hidePopover();
  el.removeAttribute('popover');
  el.style.removeProperty('left');
  el.style.removeProperty('top');
  el.style.removeProperty('width');
}

/** The box el's CSS places it against: its nearest positioned ancestor, as for an absolutely placed element. */
export function placedAgainst(el: HTMLElement): HTMLElement {
  let at = el.parentElement;
  while (at && at !== document.body && getComputedStyle(at).position === 'static') at = at.parentElement;
  return at || document.body;
}

/** Runs place again when the window changes size or anything but el scrolls, so el stays with its box; returns the stop. */
export function follow(el: HTMLElement, place: () => void): () => void {
  const onScroll = (e: Event) => {
    if (!(e.target instanceof Node) || !el.contains(e.target)) place();
  };
  window.addEventListener('resize', place);
  document.addEventListener('scroll', onScroll, { capture: true, passive: true });
  return () => {
    window.removeEventListener('resize', place);
    document.removeEventListener('scroll', onScroll, { capture: true });
  };
}
