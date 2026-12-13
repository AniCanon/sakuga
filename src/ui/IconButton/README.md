# IconButton

IconButton is a circular control holding one icon, with a required accessible `label`.

## When to use

Use it for an action that one glyph says better than a word: back, share, like, captions, the bell.

- Not for an action whose meaning needs a word: use `Button`.
- Not for a glyph that only decorates: use `Icon`.
- Not for asking Maki: use `AskMaki`.

## How it works

- **solid** on desktop surfaces; **plain** inside a bar that already has a fill (player controls).
- **glass** only on iOS boards, for chrome floating over the page (back, share): it stands for the system glass the iOS app draws natively. Never on the web, phone web or Android, where floating chrome is `solid`, `plain` in a bar, or `media` over art. **media** over video or manga pages, which stays dark in both themes. Its hover darkens the glass to the strong scrim, still dark in both themes.
- `pressed` turns it into a toggle (`aria-pressed`); the pressed glyph takes `icon-button-pressed-fg` and settles in once when turned on. Use it for Like and Captions.
- A pressed **media** button is filled: white on `icon-button-media-pressed-bg` (brand-600), the same in both themes. Over art a pink glyph alone falls below 3:1, and the fill holds 5.3:1 whatever is behind it. Captions on, Mute on, the reader's Full screen.
- A pressed **primary** keeps its own ink on its own fill and gains a ring, `line-strong` in `icon-button-primary-pressed-ring` (brand-600 in both themes), hugging its edge (1.6; it took the pink glyph, 2.6:1 in dark, and ink alone left sighted people unable to tell it was on). The ring holds 3.5:1 or more against the fill and the page in both themes; the focus ring still sits outside it.
- Pressing sinks it to 90% on `motion-instant`; it settles back on `motion-fast`.
- With sound on, a press plays the press sound (README · Sound).
- 44px by default, `size="lg"` 52px for the desktop action rail, `size="sm"` 36px (28px under a fine pointer) with the small glyph, for a stepper or tool inside a dense row such as a list row's ‹ ›. Its hit area is still the row's, so keep it out of a bar a thumb must find on its own.
- The label names the object: "Share EBA", "Next page", "Remind me about episode 2".
- With `href` it renders a link, for an icon that goes somewhere (Back, Open in Cut); without it, a button.
- **primary**: the one action as an icon alone, filled (a phone's floating New). One per screen.
- A `ref` reaches the button (or link), so a part can hand focus back to it, as VideoPlayer does when Audio and subtitles closes.
- `outline` is the ringed circle that sits beside a Button `outline` (Follow, then Share on a series page): the same ring and colour, transparent inside.
- `attention`: something waits behind it, such as unread notifications on the bell. The state dot, the same one a current row and a waiting line use, sits on the glyph's upper corner. The label says how many: "Notifications, 3 new".
- `hint` shows its `label` over it on hover and on keyboard focus (`Hint`); `keys` adds the key that does the same ("T", "⌘Z") and sets `aria-keyshortcuts`. Every tool in an editor's toolbar has one. `hintSide` moves it; `hintOpen` holds it open on a board.
- **Off, and says why.** `disabled` with `reason`, as on `Button`. Its name is written above the reason, with or without `hint`.
- **Off over a picture.** Off, `media` keeps its glass whole and only the symbol fades, so the button still shows on light art.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `icon` | `IconName` |  | Leave out when passing custom children (the CC box). |
| `label` | `string` | required | Required accessible name, e.g. "Share EBA". |
| `variant` | `'solid' \| 'media' \| 'plain' \| 'primary' \| 'outline'` |  | solid on desktop, media over video or pages, plain inside a bar, primary for the one action as an icon alone, outline for the ringed circle beside a Button outline. |
| `size` | `'sm' \| 'md' \| 'lg'` |  | `md` (44 px, default), `sm` (36 px) for a stepper or tool inside a dense row, or `lg` (52 px) for the desktop action rail. |
| `iconSize` | `number \| string` |  | Pixels, or a size token: SearchField's clear passes var(--search-clear-icon-size), where index.d.ts still says number. |
| `pressed` | `boolean` |  | Makes it a toggle (aria-pressed). A link is never a toggle: a pressed link is the current one (aria-current). |
| `attention` | `boolean` |  | Something waits behind it, e.g. unread notifications on the bell: the state dot on the glyph's corner. Say how many in the label. |
| `reason` | `string` |  | With `disabled`: why, in one sentence. The control then keeps its place in the tab order, does nothing, and shows the reason over it on hover, focus and a press. |
| `reasonOpen` | `boolean` |  | The reason shown now (a board). |
| `href` | `string` |  | Renders a link instead of a button, for an icon that goes somewhere (Back, Open in Cut). With disabled it stays a button. |
| `hint` | `boolean` |  | Shows its name over it on hover and keyboard focus (Hint). |
| `keys` | `string` |  | The key that does the same ("T", "⌘Z"): shown in its Hint, and set as aria-keyshortcuts. |
| `hintSide` | `'top' \| 'bottom' \| 'start' \| 'end'` |  | Where its Hint shows: top (default), bottom, start or end. |
| `hintOpen` | `boolean` |  | The hint shown now (a board). |
| `children` | `ReactNode` |  | Drawn in place of the icon (the CC box). |
| `className` | `string` |  | Extra class on the root element. |

Any other attribute of its root element (`aria-*`, `data-*`, `id`, event handlers) is passed on to it.

## Example

```tsx
import { IconButton } from '@anicanon/sakuga/ui';

export function IconButtonExample() {
  return (
    <IconButton icon="search" label="Search" />
  );
}
```

## Accessibility

A button (a link with `href`): Tab reaches it, Enter activates it, and Space does too on a button; the icon is hidden. Name it with `label`; without one it has no name, and with `pressed` set it is a toggle announced "pressed" or "not pressed". A link is never a toggle: a pressed link is said to be the current one (`aria-current`) and keeps the pressed look. With `href` and `disabled` it is a disabled button. With `disabled` and `reason` it keeps its place in the tab order and is `aria-disabled`: Enter, Space and a press run nothing, its ring is drawn whole, and its reason is read after its name. With `keys` it reports the shortcut (`aria-keyshortcuts`); the hint itself is hidden from screen readers, since the name already says it. In forced colours it keeps an edge, and pressed takes Highlight.

Used on: Web, iOS, Android
Version: 1.8
