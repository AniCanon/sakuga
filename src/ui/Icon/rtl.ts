import type { SakugaIconName } from './names';

/** The icons that point along the reading direction, so they mirror under `dir="rtl"`: the list in `src/icons/rtl-mirror.json`,
 * which the iOS library reads too. Every other icon keeps its physical direction (play, the skips, the camera pans). */
export type RtlMirroredIcon = Extract<SakugaIconName, 'back' | 'forward' | 'chevron-left' | 'chevron-right' | 'sidebar'>;

/** The icons that mirror in right-to-left, as `src/icons/rtl-mirror.json` lists them. */
export const rtlMirroredIcons: readonly RtlMirroredIcon[] = Object.freeze(['back', 'forward', 'chevron-left', 'chevron-right', 'sidebar'] as const);
