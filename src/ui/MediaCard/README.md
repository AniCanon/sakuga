# MediaCard

MediaCard shows one episode, short or manga issue: its artwork at its real shape, then a title and a metadata line.

## When to use

Use it for one episode, short or manga issue: its art at its real shape (16:9, 9:16 or a manga page), its title and a metadata line.

- Not for a picture in a frame, such as a take or a library item: use `Thumb`.
- Not for an episode or an issue announced but not out yet on Home or a schedule: use `PremiereSlot`. In a series' own episode list a premiere is a `layout="row"` card like the episodes around it, with Remind me as its `action`.
- Not for a row of cards that pages sideways: put the cards in a `Shelf`.
- Not for a page of an issue in the editor: use `MangaPage`.
- Not for a cast member on the cast page: use `CastCard`.
- Not for a row of settings or a list of things without art at its real shape: use `ListRow`.

## How it works

- `kind` sets the frame: **episode** 16:9, **short** 9:16, **manga** 1:1.414 with a paper corner and a spine shadow, **series** 2:3: the series' poster with its `logo` centred at the foot over a scrim. Never put one kind's art in another's frame, and never crop key art into a poster in the product: a series with no poster shows its logo in the well.
- For anything else, `kind` names the frame alone: **wide** 16:9, **tall** 9:16, **page** 1:1.414, **poster** 2:3. These show no play disc unless `play` is set, no spine, and "No picture yet" when empty.
- Continue watching passes `logo` (the series logo laid over the art) and `progress` (0–1).
- Shorts pass `duration` and `count`; episodes pass `duration`; manga pass `badge` for New.
- `meta` joins facts with a middle dot: "EBA · Season 1 · Episode 1". In a creator's list it says where the production is ("Cut · 3 takes", "14 Oct · 3.4K views"); `attention` marks the ones waiting for the creator with the accent dot, below the art, never over it.
- A linked card's frame sinks on press; the art leans in on hover and focus, and watched `progress` draws in when the card appears.
- `lightMap` is the art's baked light map: its own highlights glow where the pointer is, and at the centre under keyboard focus (light on art). It is on wherever there is a map; `light={false}` turns it off on a surface that must stay still.
- Give the card a width from the layout (a grid column or a fixed shelf width); the frame keeps its ratio.
- The corner follows the size: thumbnails 160px wide or less use `radius-sm`, 64px or less `radius-xs`, so a small frame never turns into a pill.
- A picture that fails to load (a dead address, a deleted file) is treated as none: the well, or the series' logo, never a broken picture. With no `image` (a production with no picture yet), the frame is a well with a hairline edge that says so: the app's mark, still and whole (AniCanon sets its own with `<Sakuga mark={AniCanonKit.Mark}>`), over "No picture yet" (a manga "No cover yet") or the app's `placeholder`. When the card knows its series, its `logo` fills the well instead, on the art's own dark (`card-none-logo-bg`) in both themes, since a series logo is drawn for its art; a series with neither says "No poster yet". While the picture is on the way, `loading` puts the app's loader in the well with no words: the words are what tell a missing picture from a coming one. Never a broken picture.
- `preview` is what a card says before it is opened: the card itself becomes it. Where a pointer hovers, its frame widens into a raised surface, wearing the card's own picture and logo: the logo travels to the corner, the preview's picture comes in over the card's (or a muted `video` that loops, never under reduced motion), and the `title`, `facts` ("E4", "22 min", "13+") joined by a middle dot, three lines of `text` and the card's own `actions` (Play, Follow, More info) appear where they are read. It opens once the pointer slows on the card for `media-card-preview-delay` (100 ms), sooner while another preview is open or closed under 360 ms ago (`media-card-preview-delay-next`, 60 ms), or when keyboard focus rests there (`media-card-preview-delay-focus`, 360 ms); a pointer passing over opens nothing. It opens on `duration-move` (240 ms) and closes on `duration-state` (160 ms), both with `ease-spring`; leaving halfway turns it round from where it is. Until the picture is loaded the card's own stays, never an empty box. One that arrives after the preview has opened fades in over it on `duration-state`. Under reduced motion it fades in place on `motion-instant`. It is half as wide again as the card and never narrower than 320 px, kept 16 px inside the window. It sits in the card's wrapper, so Tab goes from the card into its actions and leaving both closes it; Escape closes it and gives focus back to the card; a scroll or a resize closes it. A scroll ends the wait, and only a pointer that moves starts one, so a page that moves under a resting pointer never opens a card. Where nothing hovers (a phone, a tablet) it never opens: a tap follows the card, and the app opens its own sheet or page. When the viewer has turned Play previews off (You · Settings), the app leaves `video` out and the preview shows its still picture; reduced motion does the same by itself. `previewOpen` draws it open for a board. It is the one raised surface on a shelf: flat, one hairline, the overlay shadow, no gradient.
- `menu` (`{ items }`, as a `Menu` takes them) gives the card its own ⋯ in a creator's list: Rename, and Delete in the danger tone set apart. It sits on the art's top corner on a media disc, beside the card's link and never inside it, and opens the menu under it; a short's `duration` moves to the art's foot so the ⋯ has the corner. Delete opens a `Dialog` that names what goes and what stays before anything is deleted.

