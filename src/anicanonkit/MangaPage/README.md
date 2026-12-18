# MangaPage

MangaPage draws one page of an issue at its size (1448 × 2048): its art once drawn, or its layout's frames before.

## When to use

Use it for one page of an issue: its art once drawn, its layout's frames before, or blank when it is not made yet, with a selection only on the editor's canvas.

- Not for the issue's pages as the reader turns them: use `IssueStrip`.
- Not for every page with its stage at once: use `PageWall`.
- Not for an issue on a shelf: use `MediaCard`.

## How it works

- Pass `image` for a drawn page, `frames` (in percent of the page) for one only laid out. A frame `drawing` or `waiting` says so inside it; `numbers` prints each frame's number (4.2).
- A frame `failed` couldn’t be drawn: the warning mark and "Couldn’t draw" in it, on the warning tint. Nothing was charged for it; the page offers to draw it again.
- `markers` put a small mark on one spot of the page, in percent: `warning` to look again (a continuity fact, a changed script), `motion` for a panel that moves in the reader, `moment` for a panel with its own story moment. Each shows its `short` text (else its `label`) and an icon of its tone; the labels are read with the page.
- A frame may be any shape: `points` (percent of the page) draw a slanted or cut frame, laid out in its own box; `inset` sets a frame inside another with a keyline round it. A frame's `image` is its drawn panel, clipped to its shape.
- `proposal` is a layout offered but not accepted: frames in the accent's dashed outline, numbered, over the page until it is accepted or declined. Read as "3 proposed panels".
- The page is paper in both themes: `bg-paper`, with its frames, numbers and empty frames in ink on it, so a page reads as a page at night too.
- `selected` rings the page; `selection` puts one item (a panel, a balloon) under handles, in percent. Only the editor's canvas shows a selection.
- Laying out from a template: `margins` (`x` from the left and right, `y` from the top and bottom, in percent) draw the margins as a dashed box in the accent; `measures` put pixel labels over the page (`text` shown, such as "130 px", `label` read, such as "Margin 130 px"), for the margin and the gutter; `tag` stands under the page and says what it shows: "Preview · Place, then people" while a template is tried, "Custom · gutters kept" once a panel is moved by hand.
- `title` and `meta` caption it under the page; on a spread the right page's caption takes `align="end"`.
- `blank` is a page not made yet, such as the back cover: a dashed edge, so it never reads as an empty page. Never fake art for a page that is not drawn.
- `mask` (percent) marks the area an edit redraws, on a page or a single panel's picture (`ratio` to its shape); `maskLabel` names it. The mask is `accent-on-media` in both themes, because it sits on the picture.
- In `slot="action"` a caption takes its menu button (Rename, Move, Delete).

### Differs from the design

