<div align="center">

<img src="assets/sakuga-logo.png" alt="Sakuga" width="420" />

### The AniCanon™ Design System for React

UI components, design tokens, and icons.

[**Install**](#install) · [**Usage**](#usage) · [**Features**](#features) · [**Components**](#components) · [**Contributing**](CONTRIBUTING.md) · [**License**](LICENSE) · [**Trademarks**](TRADEMARKS.md)

</div>

---

## Install

```bash
npm install @anicanon/sakuga
```

Requires React 18 or later. It is on npm, so no registry setup is needed.

AniCanonKit and Timeline aren't included from 2.97.0 on. The last version that has them is 2.96.0. Sakuga stays open source under the MIT licence.

## Usage

Import the styles and wrap your app in `<Sakuga>`:

```tsx
import '@anicanon/sakuga/tokens.css';
import '@anicanon/sakuga/fonts.css';
import icons from '@anicanon/sakuga/icons?url';
import { Sakuga, Button } from '@anicanon/sakuga/ui';

export function App() {
  return (
    <Sakuga icons={icons}>
      <Button variant="primary" icon="plus">New cut</Button>
    </Sakuga>
  );
}
```

## Entry points

| Path | Description |
| :--- | :--- |
| `@anicanon/sakuga/tokens.css` | Design tokens (`--sk-*`), dark and light themes, and base styles. |
| `@anicanon/sakuga/fonts.css` | Font definitions (`@font-face`). |
| `@anicanon/sakuga/icons` | SVG icon sprite (`icons.svg`). Import with `?url` and pass to `<Sakuga icons={icons}>`. |
| `@anicanon/sakuga/ui` | 72 UI components, hooks, and helpers. |

## Features

### Theme

Dark mode is the default. Pass `defaultTheme` to start in light, or to follow the device:

```tsx
<Sakuga icons={icons} defaultTheme="system">
```

Use `useTheme()` to read or switch the theme:

```tsx
const { theme, choice, setTheme } = useTheme();

theme;              // On screen: 'light' or 'dark'
choice;             // Chosen: 'system', 'light' or 'dark'

setTheme('system'); // Follow the device, as it changes
setTheme('light');  // Switch to light
setTheme('dark');   // Switch to dark
setTheme(null);     // Clear the choice, back to defaultTheme
```

A choice is kept in `localStorage` under `sakuga-theme`, and every open tab follows it.

You can also set `data-theme="light"` or `data-theme="dark"` on any HTML element to theme part of a page.

### Scrollbars

Scrollbars inside `.sk-root` are Sakuga's own: thin, with no track, the thumb a quiet fill (`--scrollbar-thumb`, the theme's `bg-fill`) that darkens under the pointer (`--scrollbar-thumb-hover`, `border-control`), in both themes. They never take the accent. A component that hides its bar says so in its own README.

### Full words

Where a component cuts its text to fit (an ellipsis or a line clamp: a cast tile's name and role, a panel row, a select's value), resting the pointer on it or reaching it with the keyboard shows the whole words in a tip over it: the name first, then each line under it. The tip shows only while something is cut, stays while the pointer moves onto it, and leaves on Escape or a scroll. A screen reader already hears the whole words, so the tip is hidden from it. `<Sakuga>` installs it for the page; never add `title` to Sakuga's own text. A part of your own joins in with `data-sk-full` on itself and `data-sk-cut` on each text that can be cut.

### Localization

Pass your `i18next` translator (`t`) and language code to `<Sakuga>`:

```tsx
const { t, i18n } = useTranslation('sakuga');

<Sakuga icons={icons} locale={i18n.resolvedLanguage} t={t}>
  {children}
</Sakuga>
```

Or pass a plain object to `messages`:

```tsx
<Sakuga icons={icons} locale="pt-BR" messages={{ close: 'Fechar', clear: 'Limpar' }}>
  {children}
</Sakuga>
```

Missing keys fall back to Sakuga's English. Each component carries only its own words, so a page loads just the words of
the parts it uses. To translate them all, read the English from `messages`, which `@anicanon/sakuga/ui` exports.

### Icons of your own

Name your icons once, and every `icon` prop takes them beside Sakuga's:

```tsx
declare module '@anicanon/sakuga/ui' {
  interface AppIcons { rocket: true }
}
```

