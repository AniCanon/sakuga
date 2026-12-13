# MonitorBar

MonitorBar is the bar under the editor's picture: the transport, the timecode, the edit buttons and what sits at the end.

## When to use

Use it under `Monitor` or `CanvasStage` in `EditorShell`.

- Not for a bar of tools that floats over the canvas: use `FloatingToolbar`.
- Not for the status line at the bottom of a view: use `StatusBar`.

## How it works

- `slot="transport"` holds play and the frame steps; `timecode` follows it; the edit buttons go in as children; `slot="end"` holds what sits at the right (zoom, fit).
- `timecodeHint` is the whole of a timecode the bar has no room for, such as a page's full title: the timecode is cut with an ellipsis and a `Hint` over it shows the rest.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `timecode` | `string` |  | Where the playhead is, after the transport. |
| `timecodeHint` | `string` |  | The whole of a timecode the bar has cut (a page's full title): a Hint over it, and what is read in its place. |
| `children` | `ReactNode` |  | Slots: transport, end. Children are the edit buttons. |

## Example

```tsx
import { MonitorBar } from '@anicanon/sakuga/anicanonkit';
import { Button, IconButton } from '@anicanon/sakuga/ui';

export function MonitorBarExample() {
  return (
    <MonitorBar timecode="2:41 + 04f">
      <span slot="transport"><IconButton variant="plain" icon="skip-back" label="A frame earlier" /><IconButton variant="plain" icon="play" label="Play" /><IconButton variant="plain" icon="skip-forward" label="A frame later" /></span>
      <Button variant="ghost" size="sm">Split</Button>
      <Button variant="ghost" size="sm">Trim</Button>
      <span slot="end"><Button variant="ghost" size="sm">Fit</Button></span>
    </MonitorBar>
  );
}
```

## Accessibility

A row with no role of its own: its buttons are in order (transport, edit buttons, end), the timecode is read as text (the whole `timecodeHint` when given) and the separator is hidden. Gap: the hint shows under a pointer, not on keyboard focus, as the timecode takes none; the page's name also stands in the header.

Used on: Web
Version: 1.1
