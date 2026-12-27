import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Icon } from './Icon/Icon';
import { Button } from './Button/Button';
import { DropZone } from './DropZone/DropZone';
import { Sakuga, useTheme } from './Sakuga';
import { Thumb } from './Thumb/Thumb';
import { VideoPlayer } from './VideoPlayer/VideoPlayer';
import { THEME_KEY } from './theme';

afterEach(() => { cleanup(); localStorage.clear(); document.documentElement.removeAttribute('data-theme'); vi.useRealTimers(); vi.unstubAllGlobals(); });

function Shows() {
  const { theme, setTheme } = useTheme();
  return <button type="button" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>{theme}</button>;
}

/* A device whose theme can change under the page, and how many are listening to it */
function stubDevice(first: 'light' | 'dark') {
  let light = first === 'light';
  const heard = new Set<() => void>();
  vi.stubGlobal('matchMedia', (q: string) => (q === '(prefers-color-scheme: light)'
    ? { get matches() { return light; }, addEventListener: (_: string, f: () => void) => heard.add(f), removeEventListener: (_: string, f: () => void) => heard.delete(f) }
    : { matches: false, addEventListener() {}, removeEventListener() {} }));
  return { heard, set: (to: 'light' | 'dark') => act(() => { light = to === 'light'; heard.forEach((f) => f()); }) };
}

const attribute = () => document.documentElement.getAttribute('data-theme');
const otherTab = (key: string | null, newValue: string | null) => act(() => { window.dispatchEvent(new StorageEvent('storage', { key, newValue })); });

function Choices() {
  const { theme, choice, setTheme } = useTheme();
  return <>
    <output>{`${choice}: ${theme}`}</output>
    {(['system', 'light', 'dark', null] as const).map((c) => <button key={String(c)} type="button" onClick={() => setTheme(c)}>{String(c)}</button>)}
  </>;
}
const says = () => document.querySelector('output')!.textContent;
const choose = (name: string) => act(() => { screen.getByRole('button', { name }).click(); });

describe('the default theme', () => {
  it('stays dark on a light device when the app asks for nothing', () => {
    stubDevice('light');
    render(<Sakuga icons=""><Choices /></Sakuga>);
    expect(says()).toBe('dark: dark');
    expect(attribute()).toBeNull();
  });

  it('is light when the app says so, and again when the choice is cleared', () => {
    render(<Sakuga icons="" defaultTheme="light"><Choices /></Sakuga>);
    expect([says(), attribute()]).toEqual(['light: light', 'light']);
    choose('dark');
    expect([says(), attribute()]).toEqual(['dark: dark', 'dark']);
    choose('null');
    expect([says(), attribute(), localStorage.getItem(THEME_KEY)]).toEqual(['light: light', 'light', null]);
  });

  it('follows the device as it changes', () => {
    const device = stubDevice('light');
    render(<Sakuga icons="" defaultTheme="system"><Choices /></Sakuga>);
    expect([says(), attribute(), localStorage.getItem(THEME_KEY)]).toEqual(['system: light', 'light', null]);
    device.set('dark');
    expect([says(), attribute()]).toEqual(['system: dark', 'dark']);
    device.set('light');
    expect([says(), attribute()]).toEqual(['system: light', 'light']);
  });

  it('stops listening to the device once unmounted', () => {
    const device = stubDevice('light');
    const { unmount } = render(<Sakuga icons="" defaultTheme="system"><Choices /></Sakuga>);
    expect(device.heard.size).toBe(1);
    unmount();
    expect(device.heard.size).toBe(0);
    device.set('dark');
    expect(attribute()).toBe('light');
  });

  it('gives way to a stored light or dark, which the device never changes', () => {
    for (const stored of ['light', 'dark'] as const) {
      const other = stored === 'light' ? 'dark' : 'light';
      const device = stubDevice(other);
      localStorage.setItem(THEME_KEY, stored);
      const { unmount } = render(<Sakuga icons="" defaultTheme="system"><Choices /></Sakuga>);
      expect([says(), attribute()]).toEqual([`${stored}: ${stored}`, stored]);
      device.set(stored);
      device.set(other);
      expect([says(), attribute(), localStorage.getItem(THEME_KEY)]).toEqual([`${stored}: ${stored}`, stored, stored]);
      unmount();
    }
  });

  it('changes the page when the app changes it, unless a person has chosen', () => {
    stubDevice('light');
    const { rerender } = render(<Sakuga icons=""><Choices /></Sakuga>);
    rerender(<Sakuga icons="" defaultTheme="system"><Choices /></Sakuga>);
    expect([says(), attribute()]).toEqual(['system: light', 'light']);
    choose('dark');
    rerender(<Sakuga icons="" defaultTheme="light"><Choices /></Sakuga>);
    expect([says(), attribute()]).toEqual(['dark: dark', 'dark']);
  });
});

