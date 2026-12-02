import { cx } from '../../internal/cx';
import '../../base.css';
import './Skeleton.css';

export interface SkeletonProps {
  /** Text lines, the last one shorter. */
  lines?: number;
  /** The block's width, or the lines' together. */
  width?: number | string;
  /** The block's height. */
  height?: number | string;
  /** A picture's block, e.g. "16/9". */
  ratio?: string;
  /** A portrait: the block is round. */
  round?: boolean;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * Skeleton stands where content will come, in its shape: flat blocks on the fill that pulse slowly until the content arrives.
 *
 * Not inside AniCanon, where a whole view loading shows the app's loader (`Loader`); one picture on its way in a card (MediaCard
 * `loading`); a frame being drawn (Thumb `drawing`).
 *
 * Accessibility: Hidden from screen readers; the region holding it is busy and says once that it is loading.
 *
 * @version 1.0
 * @see README.md for when to use it, its states and its accessibility in full.
 */
export function Skeleton({ lines, width, height, ratio, round, className }: SkeletonProps) {
  const n = lines || 0;
  if (n) {
    return (
      <span className={cx('sk-skeleton-lines', className)} aria-hidden="true" style={width ? { width } : undefined}>
        {Array.from({ length: n }, (_, i) => (
          <span key={i} className={cx('sk-skeleton', 'sk-skeleton--line', i === n - 1 && n > 1 && 'is-last')} />
        ))}
      </span>
    );
  }
  return (
    <span
      className={cx('sk-skeleton', round && 'sk-skeleton--round', className)}
      aria-hidden="true"
      style={{ width, height, aspectRatio: ratio }}
    />
  );
}
