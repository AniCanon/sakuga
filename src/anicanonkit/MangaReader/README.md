# MangaReader

MangaReader is an issue read by a viewer: page by page or spread by spread, in the issue's reading direction, on a dark surface in both themes.

## When to use

Use it for a published issue on its reading page, on a desk and on a phone.

- Not for the issue as the editor sees it, with its page turns: use `IssueStrip`.
- Not for one page at its trim in the editor: use `MangaPage`, which the reader draws each page with.
- Not for an episode: use `VideoPlayer`.

## How it works

- `pages` are the issue's pages, the cover first (`image`, `alt`, `thumb` for the row of pages). `total` is the number of pages after the cover. `page` and `onPage` drive it, or `defaultPage` starts it.
- **Every page keeps its own shape.** A 4:5, square, 9:16 or comic page is shown whole: never cropped, never set in a manga page's frame. Give `ratio`, its height over its width, on each page, or once on the reader for an issue whose pages share one shape. Without it the reader reads the shape from the picture, and the page takes its place once the picture has loaded.
- **Spreads.** Where the window is wider than tall (a desk, a phone on its side) the cover stands alone, then the pages pair as they were drawn, at one height, with only a hairline between them. Upright on a phone, one page at a time.
- **Direction.** `defaultDirection` is the issue's own ("rtl" for a manga drawn right to left): it sets which page sits on the right, which way the arrows, the keys and a swipe turn, the slider and the order of the row of pages. The viewer can change it in Reading options; `direction` with `onDirection` drives it instead.
- **One solid bar.** On a desk it lies under the pages: close, the series' `logo`, the `title` with the `series` (or `meta`) under it; the slider, the place ("23–24 of 60", "Cover", "The end") and Pages; then `actions`, Reading options and full screen. No glass and no blur. It leaves after 2.5 s still and comes back on a move of the pointer or a key. The pages keep its room, so they never move or change size. It stays while a key's focus is in it, while the slider is held, and while the row of pages or Reading options is open. Its icons name themselves on hover; give `actions` as plain icon buttons with `hint`.
- **The turns** are plain arrows beside the pages, in room of their own; over a page that fills the width they stand on a solid disc. The one that leads nowhere isn't drawn.
- **Finding a page.** Pages, or a drag of the slider, grows the bar up into a row of pages: the open one in the middle and larger, facing pages together, each its own shape, the cover alone and the end last, in the reading direction. The slider and the row are one thing in two sizes and move together. Letting go opens the page in the middle, and only then; pressing a page opens it and puts the row away. The row can also be dragged, flicked or scrolled. A small mark on the slider keeps the page you came from. A press on the open page, Pages again or Escape puts the row away. A page whose picture hasn't loaded, or didn't, is a plain tile with its number. `pagesOpen` with `onPagesOpen` drives the row.
- **Reading options** opens above the bar: Pages (Two pages · One page; `layout`), Page size (Whole page · Fill the width, at most 1100 px a page; `fit`) and Reading direction, each a short list with the choice in force checked. It stays open, so a choice is seen on the page behind.
- **Looking closer.** On a desk a double-click looks closer at that point (1.5×, 2×, 3×) and a double-click zoomed goes back to the whole page; + and − step, 0 is the whole page, and a trackpad pinch zooms at the pointer, up to 4× (`zoom`). A drag pans a zoomed page and never turns it. Turning a page leaves the zoom and goes to the page's top. A pill shows the level.
- **Phone.** The page is as large as the screen allows and stays in the middle. Upright, close, the title and Reading options are in a bar at the top, and the slider, the place and Pages in one at the foot, both solid and clear of the safe area; on its side one bar at the foot holds them all. A press in the middle hides or shows the bars and the page never moves; a press at either side turns the page, and so does a swipe. A 9:16 page upright, and any page with the phone on its side, reaches under the bars while they show. Reading options is a sheet with the direction, then `compactActions` as rows (`{ icon, label, pressed, onClick }`; a row with `pressed` toggles and leaves the sheet open, one without closes it), or `actions` as they are.
- **The end.** `end` is the issue's end page, one more turn after the last page: what readers do when the story stops (like it, save it, share it, read the comments). Turning forward from the last page opens it, by key, turn button or swipe, and back returns to the last page. It is the reader's own dark page, at most `reader-end-width` across, and it scrolls on its own. On a phone a press there never turns the page or hides the controls, and a sideways swipe still goes back. The place says "The end", and the row of pages ends with it. The end can be given as `end` or, on a canvas, as `slot="end"`.
- **Read next** is the next issue in the series, never another series, and it stands only on the end page. An `end` carries it itself: a "Next in" section with the next issue, or the day it comes out. An issue with `next` and no `end` gets an end page that offers it.
- **Video panels.** A page's `panels` (`{ x, y, w, h }` in percent of the page, with `src`, `poster` and `alt`) play the way the creator published them. By default (`mode` "inline") a panel plays in place over the art, silent and looping. `autoplay` false waits for a press on the panel's play. `clip` is the panel's shape, points in percent of the panel, so a slanted or cut panel plays inside its own lines; its buttons stay in the panel's box, so a slant never cuts them off. `sound` gives the panel a sound button (it starts silent; the viewer turns it on); with `muted` false it starts with its sound on, and plays silent if the browser won't allow that, its button offering the sound. `unmute` false keeps the panel silent in place with no sound button, whatever `muted` says, since sound with no button to stop it is never right; full screen it still plays with sound. `loop` false plays it once and leaves it on its last frame. `mode` "both" adds a button that plays it full screen; "fullscreen" shows the still with "Play full screen", and it plays only there. Full screen, the panel plays over the reader in `VideoPlayer`, with sound, `fullSrc` when it has one, named "{alt}, full screen"; Close returns to the page, and the page's panels wait while it plays. A panel's buttons sit on strong media glass, so they read on busy or white art, with a press area of `size-target`. Under reduced motion every panel waits for a press.
- **A panel's buttons rest with the reader.** Sound, full screen and pause leave with the reader's controls and come back with them, so at rest they never sit over the page's words. One under the pointer or focused by keyboard stays. A panel that waits for a press keeps its play, or it reads as a still. On a phone, where the bars lie over a tall page while they show, the buttons step clear of them.
- **Words on a moving panel.** A page's `over` is a clear picture the page's size with what is drawn above its clips: balloons, captions, sound effects. It lies over the clips and under their buttons, and presses pass through it. A panel's `words` are the boxes those words fill, `{ x, y, w, h }` in percent of the panel, one for each, tails included. The play stands in the middle, or where the middle has words, in the first clear corner: bottom left, top right, top left, bottom right. An issue published without them plays as before.
- **The buttons leave a caption's corner.** Sound and full screen stand bottom right. With words there, they take the first clear corner inside the panel's shape: bottom left, top right, top left. Where words or the play take every other corner, they stay bottom right. The corner is chosen with room for the pause button and for the play, so pressing play never moves them, and on a left corner the pause joins on the inside. They keep that corner while the reader's controls come and go.
- A page that fails to load (`failed`, with `onRetry`) keeps its place and frame and says "This page didn’t load." with Try again; the pages around it read as normal.
- Keys: Left and Right turn the way the pages lie, on the slider and in the row of pages too (there the focus goes with the page); Up and Down step a page and Page Up and Page Down five on the slider; Home and End go to the cover and the last page, F is full screen, + and − look closer and back, 0 is the whole page, Escape puts the row of pages away, then leaves the zoom, then closes the reader.