describe('choosing System', () => {
  it('is kept, is there after a reload, and follows the device from where it is now', () => {
    const device = stubDevice('dark');
    const { unmount } = render(<Sakuga icons=""><Choices /></Sakuga>);
    choose('dark');
    device.set('light');
    expect(says()).toBe('dark: dark');
    choose('system');
    expect([says(), attribute(), localStorage.getItem(THEME_KEY)]).toEqual(['system: light', 'light', 'system']);
    unmount();
    render(<Sakuga icons=""><Choices /></Sakuga>);
    expect(says()).toBe('system: light');
    device.set('dark');
    expect([says(), attribute()]).toEqual(['system: dark', 'dark']);
  });

  it('goes back to dark when cleared, without a default of the app\'s own', () => {
    stubDevice('light');
    render(<Sakuga icons=""><Choices /></Sakuga>);
    choose('system');
    choose('null');
    expect([says(), attribute(), localStorage.getItem(THEME_KEY)]).toEqual(['dark: dark', null, null]);
  });

  it('follows another tab: choosing it, clearing the choice, and clearing everything', () => {
    stubDevice('light');
    render(<Sakuga icons="" defaultTheme="system"><Choices /></Sakuga>);
    otherTab(THEME_KEY, 'dark');
    expect([says(), attribute()]).toEqual(['dark: dark', 'dark']);
    otherTab(THEME_KEY, null);
    expect([says(), attribute()]).toEqual(['system: light', 'light']);
    otherTab(THEME_KEY, 'dark');
    otherTab(null, null);
    expect([says(), attribute()]).toEqual(['system: light', 'light']);
    otherTab('another-key', 'dark');
    expect(says()).toBe('system: light');
  });

  it('still works for the page when storage is blocked', () => {
    vi.stubGlobal('localStorage', { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); }, removeItem() { throw new Error('blocked'); }, clear() {} });
    const device = stubDevice('light');
    render(<Sakuga icons=""><Choices /></Sakuga>);
    choose('system');
    device.set('dark');
    expect([says(), attribute()]).toEqual(['system: dark', 'dark']);
    device.set('light');
    expect([says(), attribute()]).toEqual(['system: light', 'light']);
  });

  it('fades only when what is on screen changes', () => {
    stubDevice('light');
    const start = vi.fn((update: () => void) => { update(); return { finished: Promise.resolve() }; });
    Object.assign(document, { startViewTransition: start });
    try {
      render(<Sakuga icons="" defaultTheme="light"><Choices /></Sakuga>);
      choose('system');
      expect(start).not.toHaveBeenCalled();
      choose('dark');
      expect(start).toHaveBeenCalledTimes(1);
    } finally {
      delete (document as { startViewTransition?: unknown }).startViewTransition;
    }
  });
});

describe('Sakuga', () => {
  it('is dark until a person chooses', () => {
    render(<Sakuga icons=""><Shows /></Sakuga>);
    expect(screen.getByRole('button').textContent).toBe('dark');
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
  });

  it('knows a stored choice on its first render and restores it before paint', () => {
    localStorage.setItem(THEME_KEY, 'light');
    const seen: string[] = [];
    function First() { seen.push(useTheme().theme); return null; }
    render(<Sakuga icons=""><First /></Sakuga>);
    expect(seen[0]).toBe('light');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  });

  it('switches, keeps the choice, and re-renders what reads it', () => {
    render(<Sakuga icons=""><Shows /></Sakuga>);
    act(() => { screen.getByRole('button').click(); });
    expect(screen.getByRole('button').textContent).toBe('light');
    expect(localStorage.getItem(THEME_KEY)).toBe('light');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  });

  it('follows a choice made in another tab', () => {
    render(<Sakuga icons=""><Shows /></Sakuga>);
    act(() => { window.dispatchEvent(new StorageEvent('storage', { key: THEME_KEY, newValue: 'light' })); });
    expect(screen.getByRole('button').textContent).toBe('light');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  });

  it('stops following other tabs once unmounted', () => {
    const { unmount } = render(<Sakuga icons=""><Shows /></Sakuga>);
    unmount();
    window.dispatchEvent(new StorageEvent('storage', { key: THEME_KEY, newValue: 'light' }));
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
  });

  it('points every icon at the sprite it is given', () => {
    const { container } = render(<Sakuga icons="/assets/icons.svg"><Icon name="plus" /></Sakuga>);
    expect(container.querySelector('use')!.getAttribute('href')).toBe('/assets/icons.svg#plus');
  });

  it('makes the live region before any child renders, so a Loader that speaks as it mounts is heard', async () => {
    vi.resetModules();
    const fresh = await import('./Sakuga');
    document.querySelectorAll('[aria-live]').forEach((n) => n.remove());
    let ready = false;
    function Child() { ready = document.querySelectorAll('[aria-live="polite"]').length === 1; return null; }
    render(<fresh.Sakuga icons=""><Child /></fresh.Sakuga>);
    expect(ready).toBe(true);
  });

  it('says plainly when useTheme has no Sakuga around it', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Shows />)).toThrow('useTheme() needs <Sakuga> around the app');
  });

  it('every core part that waits draws the app\'s loader, and Sakuga\'s own without one', () => {
    vi.useFakeTimers();
    const Mark = ({ label }: { size?: number | string; label?: string }) => <i className="app-mark" aria-label={label} />;
    const parts = <>
      <Button busy>Save</Button>
      <DropZone state="busy" title="Reading the picture" />
      <VideoPlayer name="Clip" playing loading />
      <Thumb placeholder="Drawing the banner" drawing />
    </>;
    const { container, unmount } = render(<Sakuga icons="" loader={Mark}>{parts}</Sakuga>);
    act(() => { vi.advanceTimersByTime(1000); });
    expect(container.querySelectorAll('.app-mark')).toHaveLength(4);
    expect(container.querySelector('.sk-load')).toBeNull();
    unmount();
    const plain = render(<Sakuga icons="">{parts}</Sakuga>);
    act(() => { vi.advanceTimersByTime(1000); });
    expect(plain.container.querySelector('.app-mark')).toBeNull();
    vi.useRealTimers();
  });
});
