# VideoPlayer

VideoPlayer plays a video where it is shown: its picture, with play, the track, sound and full screen over it.

## When to use

Use it for a clip that plays where it is shown (in a post, in a library) and for a film on its own page.

- Not for a clip in a grid or a strip: use `MediaCard` or `Thumb`.
- Not for only the playhead under a picture: use `Scrubber`.
- Not for hearing a recording alone: use `AudioPlayer`.

## How it works

- `src` is the video and `poster` the frame shown before it plays; `name` (or `title`) names it in every control ("Play The Legacy of Blood") and `alt` describes the picture.
- The controls sit over the picture's foot: the `Scrubber` across with the time and length, then play or pause, and at the end mute and full screen. While they show, the picture dims under a flat scrim, never a gradient. Media surfaces, so they stay dark in both themes.
- Paused, a large play sits in the middle, or, on a player too short for both, just above the track, so the two never meet; a press anywhere on the picture plays or pauses (only the controls themselves take a press, and none while they are hidden). Playing, the controls fade after the pointer rests and come back on a move, a press or focus. Waiting for frames, the picture dims under the app's loader (`Loader` unless the app sets one). Ended, it rests on the last frame and play says "Play The Legacy of Blood again", until it plays or is moved back along the track.
- `fill` takes its column's height and makes the player as large as its shape allows, centred (Studio's stage); `ratio` is that shape as a number, 16:9 by default. `loop` plays it again from the start; `muted` starts it silent.
- Without `src`, the poster shows and `playing`, `time`, `duration`, `loading` and `ended` say what state it is in (a board, or a page that drives its own video). With no poster either, the player is its dark frame, never a broken picture.
- **Failed.** `failed` (`{ message, action: { label, onClick, busy } }`) says the video couldn't load: the picture dims under the scrim, the message ("The video didn’t load." unless the app words it) and its action (a media `Button`, Try again) sit in the middle, and the large play, the controls, the captions and the keys go, so nothing answers that can't work. Its own video's error shows the same with Try again, which loads it again; a new source clears it. `failed={null}` keeps it out when the app handles errors elsewhere.
- **The end screen.** `end` (or the `end` slot) is what the app shows once the video has ended: Up next, Watch again. It sits in the middle of the player over the picture, dimmed under `video-end-dim` (the scrim `failed` uses too, stronger than the controls'), and it is part of the player, so it stays in full screen. While it shows, the controls, the large play, captions, Skip intro, the `overlay` and the keys go, as for `failed`; what the app puts in it is the only thing that answers. Media surface, so it is drawn in the dark theme in both themes. It goes when the video plays again or moves back along the track (with its own video), or when the app's `ended` turns false. Without `end`, an ended video rests on its last frame with Play again, as before.
- **While it is paused.** `paused` is what the app shows while the viewer has the video paused partway: details of the moment, a note. It sits on the picture and ends above the controls, the plain caption and Skip intro however tall they are; what doesn't fit there scrolls (the whole space then takes presses), and with less than one control's height (`--video-paused-min`) left there it is taken out, with any menu it opened, and starts afresh when there is room again. It is part of the player, so it stays in full screen. Its parts take presses; a press between them still plays (a part that fills the space and shouldn't take presses sets `pointer-events: none`; a component that returns only words wraps them in an element, since bare words can't take a press). It is not shown before the video first plays, even when it resumes partway with `startAt`, nor back at its very start, while it waits for frames, once it has ended or when it failed. The same video loaded again at the moment it was paused (a fresh address) shows it again, by `startAt` or, with `onMedia`, once the app has put it there; the player knows it by its `name` (or `title`, or `alt`), so one with none never does. While it shows, a clip's large play goes, since play is in the bar. The phone form has back, play and forward where it would sit, so it is not shown there: put it under the player. Lines the app draws itself (`renderCue`, `overlay`) are the app's to keep clear. Media surface, so it is drawn in the dark theme in both themes. Without `src`, it shows whenever `playing` is off partway through.
- `onToggle`, `onSeek` and `onMute` hear the controls; with `src` the player plays its own video.
- **A source the app attaches.** `onMedia(video)` hands the app the player's `<video>` once it is in the page, and `null` as it leaves; the app attaches the source there (a streaming library such as hls.js, a MediaSource, or `video.src`) and lets it go on `null`. With `onMedia` the player never sets `src` itself, and it is called once per element, not on every render. Everything the player shows still reads from the element: the time, what has loaded, the length (unknown while a stream has none), playing, paused, waiting and ended; a new source starts it over from the start. Sakuga knows no streaming format.
- **Watching.** `startAt` is where its own video begins, in seconds, once per source (resume from where the viewer left). `onTime(t)` hears every time update (watch progress) and `onEnded()` the end (Up next).
- **The app's own captions.** An app that styles each caption track itself (place, size, colour, outline, as a creator authored it) passes `cues` and `renderCue(cue)`: the player keeps the timing, the captions toggle, C and `captions`/`onCaptions`, and draws what `renderCue` returns for the line that is on now, in place of the plain `Caption`, so a line is never drawn twice. The whole cue comes back, with any fields of the app's own (its track's style). Without `renderCue`, `cues` are the plain `Caption`, for a board or a clip. A native text track for a phone's own full screen goes on the element `onMedia` hands over; choosing a subtitle before its lines arrive draws nothing until they do.
- **On the picture.** `overlay` (or the `overlay` slot) and the `renderCue` lines sit on the picture itself, the rect the video fills inside the player (a 9:16 short in a 16:9 player is the middle column, not the black either side), from the video's own shape, the poster's, or `ratio`; they take no press. The player sets `--video-picture-width` and `--video-picture-height` on itself for styles authored against the picture's size. While the controls show, the layers rise by as much as the controls cover the picture, as `Caption` does; a letterbox under the picture takes the rest. `overlay` alone never turns captions on: it may hold what isn't a caption.
- Full screen is the whole player, controls and captions with it; on a phone that can only show the video itself full screen (iPhone) the button does that, and the app's text tracks on the element carry the captions there.
- What the viewer does about an episode (Follow, Save, Share) sits under the player in the page, never over the picture.

### An episode

The same player with what a viewer watching a series needs. Any of these makes it one:

- `step` (10) adds back and forward by that many seconds beside play; J and L do the same, Left and Right move 5.
- `title` and `chapters` (`{ at, title }`, in seconds) name what plays in the bar ("The Legacy of Blood · Chapter: The toast"), and each chapter after the first is a mark on the track.
- `cues` (`{ start, end, text }`) are the subtitle lines, drawn as `Caption` above the controls (lower when they hide); `caption` is one fixed line for a board. Captions are on by default; the captions toggle and C turn them off (`captions`, `onCaptions`).
- `skip` (`{ label, from, to }`) shows "Skip intro" while the time is inside it; a press moves to `to` (`onSkip`).
- `tracks` (`{ audio, subtitles }`, each `{ label, value }`) add Audio and subtitles: a `Picker` over the picture's corner, the chosen ones checked (`audio`, `subtitles`, `onTrack(kind, value)`). A press outside or Escape closes it, and focus goes back to its button.
- An episode shows the large play only before it starts and once it has ended; paused partway, play is in the bar.
- **Phone form.** Below 600 px of its own width (`compact` forces it) an episode puts back, play and forward in the middle, `start` at the top left (Minimise), Skip intro, captions and the tracks at the top right, and the time, the track and full screen along the foot; a press on the picture shows or hides the controls instead of playing. Audio and subtitles open as a `Dialog` from the foot. Its controls keep a side gutter of `video-compact-gutter`, or the safe area where it's wider, so none touches the frame's edge.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `src` | `string` |  | The video; with it the player plays its own. |
| `onMedia` | `(video: HTMLVideoElement \| null) => void` |  | The app owns the source: called with the player's `<video>` once it is in the page and with null as it leaves; attach hls.js, a MediaSource or `video.src` there. The player never sets `src` then, and its state still reads from the element. |
| `startAt` | `number` |  | Its own video: where each source begins, in seconds (resume). |
| `onTime` | `(time: number) => void` |  | Every time update of its own video, in seconds. |
| `onEnded` | `() => void` |  | Its own video has played to the end. |
| `overlay` | `ReactNode` |  | Drawn on the picture (the letterboxed rect), under the controls, taking no press. Never turns captions on. Or a child with slot="overlay". |
| `renderCue` | `(cue: { start?: number; end?: number; text: string; [key: string]: unknown }) => ReactNode` |  | Draws the line of `cues` (or `caption`) that is on now, the app's way, on the picture, in place of the plain Caption; the player keeps the timing, the captions toggle and C. The whole cue comes back, with any fields of the app's own. |
| `failed` | `object` |  | It couldn't load: the message ("The video didn’t load." by default) and its action over a dimmed picture, with no play, controls or captions. Its own video's error shows it too, with Try again; `null` keeps it out. |
| `failed.message` | `string` |  |  |
| `failed.action` | `object` |  |  |
| `failed.action.label` | `string` |  |  |
| `failed.action.onClick` | `() => void` |  |  |
| `failed.action.busy` | `boolean` |  |  |
| `end` | `ReactNode` |  | Shown once it has ended (Up next, Watch again): over the dimmed picture, inside the player, so it stays in full screen; the controls, captions, Skip intro, the overlay and the keys go while it shows. Or a child with slot="end". |
| `paused` | `ReactNode` |  | Shown while the viewer has it paused partway: over the picture, clear of the controls, the caption and Skip intro, taking presses, inside the player, so it stays in full screen. Never before it first plays, while it waits for frames, once it has ended or failed, or in the phone form. |
| `poster` | `string` |  | The frame shown before it plays, and the picture without `src`. |
| `name` | `string` |  | Names it in every control: "Play {name}". |
| `alt` | `string` |  | Describes the picture. |
| `fill` | `boolean` |  | Takes its column's height, as large as its shape allows, centred. |
| `ratio` | `number` |  | Its shape as a number; 16:9 by default. |
| `loop` | `boolean` |  | Plays it again from the start. |
| `muted` | `boolean` |  | Starts it silent. |
| `playing` | `boolean` |  | Without `src`: whether it plays. |
| `time` | `number` |  | Without `src`: the playhead, in seconds. |
| `duration` | `number` |  | Without `src`: its length, in seconds. |
| `buffered` | `number` |  | Without `src`: how much has loaded, in seconds. |
| `loading` | `boolean` |  | Without `src`: waiting for frames. |
| `ended` | `boolean` |  | Without `src`: it has played to the end. |
| `onToggle` | `(playing: boolean) => void` |  | Called with the state play or pause asks for. |
| `onSeek` | `(seconds: number) => void` |  | Called with the new playhead, in seconds. |
| `onMute` | `(muted: boolean) => void` |  | Called with the new mute. |
| `step` | `number` |  | An episode: back and forward by this many seconds (J and L), Left and Right by 5. |
| `title` | `string` |  | Named in the bar, with the chapter it is in. |
| `chapters` | `object[]` |  | Where each chapter starts, in seconds, and its name: marks on the track, and the chapter named in the bar. |
| `chapters[].at` | `number` | required |  |
| `chapters[].title` | `string` | required |  |
| `cues` | `object[]` |  | The subtitle lines; captions are on unless `captions` is false. |
| `cues[].start` | `number` | required |  |
| `cues[].end` | `number` | required |  |
| `cues[].text` | `string` | required |  |
| `caption` | `string` |  | One fixed subtitle line, for a board. |
| `captions` | `boolean` |  | Whether captions show; with onCaptions. |
| `onCaptions` | `(on: boolean) => void` |  | Called with captions on or off. |
| `skip` | `object` |  | Skip intro: shown from `from` until `to`, where a press takes it. |
| `skip.label` | `string` | required |  |
| `skip.from` | `number` |  |  |
| `skip.to` | `number` | required |  |
| `onSkip` | `() => void` |  | Called when Skip is pressed, after the seek. |
| `tracks` | `object` |  | Audio and subtitles to choose from. |
| `tracks.audio` | `object[]` |  |  |
| `tracks.audio[].label` | `string` | required |  |
| `tracks.audio[].value` | `string` | required |  |
| `tracks.subtitles` | `object[]` |  |  |
| `tracks.subtitles[].label` | `string` | required |  |
| `tracks.subtitles[].value` | `string` | required |  |
| `audio` | `string` |  | The audio track chosen. |
| `subtitles` | `string` |  | The subtitles chosen. |
| `onTrack` | `(kind: 'audio' \| 'subtitles', value: string) => void` |  | Called with a track chosen. |
| `tracksOpen` | `boolean` |  | Drives whether Audio and subtitles is open; with onTracksOpen. |
| `onTracksOpen` | `(open: boolean) => void` |  | Called when Audio and subtitles opens or closes. |
| `compact` | `boolean` |  | Forces the phone form; otherwise below 600 px of its own width. |
| `start` | `ReactNode` |  | The phone form's top-left control (Minimise). Or a child with slot="start". |
| `children` | `ReactNode` |  | slot="start" and slot="overlay" are read. |
| `className` | `string` |  | Extra class on the player. |
| `style` | `CSSProperties` |  | Inline style on the player. |

## Example

```tsx
import { VideoPlayer } from '@anicanon/sakuga/ui';

export function TakePreview({ src, still }: { src: string; still: string }) {
  return <VideoPlayer src={src} poster={still} name="Red Line fight" alt="Two fighters trade blows on a platform" duration={8} />;
}
```

## Accessibility

A group named "{name}, video". Tab reaches play or pause ("Play {name}", "Pause {name}" or "Play {name} again"), an episode's back and forward ("Back 10 seconds"), the seek slider ("Seek in {name}"), mute, the captions toggle ("Captions", pressed while on), Audio and subtitles (expanded while open; the Picker is a listbox in two groups, the chosen ones selected) and full screen. With focus anywhere in the player, Space or K plays and pauses, M mutes, F goes full screen, C turns captions on and off, J and L step, Left and Right move; keyboard focus inside keeps the controls shown (a pointer's focus lets them fade); the large play hands its focus to play or pause. The loader is named "Loading {name}". Failed, the message is an alert and its action the one thing Tab reaches. Ended with `end`, the end screen is a group named "{name} has ended"; if focus was in the player it moves to the end screen's first button or link, so it never drops to the page. What `paused` holds comes after the controls in Tab order, itself a stop when it scrolls; its buttons and `<summary>` keep Space and Enter, Space scrolls it while it has focus itself (Left and Right too where it is wider than its space), a field in it takes everything typed, the player's other keys work from it unless it has answered them (`preventDefault`) or they are pressed with Ctrl, Alt or Command, which stay the browser's, and when it goes or has no room left, focus inside it moves to play or pause, as the large play's does when it takes its place. The app names what it puts there. Gaps: the time is read through the slider only, with no live update while it plays; captions are drawn text, not a text track a screen reader's own captions can read.

Used on: Web
Version: 2.6
