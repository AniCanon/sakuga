import { useEffect, useRef, useState } from 'react';
import { announce } from './live';

/* While busy a button (Button, ProviderButton) keeps its fill and its place in the tab order but takes no press, so a second
   press can't send the action twice. Nothing changes for the first --button-busy-delay, so a quick answer never flickers; after
   it the loader takes the icon's place (the mark's, on ProviderButton), busyLabel the words', and the button never narrows. A
   screen reader hears busyLabel once, and doneLabel when it ends; a wait shorter than the delay says nothing. */
export function useBusy(busy: boolean, ref: { current: HTMLElement | null }, words: string, done?: string) {
  const [shown, setShown] = useState(false);
  const width = useRef(0), was = useRef(false), said = useRef({ words, done });
  /* the words as they are when the timer fires, not when it was set */
  said.current = { words, done };
  useEffect(() => {
    if (!busy) {
      if (was.current && said.current.done) announce(said.current.done);
      was.current = false;
      setShown(false);
      return undefined;
    }
    const el = ref.current;
    const ms = parseFloat(el ? getComputedStyle(el).getPropertyValue('--button-busy-delay') : '') || 0;
    width.current = el ? el.getBoundingClientRect().width : 0;
    const t = setTimeout(() => {
      was.current = true;
      setShown(true);
      if (said.current.words) announce(said.current.words);
    }, ms);
    return () => clearTimeout(t);
  }, [busy]);
  return { shown: busy && shown, width: width.current };
}
