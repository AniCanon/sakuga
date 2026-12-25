# Comment

One comment on an episode, a short or an issue: who wrote it, when, the words, and a like.

## When to use

Use it in a list of comments under an episode, beside a short or at the end of an issue.

- Not for a conversation with Maki: use `ChatMessage`.
- Not for a note on the creator's own work: use `ProposalCard` or `MakiFinding`.

## How it works

- The face (`image`, or `initial` until there is one), the `name` (a link to their page with `href`) and `time` ("2 h", "Yesterday") on one line; a creator's own comment carries `badge` ("Creator").
- The words wrap anywhere and keep their line breaks. Past `lines` (4) they stop with Read more, which shows the rest in place; `lines={0}` shows it all.
- The like is a plain heart (`liked`, `onLike`) with its count beside it (`likes`, already worded: "1.2K"); pressed, it is the one accent on the comment. Without `onLike`, where nobody can press it, the likes are only read: a still heart with the count, and nothing when there are none. On the viewer's own comment (`own`) the heart stays and works the same.
- `menu` is the comment's own ⋯ at the end of its line: Report for anyone's; Delete (tone danger) on your own, which asks before anything goes.
- `pinned` ("Pinned by Aya Mori") sits above the one comment a creator pins. `pending` dims it while it posts ("Posting…"); `failed` says it couldn't be posted, with Try again.
- `hidden` is a comment the series' owner or an editor hid, as its author sees it; nobody else is sent it. A line above it says "Only you can see this. The creator hid it." (or the words passed), with an eye; its like and ⋯ stay. The owner's or an editor's ⋯ carries Hide and Show.
- Comments are flat: a reply is a comment of its own, so a thread never steps inward on a phone.


### Differs from the design

- While `pending`, the comment's picture and words dim and "Posting…" stays at full strength: the design dimmed the whole comment, which took "Posting…" below readable contrast.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `name` | `string` | required | Who wrote it. |
| `image` | `string` |  | Their face; without it, `initial`. |
| `initial` | `string` |  | Shown in the circle until there is a face. |
| `href` | `string` |  | Their page: the face is a link to it. |
| `time` | `string` |  | When, already worded: "2 h", "Yesterday". |
| `text` | `string` | required | The words; they wrap anywhere and keep their line breaks. |
| `lines` | `number` |  | Lines shown before Read more. Default 4; 0 shows it all. |
| `likes` | `string \| number` |  | The like count, already worded: "1.2K". |
| `liked` | `boolean` |  | The viewer liked it: the heart is pressed. |
| `onLike` | `() => void` |  | Called when the heart is pressed. Without it the likes are only read: a still heart and the count, and nothing when there are none. |
| `own` | `boolean` |  | The viewer wrote it: the heart is named for this comment, not for them. |
| `badge` | `string` |  | Beside the name: "Creator" on a creator's own comment. |
| `pinned` | `string` |  | Above the comment a creator pins: "Pinned by Aya Mori". |
| `hidden` | `boolean \| string` |  | Hidden by the owner or an editor, as its author sees it: "Only you can see this. The creator hid it.", or these words. Nobody else is sent it. |
| `menu` | `object` |  | The comment's own ⋯: Report, or Delete on your own. |
| `menu.label` | `string` |  |  |
| `menu.items` | `MenuProps['items']` | required |  |
| `menu.items[].label` | `string` | required |  |
| `menu.items[].icon` | `IconName` |  |  |
| `menu.items[].href` | `string` |  |  |
| `menu.items[].onClick` | `MouseEventHandler` |  |  |
| `menu.items[].tone` | `'danger'` |  | Can't be taken back (Delete): the danger tone. |
| `menu.items[].checked` | `boolean` |  | One choice among several: true draws a check at its end and it reads as checked; false reads as not checked. Left out, the item is an action. |
| `menu.items[].separated` | `boolean` |  | A rule before it, to set it apart. |
| `menu.items[].disabled` | `boolean` |  |  |
| `menu.items[].trailing` | `ButtonTrailing` |  | A value at the row's end, as on Button: what the action costs, its mark hidden from a screen reader and its label read after the value. |
| `menu.open` | `boolean` |  |  |
| `pending` | `boolean` |  | Dimmed, "Posting…", while it posts. |
| `failed` | `object` |  | It couldn't be posted: says so, with Try again. |
| `failed.onRetry` | `() => void` |  |  |
| `className` | `string` |  | Extra class on the root element. |

## Example

```tsx
import { Comment } from '@anicanon/sakuga/ui';

export function OneComment({ face, liked, onLike }: { face: string; liked: boolean; onLike: () => void }) {
  return <Comment name="Kiko" image={face} time="2 h" text="That toast. I wasn’t ready." likes="1.2K" liked={liked} onLike={onLike} />;
}
```

## Accessibility

An article named "Comment by {name}". The like is a toggle button with one name, "Like {name}’s comment" ("Like this comment" on your own), liked or not: `aria-pressed` says whether it is liked, so it is read as "Like Ana’s comment, pressed" and never renamed "Unlike"; the count beside it is hidden, since the button says it. Without `onLike` there is no button, and the likes read as "12 likes". The ⋯ is a button named "More for {name}’s comment" with a menu popup. Read more is a button; the hidden words are read in full by a screen reader.

Used on: Web, iOS, Android
Version: 1.2
