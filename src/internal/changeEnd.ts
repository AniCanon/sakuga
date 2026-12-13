import { useRef } from 'react';

/** Tells one whole change (a drag, a held key, words typed) from its steps, so an app saves and undoes it once: `step` notes each
 *  new value, `finish` hands over the last one, unless the change came back to where it began. */
export function useChangeEnd<V>(onEnd: ((value: V) => void) | undefined) {
  const change = useRef<{ from: V; to: V } | null>(null);
  return {
    step(from: V, to: V) { change.current = { from: change.current ? change.current.from : from, to }; },
    finish() {
      const c = change.current;
      change.current = null;
      if (c && c.to !== c.from) onEnd?.(c.to);
    },
  };
}
