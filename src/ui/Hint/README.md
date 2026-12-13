# Hint

Hint is a control's name and the key that does the same, over it: shown on hover after `hint-delay` and at once on keyboard focus, gone when the pointer leaves, focus moves or Escape is pressed. It never takes focus.

## When to use

Use it on a tool or icon whose glyph needs its name and shortcut once in a while: an editor's toolbar, a canvas's zoom controls.

- Not for what a field controls, with examples: use `FieldHelp`.
- Not for anything to press or read at length: use `Popover`.
- Not for words that must always show: write them on the control.

## How it works

- `label` is the control's name ("Dialogue"); `keys` the key ("T", "⌘Z"), drawn as a key.
- `side` puts it `top` (the default), `bottom`, `start` or `end` of the control: `end` beside a vertical rail.
- `open` shows it now, for a board.
- Nothing it sits in cuts it off: it is drawn in the browser's top layer, against the window, so a panel's scroll box or its edge (an inspector) never cuts it. Where its side runs off the window it turns to the other side, and along the control it is kept `hint-edge-margin` inside the window. A browser without a top layer keeps it beside the control, as before.
- An `IconButton` takes one through `hint` and `keys`; wrap anything else in `Hint`.
- Not for why a control is off: use `disabled` with `reason` on `Button`, `IconButton` or `PanelRow`, which a screen reader hears too.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `label` | `string` | required | The control's name ("Dialogue"). |
| `keys` | `string` |  | The key that does the same ("T", "⌘Z"). |
| `side` | `'top' \| 'bottom' \| 'start' \| 'end'` |  | Where it shows: over the control (default), under it, or at its start or end (`end` beside a vertical rail). |
| `open` | `boolean` |  | Shown now (a board). |
| `children` | `ReactNode` | required | The control it names. |
| `className` | `string` |  | Extra class on the root element. |

## Example

```tsx
import { Button, Hint } from '@anicanon/sakuga/ui';

export function HintExample() {
  return (
    <Hint label="Dialogue" keys="T">
      <Button variant="secondary">Dialogue</Button>
    </Hint>
  );
}
```

## Accessibility

The hint is hidden from screen readers: the control's own name says it, and `keys` sets `aria-keyshortcuts` on an `IconButton`. It shows on keyboard focus as on hover, and Escape hides it without moving focus. That Escape is the hint's alone, wherever focus is: the panel or dialog around it closes on the next one. It holds still under reduced motion. In forced colours it has a border.

Used on: Web
Version: 1.1
