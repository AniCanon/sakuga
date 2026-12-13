# PeerPointer

PeerPointer is someone else working on the same page: an arrow in their ink, their first name on a tag, and their note under it while it lasts.

## When to use

Use it for the people on the same page as you, live: their pointers, and the short notes they send with / that last a few seconds and aren't saved.

- Not for who is on the issue at all: use `Presence` in the header.
- Not for a note that stays on a page or a take: use `Comment`, or `Slip` for a check.
- Not for a page someone else is changing: say it in the tool panel and a `Slip`, as Lettering does.

## How it works

- It sits inside a positioned page (MangaPage, a Monitor) at `x` and `y`, in percent; left out, it flows in place.
- `ink` picks one of four peer inks, one per person in the order they joined; a fifth takes the first again.
- `note` and `time` show what they sent; children are the field you write one in, at your own pointer.
- "/" opens the note on your own pointer, a `TextField` in the pointer's ink: Enter posts it, Escape drops it. The note lives with the pointer and fades; it is never a balloon or a mark on the page.
- The inks are `peer-1` to `peer-4`, each with its `-fg` for the name and the arrow's edge, so the arrow reads over any art. Light and dark each have their own steps: every tag holds 4.5:1, every arrow 3:1.
- A note fades in on `motion-reveal`, and not at all with reduced motion. The app takes it away after its time.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `name` | `string` | required | Their first name, on the tag. |
| `x` | `number` |  | Percent of the page, from its left. Left out (with `y`), it flows in place. |
| `y` | `number` |  | Percent of the page, from its top. |
| `ink` | `number` |  | Which of the four peer inks: one per person, in the order they joined; a fifth takes 1 again. Default 1. |
| `note` | `string` |  | Their note, said once as it arrives. |
| `time` | `string` |  | When it came ("now"). |
| `children` | `ReactNode` |  | The field you write a note in, at your own pointer. |
| `className` | `string` |  | Extra class on the root element. |

## Example

```tsx
import { PeerPointer } from '@anicanon/sakuga/anicanonkit';

export function PeerPointerExample() {
  return (
    <PeerPointer name="Ana" x={40} y={22} ink={2} note="This panel next?" time="now" />
  );
}
```

## Accessibility

The arrow and the tag are hidden from screen readers; who is here is said by `Presence`. A note is a status, read once as "Note from Ana" and its words, politely. The field you write in is a normal TextField and takes focus when / opens it; Escape closes it. In forced colours the arrow and tag are CanvasText and the note has a border.

Used on: Web
Version: 1.2
