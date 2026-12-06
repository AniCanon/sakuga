import type { SakugaMessages } from '../../internal/words';

/** FragmentBalance's own words, in English. The app's `messages` and `t` still say them first. */
export const words = Object.freeze({
  "held": "{amount} reserved",
  "available": "available"
} satisfies SakugaMessages);
