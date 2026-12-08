# MangaFigure

MangaFigure is a character drawn over the page's panels, not inside one: their figure stands across the frames, as a manga does for an entrance. It sits inside a positioned page, in percent of it.

## When to use

Use it for a character placed over the panels of a page in the manga editor.

- Not for a character inside one panel: that is the panel's own drawing.
- Not for a cast member's picture in a list: use `Thumb`.

## How it works

- `image` is the figure, cut out; `box` where it stands.
- `panel` is the frame it stands in: the figure is clipped by that frame at the sides and the bottom and stands out of its top, so it reads as stepping out of the panel. Without `panel` it stands free over the page.
- `rotate` (degrees) and `flip` turn it; `selected` puts it under handles.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `image` | `string` | required | The figure, cut out. |
| `box` | `Area` |  | Where it stands, in percent of the page. Default 30 × 50 at the top left. |
| `box.x` | `number` | required |  |
| `box.y` | `number` | required |  |
| `box.w` | `number` | required |  |
| `box.h` | `number` | required |  |
| `panel` | `Area` |  | The frame it stands in, in percent of the page: it is cut at that frame's sides and bottom and stands out of its top. |
| `panel.x` | `number` | required |  |
| `panel.y` | `number` | required |  |
| `panel.w` | `number` | required |  |
| `panel.h` | `number` | required |  |
| `rotate` | `number` |  | Degrees it is turned. |
| `flip` | `boolean` |  | Mirrors it. |
| `selected` | `boolean` |  | Puts it under handles and a rotate handle. |
| `className` | `string` |  | Extra class on the root element. |

## Example

```tsx
import { MangaFigure } from '@anicanon/sakuga/anicanonkit';

export function Entrance({ cutout }: { cutout: string }) {
  return <MangaFigure image={cutout} box={{ x: 40, y: 18, w: 34, h: 62 }} panel={{ x: 4, y: 36, w: 92, h: 60 }} selected />;
}
```

## Accessibility

Hidden from screen readers; the page's Layers list names it, and that is where it is reached by keyboard. In forced colours its selection is Highlight.

Used on: Web
Version: 1.0
