import type { SakugaMessages } from '../../internal/words';

/** Pagination's own words, in English. The app's `messages` and `t` still say them first. */
export const words = Object.freeze({
  "rangeOf": "{from}–{to} of {total}",
  "rangeOfNoun": "{from}–{to} of {total} {noun}"
} satisfies SakugaMessages);
