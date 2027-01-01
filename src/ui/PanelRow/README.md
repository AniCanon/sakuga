# PanelRow

PanelRow is a folded section: an icon, the section’s name and its current value, with the chevron that opens it, at the row's end with or without a value.

## When to use

Use it for a folded section of settings: its icon, its name and what it is set to (A4 · landscape), with the chevron that opens it.

- Not for several kinds of setting listed together, each opening its full choice: use `PropertyList`.
- Not for a card with its controls showing: use `Panel`.
- Not for one thing on a row of a list: use `ListRow`.
- Not for one setting on or off: use `Switch`.

## How it works

- `open` turns the chevron on `motion-fast`; `onClick` toggles it; `href` makes it a link to where the section is edited.
- The value says what is set (Close-up · push in · low), not a description.
- `disabled` is a section that can't be opened now: the row keeps its place and its edge, and its icon, name, value and chevron fade. Add `reason` so Tab still reaches it and it says why, as `Button` does.

### Differs from the design

- The row grows with the text. The value still shortens with an ellipsis when space runs out.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `icon` | `IconName` | required | The section's icon. |
| `title` | `string` | required | The section's name. |
| `value` | `string` |  | What the section is set to, e.g. "Close-up · push in · low". |
| `open` | `boolean` |  | Set only when the row opens its choice in place: then it is said to be open or closed (never on a link). |
| `href` | `string` |  | Makes the row a link to where the section opens. |
| `disabled` | `boolean` |  | The section can't be opened now. |
| `reason` | `string` |  | With `disabled`: why, in one sentence. The control then keeps its place in the tab order, does nothing, and shows the reason over it on hover, focus and a press. |
| `reasonOpen` | `boolean` |  | The reason shown now (a board). |
| `onClick` | `MouseEventHandler<HTMLElement>` |  | Opens the section, as the fold's closed state. |
| `className` | `string` |  | Extra class on the root element. |

## Example

```tsx
import { PanelRow } from '@anicanon/sakuga/ui';

export function PanelRowExample() {
  return (
    <PanelRow icon="sun" title="Light" value="Golden hour · rim from the left · warm haze" />
  );
}
```

## Accessibility

A button (a link with `href`) that Tab reaches; Enter runs `onClick`, and Space does too on a button. A screen reader hears its title and value, then, when `open` is given on a button, expanded or collapsed from it; the icon and chevron are hidden. `disabled` takes it out of the tab order. With `disabled` and `reason` it keeps its place in the tab order and is `aria-disabled`: Enter, Space and a press run nothing, its ring is drawn whole, and its reason is read after its name. In forced colours it has an edge, and an off row turns GrayText.

Used on: Web
Version: 1.1
