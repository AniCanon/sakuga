import type { SakugaMessages } from '../../internal/words';

/** Comment's own words, in English. The app's `messages` and `t` still say them first. */
export const words = Object.freeze({
  "commentBy": "Comment by {name}",
  "likeComment": "Like {name}’s comment",
  "commentMore": "More for {name}’s comment",
  "readMore": "Read more",
  "posting": "Posting…",
  "postFailed": "Couldn’t post it.",
  "tryAgain": "Try again"
} satisfies SakugaMessages);
