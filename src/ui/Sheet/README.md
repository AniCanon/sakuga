# Sheet

Sheet is the bottom panel on phones for choices that belong to the current screen: audio and subtitles, reading direction.

## When to use

Use it for choices that belong to the current phone screen: audio and subtitles, reading direction, a row's menu.

- Not for the same choices on desktop: use `Popover`.
- Not for a task on desktop: use `Dialog`.
- Not for the app's main destinations: use `TabBar`.

## How it works

- It slides up from the bottom edge the way a phone's own sheet does: whole and opaque the entire way, never fading, on `sheet-open-duration` (500 ms) with `sheet-easing`, which moves quickly and settles without a bounce. Only the dim `sheet-scrim` behind it fades. It has a grab handle and a Done button. On the web it sits on the screen, not on the page, so it rises from the screen's foot however far the page is scrolled. Tapping the scrim, Escape or Done closes it: it slides back down, a little faster, on `sheet-close-duration` (320 ms), as the scrim fades out. With reduced motion it appears and goes in a short fade, without the slide.
- Drag it down to close. It follows the finger exactly, never animated, and the scrim lightens with it. Let go after a quick flick down (faster than 0.4 px per ms) or once it has travelled a quarter of its height, and it carries on down from where it is, on `sheet-close-duration` shortened to the distance left; let go short of that, or while moving back up, and it springs back on `sheet-easing`. Closing by drag runs `onClose`, like Done, the scrim and Escape.
- Pulled up past open it resists, moving less the further it is pulled (`sheet-drag-resistance`), and settles back on release.
- A drag on the handle or the head always moves the sheet. On a body that scrolls, the body scrolls until it is at its top, and only then does a pull down move the sheet; a drag never starts within 100 ms of the body scrolling, nor in the first half second while the sheet is rising. Inputs, selects, sliders and anything marked `data-sk-no-drag` (a scrubber, a sideways row) never start one, and neither does a press while text is selected. A mouse or pen drags by the handle.
- `closable={false}` while something would be lost: a drag down resists like the pull up and springs back, and the scrim and Escape don't close it. Done still runs `onClose`, so the screen decides.
- With reduced motion the drag still follows the finger; on release it closes in the short fade, or returns at once.
- It sits on the overlay layer (`sheet-layer`, with Dialog), over everything the page pins: a web TabBar, a header, a floating Notice. Nothing of the page draws over a Sheet or its Done.
- The selected option's fill slides within its group, and its check settles in.
- Group options with `Sheet.Group` (a short heading) and `Sheet.Option` (one choice, check on the selected one).
- It is never taller than the screen less a band of scrim to tap away; its groups scroll between the handle and Done, which stay put.
- `media` over video or manga pages, so it stays dark in either theme. Its title is `text-on-media`, a chosen row is `sheet-row-selected-bg-media`, a light wash you can see on the glass in both themes, and its check is `sheet-check-media`, the rose made for dark media.
- Desktop uses a popover menu for the same choices, not a sheet.
- It stays silent, on the web and in the apps (README · Sound).
- An option can hold a lead (a `CastAvatar`, a `Thumb`) and two lines of `Text`; the row grows past its 48 px when it needs to. `doneLabel={null}` drops Done when an option or a button below is the action.
- While it is open the page behind it holds still: a drag on the scrim, on its head or foot, or on a body that fits never scrolls the page, and the page is where it was when it closes. One lock for every open overlay, so a second one on top never releases the first's.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `open` | `boolean` | required | Whether it shows; it slides up on open and back down on close. |
| `title` | `string` | required | What the choices are ("Audio and subtitles"); names the sheet. |
| `onClose` | `() => void` |  | Runs on Done, a drag down, a tap on the scrim and Escape. |
| `closable` | `boolean` | `true` | false while something would be lost (unsaved input): a drag down resists and springs back, and the scrim and Escape don't close it. Done still runs onClose. |
| `media` | `boolean` |  | Over video or manga pages: stays dark in either theme. |
| `doneLabel` | `string \| null` |  | null drops Done, when an option or a button below is the action. |
| `children` | `ReactNode` | required | Its Sheet.Groups, which scroll between the handle and Done. |
| `className` | `string` |  | Extra class on the root element. |

## Example

```tsx
import { useState } from 'react';
import { Sheet } from '@anicanon/sakuga/ui';

export function AudioAndSubtitles({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [audio, setAudio] = useState('Japanese');
  const [subtitles, setSubtitles] = useState('English');
  return (
    <Sheet open={open} media title="Audio and subtitles" onClose={onClose}>
      <Sheet.Group title="Audio">
        {['Japanese', 'English'].map((x) => <Sheet.Option key={x} selected={audio === x} onSelect={() => setAudio(x)}>{x}</Sheet.Option>)}
      </Sheet.Group>
      <Sheet.Group title="Subtitles">
        {['English', 'Português', 'Off'].map((x) => <Sheet.Option key={x} selected={subtitles === x} onSelect={() => setSubtitles(x)}>{x}</Sheet.Option>)}
      </Sheet.Group>
    </Sheet>
  );
}
```

## Accessibility

Dragging is never the only way to close: Done, Escape and a tap on the scrim stay, and the handle stays hidden from assistive tech (Done is the button). A modal dialog named by `title`: focus moves to the chosen option, a selected Sheet.Option or else a selected Chip (else the first control), Tab and Shift+Tab stay inside it, Escape, Done or a tap on the scrim run `onClose`, and focus goes back to what opened it. Sheet.Group is a group named by its `title`, and each Sheet.Option is a toggle button, "pressed" when selected, with its check hidden.

Used on: iOS, Android
Version: 1.8
