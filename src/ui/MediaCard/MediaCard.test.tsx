import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { Badge } from '../Badge/Badge';
import { MediaCard } from './MediaCard';
import { Sakuga } from '../Sakuga';

/* The app's mark, as AniCanon's Mark draws it: hidden, at its size */
const Mark = ({ size }: { size?: number | string }) => <span className="sk-mark" aria-hidden="true" style={{ width: size }} />;

/* jsdom has no PointerEvent, and without one a pointer has no place on the page. Its time follows the tests' clock */
class Pointer extends MouseEvent {
  readonly pointerType: string;
  readonly at = Date.now();
  get timeStamp() { return this.at; }
  constructor(type: string, init: PointerEventInit = {}) {
    super(type, init);
    this.pointerType = init.pointerType ?? '';
  }
}
beforeAll(() => { vi.stubGlobal('PointerEvent', Pointer); });
afterAll(() => { vi.unstubAllGlobals(); });

/* A pointer that comes onto a card and slows there */
const rest = (wrap: Element) => {
  fireEvent.pointerEnter(wrap, { pointerType: 'mouse', clientX: 10, clientY: 10 });
  act(() => { vi.advanceTimersByTime(10); });
  fireEvent.pointerMove(wrap, { pointerType: 'mouse', clientX: 11, clientY: 10 });
};

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('MediaCard', () => {
  it('with href is a link Tab reaches, named by its content in order, ending with the watched part', () => {
    render(<MediaCard kind="episode" image="/ep.jpg" alt="Kiko on the roof" logo="/logo.png" logoAlt="EBA" progress={0.4} duration="24:10" title="The Legacy of Blood" meta="EBA · Season 1 · Episode 1" href="/watch/1" />);
    const link = screen.getByRole('link', { name: 'Kiko on the roof EBA 24:10 The Legacy of Blood EBA · Season 1 · Episode 1 , watched 40%' });
    expect(link.getAttribute('href')).toBe('/watch/1');
    expect(link.className).toBe('sk-card sk-card--episode');
    expect(link.tabIndex).toBe(0);
  });

  it('label names it instead; attention says "waiting for you" and marks the meta line', () => {
    const { container } = render(<MediaCard kind="short" image="/s.jpg" title="The popcorn incident" meta="Cut · 3 takes" attention href="#" label="The popcorn incident, 3 takes to review" />);
    expect(screen.getByRole('link', { name: 'The popcorn incident, 3 takes to review' })).toBeTruthy();
    expect(container.querySelector('.sk-card__meta')!.className).toBe('sk-card__meta is-attention');
    expect(container.querySelector('.sk-sr')!.textContent).toBe(', waiting for you');
  });

  it('without href the same reads as text', () => {
    const { container } = render(<MediaCard kind="manga" image="/m.jpg" title="The Winter" meta="Bad Memories · 15 pages" />);
    const root = container.firstElementChild!;
    expect(root.tagName).toBe('DIV');
    expect(screen.queryByRole('link')).toBeNull();
    expect(root.textContent).toBe('The WinterBad Memories · 15 pages');
  });

  it('the artwork and logo alts are empty by default; the spine, scrim and progress bar are hidden', () => {
    const { container } = render(<MediaCard kind="manga" image="/m.jpg" logo="/l.png" progress={0.28} />);
    expect([...container.querySelectorAll('img')].map((i) => i.getAttribute('alt'))).toEqual(['', '']);
    for (const c of ['.sk-card__spine', '.sk-card__scrim', '.sk-card__progress']) expect(container.querySelector(c)!.getAttribute('aria-hidden')).toBe('true');
    expect(container.querySelector('[role="progressbar"]')!.getAttribute('aria-valuenow')).toBe('28');
    expect(container.querySelector('.sk-card__progress .sk-progress')!.className).toBe('sk-progress is-media');
  });

  it('kind sets the frame; a short puts its duration top right, an episode bottom right; count bottom left, badge top right', () => {
    const { container } = render(<>
      <MediaCard kind="short" image="/s.jpg" duration="0:24" count="1.2M views" />
      <MediaCard kind="episode" image="/e.jpg" duration="24:10" badge={<Badge variant="new">New</Badge>} />
    </>);
    const [short, ep] = container.querySelectorAll('.sk-card');
    expect(short.className).toBe('sk-card sk-card--short');
    expect(short.querySelector('.sk-card__tl')!.textContent).toBe('0:24');
    expect(short.querySelector('.sk-card__bl .sk-badge')!.textContent).toBe('1.2M views');
    expect(ep.querySelector('.sk-card__br')!.textContent).toBe('24:10');
    expect(ep.querySelector('.sk-card__tl .sk-badge--new')!.textContent).toBe('New');
  });

  it('wide, tall, page and poster are the frames alone: no play disc unless asked, no spine, and the same words when empty', () => {
    const frames = { wide: 'episode', tall: 'short', page: 'manga', poster: 'series' } as const;
    for (const kind of ['wide', 'tall', 'page', 'poster'] as const) {
      const { container, rerender } = render(<MediaCard kind={kind} href="/a" image="/a.jpg" title="A quiet harbour" />);
      expect(container.querySelector('.sk-card--' + frames[kind])).toBeTruthy();
      expect(container.querySelector('.sk-card__play, .sk-card__spine')).toBeNull();
      rerender(<MediaCard kind={kind} href="/a" image="/a.jpg" title="A quiet harbour" play />);
      expect(container.querySelector('.sk-card__play')).toBeTruthy();
      rerender(<MediaCard kind={kind} title="A quiet harbour" />);
      expect(screen.getByText('No picture yet')).toBeTruthy();
      cleanup();
    }
  });

  it('a small numeric width takes the small corner, never on manga', () => {
    const { container } = render(<>
      <MediaCard kind="episode" image="/e.jpg" width={280} />
      <MediaCard kind="short" image="/s.jpg" width={140} />
      <MediaCard kind="episode" image="/e.jpg" width={64} />
      <MediaCard kind="manga" image="/m.jpg" width={60} />
      <MediaCard kind="episode" image="/e.jpg" width="50%" />
    </>);
    expect([...container.querySelectorAll('.sk-card__frame')].map((f) => f.className)).toEqual([
      'sk-card__frame', 'sk-card__frame sk-card__frame--sm', 'sk-card__frame sk-card__frame--xs', 'sk-card__frame', 'sk-card__frame',
    ]);
    expect((container.querySelectorAll('.sk-card')[4] as HTMLElement).style.width).toBe('50%');
  });

  it('lights the art with a light map, at the centre under focus; light={false} turns it off', () => {
    const { container } = render(<>
      <MediaCard kind="episode" image="/e.jpg" lightMap="/e.webp" imagePosition="62% center" href="#" title="One" />
      <MediaCard kind="episode" image="/e.jpg" lightMap="/e.webp" light={false} href="#" title="Two" />
    </>);
    const [lit, off] = container.querySelectorAll<HTMLElement>('.sk-card__frame');
    expect(lit.className).toBe('sk-card__frame has-light');
    const layer = lit.querySelector<HTMLImageElement>('img.sk-light')!;
    expect(layer.getAttribute('aria-hidden')).toBe('true');
    expect(layer.style.objectPosition).toBe('62% center');
    expect(off.querySelector('.sk-light')).toBeNull();
    vi.spyOn(lit, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 160, height: 90, right: 160, bottom: 90, x: 0, y: 0, toJSON() {} } as DOMRect);
    lit.style.setProperty('--light-x', '10%');
    fireEvent.focus(screen.getByRole('link', { name: 'One' }));
    expect(lit.style.getPropertyValue('--frame-ratio')).toBe('1.778');
    expect(lit.style.getPropertyValue('--light-x')).toBe('');
  });
});

