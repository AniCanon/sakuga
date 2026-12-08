# ToolPreview

ToolPreview is what a tool is making, drawn on the page while it works and gone when it lets go: the box of a new panel with its size, or the line of a balloon's tail being dragged. It sits inside a positioned page, in percent of it.

## When to use

Use it while a tool is drawing on a manga page: a panel, a balloon's tail, a sound effect's box.

- Not for an item already made and selected: use `MangaPage` `selection`.
- Not for a layout offered to accept or decline: use `MangaPage` `proposal`.

## How it works

- `box` draws the accent outline with its four corner handles; `label` tags it ("New panel 6.3 · 44 × 28%").
- `line` draws a dashed line `from` one point `to` another, with a dot at its end; `label` tags the end ("Drag the tail to whoever speaks").
- The accent is `brand-600` on the paper in both themes, so it reads on the page at night too.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `box` | `object` |  | The box being drawn, in percent of the page: an accent outline with four corner handles. |
| `box.x` | `number` | required |  |
| `box.y` | `number` | required |  |
| `box.w` | `number` | required |  |
| `box.h` | `number` | required |  |
| `line` | `object` |  | A line being dragged, in percent of the page: dashed from one point to another, with a dot at its end. |
| `line.from` | `Point` | required |  |
| `line.from.x` | `number` | required |  |
| `line.from.y` | `number` | required |  |
| `line.to` | `Point` | required |  |
| `line.to.x` | `number` | required |  |
| `line.to.y` | `number` | required |  |
| `label` | `string` |  | Tags the box, else the line's end ("New panel 6.3 · 44 × 28%"). |
| `className` | `string` |  | Extra class on the root element. |

## Example

```tsx
import { ToolPreview } from '@anicanon/sakuga/anicanonkit';

export function NewPanel() {
  return <ToolPreview box={{ x: 8, y: 40, w: 44, h: 28 }} label="New panel 6.3 · 44 × 28%" />;
}
```

## Accessibility

Hidden from screen readers, since it follows the pointer; the tool says what it made when it lets go. In forced colours the outline is Highlight.

Used on: Web
Version: 1.0
