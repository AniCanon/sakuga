# SlideStage

SlideStage draws a slideshow's pictures and turns them with a swipe. Home's featured hero uses it.

## When to use

Use it for a slideshow of large pictures that a viewer can swipe through, such as Home's featured hero.

- Not for the bars that pick a slide and show its time: use `SlideBars` inside it.
- Not for a row of cards: use `Shelf`.

## How it works

- `slides` holds the pictures in order, each `{ image, alt, position }`. `position` places the picture in its frame (object-position). Only the current picture's `alt` is read out.
- `current` and `onPick` work as they do on `SlideBars`: the app keeps the index, and a swipe or a key asks for another slide. The slideshow's timing and its pause belong to the app, not to SlideStage.
- The current picture shows and leans in slowly (`stage-drift-scale` over `stage-drift-duration`). The others cross-fade out (`stage-fade-duration`).
- **Swipe.** A sideways swipe turns it. Swipe left for the next slide, right for the previous one.
  - The picture follows the finger and the next one comes in behind it.
  - Let go past `stage-swipe-commit` (a third of the width) and it goes on. Short of that, it springs back.
  - A swipe that starts on a button or a link turns it too, and that press is not sent.
- **Trackpad.** A two-finger sideways swipe turns it the same way: the picture follows the swipe, and past `stage-swipe-commit` it goes on. One swipe turns one slide, however far it runs. It counts as one swipe until the fingers have been still for `stage-wheel-gap` (200 ms); short of the commit it springs back then. A mostly vertical swipe scrolls the page, and a pinch is left alone.
- **Scroll.** A vertical drag scrolls the page (`touch-action: pan-y`) and leaves the slide where it is.
- **Hold.** `onHold(true)` fires when a finger or the pointer goes down, and `onHold(false)` when it lets go. The app holds its time while it is down and starts it again after. A viewer's pause stays as it was.
- **Keys.** Left and Right turn it while focus is inside, unless a part inside took the key. `SlideBars` takes its own arrows, so a key never turns it twice.
- **Ends.** `loop`, on by default, goes from the last slide to the first and back, as the bars do. Without `loop` the ends don't wrap: a drag past them resists (`stage-swipe-resist`) and springs back.
- `children` sit over the pictures: the scrim, the words, the actions and `SlideBars`. Put them inside SlideStage, so a swipe that starts on them still turns it.
- `onImageError(index)` reports a picture that didn't load. Where a slide has no picture, the frame shows the `stage-fill` colour.
- **Reduced motion.** The pictures don't lean in or follow the finger or the trackpad. A swipe past a third swaps the slide, and it never starts a paused slideshow.
- Its parts are its own (`sk-slidestage`, `__art`, `__slide`, `__img`), never CanvasStage's, so its fade and drift keep their own reduced-motion rule.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `slides` | `SlideStageSlide[]` | required | One per slide, in order: its picture and the picture's words (only the current one is read). |
| `slides[].image` | `string` |  | The picture. Without it the frame shows the `stage-fill` colour. |
| `slides[].alt` | `string` |  | The picture's words; only the current slide's are read. |
| `slides[].key` | `string` |  | A stable key for the slide. |
| `slides[].position` | `string` |  | Where the picture sits in the frame (object-position), e.g. "70% 30%". |
| `current` | `number` | required | The slide showing. |
| `onPick` | `(index: number) => void` |  | A swipe, or Left and Right with focus inside, picked this slide. |
| `onHold` | `(held: boolean) => void` |  | A finger or the pointer is down on it (true) or let go (false): the app holds its time, never its pause. |
| `loop` | `boolean` | `true` | Turning past the last slide goes to the first, and back. Default true. |
| `onImageError` | `(index: number) => void` |  | A picture failed to load. |
| `children` | `ReactNode` |  | Over the pictures: the scrim, the words, SlideBars. |
| `className` | `string` |  | Extra class on the root element. |
| `style` | `CSSProperties` |  | Inline style on the root element. |

## Example

```tsx
import { useState } from 'react';
import { SlideBars, SlideStage } from '@anicanon/sakuga/ui';

const SLIDES = [{ image: '/art/eba.jpg', alt: 'EBA' }, { image: '/art/pub-club.jpg', alt: 'Pub Club' }];

export function SlideStageExample() {
  const [current, setCurrent] = useState(0);
  return (
    <SlideStage slides={SLIDES} current={current} onPick={setCurrent}>
      <SlideBars slides={[{ label: 'EBA' }, { label: 'Pub Club' }]} current={current} onPick={setCurrent} />
    </SlideStage>
  );
}
```

## Accessibility

SlideStage adds no role of its own. The app's section names the carousel (`aria-roledescription="carousel"`), and `SlideBars` is how a keyboard or screen reader picks a slide. Only the current picture is read out. Left and Right also work on the desk while focus is inside, and a trackpad’s sideways swipe turns it as a finger does. A swipe can always be done another way: the bars are pressable.

Used on: Web
Version: 1.1
