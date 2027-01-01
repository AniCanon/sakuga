# SliderRow

SliderRow is a labelled value on a track: the name, the track (0–100, or `min` to `max` by `step`) and the readout as a person reads it (`+0.2`, `−3 dB`, `100%`, or a word).

## When to use

Use it for a value set by feel on a track, with its readout in the unit people use: colour, volume, opacity and loudness in the editor.

- Not for a value where one unit matters, such as 1px or 2°: use `NumberField`.
- Not for one setting on or off: use `Switch`.
- Not for the playhead of a video: use `Scrubber`.

## How it works

- `disabled` dims the track.
- Used in the editor for colour, volume, opacity and loudness.
- The readout is in the unit people use, never the raw 0–100. With `start` or `size="lg"` it may be a word ("Very fast"): its column grows with it and the word never wraps.
- `spoken` is the value as a screen reader says it, for a readout whose sign or short form reads badly aloud: "plus 40" for "+40". Give it in the page's language; what shows doesn't change.
- `onChange` makes the track draggable and arrow-key operable (Shift moves 10). The thumb grows under the pointer and follows it with no easing. Under a finger it takes a tap, or a drag once the finger has gone 8 px and more sideways than up or down; a swipe up or down that starts on the track scrolls the page and changes nothing. A mouse and a pen move it at once.
- `start` says where the value began, for a setting that starts somewhere. Once the value has moved, a mark stands at the start and a line runs from it to the knob; at the start there is neither. A drag that comes within 3 of the start rests on it (on a track finer than 1, within three steps). The keys never rest: each press moves one step.
- `onSettle` hears once, with the value, when a change is finished: the drag ended, or the key was let go. Use it for an undo step or a save, and `onChange` for what follows the knob. A press that moves nothing settles nothing, and a drag the system cancels puts the value back and settles nothing.
- `valueWidth`, in rem, gives the readout a width of its own. Use it, the same on every row, for a set of sliders where some readouts are words: every track is then the same length. The readout stays at the end, a longer one wraps to a second line centred on the track, and nothing is cut. The name, the widths and the words follow the page's text size; where they no longer fit on one line, the readout goes below. `size="lg"` has no use for it.
- `size="lg"` sets the name and the readout above the track, with a 28 px knob and a 44 px target. Use it where one setting shows at a time, as on a phone.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `label` | `string` | required | What it sets; names the slider. |
| `value` | `number` | required | Where it stands on the track, from `min` to `max`. |
| `readout` | `string` | required | As people read it: "+0.2", "−3 dB", or a word ("Loud"). |
| `spoken` | `string` |  | What a screen reader hears for the value, where signs or short forms read badly aloud: "plus 40" for "+40". It hears `readout` when left out. |
| `min` | `number` |  | The track's first value. Default 0. |
| `max` | `number` |  | The track's last value. Default 100. |
| `step` | `number` |  | What one arrow key moves it by, and what a drag rounds to. Default 1. |
| `start` | `number` |  | Where it began, for a setting that starts somewhere: once the value has moved, a mark stands there with a line from it to the knob, and a drag that comes within 3 of it rests on it. |
| `size` | `'lg'` |  | `lg` sets the name and the readout above the track, with a larger knob on a 44 px target: one setting at a time, under a finger. |
| `valueWidth` | ``${number}rem`` |  | A width of its own for the readout, such as "4.5rem", so every row of a set has a track of one length: the readout stands at the end and wraps to a second line when it is longer, and the row grows with the page's text size. Not used with `size="lg"`. |
| `disabled` | `boolean` |  | Can't be moved. |
| `onChange` | `(value: number) => void` |  | Makes the track draggable and arrow-key operable; called with the value, from `min` to `max`. |
| `onSettle` | `(value: number) => void` |  | Called once with the value when a change is finished: the drag ended, or the key was let go. For an undo step or a save. |
| `className` | `string` |  | Extra class on the root element. |

## Example

```tsx
import { SliderRow } from '@anicanon/sakuga/ui';

export function SliderRowExample() {
  return (
    <SliderRow label="Opacity" value={80} readout="80%" />
  );
}
```

## Accessibility

A slider named by `label` that Tab reaches, its value spoken as `spoken`, or as the `readout` without it (the name and readout beside it are hidden, so neither is read twice); with `onChange`, arrows move it by one `step` (ten with Shift, or one on a track of few steps), Page Up and Page Down by ten in the same way, and Home and End to either end. The keys never rest on `start`. Without `onChange` it reads as read-only, and `disabled` takes it out of the tab order and marks it disabled.

Used on: Web
Version: 1.1
