# CommentField

Where a viewer writes a comment: their face, a field that grows with the words, and Post.

## When to use

Use it above or below a list of `Comment`.

## How it works

- Post shows once there are words and stays off until then. Return posts too, as does Cmd or Ctrl and Return; Shift and Return makes a new line. Return never posts while an input method is still composing the words, and an empty field posts nothing. No hint under the field says so. `busy` holds it while it posts. `onCancel` adds Cancel beside it.
- `signedOut` puts "Sign in to comment" and Sign in in place of the field. `off` puts the reason comments are closed ("Comments are off for this episode") in place of all of it.
- It sits at the top of a comment list on a desk, and at the foot of the comments sheet on a phone, above the keyboard.
- Touch: on a touch screen (`pointer: coarse`) the text you type is 16 px, from `--field-touch-font-size`, so Safari on iPhone doesn't zoom the page when the field takes focus. Desk sizes don't change.

### Differs from the design

- The writing area follows the root text size, including when the text grows while a comment is being written.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `image` | `string` |  | The viewer's face; without it, `initial`. |
| `initial` | `string` |  | Shown in the circle until there is a face. |
| `name` | `string` |  | The viewer's name, for their face. |
| `placeholder` | `string` |  | The field's words while it is empty, and its name. Default "Add a comment". |
| `value` | `string` |  | The words to start with. |
| `onChange` | `(text: string) => void` |  | Called as the words change. |
| `onSubmit` | `(text: string) => void` |  | Called with the words, trimmed, on Post or Return (Cmd/Ctrl and Return too); the field then empties. Shift and Return makes a new line. |
| `submitLabel` | `string` |  | Post's label. Default "Post". |
| `onCancel` | `() => void` |  | Adds Cancel beside Post; it empties the field. |
| `busy` | `boolean` |  | Holds the field and Post while it posts. |
| `signedOut` | `object` |  | Signed out: "Sign in to comment" and Sign in, in place of the field. |
| `signedOut.label` | `string` |  |  |
| `signedOut.onSignIn` | `() => void` |  |  |
| `off` | `string` |  | Why comments are closed, in place of all of it. |
| `className` | `string` |  | Extra class on the root element. |

## Example

```tsx
import { CommentField } from '@anicanon/sakuga/ui';

export function WriteComment({ face, posting, onPost }: { face: string; posting: boolean; onPost: (text: string) => void }) {
  return <CommentField image={face} name="Kiko" busy={posting} onSubmit={onPost} />;
}
```

## Accessibility

The field is named by its placeholder ("Add a comment"); Post is a submit button. Signed out, Sign in is a button after the words that ask for it.

Used on: Web, iOS, Android
Version: 1.1
