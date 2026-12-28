# OptionTiles

OptionTiles is a picker you see: a grid of tiles, each an icon or a picture over a short name, for a shape, a layout, a style, the weather or a format.

## When to use

Use it for a choice that is clearer seen than read: a shape, a layout or a style as tiles, and with `size="lg"` the first choice of a flow, a pack or a plan as cards.

- Not for a short list of plain words: use `Select`.
- Not for two to four views of the same thing: use `SegmentedControl`.
- Not for one setting on or off: use `Switch`.
- Not for one thing among many, with pictures and search: use `Picker`.

## How it works

- Every option keeps its own drawn icon . Auto uses `auto`.
- One choice by default; `multiple` for effects. Tapping the chosen tile again clears it back to Auto.
- With one choice, the selection ring slides to the new tile on `motion-base`; a tile sinks on press.
- With sound on and one choice, a new tile plays the choose sound (README · Sound).
- Put a `help` on every field: a bold first line saying what it controls, then examples. It shows through FieldHelp.
- Pass `note` with the chosen option's one-line description, so the creator learns what it does.
- 4 columns for long lists, 3 for short ones.

**Pictures.** An option's `art` replaces its icon with a picture drawn for the choice (a balloon's shape, a sound effect's lettering, a line style), so the choice is seen, not read. Keep the art in ink and the tile's own colours.

**A tool's kinds.** `menu` draws the tiles as a menu of pictures that opens from a toolbar button (the ways to align text under Align). It is its own anchored surface, so never put it in a `Popover`: place it beside the button, in the same wrapper with `position: relative`, as with any anchored Popover. Pass `open` and `onClose`, and `align` for the edge it lines up with (start by default). The arrows move, Enter or a click chooses and closes, and Escape or a press outside calls `onClose`, with focus going back to the button. When there's no room below, it opens above.

```jsx
<span className="tool">
  <IconButton icon="comment" label="Dialogue" aria-expanded={open} onClick={() => setOpen((o) => !o)} />
  <OptionTiles menu open={open} onClose={() => setOpen(false)} label="Align text"
    value={kind} onChange={setKind}
    options={[{ value: 'speech', icon: 'comment', label: 'Speech' }, { value: 'thought', icon: 'shape-circle', label: 'Thought' },
              { value: 'whisper', icon: 'line-dotted', label: 'Whisper' }, { value: 'radio', icon: 'bolt', label: 'Radio' }]} />
</span>
```

### Large: choice cards

- `size="lg"` turns each option into a card with `icon`, `label`, `description`, `footnote` and an optional `badge`. An option that sets a price passes `cost` ("~10 a second"), shown under the description. `amount` and `cost` are neutral: a string, or `{ value, mark, label }` with a mark before the value and words read after it. The core knows no unit. Use it for the first choice of a flow (how to make something), three to four cards, with the chosen option's form directly below on the same screen.

**Ways in:** large tiles whose options carry `href` (or `onClick`) are links to pages, not a choice: the same card with its icon, name and one line, no ring and no chosen state, read as a group of links named by `label`. Use it for the ways to start making something (a new album, a new video, a new page), up to five across.

- An option with `disabled` (a plan that is not open yet, with a "Coming soon" `badge`) dims and cannot be chosen.

