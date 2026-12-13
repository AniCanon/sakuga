# Notice

A single line of context inside a page: something to know (info) or something that needs action (attention), with an optional action on the right, or under the words when it is narrow.

## When to use

Use it for one line of context inside a page: something to know, or something that needs action, with an optional action.

- Not for confirming that something finished: use `Toast`.
- Not for a failure where the content should be: use `EmptyState`.
- Not for a correction pinned to work on a sheet: use `Slip`.

## How it works

- `title` sits on its own line above the text; alone, it is the one line. Titles take no full stop.
- Not for errors that block, use the page state for those.
- Motion: state changes fade with `motion-fast`; entrances use `motion-base` and `ease-enter`.
- `floating` pins it to the foot of the window over the page, on the raised surface, a region named by its title: a choice the page waits on, such as cookie consent (Accept and Decline in the same weight, so saying no is as easy as yes, and Choose). It sits over the page's own bars and under Dialog and Sheet. One at a time; it leaves when answered. When narrow, its actions take a row of their own at equal widths.
- **attention is amber:** a wash of `warning-subtle` with the `warning` mark. It asks for a second look; it never stands for something irreversible, which is what the brand colour says. Words stay `text-primary`. Mark contrast: light 4.6:1, dark 7.5:1 on its wash.

### Differs from the design

- In forced colours a `floating` notice has an edge, as `Toast` and `Dialog` do; the design draws none, and its shadow is gone there.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `tone` | `'info' \| 'attention'` | `'info'` | `info` (default) or `attention`. |
| `floating` | `boolean` |  | Pinned to the foot of the window over the page, a region named by its title: a choice the page waits on, such as cookie consent. Its actions take their own row when narrow. |
| `icon` | `IconName` |  | Defaults by tone: info, or warning for attention. |
| `media` | `ReactNode` |  | Drawn in place of the icon, e.g. a Loader. |
| `title` | `string` |  | Bold, on its own line above the text; alone, it is the one line. Titles take no full stop. |
| `text` | `string` |  | The line of context. |
| `children` | `ReactNode` |  | The action, usually a small Button: beside the words while they keep about 56 spaces (`notice-body-min-width`), under them when the Notice is narrower. |
| `className` | `string` |  | Extra class on the root element. |

## Example

```tsx
import { Notice } from '@anicanon/sakuga/ui';

export function NoticeExample() {
  return (
    <Notice title="Build changed." text="New looks use it." />
  );
}
```

## Accessibility

Not focusable itself; the title and text read in place, the icon is hidden, and any action in it takes focus. With `tone` "attention" it says its title and text once, through the page’s one live region, when it appears, with a full stop between them when the title has none: a status role on words there from the start is rarely read. A loader passed as `media` keeps its name.

Used on: Web, iOS, Android
Version: 1.3
