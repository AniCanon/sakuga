import { cx } from '../../internal/cx';
import { sized } from '../../internal/size';
import '../../base.css';
import './Mark.css';

/** AniCanon's mark, still and whole in the text's colour. */
export interface MarkProps {
  /** Pixels, or a size token. */
  size?: number | string;
  /** Extra class on the root element. */
  className?: string;
}

/**
 * AniCanon's mark, still and whole in the text's colour: what an empty picture shows (`<Sakuga mark={AniCanonKit.Mark}>`).
 * The loader is the same mark with its ring tracing.
 *
 * Not for anything that waits (`Loader`); the brand in a page's header (the logo).
 *
 * Accessibility: Hidden from screen readers; the words beside it say what it stands for.
 *
 * @version 1.0
 * @see README.md for when to use it, its states and its accessibility in full.
 */
export function Mark({ size = 24, className }: MarkProps) {
  return (
    <span className={cx('sk-mark', className)} aria-hidden="true" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" {...sized(size)}>
        <circle className="sk-mark__ring" cx={50} cy={49} r={44} />
        <path className="sk-mark__moon" d="M52 17a33 33 0 1 0 0.01 0Z M58 31a22 22 0 1 1 -0.01 0Z" fillRule="evenodd" />
        <circle className="sk-mark__moon" cx={67} cy={62} r={5} />
      </svg>
    </span>
  );
}
