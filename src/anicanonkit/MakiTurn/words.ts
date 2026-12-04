import type { SakugaMessages } from '../../internal/words';

/** MakiTurn's own words, in English. The app's `messages` and `t` still say them first. */
export const words = Object.freeze({
  "makiWriting": "Maki is writing…",
  "replyUsed": "{amount} used",
  "makiFailed": "Maki couldn’t answer. Nothing was charged.",
  "makiStopped": "Stopped partway. Only what she wrote is charged."
} satisfies SakugaMessages);
