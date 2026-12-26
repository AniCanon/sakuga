# TopNav

TopNav is the desktop header: the product's mark and name (`brand`; nothing stands in for a missing name, so always pass it), the main sections as text links, and search and account on the right.

## When to use

Use it for the desktop header: the product's mark, up to five main sections (Home, Films, Books, Music, People), search and the account.

- Not for navigation on a phone: use `TabBar`.
- Not for the sections of a workspace: use `SideNav`.
- Not for the top bar of a full-screen flow: use `FlowHeader`.

## How it works

- Five links at most: Home, Series, Shorts, Manga, Creators. Mark the current one with `current`; it gets `aria-current="page"`.
- Each link is SideNav's item laid flat: `bg-fill-subtle` under the pointer, a press that sinks, and the focus ring from the keyboard. The current link reads in ink and bold; the others are a step quieter (`topnav-link-fg`).
- On the viewer's pages it is `pinned`: it stays at the top of the window as the page scrolls, a full-width band on `bg-canvas` with a hairline under it, the page's side gutter inside (`gutter`). Where the page opens on art (Home, a series page), `overArt` keeps it clear on the art's dark over the hero's top scrim until the page moves at all; then it takes the band and the page's theme, the band and the words changing on `topnav-pin-duration` (`duration-move`, 240 ms) with `ease-move`, and clearing again at the top. Under reduced motion the change takes `motion-instant`. Pages that open on content (Series, Search, Creators) are pinned and solid from the start. Unpinned, it sits on the page or over the hero's top scrim.
- Phones never show TopNav; they use TabBar.
- `actions` (a prop, or children with `slot="actions"`) sit before search and the account: the notifications bell, an `IconButton` with `attention` while something is unread.
- `onSearch` runs when Search is pressed and `account.onClick` when the account is; `search={false}` drops Search.
- A section link sets its own line height (`topnav-links-a-line-height`), so a real link draws the same inside a page with its own line height.
- `search` as an object searches in the bar: SearchField's props plus `open`, `onOpen` and `onClose`. Search calls `onOpen`; while `open`, the field takes the links' place, with Close search after it. Escape on an empty field calls `onClose`, and focus goes back to Search.
- The current link reads in ink and bold, the others a step quieter; nothing marks it with a dot, a line under it or a fill. The dot is never the current item: it only ever means something new or waiting for you, and a current item carrying one read as "you have notifications". In forced colours it is underlined, as the system draws a current link.
- It fits at every width. The links that don't fit fold, from the end, into More (`navMore`), a Menu under it; the current page always stays out, in the place of the last link that does. When links fold, the brand shows its mark alone if that keeps more of them out (its name is still read). The bar never scrolls the page sideways, whatever the words' length or the actions beside them.
- `pinned`: while the page moves to another one, the bar stays solid where it is and the pages move under it.
- `overArt` is only for art that stays dark under the bar: its words turn white. Over a hero that fades into the page colour behind the bar (a series page), leave it off: the bar keeps the page's own words, in both themes.
- `account={{ loading: true }}` keeps the picture's place with a quiet skeleton until you know who is signed in, so a page never shows a wrong or empty name first. It is not read out and is no tab stop. Search shows as it will.
- An account picture that fails to load shows the initials, as an account with no picture does.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `brand` | `object` |  | The product at the start: its logo, name and where it leads. |
| `brand.logo` | `string` |  |  |
| `brand.name` | `string` |  |  |
| `brand.href` | `string` |  |  |
| `links` | `NavLink[]` | required | The main sections, in order. |
| `links[].label` | `string` | required | The section's name. |
| `links[].href` | `string` |  | Where it goes. |
| `links[].current` | `boolean` |  | The section open now. |
| `links[].onClick` | `MouseEventHandler` |  | Its press, when it has no `href`. |
| `actions` | `ReactNode` |  | Or children with slot="actions": they sit before search and the account. |
| `label` | `string` |  | Default "Main". |
| `className` | `string` |  | Extra class on the root element. |
| `account` | `{ loading?: false; name: string; image?: string; onClick?: MouseEventHandler } \| { loading: true }` |  | The account button; onClick runs when it is pressed. `{ loading: true }` keeps the picture's place until you know who is signed in. |
| `create` | `object` |  | With href the Create button is a link; without, a button that runs onClick. |
| `create.label` | `string` |  |  |
| `create.href` | `string` |  |  |
| `create.onClick` | `MouseEventHandler` |  |  |
| `search` | `boolean \| (SearchFieldProps & { open?: boolean; onOpen?: () => void })` |  | false drops the Search button, which shows with an account or create. An object holds the bar's SearchField: Search calls onOpen, and while open the field takes the links' place with Close search (onClose) after it. |
| `onSearch` | `MouseEventHandler` |  | Runs when Search is pressed. |
| `children` | `ReactNode` |  | Only slot="actions" is read. |
| `pinned` | `boolean` |  | Stays at the top of the window as the page scrolls: a full-width band on the page's surface with a hairline under it. |
| `overArt` | `boolean` |  | With pinned, on a page that opens on art: clear over the art (on its dark) until the page moves, then the band in the page's theme. |
| `scrolled` | `boolean` |  | Sets the clear or solid state from outside (a board, or a page that scrolls a box of its own). |
| `gutter` | `number \| string` |  | With pinned: the page's side gutter inside the band, px or a length. |

## Example

```tsx
import { TopNav } from '@anicanon/sakuga/ui';

export function SiteHeader({ mark, face }: { mark: string; face: string }) {
  return (
    <TopNav
      brand={{ logo: mark, name: 'AniCanon', href: '/' }}
      links={[
        { label: 'Home', href: '/' },
        { label: 'Series', href: '/series', current: true },
        { label: 'Shorts', href: '/shorts' },
        { label: 'Manga', href: '/manga' },
      ]}
      account={{ name: 'Aiko Mori', image: face }}
    />
  );
}
```

## Accessibility

A header whose brand link reads the name (the logo is hidden; without `brand.href` the brand is the name alone, not a link), then a navigation named by `label` (default "Main") whose links mark the current page (a link without `href` is a button running its `onClick`, never a link to #); Tab moves through them, then the `actions`, then, when there is an account or Create, "Search" (running `onSearch`, or `search.onOpen`; while searching, the search landmark and "Close search" take the links' place and Search is gone), then Create and the account button ("Your account, Aiko Mori", running `account.onClick`).

Used on: Web
Version: 1.9
