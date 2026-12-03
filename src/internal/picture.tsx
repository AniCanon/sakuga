import { useState } from 'react';
import type { CSSProperties, ReactNode, SyntheticEvent } from 'react';
import { cx } from './cx';

function imgFailed(e: SyntheticEvent<HTMLImageElement>) {
  e.currentTarget.setAttribute('data-sk-broken', '');
}

function imgLoaded(e: SyntheticEvent<HTMLImageElement>) {
  e.currentTarget.removeAttribute('data-sk-broken');
}

/* Spread first on any <img> a part draws without its own error handler: a picture that fails is hidden (img[data-sk-broken]),
   so the surface of the part shows rather than the browser's broken-picture mark */
export const pictureNet = { onError: imgFailed, onLoad: imgLoaded };

/* A picture that fails to load is dropped, so the part can draw its own fallback. A new address tries again. */
export function useImage(src: string | undefined | null): { src: string | undefined; fail: () => void } {
  const [bad, setBad] = useState<string | null>(null);
  const ok = src && bad !== src ? src : undefined;
  return { src: ok, fail: () => { if (src) setBad(src); } };
}

/* An img, or `fallback` when there is no picture or it failed */
export function Pic({ src, alt, className, style, draggable, fallback }: {
  src?: string | null; alt?: string; className?: string; style?: CSSProperties; draggable?: boolean; fallback?: ReactNode;
}) {
  const pic = useImage(src);
  return pic.src
    ? <img src={pic.src} alt={alt || ''} className={className} style={style} draggable={draggable} onError={pic.fail} />
    : <>{fallback ?? null}</>;
}

/* Maki's face; without it, M in a flat circle */
export function MakiFace({ src, className }: { src?: string | null; className?: string }) {
  return <Pic src={src} className={className} fallback={<span className={cx(className, 'sk-pic-initial')} aria-hidden="true">M</span>} />;
}
