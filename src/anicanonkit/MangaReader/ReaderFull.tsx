import { useEffect, useRef, type KeyboardEvent } from 'react';
import { IconButton, VideoPlayer } from '@anicanon/sakuga/ui';
import { heldControl } from '../../internal/focus';
import { useWords } from '../../internal/words';
import type { ReaderPanel } from './MangaReader';
import { words as ownWords } from './words';

/* A panel played full screen over the reader: its name and the issue's, Close (or Escape), and the clip in VideoPlayer with its own
   sound, time and pause. It starts playing, with sound when the panel has it; closing returns the press to where it was. */
export function ReaderFull({ panel, page, title, onClose }: { panel: ReaderPanel; page: number; title: string; onClose: () => void }) {
  const tx = useWords(ownWords);
  const closeRef = useRef<HTMLButtonElement & HTMLAnchorElement>(null), back = useRef(typeof document !== 'undefined' ? heldControl() : null);
  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
    const b = back.current;
    return () => { b?.focus?.({ preventScroll: true }); };
  }, []);
  const keys = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onClose(); } };
  const ratio = panel.w > 0 && panel.h > 0 ? (panel.w / panel.h) * page : undefined;
  return (
    <div className="sk-reader__full" role="dialog" aria-modal="true" aria-label={tx('panelFull', { name: panel.alt || '' })} onKeyDown={keys}>
      <div className="sk-reader__fullbar">
        <span className="sk-reader__names">
          {panel.alt && <span className="sk-reader__title">{panel.alt}</span>}
          {title && <span className="sk-reader__meta">{title}</span>}
        </span>
        <span className="sk-reader__gap" />
        <IconButton ref={closeRef} variant="media" icon="close" label={tx('close')} onClick={onClose} />
      </div>
      <div className="sk-reader__fullroom">
        {/* onMedia makes the source the reader's own (VideoPlayer sets none then), so it is set here before playing */}
        <VideoPlayer src={panel.fullSrc || panel.src} poster={panel.poster} ratio={ratio} muted={!panel.sound} alt={panel.alt} fill
          onMedia={(el) => { if (!el) return; el.src = panel.fullSrc || panel.src; el.play()?.catch(() => {}); }} />
      </div>
    </div>
  );
}
