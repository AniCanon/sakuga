# Icon

Icon draws one glyph from AniCanon's outline icon set: 24px grid, 2px stroke, round caps and joins, `currentColor`.

## When to use

Use it for one glyph from AniCanon's outline set inside a control or beside words: a field's leading glyph, a tab bar item, a Studio panel's header.

- Not for an action shown as a glyph alone: use `IconButton`.
- Not for the shape of a story event: use `EventGlyph`.
- Not for the Fragments mark: use `FragmentSoul`.

## How it works

- Pass `name` from the set; the preview lists every name.
- Size 18–22 inside controls, 22 in the tab bar. The glyph sits inside a 44px target, never as the target.
- An Icon is decorative (`aria-hidden`) unless you pass `title`. When an icon is the only content of a control, name the control instead (IconButton `label`).
- Colour comes from the parent's `color`: the glyph is `currentColor`, and Icon sets no colour of its own.
- `play` and `pause` are filled shapes; every other icon is a stroke.
- `thing` is a cube: a thing in the world (a prop, a weapon, a pet, a vehicle), and Designs, where things are kept. A thing never uses `composition-centered`, which is a framing mark.
- A design's kinds are outlines: `characters` (Suit), `uniform` (a shirt with a collar and badge), `armour` (a plain shield), `jersey` (a sleeveless top with a number), `occasion-hanger` (Accessory), `weapon`, `thing` (Prop), `pet` and `vehicle`. The filled `occasion-uniform`, `occasion-combat` and `occasion-athletic` stay for wardrobe occasions.
- `wearing` is a head over a shirt: the outfit someone has on now (a story's Changes into). It is never an occasion, which are the filled shirts, nor `occasion-hanger`, an outfit nobody has on. Beside words it is hidden; alone it is named "Wearing" / "Vestindo".
- `pet` is a paw print: the Pet kind and a pet kept in Designs. `creature-size-small` stays in the creature size chart.
- `weapon` is a sword and `vehicle` a car: the Weapon and Vehicle kinds of a thing. A weapon never uses `bolt`, a vehicle never `movement-tracking-shot` (a camera move).
- `lock` is a closed padlock: something only some accounts open.
- `download` is `upload`'s twin, the arrow into the tray: saving a copy to the device.
- `sound` is a waveform: a sound effect, and the Cut's Sound tool that makes them. It is never `mic` (a voice, recording), `volume` (the Audio tool, loudness) or `effect-particles` (a visual effect).
- A bond's state has its own glyph, on its tag: `bond-strangers` (two figures apart), `bond-friends` (the two side by side), `bond-dating` (the heart), `bond-together` (two linked rings), `bond-family` (a house), `bond-rivals` (crossed blades), `bond-enemies` (two arrows head-on), `bond-broken-up` (the heart, cracked) and `bond-custom` (the link) for a word a series adds itself. The heart means love only: friends is never `heart`. `bond-dating` draws as `heart` and `bond-custom` as `link`, so a bond's tag always names its state, not the glyph.
- `heart-filled` is the liked state of `heart`. `captions`, `volume-off`, `clock` and `sliders` cover player and reader controls.
- The set now holds AniCanon's own drawn icons, copied exactly from the portal: shot, angle, depth, movement, composition, lens, mood, lighting, weather, effects, frames, and the registry icons (`camera`, `characters`, `backdrops`, `collection`, `folder`, `video`…). `auto` marks every Auto option, where the director chooses for you: four framing marks around the subject, like a viewfinder. It is never a sparkle.
- Character pickers use filled silhouettes that follow the world's morphology: human (`body-*`, `height-*`, `age-*`, `figure-*`), anthro (`anthro-*`) and creature (`creature-age-*`, `creature-build-*`, `creature-size-*`). Pick the set from the project's morphology, never mix them. `gender-*`, `faction-*` and `trait-*` are shared.
- **Balloon shapes:** `balloon-speech` (an oval with a tail), `balloon-no-tail`, `balloon-shout` (a burst) and `balloon-narration` (a box): the picture tiles of Lettering. Alone, their names are Speech, No tail, Shout and Narration.
- `hypothesis` is a dashed circle round a question mark: a story event kept as a hypothesis, not yet a fact. It is never `info`.
- **Order:** `bring-to-front` and `send-to-back`: where a panel that overlaps another sits. The filled square is the item itself. Alone, their names are In front and Behind.
- **Line styles:** `line-pen` (an even line), `line-brush` (the same line, thick in the middle and thin at the ends) and `line-none` (the line faint, struck through): the picture tiles of a balloon's or frame's border. Alone, their names are Pen, Brush and No line. `balloon-whisper` is the speech balloon outlined in round dots and `balloon-radio` a box balloon with a lightning tail, so each kind reads apart at 16 px.
- **Where a figure sits:** `figure-front` (a person in front of the panel's frame), `figure-behind` (a person partly behind it) and `figure-out` (a person rising out of its top edge), for a figure placed over a manga page. Alone, their names are In front, Behind and Out of.
- **Manga tools:** `select` (the arrow), `hand` (move the canvas), `panel` (draw a frame), `spread` (two pages side by side), `fit` (the whole page in view), `grid` (the layout grid over the page), `whole-issue` (every page of the issue at once), `duplicate` (a copy of a page or item) and `move-page` (put a page somewhere else in the issue), `arrow-up` and `arrow-down` (move an item up or down a list), `undo`, `redo`; the frame shapes `shape-rect`, `shape-free` and `shape-circle`; and the balloons `balloon-thought`, `balloon-whisper` and `balloon-radio` beside `balloon-speech`, `balloon-shout` and `balloon-narration`. Each is the tool's own glyph in the editor's toolbar and its Hint.
- **Inspector:** `border` (a frame's edge), `line-solid`, `line-dashed` and `line-dotted` (a line's style), `align-left`, `align-center`, `align-right`, `align-top`, `align-middle` and `align-bottom` (where text or items sit), `type` (a typeface), `opacity`, `corner` (a corner's roundness) and `tail` (a balloon's tail). `eraser` takes something off the art; `motion` is a panel that moves in the reader, never `play`.
- **Reader:** `pages` (the row of an issue's pages), `two-pages` and `one-page` (how many show at once), `whole-page` and `fill-width` (the page's size), and `read-ltr` and `read-rtl` (the reading direction). `spread` and `fit` are the editor's own.
- **Poses:** `pose-stand`, `pose-sit` and `pose-walk` are filled figures on the character pickers' grid, for the figure placed over a manga page.
- **Right to left:** five icons point along the reading direction and mirror under `dir="rtl"`: `back`, `forward`, `chevron-left`, `chevron-right` and `sidebar`. Everything else keeps its physical direction: `play`, `skip-back`, `skip-forward` and the camera pans point the way time or the camera moves, whatever the language. The list lives in `src/icons/rtl-mirror.json`, the single source the web package and iOS both read; on the web it is `rtlMirroredIcons` from `@anicanon/sakuga/ui`, and a test keeps the two the same. A listed icon carries `data-rtl="mirror"`, and the flip happens inside the icon's own box, so a part that turns its icon (a Select's chevron, a press) still turns it. A `dir="ltr"` island inside a right-to-left page keeps its icons unflipped. Add an icon to the list only when it points along the reading direction, and change the JSON, never a platform's own copy.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `name` | `IconName` | required | Which icon, from Sakuga's set. |
| `size` | `number \| string` | `20` | Pixels, or a size token such as 'var(--button-icon-size)'. |
| `title` | `string` |  | Names the icon for screen readers; hidden without it. |
| `strokeWidth` | `number` |  | The stroke's width, for an icon drawn larger or smaller than its grid. |
| `className` | `string` |  | Extra class on the root element. |

## Example

```tsx
import { Icon } from '@anicanon/sakuga/ui';

export function IconExample() {
  return (
    <Icon name="search" title="Search" />
  );
}
```

## Accessibility

Decorative by default: hidden from screen readers and never focusable. With `title` it is an image named by that title. In right-to-left the five listed icons point the other way, so a back arrow still points back.

Used on: Web, iOS, Android
Version: 1.16
