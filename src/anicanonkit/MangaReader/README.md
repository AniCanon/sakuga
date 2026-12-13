# MangaReader

MangaReader is an issue read by a viewer: page by page or spread by spread, in the issue's reading direction, on a dark surface in both themes.

## When to use

Use it for a published issue on its reading page, on a desk and on a phone.

- Not for the issue as the editor sees it, with its page turns: use `IssueStrip`.
- Not for one page at its trim in the editor: use `MangaPage`, which the reader draws each page with.
- Not for an episode: use `VideoPlayer`.

## How it works

- `pages` are the issue's pages, the cover first (`image`, `alt`; `thumb` for the strip). `total` is the number of pages after the cover. `page` and `onPage` drive it, or `defaultPage` starts it.
- **Spreads.** Where two pages fit (a desk, a phone on its side) the cover stands alone, then the pages pair into spreads as they were drawn, a flat spine between them. Upright on a phone, one page fills the frame.
- **Direction.** `defaultDirection` is the issue's own ("rtl" for a manga drawn right to left): it sets which page sits on the right, which way the arrows, the keys and a swipe turn, and the order of the strip. The viewer can change it (Left to right · Right to left) in the header, or in Reading options on a phone; `direction` with `onDirection` drives it instead.
- **Video panels.** A page's `panels` (`{ x, y, w, h }` in percent of the page, with `src`, `poster` and `alt`) play the way the creator published them. By default (`mode` "inline") a panel plays in place over the art, silent and looping. `autoplay` false waits for a press on the panel's play. `clip` is the panel's shape, points in percent of the panel, so a slanted or cut panel plays inside its own lines; its buttons stay in the panel's box, so a slant never cuts them off. `sound` gives the panel a sound button (it starts silent; the viewer turns it on); with `muted` false it starts with its sound on, and plays silent if the browser won't allow that, its button offering the sound. `unmute` false keeps the panel silent in place with no sound button, whatever `muted` says, since sound with no button to stop it is never right; full screen it still plays with sound. `loop` false plays it once and leaves it on its last frame. `mode` "both" adds a button that plays it full screen; "fullscreen" shows the still with "Play full screen", and it plays only there. Full screen, the panel plays over the reader in `VideoPlayer`, with sound, `fullSrc` when it has one, named "{alt}, full screen"; Close returns to the page, and the page's panels wait while it plays. A panel's buttons sit on strong media glass, so they read on busy or white art, with a press area of `size-target`. Under reduced motion every panel waits for a press.
- **A panel's buttons rest with the reader.** Sound, full screen and pause leave with the reader's controls and come back with them, so at rest they never sit over the page's words. One under the pointer or focused by keyboard stays. A panel that waits for a press keeps its play, or it reads as a still. On a desk the buttons step clear of the bars that lie over the page.
- **Words on a moving panel.** A page's `over` is a clear picture the page's size with what is drawn above its clips: balloons, captions, sound effects. It lies over the clips and under their buttons, and presses pass through it. A panel's `words` are the boxes those words fill, `{ x, y, w, h }` in percent of the panel, one for each, tails included. The play stands in the middle, or where the middle has words, in the first clear corner: bottom left, top right, top left, bottom right. An issue published without them plays as before.
- **The buttons leave a caption's corner.** Sound and full screen stand bottom right. With words there, they take the first clear corner inside the panel's shape: bottom left, top right, top left. Where words or the play take every other corner, they stay bottom right. The corner is chosen with room for the pause button and for the play, so pressing play never moves them, and on a left corner the pause joins on the inside. They keep that corner while the reader's controls come and go.
- **A page at its own shape.** A page's `ratio` is its height over its width, and the reader draws the page at it everywhere: open, failed to load, small in the strip, and a panel of it played full screen. Nothing is cropped and nothing shows beside it. Two facing pages stand at one height, each as wide as its own shape. Without `ratio`, a page has the manga page's shape.
- **The header**: close (back: see **Closing**), the series' `logo`, the `title` and `meta` ("Issue 1 · Aya Mori"), where the reader is ("Pages 1–2 of 15", said as it changes), `actions` (the reader's own: Like, Save, Share; on a phone they're in Reading options), the direction and full screen.
- **The desk gives the page the window.** The page is the whole window; the header and the turn buttons lie over it on solid bars and leave while you read (2.5 s still), and come back on a move of the pointer or a key. They never leave while focus is in them or Reading options is open. Reading options opens from the header as a popover: direction (Left to right · Right to left), Pages (One page · Two pages, the viewer's choice; `layout`) and Page size (Whole page · Fill the width, at most 1100 px a page; `fit`; up and down scroll a filled width).
- **Looking closer.** A double-click looks closer at that point (1.5×, 2×, 3×) and a double-click zoomed goes back to the whole page; + and − step, 0 is the whole page, and a trackpad pinch zooms at the pointer, up to 4× (`zoom`). A drag pans a zoomed page and never turns it. Turning a page leaves the zoom and goes to the page's top. A pill shows the level.
- The header's count is a plural on `count`: "Cover · 1 page", "Cover · 12 pages" (`coverOfTotal`).
- **The foot**: the pages strip (every page; the open spread selected, a press opens it) and Read next: `next` is the next issue in the series, never another series.
- **Phone.** Nothing sits over the art: the header and the foot take rows of their own and the page fits between them. A press in the middle hides them and the page takes the whole frame (press again to bring them back); a press at either side turns the page, and a swipe turns it too. The header is close, a capsule with the whole title and the page ("2 / 15"), and Reading options; the reader's own actions move into Reading options under the direction (`compactActions` for rows such as Like and My list, otherwise `actions` as they are). The strip shows the eight pages round the open one, the open one larger, in a capsule that wraps them, centred (an issue of two pages is a small capsule, not an empty bar). On the last page, Read next sits above the strip. On its side (or in a window too short for the desk's header), two pages show between the same header and a pager ("1–2 / 15", back, forward) at the foot's end. Both rows keep a gutter of `reader-compact-gutter`, or the safe area where it's wider.
- **The end.** `end` is the issue's end page, one more turn after the last page: what readers do when the story stops (like it, save it, share it, read the comments). Turning forward from the last page opens it, by key, turn button or swipe, and back returns to the last page. It is the reader's own dark page, at most `reader-end-width` across, and it scrolls on its own. On a phone a press there never turns the page or hides the controls, and a sideways swipe still goes back. The count says "The end", and no page in the strip is selected. On a phone Read next isn't drawn over the strip on the end page: the end page carries the next step itself, a "Next in" section with the next issue, or the day it comes out. The end can be given as `end` or, on a canvas, as `slot="end"`.
- A page that fails to load (`failed`, with `onRetry`) keeps its place and frame and says "This page didn’t load." with Try again; the pages around it read as normal.
- Keys: Left and Right turn the way the pages lie, Home and End go to the cover and the last page, F is full screen, + and − look closer and back, 0 is the whole page, Escape leaves the zoom first and then closes it.

