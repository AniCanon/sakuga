import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MangaReader, type ReaderPanel } from './MangaReader';

/* jsdom has no Element.scrollTo, and its videos neither play nor pause */
beforeEach(() => {
  Element.prototype.scrollTo = () => {};
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(() => Promise.resolve());
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

const withPanel = (panel: Partial<ReaderPanel>) => {
  const pages = [{ image: '/cover.jpg' }, { image: '/p1.jpg', panels: [{ x: 10, y: 20, w: 40, h: 30, src: '/p1-1.mp4', poster: '/p1-1.jpg', alt: 'Page 1, panel 1', ...panel }] }];
  return render(<MangaReader title="The Winter" pages={pages} defaultPage={1} compact={false} spread={false} />);
};

describe('MangaReader moving panels', () => {
  it('plays in place, silent, clipped to its shape, with nothing over it', () => {
    const { container } = withPanel({ clip: [[0, 0], [100, 0], [100, 80], [0, 100]] });
    const video = container.querySelector('.sk-reader__panel video') as HTMLVideoElement;
    expect(video.muted).toBe(true);
    expect(video.style.clipPath).toBe('polygon(0% 0%, 100% 0%, 100% 80%, 0% 100%)');
    expect(container.querySelector('.sk-reader__panelctl')).toBeNull();
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalled();
  });

  it('with sound, the viewer turns it on and off: a toggle named for what it does', () => {
    const { container } = withPanel({ sound: true });
    const on = screen.getByRole('button', { name: 'Turn the sound on' });
    expect(on.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(on);
    expect((container.querySelector('.sk-reader__panel video') as HTMLVideoElement).muted).toBe(false);
    expect(screen.getByRole('button', { name: 'Turn the sound off' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('without autoplay it waits for a press, then offers its pause', () => {
    withPanel({ autoplay: false });
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Play this panel' }));
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Pause this panel' })).toBeTruthy();
  });

  it('full screen only: the still and a play that opens it over the reader, with sound; Escape closes it and gives the press back', () => {
    const { container } = withPanel({ mode: 'fullscreen', sound: true, fullSrc: '/p1-1-full.mp4' });
    expect(container.querySelector('.sk-reader__panel video')).toBeNull();
    expect(container.querySelector('.sk-reader__panel.is-still img')!.getAttribute('src')).toBe('/p1-1.jpg');
    const play = screen.getByRole('button', { name: 'Play this panel full screen' });
    play.focus();
    fireEvent.click(play);
    const full = screen.getByRole('dialog', { name: 'Page 1, panel 1, full screen' });
    expect(full.querySelector('video')!.getAttribute('src')).toBe('/p1-1-full.mp4');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Close' }));
    act(() => { fireEvent.keyDown(full, { key: 'Escape' }); });
    expect(screen.queryByRole('dialog', { name: /full screen/ })).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Play this panel full screen' }));
  });

  it('both: plays in place, and a press plays it full screen while the page waits', () => {
    withPanel({ mode: 'both' });
    fireEvent.click(screen.getByRole('button', { name: 'Play this panel full screen' }));
    expect(screen.getByRole('dialog', { name: 'Page 1, panel 1, full screen' })).toBeTruthy();
    expect(HTMLMediaElement.prototype.pause).toHaveBeenCalled();
  });

  it('loops by default; loop false plays it once and leaves it on its last frame', () => {
    const { container, unmount } = withPanel({});
    expect((container.querySelector('.sk-reader__panel video') as HTMLVideoElement).loop).toBe(true);
    unmount();
    const once = withPanel({ loop: false });
    expect((once.container.querySelector('.sk-reader__panel video') as HTMLVideoElement).loop).toBe(false);
  });

  it('muted false starts it with its sound on, the toggle saying so', () => {
    const { container } = withPanel({ sound: true, muted: false });
    expect((container.querySelector('.sk-reader__panel video') as HTMLVideoElement).muted).toBe(false);
    expect(screen.getByRole('button', { name: 'Turn the sound off' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('when the browser won\'t start it with sound, it plays silent and the toggle offers the sound', async () => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function (this: HTMLMediaElement) {
      return this.muted ? Promise.resolve() : Promise.reject(new DOMException('blocked', 'NotAllowedError'));
    });
    const { container } = withPanel({ sound: true, muted: false });
    await act(async () => {});
    expect((container.querySelector('.sk-reader__panel video') as HTMLVideoElement).muted).toBe(true);
    expect(screen.getByRole('button', { name: 'Turn the sound on' })).toBeTruthy();
  });

  it('unmute false plays it silent in place with no sound button, whatever muted says; full screen it has its sound', () => {
    const { container } = withPanel({ sound: true, muted: false, unmute: false, mode: 'both' });
    expect((container.querySelector('.sk-reader__panel video') as HTMLVideoElement).muted).toBe(true);
    expect(screen.queryByRole('button', { name: /Turn the sound/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Play this panel full screen' }));
    expect((screen.getByRole('dialog', { name: 'Page 1, panel 1, full screen' }).querySelector('video') as HTMLVideoElement).muted).toBe(false);
  });

  it('lays what the page draws above its clips over them, unread and letting presses through; a page with no clip has it in its picture already', () => {
    const page = (panels?: ReaderPanel[]) => [{ image: '/cover.jpg' }, { image: '/p1.jpg', over: '/p1-over.png', panels }];
    const { container, rerender } = render(<MangaReader title="The Winter" pages={page([{ x: 0, y: 0, w: 50, h: 50, src: '/a.mp4' }])} defaultPage={1} compact={false} spread={false} />);
    const over = container.querySelector('.sk-reader__over')!;
    expect(over.getAttribute('src')).toBe('/p1-over.png');
    expect(over.getAttribute('aria-hidden')).toBe('true');
    rerender(<MangaReader title="The Winter" pages={page()} defaultPage={1} compact={false} spread={false} />);
    expect(container.querySelector('.sk-reader__over')).toBeNull();
  });
});