- A linked episode or short says it plays: under the pointer and keyboard focus a play disc (the media glass, as `IconButton variant="media"`) settles in at the frame's centre on `duration-state` with `ease-arrive`, from 85%. A manga issue reads and a series opens its page, so neither shows it; `play={false}` leaves it out of a card that opens a page instead of the player.
- `summary` is two lines of what happens (an episode's synopsis), under the meta, cut after the second line; the whole text lives in the preview or on the episode's page.
- `layout="row"` lays the frame beside its words, for a series' episode list: the frame 200 px wide (`media-card-row-frame-width`), the title, the meta ("Episode 1 · 12 min · 4 Oct 2026") and the summary beside it, the row filling its column. Below a 520 px row the frame is 136 px and the summary runs under both. `action` sits at the row's end, outside the link: a premiere's Remind me. A premiere is the same row without `href`: the series' `logo` in the well and its time in the meta. A linked row takes `bg-fill-subtle` under the pointer. Never a number in a column of its own: the episode's number is in the meta.
- The art leans in with the hover itself, on `duration-state` with `ease-arrive`, as its light arrives: a lean that trails the pointer reads as lag.
- The card is the containing block of everything it draws (its picture, progress and the words only a screen reader hears), so a card in a scrolling row never reaches past it.
- Stacked, `meta` always takes two lines and never more: a short one keeps the second line empty, a long one ends in an ellipsis after the second (`media-card-meta-lines`). Cards side by side end at one height, so whatever sits under them (a Follow button on Home) lines up. The whole meta is still read out. A row card's meta is unchanged.
- The card is its own containing block: everything it draws, the screen-reader progress included, stays inside it wherever it is placed.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `kind` | `'wide' \| 'tall' \| 'page' \| 'poster' \| 'episode' \| 'short' \| 'manga' \| 'series'` | required | Sets the frame ratio: episode 16:9, short 9:16, manga 1:1.414, series 2:3 (the series' poster, its `logo` at the foot). wide, tall, page and poster are the same four frames for anything else: no play disc without `play`, no spine. |
| `image` | `string` |  | The artwork. Leave it out while there is no picture: the frame is a well with the app's mark (`<Sakuga mark>`) over `placeholder` (default "No picture yet", a manga "No cover yet"), or the series' `logo` when given. |
| `placeholder` | `string` |  | The words in the well while there is no image. |
| `alt` | `string` |  | Names the artwork; decorative without it. |
| `imagePosition` | `string` |  | Where the art's subject sits, as CSS object-position, so the crop keeps it. |
| `focus` | `SubjectPoint` |  | The subject's point (0–1 across and down), kept in view by the crop; imagePosition wins. |
| `focus.x` | `number` | required | Across, 0 at the left edge to 1 at the right. |
| `focus.y` | `number` | required | Down, 0 at the top to 1 at the bottom. |
| `lightMap` | `string` |  | The art's baked light map: it glows with its own highlights under the pointer, at its centre under keyboard focus (light on art). |
| `light` | `boolean` |  | On wherever there is a lightMap; false turns it off on a surface that must stay still. |
| `title` | `ReactNode` |  | The card's title, under the art. |
| `meta` | `ReactNode` |  | A quiet line under the title. |
| `duration` | `string` |  | m:ss, shown as a Badge. |
| `count` | `string` |  | A short's view count ("1.2M views"), as a Badge. |
| `badge` | `ReactNode` |  | A Badge over the art (manga pass New). |
| `logo` | `string` |  | The series logo laid over the artwork (Continue watching); with no image it fills the well in place of the mark and words. |
| `logoAlt` | `string` |  | Names the series logo. |
| `loading` | `boolean` |  | Its picture is on the way: the well holds the app's loader, no words, and the card is busy. |
| `progress` | `number` |  | 0–1 watched, or read for a manga. |
| `attention` | `boolean` |  | The meta line says this one waits for you (takes to review, a plan to approve, ready to publish): it reads in the text colour with the accent dot. |
| `href` | `string` |  | Where it opens; without it the card reads as text. |
| `label` | `string` |  | The link's name, when its content in order does not say it. |
| `width` | `number \| string` |  | The card's width, in px or CSS; a small number px gives a smaller frame. |
| `preview` | `CardPreview` |  | Where a pointer hovers: resting on the card, or keyboard focus waiting as long, opens a raised surface grown out of it with a muted `video` (never under reduced motion) or the picture, the title, `facts` joined by a middle dot, `text` (three lines) and the card's own `actions`. Tab goes from the card into the actions; Escape closes it. Never where nothing hovers. |
| `preview.video` | `string` |  | A muted clip that loops; never under reduced motion, where the still picture shows. |
| `preview.image` | `string` |  | The picture; the card's own when left out. |
| `preview.imagePosition` | `string` |  | Where the picture's subject sits, as CSS object-position. |
| `preview.logo` | `string` |  | The series' logo over the picture. |
| `preview.title` | `ReactNode` |  | What it is: the episode's or the series' name. |
| `preview.facts` | `string[]` |  | Joined by a middle dot: "E4", "22 min", "13+". |
| `preview.text` | `string` |  | Three lines of what it is. |
| `preview.actions` | `ReactNode` |  | The card's own actions: Play, Follow, More info. |
| `preview.label` | `string` |  | Names the surface. Default "Preview of" and the title. |
| `summary` | `string` |  | Two lines of what happens (an episode's synopsis), under the meta; the rest is cut. |
| `play` | `boolean` |  | A linked episode or short shows a play disc at its frame's centre under the pointer and keyboard focus; false leaves it out (a card that opens a page, not the player). |
| `layout` | `'card' \| 'row'` |  | row: the frame beside its title, meta and summary (an episode list); below a 520 px row the frame shrinks and the summary runs under both. |
| `action` | `ReactNode` |  | With layout="row": at the row's end, outside the card's link (Remind me on a premiere). |
| `previewOpen` | `boolean` |  | Draws the preview open and still, for a board. |
| `menu` | `CardMenu` |  | Its ⋯ (Rename, Delete): on the picture's top corner, beside the card's link and never inside it, opening a Menu; a short's time moves to the picture's foot. |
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
| `className` | `string` |  | Extra class on the root element. |

## Example

```tsx
import { MediaCard } from '@anicanon/sakuga/ui';

export function EpisodeCard({ still }: { still: string }) {
  return <MediaCard kind="episode" width={280} image={still} title="The Burning" meta="EBA · Season 1 · Episode 3" href="/series/eba/episodes/3" />;
}
```

## Accessibility

With `href` it is a link that Tab reaches and Enter follows, named by `label` if given, else by its content in order (any artwork and logo alt text, badge, duration, count, title, meta) ending with "waiting for you" when `attention` is set and "watched 40%" from `progress` ("read 40%" for a manga); without `href` the same reads as text. The artwork's alt is `alt` and the logo's `logoAlt` (both empty by default), and the spine, scrim, light and progress bar are hidden. With no `image`, the well's words, or the logo's `logoAlt`, are read with the card; the mark is hidden. With `preview`, the surface is a group named "Preview of" and the title, after the card in the Tab order, its picture and clip hidden; it opens on focus as on hover, and Escape closes it. Gap: a screen reader user isn't told the preview opened. With `loading` the card is `aria-busy` and the loader in the well is hidden; the page says once that it is loading. With `summary`, its text is read after the meta, all of it. With `layout="row"`, `action` is its own Tab stop after the card. With `menu`, its ⋯ is a button after the link, named "More for" and the title, with a menu popup: Tab reaches it after the card.

Used on: Web, iOS, Android
Version: 1.16
