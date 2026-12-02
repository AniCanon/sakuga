# AppView

AppView is the frame an AniCanon view sits in when it appears inside another app's chat, as an MCP App in Claude or ChatGPT.

## When to use

Use it for every AniCanon view inside another app's chat: an episode, its script, a price to confirm, a story check, a job, a plan, a cut, a release.

- Not for a panel inside AniCanon: use `Panel` or `SidePanel`.
- Not for a dialog inside AniCanon: use `Dialog`.

## How it works

- **The host's page shows through.** No fill; the view inherits the host's background. `border` draws a hairline and the card's corner when the host asks for one (`prefersBorder`); without it the view runs edge to edge in the host's own margins.
- **The header names what it is about.** `eyebrow` ("EBA · Season 1 · Episode 3"), `title`, an optional 16:9 `image`, and "Open in AniCanon" at its end (`href`), the one way out of the chat. No AniCanon logo: the host shows the app's name and icon itself.
- **The foot.** A quiet `note` ("Balance after: 1,240") and at most two `actions`, at the end; below 420 px the actions take the full width.
- **It fits its content.** Nothing scrolls inside it; a long list shows its first rows and says how many more, with Open in AniCanon or fullscreen for the rest. `fullscreen` gives it the host's whole pane, with more room around it.
- **Words and theme from the host.** The view follows the host's light or dark and reads its colours and fonts where the host gives them, Sakuga's where not; the views' words come from the portal's locales.
- Loading is `Skeleton` in the shape of what comes; a refusal says what happened in plain words, from the code, never the code alone.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `title` | `string` |  | What the view is about. |
| `eyebrow` | `string` |  | The line above the title ("EBA · Season 1 · Episode 3"). |
| `image` | `string` |  | A 16:9 still beside the names. |
| `href` | `string` |  | Open in AniCanon's address; its label is "Open in AniCanon" unless `openLabel`. |
| `openLabel` | `string` |  | Replaces "Open in AniCanon". |
| `border` | `boolean` |  | A hairline and the card's corner, when the host asks for one. |
| `fullscreen` | `boolean` |  | The host's whole pane, with more room around it. |
| `note` | `ReactNode` |  | Quiet words at the foot ("Balance after: 1,240"). |
| `actions` | `ReactNode` |  | At most two; a third is dropped. |
| `busy` | `boolean` |  | While it loads: the region is busy. |
| `label` | `string` |  | Names the region; the title by default. |
| `children` | `ReactNode` |  | The view's body, between the header and the foot. |
| `className` | `string` |  | Extra class on the root element. |

## Example

```tsx
import { Button } from '@anicanon/sakuga/ui';
import { AppView } from '@anicanon/sakuga/anicanonkit';

export function AppViewExample() {
  return (
    <AppView eyebrow="EBA · Season 1 · Episode 3" title="The Drain" href="https://anicanon.app" border actions={<Button variant="primary">Start</Button>}>
      <p>Lisa follows Tattoo into the drain.</p>
    </AppView>
  );
}
```

## Accessibility

A region named by `label` or the title, busy while it loads; the header's names are text, Open in AniCanon a link that says which episode; the actions are buttons after the body in reading order.

Used on: Web
Version: 1.0
