import type { SakugaIconName } from './names';

/**
 * An app's own icon names, one key each, added by declaration merging, so `Icon` and every `icon` prop take them:
 * `declare module '@anicanon/sakuga/ui' { interface AppIcons { rocket: true } }`. The drawings go in the sprite the app gives
 * `<Sakuga icons>`. @see docs/USING.md
 */
export interface AppIcons {}

/** Every icon an `icon` prop takes: Sakuga's set, and the names the app adds to `AppIcons`. */
export type IconName = SakugaIconName | Extract<keyof AppIcons, string>;
