import type { SakugaMessages } from '../../internal/words';

/** MangaReader's own words, in English. The app's `messages` and `t` still say them first. */
export const words = Object.freeze({
  "readerNamed": "{name}, reader",
  "closeReader": "Close reader",
  "readingDirection": "Reading direction",
  "leftToRight": "Left to right",
  "rightToLeft": "Right to left",
  "pagesOfTotal": "Pages {from}–{to} of {total}",
  "coverOfTotal": "Cover · {total} pages",
  "coverPage": "Cover",
  "goToPage": "Go to {name}",
  "readNext": "Read next",
  "readingOptions": "Reading options",
  "turnSideways": "Turn your phone sideways to see two pages.",
  "showReaderControls": "Show reader controls",
  "hideReaderControls": "Hide reader controls",
  "playPanel": "Play this panel",
  "pausePanel": "Pause this panel",
  "pageNumber": "Page {n}",
  "pageOf": "Page {n} of {total}",
  "previousPage": "Previous page",
  "nextPage": "Next page",
  "pages": "Pages",
  "fullScreen": "Full screen"
} satisfies SakugaMessages);
