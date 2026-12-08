import type { SakugaMessages } from '../../internal/words';

/** PageWall's own words, in English. The app's `messages` and `t` still say them first. */
export const words = Object.freeze({
  "wallLaidOut": "Laid out",
  "wallDrawn": "Drawn",
  "wallLettered": "Lettered",
  "wallProofed": "Proofed",
  "wallNotStarted": "Not laid out",
  "wholeIssue": "The whole issue",
  "pageMovedTo": "{name} moved to place {place} of {count}",
  "pageMoveHint": "Alt and an arrow key move it"
} satisfies SakugaMessages);
