import type { SakugaMessages } from '../../internal/words';

/** MangaReader's own words, in English. The app's `messages` and `t` still say them first. */
export const words = Object.freeze({
  "readerNamed": "{name}, reader",
  "readerEnd": "The end",
  "pageFailed": "This page didn’t load.",
  "closeReader": "Close reader",
  "readingDirection": "Reading direction",
  "leftToRight": "Left to right",
  "rightToLeft": "Right to left",
  "pagesOfTotal": "Pages {from}–{to} of {total}",
  "coverOfTotal": {
    "one": "Cover · {count} page",
    "other": "Cover · {count} pages"
  },
  "coverPage": "Cover",
  "goToPage": "Go to {name}",
  "readNext": "Read next",
  "readingOptions": "Reading options",
  "readerPage": "Page",
  "pageOfShort": "{page} of {total}",
  "pagesRange": "Pages {from}–{to}",
  "readerPages": "Pages",
  "twoPages": "Two pages",
  "onePage": "One page",
  "pageSize": "Page size",
  "wholePage": "Whole page",
  "fillWidth": "Fill the width",
  "zoomLevel": "{n}×",
  "zoomedIn": "Zoomed in {n}×",
  "zoomedOut": "Whole page",
  "showReaderControls": "Show reader controls",
  "hideReaderControls": "Hide reader controls",
  "playPanel": "Play this panel",
  "pausePanel": "Pause this panel",
  "soundOn": "Turn the sound on",
  "soundOff": "Turn the sound off",
  "playPanelFull": "Play this panel full screen",
  "playFullScreen": "Play full screen",
  "panelFull": "{name}, full screen"
} satisfies SakugaMessages);
