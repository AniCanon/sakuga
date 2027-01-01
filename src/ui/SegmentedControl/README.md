# SegmentedControl

SegmentedControl switches between two to five views of the same thing: Following / For you, List / Grid, a day, a week or a month.

## When to use

Use it for switching between two to five views of the same thing (Following and For you, List and Grid), or a setting with two to five named values.

- Not for six options or more, or where five don't fit: use `Select`.
- Not for one setting that is on or off: use `Switch`.
- Not for narrowing a feed by kind: use `Chip`.
- Not for going to another part of the product: use `TabBar`.

## How it works

- 2–5 short options. Where the space is narrower than they need, use a Select instead. More than five is a list, not a segment.
- **fill** on the page; **media** when it floats over artwork or video (the shorts feed), the same surface as IconButton `media`. `glass` is its old name and draws the same.
- With sound on, a new choice plays the choose sound, by press, key or slide; pressing the chosen segment is silent (README · Sound).
- The selected segment uses `segmented-item-active-bg`, drawn as one indicator that slides to the new segment on `motion-base`; each segment is a button with `aria-pressed`, inside a group named by `label`.
- With `onChange`, slide from the selected pill: it moves to the segment under the pointer, and letting go chooses that segment. It steps from segment to segment, rather than following the pointer exactly, so the label inside it always reads. A press still picks a segment.
- `disabled` when no option can be chosen now (Publish while the issue is going out): every segment is disabled, the pill can't slide, and the control sits at `field-disabled-opacity`, the chosen segment still showing. Say why nearby.
- `media`'s unselected words are `segmented-glass-item-fg` in both themes, never the page's.

### Differs from the design

- Each segment grows taller with its label. The labels stay on one line and the sliding pill follows the selected segment’s height.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `options` | `object[]` | required | Up to 5 short labels; each value is its label without one. Where the space is narrower than they need, use a Select instead. |
| `options[].label` | `string` | required |  |
| `options[].value` | `string` |  |  |
| `value` | `string` | required | The one chosen. |
| `onChange` | `(value: string) => void` |  | Called with the value chosen. |
| `label` | `string` | required | Names the control. |
| `variant` | `'fill' \| 'media'` |  | media: over a picture or video, the same surface as IconButton media (the design's pages may still pass its old name, glass, which draws the same). |
| `fullWidth` | `boolean` |  | Takes its column's width. |
| `disabled` | `boolean` |  | No option can be chosen now: every segment is disabled and the control is dimmed to --field-disabled-opacity. |
| `className` | `string` |  | Extra class on the root element. |

## Example

```tsx
import { useState } from 'react';
import { SegmentedControl } from '@anicanon/sakuga/ui';

export function Feed() {
  const [feed, setFeed] = useState('For you');
  return <SegmentedControl label="Feed" value={feed} onChange={setFeed} options={[{ label: 'Following' }, { label: 'For you' }]} />;
}
```

## Accessibility

Tab focuses each option; Enter or Space picks it. A screen reader hears the group's `label`, then each option as a button, "pressed" when selected. Dragging the pill is for the pointer; Enter or Space on an option does the same. With `disabled` every option is a disabled button and Tab skips them.

Used on: Web, iOS, Android
Version: 1.3