**Packs and plans** pass `image` (the pack's or plan's own art) and `amount` (what it gives, "24,990"), which is the card's headline. `cost` stays what an option charges, never what it gives. The art stands on its own stage above the name, and the chosen card's art comes forward a little. With `columns={1}` (a phone's sheet) the art sits beside the words. Put the price in `description` ("$24.99 · never expires") and on the action ("Buy Bloom · $24.99").

**A scene picture** fills the top of the tile instead: pass `art="fill"` with each option's `image`, and the picture runs edge to edge above the name, cropped to 3:2, its top corners following the tile's. The chosen ring is drawn over the picture, so the choice still reads. Use it when the picture shows what the choice means, such as who lives in a series (people, animal people, creatures), and only with pictures the creator has approved, never stand-ins. With `columns={1}` the picture stays on top, cropped to 2:1. When a picture's subject sits off centre, give that option `imagePosition` (CSS object-position, as on `Thumb`, such as `"30% 0%"`) so both crops keep it.

**Rows of things a person made** (their albums, their projects) pass `art="thumb"`: one column, each option a row with a small 16:9 `image`, its name and `description` beside it, and a tick at the end of each chosen row. Give every option a `placeholder`, such as the first letter of its name: it stands in the frame when there is no picture or it can't load. With `multiple` and a limit, set `disabled` on the rest once the limit is reached, and say above the rows how many are chosen.

- `describedBy` is the id of words under the tiles that describe the choice ("Colour, this panel only"), so they are heard with the group.
- A `badge` is drawn above the title and read after it ("Colour, The issue's"), so voice control and screen readers start with the title.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `label` | `string` |  | The choice's label, over the tiles; it names the group. |
| `id` | `string` |  | The label's id, which names the tiles. |
| `options` | `TileOption[]` | required | The tiles, in order. |
| `options[].value` | `string` | required | What choosing it returns through `onChange`. |
| `options[].label` | `string` | required | Its name, under its icon or on its card. |
| `options[].href` | `string` |  | Large tiles: where it goes. With `href` or `onClick` on the options the tiles are ways in (links to pages), not a choice: no chosen state, and `value` on the tiles is not needed. |
| `options[].onClick` | `MouseEventHandler<HTMLElement>` |  | With ways in: runs on a press, for a tile with no `href`. |
| `options[].art` | `ReactNode` |  | Small tiles: a picture that is the choice (a balloon's shape, a pose), drawn where the icon goes. |
| `options[].icon` | `IconName` |  | The icon over its name. |
| `options[].description` | `string` |  | Large tiles: a line on what it is or does. |
| `options[].image` | `string` |  | Large tiles: the thing's own art on a stage above its name (a pack or a plan). |
| `options[].placeholder` | `string` |  | With `art="thumb"`: stands in the picture's frame when there is no image or it can't load, such as the first letter of the name. |
| `options[].imagePosition` | `string` |  | Where the picture's subject sits, as CSS object-position ("30% 0%"), so the crop keeps it; the centre when left out. The same as Thumb's imagePosition. |
| `options[].amount` | `string \| ButtonTrailing` |  | Large tiles: what it gives, set as the headline, e.g. "24,990"; as a ButtonTrailing it takes a mark before it and words read after it. |
| `options[].cost` | `string \| ButtonTrailing` |  | Large tiles: what choosing it charges, under the description, e.g. "~10 a second"; the same shape as amount. |
| `options[].disabled` | `boolean` |  | Shown dimmed and cannot be chosen (a plan not open yet). |
| `options[].badge` | `string` |  | Large tiles: a short label in the card's corner ("Most chosen"). |
| `options[].footnote` | `string` |  | Large tiles: a quiet line at the card's foot. |
| `menu` | `boolean` |  | A tool's menu: one row of tiles, a menu of radios, its own anchored surface (never inside a Popover); choosing one closes it. |
| `open` | `boolean` |  | With `menu`: false plays its exit, then it unmounts. Default true. |
| `onClose` | `() => void` |  | With `menu`: Escape, a press outside or a choice runs it, and focus goes back. |
| `align` | `'start' \| 'end'` |  | With `menu`: lined up with the button's start (default) or end edge. |
| `value` | `string \| string[]` |  | Not needed when the tiles are ways in (options with href). |
| `multiple` | `boolean` |  | Several can be chosen; `value` is then a list. |
| `size` | `'lg'` |  | lg: choice cards with description, footnote and badge. |
| `columns` | `number` |  | Tiles to a row. |
| `art` | `'stage' \| 'fill' \| 'thumb'` |  | Large tiles with `image`: "fill" lays each option's picture across the top of its tile, edge to edge, cropped to 3:2 (a scene, such as who lives in a series); left out, the image is art on a stage. "thumb" lays each option as a row: a small 16:9 picture, the words beside it and a tick at the end of each chosen one (things a person made, such as albums); one column. |
| `iconSize` | `number` |  | Each tile's icon size in px. |
| `note` | `string` |  | The chosen option's one-line description, under the tiles, so the creator learns what it does. |
| `help` | `object` |  | An ⓘ beside the label that explains the choice (a FieldHelp). |
| `help.title` | `string` | required |  |
| `help.text` | `ReactNode` | required |  |
| `helpOpen` | `boolean` |  | Shows the help's tip open (a board). |
| `ariaLabel` | `string` |  | Names the group when there is no label. |
| `describedBy` | `string` |  | The id of words that describe the group, such as a status line under the tiles, heard with it. |
| `onChange` | `(value: string) => void` |  | Called with the value chosen (or unchosen, with `multiple`). |
| `className` | `string` |  | Extra class on the root element. |

## Example

```tsx
import { useState } from 'react';
import { OptionTiles } from '@anicanon/sakuga/ui';

export function ShotType() {
  const [shot, setShot] = useState('Auto');
  return (
    <OptionTiles
      label="Shot type"
      value={shot}
      onChange={setShot}
      options={[
        { value: 'Auto', label: 'Auto', icon: 'auto' },
        { value: 'Close-up', label: 'Close-up', icon: 'eye' },
        { value: 'Medium', label: 'Medium', icon: 'image' },
        { value: 'Wide', label: 'Wide', icon: 'aspect' },
      ]}
    />
  );
}
```

## Accessibility

With `menu` the tiles are a menu named by `label`, each a menu item radio ("checked" when chosen); the arrows move along it and choose, Home and End go to the ends, and Escape closes it. Ways in (options with `href`) are a group named by `label`, each tile a link (a button with `onClick` alone) read as its name and description. With one choice the tiles are a radio group: one Tab stop, on the chosen tile (the first when none is), so a Dialog opens on the chosen tile; the arrows move to a tile and choose it, Home and End go to the first and last, and an option's `disabled` is skipped. With `multiple` each tile is a toggle button: Tab focuses each one, and Enter or Space picks it. A screen reader hears the group, named by the words of `label` (or `ariaLabel`), then each tile with its name, as a radio ("checked" when chosen) or with `multiple` a toggle button ("pressed"), large tiles adding the badge, the amount or cost with its label ("24,990 credits"), the description and the footnote, with icons, art, a stand-in letter and the tick hidden.

Used on: Web, iOS, Android
Version: 1.6
