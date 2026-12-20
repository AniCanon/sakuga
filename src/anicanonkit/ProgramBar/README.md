# ProgramBar

ProgramBar is the whole cut at a glance, as a filmstrip: every scene in planned proportion, showing its own pictures, so a short, a 26-minute episode and a two-hour film read the same way. It also shows the window the Timeline shows, the playhead, and numbered note `marks` from screening.

## When to use

Use it for the whole cut at a glance: its sections in planned proportion, the window the Timeline shows, the playhead and numbered notes from screening.

- Not for the cut's tracks to edit: use `Timeline`.
- Not for the playhead of an episode or a short being watched: use `Scrubber`.
- Not for how far something being made has come: use `Progress`.
- Not for moving through the story in story order: use `StoryScrubber`.

## How it works

- Each section is a scene: `label` names it ("#12 INT. The roof — Night"), `number` sits on a small solid chip (by default its place, counting from 1), and `image` is a still from its cut, repeated across its width. A scene not cut yet (`missing`) is an empty box with a hairline edge; a `partial` one shows its pictures dimmed.
- The strip fits the width it has: a 2 px gap parts two scenes only where both are wide enough to see it, a chip shows only where its number fits, and scenes not cut yet that are too thin to see join into one empty box.
- Pointing at a scene rings it and shows a card with its still, its name and its times; the readout starts with the scene the playhead is in ("#23 of 60"). At the end of what is cut, that is the last scene cut, not the first one waiting.
- A mark sits on its own rail above the bar, its number centred in its badge, with a hairline down to its exact point, as Timeline's markers do, so it never covers a scene.
- `onSeek(seconds)` makes the bar where the whole cut is moved through: a press puts the playhead there and a drag scrubs, a frame at a time (`seekStep`), never past `duration` (planned time with nothing cut cannot be played). The playhead becomes a slider: an arrow moves it a second, Shift and an arrow ten, Home and End go to the ends, and with scenes Page Up and Page Down go to the next scene's start or back to this scene's or the one before. While the playhead has keyboard focus, its scene's card shows, with the two keys.
- It earns its row only when it carries something the Timeline's ruler under it does not: `sections`, note `marks`, `planned` time not cut yet (`planned` past `duration`), or the `window` of a Timeline zoomed to part of the program. Without any of them it draws nothing, and the ruler is the one bar: a short with one take, a cut with nothing written, never two bars that scrub the same span.
- Times past an hour read h:mm:ss ("1:02:10"), the same as Timeline's.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `duration` | `number` | required | The cut's length so far, in seconds. |
| `planned` | `number` |  | Its planned length, in seconds, which the bar spans; `duration` without it. |
| `total` | `string` |  | The total read as text at the bar's end ("12:40 of 14:00"). |
| `playhead` | `number` |  | Where the playhead is, in seconds. |
| `onSeek` | `(seconds: number) => void` |  | A press or drag on the bar, or the playhead as a slider (an arrow a second, Shift ten, Page Up and Page Down a scene): the new time in seconds, never past `duration`. |
| `seekStep` | `number` |  | Default 1/24. |
| `seekLabel` | `string` |  | The slider's name. Default "Seek". |
| `window` | `object` |  | The part the Timeline shows, in seconds. |
| `window.start` | `number` | required |  |
| `window.length` | `number` | required |  |
| `sections` | `ProgramBarSection[]` |  | The scenes in order, in planned proportion. |
| `sections[].label` | `string` | required | Names the scene ("#2 INT. The roof — Night"), in its card and when said. |
| `sections[].start` | `number` | required |  |
| `sections[].length` | `number` | required |  |
| `sections[].state` | `'cut' \| 'partial' \| 'missing'` |  | `cut` (default), `partial` (with gaps, its pictures dimmed) or `missing` (not cut yet, an empty box). |
| `sections[].number` | `string \| number` |  | On its chip; its place, counting from 1, without it. |
| `sections[].image` | `string` |  | A still from its cut, repeated across it. A scene not cut yet shows no picture. |
| `marks` | `object[]` |  | Numbered notes from screening, at their time; `done` once handled. |
| `marks[].at` | `number` | required |  |
| `marks[].label` | `string` | required |  |
| `marks[].done` | `boolean` |  |  |
| `label` | `string` |  | Names the group; "The whole timeline" without it. |
| `className` | `string` |  | Extra class on the root element. |

## Example

```tsx
import { ProgramBar } from '@anicanon/sakuga/anicanonkit';

export function WholeCut({ onSeek }: { onSeek: (seconds: number) => void }) {
  return (
    <ProgramBar
      duration={400}
      planned={660}
      total="6:40 of 11:00"
      playhead={161}
      onSeek={onSeek}
      window={{ start: 140, length: 40 }}
      sections={[
        { label: '#1 INT. The flat — Day', start: 0, length: 110, image: '/stills/1.jpg' },
        { label: '#2 EXT. The roof — Night', start: 110, length: 160, state: 'partial', image: '/stills/2.jpg' },
        { label: '#3 EXT. The red line — Dusk', start: 270, length: 390, state: 'missing' },
      ]}
      marks={[{ at: 96, label: '1', done: true }, { at: 302, label: '2' }]}
    />
  );
}
```

## Accessibility

Not focusable without `onSeek`; a group named by `label` (default "The whole timeline"). Each scene's `label` is read with "partly cut" or "not cut yet", and a joined box reads every scene in it. Mark labels are read with "done", the window as "Timeline shows 0:30 to 1:00", the playhead as "Playhead at 0:42", then the readout. The chips and the card are not read, because the labels already say what they show. With `onSeek` the playhead is a slider named "Seek" (`seekLabel`) whose value reads "Playhead at 0:42"; Page Up and Page Down move a scene at a time. In forced colours every scene has an edge, the lit scene a Highlight outline and the playhead Highlight.

Used on: Web
Version: 2.0
