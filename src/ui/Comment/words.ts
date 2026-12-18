import type { SakugaMessages } from '../../internal/words';

/** Comment's own words, in English. The app's `messages` and `t` still say them first. */
export const words = Object.freeze({
  "commentBy": "Comment by {name}",
  "commentHidden": "Only you can see this. The creator hid it.",
  "likeComment": "Like {name}’s comment",
  "likeOwnComment": "Like this comment",
  "unlikeComment": "Unlike this comment",
  "commentMore": "More for {name}’s comment",
  "readMore": "Read more",
  "posting": "Posting…",
  "postFailed": "Couldn’t post it."
} satisfies SakugaMessages);
