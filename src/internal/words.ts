/* Words: every word Sakuga says itself, by key, with its English (README · Words). An app gives its own words for its locale with
   <Sakuga locale messages>. A message is a string with {placeholders}, a { one, other } pair chosen by the locale's plural rules on
   {count}, or a function of its values. Numbers in a message, dates and plurals follow the locale; a key the app leaves out keeps its
   English, with English plural rules. A prop's own words win. Generated from Sakuga's bundle.js WORDS: change the bundle, not this. */
import { createContext, useContext, useMemo } from 'react';

/** A message (README · Words): words with {placeholders}; a pair chosen by the locale's plural rules on {count}; or a function of its values. */
export type SakugaMessage = string | {
  /** The form for zero, where the language has one. */
  zero?: string;
  /** The form for one. */
  one?: string;
  /** The form for two, where the language has one. */
  two?: string;
  /** The form for a few, where the language has one. */
  few?: string;
  /** The form for many, where the language has one. */
  many?: string;
  /** The form for every other count; required. */
  other: string;
} | ((values: Record<string, string | number>) => string);
/** Every word Sakuga says itself, by key, with its English default. Give the keys a locale needs; the rest keep their English. A component's own label prop still wins. */
export interface SakugaMessages {
  /** "Close" · Dialog and FlowHeader close buttons */ close?: SakugaMessage;
  /** "Who must stay in view" · FocusPoint */ focusPoint?: SakugaMessage;
  /** "{x}% across, {y}% down" · FocusPoint */ focusAt?: SakugaMessage;
  /** "Drag the point, or use the arrow keys; Shift moves it further." · FocusPoint */ focusKeys?: SakugaMessage;
  /** "Back" · FlowFooter back */ back?: SakugaMessage;
  /** "Done" · Sheet done button */ done?: SakugaMessage;
  /** "Search" · TopNav, Picker and SearchField */ search?: SakugaMessage;
  /** "Create" · TopNav and TabBar create */ create?: SakugaMessage;
  /** "Remove {name}" · Chip and TagList remove buttons */ removeItem?: SakugaMessage;
  /** "Add back {name}" · TagList add-back buttons */ restoreItem?: SakugaMessage;
  /** "{name} removed" · TagList, said when a tag is removed */ itemRemoved?: SakugaMessage;
  /** "{name} added back" · TagList, said when a tag comes back */ itemRestored?: SakugaMessage;
  /** "Loading" · Loader */ loading?: SakugaMessage;
  /** "selected" · a selected Panel or Thumb, said after its name */ selected?: SakugaMessage;
  /** "waiting for you" · MediaCard and ListRow with attention */ waitingForYou?: SakugaMessage;
  /** "optional" · after an optional field’s label */ optional?: SakugaMessage;
  /** "Drawing" · Thumb */ drawing?: SakugaMessage;
  /** "rejected" · Thumb */ rejected?: SakugaMessage;
  /** "Your account" · TopNav and SideNav account button, without a name */ account?: SakugaMessage;
  /** "Your account, {name}" · TopNav and SideNav account button */ accountOf?: SakugaMessage;
  /** "Page {n}" · Pagination page buttons */ pageNumber?: SakugaMessage;
  /** "Page {n} of {total}" · Pagination count */ pageOf?: SakugaMessage;
  /** "Continue with Apple" · ProviderButton */ continueWithApple?: SakugaMessage;
  /** "Continue with Google" · ProviderButton */ continueWithGoogle?: SakugaMessage;
  /** "Close search" · TopNav */ closeSearch?: SakugaMessage;
  /** "Main" · TopNav links */ mainNav?: SakugaMessage;
  /** "Tabs" · TabBar */ tabsNav?: SakugaMessage;
  /** "Sections" · SideNav */ sections?: SakugaMessage;
  /** "{label} navigation" · SideNav links */ sectionsNav?: SakugaMessage;
  /** "Show icons only" · SideNav fold button */ collapseMenu?: SakugaMessage;
  /** "Show the full menu" · SideNav fold button, folded */ expandMenu?: SakugaMessage;
  /** "Series" · SideNav switcher */ series?: SakugaMessage;
  /** "{prefix}: {name}. Switch" · SideNav switcher */ switchSeries?: SakugaMessage;
  /** "Previous page" · Pagination */ previousPage?: SakugaMessage;
  /** "Next page" · Pagination */ nextPage?: SakugaMessage;
  /** "Pages" · Pagination */ pages?: SakugaMessage;
  /** "{from}–{to} of {total}" · Pagination count with a total */ rangeOf?: SakugaMessage;
  /** "{from}–{to} of {total} {noun}" · Pagination count with a total and a noun */ rangeOfNoun?: SakugaMessage;
  /** "Steps" · Stepper */ steps?: SakugaMessage;
  /** "Step {n} of {total}: {name}" · Stepper bar, said */ stepOf?: SakugaMessage;
  /** "Step {n} of {total} · {name}" · Stepper bar, shown */ stepShown?: SakugaMessage;
  /** "Done:" · Stepper, before a done step’s name */ stepDone?: SakugaMessage;
  /** "Read" · MediaCard progress, a manga */ read?: SakugaMessage;
  /** "read {percent}%" · MediaCard progress said, a manga */ readPercent?: SakugaMessage;
  /** "Watched" · MediaCard progress */ watched?: SakugaMessage;
  /** "watched {percent}%" · MediaCard progress, said */ watchedPercent?: SakugaMessage;
  /** "No cover yet" · MediaCard with no image, in its well */ noCoverYet?: SakugaMessage;
  /** "No picture yet" · MediaCard with no image */ cardNoPicture?: SakugaMessage;
  /** "No poster yet" · MediaCard, a series with no poster or logo */ noPosterYet?: SakugaMessage;
  /** "Preview of {name}" · MediaCard preview, said */ previewOf?: SakugaMessage;
  /** "Back" · Shelf */ shelfBack?: SakugaMessage;
  /** "More" · Shelf */ shelfMore?: SakugaMessage;
  /** "Slides" · SlideBars group */ slides?: SakugaMessage;
  /** "Show {name}" · SlideBars bar */ showSlide?: SakugaMessage;
  /** "Pause slideshow" · SlideBars */ pauseSlides?: SakugaMessage;
  /** "Play slideshow" · SlideBars */ playSlides?: SakugaMessage;
  /** "not in the story at this point" · CastAvatar muted */ notInStory?: SakugaMessage;
  /** one: "{count} second" · other: "{count} seconds" · a time said aloud */ seconds?: SakugaMessage;
  /** one: "{count} minute" · other: "{count} minutes" · a time said aloud */ minutes?: SakugaMessage;
  /** "{minutes} {seconds}" · a time said aloud: "1 minute 5 seconds" */ minutesSeconds?: SakugaMessage;
  /** "Comment by {name}" · Comment, said */ commentBy?: SakugaMessage;
  /** "Like {name}’s comment" · Comment */ likeComment?: SakugaMessage;
  /** "Like this comment" · Comment, on your own */ likeOwnComment?: SakugaMessage;
  /** "More for {name}’s comment" · Comment */ commentMore?: SakugaMessage;
  /** "Read more" · Comment */ readMore?: SakugaMessage;
  /** "Posting…" · Comment pending */ posting?: SakugaMessage;
  /** "Couldn’t post it." · Comment failed */ postFailed?: SakugaMessage;
  /** "Try again" · core: Comment failed, VideoPlayer failed */ tryAgain?: SakugaMessage;
  /** "The video didn’t load." · VideoPlayer failed */ videoFailed?: SakugaMessage;
  /** "Only you can see this. The creator hid it." · Comment hidden */ commentHidden?: SakugaMessage;
  /** "Add a comment" · CommentField */ addComment?: SakugaMessage;
  /** "Post" · CommentField */ post?: SakugaMessage;
  /** "Sign in to comment" · CommentField signed out */ signInToComment?: SakugaMessage;
  /** "Sign in" · CommentField signed out */ signIn?: SakugaMessage;
  /** "Cancel" · CommentField */ cancel?: SakugaMessage;
  /** "{value} of {total}" · Scrubber and Waveform position */ timeOf?: SakugaMessage;
  /** "Seek" · Scrubber */ seek?: SakugaMessage;
  /** "Position" · Waveform */ position?: SakugaMessage;
  /** "Play {name}" · AudioPlayer */ play?: SakugaMessage;
  /** "Pause {name}" · AudioPlayer */ pause?: SakugaMessage;
  /** "Position in {name}" · AudioPlayer */ positionIn?: SakugaMessage;
  /** "audio" · AudioPlayer, without a label */ audio?: SakugaMessage;
  /** "Mute {name}" · VolumeControl */ mute?: SakugaMessage;
  /** "Muted" · VolumeControl */ muted?: SakugaMessage;
  /** "About {label}" · FieldHelp */ aboutField?: SakugaMessage;
  /** "About this field" · FieldHelp, without a label */ aboutThisField?: SakugaMessage;
  /** "Got it" · FieldHelp with examples, its done button */ gotIt?: SakugaMessage;
  /** "Choose" · Select, without a placeholder */ choose?: SakugaMessage;
  /** "Dismiss" · Toast */ dismiss?: SakugaMessage;
  /** "Options" · Picker */ options?: SakugaMessage;
  /** "out of reach" · a dimmed Picker option */ outOfReach?: SakugaMessage;
  /** "Searching" · SearchField, busy */ searching?: SakugaMessage;
  /** "Nothing matches" · SearchField, no results */ nothingMatches?: SakugaMessage;
  /** one: "{count} result" · other: "{count} results" · SearchField */ results?: SakugaMessage;
  /** "{label} results" · SearchField list */ searchResults?: SakugaMessage;
  /** "Clear search" · SearchField */ clearSearch?: SakugaMessage;
  /** "Selection" · FloatingToolbar */ selection?: SakugaMessage;
  /** "Select {name}" · ListRow checkbox */ selectItem?: SakugaMessage;
  /** "Less {name}" · NumberField */ less?: SakugaMessage;
  /** "More {name}" · NumberField */ more?: SakugaMessage;
  /** "Saturation and brightness" · ColorPicker */ saturationBrightness?: SakugaMessage;
  /** "Saturation {s}%, brightness {v}%" · ColorPicker */ saturationValue?: SakugaMessage;
  /** "Hue" · ColorPicker */ hue?: SakugaMessage;
  /** "Hue {h}°" · ColorPicker */ hueValue?: SakugaMessage;
  /** "Colours in use" · ColorPicker presets */ coloursInUse?: SakugaMessage;
  /** "From the picture" · ColorPicker picture colours */ fromThePicture?: SakugaMessage;
  /** "Day" · DateField, lists */ day?: SakugaMessage;
  /** "Month" · DateField, lists */ month?: SakugaMessage;
  /** "Year" · DateField, lists */ year?: SakugaMessage;
  /** "{name}, not chosen" · DateField, lists, a day or month let go */ notChosen?: SakugaMessage;
  /** "{count} likes" · Comment without onLike, read by a screen reader */ likesCount?: SakugaMessage;
  /** "Previous month" · DateField */ previousMonth?: SakugaMessage;
  /** "Next month" · DateField */ nextMonth?: SakugaMessage;
  /** "Presets" · DateField */ presets?: SakugaMessage;
  /** "Zoom in" · Cropper */ zoomIn?: SakugaMessage;
  /** "None" · an empty choice */ none?: SakugaMessage;
  /** "Inferred" · ProposalCard */ inferred?: SakugaMessage;
  /** "Clear selection" · FloatingToolbar */ clearSelection?: SakugaMessage;
  /** "{label}, working" · Button and ProviderButton, while busy without busyLabel */ busyItem?: SakugaMessage;
  /** "Jump to the latest" · SidePanel scrolled back */ jumpToLatest?: SakugaMessage;
  /** "{list} and {last}" · a list of names or sources: "Aiko, Ren and Mei" */ listAnd?: SakugaMessage;
  /** "Back to {name}" · a way back, named */ backTo?: SakugaMessage;
  /** "Views" · PageHeader */ views?: SakugaMessage;
  /** "failed" · Stages */ failed?: SakugaMessage;
  /** "Ready" · Readiness */ ready?: SakugaMessage;
  /** "Play {name} again" · VideoPlayer, ended */ playAgain?: SakugaMessage;
  /** "{name} has ended" · VideoPlayer, its end screen */ videoEnded?: SakugaMessage;
  /** "{name}, video" · VideoPlayer */ videoNamed?: SakugaMessage;
  /** "Seek in {name}" · VideoPlayer */ seekIn?: SakugaMessage;
  /** "Full screen" · VideoPlayer */ fullScreen?: SakugaMessage;
  /** "Loading {name}" · VideoPlayer, waiting for frames */ loadingItem?: SakugaMessage;
  /** one: "{count} more" · other: "{count} more" · Contents, the sections past its limit */ moreCount?: SakugaMessage;
  /** "More" · TopNav, the links that don't fit */ navMore?: SakugaMessage;
  /** "Back {count} seconds" · VideoPlayer step */ backSeconds?: SakugaMessage;
  /** "Forward {count} seconds" · VideoPlayer step */ forwardSeconds?: SakugaMessage;
  /** "Captions" · VideoPlayer captions */ captions?: SakugaMessage;
  /** "Audio and subtitles" · VideoPlayer tracks */ audioAndSubtitles?: SakugaMessage;
  /** "Audio" · VideoPlayer tracks, the audio group */ audioTrack?: SakugaMessage;
  /** "Subtitles" · VideoPlayer tracks, the subtitles group */ subtitlesTrack?: SakugaMessage;
  /** "Chapter: {name}" · VideoPlayer chapters */ chapterNamed?: SakugaMessage;
  /** "More for {name}" · MediaCard ⋯ */ moreFor?: SakugaMessage;
  /** "the picture" · DropZone remove, without a title */ thePicture?: SakugaMessage;
  /** "Crop" · Cropper, named without a label */ crop?: SakugaMessage;
  /** "crop" · Cropper, what a screen reader calls the stage */ cropRole?: SakugaMessage;
  /** "Zoom" · Cropper slider */ zoom?: SakugaMessage;
  /** "Zoom out" · Cropper */ zoomOut?: SakugaMessage;
  /** "Drag to move · scroll or pinch to zoom" · Cropper */ cropHint?: SakugaMessage;
  /** "Drag to move" · Cropper at a fixed size */ cropHintFixed?: SakugaMessage;
  /** "zoom {times} times" · Cropper, said when a move ends */ cropZoom?: SakugaMessage;
  /** "{region}, zoom {times} times" · Cropper, said when a move ends near a region */ cropRegionZoom?: SakugaMessage;
  /** "Move {name}, {n} of {total}" · List onReorder, a row's grip */ moveRow?: SakugaMessage;
  /** "{name} moved to {n} of {total}" · List onReorder */ rowMoved?: SakugaMessage;
  /** "Up and Down, or Alt with Up and Down, move it a place; drag the handle to move it further" · List onReorder */ rowMoveHelp?: SakugaMessage;
}

