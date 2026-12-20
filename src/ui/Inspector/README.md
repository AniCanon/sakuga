# Inspector

Inspector is the side panel of an editor: what is selected at the top, then its controls in sections, every row the same height and only what is typed in a field.

## When to use

Use it for the side panel beside a canvas that edits one selected thing: a panel, a page, a balloon, a sound effect.

- Not for a panel about a story or a character: use `PanelHeader` and `PanelSection`.
- Not for facts that aren't edited here: use `PropertyList` or `FactList`.
- Not for a form that is saved as one: use `Field` with its controls.
- Not for a message about the whole page: use `Notice`.

## How it works

- It fills the `inspector` slot of `EditorShell` at 320 px (`inspectorWidth={320}`). The body scrolls; `remove` (the way out, such as Delete panel) and the `foot` slot (the one action that draws or spends) stay put. Anywhere else, give it a column flex container with a height. The last 48 px before the foot fade while there's more below.
- **Rows.** Every row is 28 px with 4 px between. The name takes 92 px on the left, the value the rest. Sections are parted by a hairline and 10 px. Names and values are one size; the section's title is the strong one.
- **`InspectorSection`** holds the rows. `lead` is the first: the selected thing's name with its state as `note` (a spinner with `busy`), and its tools in `actions`. The others take a `title`, an optional `note` (a count), an `InspectorLink` in the `link` slot and icon buttons in `actions`.
- **`InspectorRow`** is a choice: `label` and `value`, plain until it's pointed at, with a chevron. `swatch`, `image` or `icon` comes before the value. Its `InspectorPicker` goes in the `picker` slot. A number that belongs to the same choice (a border's width) goes beside it as a child.
- **`InspectorField`** is a typed value. With a number, `prefix` is its letter: drag the letter left or right to change it, 1 `step` a pixel, ten with Shift. Up and Down do the same from the keyboard. Escape puts the number back, in a drag too. `onChange` runs all along a drag; `onChangeEnd` once it's over, with the last value, so the app saves and undoes it as one. `InspectorFields` sets them four across, or two with `columns`.
- **`InspectorSlider`** is a slider and its number, one value. **`InspectorText`** is a text box, `rows` lines tall. Words that name characters and places use `PromptComposer variant="plain"` instead.
- **`InspectorChoice`** is a few pictures of one choice (a shape): the one in force says its name, the others on hover. **`InspectorActions`** are small buttons in a row, `columns={2}` two by two, with a `note` (✓ Free) at the end; one that opens or folds something (Show all) takes `expanded`. **`InspectorAlign`** is the six ways to line things up.
- **`InspectorItem`** is a thing the section holds: a picture, number or icon, its title and a fact. `sub` makes it taller, with a second line. Where the row is short of room, the fact shortens first, with an ellipsis, and the title stays whole.
- **`InspectorPicker`** opens beside the panel, 12 px away and level with its row, so the row stays in sight: 352 px wide, 232 with `narrow`. `bare` leaves out the title bar, for the … menu. Where there's no room on the left it opens on the right, and it keeps 8 px from the window's edges.
- **`InspectorNote`** says what went wrong and what it cost, in the section it happened in. It isn't a `Notice`: no box and no colour behind it.
- **Off.** A control that can't be used yet stays in place, dimmed, and `reason` says why on hover and on focus.
- **What each looks like.** A box with an edge is a value you set: a choice, with its chevron always showing, a typed field and a text box. A pill does something (`InspectorActions`). The white button spends: the `foot` holds the one `SpendButton variant="primary"`, and while it does, the view's other price is `secondary`, so a view never has two white buttons.
- **States.** A choice or field fills when pointed at; a pill and a shape fill one step more. Keyboard focus is the 2 px ring. A field being typed in or dragged has a 1.5 px accent ring, and a dragged number shows the left and right pointer. A press scales to .98. The only motion is the fills (`motion-fast`) and the picker's way in and out; with reduced motion the picker only fades.
- `board` draws one part in a state (`hover`, `focus`, `drag`) and is for drawings only.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `label` | `string` | required | The panel's name for a screen reader: "Panel 5.3". |
| `remove` | `object` |  | The way out, at the foot: Delete panel. `reason` says why it is off. |
| `remove.label` | `string` | required |  |
| `remove.onClick` | `MouseEventHandler` |  |  |
| `remove.disabled` | `boolean` |  |  |
| `remove.reason` | `string` |  |  |
| `foot` | `ReactNode` |  | The one action that draws or spends; slot="foot" does the same. |
| `children` | `ReactNode` |  | Its `InspectorSection`s. slot="foot" holds the one action that draws or spends. |
| `className` | `string` |  | Extra class on the root element. |

## Example

```tsx
import { useState } from 'react';
import { Inspector, InspectorField, InspectorFields, InspectorPicker, InspectorRow, InspectorSection, OptionTiles } from '@anicanon/sakuga/ui';

export function PanelSide() {
  const [x, setX] = useState(10);
  const [mood, setMood] = useState('Melancholic');
  const [open, setOpen] = useState(false);
  return (
    <Inspector label="Panel 5.3" remove={{ label: 'Delete panel' }}>
      <InspectorSection title="Panel 5.3" lead note="Drawn" />
      <InspectorSection title="Direction">
        <InspectorRow label="Mood" value={mood} open={open} onClick={() => setOpen(!open)}>
          <span slot="picker">
            <InspectorPicker title="Mood" open={open} onClose={() => setOpen(false)}>
              <OptionTiles
                ariaLabel="Mood" columns={3} value={mood} onChange={setMood}
                options={[{ value: 'Melancholic', label: 'Melancholic', icon: 'clock' }, { value: 'Tense', label: 'Tense', icon: 'bolt' }]}
              />
            </InspectorPicker>
          </span>
        </InspectorRow>
      </InspectorSection>
      <InspectorSection title="Frame">
        <InspectorFields label="Position and size">
          <InspectorField label="X position" prefix="X" value={x} unit="%" min={0} max={100} onChange={setX} />
        </InspectorFields>
      </InspectorSection>
    </Inspector>
  );
}
```

## Accessibility

A group named by `label`; each section is a region named by its title, under a heading. A choice is a button read as its name and its value, expanded while its picker is open. A number is a spin button with its unit, its least and its most: Up and Down step it, with Shift ten at a time, Enter keeps what was typed, Escape puts it back, and the result of a drag is said once. An action with `expanded` is read as expanded or collapsed; one with `pressed`, as pressed. Shapes are radio buttons, one Tab stop with the arrow keys between them. The picker is a dialog named by `title`: focus goes to the choice in force, Escape or a press outside closes it and focus goes back to its row. A control that is off can still be reached, and its reason is read. `InspectorNote` is a status, read as it arrives.

Used on: Web
Version: 1.3
