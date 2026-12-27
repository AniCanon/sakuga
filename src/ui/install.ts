import { installFullWords } from '../internal/fullWords';
import { liveRegion } from '../internal/live';
import { SOUND_KEY, soundSet } from './sound/sound';

/* What the bundle did on load, which <Sakuga> runs as it mounts: the stored sound choice is restored and followed
   across tabs, the live region is made before the first message, and a part that cuts its
   text shows its full words in a tip. Returns the undo.
   Internal: apps use <Sakuga>, which also restores and follows the theme. */
export function install(): () => void {
  try {
    soundSet(localStorage.getItem(SOUND_KEY) === 'on');
  } catch {
    /* Storage blocked: Sakuga's default, silent */
  }
  function follow(e: StorageEvent) {
    if (e.key === SOUND_KEY) soundSet(e.newValue === 'on');
  }
  window.addEventListener('storage', follow);
  const made = () => liveRegion();
  if (document.body) made();
  else document.addEventListener('DOMContentLoaded', made, { once: true });
  const fullWords = installFullWords();
  return () => {
    fullWords();
    window.removeEventListener('storage', follow);
    document.removeEventListener('DOMContentLoaded', made);
    soundSet(false);
  };
}
