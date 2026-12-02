# Skeleton

Skeleton stands where content will come, in its shape: flat blocks on the fill that pulse slowly until the content arrives.

## When to use

Use it where a view inside another app's chat (an MCP App) waits for its content: the hosts ask for skeletons, not spinners.

- Not inside AniCanon, where a whole view loading shows the app's loader: use `Loader`.
- Not for one picture on its way in a card: use MediaCard `loading`.
- Not for a frame being drawn: use Thumb `drawing`.

## How it works

- `lines` draws text lines, the last one shorter; `ratio` ("16/9") or `height` draws a picture's block; `round` a portrait.
- Lay it out as the content will lie, so nothing jumps when it arrives. The region that holds it is `aria-busy`; the blocks are hidden.
- The pulse is an opacity breath on `motion-slower` twice over; still under reduced motion. Never a sweeping gradient.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `lines` | `number` |  | Text lines, the last one shorter. |
| `width` | `number \| string` |  | The block's width, or the lines' together. |
| `height` | `number \| string` |  | The block's height. |
| `ratio` | `string` |  | A picture's block, e.g. "16/9". |
| `round` | `boolean` |  | A portrait: the block is round. |
| `className` | `string` |  | Extra class on the root element. |

## Example

```tsx
import { Skeleton } from '@anicanon/sakuga/ui';

export function SkeletonExample() {
  return (
    <div aria-busy="true">
      <Skeleton ratio="16/9" width={160} />
      <Skeleton lines={3} />
    </div>
  );
}
```

## Accessibility

Hidden from screen readers; the region holding it is busy and says once that it is loading.

Used on: Web
Version: 1.0
