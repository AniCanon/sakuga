# Icon

Icon draws one glyph from Sakuga's outline icon set: 24px grid, 2px stroke, round caps and joins, `currentColor`.

## When to use

Use it for one glyph from Sakuga's outline set inside a control or beside words: a field's leading glyph, a tab bar item, a panel's header.

- Not for an action shown as a glyph alone: use `IconButton`.

## How it works

- Pass `name` from the set; the preview lists every name.
- Size 18–22 inside controls, 22 in the tab bar. The glyph sits inside a 44px target, never as the target.
- An Icon is decorative (`aria-hidden`) unless you pass `title`. When an icon is the only content of a control, name the control instead (IconButton `label`).
- Colour comes from the parent's `color`: the glyph is `currentColor`, and Icon sets no colour of its own.
- `play` and `pause` are filled shapes; every other icon is a stroke.
- `auto` is four framing marks around a subject, like a viewfinder: the product chooses for you. It is never a sparkle.
- **An app's own icons.** Declare their names once and every `icon` prop takes them, then put their drawings in the sprite you give `<Sakuga icons>`: one `<symbol>` each, its `id` the name. An icon far from square (a standing figure) also gives its shape in `<Sakuga iconRatios>`, so it keeps it when sized by percentage.
- `lock` is a closed padlock: something only some accounts open.
- `download` is `upload`'s twin, the arrow into the tray: saving a copy to the device.
- `sound` is a waveform: a sound effect. It is never `mic` (a voice, recording) or `volume` (loudness).
- `heart-filled` is the liked state of `heart`. `captions`, `volume-off`, `clock` and `sliders` cover player and reader controls.
- **Order:** `bring-to-front` and `send-to-back`: where a panel that overlaps another sits. The filled square is the item itself. Alone, their names are In front and Behind.
- **Line styles:** `line-pen` (an even line), `line-brush` (the same line, thick in the middle and thin at the ends) and `line-none` (the line faint, struck through): the picture tiles of a border. Alone, their names are Pen, Brush and No line.
- **Inspector:** `border` (a frame's edge), `line-solid`, `line-dashed` and `line-dotted` (a line's style), `align-left`, `align-center`, `align-right`, `align-top`, `align-middle` and `align-bottom` (where text or items sit), `type` (a typeface), `opacity` and `corner` (a corner's roundness). `eraser` takes something off a picture.
- **Right to left:** five icons point along the reading direction and mirror under `dir="rtl"`: `back`, `forward`, `chevron-left`, `chevron-right` and `sidebar`. Everything else keeps its physical direction: `play`, `skip-back`, `skip-forward` point the way time moves, whatever the language. The list lives in `src/icons/rtl-mirror.json`, the single source the web package and iOS both read; on the web it is `rtlMirroredIcons` from `@anicanon/sakuga/ui`, and a test keeps the two the same. A listed icon carries `data-rtl="mirror"`, and the flip happens inside the icon's own box, so a part that turns its icon (a Select's chevron, a press) still turns it. A `dir="ltr"` island inside a right-to-left page keeps its icons unflipped. Add an icon to the list only when it points along the reading direction, and change the JSON, never a platform's own copy.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `name` | `IconName` | required | Which icon: one of Sakuga's, or one the app adds. |
| `size` | `number \| string` | `20` | Pixels, or a size token such as 'var(--button-icon-size)'. |
| `title` | `string` |  | Names the icon for screen readers; hidden without it. |
| `strokeWidth` | `number` |  | The stroke's width, for an icon drawn larger or smaller than its grid. |
| `className` | `string` |  | Extra class on the root element. |

## Example

```tsx
import { Icon } from '@anicanon/sakuga/ui';

/* An app's own icon: named once, drawn in the sprite the app gives <Sakuga icons> */
declare module '@anicanon/sakuga/ui' {
  interface AppIcons { rocket: true }
}

export function IconExample() {
  return (
    <>
      <Icon name="search" title="Search" />
      <Icon name="rocket" title="Launch" />
    </>
  );
}
```

## Accessibility

Decorative by default: hidden from screen readers and never focusable. With `title` it is an image named by that title. In right-to-left the five listed icons point the other way, so a back arrow still points back.

Used on: Web, iOS, Android
Version: 1.17
