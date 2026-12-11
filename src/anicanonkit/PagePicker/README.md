# PagePicker

PagePicker chooses one of an issue's drawn pages by its picture: each page its MangaPage, the chosen one ringed. The cover on Publish.

## When to use

Use it for choosing one drawn page by sight, as the issue's cover on Publish.

- Not for page layouts from templates: use `TemplateTiles`.
- Not for a colour: use `SwatchPicker`.
- Not for every page with its stage, to open one: use `PageWall`.
- Not for a page on its own: use `MangaPage`.

## How it works

- `options` are `{ value, image, label }`, in reading order; each is drawn as a `MangaPage` at `width` (default 40).
- `value` and `onChange` choose one; the chosen page wears MangaPage's own selected ring.
- The pages sit on a light page surface (`data-theme="light"`) in either theme.
- `disabled` shows the choice and takes no press.
- An action beside the pages (uploading a picture) is its own control, outside the group.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `label` | `string` | required | Names the group ("Cover"). |
| `value` | `string` |  | The chosen page's value. |
| `onChange` | `(value: string) => void` |  | Called with a page's value when it is chosen. |
| `options` | `PageOption[]` | required | The pages, in reading order. |
| `options[].value` | `string` | required | What `value` and `onChange` carry. |
| `options[].image` | `string` | required | The page's picture. |
| `options[].label` | `string` | required | Its name ("Front cover", "Page 3"); names its radio. |
| `width` | `number` | `40` | Each page's width, in px. Default 40. |
| `disabled` | `boolean` |  | Shows the choice and takes no press. |
| `className` | `string` |  | Extra class on the root element. |

## Example

```tsx
import { useState } from 'react';
import { PagePicker } from '@anicanon/sakuga/anicanonkit';

export function Cover({ pages }: { pages: { id: string; name: string; picture: string }[] }) {
  const [cover, setCover] = useState(pages[0]?.id);
  return (
    <PagePicker
      label="Cover"
      value={cover}
      onChange={setCover}
      options={pages.map((p) => ({ value: p.id, label: p.name, image: p.picture }))}
    />
  );
}
```

## Accessibility

A radio group named by `label` and one Tab stop, on the chosen page (the first when none is): the arrows move to a page and choose it, Home and End go to the first and last. Each page is a radio named by its label and "checked" when chosen; its picture is hidden. With `disabled` the pages take no press and leave the tab order. Each page is reached 44 px wide however narrow it is drawn. In forced colours the chosen page keeps MangaPage's Highlight outline.

Used on: Web
Version: 1.0
