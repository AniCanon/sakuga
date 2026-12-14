import { useEffect, useState } from 'react';

/* A manga page's width over its height */
const MANGA_PAGE = 1448 / 2048;
/* Given as a height over a width, kept as a width over a height; undefined for none, or one no page can have */
const wideOf = (ratio: number | undefined) => (ratio && ratio > 0 && Number.isFinite(ratio) ? 1 / ratio : undefined);

/** Each page's width over its height: its own ratio, else the issue's, else its picture's once that has loaded. */
export function usePageShapes(pages: { image?: string; ratio?: number }[], ratio: number | undefined, shown: number[]) {
  const [read, setRead] = useState<Record<string, number>>({});
  const issue = wideOf(ratio), given = (k: number) => wideOf(pages[k]?.ratio) || issue;
  const unread = shown.flatMap((k) => { const src = pages[k]?.image; return src && !given(k) && !read[src] ? [src] : []; });
  useEffect(() => {
    let on = true;
    unread.forEach((src) => {
      const picture = new Image();
      picture.onload = () => { if (on && picture.naturalWidth && picture.naturalHeight) setRead((r) => ({ ...r, [src]: picture.naturalWidth / picture.naturalHeight })); };
      picture.src = src;
    });
    return () => { on = false; };
  }, [unread.join('\n')]);
  /* Until a page's picture has loaded, it takes the shape of one that has */
  const any = Object.values(read)[0];
  return (k: number) => given(k) || read[pages[k]?.image || ''] || any || MANGA_PAGE;
}
