# TextField

A labelled text input or text area.

## When to use

Use it for words a person types, on one line or in a text area: a name, a description, a search.

- Not for one choice from a list: use `Select`.
- Not for a number stepped a unit at a time: use `NumberField`.
- Not for words kept as separate tags: use `TagList`.

## How it works

- The label sits above, the hint below. Use `highlight` for a value that changed while editing.
- Motion: state changes fade with `motion-fast`; entrances use `motion-base` and `ease-enter`.
- **Disabled:** `disabled` when it can't be changed now (the issue is out, a draw is running). The control is natively disabled, so Tab skips it and nothing opens or types, and its label and control sit at `field-disabled-opacity` (the system's `opacity-disabled`, as on Button and DateField), so a locked form reads as one thing. The hint never dims: it is where the field says why. Say it there or in a Notice: a dimmed field alone never explains itself. For a value that is final, show it as text instead of a disabled field.
- **Error:** `error` is what to fix, in words: "The series already has Issue 3. Pick another number." The control is ringed in `field-error` (the danger text colour, at the focus ring's width), and the message takes the hint's place under it, after a warning mark at `field-error-icon-size`. Set it once the person has tried (on leaving the field or on sending), never while they type, and clear it when the value changes. A Notice can still say it for the whole form.
- Touch: on a touch screen (`pointer: coarse`) the text you type is 16 px, from `--field-touch-font-size`, so Safari on iPhone doesn't zoom the page when the field takes focus. Desk sizes don't change.

### Differs from the design

- The input grows with the text. In a text area the line height grows too, so the requested rows still fit.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `icon` | `IconName` |  | Leading icon for single-line fields, e.g. search. |
| `value` | `string` |  | Controlled text. Update it through onChange, or use readOnly. |
| `defaultValue` | `string` |  | Initial text for an uncontrolled field. |
| `placeholder` | `string` |  | Without a label it names the field (search fields). |
| `multiline` | `boolean` |  | A text area, sized by `rows` and `minHeight`. |
| `rows` | `number` |  | With `multiline`: how many rows it shows (default 3). |
| `minHeight` | `number` |  | With `multiline`: its least height, in px. |
| `highlight` | `boolean` |  | Accent edge for a changed value. |
| `type` | `string` |  | The input's type, "text" by default. |
| `required` | `boolean` |  | Read as required. |
| `readOnly` | `boolean` |  | Shows the value without letting it change. |
| `id` | `string` |  | The field's id, so a label elsewhere can point at it; one is made without it. |
| `onChange` | `(text: string) => void` |  | Called with the text as it is typed. |
| `label` | `string` |  | The field's name, above it. Without one the placeholder names the field (search fields). |
| `hint` | `string` |  | One line under the control. |
| `optional` | `boolean` |  | Adds " · optional" after the label. |
| `help` | `object` |  | A FieldHelp tooltip beside the label. |
| `help.title` | `string` |  |  |
| `help.text` | `ReactNode` | required |  |
| `maxWidth` | `number` |  | The widest it grows, in pixels. |
| `className` | `string` |  | Extra class on the root element. |
| `disabled` | `boolean` |  | Can't be changed now: the control is natively disabled, and it and the label are dimmed. The hint never is: say why there, or nearby. |
| `error` | `string` |  | What to fix, in words ("The series already has Issue 3. Pick another number."): rings the control in the danger colour, marks it invalid and takes the hint's place under it. |

## Example

```tsx
import { TextField } from '@anicanon/sakuga/ui';

export function TextFieldExample() {
  return (
    <TextField label="Name" defaultValue="Plaid overshirt" />
  );
}
```

## Accessibility

A text input (a text area with `multiline`) that Tab reaches and that takes typing, named by the words of `label` (with "optional"), or by `placeholder` without one, and described by `hint`; `required` adds "required", and `readOnly` makes it read-only. With `error` the control is `aria-invalid` and described by the message (the hint is not shown); with `disabled` it is disabled and Tab skips it. `onChange` gets the text as it is typed. The icon is hidden.

Used on: Web, iOS, Android
Version: 1.2