describe('MediaCard with no picture', () => {
  it('is a well that says "No picture yet", read with the card, with no mark until the app sets one and never a broken picture', () => {
    const { container } = render(<MediaCard kind="episode" image="" title="The Burning" meta="Episode 3" href="/p/3" />);
    expect(container.querySelector('img.sk-card__img')).toBeNull();
    const well = container.querySelector('.sk-card__none')!;
    expect(well.getAttribute('aria-hidden')).toBeNull();
    expect(well.textContent).toBe('No picture yet');
    expect(well.querySelector('svg')).toBeNull();
    expect(screen.getByRole('link').textContent).toContain('No picture yet');
    expect(screen.getByRole('link').getAttribute('aria-busy')).toBeNull();
  });

  it('a manga with no picture says "No cover yet", with no spine over the well', () => {
    const { container } = render(<MediaCard kind="manga" title="The Winter" />);
    expect(container.querySelector('.sk-card__none')!.textContent).toBe('No cover yet');
    expect(container.querySelector('.sk-card__spine')).toBeNull();
  });

  it('draws the app\'s mark over its words, hidden, when <Sakuga mark> sets one', () => {
    const { container } = render(<Sakuga icons="" mark={Mark}><MediaCard kind="episode" title="The Burning" href="/p/3" /></Sakuga>);
    const well = container.querySelector('.sk-card__none')!;
    expect(well.querySelector('.sk-mark')!.getAttribute('aria-hidden')).toBe('true');
    expect(well.textContent).toBe('No picture yet');
    expect(screen.getByRole('link').textContent).toBe('No picture yetThe Burning');
  });

  it('fills the well with the series\' logo when it knows it, named by logoAlt, with no scrim and no logo over art', () => {
    const { container } = render(<Sakuga icons="" mark={Mark}><MediaCard kind="episode" title="E1" logo="/eba.png" logoAlt="EBA" href="/p/1" /></Sakuga>);
    const well = container.querySelector('.sk-card__none')!;
    expect(well.querySelector('img.sk-card__none-logo')!.getAttribute('alt')).toBe('EBA');
    expect(well.querySelector('.sk-mark')).toBeNull();
    expect(well.textContent).toBe('');
    expect(container.querySelector('.sk-card__scrim')).toBeNull();
    expect(container.querySelector('img.sk-card__logo')).toBeNull();
    expect(screen.getByRole('link', { name: 'EBA E1' })).toBeTruthy();
  });

  it('while loading holds the app\'s loader, hidden and with no words, and the card is busy', () => {
    const { container } = render(<Sakuga icons="" mark={Mark}><MediaCard kind="short" title="Ash" logo="/eba.png" loading href="/p/ash" /></Sakuga>);
    const well = container.querySelector('.sk-card__none')!;
    expect(well.getAttribute('aria-hidden')).toBe('true');
    expect(well.querySelector('.sk-load')).not.toBeNull();
    expect(well.textContent).toBe('');
    expect(screen.getByRole('link').getAttribute('aria-busy')).toBe('true');
  });

  it('says the app\'s placeholder in the well when given', () => {
    const { container } = render(<MediaCard kind="short" title="Ash" placeholder="Cover coming with the cut" />);
    expect(container.querySelector('.sk-card__none')!.textContent).toBe('Cover coming with the cut');
  });

  it('with menu its ⋯ is a button after the link, on the wrap that takes the card\'s class and width, opening its menu; a short\'s time moves to the foot', () => {
    const rename = vi.fn();
    const { container } = render(<MediaCard kind="short" image="/s.jpg" title="Red Line" duration="0:42" href="/p/red-line" width={180} className="x"
      menu={{ items: [{ label: 'Rename', icon: 'edit', onClick: rename }] }} />);
    const wrap = container.firstElementChild as HTMLElement;
    expect(wrap.className).toBe('sk-more-wrap sk-card-wrap x');
    expect(wrap.style.width).toBe('180px');
    const link = screen.getByRole('link');
    expect(link.className).toBe('sk-card sk-card--short');
    expect(link.style.width).toBe('');
    expect(container.querySelector('.sk-card__br')!.textContent).toBe('0:42');
    const more = screen.getByRole('button', { name: 'More for Red Line' });
    expect(link.compareDocumentPosition(more) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(link.contains(more)).toBe(false);
    fireEvent.click(more);
    expect(more.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(screen.getByRole('menuitem', { name: 'Rename' }));
    expect(rename).toHaveBeenCalled();
  });

});

describe('MediaCard as a series, and its preview', () => {
  it('a series is its 2:3 poster with its logo at the foot; with no poster its logo fills the well on the art\'s dark, else "No poster yet"', () => {
    const { container, rerender } = render(<MediaCard kind="series" image="/p.jpg" logo="/l.png" logoAlt="EBA" title="EBA" href="/series/eba" />);
    expect(container.querySelector('.sk-card')!.className).toBe('sk-card sk-card--series');
    expect(container.querySelector('img.sk-card__logo')!.getAttribute('alt')).toBe('EBA');
    rerender(<MediaCard kind="series" logo="/l.png" logoAlt="EBA" title="EBA" href="/series/eba" />);
    expect(container.querySelector('.sk-card__none')!.className).toBe('sk-card__none sk-card__none--logo');
    rerender(<MediaCard kind="series" title="EBA" href="/series/eba" />);
    expect(container.querySelector('.sk-card__none')!.textContent).toBe('No poster yet');
  });

  it('opens its preview after resting on it, named "Preview of" and the title, with facts, text and actions; Escape closes it and focus goes back', () => {
    vi.useFakeTimers();
    try {
      const { container } = render(
        <MediaCard kind="series" image="/p.jpg" title="EBA" href="/series/eba" width={150}
          preview={{ facts: ['10 episodes', '', 'Drama'], text: 'A family name.', actions: <button type="button">Play</button> }} />,
      );
      const wrap = container.querySelector('.sk-preview-wrap')!;
      expect(wrap.className).toBe('sk-preview-wrap sk-card-wrap');
      rest(wrap);
      expect(screen.queryByRole('group')).toBeNull();
      act(() => { vi.advanceTimersByTime(600); });
      const preview = screen.getByRole('group', { name: 'Preview of EBA' });
      expect(preview.querySelector('.sk-preview__facts')!.textContent).toBe('10 episodes·Drama');
      expect(preview.textContent).toContain('A family name.');
      expect(screen.getByRole('button', { name: 'Play' })).toBeTruthy();
      fireEvent.keyDown(wrap, { key: 'Escape' });
      act(() => { vi.advanceTimersByTime(1000); });
      expect(screen.queryByRole('group')).toBeNull();
      expect(document.activeElement).toBe(screen.getByRole('link'));
    } finally {
      vi.useRealTimers();
    }
  });

  it('a scroll while it waits to open ends the wait, so it never opens on a card the page moved away', () => {
    vi.useFakeTimers();
    try {
      const { container } = render(<MediaCard kind="series" image="/p.jpg" title="EBA" href="/series/eba" preview={{ text: 'A family name.' }} />);
      const wrap = container.querySelector('.sk-preview-wrap')!;
      rest(wrap);
      act(() => { vi.advanceTimersByTime(30); });
      fireEvent.scroll(window);
      act(() => { vi.advanceTimersByTime(600); });
      expect(screen.queryByRole('group')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('opens only for the card still under the pointer: one left before the wait ends opens nothing', () => {
    vi.useFakeTimers();
    try {
      const { container } = render(
        <>
          <MediaCard kind="series" image="/a.jpg" title="Harbor Bell" href="/series/a" preview={{ text: 'A.' }} />
          <MediaCard kind="series" image="/b.jpg" title="Ember Tide" href="/series/b" preview={{ text: 'B.' }} />
        </>,
      );
      const [first, second] = Array.from(container.querySelectorAll('.sk-preview-wrap'));
      rest(first!);
      fireEvent.pointerLeave(first!, { pointerType: 'mouse' });
      rest(second!);
      act(() => { vi.advanceTimersByTime(600); });
      expect(screen.getAllByRole('group').map((g) => g.getAttribute('aria-label'))).toEqual(['Preview of Ember Tide']);
    } finally {
      vi.useRealTimers();
    }
  });

  it('previewOpen draws it open and still, for a board', () => {
    const { container } = render(<MediaCard kind="episode" image="/e.jpg" title="E4" href="/w" previewOpen preview={{ title: 'Last orders' }} />);
    expect(screen.getByRole('group', { name: 'Preview of E4' })).toBeTruthy();
    expect(container.querySelector('.sk-preview-wrap')!.getAttribute('data-preview')).toBe('still');
  });

  it('a page scrolled under a still pointer opens nothing: only a pointer that moves starts the wait', () => {
    vi.useFakeTimers();
    try {
      const { container } = render(<MediaCard kind="series" image="/p.jpg" title="EBA" href="/series/eba" preview={{ text: 'A family name.' }} />);
      const wrap = container.querySelector('.sk-preview-wrap')!;
      fireEvent.pointerEnter(wrap, { pointerType: 'mouse', clientX: 10, clientY: 10 });
      fireEvent.pointerMove(wrap, { pointerType: 'mouse', clientX: 10, clientY: 10 });
      act(() => { vi.advanceTimersByTime(600); });
      expect(screen.queryByRole('group')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('a pointer passing over quickly opens nothing until it slows', () => {
    vi.useFakeTimers();
    try {
      const { container } = render(<MediaCard kind="series" image="/p.jpg" title="EBA" href="/series/eba" preview={{ text: 'A family name.' }} />);
      const wrap = container.querySelector('.sk-preview-wrap')!;
      fireEvent.pointerEnter(wrap, { pointerType: 'mouse', clientX: 0, clientY: 10 });
      for (let x = 20; x <= 400; x += 20) {
        act(() => { vi.advanceTimersByTime(20); });
        fireEvent.pointerMove(wrap, { pointerType: 'mouse', clientX: x, clientY: 10 });
      }
      expect(screen.queryByRole('group')).toBeNull();
      act(() => { vi.advanceTimersByTime(150); });
      expect(screen.getByRole('group')).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });

  it('coming back while it leaves turns the same preview round', () => {
    vi.useFakeTimers();
    try {
      const { container } = render(<MediaCard kind="series" image="/p.jpg" title="EBA" href="/series/eba" preview={{ text: 'A family name.' }} />);
      const wrap = container.querySelector('.sk-preview-wrap')!;
      rest(wrap);
      act(() => { vi.advanceTimersByTime(200); });
      const preview = screen.getByRole('group');
      fireEvent.pointerLeave(wrap, { pointerType: 'mouse' });
      expect(wrap.getAttribute('data-preview')).toBe('leaving');
      act(() => { vi.advanceTimersByTime(50); });
      fireEvent.pointerEnter(wrap, { pointerType: 'mouse', clientX: 40, clientY: 10 });
      act(() => { vi.advanceTimersByTime(50); });
      fireEvent.pointerMove(wrap, { pointerType: 'mouse', clientX: 41, clientY: 10 });
      act(() => { vi.advanceTimersByTime(600); });
      expect(wrap.getAttribute('data-preview')).toBe('open');
      expect(screen.getByRole('group')).toBe(preview);
    } finally {
      vi.useRealTimers();
    }
  });

  it('keeps what the card says until the preview has its picture', () => {
    const { container } = render(<MediaCard kind="episode" title="E4" href="/w" previewOpen preview={{ image: '/key-art.jpg' }} />);
    const art = container.querySelector('.sk-preview__art')!;
    expect(container.querySelector('.sk-preview__none')!.textContent).toBe('No picture yet');
    expect(art.classList.contains('is-ready')).toBe(false);
    fireEvent.load(art);
    expect(art.classList.contains('is-ready')).toBe(true);
    expect(container.querySelector('.sk-preview__none')).toBeNull();
  });

  it('key art that loads after the preview is up fades in, and art already here comes in with the shape', () => {
    const props = { kind: 'episode', title: 'E4', href: '/w', previewOpen: true, preview: { image: '/key-art.jpg' } } as const;
    const first = render(<MediaCard {...props} />);
    const late = first.container.querySelector('.sk-preview__art')!;
    expect(late.classList.contains('is-late')).toBe(false);
    fireEvent.load(late);
    expect(late.classList.contains('is-late')).toBe(true);
    // Its mark goes with the preview, so opening again doesn't fade art that is here
    first.rerender(<MediaCard {...props} previewOpen={false} />);
    first.rerender(<MediaCard {...props} />);
    const again = first.container.querySelector('.sk-preview__art')!;
    expect(again.classList.contains('is-ready')).toBe(true);
    fireEvent.load(again);
    expect(again.classList.contains('is-late')).toBe(false);
  });

  it('a manga is read, not watched', () => {
    render(<MediaCard kind="manga" title="The roof" href="#" progress={0.4} />);
    expect(screen.getByRole('link').textContent).toContain(', read 40%');
    expect(screen.getByRole('link').textContent).not.toContain('watched');
  });
});