export type WordKey = keyof SakugaMessages;

/** The app's own translator, an i18n library's `t`: called with Sakuga's key and its values, numbers already formatted in the locale
 *  except `count`, which stays a number for the library's plural rules. Returning nothing, or the key itself, keeps Sakuga's word. */
export type SakugaTranslate = (key: WordKey, values: Record<string, string | number>) => string | null | undefined;

/** The core's words in English: the ones more than one part says. Each component brings its own (its `words.ts`), so a page carries
 *  only the words of the parts it uses; `messages` (allWords) is every one, for an app that translates them. */
export const core: Readonly<SakugaMessages> = Object.freeze({"pageNumber": "Page {n}", "busyItem": "{label}, working", "cardNoPicture": "No picture yet", "pageOf": "Page {n} of {total}", "previousPage": "Previous page", "nextPage": "Next page", "pages": "Pages", "fullScreen": "Full screen", "captions": "Captions", "close": "Close", "back": "Back", "done": "Done", "search": "Search", "create": "Create", "removeItem": "Remove {name}", "loading": "Loading", "selected": "selected", "waitingForYou": "waiting for you", "optional": "optional", "drawing": "Drawing", "rejected": "rejected", "account": "Your account", "accountOf": "Your account, {name}", "steps": "Steps", "seconds": {"one": "{count} second", "other": "{count} seconds"}, "minutes": {"one": "{count} minute", "other": "{count} minutes"}, "minutesSeconds": "{minutes} {seconds}", "timeOf": "{value} of {total}", "seek": "Seek", "play": "Play {name}", "pause": "Pause {name}", "audio": "audio", "mute": "Mute {name}", "muted": "Muted", "choose": "Choose", "options": "Options", "more": "More {name}", "zoomIn": "Zoom in", "none": "None", "inferred": "Inferred", "listAnd": "{list} and {last}", "backTo": "Back to {name}", "views": "Views", "failed": "failed", "ready": "Ready", "zoomOut": "Zoom out", "outOfReach": "out of reach", "tryAgain": "Try again"} as SakugaMessages);

