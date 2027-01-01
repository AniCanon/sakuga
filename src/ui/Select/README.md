# Select

A labelled single-choice control that opens a list.

## When to use

Use it for one choice from a short list of plain values, in a labelled field that opens the list: a country, with its icon.

- Not for one thing among many, with search and groups: use `Picker`.
- Not for two to four named values seen at once: use `SegmentedControl`.
- Not for a choice that is clearer seen than read: use `OptionTiles`.
- Not for a colour chosen by eye: use `SwatchPicker`. A short list of named colours, read by their names (paper tones), stays a Select with `swatch`.

## How it works

- Shows the chosen value with an optional leading icon.
- States - **Closed:** the field shows the chosen value and a chevron. - **Open:** the field edge turns `select-open-border`, the chevron flips, and a menu drops in under it on `select-menu-bg`. The menu is drawn above the page (the browser's top layer), so a `Dialog`, `Sheet` or panel around the field never cuts it off. It takes the field's width and opens under the field, or over it when the window has more room above (it then rises in from its foot); it keeps `select-menu-edge` from the window's edge, scrolls inside when it can't fit, and follows the field as the page scrolls. The chosen option sits on `select-option-selected-bg` with a check; hover is `select-option-hover-bg`. The menu is a `listbox` and each row an `option`, so arrow keys and screen readers work as a native select. - **Empty:** the placeholder in `field-placeholder`. A `value` that isn't among the options (Kind still Suit after For changes to a thing, a draft saved before an option was taken away) is empty too: the field shows the placeholder, not the stored key. - **Disabled option:** an option that exists but can't be picked now (Storyboard frame on a plan with no room for another) stays in the list, in `select-option-disabled-fg`, with its `reason` on a line under the label (`select-option-reason-font`), never trailing it like a `hint`, so a long reason never squeezes the label. It takes no hover and no press; Enter or a press on it does nothing and the list stays open. Leave an option out instead when it never applies to this page.
- On phones, prefer the platform picker (an iOS menu or an Android dropdown menu) and keep this field as its trigger.
- Motion: the menu drops from the field on `motion-fast` with `ease-enter` and leaves on `motion-instant` with `ease-exit`. Escape or a press outside closes it. Sound: with sound on, the menu plays the open sound as it drops and the close sound as it leaves; picking an option plays the choose sound instead of the close (README · Sound).
- **Disabled:** `disabled` when it can't be changed now (the issue is out, a draw is running). The control is natively disabled, so Tab skips it and nothing opens or types, and its label and control sit at `field-disabled-opacity` (the system's `opacity-disabled`, as on Button and DateField), so a locked form reads as one thing. The hint never dims: it is where the field says why. Say it there or in a Notice: a dimmed field alone never explains itself. For a value that is final, show it as text instead of a disabled field.
- **Error:** `error` is what to fix, in words: "The series already has Issue 3. Pick another number." The control is ringed in `field-error` (the danger text colour, at the focus ring's width), and the message takes the hint's place under it, after a warning mark at `field-error-icon-size`. Set it once the person has tried (on leaving the field or on sending), never while they type, and clear it when the value changes. A Notice can still say it for the whole form.
- Touch: on a touch screen (`pointer: coarse`) the text you type is 16 px, from `--field-touch-font-size`, so Safari on iPhone doesn't zoom the page when the field takes focus. Desk sizes don't change.
- **Swatch:** an option whose name is a colour (a page's paper tone: White `#FFFFFF`, Warm white `#F6F0E3`, Newsprint `#E5E1D7`) takes `swatch`, and a round chip of that colour sits where its icon would, at `select-swatch-size` in the list and `select-value-swatch-size` in the field once chosen. The colour is the thing's own, never a UI token, so it doesn't change with the theme. The chip is round, like `SwatchPicker`'s, so it never reads as a checkbox, and its `select-swatch-edge` hairline lets a white paper show on a light menu. A disabled option's chip is dimmed with its words. An option with both `swatch` and `icon` shows the swatch.

### Differs from the design

- The field and its options grow with the text. The chosen value keeps its single line and ellipsis.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `value` | `string` |  | The option's `value` (or `label`) to show. The page's value always wins: when it changes, the field shows the new one. Empty, or not among `options`, shows the placeholder, never the key. |
| `placeholder` | `string` |  | Shown while nothing is chosen. |
| `icon` | `IconName` |  | Leading glyph for the value. |
| `options` | `SelectOption[]` |  | The list it opens. Without options it is display-only. |
| `options[].label` | `string` | required | The option's words. |
| `options[].value` | `string` |  | Empty shows the placeholder. |
| `options[].icon` | `IconName` |  | Leading glyph for the value. |
| `options[].swatch` | `string` |  | A CSS colour drawn beside the name, in the icon's place, and beside the field's value once chosen: the thing's own colour (a paper tone), never a UI token. The label still names it. |
| `options[].hint` | `string` |  | A quiet word at the row's end in the open list. |
| `options[].disabled` | `boolean` |  | Shown, but can't be picked now. |
| `options[].reason` | `string` |  | Why, on a line under the label. |
| `highlight` | `boolean` |  | Rings the field while a picker beside it is choosing for it. |
| `open` | `boolean` |  | Start open. Clicking the field toggles it; picking an option closes it. |
| `onChange` | `(value: string) => void` |  | Called with the picked option's `value` (or `label`). With it the field shows only what `value` says, so the page decides; without it a pick shows until the page gives a new `value`. |
| `id` | `string` |  | The field's id; one is made without it. |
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
import { Select } from '@anicanon/sakuga/ui';

export function SelectExample() {
  return (
    <Select label="Shot" value="Medium close-up" icon="you" />
  );
}
```

## Accessibility

A select-only combobox named by the words of `label` together with its value ("Faction Heros"), else by `placeholder`, and described by `hint`; Tab reaches it, and focus stays on it while its list is open. Down, Up, Enter or Space open the list, the arrows, Home, End and a first letter move the active option (read as the active descendant, "selected" on the chosen one), Enter or Space picks it, and Escape or Tab closes the list. The arrows still reach a `disabled` option, read as unavailable with its reason after its label, and it can't be picked. The active option is kept in view, and with no `options` the field is unavailable. A swatch is hidden from screen readers: the option's label names the colour. In forced colours the chip keeps its colour and takes a `CanvasText` edge. When the page changes `value` the name follows it, and a `value` not among the options is named by the placeholder, never by its key, with no option read as selected. With `error` the control is `aria-invalid` and described by the message (the hint is not shown); with `disabled` it is disabled and Tab skips it.

Used on: Web, iOS, Android
Version: 1.7
