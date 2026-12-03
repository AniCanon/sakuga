import { act, cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { usePageLock } from './pageLock';

function Holder({ on }: { on: boolean }) {
  usePageLock(on);
  return null;
}

afterEach(() => { cleanup(); vi.restoreAllMocks(); document.documentElement.style.cssText = ''; document.body.style.cssText = ''; });

describe('the page lock', () => {
  it('holds the page still where it was while an overlay is open, and puts it back on close', () => {
    Object.defineProperty(window, 'scrollY', { value: 420, configurable: true });
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const { rerender } = render(<Holder on />);
    const de = document.documentElement;
    expect(de.style.overflow).toBe('hidden');
    expect(de.hasAttribute('data-sk-page-locked')).toBe(true);
    expect(document.body.style.position).toBe('fixed');
    expect(document.body.style.top).toBe('-420px');
    rerender(<Holder on={false} />);
    expect(de.style.overflow).toBe('');
    expect(de.hasAttribute('data-sk-page-locked')).toBe(false);
    expect(document.body.style.position).toBe('');
    expect(scrollTo).toHaveBeenCalledWith(0, 420);
  });

  it('is counted, so closing the top of two stacked overlays keeps the page held', () => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const first = render(<Holder on />);
    const second = render(<Holder on />);
    act(() => second.unmount());
    expect(document.documentElement.hasAttribute('data-sk-page-locked')).toBe(true);
    act(() => first.unmount());
    expect(document.documentElement.hasAttribute('data-sk-page-locked')).toBe(false);
  });
});
