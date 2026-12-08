import type { SakugaMessages } from '../../internal/words';

/** Presence's own words, in English. The app's `messages` and `t` still say them first. */
export const words = Object.freeze({
  "whoIsHere": "Who’s here",
  "isHere": "{name} is here",
  "moreHere": "{count} more here"
} satisfies SakugaMessages);
