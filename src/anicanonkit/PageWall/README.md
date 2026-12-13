# PageWall

PageWall is every page of the issue at once, in spreads, each with its caption and how far it has come: zoomed out past Fit in the manga editor, and as its page rail.

## When to use

Use it for the whole issue at once: to see how far each page has come, open one, or put them in order.

- Not for placing a page in its issue while editing: use `IssueStrip`.
- Not for editing a page: use `EditorShell`.
- Not for what still stands before Publish: use `Readiness`.
- Not for one page on its own: use `MangaPage`.

## How it works

- `spreads` as for `IssueStrip`; each page adds `title`, `meta` (its stage in words) and `stage`, the number of `steps` it has passed (Laid out, Drawn, Lettered). Pass only the stages the issue has.
- `columns` spreads to a row (3 on desktop); a page-turn rule sits between spreads in a row.
- `onSelect(n)` makes each page a button that opens it; the `selected` page is the current one.
- `menu(page, n)`, or a page's own `menu`, puts a ⋯ on the page's number row with a `Menu` (Add a page after, Rename, Delete page). Never over the art.
- A ⋯ row that spends fragments (Suggest a name) takes `cost` ("~68"): the fragment mark and the amount sit at the row's end, read as "~68 Fragments". Never write the price into the row's label.
- `onMove(from, to)` makes pages movable: dragged, or Alt and an arrow key on a focused page. While dragging, the page fades where it was and an accent line shows where it lands. Places are in the issue's page order; the app pairs the spreads again, and returns whether it took the move: a move it refuses (a cover, a page not made) is neither said aloud nor followed by focus.
- Every page keeps its edge over its picture, so a page still white reads as a page on a light rail. A page not made yet (`blank`, the back cover) has a dashed edge.
- Without these it is a picture of the issue.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `spreads` | `WallPage[][]` | required | The issue's spreads, each one or two pages, as for IssueStrip; each page adds `title`, `meta`, `stage` and its own `menu`. |
| `onSelect` | `(page: number) => void` |  | Makes each page a button; called with its place in the issue's page order. The open page is `selected`. |
| `onMove` | `(from: number, to: number) => boolean` |  | Makes pages movable: dragged, or Alt and an arrow. Called with places in the issue's page order; the app re-pairs the spreads. Returns whether the page moves: only a move the app takes is said aloud and keeps focus on the page. |
| `menu` | `(page: MangaPageProps, index: number) => WallMenu \| undefined` |  | A ⋯ for every page, from the page and its place. |
| `size` | `number` |  | Each page's width in px. |
| `columns` | `number` |  | Spreads to a row (3 on desktop). |
| `steps` | `string[]` |  | Default: Laid out, Drawn, Lettered, Proofed. |
| `notStarted` | `string` |  | Names the stage of a page that has passed none of `steps`. Default: Not laid out. |
| `label` | `string` |  | Names the wall for screen readers. |
| `className` | `string` |  | Extra class on the root element. |

## Example

```tsx
import { PageWall } from '@anicanon/sakuga/anicanonkit';

export function PageRail({ cover, page3, page4, open, move }: { cover: string; page3: string; page4: string; open: (n: number) => void; move: (from: number, to: number) => boolean }) {
  return (
    <PageWall
      columns={1}
      onSelect={open}
      onMove={move}
      menu={() => ({ items: [{ label: 'Add a page after', icon: 'plus' }, { label: 'Delete page', icon: 'trash', danger: true }] })}
      spreads={[
        [{ image: cover, label: 'Front cover', title: 'Cover', meta: 'Drawn', stage: 2, selected: true }],
        [{ image: page3, label: 'Page 3', title: '3 · Bruce', meta: 'Lettered', stage: 3 }, { image: page4, label: 'Page 4', title: '4 · First snow', meta: 'Laid out', stage: 1 }],
      ]}
    />
  );
}
```

## Accessibility

Without `onSelect` or `onMove`, not focusable; a list named by `label` (default "The whole issue") with a spread per item: each page is an image named by its `label`, `alt` or `title`, then its title, meta and stage (an image named by its step) read as text, with a "Page turn" separator between spreads; a page that has passed no step is "Not laid out". With `onSelect` or `onMove` each page is a button named by its title, the current one `aria-current="page"`; the arrows move between pages, Home and End to the ends. With `onMove`, Alt and an arrow moves the focused page (mirrored in right-to-left); when `onMove` takes the move, focus stays on it and "{name} moved to place {place} of {count}" is said aloud; each page tells how ("Alt and an arrow key move it"). Each ⋯ is its own Tab stop, named "More for {name}". In forced colours the drop line is Highlight.

Used on: Web
Version: 1.4
