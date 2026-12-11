# ScreenplayEditor

ScreenplayEditor is a scene written on the page: each block is a `ScreenplayLine` of its kind, typed in place, with no box around the words.

## When to use

Use it to write a scene of a script on the page, inside a `ManuscriptSection`, the blocks typed as screenplay lines; with `prose`, prose with cast and places as tokens in it (manga Script sections).

- Not for a scene that only reads: use `ScreenplayLine`s.
- Not for the prompt that makes a take: use `PromptComposer`.
- Not for a plain multi-line field: use `TextArea`.

## How it works

- It reads and writes the scene's Markdown, so a script's storage is the same whether it was written here or anywhere else.
- `value` is the scene's Markdown: `## SLUG`, then blocks parted by a blank line: action; a cue (in capitals, or `@Name:`), its `(parenthetical)` and its dialogue; a transition (`CUT TO:`). Cast mentions are `@[Name:id]`. `onChange` gets the Markdown at every change.
- **Enter** starts the next block of its natural kind: a heading's next is action, a cue's or a parenthetical's is dialogue, dialogue's is action. On the top line, an action that begins `INT.` or `EXT.` becomes the scene's heading on Enter. **Shift and Enter** start a new line inside the block.
- **Tab** and **Shift and Tab** change the block's kind (action, character, parenthetical, dialogue, transition, and scene heading on the top line only). The new kind is said aloud.
- **Backspace** at the start of a block joins it to the one before; **Up** at a block's start and **Down** at its end move to the next block.
- **@** and **#** at the start of a word open the cast or the places from `mentions`, under the line: the arrows move, Enter or Tab chooses, Escape closes. Mentions are drawn in `Mention`'s colours over the live words, and a typed @Name of the cast is saved as its token.
- **Escape**, then **Tab**, leaves the script: inside it Tab changes a block's kind, so it never traps a keyboard.
- `placeholders` are the words an empty line shows, by kind ("INT. or EXT. · the place · the time").
- `onKind(kind, offered)` tells a toolbar the kind of the line being written and the kinds offered there, and fires again when the offered kinds change; `kind` asked from the toolbar turns the line last written in into that kind, the caret where it was.
- **A heading only ever opens a scene.** AniCanon, the MCP and the server open a scene only at a `## ` line, so nothing in the editor looks like a scene without being one. A lone INT./EXT. block reads as action anywhere but the top of a scene that has no `## ` line, and a heading with no name is written `## `, with its space.
- On the page, Scene heading is offered only on the top line, unless the page passes `onSplit`. With `onSplit`, choosing Scene heading below the top line (the Block bar through `kind`, Enter after INT./EXT., Enter after a join (CUT TO:)) opens a new scene there. `onSplit(above, below)` is one call in place of `onChange`: this scene's Markdown down to the line, and the new scene's from its `## ` line, to put right after this one. Focus the new scene with the caret at the end of its heading; Enter there starts its action. Tab never reaches Scene heading below the top line, so a key can't split a scene by surprise; the page has no undo of its own.
- The focused line shows a stroke at its left in the focus ring's colour, set off from the page so the screenplay's own indents stay true.
- `showKeys` shows the one-line guide under the script: on the page, what Enter starts after the block being written, then Tab, Shift and Enter, @ and #; in plain, the plain text's rules.
- **Plain.** `plain` shows the whole script as the words a person types, one text box with a row per scene, instead of the page of blocks: the Raw view of the script, while the page stays the default. `value` and `onChange` are then the whole script, in the same Markdown as the page: `## ` starts a scene, an empty line parts blocks, `@[Name:id]` names a character, `#Place` a place.
  - A selection can start in one scene and end in another; delete, cut, copy, paste and drag work across it.
  - Each row is the scene's number, its words, then a notes column. The scene being written has the accent rule at its left, and the margin at the caret says what its line is (Scene heading, Action, Character, Parenthetical, Dialogue, Join), as `onKind` also says.
  - A lone INT./EXT. line the writer types or pastes, alone in its block, becomes `## INT./EXT. …` when they leave the line (Enter, moving away, leaving the script) or as it is pasted: it opens a new scene with its number, and the `## ` stays in sight. Until then the margin says Action. A lone INT./EXT. line already saved stays action until it is edited, so opening a script never renumbers its scenes. Deleting a `## ` (or the line) joins the scene to the one above; Backspace at the start of a scene's `## ` moves to the end of the scene above, and doesn't join them.
  - A name picked from the @ list writes that character's id, and two characters with the same name keep their own ids, in the order they appear. A name typed after @ that isn't one of the characters stays plain words, with a wavy underline and a note on its line; notes stack and never overlap, and a name still being typed is not flagged.
  - A told line (`<!-- at-the-same-time: … -->`) is a locked row inside the text, worded by `toldLabel(raw)` (a generic line without it): it can't be typed over or deleted. A selection across one keeps it (it stays, on its own line, after what was typed), Backspace or Delete beside it steps over it, copy and cut leave it out, and a told line in pasted text is dropped.
  - Undo and redo (Cmd/Ctrl+Z, Shift+Cmd/Ctrl+Z, Ctrl+Y, the Edit menu) are the editor's own: one step per edit, a typing run per step.
  - The page renders `.sk-sped__page` (the text box) and a `.sk-sped__scene[data-s]` row per scene.
  - Only what the page drops goes: space at a scene's ends, and empty scenes.
