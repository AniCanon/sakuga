# CommentPin

CommentPin is a comment left on one spot of a page or a frame: a pin in its writer's ink where it was left, with their initial or face, and the thread beside it while it is open. It sits inside a positioned page (`MangaPage`, a `Monitor`) at `x` and `y`, in percent.

## When to use

Use it for a note that stays on one spot of a page or a take until someone resolves it.

- Not for a short live note that fades: use `PeerPointer`.
- Not for a note on a whole page or take, not one spot: use `Comment` in the inspector.
- Not for a check to tick: use `Slip`.

## How it works

- `count` is the replies after the first comment; the pin shows how many comments there are in all.
- Its children are the thread: `Comment`s, then a `CommentField` to reply. `onResolve` adds Resolve at the thread's foot.
- The thread opens on the pin's end side; pass `side="start"` when the pin is near the page's end edge.
- `ink` is the writer's peer ink, the same as their `PeerPointer` and `Presence` dot.
- `open` and `onOpenChange` control it; left out, a press opens and closes it.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `name` | `string` | required | Who left it, read as "Comment from {name}". |
| `initial` | `string` |  | Shown when there is no `image`; default their name's first letter. |
| `image` | `string` |  | Their face. |
| `ink` | `number` |  | Their peer ink, 1–4, the same as their PeerPointer and Presence dot. |
| `x` | `number` |  | Percent of the page, from its left. |
| `y` | `number` |  | Percent of the page, from its top. |
| `count` | `number` |  | Replies after the first comment; the pin shows how many comments there are in all. |
| `side` | `'start' \| 'end'` |  | Opens the thread on the pin's start side, for a pin near the page's end edge. Default `end`. |
| `open` | `boolean` |  | Whether the thread is open; left out, a press opens and closes it. |
| `onOpenChange` | `(open: boolean) => void` |  | Called when a press, or Escape, opens or closes it. |
| `onResolve` | `() => void` |  | Adds Resolve at the thread's foot. |
| `label` | `string` |  | Names the pin in place of "Comment from {name}, {count} replies". |
| `title` | `string` |  | Names the thread. Default "Comments". |
| `children` | `ReactNode` |  | The thread: Comments, then a CommentField to reply. |
| `className` | `string` |  | Extra class on the root element. |

## Example

```tsx
import { CommentPin } from '@anicanon/sakuga/anicanonkit';
import { Comment, CommentField } from '@anicanon/sakuga/ui';

export function Pinned({ resolve }: { resolve: () => void }) {
  return (
    <CommentPin name="Ana" ink={2} x={62} y={30} count={1} onResolve={resolve}>
      <Comment name="Ana" time="2 min" text="The rain should start here." />
      <Comment name="Bo" time="now" text="Agreed." />
      <CommentField placeholder="Reply" />
    </CommentPin>
  );
}
```

## Accessibility

The pin is a button named "Comment from {name}", with "{count} replies" when there are any, that says whether its thread is open. The thread is a dialog named "Comments" (or `title`); Escape closes it and gives focus back to the pin. The face and count on the pin are hidden; the pin keeps a 44px target. In forced colours the pin has a border.

Used on: Web
Version: 1.0
