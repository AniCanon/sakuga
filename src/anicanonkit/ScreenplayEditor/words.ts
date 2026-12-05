import type { SakugaMessages } from '../../internal/words';

/** ScreenplayEditor's own words, in English. The app's `messages` and `t` still say them first. */
export const words = Object.freeze({
  "blockSlug": "Scene heading",
  "blockAction": "Action",
  "blockCue": "Character",
  "blockParen": "Parenthetical",
  "blockDialogue": "Dialogue",
  "blockTransition": "Transition",
  "screenplayHelp": "Enter starts the next block, Shift and Enter a new line in it, Tab changes its kind, @ and # name the cast and places. Escape, then Tab, leaves the script.",
  "blockNow": "{kind}",
  "screenplayScript": "Script",
  "screenplayKeys": "Enter: {next} · Tab: change what this block is · Shift Enter: a new line · @ someone · # a place",
  "screenplayKeysPlain": "An empty line between blocks · ## starts a scene · a name with a colon, or in capitals, has what they say under it · @ someone · # a place",
  "plainUnknownName": "{name} isn’t one of the characters, so it stays plain words. Pick from the @ list to name someone.",
  "plainTold": "Told at the same time as another scene · change it from the scene’s menu",
  "plainScene": "Scene {n}",
  "plainSceneOpened": "New scene",
  "proseDistricts": "Districts",
  "proseBackdrops": "Backdrops",
  "proseKeys": "Type @ for cast or # for places. Up and down choose, Enter puts it in, Escape closes the list."
} satisfies SakugaMessages);
