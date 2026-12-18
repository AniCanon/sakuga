# TemplateTiles

TemplateTiles is page templates to choose from: each a picture of the page's frames with its name under it. The page itself shows the choice with its own pictures before anything changes.

## When to use

Use it for choosing a page's layout from templates, in the manga editor's left panel so the page stays in view.

- Not for choices that are clearer as icons: use `OptionTiles`.
- Not for a layout offered by the Director: use `MangaPage` `proposal`.

## How it works

- `templates` are `{ value, label, frames, focus }`: `frames` as on `MangaPage` (with `points` and `inset`), `focus` the frame the template is built round, drawn in screentone.
- `value` and `onChange` choose one; `columns` sets the grid.
- `dir="rtl"` mirrors every picture for a right-to-left issue, as its pages will be.
- Under the pointer a picture takes a hairline ring in `border-control`.
- `save` adds a first tile that keeps the page's own layout as a template ("Save this page").
- A template of the creator's own carries `menu` (`{ label, items }`, as `Menu`): its ⋯ sits in the picture's corner, shown on hover or focus, and opens a Menu: Rename, a rule, then Remove in danger. Remove opens a `Dialog` that asks first; Rename opens a `Dialog` with a `TextField`.
- `TemplatePicture` is the picture alone, for a template shown elsewhere.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `templates` | `PageTemplate[]` | required | The templates to choose from. |
| `templates[].value` | `string` | required | What `value` and `onChange` carry. |
| `templates[].label` | `string` | required | Its name, under its picture. |
| `templates[].frames` | `MangaFrame[]` |  | Its frames, as on MangaPage (with `points` and `inset`). |
| `templates[].frames[].x` | `number` |  | From the page's left, in percent. |
| `templates[].frames[].y` | `number` |  | From the page's top, in percent. |
| `templates[].frames[].w` | `number` |  | Its width, in percent of the page. |
| `templates[].frames[].h` | `number` |  | Its height, in percent of the page. |
| `templates[].frames[].points` | `{ x: number; y: number }[]` |  | A slanted or shaped panel: its corners in percent of the page, in order. x, y, w and h may then be left out. |
| `templates[].frames[].inset` | `boolean` |  | Sits over its neighbours with a paper keyline round it. |
| `templates[].frames[].image` | `string` |  | The frame's own picture, cut to its shape (a template previewed with the page's pictures). |
| `templates[].frames[].number` | `string` |  | "4.2"; shown with `numbers`. |
| `templates[].frames[].state` | `'laid-out' \| 'drawing' \| 'waiting' \| 'failed'` |  | A frame only laid out says nothing; `drawing`, `waiting` and `failed` say so inside it. |
| `templates[].frames[].label` | `string` |  | Replaces "Drawing…", "Waiting" or "Couldn’t draw". |
| `templates[].focus` | `number` |  | The frame the template is built round, drawn in screentone. |
| `templates[].menu` | `CardMenu` |  | A template of the creator's own: its ⋯ in the picture's corner (Rename, Remove). |
| `templates[].menu.label` | `string` |  |  |
| `templates[].menu.items` | `MenuProps['items']` | required |  |
| `templates[].menu.open` | `boolean` |  |  |
| `value` | `string` |  | The chosen template's value. |
| `onChange` | `(value: string) => void` |  | Called with a template's value when it is chosen. |
| `columns` | `number` |  | Tiles to a row. |
| `dir` | `'ltr' \| 'rtl'` |  | `rtl` mirrors every picture, as a right-to-left issue's pages will be. |
| `save` | `object` |  | A first tile that keeps the page's own layout as a template ("Save this page"). |
| `save.label` | `string` | required |  |
| `save.onClick` | `() => void` |  |  |
| `label` | `string` |  | Names the group. Default "Templates". |
| `className` | `string` |  | Extra class on the root element. |

## Example

```tsx
import { useState } from 'react';
import { TemplateTiles } from '@anicanon/sakuga/anicanonkit';

export function Layouts({ keep }: { keep: () => void }) {
  const [chosen, choose] = useState('grid');
  return (
    <TemplateTiles
      columns={3}
      value={chosen}
      onChange={choose}
      save={{ label: 'Save this page', onClick: keep }}
      templates={[
        { value: 'grid', label: 'Four-panel grid', frames: [{ x: 4, y: 4, w: 44, h: 44 }, { x: 52, y: 4, w: 44, h: 44 }, { x: 4, y: 52, w: 44, h: 44 }, { x: 52, y: 52, w: 44, h: 44 }] },
        { value: 'splash', label: 'Splash', frames: [{ x: 4, y: 4, w: 92, h: 92 }], focus: 0 },
      ]}
    />
  );
}
```

## Accessibility

A radio group named by `label` (else "Templates"): one Tab stop, on the chosen tile; the arrows move and choose, Home and End go to the ends. Each tile is read by its name; the pictures are hidden. `save` is a button before the group. A tile with `menu` keeps its own ⋯ after it, a Tab stop of its own named "More for {name}" (or `menu.label`), shown while the tile is under the pointer or has focus, and always on a screen without hover; it says it opens a menu, and Escape closes the menu and puts focus back on it. In forced colours the chosen picture has a Highlight outline.

Used on: Web
Version: 1.2
