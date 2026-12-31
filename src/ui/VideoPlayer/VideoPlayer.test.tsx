import { Fragment, startTransition, useState } from 'react';
import { createPortal } from 'react-dom';
import { readFileSync } from 'node:fs';
import { createEvent, act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { VideoPlayer } from './VideoPlayer';

afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

const clip = { name: 'Red Line fight', alt: 'Two fighters trade blows on a platform', poster: '/still.jpg', duration: 8 };

describe('VideoPlayer', () => {
  it('is a group named "{name}, video" whose controls Tab reaches in order: play, seek, mute, full screen', () => {
    render(<VideoPlayer {...clip} time={3} />);
    const group = screen.getByRole('group', { name: 'Red Line fight, video' });
    const tabbable = Array.from(group.querySelectorAll<HTMLElement>('button,[role="slider"]')).filter((el) => el.tabIndex >= 0);
    expect(tabbable.map((el) => el.getAttribute('aria-label'))).toEqual(['Play Red Line fight', 'Seek in Red Line fight', 'Play Red Line fight', 'Mute Red Line fight', 'Full screen']);
  });

  it('paused, a large play sits in the middle; playing, it is gone and the button reads Pause', () => {
    const { rerender } = render(<VideoPlayer {...clip} time={3} />);
    expect(document.querySelector('.sk-video__big')).not.toBeNull();
    rerender(<VideoPlayer {...clip} time={3} playing />);
    expect(document.querySelector('.sk-video__big')).toBeNull();
    expect(screen.getByRole('button', { name: 'Pause Red Line fight' })).toBeTruthy();
  });

  it('ended, play says "Play {name} again"', () => {
    render(<VideoPlayer {...clip} time={8} ended />);
    expect(screen.getAllByRole('button', { name: 'Play Red Line fight again' })).toHaveLength(2);
  });

  it('waiting for frames, the loader is named "Loading {name}"', () => {
    render(<VideoPlayer {...clip} playing loading />);
    expect(screen.getByRole('status', { name: 'Loading Red Line fight' })).toBeTruthy();
  });

  it('seek steps a second per arrow', () => {
    const seek = vi.fn();
    render(<VideoPlayer {...clip} time={3} onSeek={seek} />);
    fireEvent.keyDown(screen.getByRole('slider', { name: 'Seek in Red Line fight' }), { key: 'ArrowRight' });
    expect(seek).toHaveBeenCalledWith(4);
  });

  it('with focus inside, Space and K toggle, M mutes, Left and Right step a second', () => {
    const toggle = vi.fn(), mute = vi.fn(), seek = vi.fn();
    render(<VideoPlayer {...clip} time={3} onToggle={toggle} onMute={mute} onSeek={seek} />);
    const group = screen.getByRole('group');
    fireEvent.keyDown(group, { key: ' ' });
    fireEvent.keyDown(group, { key: 'k' });
    fireEvent.keyDown(group, { key: 'm' });
    fireEvent.keyDown(group, { key: 'ArrowRight' });
    fireEvent.keyDown(group, { key: 'ArrowLeft' });
    expect(toggle).toHaveBeenCalledTimes(2);
    expect(mute).toHaveBeenCalledWith(true);
    expect(seek.mock.calls.map((c) => c[0])).toEqual([4, 2]);
  });

  it('mute is a toggle that reads pressed once muted', () => {
    render(<VideoPlayer {...clip} />);
    const m = screen.getByRole('button', { name: 'Mute Red Line fight' });
    expect(m.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(m);
    expect(m.getAttribute('aria-pressed')).toBe('true');
  });

  it('playing, the controls go after the pointer rests 2.5 s and come back on a move', () => {
    vi.useFakeTimers();
    render(<VideoPlayer {...clip} playing />);
    const group = screen.getByRole('group');
    fireEvent.pointerMove(group);
    expect(group.classList.contains('is-shown')).toBe(true);
    act(() => { vi.advanceTimersByTime(2500); });
    expect(group.classList.contains('is-shown')).toBe(false);
    fireEvent.pointerMove(group);
    expect(group.classList.contains('is-shown')).toBe(true);
  });

  it('paused, the controls stay', () => {
    vi.useFakeTimers();
    render(<VideoPlayer {...clip} />);
    const group = screen.getByRole('group');
    fireEvent.pointerMove(group);
    act(() => { vi.advanceTimersByTime(5000); });
    expect(group.classList.contains('is-shown')).toBe(true);
  });

  it('with src it plays its own video; fill wraps it in a room that takes the column', () => {
    render(<VideoPlayer {...clip} src="/clip.mp4" fill ratio={1} />);
    const video = document.querySelector('video')!;
    expect(video.getAttribute('src')).toBe('/clip.mp4');
    expect(video.getAttribute('poster')).toBe('/still.jpg');
    expect(document.querySelector('.sk-video-room > .sk-video')).not.toBeNull();
    expect((document.querySelector('.sk-video') as HTMLElement).style.getPropertyValue('--video-ratio')).toBe('1');
  });

  it('the large play hands its focus to play or pause as it goes', () => {
    const { rerender } = render(<VideoPlayer {...clip} time={3} />);
    const big = document.querySelector<HTMLButtonElement>('.sk-video__big')!;
    big.focus();
    fireEvent.click(big);
    rerender(<VideoPlayer {...clip} time={3} playing />);
    expect(document.activeElement).toBe(document.querySelector('.sk-video__row > .sk-ib'));
  });

  it('a seek back from the end says Play again no more', () => {
    render(<VideoPlayer {...clip} src="/clip.mp4" />);
    const video = document.querySelector('video')!;
    Object.defineProperty(video, 'duration', { value: 8 });
    fireEvent.loadedMetadata(video);
    fireEvent.ended(video);
    expect(screen.getAllByRole('button', { name: 'Play Red Line fight again' })).toHaveLength(2);
    fireEvent.keyDown(screen.getByRole('group'), { key: 'ArrowLeft' });
    expect(screen.getAllByRole('button', { name: 'Play Red Line fight' })).toHaveLength(2);
  });

  it('only keyboard focus keeps the controls shown; only the controls take presses, and none while hidden', () => {
    const css = readFileSync('src/ui/VideoPlayer/VideoPlayer.css', 'utf8');
    expect(css).toContain('.sk-video__controls,.sk-video__row{pointer-events:none}');
    expect(css).toContain('.sk-video:not(.is-shown):not(:has(:focus-visible)) .sk-video__controls *{pointer-events:none}');
  });

  it('with no src and no poster it is its dark frame, never a broken picture', () => {
    render(<VideoPlayer name="Red Line fight" duration={8} />);
    expect(document.querySelector('.sk-video img')).toBeNull();
    expect(document.querySelector('.sk-video video')).toBeNull();
  });
});

const episode = { title: 'The Legacy of Blood', poster: '/still.jpg', duration: 600, step: 10 };

describe('VideoPlayer, an episode', () => {
  it('adds back and forward by its step beside play; J and L step, Left and Right move 5', () => {
    const onSeek = vi.fn();
    render(<VideoPlayer {...episode} time={100} onSeek={onSeek} />);
    fireEvent.click(screen.getByRole('button', { name: 'Back 10 seconds' }));
    expect(onSeek).toHaveBeenLastCalledWith(90);
    fireEvent.click(screen.getByRole('button', { name: 'Forward 10 seconds' }));
    expect(onSeek).toHaveBeenLastCalledWith(110);
    const group = screen.getByRole('group', { name: 'The Legacy of Blood, video' });
    fireEvent.keyDown(group, { key: 'l' });
    expect(onSeek).toHaveBeenLastCalledWith(110);
    fireEvent.keyDown(group, { key: 'ArrowLeft' });
    expect(onSeek).toHaveBeenLastCalledWith(95);
  });

  it('names the chapter it is in, and draws captions until the toggle or C turns them off', () => {
    render(<VideoPlayer {...episode} time={130} chapters={[{ at: 0, title: 'Cold open' }, { at: 120, title: 'The toast' }]}
      cues={[{ start: 125, end: 135, text: 'To the people who did what I couldn’t do alone.' }]} />);
    expect(screen.getByText(/Chapter: The toast/)).toBeTruthy();
    expect(screen.getByText('To the people who did what I couldn’t do alone.')).toBeTruthy();
    const cc = screen.getByRole('button', { name: 'Captions' });
    expect(cc.getAttribute('aria-pressed')).toBe('true');
    fireEvent.keyDown(screen.getByRole('group', { name: 'The Legacy of Blood, video' }), { key: 'c' });
    expect(screen.queryByText('To the people who did what I couldn’t do alone.')).toBeNull();
    expect(cc.getAttribute('aria-pressed')).toBe('false');
  });

  it('shows Skip intro only inside its span, and a press moves past it', () => {
    const onSeek = vi.fn(), onSkip = vi.fn();
    const { rerender } = render(<VideoPlayer {...episode} time={20} skip={{ label: 'Skip intro', from: 5, to: 90 }} onSeek={onSeek} onSkip={onSkip} />);
    fireEvent.click(screen.getByRole('button', { name: 'Skip intro' }));
    expect(onSeek).toHaveBeenLastCalledWith(90);
    expect(onSkip).toHaveBeenCalledTimes(1);
    rerender(<VideoPlayer {...episode} time={95} skip={{ label: 'Skip intro', from: 5, to: 90 }} />);
    expect(screen.queryByRole('button', { name: 'Skip intro' })).toBeNull();
  });

  it('opens Audio and subtitles with the chosen tracks selected, and hands a choice to onTrack', () => {
    const onTrack = vi.fn();
    render(<VideoPlayer {...episode} time={30} tracks={{ audio: [{ label: 'Japanese', value: 'ja' }], subtitles: [{ label: 'English', value: 'en' }, { label: 'Off', value: 'off' }] }}
      audio="ja" subtitles="en" onTrack={onTrack} />);
    const lang = screen.getByRole('button', { name: 'Audio and subtitles' });
    expect(lang.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(lang);
    expect(lang.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(screen.getByRole('option', { name: /Off/ }));
    expect(onTrack).toHaveBeenCalledWith('subtitles', 'off');
  });

  it('paused partway shows play in the bar, not the large play; the phone form puts back, play and forward in the middle', () => {
    const { rerender } = render(<VideoPlayer {...episode} time={30} />);
    expect(document.querySelector('.sk-video__big')).toBeNull();
    rerender(<VideoPlayer {...episode} time={30} compact />);
    const transport = document.querySelector('.sk-video__transport')!;
    expect(Array.from(transport.querySelectorAll('button')).map((b) => b.getAttribute('aria-label'))).toEqual(['Back 10 seconds', 'Play The Legacy of Blood', 'Forward 10 seconds']);
    expect(document.querySelector('.sk-video.is-compact')).not.toBeNull();
  });

  it('with onMedia hands the app its <video> once, sets no src of its own, and reads the time and the end from the element', () => {
    const onMedia = vi.fn(), onTime = vi.fn(), onEnded = vi.fn();
    const { rerender, unmount } = render(<VideoPlayer name="The Legacy of Blood" step={10} onMedia={onMedia} onTime={onTime} onEnded={onEnded} />);
    const video = document.querySelector('video')!;
    expect(onMedia).toHaveBeenCalledTimes(1);
    expect(onMedia).toHaveBeenLastCalledWith(video);
    expect(video.hasAttribute('src')).toBe(false);
    // A new inline onMedia on a render never hands the element over again
    rerender(<VideoPlayer name="The Legacy of Blood" step={10} onMedia={(v) => onMedia(v)} onTime={onTime} onEnded={onEnded} />);
    expect(onMedia).toHaveBeenCalledTimes(1);
    Object.defineProperty(video, 'currentTime', { configurable: true, writable: true, value: 42 });
    fireEvent.timeUpdate(video);
    expect(onTime).toHaveBeenLastCalledWith(42);
    fireEvent.ended(video);
    expect(onEnded).toHaveBeenCalledTimes(1);
    expect(screen.getAllByRole('button', { name: 'Play The Legacy of Blood again' }).length).toBeGreaterThan(0);
    unmount();
    expect(onMedia).toHaveBeenLastCalledWith(null);
  });

  it('starts each source at startAt, once: a stream of unknown length still begins there', () => {
    render(<VideoPlayer name="The Legacy of Blood" src="/legacy.mp4" startAt={120} />);
    const video = document.querySelector('video')!;
    Object.defineProperty(video, 'duration', { configurable: true, value: Infinity });
    Object.defineProperty(video, 'currentTime', { configurable: true, writable: true, value: 0 });
    fireEvent.loadedMetadata(video);
    expect(video.currentTime).toBe(120);
    video.currentTime = 5;
    fireEvent.loadedMetadata(video);
    expect(video.currentTime).toBe(5);
  });

  it('draws the app\'s overlay over the picture, under the controls, and Minimise from slot="start" on a phone', () => {
    render(
      <VideoPlayer name="The Legacy of Blood" step={10} compact overlay={<p>Styled line</p>}>
        <button slot="start" type="button">Minimise player</button>
      </VideoPlayer>,
    );
    const overlay = document.querySelector('.sk-video__overlay')!;
    expect(overlay.textContent).toBe('Styled line');
    expect(overlay.compareDocumentPosition(document.querySelector('.sk-video__controls')!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(document.querySelector('.sk-video__start')!.textContent).toBe('Minimise player');
    const css = readFileSync('src/ui/VideoPlayer/VideoPlayer.css', 'utf8');
    expect(css).toContain('.sk-video__overlay{position:absolute;inset:0;overflow:hidden;pointer-events:none;');
    expect(css).toContain('.sk-video__picture{position:absolute;left:var(--video-picture-x,0px);top:var(--video-picture-y,0px);');
  });

  it('renderCue draws the line on now the app\'s way, once, on the picture; CC and C still turn it off; overlay alone never turns captions on', () => {
    const cue = { start: 125, end: 135, text: 'To the people who did it.', align: 'top' };
    const { rerender } = render(<VideoPlayer {...episode} time={130} cues={[cue]} renderCue={(c) => <p data-align={String(c.align)}>{c.text}</p>} />);
    const line = screen.getByText('To the people who did it.');
    expect(line.getAttribute('data-align')).toBe('top');
    expect(line.closest('.sk-video__picture')).toBeTruthy();
    expect(document.querySelector('.sk-video__cap')).toBeNull();
    fireEvent.keyDown(screen.getByRole('group', { name: 'The Legacy of Blood, video' }), { key: 'c' });
    expect(screen.queryByText('To the people who did it.')).toBeNull();
    rerender(<VideoPlayer {...episode} time={130} overlay={<p>Watermark</p>} />);
    expect(screen.getByText('Watermark')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Captions' })).toBeNull();
  });

  it('failed: the message and its action over a dimmed picture, with no play, controls, captions or keys', () => {
    const retry = vi.fn(), toggle = vi.fn();
    render(<VideoPlayer {...episode} time={130} cues={[{ start: 125, end: 135, text: 'A line' }]} onToggle={toggle}
      failed={{ action: { label: 'Try again', onClick: retry } }} />);
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain('The video didn’t load.');
    expect(document.querySelector('.sk-video')!.classList.contains('is-failed')).toBe(true);
    expect(document.querySelector('.sk-video__controls')).toBeNull();
    expect(screen.queryByText('A line')).toBeNull();
    expect(screen.queryByRole('button', { name: /^Play/ })).toBeNull();
    fireEvent.keyDown(screen.getByRole('group', { name: 'The Legacy of Blood, video' }), { key: 'k' });
    expect(toggle).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(retry).toHaveBeenCalled();
  });

  it('its own video\'s error shows the failed state with Try again, which loads it again; failed={null} keeps it out', () => {
    const load = vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
    const { rerender } = render(<VideoPlayer name="Red Line fight" src="/fight.mp4" />);
    fireEvent.error(document.querySelector('video')!);
    expect(screen.getByRole('alert').textContent).toContain('The video didn’t load.');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(load).toHaveBeenCalled();
    expect(screen.queryByRole('alert')).toBeNull();
    rerender(<VideoPlayer name="Red Line fight" src="/fight.mp4" failed={null} />);
    fireEvent.error(document.querySelector('video')!);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('ended with `end`, shows the end screen alone, named "{name} has ended", and moves focus from inside the player to it', () => {
    const end = <button type="button">Play Episode 3</button>;
    const { rerender } = render(<VideoPlayer {...clip} time={7} playing overlay={<span>Logo</span>} end={end} />);
    expect(screen.queryByRole('group', { name: 'Red Line fight has ended' })).toBeNull();
    screen.getByRole('button', { name: 'Pause Red Line fight' }).focus();
    rerender(<VideoPlayer {...clip} time={8} ended overlay={<span>Logo</span>} end={end} />);
    const screenEnd = screen.getByRole('group', { name: 'Red Line fight has ended' });
    expect(screenEnd.getAttribute('data-theme')).toBe('dark');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Play Episode 3' }));
    expect(screen.queryByRole('button', { name: 'Play Red Line fight again' })).toBeNull();
    expect(screen.queryByRole('slider')).toBeNull();
    expect(screen.queryByText('Logo')).toBeNull();
    const root = screen.getByRole('group', { name: 'Red Line fight, video' });
    expect(root.className).toContain('is-ending');
    fireEvent.keyDown(screenEnd, { key: 'k' });
    expect(root.className).not.toContain('is-playing');
    rerender(<VideoPlayer {...clip} time={2} end={end} />);
    expect(screen.queryByRole('group', { name: 'Red Line fight has ended' })).toBeNull();
    expect(screen.getAllByRole('button', { name: 'Play Red Line fight' }).length).toBeGreaterThan(0);
  });

  it('ended with `end` from the slot, focus outside the player stays where it is; failed wins over the end screen', () => {
    const outside = document.createElement('button');
    document.body.appendChild(outside);
    outside.focus();
    const { rerender } = render(<VideoPlayer {...clip} time={8} ended><div slot="end"><button type="button">Watch again</button></div></VideoPlayer>);
    expect(screen.getByRole('group', { name: 'Red Line fight has ended' })).toBeTruthy();
    expect(document.activeElement).toBe(outside);
    rerender(<VideoPlayer {...clip} time={8} ended failed={{ message: 'No.' }}><div slot="end"><button type="button">Watch again</button></div></VideoPlayer>);
    expect(screen.queryByRole('group', { name: 'Red Line fight has ended' })).toBeNull();
    expect(screen.getByRole('alert').textContent).toContain('No.');
    outside.remove();
  });

  it('takes the phone form\'s Minimise as `start`, a node, beside `startAt`, a number', () => {
    render(<VideoPlayer name="The Legacy of Blood" src="/legacy.mp4" step={10} compact startAt={30} start={<button type="button">Minimise player</button>} />);
    expect(document.querySelector('.sk-video__start')!.textContent).toBe('Minimise player');
  });
});

describe('VideoPlayer, paused by the viewer', () => {
  const note = <button type="button">About this moment</button>;
  const shows = () => screen.queryByRole('button', { name: 'About this moment' });
  const film = (more: object = {}) => <VideoPlayer name="Red Line fight" src="/fight.mp4" step={10} paused={note} {...more} />;
  const at = (video: HTMLVideoElement, time: number, paused = true) => {
    Object.defineProperty(video, 'currentTime', { configurable: true, writable: true, value: time });
    Object.defineProperty(video, 'paused', { configurable: true, value: paused });
  };

  const played = (video: HTMLVideoElement) => { fireEvent.play(video); fireEvent.playing(video); };

  it('shows what the app gives only once a video that played is paused, and not once it ended or failed', () => {
    render(film({ startAt: 120 }));
    const video = document.querySelector('video')!;
    fireEvent.loadedMetadata(video);
    fireEvent.seeked(video);
    expect(shows()).toBeNull();
    at(video, 120);
    played(video);
    expect(shows()).toBeNull();
    fireEvent.pause(video);
    expect(shows()!.closest('[data-theme="dark"]')).toBeTruthy();
    fireEvent.waiting(video);
    expect(shows()).toBeNull();
    fireEvent.canPlay(video);
    expect(shows()).toBeTruthy();
    played(video);
    Object.defineProperty(video, 'ended', { configurable: true, value: true });
    fireEvent.pause(video);
    fireEvent.ended(video);
    expect(shows()).toBeNull();
    Object.defineProperty(video, 'ended', { configurable: true, value: false });
    played(video);
    fireEvent.pause(video);
    expect(shows()).toBeTruthy();
    fireEvent.error(video);
    expect(shows()).toBeNull();
  });

  it('comes back when the video is loaded again and starts where it was paused, not before', () => {
    const { rerender } = render(film());
    const video = document.querySelector('video')!;
    played(video);
    at(video, 40);
    fireEvent.pause(video);
    fireEvent.emptied(video);
    expect(shows()).toBeNull();
    at(video, 0);
    rerender(film({ src: '/again.mp4', startAt: 40 }));
    expect(shows()).toBeNull();
    fireEvent.loadedMetadata(video);
    fireEvent.loadedData(video);
    expect(video.currentTime).toBe(40);
    expect(shows()).toBeTruthy();
  });

  it('and only once its frame is there', () => {
    const { rerender } = render(film());
    const video = document.querySelector('video')!;
    let seeking = false;
    Object.defineProperty(video, 'seeking', { configurable: true, get: () => seeking });
    played(video);
    at(video, 40);
    fireEvent.pause(video);
    fireEvent.emptied(video);
    rerender(film({ src: '/again.mp4', startAt: 40 }));
    seeking = true;
    fireEvent.loadedMetadata(video);
    fireEvent.loadedData(video);
    expect(shows()).toBeNull();
    seeking = false;
    fireEvent.seeked(video);
    expect(shows()).toBeTruthy();
  });

  it('nor does it when loaded again a little further on', () => {
    const { rerender } = render(film());
    const video = document.querySelector('video')!;
    played(video);
    at(video, 40.2);
    fireEvent.pause(video);
    fireEvent.emptied(video);
    rerender(film({ src: '/again.mp4', startAt: 41 }));
    fireEvent.loadedMetadata(video);
    fireEvent.loadedData(video);
    fireEvent.seeked(video);
    expect(shows()).toBeNull();
  });

  it('paused again before any of it has played, it is as before its first play', () => {
    render(film({ startAt: 120 }));
    const video = document.querySelector('video')!;
    fireEvent.loadedMetadata(video);
    fireEvent.play(video);
    fireEvent.waiting(video);
    at(video, 120);
    fireEvent.pause(video);
    fireEvent.canPlay(video);
    expect(shows()).toBeNull();
    played(video);
    fireEvent.pause(video);
    expect(shows()).toBeTruthy();
    fireEvent.play(video);
    fireEvent.pause(video);
    expect(shows()).toBeTruthy();
  });

  it('never comes back over another video that starts at the same moment', () => {
    const { rerender } = render(film());
    const video = document.querySelector('video')!;
    played(video);
    at(video, 40);
    fireEvent.pause(video);
    fireEvent.emptied(video);
    rerender(film({ name: 'The last train', src: '/train.mp4', startAt: 40 }));
    fireEvent.loadedMetadata(video);
    fireEvent.seeked(video);
    expect(shows()).toBeNull();
  });

  it('nor when neither video has a name to know it by', () => {
    const { rerender } = render(film({ name: undefined }));
    const video = document.querySelector('video')!;
    played(video);
    at(video, 40);
    fireEvent.pause(video);
    fireEvent.emptied(video);
    rerender(film({ name: undefined, src: '/train.mp4', startAt: 40 }));
    fireEvent.loadedMetadata(video);
    fireEvent.seeked(video);
    expect(shows()).toBeNull();
  });

  it('back at the very start, the video is as before its first play', () => {
    render(film());
    const video = document.querySelector('video')!;
    played(video);
    at(video, 40);
    fireEvent.pause(video);
    expect(shows()).toBeTruthy();
    at(video, 0);
    fireEvent.timeUpdate(video);
    fireEvent.seeked(video);
    expect(shows()).toBeNull();
    expect(document.querySelector('.sk-video__big')).not.toBeNull();
  });

  it('gone to the end screen, it never takes focus back later', () => {
    const more = { ...episode, paused: note, end: <button type="button">Next one</button> };
    const { rerender } = render(<VideoPlayer {...more} time={100} />);
    shows()!.focus();
    rerender(<VideoPlayer {...more} time={600} ended />);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Next one' }));
    const outside = document.body.appendChild(document.createElement('button'));
    outside.focus();
    rerender(<VideoPlayer {...more} time={600} ended end={undefined} />);
    expect(document.activeElement).toBe(outside);
    outside.remove();
  });

  it('what is typed in a field of the app\'s is never one of the player\'s keys', () => {
    const onToggle = vi.fn(), onMute = vi.fn();
    render(<VideoPlayer {...episode} time={100} paused={<input aria-label="Note" />} onToggle={onToggle} onMute={onMute} />);
    for (const key of ['k', 'm', ' ', 'ArrowLeft']) fireEvent.keyDown(screen.getByRole('textbox', { name: 'Note' }), { key });
    expect(onToggle).not.toHaveBeenCalled();
    expect(onMute).not.toHaveBeenCalled();
  });

  it('nor what is typed in a field it draws elsewhere in the player', () => {
    const onToggle = vi.fn(), onMute = vi.fn();
    const InPlayer = () => {
      const [player, setPlayer] = useState<Element | null>(null);
      return <><span ref={(e) => { if (e) setPlayer(e.closest('.sk-video')); }}>More</span>{player && createPortal(<input aria-label="Find" />, player)}</>;
    };
    render(<VideoPlayer {...episode} time={100} paused={<InPlayer />} onToggle={onToggle} onMute={onMute} />);
    for (const key of ['k', 'm']) fireEvent.keyDown(screen.getByRole('textbox', { name: 'Find' }), { key });
    expect(onToggle).not.toHaveBeenCalled();
    expect(onMute).not.toHaveBeenCalled();
  });

  it('from it the browser keeps its own shortcuts', () => {
    const onMute = vi.fn(), onSeek = vi.fn();
    render(<VideoPlayer {...episode} time={100} paused={note} onMute={onMute} onSeek={onSeek} />);
    for (const press of [{ key: 'm', metaKey: true }, { key: 'm', ctrlKey: true }, { key: 'ArrowLeft', altKey: true }]) {
      const down = createEvent.keyDown(shows()!, press);
      fireEvent(shows()!, down);
      expect(down.defaultPrevented).toBe(false);
    }
    expect(onMute).not.toHaveBeenCalled();
    expect(onSeek).not.toHaveBeenCalled();
  });

  it('a key the app\'s part has answered is not the player\'s too', () => {
    const onSeek = vi.fn();
    render(<VideoPlayer {...episode} time={100} onSeek={onSeek} paused={<button type="button" onKeyDown={(e) => { if (e.key === 'ArrowRight') e.preventDefault(); }}>Tabs</button>} />);
    fireEvent.keyDown(screen.getByRole('button', { name: 'Tabs' }), { key: 'ArrowRight' });
    expect(onSeek).not.toHaveBeenCalled();
    fireEvent.keyDown(screen.getByRole('button', { name: 'Tabs' }), { key: 'ArrowLeft' });
    expect(onSeek).toHaveBeenCalledWith(95);
  });

  it('with no room above the controls it is out of sight and reach, and a clip keeps its large play', () => {
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(44);
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(120);
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(10);
    render(<VideoPlayer {...clip} time={3} paused={note} />);
    expect(document.querySelector('.sk-video__paused')!.classList.contains('is-tight')).toBe(true);
    expect(document.querySelector('.sk-video__big')).not.toBeNull();
    expect(readFileSync('src/ui/VideoPlayer/VideoPlayer.css', 'utf8')).toContain('.sk-video__paused.is-tight{visibility:hidden;content-visibility:hidden}');
  });

  it('a scaled page does not change whether it has room', () => {
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(44);
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 110, 150));
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(120);
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(60);
    render(<VideoPlayer {...episode} time={100} paused={note} />);
    expect(document.querySelector('.sk-video__paused')!.classList.contains('is-tight')).toBe(false);
  });

  it('a video put in after the first was taken out does not come with its pause', () => {
    const { rerender } = render(film());
    const video = document.querySelector('video')!;
    played(video);
    at(video, 40);
    fireEvent.pause(video);
    expect(shows()).toBeTruthy();
    rerender(film({ src: undefined, poster: '/first.jpg', time: 0 }));
    rerender(film({ name: 'The last train', src: '/train.mp4', startAt: 40 }));
    const next = document.querySelector('video')!;
    at(next, 40);
    fireEvent.loadedMetadata(next);
    fireEvent.seeked(next);
    expect(shows()).toBeNull();
  });

  it('loaded again from its start, a seek to where it was paused is not that pause', () => {
    const { rerender } = render(film());
    const video = document.querySelector('video')!;
    played(video);
    at(video, 40);
    fireEvent.pause(video);
    at(video, 0);
    fireEvent.emptied(video);
    rerender(film({ src: '/again.mp4', startAt: 0 }));
    fireEvent.loadedMetadata(video);
    fireEvent.loadedData(video);
    at(video, 40);
    fireEvent.seeked(video);
    expect(shows()).toBeNull();
  });

  it('paused in its first second and loaded again from its start, it stays away after a seek', () => {
    const { rerender } = render(film());
    const video = document.querySelector('video')!;
    played(video);
    at(video, 0.5);
    fireEvent.pause(video);
    at(video, 0);
    fireEvent.emptied(video);
    rerender(film({ src: '/again.mp4', startAt: 0 }));
    fireEvent.loadedMetadata(video);
    fireEvent.loadedData(video);
    at(video, 40);
    fireEvent.seeked(video);
    fireEvent.timeUpdate(video);
    expect(shows()).toBeNull();
  });

  it('loaded again from its start with no first frame yet, the first seek is not that pause', () => {
    const { rerender } = render(film());
    const video = document.querySelector('video')!;
    played(video);
    at(video, 40);
    fireEvent.pause(video);
    at(video, 0);
    fireEvent.emptied(video);
    rerender(film({ src: '/again.mp4', startAt: 0 }));
    fireEvent.loadedMetadata(video);
    at(video, 40);
    fireEvent.seeked(video);
    fireEvent.loadedData(video);
    expect(shows()).toBeNull();
  });

  it('loaded again by the app, it comes back once the app has put it where it was paused, and not by the viewer\'s seek', () => {
    const again = (from = 0) => {
      const { unmount } = render(film({ src: undefined, onMedia: () => {} }));
      const video = document.querySelector('video')!;
      played(video);
      at(video, 40);
      fireEvent.pause(video);
      at(video, from);
      fireEvent.emptied(video);
      fireEvent.loadedMetadata(video);
      fireEvent.loadedData(video);
      expect(shows()).toBeNull();
      return { video, unmount };
    };
    const byApp = again();
    at(byApp.video, 40);
    fireEvent.seeked(byApp.video);
    expect(shows()).toBeTruthy();
    // Moved while still paused, then loaded again there
    fireEvent.keyDown(byApp.video, { key: 'l' });
    at(byApp.video, 50);
    fireEvent.seeked(byApp.video);
    at(byApp.video, 0);
    fireEvent.emptied(byApp.video);
    fireEvent.loadedMetadata(byApp.video);
    at(byApp.video, 50);
    fireEvent.seeked(byApp.video);
    expect(shows()).toBeTruthy();
    byApp.unmount();
    // A stream whose first frame is not at zero
    const later = again(10);
    // Put somewhere it can play from first
    at(later.video, 35);
    fireEvent.seeked(later.video);
    expect(shows()).toBeNull();
    at(later.video, 40);
    fireEvent.seeked(later.video);
    expect(shows()).toBeTruthy();
    later.unmount();
    const byViewer = again();
    fireEvent.keyDown(byViewer.video, { key: 'l' });
    at(byViewer.video, 40);
    fireEvent.seeked(byViewer.video);
    expect(shows()).toBeNull();
  });

  it('gives way while a seek waits for its frame, and comes back with it', () => {
    vi.useFakeTimers();
    render(film());
    const video = document.querySelector('video')!;
    let seeking = false;
    Object.defineProperty(video, 'seeking', { configurable: true, get: () => seeking });
    played(video);
    at(video, 40);
    fireEvent.pause(video);
    const seek = (to: number) => { seeking = true; at(video, to); fireEvent.seeking(video); };
    const land = () => { seeking = false; fireEvent.seeked(video); };
    seek(50);
    act(() => { vi.advanceTimersByTime(100); });
    expect(shows()).toBeTruthy();
    land();
    act(() => { vi.advanceTimersByTime(1000); });
    expect(shows()).toBeTruthy();
    seek(60);
    act(() => { vi.advanceTimersByTime(1000); });
    expect(shows()).toBeNull();
    land();
    expect(shows()).toBeTruthy();
    seek(70);
    act(() => { vi.advanceTimersByTime(1000); seeking = false; video.dispatchEvent(new Event('seeked')); });
    expect(shows()).toBeTruthy();
  });

  it('given while a seek already waits, it stays away until the frame comes', () => {
    vi.useFakeTimers();
    const { rerender } = render(film({ paused: undefined }));
    const video = document.querySelector('video')!;
    let seeking = true;
    Object.defineProperty(video, 'seeking', { configurable: true, get: () => seeking });
    played(video);
    at(video, 40);
    fireEvent.pause(video);
    fireEvent.seeking(video);
    rerender(film());
    act(() => { vi.advanceTimersByTime(1000); });
    expect(shows()).toBeNull();
    seeking = false;
    fireEvent.seeked(video);
    expect(shows()).toBeTruthy();
  });

  it('put there only once it is another video, by its name, it is not that pause', () => {
    const its = { src: undefined, onMedia: () => {} };
    const { rerender } = render(film(its));
    const video = document.querySelector('video')!;
    played(video);
    at(video, 40);
    fireEvent.pause(video);
    at(video, 0);
    fireEvent.emptied(video);
    fireEvent.loadedMetadata(video);
    rerender(film({ ...its, name: 'The last train' }));
    at(video, 40);
    fireEvent.seeked(video);
    expect(shows()).toBeNull();
  });

  it('the viewer\'s seek before a reloaded video is known is not that pause', () => {
    render(film({ src: undefined, onMedia: () => {} }));
    const video = document.querySelector('video')!;
    played(video);
    at(video, 40);
    fireEvent.pause(video);
    at(video, 0);
    fireEvent.emptied(video);
    fireEvent.keyDown(video, { key: 'l' });
    at(video, 40);
    fireEvent.loadedMetadata(video);
    fireEvent.loadedData(video);
    fireEvent.seeked(video);
    expect(shows()).toBeNull();
  });

  it('a video taken away while a seek waits holds nothing back after', () => {
    vi.useFakeTimers();
    const { rerender } = render(film());
    const video = document.querySelector('video')!;
    Object.defineProperty(video, 'seeking', { configurable: true, get: () => true });
    played(video);
    at(video, 40);
    fireEvent.pause(video);
    fireEvent.seeking(video);
    act(() => { vi.advanceTimersByTime(1000); });
    expect(shows()).toBeNull();
    rerender(film({ src: undefined, poster: '/first.jpg', time: 40 }));
    expect(shows()).toBeTruthy();
  });

  it('settles while another update waits', () => {
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(400);
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(60);
    render(film({ cues: [{ start: 0, end: 90, text: 'A line' }] }));
    const video = document.querySelector('video')!;
    played(video);
    at(video, 40);
    act(() => {
      startTransition(() => { video.dispatchEvent(new Event('timeupdate')); });
      video.dispatchEvent(new Event('pause'));
    });
    expect(shows()).toBeTruthy();
  });

  it('what grows inside it later is measured again', async () => {
    let more = 200;
    const watched = new Set<Element>();
    vi.stubGlobal('ResizeObserver', class { observe(e: Element) { watched.add(e); } unobserve(e: Element) { watched.delete(e); } disconnect() {} });
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(200);
    vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockImplementation(() => more);
    render(<VideoPlayer {...episode} time={100} paused={<p>A note</p>} />);
    const area = document.querySelector<HTMLElement>('.sk-video__paused')!;
    expect(area.classList.contains('is-over')).toBe(false);
    more = 900;
    await act(async () => { area.querySelector('p')!.append('and much more of it'); });
    expect(area.classList.contains('is-over')).toBe(true);
    const late = document.createElement('p');
    await act(async () => { area.append(late); });
    expect(watched).toContain(late);
    const inner = document.createElement('span');
    await act(async () => { late.append(inner); });
    expect(watched).toContain(inner);
    await act(async () => { late.remove(); });
    expect(watched).not.toContain(late);
    expect(watched).not.toContain(inner);
    expect(watched).toContain(area);
    vi.unstubAllGlobals();
  });

  it('words alone stand in an element of their own, which takes the press', () => {
    render(<VideoPlayer {...episode} time={100} paused="About this moment" />);
    expect(screen.getByText('About this moment').parentElement!.classList.contains('sk-video__paused')).toBe(true);
    cleanup();
    render(<VideoPlayer {...episode} time={100} paused={<><>In a fragment</><b>and more</b></>} />);
    expect(screen.getByText('In a fragment').parentElement!.classList.contains('sk-video__paused')).toBe(true);
  });

  it.each([[true], [[]], [[null, false]], [''], [<Fragment key="f">{null}</Fragment>]])('nothing in it (%#) is no slot: a paused clip keeps its large play', (nothing) => {
    render(<VideoPlayer {...clip} time={3} paused={nothing} />);
    expect(document.querySelector('.sk-video__paused')).toBeNull();
    expect(document.querySelector('.sk-video__big')).not.toBeNull();
  });

  it('wider than its space, Left and Right on it scroll it and never move the video', () => {
    const onSeek = vi.fn();
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(700);
    const wide = vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(1400);
    render(<VideoPlayer {...episode} time={100} onSeek={onSeek} paused="A wide note" />);
    const area = document.querySelector<HTMLElement>('.sk-video__paused')!;
    fireEvent.keyDown(area, { key: 'ArrowRight' });
    expect(onSeek).not.toHaveBeenCalled();
    wide.mockReturnValue(700);
    fireEvent.keyDown(area, { key: 'ArrowRight' });
    expect(onSeek).toHaveBeenCalledWith(105);
  });

  it('put in while the large play has focus, focus moves to play', () => {
    const { rerender } = render(<VideoPlayer {...clip} time={3} />);
    document.querySelector<HTMLElement>('.sk-video__big')!.focus();
    rerender(<VideoPlayer {...clip} time={3} paused={note} />);
    expect(document.querySelector('.sk-video__big')).toBeNull();
    expect(document.activeElement).toBe(document.querySelector('.sk-video__play'));
  });

  it('what the app opens from it elsewhere in the page keeps its keys', () => {
    const onMute = vi.fn();
    render(<VideoPlayer {...episode} time={100} onMute={onMute} paused={<>{createPortal(<input aria-label="Find" />, document.body)}<button type="button">More</button></>} />);
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Find' }), { key: 'm' });
    expect(onMute).not.toHaveBeenCalled();
    fireEvent.keyDown(screen.getByRole('button', { name: 'More' }), { key: 'm' });
    expect(onMute).toHaveBeenCalledWith(true);
  });

  it('gone with focus in what it opened elsewhere in the page, focus moves to play', () => {
    const find = <>{createPortal(<input aria-label="Find" />, document.body)}</>;
    const { rerender } = render(<VideoPlayer {...episode} time={100} paused={find} />);
    act(() => screen.getByRole('textbox', { name: 'Find' }).focus());
    rerender(<VideoPlayer {...episode} time={100} playing paused={find} />);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Pause The Legacy of Blood' }));
  });

  it('gone to the end screen with focus in what it opened elsewhere, focus moves to the end screen', () => {
    const more = { ...episode, paused: <>{createPortal(<input aria-label="Find" />, document.body)}</>, end: <button type="button">Next one</button> };
    const { rerender } = render(<VideoPlayer {...more} time={100} />);
    act(() => screen.getByRole('textbox', { name: 'Find' }).focus());
    rerender(<VideoPlayer {...more} time={600} ended />);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Next one' }));
  });

  it('gone to a failure with focus inside, focus moves to what the failure offers', () => {
    const { rerender } = render(<VideoPlayer {...episode} time={100} paused={note} />);
    shows()!.focus();
    rerender(<VideoPlayer {...episode} time={100} paused={note} failed={{ action: { label: 'Load again' } }} />);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Load again' }));
  });

  it('a player inside it keeps its own keys', () => {
    const outer = vi.fn(), inner = vi.fn();
    render(<VideoPlayer {...episode} time={100} onToggle={outer} paused={<VideoPlayer {...clip} time={3} onToggle={inner} />} />);
    fireEvent.keyDown(document.querySelector('.sk-video__paused .sk-video__play')!, { key: 'k' });
    expect(inner).toHaveBeenCalledTimes(1);
    expect(outer).not.toHaveBeenCalled();
  });

  it('a new least height counts at once', () => {
    let least = 44;
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(() => least);
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(400);
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(60);
    const { rerender } = render(<VideoPlayer {...episode} time={100} paused={note} />);
    expect(shows()).toBeTruthy();
    least = 80;
    rerender(<VideoPlayer {...episode} time={100} paused={note} className="tall" />);
    expect(shows()).toBeNull();
    least = 44;
    rerender(<VideoPlayer {...episode} time={100} paused={note} />);
    expect(shows()).toBeTruthy();
  });

  it('a summary in it keeps Space', () => {
    const onToggle = vi.fn();
    render(<VideoPlayer {...episode} time={100} onToggle={onToggle} paused={<details><summary>More</summary>Here</details>} />);
    const space = createEvent.keyDown(screen.getByText('More'), { key: ' ' });
    fireEvent(screen.getByText('More'), space);
    expect(space.defaultPrevented).toBe(false);
    expect(onToggle).not.toHaveBeenCalled();
  });

  it('taken away with focus inside, focus moves to play', () => {
    const { rerender } = render(<VideoPlayer {...episode} time={100} paused={note} />);
    shows()!.focus();
    rerender(<VideoPlayer {...episode} time={100} />);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Play The Legacy of Blood' }));
  });

  it('a player inside it takes no room from it', () => {
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) { return this.classList.contains('sk-video__cap') ? 90 : 0; });
    render(<VideoPlayer {...episode} time={100} paused={<VideoPlayer {...clip} time={3} caption="A line" />} />);
    expect(document.querySelectorAll('.sk-video__cap')).toHaveLength(1);
    expect(document.querySelector<HTMLElement>('.sk-video')!.style.getPropertyValue('--video-paused-foot')).toBe('');
    // Nor does it get this one's
    expect(readFileSync('src/ui/VideoPlayer/VideoPlayer.css', 'utf8')).toContain('.sk-video__paused .sk-video{--video-paused-foot:0px;');
  });

  it('focus put in it while an update that ends it waits still moves to play', async () => {
    let ready = false, go = () => {};
    const wait = new Promise<void>((done) => { go = () => { ready = true; done(); }; });
    const Late = () => { if (!ready) throw wait; return null; };
    const { rerender } = render(<VideoPlayer {...episode} time={100} paused={note} />);
    act(() => startTransition(() => rerender(<VideoPlayer {...episode} time={100} playing paused={note} overlay={<Late />} />)));
    shows()!.focus();
    await act(async () => { go(); await wait; });
    expect(shows()).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Pause The Legacy of Blood' }));
  });

  it('goes when the video fails, also where the app shows that itself', () => {
    render(film({ failed: null }));
    const video = document.querySelector('video')!;
    played(video);
    at(video, 40);
    fireEvent.pause(video);
    expect(shows()).toBeTruthy();
    fireEvent.error(video);
    expect(shows()).toBeNull();
  });

  it('its own scrollbar never counts as lost room', () => {
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(44);
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(35);
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(50);
    render(<VideoPlayer {...episode} time={100} paused={note} />);
    expect(document.querySelector('.sk-video__paused')!.classList.contains('is-tight')).toBe(false);
  });

  it('out of room while focus is in it, focus moves to play', () => {
    let room = 200;
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(44);
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(400);
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) { return this.classList.contains('sk-video__paused') ? room : 0; });
    const { rerender } = render(<VideoPlayer {...episode} time={100} paused={note} />);
    shows()!.focus();
    room = 10;
    rerender(<VideoPlayer {...episode} time={100} caption="A longer line" paused={note} />);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Play The Legacy of Blood' }));
  });

  it('out of room, what it opened elsewhere goes with it, by the least height as it is now', () => {
    let least = 44;
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(() => least);
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(400);
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(60);
    const resized: (() => void)[] = [];
    vi.stubGlobal('ResizeObserver', class { constructor(run: () => void) { resized.push(run); } observe() {} disconnect() {} });
    render(<VideoPlayer {...episode} time={100} paused={<>{createPortal(<input aria-label="Find" />, document.body)}</>} />);
    expect(screen.queryByRole('textbox', { name: 'Find' })).toBeTruthy();
    least = 80;
    act(() => resized.forEach((run) => run()));
    expect(screen.queryByRole('textbox', { name: 'Find' })).toBeNull();
    least = 44;
    act(() => resized.forEach((run) => run()));
    expect(screen.queryByRole('textbox', { name: 'Find' })).toBeTruthy();
    vi.unstubAllGlobals();
  });

  it('more than fits, words alone too, scrolls by pointer and keyboard', () => {
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(200);
    let more = 900;
    const onToggle = vi.fn();
    vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockImplementation(() => more);
    render(<VideoPlayer {...episode} time={100} onToggle={onToggle} paused="A long note" />);
    const area = document.querySelector<HTMLElement>('.sk-video__paused')!;
    expect(area.tabIndex).toBe(0);
    expect(area.classList.contains('is-over')).toBe(true);
    const space = createEvent.keyDown(area, { key: ' ' });
    fireEvent(area, space);
    expect(space.defaultPrevented).toBe(false);
    expect(onToggle).not.toHaveBeenCalled();
    more = 200;
    fireEvent.keyDown(area, { key: ' ' });
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it('comes after the controls, its button keeps Space, the other keys work from it, and focus moves to play as it goes', () => {
    const onToggle = vi.fn(), onSeek = vi.fn(), onMute = vi.fn();
    const { rerender } = render(<VideoPlayer {...episode} time={100} paused={note} onToggle={onToggle} onSeek={onSeek} onMute={onMute} />);
    const button = shows()!;
    expect(document.querySelector('.sk-video__controls')!.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    button.focus();
    fireEvent.keyDown(button, { key: ' ' });
    expect(onToggle).not.toHaveBeenCalled();
    fireEvent.keyDown(button, { key: 'ArrowRight' });
    expect(onSeek).toHaveBeenLastCalledWith(105);
    fireEvent.keyDown(button, { key: 'm' });
    expect(onMute).toHaveBeenCalledWith(true);
    fireEvent.keyDown(button, { key: 'k' });
    expect(onToggle).toHaveBeenCalledWith(true);
    rerender(<VideoPlayer {...episode} time={100} playing paused={note} />);
    expect(shows()).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Pause The Legacy of Blood' }));
  });

  it('takes the large play\'s place on a clip, is not in the phone form, and without it a paused clip is as before', () => {
    const { rerender } = render(<VideoPlayer {...clip} time={3} paused={note} />);
    expect(document.querySelector('.sk-video__big')).toBeNull();
    rerender(<VideoPlayer {...clip} time={0} paused={note} />);
    expect(shows()).toBeNull();
    rerender(<VideoPlayer {...episode} time={100} compact paused={note} />);
    expect(shows()).toBeNull();
    rerender(<VideoPlayer {...clip} time={3} />);
    expect(document.querySelector('.sk-video__big')).not.toBeNull();
    expect(document.querySelector('.sk-video__paused')).toBeNull();
  });
});
