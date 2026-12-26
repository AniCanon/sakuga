# SlideBars

SlideBars picks the slide a slideshow shows: a bar per slide, at the hero's foot, with the slideshow's pause beside them.

## When to use

Use it for picking the slide of a slideshow that turns by itself: the featured stories on a home page.

- Not for pages of a list: use `Pagination`.
- Not for moving through a video: use `Scrubber`.
- Not for steps of a flow: use `Stepper`.
- Not for a row of cards that pages sideways: use `Shelf`.

## How it works

- The current bar is pressed and fills over the slide's time (`duration`, 9 s by default, linear: it is time passing). Paused, it is full and still. The page moves to the next slide when its time is up; SlideBars only draws it.
- Pressing a bar shows that slide. The bars are one Tab stop: Tab reaches the current one, Left and Right (Up and Down too) move to the previous or next slide and show it, Home and End the first and last.
- `onPause` puts the pause button after the bars; it reads "Pause slideshow", then "Play slideshow". `children` sit after it (Unmute trailer).
- `paused` is the viewer's own pause, from the pause button: the bar is full and still and the button reads "Play slideshow".
- `held` is the page's hold, while the pointer or focus is on the hero, while a layer is open over it (More info) and while the tab is hidden: the bar stops filling where it is and goes on from there when the hold ends. The button keeps the viewer's own state; a hold never turns it to Play. The page stops its own timer for the hold too, and keeps the time left.
- Under reduced motion the page never moves on by itself: pass `paused`, and the current bar is full and still.
- It sits on art: the track is `bg-unplayed-media` and the fill `text-on-media`, as a player's played line.
- Tokens: `slides-gap`, `slides-bars-gap`, `slides-bar-width` (40, the hit area), `slides-bar-height` (28; `slides-bar-height-touch`, 44, on a touch screen), `slides-track-height`, `slides-duration`, `slides-pause-icon-size`.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `slides` | `object[]` | required | One per slide; `label` names it ("Show" and the label). |
| `slides[].label` | `string` | required |  |
| `current` | `number` | required | The slide showing. |
| `onPick` | `(index: number) => void` |  | A bar pressed, or the arrows, Home or End: the slide to show. |
| `paused` | `boolean` |  | The viewer paused: the current bar full and still, the button reads Play. |
| `held` | `boolean` |  | The page holds the slideshow (pointer or focus on the hero, a layer open over it, the tab hidden): the fill stops where it is and goes on from there when the hold ends; the button keeps the viewer's own state. |
| `onPause` | `() => void` |  | With it, the pause (and play) button sits after the bars. |
| `duration` | `number` |  | The slide's time in ms; default 9000 (`slides-duration`). |
| `cycle` | `number` |  | Restarts the current bar's fill when the same slide shows again. |
| `label` | `string` |  | Names the group. Default "Slides". |
| `children` | `ReactNode` |  | More controls after the pause (Unmute trailer). |
| `className` | `string` |  | Extra class on the root element. |

## Example

```tsx
import { SlideBars } from '@anicanon/sakuga/ui';

export function SlideBarsExample() {
  return <SlideBars slides={[{ label: 'EBA' }, { label: 'Pub Club' }]} current={0} onPick={() => {}} onPause={() => {}} />;
}
```

## Accessibility

A group named by `label` (default "Slides"); each bar is a button named "Show" and the slide's label, `aria-pressed` on the current one; the bars are one Tab stop that the arrow keys, Home and End move through, showing each slide as they go; the pause is a button after them, "Pause slideshow" or "Play slideshow". Gap: the slide that shows is not announced; the page's hero region says it.

Used on: Web, iOS, Android
Version: 1.1
