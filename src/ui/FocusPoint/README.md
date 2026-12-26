# FocusPoint

The picture whole, with a ring on the point that must stay in view: who the picture is of. Every crop of that picture (a banner, a card, a square) keeps the point, through Thumb's and MediaCard's `focus`.

## When to use

Use it to set the subject's point of a picture used at several shapes: a page's cover, a photo in a gallery.

- Not for cutting a picture to one shape (a face, a panel): use `Cropper`.
- Not for showing the crop: give the point to `Thumb` or `MediaCard` as `focus`.

## How it works

- Drag the ring, or press on the picture to put it there. The arrow keys move it 1%, with Shift 10%.
- The ring is 32 px with a dot at its centre, drawn in the edge-on-media colour with a shade under it, so it reads on any picture.
- The picture never mirrors in right to left, so neither do the arrow keys.
- Without `onChange` the point is shown, not moved.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `image` | `string` | required | The picture the point is set on. |
| `alt` | `string` |  | The picture's words. |
| `value` | `SubjectPoint` |  | The subject's point, 0 to 1 across and down. Default the middle. |
| `value.x` | `number` | required | Across, 0 at the left edge to 1 at the right. |
| `value.y` | `number` | required | Down, 0 at the top to 1 at the bottom. |
| `onChange` | `(value: SubjectPoint) => void` |  | Called with the new point as it is dragged or moved with the keys. |
| `ratio` | `string` |  | The picture's shape, "16:9". |
| `label` | `string` |  | The slider's name (default "Who must stay in view"). |
| `className` | `string` |  | Extra class on the root element. |

## Example

```tsx
import { useState } from 'react';
import { FocusPoint, Thumb, type SubjectPoint } from '@anicanon/sakuga/ui';

export function SeriesArt({ art }: { art: string }) {
  const [focus, setFocus] = useState<SubjectPoint>({ x: 0.5, y: 0.35 });
  return (
    <>
      <FocusPoint image={art} ratio="16:9" value={focus} onChange={setFocus} />
      <Thumb image={art} ratio="1 / 1" focus={focus} />
    </>
  );
}
```

## Accessibility

A slider named by `label`, read as its point ("31% across, 55% down", `focusAt`) and described by its keys ("Drag the point, or use the arrow keys; Shift moves it further.", `focusKeys`). One Tab stop; the arrow keys move the point. In forced colours the ring is drawn in Highlight.

Used on: Web
Version: 1.0
