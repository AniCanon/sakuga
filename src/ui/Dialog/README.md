# Dialog

Dialog is a window over the page on the web: pickers (photos, a place, a plan), confirmations (unsaved changes) and last checks (what will be sent).

## When to use

Use it for a task or a check that needs the page's whole attention on desktop: choosing photos, unsaved changes, the last check before something is paid for or deleted.

- Not for the same task in the iOS or Android app: use `Sheet`.
- Not for a menu or a hover card anchored to what opened it: use `Popover`.
- Not for choosing from a searchable list under a field: use `Picker`.
- Not for a confirmation that needs no answer: use `Toast`.

## How it works

- Title says the task; description says what happens and what it costs, if anything.
- `media` (or children in `slot="media"`) is a picture that leads the window: something to open and look at, such as a film, a product or a place, before acting on it. It runs edge to edge, `dialog-media-height` (364) tall. Below 768 px it is at most 236 tall and follows the picture: a 16:9 one shows whole, a wider one is trimmed to 16:9 so a title at its foot has room, and a taller one is trimmed to 236. Say which part matters with the image's `object-position`. Its foot melts into the window's own colour in both themes. The image comes first; one thing more, such as a logo, sits at its foot. Close is on the picture and stays there while the picture scrolls away with the body.
- With `media` the title is said and not drawn, so show the name yourself: a logo on the picture, or a heading first in the body when there is none. Never both.
- Leave `media` out of a task, a form or a confirmation: there the drawn title leads.
- `scene` fills the window with a picture. The window stays dark in both themes. The words sit over the picture, with a large `title` above `description`. The body and footer share a 408 px column at the bottom left, and the footer's buttons stack. The window is 1140 by 760 px (672 px tall on short screens), 24 px clear of the edges. It rises as the picture settles into place over 600 ms. With reduced motion it fades in. Each picture passed to `scene` fills the window, so two can cross-fade. The pictures are decorative. When the words change in place, the new title is announced and focus stays in the window. Use `scene` without `media`.
- When the window is narrower than 720 px, even with a small `width` on a wide screen, the picture sits above the words and the footer stays at the bottom. On screens narrower than 720 px the window fills the screen with Close at the top left.
- The stacked picture starts with 44% of the body's available height (`--dialog-scene-phone-room`) and takes any spare room. As the words grow, the sheet moves up until the picture reaches `--dialog-scene-phone-min-room`. This minimum is 96 px when the viewport is less than 700 px tall and 160 px from 700 px up.
- Any remaining text scrolls under the solid footer. The last line sits `--dialog-scene-gap` above the first button when the text fits or you scroll to the end. The footer covers the last 12 px (`--space-300`) of that gap, leaving room for the focus ring without moving the button. The buttons stay above the bottom safe area.

```jsx
<Dialog open={open} onClose={close} title="Your storage is full" description="Nothing was uploaded."
  scene={<img src={shelves} alt="" />}
  footer={<Button variant="primary" fullWidth>Make room</Button>} />
```
- The main action sits right in the footer, labelled with what it does ("Add 2 references", "Generate clip").
- It settles in on `motion-slow` with `ease-enter` and leaves on `motion-base` with `ease-exit`.
- Its scrim fades in over `motion-slow` and out over `motion-base`, both linear, so the fade reads as one.
- With sound on, it plays the open sound as it arrives and the close sound as it leaves (README · Sound).
- It sits on the screen, not on the page: its scrim covers the window wherever the page is scrolled to.
- In a phone browser (below 768 px) it stays a dialog, centred, all four corners round, `dialog-phone-inset` (16) from the screen's edges and inside the safe area. It arrives and leaves as it does on desk. Up to `width`, it takes the screen's width less the inset.
- With the on-screen keyboard up, it fits the part of the screen the keyboard leaves: the scrim follows the visual viewport, the body scrolls, and the field being typed in scrolls into view. Nothing sits under the keyboard.
- The iOS and Android apps use Sheet instead. A phone browser never uses Sheet; the component holds that, not each screen.
- The footer's buttons are `footer`, or children in `slot="footer"`. A state with no action leaves the footer out, or renders nothing in it, and the Dialog then draws no foot: never an empty bar under a hairline. Leave out only the slot's contents, never the slot itself, so every state that has an action keeps it pinned.
- The body stacks what it holds in one column, `dialog-body-gap` (16) apart: a drop area, the files, a notice, a field. Pass them as they are; don't wrap them to space them. A group that sits closer, such as a list of options, goes in one block of its own.
- A body taller than the dialog scrolls between the head and the footer, which stay put; once it has scrolled a hairline parts the head from it, as the footer's does. Never shrink what the body holds to make it fit. On a phone this is what a long one does (Comments, a consent, a priced confirm).
- The footer wraps at every width: actions wider than the dialog take a second line, kept to the end, so the primary stays last on the last line and a lead action first on the first.
- When it holds several items that each need a decision, each item's actions sit on its own card, and the footer keeps only what applies to all (Later, Draw both). One that failed says so with an alert `Badge` and Try again with its price.
- While it is open the page behind it holds still: a drag on the scrim, on its head or foot, or on a body that fits never scrolls the page, and the page is where it was when it closes. One lock for every open overlay, so a second one on top never releases the first's.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `open` | `boolean` | required | Whether it shows. |
| `title` | `string` | required | The task, as its heading; names the dialog. With `media` it is said, not drawn. |
| `description` | `string` |  | What happens and what it costs, if anything; describes the dialog. |
| `media` | `ReactNode` |  | A picture that leads the window, edge to edge, with Close on it: an image first, then anything laid over its foot (a logo). Or children in slot="media". |
| `scene` | `ReactNode` |  | A picture that fills the whole window, behind the words: always dark, with `title` drawn large and the words in a column at the bottom left (below the picture on a phone, scrolling over it). The nodes given are laid one over another and each fills the window, so two can cross-fade. It is decoration. Not with `media`. |
| `footer` | `ReactNode` |  | Or children in slot="footer". |
| `width` | `number \| string` |  | Its width from 768 px up, in px or CSS; below that it takes the screen's width. |
| `onClose` | `() => void` |  | Runs on Escape, Close and a click on the scrim. |
| `children` | `ReactNode` |  | The body, stacked in one column; the footer's buttons as slot="footer". |
| `className` | `string` |  | Extra class on the root element. |

## Example

```tsx
import { useState } from 'react';
import { Button, Dialog } from '@anicanon/sakuga/ui';

export function DeleteScene({ onDelete }: { onDelete: () => void }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>Delete scene</Button>
      <Dialog
        open={open}
        onClose={close}
        title="Delete scene 4?"
        description="Its takes and lines go with it. This cannot be undone."
        width={440}
        footer={[
          <Button key="keep" variant="ghost" onClick={close}>Keep it</Button>,
          <Button key="delete" variant="destructive" onClick={() => { onDelete(); close(); }}>Delete scene</Button>,
        ]}
      />
    </>
  );
}
```

## Accessibility

A modal dialog named by `title`, drawn or not, and described by `description`; a picture in `media` is decoration unless it has its own alt: focus moves to the field a form leads with, else to the dialog itself, which draws no ring and is announced by its title and description; the first Tab reaches its first control, Tab and Shift+Tab stay inside it, a press on its words keeps focus inside, and Escape, "Close" or a click on the scrim run `onClose`. When it closes, focus goes back to what opened it. With the keyboard up, the field being typed in stays in view.

Used on: Web (desktop and phone)
Version: 1.13
