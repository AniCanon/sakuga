import type { SakugaMessages } from '../../internal/words';

/** VideoPlayer's own words, in English. The app's `messages` and `t` still say them first. */
export const words = Object.freeze({
  "playAgain": "Play {name} again",
  "videoEnded": "{name} has ended",
  "videoNamed": "{name}, video",
  "seekIn": "Seek in {name}",
  "loadingItem": "Loading {name}",
  "backSeconds": "Back {count} seconds",
  "forwardSeconds": "Forward {count} seconds",
  "audioAndSubtitles": "Audio and subtitles",
  "audioTrack": "Audio",
  "subtitlesTrack": "Subtitles",
  "chapterNamed": "Chapter: {name}",
  "videoFailed": "The video didn’t load."
} satisfies SakugaMessages);
