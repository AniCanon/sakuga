# TemplatePicture

TemplatePicture is a page template's picture alone: its frames on paper, the `focus` frame in screentone, an `inset` frame with its keyline. `TemplateTiles` draws one in each tile; use it alone where a template is shown elsewhere (the page's layout row in an inspector).

## When to use

Use it to show a page template's layout as a small picture.

- Not for choosing a template: use `TemplateTiles`.
- Not for the page itself: use `MangaPage`.

## How it works

- `frames` as on `MangaPage` (`points`, `inset`); `focus` the index of the frame the template is built round.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `frames` | `MangaFrame[]` |  | The template's frames, as on MangaPage (with `points` and `inset`). |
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
| `focus` | `number` |  | The index of the frame the template is built round, drawn in screentone. |
| `className` | `string` |  | Extra class on the root element. |

## Example

```tsx
import { TemplatePicture } from '@anicanon/sakuga/anicanonkit';

export function LayoutRow() {
  return <TemplatePicture frames={[{ x: 4, y: 4, w: 92, h: 40 }, { x: 4, y: 46, w: 44, h: 50 }, { x: 52, y: 46, w: 44, h: 50 }]} focus={0} />;
}
```

## Accessibility

Hidden from screen readers; name the template in the words beside it.

Used on: Web
Version: 1.0
