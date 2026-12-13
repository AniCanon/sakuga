import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { announce as publicAnnounce } from '../ui';
import { announce, liveRegion, statusWords } from './live';

describe('the live region', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('says a message, then clears it 7 seconds later so a reader never comes on a stale one', () => {
    announce('Cover chosen');
    const box = liveRegion()!;
    vi.advanceTimersByTime(60);
    expect(box.textContent).toBe('Cover chosen');
    vi.advanceTimersByTime(6999);
    expect(box.textContent).toBe('Cover chosen');
    vi.advanceTimersByTime(1);
    expect(box.textContent).toBe('');
  });

  it('a new message keeps its own 7 seconds, not the time left on the one before', () => {
    announce('First');
    vi.advanceTimersByTime(5000);
    announce('Second');
    vi.advanceTimersByTime(60 + 6000);
    expect(liveRegion()!.textContent).toBe('Second');
    vi.advanceTimersByTime(1000);
    expect(liveRegion()!.textContent).toBe('');
  });

  it('clears at once when the page changes language, and says nothing for it', async () => {
    announce('Scene unlinked');
    vi.advanceTimersByTime(60);
    expect(liveRegion()!.textContent).toBe('Scene unlinked');
    document.documentElement.setAttribute('lang', 'pt-BR');
    await vi.waitFor(() => expect(liveRegion()!.textContent).toBe(''));
    vi.advanceTimersByTime(8000);
    expect(liveRegion()!.textContent).toBe('');
    // The same words, said again after the clear, are said: the clear forgot them
    announce('Scene unlinked');
    vi.advanceTimersByTime(60);
    expect(liveRegion()!.textContent).toBe('Scene unlinked');
  });
});

describe('announce in the public package', () => {
  it('is the same live region the components speak through', () => {
    expect(publicAnnounce).toBe(announce);
  });
});

describe('the words a status says', () => {
  it('gives a part with no closing mark a full stop before the next, and never after the last', () => {
    expect(statusWords('Couldn’t draw this panel', 'Nothing was charged')).toBe('Couldn’t draw this panel. Nothing was charged');
    expect(statusWords('Couldn’t draw this panel')).toBe('Couldn’t draw this panel');
  });

  it('keeps a closing mark the part already has, inside a quote or a bracket and in Japanese too', () => {
    for (const part of ['Saved.', 'Draw it again?', 'Drawing…', 'She said “Wait!”', '(See the script.)', '描けませんでした。']) expect(statusWords(part, 'Next')).toBe(`${part} Next`);
  });

  it('drops a blank part and anything that is not words', () => {
    expect(statusWords('  ', 'Nothing was charged.', undefined, 4)).toBe('Nothing was charged.');
  });
});
