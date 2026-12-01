import { createContext, useContext, type ComponentType } from 'react';

/** The mark an empty picture shows over its words: drawn at `size`, hidden from screen readers. */
export type SakugaMark = ComponentType<{ size?: number | string }>;

/* The mark the app sets for an empty picture (MediaCard with no image), with <Sakuga mark>. Without one the well holds its
   words alone, so the core never draws a brand */
export const MarkContext = createContext<SakugaMark | null>(null);

/** The app's mark for an empty picture, or null for words alone. */
export function useMark(): SakugaMark | null {
  return useContext(MarkContext);
}
