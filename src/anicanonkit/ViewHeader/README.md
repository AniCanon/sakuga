# ViewHeader

ViewHeader opens a production view: which view it is, its title and its meta, with the view's actions beside the title.

## When to use

Use it for the top of a production view: the view as an eyebrow, the title on one line, the meta under it, and the view's actions beside the title (Maki, then at most one primary; three is plenty, more go in a menu).

- Not for the top of an app page beside the SideNav: use `PageHeader`.
- Not for opening a shelf: use `SectionHeader`.
- Not for the head of a side panel or an inspector: use `PanelHeader`.
- Not for the editor's top bar with its timecode: use `EditorHeader`.
- Not for the top bar of a full-screen flow: use `FlowHeader`.

## How it works

- The view's name sits on top as a quiet `eyebrow`.
- The `title` keeps to one line, cut with an ellipsis.
- The `meta` sits under the title.
- The view's actions are children, one group beside the title: Maki, then at most one primary, the main one last.
- When the row can't hold the title's minimum width (`--view-header-title-min-width`) and the whole group, the group goes under the title, starting at its left edge. On a narrow view the group wraps within itself.
- An action never runs out of the view or under a side panel, and the title never shrinks to nothing.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `title` | `string` | required | The view's name, as its heading. |
| `eyebrow` | `string` |  | A small line over the title: the production it is part of. |
| `meta` | `string` |  | A quiet line beside the title: where it stands. |
| `children` | `ReactNode` |  | The view's actions: one group beside the title that wraps, and goes under the title when the row has no room for both. |
| `className` | `string` |  | Extra class on the root element. |

## Example

```tsx
import { ViewHeader } from '@anicanon/sakuga/anicanonkit';
import { Button } from '@anicanon/sakuga/ui';

export function ViewHeaderExample() {
  return (
    <ViewHeader eyebrow="Plan" title="#5 · Red Line · Sé station" meta="4 of 6 cuts approved · 0:52 of 0:55">
      <Button variant="secondary" size="sm">Ask Maki</Button>
      <Button variant="primary" size="sm">Approve 2 cuts</Button>
    </ViewHeader>
  );
}
```

## Accessibility

The title is a level-1 heading, with the eyebrow before it and the meta after it read as text; the actions stay in reading order after it, whichever line they sit on.

Used on: Web
Version: 1.1
