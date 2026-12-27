import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import { liveRegion } from '../internal/live';
import { LoaderContext, type SakugaLoader } from '../internal/loader';
import { MarkContext, type SakugaMark } from '../internal/mark';
import { WordsContext, wordsOf, type SakugaMessages, type SakugaTranslate } from '../internal/words';
import { setIconRatios, setIconSprite, type IconRatios } from './Icon/sprite';
import { install } from './install';
import { THEME_KEY, applyTheme, choiceOf, deviceTheme, followDevice, setTheme as switchTheme, storedChoice, type Theme, type ThemeChoice } from './theme';

export interface SakugaProps {
  /** The icon sprite's URL on the app's own origin, `import icons from '@anicanon/sakuga/icons?url'`. An empty string points
   *  each icon at an id in the page, for a page that inlines the sprite. */
  icons: string;
  /** The shapes of the app's own icons that are far from square, by name, as CSS aspect-ratios ({ rocket: '40 / 100' }). */
  iconRatios?: IconRatios;
  /** The app's locale, a BCP 47 tag ('en', 'pt-BR'): plurals, numbers, dates and lists follow it. The page's <html lang> when left out. */
  locale?: string;
  /** The app's words for its locale, by key (README · Words); a key left out keeps its English. Changing either re-renders. */
  messages?: SakugaMessages;
  /** The app's own translator, for an app whose words live in an i18n library: `t` from react-i18next's `useTranslation('sakuga')`.
   *  It is asked first; a key it doesn't have falls to `messages`, then the English. Changing it re-renders. */
  t?: SakugaTranslate;
  /** The loader every core part that waits draws (Button busy, DropZone busy, VideoPlayer loading, Thumb drawing), for an
   *  app with a loader of its own. Sakuga's own `Loader` when left out. */
  loader?: SakugaLoader;
  /** The mark an empty picture shows over its words (MediaCard with no image). Without
   *  one the well holds its words alone. */
  mark?: SakugaMark;
  /** The theme until a person chooses one, and after `setTheme(null)`: `dark` when left out, `light`, or `system` to follow the device. */
  defaultTheme?: ThemeChoice;
  /** The app. */
  children?: ReactNode;
}

export interface ThemeControl {
  /** The theme on screen, light or dark. */
  theme: Theme;
  /** What was chosen, for a control that offers System, Light and Dark: the person's choice, or `defaultTheme` until there is one. */
  choice: ThemeChoice;
  /** Fades to a theme and keeps the choice, in every open tab; `system` follows the device, `null` clears the choice and goes back to `defaultTheme`. */
  setTheme: (choice: ThemeChoice | null) => void;
}

const ThemeContext = createContext<ThemeControl | null>(null);

/* Sakuga around an app, once, at its root. Effects run children first, so what a child may need as it mounts is ready before
   it: the live region is made in the first render, before a Loader can speak, and the stored theme and sound choice are
   restored in a layout effect, before the first paint. Unmounting stops following other tabs and turns sound off. */
/**
 * Sakuga around an app, once, at its root: it sets the icon sprite, the locale and its words, the loader that core parts draw
 * while they wait, the mark an empty picture shows, and the theme, and gives every
 * component the page's one live region. @see docs/USING.md
 */
export function Sakuga({ icons, iconRatios, locale, messages, t, loader, mark, defaultTheme = 'dark', children }: SakugaProps) {
  setIconSprite(icons);
  setIconRatios(iconRatios);
  useState(liveRegion);
  const [chosen, setChosen] = useState<ThemeChoice | null>(storedChoice);
  const [device, setDevice] = useState<Theme>(deviceTheme);
  const choice = chosen ?? defaultTheme;
  const theme = choice === 'system' ? device : choice;
  useLayoutEffect(install, []);
  /* `chosen` is left out of what re-runs this: setTheme has already put its own choice on the page, inside the fade */
  useLayoutEffect(() => {
    applyTheme(chosen, defaultTheme);
    function follow(e: StorageEvent) {
      /* No key: the other tab cleared everything it had stored */
      if (e.key !== THEME_KEY && e.key !== null) return;
      const next = choiceOf(e.newValue);
      applyTheme(next, defaultTheme);
      setChosen(next);
    }
    window.addEventListener('storage', follow);
    return () => window.removeEventListener('storage', follow);
  }, [defaultTheme]);
  useLayoutEffect(() => followDevice((next) => {
    setDevice(next);
    if (choice === 'system') applyTheme(choice, defaultTheme);
  }), [choice, defaultTheme]);
  const setTheme = useCallback((next: ThemeChoice | null) => {
    switchTheme(next, defaultTheme);
    setChosen(next);
  }, [defaultTheme]);
  const control = useMemo(() => ({ theme, choice, setTheme }), [theme, choice, setTheme]);
  const words = useMemo(() => wordsOf(locale || (typeof document !== 'undefined' && document.documentElement.lang) || 'en', messages, t), [locale, messages, t]);
  return <ThemeContext.Provider value={control}><WordsContext.Provider value={words}><LoaderContext.Provider value={loader ?? null}><MarkContext.Provider value={mark ?? null}>{children}</MarkContext.Provider></LoaderContext.Provider></WordsContext.Provider></ThemeContext.Provider>;
}

/* The theme, for a component that shows or switches it; it re-renders when the theme changes here or in another tab */
/** The theme, for a component that shows or switches it; it re-renders when the theme changes here or in another tab. */
export function useTheme(): ThemeControl {
  const control = useContext(ThemeContext);
  if (!control) throw new Error('useTheme() needs <Sakuga> around the app');
  return control;
}
