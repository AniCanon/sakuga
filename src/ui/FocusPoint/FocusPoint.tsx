import { useRef, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { cx } from '../../internal/cx';
import { useImage } from '../../internal/picture';
import type { SubjectPoint } from '../../internal/subject';
import { useUid } from '../../internal/uid';
import { useWords } from '../../internal/words';
import { words as ownWords } from './words';
import '../../base.css';
import './FocusPoint.css';

export interface FocusPointProps {
  /** The picture the point is set on. */
  image: string;
  /** The picture's words. */
  alt?: string;
  /** The subject's point, 0 to 1 across and down. Default the middle. */
  value?: SubjectPoint;
  /** Called with the new point as it is dragged or moved with the keys. */
  onChange?: (value: SubjectPoint) => void;
  /** The picture's shape, "16:9". */
  ratio?: string;
  /** The slider's name (default "Who must stay in view"). */
  label?: string;
  /** Extra class on the root element. */
  className?: string;
}

const KEYS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const clamp = (n: number) => Math.min(1, Math.max(0, Math.round(n * 100) / 100));

/**
 * FocusPoint sets the subject's point on a picture: a ring dragged onto the face, or moved with the arrow keys. Thumb and
 * MediaCard take the point as `focus`, so every crop of the picture keeps it in view.
 *
 * Not for cutting a picture to a shape (`Cropper`).
 *
 * Accessibility: The ring is a slider named by `label`, read as "31% across, 55% down". The arrow keys move it 1%, with Shift
 * 10%; the arrows never mirror in a right-to-left language, since the picture does not.
 *
 * @version 1.0
 * @see README.md for when to use it, its states and its accessibility in full.
 */
export function FocusPoint({ image, alt, value, onChange, ratio, label, className }: FocusPointProps) {
  const tx = useWords(ownWords), help = useUid('sk-fp') + '-help', pic = useImage(image);
  const v = value || { x: 0.5, y: 0.5 }, stage = useRef<HTMLDivElement>(null), drag = useRef(false);
  const set = (x: number, y: number) => onChange?.({ x: clamp(x), y: clamp(y) });
  const at = (e: PointerEvent<HTMLDivElement>) => {
    const r = stage.current!.getBoundingClientRect();
    set((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  };
  const onKey = (e: KeyboardEvent<HTMLSpanElement>) => {
    const k = KEYS[e.key];
    if (!k) return;
    e.preventDefault();
    const step = e.shiftKey ? 0.1 : 0.01;
    set(v.x + k[0] * step, v.y + k[1] * step);
  };
  const across = Math.round(v.x * 100), down = Math.round(v.y * 100);
  return (
    <div className={cx('sk-focuspt', className)}>
      <div ref={stage} className="sk-focuspt__stage" style={{ aspectRatio: ratio ? ratio.replace(':', ' / ') : undefined } as CSSProperties}
        onPointerDown={(e) => { drag.current = true; e.currentTarget.setPointerCapture?.(e.pointerId); at(e); }}
        onPointerMove={(e) => { if (drag.current) at(e); }}
        onPointerUp={() => { drag.current = false; }} onPointerCancel={() => { drag.current = false; }}>
        {pic.src && <img src={pic.src} alt={alt || ''} className="sk-focuspt__picture" draggable={false} onError={pic.fail} />}
        <span className="sk-focuspt__ring" role="slider" tabIndex={0} aria-label={label || tx('focusPoint')} aria-describedby={help}
          aria-valuemin={0} aria-valuemax={100} aria-valuenow={across} aria-valuetext={tx('focusAt', { x: across, y: down })}
          style={{ left: across + '%', top: down + '%' }} onKeyDown={onKey} />
      </div>
      <span id={help} className="sk-sr">{tx('focusKeys')}</span>
    </div>
  );
}