### Differs from the design

- Where the reader makes the end page, Read next's row stands in a `List` named "Read next": a `ListRow` is a list item, and outside a list a screen reader meets a list item with no list. As a list's only row it draws without the hairline under it.
- **Closing.** Close goes back to the page the reader was opened from, as the browser's Back does. Opened with nothing of AniCanon's behind it (a shared link, a new tab), it puts the issue's page in the reader's place in history rather than adding it after, so Back from there never opens the reader again. The same holds for Read next: the next issue replaces this one, it isn't stacked on it.
- **Focus.** When the control that has focus leaves as it is used (a moving panel's button as the page turns, Try again, Whole page), the reader takes focus, so the arrows still turn the pages.
- A failed page's words and Try again sit over the page, beside its picture rather than inside it: a page is one picture to a screen reader, and a button inside a picture can't be reached.
- A key pressed right after the row was dragged presses its page: only the press that ends the drag is let go.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `title` | `string` | required | The issue's title. |
| `meta` | `string` |  | Under the title when there is no `series` ("Issue 1 · Aya Mori"). |
| `series` | `string` |  | The series' name, under the title. |
| `logo` | `string` |  | The series' logo. |
| `pages` | `ReaderPage[]` | required | The pages; page 0 is the cover. |
| `pages[].image` | `string` |  | The page's art. |
| `pages[].thumb` | `string` |  | A small picture for the row of pages; the art otherwise. |
| `pages[].ratio` | `number` |  | Its height over its width (2048 / 1448), kept everywhere the reader draws it. Left out, it is the issue's `ratio`, else read from the picture once that has loaded. |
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
| `ratio` | `number` |  | The pages' height over their width, for an issue whose pages share one shape; a page's own `ratio` wins. |
| `total` | `number` |  | Pages in the issue, the number after the cover; the pages' count otherwise. |
| `page` | `number` |  | Drives the open page; with onPage. |
| `defaultPage` | `number` |  | The page it opens on. |
| `onPage` | `void` |  | Called with the page turned to. |
| `defaultDirection` | `'ltr' \| 'rtl'` |  | The issue's own direction, where the viewer starts. |
| `direction` | `'ltr' \| 'rtl'` |  | Drives the direction; with onDirection. |
| `onDirection` | `void` |  | Called with the direction chosen. |
| `end` | `ReactNode` |  | The issue's end, a page after the last that the reader turns onto: likes, My list, Share, Comments. It scrolls on its own; back returns to the last page. |
| `children` | `ReactNode` |  | Slot: `slot="end"`, the end page given as a child, as on a canvas. `end` wins when both are given. |
| `next` | `NextIssue` |  | The next issue in the series. An issue with no `end` gets an end page that offers it; an `end` offers it itself. |
| `next.title` | `string` | required |  |
| `next.meta` | `string` |  |  |
| `next.image` | `string` |  |  |
| `next.href` | `string` |  |  |
| `next.onClick` | `void` |  |  |
| `actions` | `ReactNode` |  | The reader's own actions (Like, Save, Share): in the bar before Reading options on a desk; in Reading options on a phone, unless compactActions. slot="actions" does the same. |
| `compactActions` | `ReactNode \| (ReaderAction \| ReactNode)[]` |  | On a phone, what Reading options shows under the direction in place of `actions`: rows such as Like and My list, or your own. |
| `onClose` | `void` |  | Runs on close and on Escape. |
| `closeHref` | `string` |  | Where close goes: the issue's or the series' page. |
| `layout` | `'auto' \| 'one' \| 'two'` |  | One page or two. `auto`, the default, shows two where the window is wider than tall. With onLayout it is the person's pick; `spread` is its forced form for a board. |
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
| `optionsOpen` | `boolean` |  | Draws Reading options open (a board). |
| `pagesOpen` | `boolean` |  | Drives the row of pages; with onPagesOpen. |
| `onPagesOpen` | `void` |  | Called as the row of pages opens or closes. |
| `pagesForm` | `PagesForm` |  | Draws the row of pages held still (a board). |
| `pagesForm.at` | `number` |  | The place in the middle, from 0; it may fall between two (18.35). |
| `pagesForm.open` | `number` |  | How far open the row is, 0 to 1. |
| `pagesForm.from` | `number` |  | The place the mark on the slider keeps. |
| `pagesForm.drag` | `boolean` |  | The slider drawn as held. |
| `pagesForm.hover` | `number \| 'slider' \| 'pages'` |  | A page of the row, the slider or Pages drawn under the pointer. |
| `pagesForm.focus` | `number \| 'slider' \| 'pages'` |  | A page of the row, the slider or Pages drawn with a key's focus. |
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

A region named "{title}, reader", taking the keys while focus is in it. The open page or pages are a group named for them, each picture named by its `alt`; the place is said through Sakuga's live region as it changes. The end page is a group named "The end", reached and left like a page, its arrival said the same way. Close, the turns ("Next page", "Previous page", named for the direction they go; at the first or last page they say they are unavailable and keep focus), Pages (pressed while the row is open), full screen and each page of the row ("Go to pages 3–4", the open one `aria-current`) are buttons. The slider is named "Page" and reads the place ("23–24 of 60"); a drag says nothing until it's let go. Opened by a key, the row puts focus on the open page, and gives it back to Pages when it closes; its pages take one stop in the tab order. On a phone, the middle of the page is a button that shows or hides the controls, Reading options is a sheet, and every control is at least 44px. Reading options is a dialog of labelled radio groups, and it opens on the current choice. Video panels start silent unless the creator set one to start with its sound on, and never play sound in place without their sound button; their buttons are named "Turn the sound on" / "Turn the sound off" (pressed), "Play this panel", "Play this panel full screen" and "Play full screen", each with a 44px press area. Full screen is a dialog that takes focus and gives it back on close. Under reduced motion no panel plays until asked, the row of pages fades in place of rising and goes page to page, and the bars only fade. The zoom is said once it settles, rounded to one decimal ("Zoomed in 2×", "Whole page").

Used on: Web
Version: 2.0
