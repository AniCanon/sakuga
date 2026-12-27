export type Theme = 'light' | 'dark';

/** A theme, or `system`: whichever of the two the device is set to, now and as it changes. */
export type ThemeChoice = Theme | 'system';

/* View transitions are newer than TypeScript 5.5's DOM types */
type ViewTransitionDocument = Document & { startViewTransition?: (update: () => void) => { finished: Promise<void> } };

export const THEME_KEY = 'sakuga-theme';

const DEVICE_LIGHT = '(prefers-color-scheme: light)';

const deviceQuery = () => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(DEVICE_LIGHT) : null);

/* What the device is set to; dark where it can't be asked, as on a server */
export function deviceTheme(): Theme {
  return deviceQuery()?.matches ? 'light' : 'dark';
}

/* Hears the device change its theme, until the undo it returns is called */
export function followDevice(heard: (theme: Theme) => void): () => void {
  const query = deviceQuery();
  if (!query) return () => {};
  const changed = () => heard(query.matches ? 'light' : 'dark');
  query.addEventListener('change', changed);
  return () => query.removeEventListener('change', changed);
}

/* A stored value as a choice; anything else, or nothing, is no choice */
export function choiceOf(v: string | null): ThemeChoice | null {
  return v === 'light' || v === 'dark' || v === 'system' ? v : null;
}

/* The choice a person made, read before the attribute is restored, so the first render already knows it */
export function storedChoice(): ThemeChoice | null {
  try {
    return choiceOf(localStorage.getItem(THEME_KEY));
  } catch {
    return null;
  }
}

/* What the page carries for a choice, or for the app's default when there is none. No attribute is Sakuga's own default, dark. */
function attributeFor(choice: ThemeChoice | null, fallback: ThemeChoice): Theme | null {
  const v = choice ?? (fallback === 'dark' ? null : fallback);
  return v === 'system' ? deviceTheme() : v;
}

export function applyTheme(choice: ThemeChoice | null, fallback: ThemeChoice): void {
  const root = document.documentElement, v = attributeFor(choice, fallback);
  if (v) root.setAttribute('data-theme', v);
  else root.removeAttribute('data-theme');
}

/* The new theme fades in over the old; under reduced motion, without view transitions, or when nothing changes, it switches at
   once. A person's choice is kept, and every open tab follows it (<Sakuga> listens). `null` clears it, back to the app's default. */
export function setTheme(v: ThemeChoice | null, fallback: ThemeChoice): void {
  try {
    if (v) localStorage.setItem(THEME_KEY, v);
    else localStorage.removeItem(THEME_KEY);
  } catch {
    /* Storage blocked: the theme still changes for this page */
  }
  const doc = document as ViewTransitionDocument, root = doc.documentElement, next = attributeFor(v, fallback);
  const still = !doc.startViewTransition || root.getAttribute('data-theme') === next
    || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (still) { applyTheme(v, fallback); return; }
  root.classList.add('sk-is-theming');
  const t = doc.startViewTransition!(() => applyTheme(v, fallback));
  const done = () => root.classList.remove('sk-is-theming');
  t.finished.then(done, done);
}

export function getTheme(): Theme {
  return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
}