/** Words for a locale: tx(key, values) says one; tx.num formats a number and tx.list joins names, in the locale. */
export interface Words {
  (key: WordKey, values?: Record<string, string | number | null | undefined>): string;
  locale: string;
  num: (n: number) => string;
  list: (names: (string | null | undefined | false)[]) => string;
}

const plural = (l: string) => { try { return new Intl.PluralRules(l); } catch { return new Intl.PluralRules('en'); } };

/** A component's own words in English, the defaults its keys fall back to before the core's. */
export type OwnWords = Readonly<SakugaMessages>;

interface Made { locale: string; own?: SakugaMessages | null; translate?: SakugaTranslate | null; defaults?: OwnWords | null }
const madeOf = new WeakMap<Words, Made>();

export function wordsOf(locale: string, own?: SakugaMessages | null, translate?: SakugaTranslate | null, defaults?: OwnWords | null): Words {
  const given = own || {}, defs = defaults || {}, mine = plural(locale), english = plural('en');
  let number: Intl.NumberFormat;
  try { number = new Intl.NumberFormat(locale); } catch { number = new Intl.NumberFormat('en'); }
  const tx = ((key, values) => {
    const v = values || {};
    if (translate) {
      const said = translate(key, Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x === undefined || x === null ? '' : typeof x === 'number' && k !== 'count' ? number.format(x) : x])));
      if (said && said !== key) return String(said);
    }
    const has = given[key] !== undefined;
    let m: SakugaMessage | undefined = has ? given[key] : defs[key] !== undefined ? defs[key] : core[key];
    if (typeof m === 'function') return String(m(v as Record<string, string | number>));
    if (m && typeof m === 'object') {
      const n = Number(v.count), forms = m as Record<string, string | undefined>;
      m = forms[(has ? mine : english).select(isFinite(n) ? n : 0)] || forms.other;
    }
    if (m === undefined) return key;
    return String(m).replace(/\{(\w+)\}/g, (_all, k: string) => { const x = v[k]; return x === undefined || x === null ? '' : typeof x === 'number' ? number.format(x) : String(x); });
  }) as Words;
  tx.locale = locale;
  tx.num = (n) => number.format(n);
  tx.list = (names) => {
    const xs = names.filter(Boolean).map(String);
    return xs.length > 1 ? tx('listAnd', { list: xs.slice(0, -1).join(', '), last: xs[xs.length - 1] }) : xs[0] || '';
  };
  madeOf.set(tx, { locale, own, translate, defaults });
  return tx;
}

export const WordsContext = createContext<Words | null>(null);

let fallback: Words | null = null;
const pageLocale = () => (typeof document !== 'undefined' && document.documentElement.lang) || 'en';

/* A component's words: <Sakuga locale messages>, else the page's <html lang> in English. `own` is the component's own words
   (its words.ts), said after the app's and before the core's. */
export function useWords(own?: OwnWords): Words {
  const base = useContext(WordsContext) || fallback || (fallback = wordsOf(pageLocale(), null));
  return useMemo(() => {
    if (!own) return base;
    const made = madeOf.get(base);
    return made ? wordsOf(made.locale, made.own, made.translate, own) : base;
  }, [base, own]);
}