- **Prose.** `prose` writes prose with cast and places as tokens in it (manga Script sections). A `ref` reaches its handle; the page and plain views take no ref.
  - `value` is a plain string. A mention is `@[Label:category:id]`, category one of character, location, district, backdrop. The older `@[Label:id:category]` and `@[Label:id]` (a character) are read and written back in the new form; only the new form is ever written. The id may hold `:`. A `@[…]` with three or more parts and no known category passes through exactly as it came, so a category added later (props) breaks nothing. Brackets that don't close on their line, or hold another `[`, stay words.
  - `onChange(stored, { stored, plain, words, chars })`. Plain is the text with each mention as its label alone, no @ or #; words and chars count the plain text.
  - Each mention is one piece on the page: characters in Mention's character colours as @Label, places with the place rule as #Label, any other category with the reference rule. It can't be typed into or split; Backspace or Delete beside it removes it whole; a selection that cuts it takes the whole of it, on screen and in the offsets.
  - @ lists `mentions.cast`; a character with `looks` asks which next (its own name first, as default), stored as `"Name (Look)"` with the character's id. # lists `mentions.places`, grouped Places, Districts, Backdrops by `category` (location when unset). Picking puts the token in and a space after it unless punctuation follows.
  - Hover on a mention shows its `image` and `line` from `mentions`, found by id; nothing shows when it has neither.
  - `onSelect({ storedStart, storedEnd, selectedStoredText, plainStart, plainEnd, selectedPlainText, collapsed })` on every change of the selection or caret. Stored offsets index the value as written (new form).
  - The ref's handle: `insert({ label, category, id })` at the caret or over the selection as a word of its own (a space goes before it unless a space or a line start does, and after it unless a space or a mark follows), focus in the editor, one undo step (side-panel rows); `setSelection({ storedStart, storedEnd })`, widened to whole tokens; `focus()`.
  - Paste: tokens in the text stay tokens, a typed `@Name` stays words. Copy and cut put the plain text on the clipboard as text/plain and the stored form as application/x-sakuga-mentions, which this editor pastes first.
  - `maxLength` counts stored characters. Typing past it stops; a paste past it is cut before the token that would cross it.
  - Composition (pt-BR dead keys, Japanese): no list and no `onChange` while composing; a composition never lands inside a token, and the caret is right after the commit.
  - Undo and redo are the editor's own (Cmd/Ctrl+Z, Shift+Cmd/Ctrl+Z, Ctrl+Y, the Edit menu): a token, a line break, a paste or a cut is one step; a typing run is one step.
  - `readOnly` shows the text and its mentions (with hover), and takes no edits. `placeholder` shows while it's empty.
  - It renders `.sk-sped.sk-prose`, the text box `.sk-prose__page`, and mentions as `.sk-prose__tok[data-tok][data-id][data-cat]`. Its sizes are component variables, not tokens: `--prose-min-lines` (3), `--prose-card-width` (space-base × 64), `--prose-card-img` (40px).
