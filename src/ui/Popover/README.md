# Popover

Popover is a raised surface that floats over the page: a menu, a hover card, a small form.

## When to use

Use it for a raised surface anchored to what opened it: a menu, a hover card on a mention, a small form.

- Not for a list of options with search: use `Picker`.
- Not for a task that needs the page's whole attention: use `Dialog`.
- Not for the same choices on a phone: use `Sheet`.

## How it works

- `anchored` (default) pins it under its field: wrap the field in a relative container and put the Popover inside. Pass `anchored={false}` and a `style` with a position to place it yourself, as for a hover card on a mention.
- Content is yours. For a list of choices use `Picker`, which is a Popover with search and options.
- **Nothing it sits in cuts it off.** An anchored Popover is drawn in the browser's top layer, placed against the window under the box it hangs from: a scroll box or a clipped panel around it (a page rail, an inspector) never cuts it off, and it stays with that box while the page or the rail scrolls. It stays where it is in the page, so its theme, focus, Escape and a press outside work as before. A browser without a top layer keeps it in place, as before.
- **It stays inside the window.** Once open, an anchored Popover measures itself: past a side it slides back in, keeping `popover-edge-margin` (8 px) from the edge; past the bottom it opens upward when there is more room above, else it keeps the room below and scrolls. It refits when the window changes size and when fonts arrive. The control that opened it never moves. On a phone it slides back in from the sides the same way; a menu drawn there as a sheet keeps its place.
- **A Popover of choices opens on the current choice**, as Picker does: focus lands on the pressed or checked control, not the first one, so two options never read as two choices. A selected option in a list inside it (`aria-selected`) doesn’t count: the list keeps its own selection, and a search field first in the Popover keeps focus, as Picker needs.
- One Popover open at a time. Escape, a click outside and Tab out of it close it.
- With sound on, it plays the open sound as it arrives and the close sound as it leaves (README · Sound).
- It drops from its field on `motion-fast` with `ease-enter`. `open={false}` plays its exit (`motion-instant`, `ease-exit`) and then removes it.
- `onClose`: with it the popover takes focus while open, Escape or a press outside runs it, and focus goes back to what opened it. Without it the popover never moves focus (a hover card).
- `onKeyDown` gets the keys pressed inside it, before its own Escape.
- `id` goes on the surface, so the control that opens it can name it in `aria-controls`.
- On a phone a floating Popover (a menu, a Picker) holds the page behind it still while it is open, as a Dialog does; on a desk the page stays live. One inside the page (`anchored={false}`) never holds it.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `id` | `string` |  | The surface's id, for a control's aria-controls (SideNav's switcher). |
| `open` | `boolean` |  | false plays its exit, then it unmounts. Default true. |
| `onKeyDown` | `KeyboardEventHandler` |  | Keys pressed inside it, before its own Escape. |
| `onClose` | `() => void` |  | With it, the popover takes focus while open; Escape or a press outside runs it, and focus goes back. |
| `anchored` | `boolean` |  | Pinned under what opened it (default): wrap that in a relative container and put the Popover inside. It stays inside the window: it moves sideways off an edge, opens above where there is more room there, and scrolls where neither side holds it. `false` places it by `style`. |
| `align` | `'start' \| 'end'` |  | Anchored with its own width, lined up with the anchor's start or end edge (default: the anchor's width). |
| `label` | `string` |  | Names the surface for screen readers. |
| `role` | `string` |  | The surface's role (default dialog), e.g. menu. |
| `style` | `CSSProperties` |  | Inline style on the root element. |
| `children` | `ReactNode` |  | Its content: a menu, a small form, a hover card. |
| `className` | `string` |  | Extra class on the root element. |

## Example

```tsx
import { Popover } from '@anicanon/sakuga/ui';

export function PopoverExample() {
  return (
    <Popover label="More" align="end" style={{ padding: 14 }}><span>Lined up with the end edge.</span></Popover>
  );
}
```

## Accessibility

A dialog named by `label` (`role` changes the role). With `onClose` it takes focus while open (its first control, else itself), and a press on its words keeps focus inside; Escape, a press outside or Tab out of it runs `onClose`, and after Escape focus goes back to what opened it; without `onClose` it never moves focus.

Used on: Web
Version: 1.5
