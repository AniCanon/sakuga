import type { SakugaMessages } from '../../internal/words';

/** MediaCard's own words, in English. The app's `messages` and `t` still say them first. */
export const words = Object.freeze({
  "watched": "Watched",
  "watchedPercent": "watched {percent}%",
  "read": "Read",
  "readPercent": "read {percent}%",
  "noCoverYet": "No cover yet",
  "noPosterYet": "No poster yet",
  "previewOf": "Preview of {name}"
} satisfies SakugaMessages);
