import type { SakugaMessages } from '../../internal/words';

/** FocusPoint's own words, in English. The app's `messages` and `t` still say them first. */
export const words = Object.freeze({
  "focusPoint": "Who must stay in view",
  "focusAt": "{x}% across, {y}% down",
  "focusKeys": "Drag the point, or use the arrow keys; Shift moves it further."
} satisfies SakugaMessages);