Their drawings go in the sprite you give `<Sakuga icons>`. [docs/USING.md](docs/USING.md#6-icons-of-your-own) shows how.

### The loader and the mark

Every part that waits (a busy `Button`, a `DropZone` reading a file, a `VideoPlayer` loading, a `Thumb` whose picture is
being drawn) draws one loader. It's Sakuga's own `Loader` unless the app passes its own to `<Sakuga loader>`. A `MediaCard`
with no picture shows the app's mark over its words when the app passes one to `<Sakuga mark>`; without one the well holds
its words alone, so Sakuga never draws a brand:

```tsx
<Sakuga icons={icons} loader={AppLoader} mark={AppMark}>
```

### View transitions

Animate page or view changes with `transition()`:

```tsx
import { transition } from '@anicanon/sakuga/ui';

transition(() => navigate('/cuts/12'), {
  kind: 'page',         // 'page' | 'view' | 'takeover'
  direction: 'forward', // 'forward' | 'back'
});
```

Add `className="sk-page"` to pages or `className="sk-view"` to views.

### Sound

UI sounds are off by default. Enable them with `sound`:

```tsx
import { sound } from '@anicanon/sakuga/ui';

sound.on();
sound.off();
sound.volume(0.8);  // 0 to 1
sound('published'); // 'ready' | 'failed' | 'published'
```

### Screen reader announcements

Say what just happened that nothing on screen says through Sakuga's one polite live region, never a region of your own:

```tsx
import { announce } from '@anicanon/sakuga/ui';

announce('3 balloons added'); // the same words within a second are said once
```

### Overlays of your own

`Dialog`, `Sheet` and `Popover` hold the page still behind them. For an overlay you build yourself, `usePageLock` holds it through the same lock:

```tsx
import { usePageLock } from '@anicanon/sakuga/ui';

function Lightbox({ open, children }: { open: boolean; children: ReactNode }) {
  usePageLock(open);
  return open ? <div className="lightbox">{children}</div> : null;
}
```

With several overlays open, the page stays held until the last one closes, in whatever order they close, then goes back to where it was scrolled. The hook only stops the scrolling: focus, Escape and hiding the page from screen readers stay with your overlay.

### Image cropping

Use [`Cropper`](src/ui/Cropper/README.md) to crop an image, and `cropStyle()` to preview the crop in `Thumb` or `CastAvatar`:

```tsx
import { Cropper, Thumb, cropStyle, type CropValue } from '@anicanon/sakuga/ui';

const [crop, setCrop] = useState<CropValue>({ x: 0.5, y: 0.4, size: 0.36 });

<Cropper image="/sheet.jpg" alt="Character sheet" aspect={16 / 9} value={crop} onChange={setCrop} />
<Thumb image="/sheet.jpg" alt="Preview" ratio="1 / 1" imageStyle={cropStyle(crop, 16 / 9)} />
```

## Components

Every component folder in [`src/ui/`](src/ui) has a `README.md` with its props and keyboard shortcuts. Each component's doc comment, which your editor shows on hover, says what it is, what to use instead, its accessibility and its version. [docs/USING.md](docs/USING.md) covers tokens, themes, words and icons of your own.

| Category | Components |
| :--- | :--- |
| **Foundations** | [`Badge`](src/ui/Badge/README.md) · [`Caption`](src/ui/Caption/README.md) · [`EmptyState`](src/ui/EmptyState/README.md) · [`FieldHelp`](src/ui/FieldHelp/README.md) · [`Icon`](src/ui/Icon/README.md) · [`Loader`](src/ui/Loader/README.md) · [`Notice`](src/ui/Notice/README.md) · [`Progress`](src/ui/Progress/README.md) · [`SectionHeader`](src/ui/SectionHeader/README.md) · [`Skeleton`](src/ui/Skeleton/README.md) · [`Text`](src/ui/Text/README.md) · [`TextLink`](src/ui/TextLink/README.md) · [`Thumb`](src/ui/Thumb/README.md) · [`Toast`](src/ui/Toast/README.md) |
| **Buttons** | [`Button`](src/ui/Button/README.md) · [`Checkbox`](src/ui/Checkbox/README.md) · [`Chip`](src/ui/Chip/README.md) · [`IconButton`](src/ui/IconButton/README.md) · [`OptionTiles`](src/ui/OptionTiles/README.md) · [`ProviderButton`](src/ui/ProviderButton/README.md) · [`SegmentedControl`](src/ui/SegmentedControl/README.md) · [`Switch`](src/ui/Switch/README.md) |
| **Inputs** | [`ColorPicker`](src/ui/ColorPicker/README.md) · [`Cropper`](src/ui/Cropper/README.md) · [`DateField`](src/ui/DateField/README.md) · [`DropZone`](src/ui/DropZone/README.md) · [`Field`](src/ui/Field/README.md) · [`FocusPoint`](src/ui/FocusPoint/README.md) · [`NumberField`](src/ui/NumberField/README.md) · [`Picker`](src/ui/Picker/README.md) · [`SearchField`](src/ui/SearchField/README.md) · [`Select`](src/ui/Select/README.md) · [`SliderRow`](src/ui/SliderRow/README.md) · [`SwatchPicker`](src/ui/SwatchPicker/README.md) · [`TextField`](src/ui/TextField/README.md) |
| **Layout & Navigation** | [`Contents`](src/ui/Contents/README.md) · [`FlowFooter`](src/ui/FlowFooter/README.md) · [`FlowHeader`](src/ui/FlowHeader/README.md) · [`Inspector`](src/ui/Inspector/README.md) · [`PageHeader`](src/ui/PageHeader/README.md) · [`Pagination`](src/ui/Pagination/README.md) · [`Panel`](src/ui/Panel/README.md) · [`PanelRow`](src/ui/PanelRow/README.md) · [`Shelf`](src/ui/Shelf/README.md) · [`SideNav`](src/ui/SideNav/README.md) · [`SidePanel`](src/ui/SidePanel/README.md) · [`StatusBar`](src/ui/StatusBar/README.md) · [`Stepper`](src/ui/Stepper/README.md) · [`TabBar`](src/ui/TabBar/README.md) · [`TopNav`](src/ui/TopNav/README.md) |
| **Overlays** | [`Dialog`](src/ui/Dialog/README.md) · [`FloatingToolbar`](src/ui/FloatingToolbar/README.md) · [`Hint`](src/ui/Hint/README.md) · [`Menu`](src/ui/Menu/README.md) · [`Popover`](src/ui/Popover/README.md) · [`Sheet`](src/ui/Sheet/README.md) |
| **Data & Lists** | [`CastAvatar`](src/ui/CastAvatar/README.md) · [`CastStack`](src/ui/CastStack/README.md) · [`Comment`](src/ui/Comment/README.md) · [`CommentField`](src/ui/CommentField/README.md) · [`FactList`](src/ui/FactList/README.md) · [`List`](src/ui/List/README.md) · [`ListRow`](src/ui/ListRow/README.md) · [`PropertyList`](src/ui/PropertyList/README.md) · [`TagList`](src/ui/TagList/README.md) |
| **Media** | [`AudioPlayer`](src/ui/AudioPlayer/README.md) · [`MediaCard`](src/ui/MediaCard/README.md) · [`Scrubber`](src/ui/Scrubber/README.md) · [`SlideBars`](src/ui/SlideBars/README.md) · [`SlideStage`](src/ui/SlideStage/README.md) · [`VideoPlayer`](src/ui/VideoPlayer/README.md) · [`Waveform`](src/ui/Waveform/README.md) |

## Development

```bash
npm install
npm run ladle   # Open component preview at localhost:61000
npm run parity  # Compare design bundle vs. React components at localhost:5199
npm run check   # Run tests, typecheck, build, and visual checks
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/PORTING.md](docs/PORTING.md), and [docs/PERFORMANCE.md](docs/PERFORMANCE.md) for internal documentation. [RELEASING.md](RELEASING.md) says how a version is published.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md). All commits require a sign-off (`git commit -s`).

## License

The code is MIT: see [LICENSE](LICENSE).

The names and logos AniCanon™, Sakuga and AniCanonKit are trademarks of AniCanon™ and are not covered by the MIT license: see [TRADEMARKS.md](TRADEMARKS.md).

The Funnel Display and Funnel Sans fonts in [`src/fonts/`](src/fonts) are © The Funnel Project Authors and are licensed under the SIL Open Font License 1.1, not MIT: see [`src/fonts/OFL.txt`](src/fonts/OFL.txt).