- In forced colours a `blank` page keeps its dashed edge; the design draws a solid outline over it there.
- With `measures` or `tag` and no caption, `className` goes on the wrapper that holds the page, its labels and its tag; the design put it on the page as well, so a class styled both.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `margins` | `object` |  | The margins as a dashed box, in percent from the left and right (x) and top and bottom (y). |
| `margins.x` | `number` | required |  |
| `margins.y` | `number` | required |  |
| `measures` | `MangaMeasure[]` |  | Pixel labels over the page: `text` shown, `label` read. |
| `measures[].x` | `number` | required | Its centre from the page's left, in percent. |
| `measures[].y` | `number` | required | Its centre from the page's top, in percent. |
| `measures[].text` | `string` | required | What it shows ("130 px"). |
| `measures[].label` | `string` |  | What a screen reader hears ("Margin 130 px"); else `text`. |
| `tag` | `string` |  | A tag under the page: what it shows ("Preview · Place, then people", "Custom · gutters kept"). |
| `mask` | `Area` |  | The area an edit redraws, in percent. Slot: slot="action" beside the caption. |
| `mask.x` | `number` | required |  |
| `mask.y` | `number` | required |  |
| `mask.w` | `number` | required |  |
| `mask.h` | `number` | required |  |
| `maskLabel` | `string` |  | Names the masked area for screen readers and its caption. |
| `width` | `number` |  | The page's width in px; its height follows `ratio`. |
| `ratio` | `number` |  | Height over width; defaults to the page's 1448 × 2048. |
| `image` | `string` |  | The drawn page. Without it the page shows its `frames` as laid out. |
| `frames` | `MangaFrame[]` |  | The page's frames, in percent of the page, for a page only laid out. |
| `frames[].x` | `number` |  | From the page's left, in percent. |
| `frames[].y` | `number` |  | From the page's top, in percent. |
| `frames[].w` | `number` |  | Its width, in percent of the page. |
| `frames[].h` | `number` |  | Its height, in percent of the page. |
| `frames[].points` | `object[]` |  | A slanted or shaped panel: its corners in percent of the page, in order. x, y, w and h may then be left out. |
| `frames[].points[].x` | `number` | required |  |
| `frames[].points[].y` | `number` | required |  |
| `frames[].inset` | `boolean` |  | Sits over its neighbours with a paper keyline round it. |
| `frames[].image` | `string` |  | The frame's own picture, cut to its shape (a template previewed with the page's pictures). |
| `frames[].number` | `string` |  | "4.2"; shown with `numbers`. |
| `frames[].state` | `'laid-out' \| 'drawing' \| 'waiting' \| 'failed'` |  | A frame only laid out says nothing; `drawing`, `waiting` and `failed` say so inside it. |
| `frames[].label` | `string` |  | Replaces "Drawing…", "Waiting" or "Couldn’t draw". |
| `numbers` | `boolean` |  | Prints each frame's number (4.2) inside it. |
| `markers` | `MangaMarker[]` |  | Something about one spot (to look again, a panel that moves, its own story moment), drawn over the page and read with it. |
| `markers[].x` | `number` | required | From the page's left, in percent. |
| `markers[].y` | `number` | required | From the page's top, in percent. |
| `markers[].tone` | `'warning' \| 'motion' \| 'moment'` |  | warning: look again (continuity, a script that changed). motion: the panel moves in the reader. moment: the panel has its own story moment. |
| `markers[].label` | `string` | required | Read with the page; shown on it unless `short` is given. |
| `markers[].short` | `string` |  | What the page shows when the label is long ("5.1", "Moves · 5 s"). |
| `markers[].icon` | `IconName` |  | In place of the tone's own icon. |
| `proposal` | `MangaFrame[]` |  | A layout proposed but not accepted (the Director's, Maki's): dashed in the accent, numbered, over the page. |
| `proposal[].x` | `number` |  | From the page's left, in percent. |
| `proposal[].y` | `number` |  | From the page's top, in percent. |
| `proposal[].w` | `number` |  | Its width, in percent of the page. |
| `proposal[].h` | `number` |  | Its height, in percent of the page. |
| `proposal[].points` | `object[]` |  | A slanted or shaped panel: its corners in percent of the page, in order. x, y, w and h may then be left out. |
| `proposal[].points[].x` | `number` | required |  |
| `proposal[].points[].y` | `number` | required |  |
| `proposal[].inset` | `boolean` |  | Sits over its neighbours with a paper keyline round it. |
| `proposal[].image` | `string` |  | The frame's own picture, cut to its shape (a template previewed with the page's pictures). |
| `proposal[].number` | `string` |  | "4.2"; shown with `numbers`. |
| `proposal[].state` | `'laid-out' \| 'drawing' \| 'waiting' \| 'failed'` |  | A frame only laid out says nothing; `drawing`, `waiting` and `failed` say so inside it. |
| `proposal[].label` | `string` |  | Replaces "Drawing…", "Waiting" or "Couldn’t draw". |
| `selected` | `boolean` |  | Rings the page: the one open beside the wall or strip. |
| `blank` | `boolean` |  | A page not made yet, e.g. the back cover. |
| `selection` | `Area` |  | One item selected on the page, with handles, in percent. |
| `selection.x` | `number` | required |  |
| `selection.y` | `number` | required |  |
| `selection.w` | `number` | required |  |
| `selection.h` | `number` | required |  |
| `selectionLabel` | `string` |  | Names the selected item for screen readers. |
| `label` | `string` |  | Names the page for screen readers ("Page 4"). |
| `alt` | `string` |  | Describes the drawn page; decorative without it. |
| `title` | `string` |  | The caption under the page ("Page 4"). |
| `meta` | `string` |  | A quiet line under the title: its stage in words. |
| `align` | `'end'` |  | The caption's alignment: the right page of a spread reads from its outer edge. |
| `children` | `ReactNode` |  | Drawn over the page: lettering, an editor's overlay. |
| `className` | `string` |  | Extra class on the root element. |

## Example

```tsx
import { MangaPage } from '@anicanon/sakuga/anicanonkit';

export function MangaPageExample() {
  return (
    <MangaPage blank label="Back cover, not made" title="Back" meta="Not made" />
  );
}
```

## Accessibility

Not focusable; read as one image named by `label`, `alt` or `title` (else \"Page\"), followed by \"selected\", how many frames are drawing, waiting or couldn’t be drawn, how many are proposed, each marker's label, each measure's `label` (else its `text`), the `tag`, the area to redraw (`maskLabel`) and the item selected (`selectionLabel`), and with `title` or `meta` it sits in a figure captioned by them, where the `action` slot takes focus. In forced colours a page not made yet keeps its dashed edge, the margin box is a Highlight outline, and the pixel labels and the tag are HighlightText on Highlight.

Used on: Web
Version: 1.5
