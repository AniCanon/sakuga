# Presence

Presence is who is working on the same issue right now: a dot for each person in their peer ink, with their initial or face, in the editor's header. Past `max` (default 3) the rest are a count, "+2".

## When to use

Use it for the people on the same issue as you, live, in the editor's header.

- Not for where each of them is on the page: use `PeerPointer`.
- Not for a series' cast: use `CastStack`.
- Not for a comment someone left: use `CommentPin`.

## How it works

- `people` are `{ name, initial, image, ink }`. `ink` is the same one their `PeerPointer` and `CommentPin` use, so a person keeps one colour everywhere; left out, it is their place in the list.
- Only people here now. Who can open the issue at all is Share's list, not this.
- It sits after the title, before the actions, and takes no clicks: a face is not a button.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `people` | `PresencePerson[]` | required | Who is here now, the newest last. |
| `people[].name` | `string` | required | Their name, read as "{name} is here". |
| `people[].initial` | `string` |  | Shown when there is no `image`; default their name's first letter. |
| `people[].image` | `string` |  | Their face. |
| `people[].ink` | `number` |  | Their peer ink, 1–4, the same as their PeerPointer and CommentPin; default their place in the list. |
| `max` | `number` |  | Dots before the rest are a count. Default 3. |
| `label` | `string` |  | Names the list. Default "Who’s here". |
| `className` | `string` |  | Extra class on the root element. |

## Example

```tsx
import { Presence } from '@anicanon/sakuga/anicanonkit';

export function Here({ ana }: { ana: string }) {
  return <Presence people={[{ name: 'Ana', image: ana, ink: 2 }, { name: 'Bo', ink: 3 }, { name: 'Cy' }, { name: 'Di' }, { name: 'Ed' }]} />;
}
```

## Accessibility

A list named "Who’s here" (or `label`): each person reads "{name} is here", and the count "2 more here". The initials and faces are hidden; the dots are never focusable. In forced colours each dot has a border.

Used on: Web
Version: 1.0