- Touch: on a touch screen (`pointer: coarse`) the text you type is 16 px, from `--field-touch-font-size`, so Safari on iPhone doesn't zoom the page when the field takes focus. Desk sizes don't change.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `value` | `string` | required | The scene's Markdown: `## SLUG`, then blocks parted by a blank line; cast mentions as |
| `onChange` | `(value: string, info?: { stored: string; plain: string; words: number; chars: number }) => void` |  | Called with the scene's Markdown at every change (prose: the stored string, then its plain text and counts). |
| `mentions` | `object` |  | Who @ and # can name; a typed |
| `mentions.cast` | `ScreenplayMention[]` |  |  |
| `mentions.cast[].id` | `string` | required | What its token carries (@[Name:id]). |
| `mentions.cast[].name` | `string` | required | Its name, as typed after @ or #. |
| `mentions.cast[].image` | `string` |  | Its picture in the list. |
| `mentions.cast[].line` | `string` |  | Prose hover: one line under the name. |
| `mentions.cast[].looks` | `{ name: string }[]` |  | Prose, cast: looks to choose from after the name. |
| `mentions.cast[].category` | `'location' \| 'district' \| 'backdrop'` |  | Prose, places: location (default), district or backdrop. |
| `mentions.places` | `ScreenplayMention[]` |  |  |
| `mentions.places[].id` | `string` | required | What its token carries (@[Name:id]). |
| `mentions.places[].name` | `string` | required | Its name, as typed after @ or #. |
| `mentions.places[].image` | `string` |  | Its picture in the list. |
| `mentions.places[].line` | `string` |  | Prose hover: one line under the name. |
| `mentions.places[].looks` | `{ name: string }[]` |  | Prose, cast: looks to choose from after the name. |
| `mentions.places[].category` | `'location' \| 'district' \| 'backdrop'` |  | Prose, places: location (default), district or backdrop. |
| `placeholders` | `Partial<Record<BlockKind, string>>` |  | Words shown in an empty line, by kind ("INT. or EXT. · the place · the time"). |
| `onKind` | `(kind: BlockKind, offered?: BlockKind[]) => void` |  | The kind at the caret, and the kinds offered there (a heading below the top line only with `onSplit`), as they change (focus, Enter, Tab): a toolbar can show them. |
| `onSplit` | `(above: string, below: string) => void` |  | Page view: a heading chosen below the top line (the Block bar through `kind`, or Enter after INT./EXT. or a transition; never Tab) opens a new scene there. One call, in place of onChange: this scene's Markdown above the line, and the new scene's from its `## ` line, to put right after it. Without it, a heading isn't offered below the top line. |
| `kind` | `BlockKind` |  | A kind asked for from outside (a toolbar): the line last written in takes it, the caret where it was. |
| `label` | `string` |  | Names the group (default "Script"). |
| `plain` | `boolean` |  | The whole script as text (Markdown, a `## ` line starts each scene): value and onChange are then the whole script. Cast shows as |
| `toldLabel` | `(raw: string) => string` |  | Words for a told row in plain (default: a generic line). |
| `showKeys` | `boolean` |  | Shows the keys under the script, not only to screen readers. |
| `prose` | `boolean` |  | Prose with tokens (manga Script sections): value is a plain string where a mention is `@[Label:category:id]`; `@[Label:id:category]` and `@[Label:id]` (a character) are read and written back in the new form; other categories pass through. @ lists `mentions.cast` (a character with `looks` asks which, stored as "Name (Look)" with the character's id), # lists `mentions.places` grouped by category. A ref gives insert, setSelection and focus. |
| `onSelect` | `(selection: ScreenplayProseSelection) => void` |  | Prose: every change of the selection or caret, in stored and plain offsets; a selection that cuts a token takes the whole token. |
| `maxLength` | `number` |  | Prose: the most stored characters it holds; typing and pastes past it are cut, never inside a token. |
| `readOnly` | `boolean` |  | Prose: shows the text and its mentions, no editing. |
| `placeholder` | `string` |  | Prose: words shown while it's empty. |
| `className` | `string` |  | Extra class on the root element. |

## Example

```tsx
import { useState } from 'react';
import { ScreenplayEditor } from '@anicanon/sakuga/anicanonkit';

const scene = '## INT. TODDY’S BEDROOM — NIGHT\n\nHis phone lights up. @[Kiko:c1]’s name.\n\n@[Kiko:c1]:\n(quietly)\nPick up. I’m at #Sé station.\n\nCUT TO:';

export function SceneEditor() {
  const [value, setValue] = useState(scene);
  return (
    <ScreenplayEditor
      value={value}
      onChange={setValue}
      mentions={{ cast: [{ id: 'c1', name: 'Kiko' }, { id: 'c2', name: 'Toddy' }], places: [{ id: 'p1', name: 'Sé station' }] }}
    />
  );
}
```

## Accessibility

A group named by `label` (default "Script") and described by its keys ("Enter starts the next block, … Escape, then Tab, leaves the script"). Each block is a textbox named by its kind ("Scene heading", "Action", "Character", "Parenthetical", "Dialogue", "Transition"), multi-line for action and dialogue, one Tab stop for the whole script (the block last written in). A change of kind is said in a polite live region. The mention list is a listbox the line controls, its active option the line's active descendant. On the page, `onKind`'s offered kinds let a Block bar hide what Tab won't reach, and a heading that opens a new scene says "New scene". Plain is one multi-line textbox named by `label` (default "Script"), described by the plain text's rules; moving into another scene says "Scene n", and a line that becomes a heading says "New scene", politely. A told row is text ("Told at the same time…"), not a textbox and not colour alone. The @/# list is a listbox the text box controls, its active option the text box's active descendant. The current scene's rule and the unknown-name underline also show in forced colours, and an unknown name's note is words, not colour alone. Prose is one multi-line textbox named by `label` (default "Script", aria-readonly when read-only), described by its keys ("Type @ for cast or # for places. …"). A mention reads as its sign and label. The @/# list is a listbox named Cast, Places or "Outfit for {name}", tied with aria-controls and aria-activedescendant; its group names are drawn, not read. The hover card is a tooltip and repeats the label; nothing in it is needed to write.

Used on: Web
Version: 1.3
