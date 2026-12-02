import type { SakugaMessages } from '../../internal/words';

/** SlideBars' own words, in English. The app's `messages` and `t` still say them first. */
export const words = Object.freeze({
  "slides": "Slides",
  "showSlide": "Show {name}",
  "pauseSlides": "Pause slideshow",
  "playSlides": "Play slideshow"
} satisfies SakugaMessages);
