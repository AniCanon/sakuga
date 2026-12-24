import type { SakugaMessages } from '../../internal/words';

/** DateField's own words, in English. The app's `messages` and `t` still say them first. */
export const words = Object.freeze({
  "day": "Day",
  "month": "Month",
  "year": "Year",
  "notChosen": "{name}, not chosen",
  "previousMonth": "Previous month",
  "nextMonth": "Next month",
  "presets": "Presets"
} satisfies SakugaMessages);
