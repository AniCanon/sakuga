# Mark

AniCanon's mark, still and whole in the text's colour: what an empty picture shows. The loader is the same mark with its ring tracing.

## When to use

Use it where a picture is missing for good and the well says so: set it as the app's mark and `MediaCard` draws it over its words.

- Not for anything that waits: use `Loader`, the same mark with its ring tracing.
- Never drawn by hand in a well: set it once, `<Sakuga mark={AniCanonKit.Mark}>`, next to the loader.

## How it works

- The ring, the crescent and the moon dot sit exactly where the logo and the loader have them, in `currentColor`; the ring's stroke is the loader's track.
- In forced colours it draws in `CanvasText`.
- Without a mark set, an empty picture holds its words alone, so the core never draws a brand.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `size` | `number \| string` | `24` | Pixels, or a size token. |
| `className` | `string` |  | Extra class on the root element. |

## Example

```tsx
import { Mark } from '@anicanon/sakuga/anicanonkit';

export function MarkExample() {
  return (
    <Mark size={28} />
  );
}
```

## Accessibility

Hidden from screen readers; the words beside it say what it stands for.

Used on: Web, iOS, Android
Version: 1.0
