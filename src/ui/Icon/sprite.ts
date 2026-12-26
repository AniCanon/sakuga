import type { IconName } from './appIcons';

/* Where Icon's <use> points. The icons are one file the browser downloads once and caches, so no page carries their drawings in
   its script. Empty means the sprite is inlined in the page and each icon points at its own id. */
let spriteUrl = '';

export function setIconSprite(url: string): void {
  spriteUrl = url;
}

export function iconHref(name: string): string {
  return `${spriteUrl}#${name}`;
}

/* The shapes of an app's own icons that are far from square: drawn through <use>, a percentage-sized icon would otherwise take a
   square box, and its centred drawing land beside where the app drew it. */
let shapes: IconRatios = {};

export type IconRatios = Partial<Record<IconName, string>>;

export function setIconRatios(ratios: IconRatios | undefined): void {
  shapes = ratios ?? {};
}

export function iconRatio(name: IconName): string | undefined {
  return shapes[name];
}