### Differs from the design

- Read next's row stands in a `List` named "Read next": a `ListRow` is a list item, and outside a list a screen reader meets a list item with no list. As a list's only row it draws without the hairline under it.
- **Closing.** Close goes back to the page the reader was opened from, as the browser's Back does. Opened with nothing of AniCanon's behind it (a shared link, a new tab), it puts the issue's page in the reader's place in history rather than adding it after, so Back from there never opens the reader again. The same holds for Read next: the next issue replaces this one, it isn't stacked on it.
- A failed page's words and Try again sit over the page, beside its picture rather than inside it: a page is one picture to a screen reader, and a button inside a picture can't be reached.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `title` | `string` | required | The issue's title. |
| `meta` | `string` |  | "Issue 1 · Aya Mori". |
| `series` | `string` |  | The series' name: the logo's words. |
| `logo` | `string` |  | The series' logo. |
| `pages` | `ReaderPage[]` | required | The pages; page 0 is the cover. |
| `pages[].image` | `string` |  | The page's art. |
| `pages[].thumb` | `string` |  | A smaller picture for the pages strip; the art otherwise. |
| `pages[].ratio` | `number` |  | Its height over its width; the manga page's (2048 over 1448) otherwise. The reader draws it at this shape everywhere. |
| `pages[].alt` | `string` |  | Describes the page; "Page {n}" otherwise. |
| `pages[].panels` | `ReaderPanel[]` |  | Moving panels over the art, in percent of the page, each played the way it was published. |
| `pages[].panels[].x` | `number` | required | Its left edge, in percent of the page. |
| `pages[].panels[].y` | `number` | required | Its top edge, in percent of the page. |
| `pages[].panels[].w` | `number` | required | Its width, in percent of the page. |
| `pages[].panels[].h` | `number` | required | Its height, in percent of the page. |
| `pages[].panels[].src` | `string` | required | The video it plays in place. |
| `pages[].panels[].poster` | `string` |  | Its still: shown before it plays, and alone when it plays full screen only. |
| `pages[].panels[].alt` | `string` |  | Names the panel, here and full screen ("Page 2, panel 1"). |
| `pages[].panels[].clip` | `[number, number][]` |  | The panel's shape: points [x, y] in percent of the panel, for a slanted or cut panel. Left out, it plays as its box. |
| `pages[].panels[].sound` | `boolean` |  | It has sound: it plays silent, and the viewer can turn the sound on. Full screen it plays with sound. |
| `pages[].panels[].muted` | `boolean` |  | false: with `sound`, it starts with its sound on (silent still if the browser won't allow it). |
| `pages[].panels[].unmute` | `boolean` |  | false: with `sound`, it plays silent in place with no sound button, whatever `muted` says; full screen it has its sound. |
| `pages[].panels[].loop` | `boolean` |  | false: plays once and stays on its last frame. |
| `pages[].panels[].words` | `{ x: number; y: number; w: number; h: number }[]` |  | Where the panel has words: boxes in percent of the panel, one per balloon, caption or sound effect, tails included. Its buttons stand clear of them. |
| `pages[].panels[].mode` | `'inline' \| 'both' \| 'fullscreen'` |  | inline: plays in place (the default). both: in place, and full screen on a press. fullscreen: the still, and plays full screen only. |
| `pages[].panels[].autoplay` | `boolean` |  | false: waits for a press to play. Reduced motion waits too. |
| `pages[].panels[].fullSrc` | `string` |  | The full-screen video, when it differs from the inline one. |
| `pages[].over` | `string` |  | A clear picture the page's size with what is drawn above its clips: balloons, captions, sound effects. |
| `pages[].failed` | `object` |  | It didn't load: its frame keeps its place and says so, with Try again. |
| `pages[].failed.onRetry` | `() => void` |  |  |
| `total` | `number` |  | Pages in the issue, the number after the cover; the pages' count otherwise. |
| `page` | `number` |  | Drives the open page; with onPage. |
| `defaultPage` | `number` |  | The page it opens on. |
| `onPage` | `void` |  | Called with the page turned to. |
| `defaultDirection` | `'ltr' \| 'rtl'` |  | The issue's own direction, where the viewer starts. |
| `direction` | `'ltr' \| 'rtl'` |  | Drives the direction; with onDirection. |
| `onDirection` | `void` |  | Called with the direction chosen. |
| `end` | `ReactNode` |  | The issue's end, a page after the last that the reader turns onto: likes, My list, Share, Comments. It scrolls on its own; back returns to the last page. |
| `children` | `ReactNode` |  | Slot: `slot="end"`, the end page given as a child, as on a canvas. `end` wins when both are given. |
| `next` | `object` |  | The next issue in the series: Read next. |
| `next.title` | `string` | required |  |
| `next.meta` | `string` |  |  |
| `next.image` | `string` |  |  |
| `next.href` | `string` |  |  |
| `next.onClick` | `void` |  |  |
| `actions` | `ReactNode` |  | The reader's own actions (Like, Save, Share): in the header before the direction on a desk; in Reading options on a phone, unless compactActions. |
| `compactActions` | `ReactNode` |  | On a phone, what Reading options shows under the direction in place of `actions`: rows such as Like and My list. |
| `onClose` | `void` |  | Runs on close and on Escape. |
| `closeHref` | `string` |  | Where close goes: the issue's or the series' page. |
| `layout` | `'auto' \| 'one' \| 'two'` |  | One page or two. `auto`, the default, shows two where the window is wider than tall and the page size is the whole page. With onLayout it is the person's pick; `spread` is its forced form for a board. |
| `defaultLayout` | `'auto' \| 'one' \| 'two'` |  | The layout it opens with. |
| `onLayout` | `void` |  | Called with one page or two, picked in Reading options. |
| `fit` | `'page' \| 'width'` |  | On a desk: the whole page in the window's height, or the page filling the width (at most 1100 px a page) and scrolled down. |
| `defaultFit` | `'page' \| 'width'` |  | The page size it opens with. |
| `onFit` | `void` |  | Called with the page size picked in Reading options. |
| `zoom` | `ReaderZoom` |  | On a desk, how close the page is: scale 1 is the page size; x and y are the point in view, as fractions of the pages. Double-click, + and -, or a pinch change it. |
| `zoom.scale` | `number` | required |  |
| `zoom.x` | `number` | required |  |
| `zoom.y` | `number` | required |  |
| `onZoom` | `void` |  | Called as the zoom changes. |
| `compact` | `boolean` |  | Forces the phone form (a board); otherwise from its own size. |
| `spread` | `boolean` |  | Forces two pages (a board); otherwise from the layout and where a spread fits. |
| `chrome` | `boolean` |  | Forces the controls shown or hidden (a board). On a desk, false is the reader at rest, its controls gone. |
| `optionsOpen` | `boolean` |  | Draws Reading options open on a desk (a board). |
| `className` | `string` |  | Extra class on the root element. |
| `style` | `CSSProperties` |  | Inline style on the root element. |

## Example

```tsx
import { MangaReader } from '@anicanon/sakuga/anicanonkit';

export function IssueReader({ pages, onClose }: { pages: { image: string }[]; onClose: () => void }) {
  return (
    <MangaReader
      title="The Winter"
      meta="Issue 1 · Aya Mori"
      series="Bad Memories"
      pages={pages}
      total={pages.length - 1}
      defaultDirection="rtl"
      next={{ title: 'The Winter — Issue 2', meta: 'Bad Memories · 12 pages', href: '/bad-memories/issues/issue-2' }}
      onClose={onClose}
    />
  );
}
```

## Accessibility

The end page is a group named "The end", reached and left like a page, its arrival said through the live region. A region named "{title}, reader", taking the keys while focus is in it. The open page or pages are a group named for them, each picture named by its `alt`; the count is said through Sakuga's live region as it changes. Close, the turns ("Next page", "Previous page", named for the direction they go; at the first or last page they say they are unavailable and keep focus), the direction (a group of two pressed buttons), full screen and each strip thumbnail ("Go to page 3", the open one pressed) are buttons; the strip keeps the open page in view. On a phone, the middle of the page is a button that shows or hides the controls, and Reading options is a dialog. Video panels start silent unless the creator set one to start with its sound on, and never play sound in place without their sound button; their buttons are named "Turn the sound on" / "Turn the sound off" (pressed), "Play this panel", "Play this panel full screen" and "Play full screen", each with a 44px press area. Full screen is a dialog that takes focus and gives it back on close. Under reduced motion no panel plays until asked. The zoom is said once it settles, rounded to one decimal ("Zoomed in 2×", "Whole page"); Reading options is a dialog with its three groups labelled, and it opens on the current choice.

Used on: Web
Version: 1.8
