# Shelf

Shelf is a row of cards that turns a page at a time: the shelves of Home (Continue watching, New episodes, a series' posters).

## When to use

Use it for a row of cards that is longer than the page is wide: a shelf on Home, a series' episodes on a phone.

- Not for cards that all fit or wrap into rows: use a grid in the layout.
- Not for a creator's productions with their menus: use a grid of `MediaCard`s.
- Not for frames in the editor: use `LayerStrip` or `Thumb`s.

## How it works

- `columns` is how many cards a page holds. The cards share the row's width, and a fraction (`2.4` on a phone) leaves the next card's edge showing so the row says it goes on.
- Where a pointer hovers, Back and More sit in the page's gutter at the row's sides while the row is hovered or holds focus; each turns a full page on `shelf-turn-duration` (`duration-reveal`, 560 ms) with `ease-move`, and lands on a card's start. Back is gone at the start and More at the end. Under reduced motion the page changes at once.
- On touch the row swipes natively and snaps to a card's start; there are no buttons. A sideways wheel or a trackpad scrolls it.
- `bleed` runs the row to the screen's edges past the page gutter (a phone), the first card still starting at the gutter. With no gutter beside it, a bleeding row's Back and More sit inside its edges.
- Everything in the row scrolls and clips with it: the row is the cards' containing block, so nothing a card draws (a screen reader's words included) can reach past it and widen the page.
- A card's `preview` opens over the row, never clipped by it; a card's hover never lifts it out of the row.
- Give it a `SectionHeader` above it: the heading names the shelf and its line says what is on it.
- Tokens: `shelf-gap`, `shelf-track-padding-y` (room for a pressed card), `shelf-turn-offset`, `shelf-turn-duration`, `shelf-turn-easing`, `shelf-turn-fade-duration`.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `label` | `string` | required | Names the row (a region). |
| `columns` | `number` | `4` | Cards a page holds; a fraction (2.4) shows the next one's edge. Default 4. |
| `bleed` | `number \| string` |  | Runs the row past its column to the screen's edges (the page gutter, px or a length), cards still starting at the gutter. |
| `children` | `ReactNode` | required | The cards. |
| `className` | `string` |  | Extra class on the root element. |

## Example

```tsx
import { MediaCard, Shelf } from '@anicanon/sakuga/ui';

export function ShelfExample() {
  return (
    <Shelf label="Continue watching" columns={4}>
      <MediaCard kind="episode" href="/watch/pub-club/4" title="E4 · Last orders" meta="Pub Club · 14 min left" />
    </Shelf>
  );
}
```

## Accessibility

A region named by `label` holding a list; each card is a list item, and Tab walks every card while the browser brings it into view. Back and More are buttons named "Back" and "More" for the pointer, kept out of the Tab order because Tab already reaches every card.

Used on: Web, iOS, Android
Version: 1.1
