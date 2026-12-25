import { useLayoutEffect } from 'react';

/* One lock on the page for every open overlay, counted, so stacked overlays never release each other's. The page is pinned where
   it was (iOS Safari scrolls the page behind a fixed layer while touching, whatever the root's overflow) and put back on release. */
const pageLock: { n: number; y: number; saved: { de: string; b: string } | null } = { n: 0, y: 0, saved: null };

/** Holds the page still behind an overlay: the first lock pins it, the last release puts it back where it was. */
export function lockPage(): void {
  if (pageLock.n++ > 0 || typeof document === 'undefined') return;
  const de = document.documentElement;
  const b = document.body;
  pageLock.y = window.scrollY || 0;
  pageLock.saved = { de: de.style.cssText, b: b.style.cssText };
  de.style.overflow = 'hidden';
  de.style.overscrollBehavior = 'none';
  b.style.position = 'fixed';
  b.style.top = -pageLock.y + 'px';
  b.style.left = '0';
  b.style.right = '0';
  b.style.width = '100%';
  de.setAttribute('data-sk-page-locked', '');
}

/** Releases one lock; the last one puts the page back as it was, scrolled where it was. */
export function unlockPage(): void {
  if (pageLock.n === 0 || --pageLock.n > 0 || typeof document === 'undefined') return;
  const de = document.documentElement;
  if (pageLock.saved) {
    de.style.cssText = pageLock.saved.de;
    document.body.style.cssText = pageLock.saved.b;
  }
  de.removeAttribute('data-sk-page-locked');
  window.scrollTo(0, pageLock.y);
}

/**
 * Holds the page still behind an overlay you build yourself, for as long as `on` is true. `Dialog`, `Sheet` and `Popover` hold it
 * already, and share the same lock: with several open, in whatever order they close, the page stays held until the last one is
 * gone, then goes back to where it was scrolled. An overlay that unmounts while open lets go too.
 *
 * It only stops the page scrolling. Focus, Escape and hiding the page from screen readers stay with your overlay.
 *
 * @param on Whether the overlay is open.
 * @example
 * usePageLock(open);
 */
export function usePageLock(on: boolean): void {
  useLayoutEffect(() => {
    if (!on) return undefined;
    lockPage();
    return unlockPage;
  }, [on]);
}

const PHONE_QUERY = '(max-width: 767px)';

/** Whether the window is a phone's (below 768 px). */
export function isPhone(): boolean {
  return typeof window !== 'undefined' && !!(window.matchMedia && window.matchMedia(PHONE_QUERY).matches);
}
