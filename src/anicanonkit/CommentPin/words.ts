import type { SakugaMessages } from '../../internal/words';

/** CommentPin's own words, in English. The app's `messages` and `t` still say them first. */
export const words = Object.freeze({
  "commentFrom": "Comment from {name}",
  "commentReplies": {
    "one": "{count} reply",
    "other": "{count} replies"
  },
  "commentThread": "Comments",
  "resolve": "Resolve"
} satisfies SakugaMessages);
