import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { IconButton } from '../../ui/IconButton/IconButton';
import { ListRow } from '../../ui/ListRow/ListRow';
import { MangaReader } from './MangaReader';

afterEach(cleanup);

const pages = [0, 1, 2, 3].map((k) => ({ alt: k === 0 ? 'Cover' : `Page ${k}` }));
const actions = <><IconButton variant="plain" icon="heart" label="Like" /><IconButton variant="plain" icon="bookmark" label="Save to My list" /></>;
const buttons = (bar: string) => within(document.querySelector<HTMLElement>(bar)!).getAllByRole('button').map((b) => b.getAttribute('aria-label'));
const options = () => { fireEvent.click(screen.getByRole('button', { name: 'Reading options' })); return screen.getByRole('dialog', { name: 'Reading options' }); };

describe('MangaReader on a phone', () => {
  it('upright, close, the title and Reading options are at the top; the slider, the place and Pages at the foot', () => {
    render(<MangaReader compact title="The Winter" logo="logo.png" series="Bad Memories" pages={pages} total={15} defaultPage={2} actions={actions} />);
    expect(buttons('.sk-reader__head')).toEqual(['Close reader', 'Reading options']);
    expect(document.querySelector('.sk-reader__head')!.textContent).toBe('The WinterBad Memories');
    expect(buttons('.sk-reader__foot')).toEqual(['Pages']);
    expect(document.querySelector('.sk-reader__foot .sk-reader__count')!.textContent).toBe('2 of 15');
    expect(document.querySelector('.sk-reader__logo')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Like' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Next page' })).toBeNull();
  });

  it('on its side one bar holds it all', () => {
    render(<MangaReader compact spread title="The Winter" pages={pages} total={15} defaultPage={1} />);
    expect(document.querySelector('.sk-reader__head')).toBeNull();
    expect(buttons('.sk-reader__foot')).toEqual(['Close reader', 'Pages', 'Reading options']);
  });

  it('on a desk the bar holds the logo, the actions and full screen too', () => {
    render(<MangaReader compact={false} title="The Winter" logo="logo.png" series="Bad Memories" pages={pages} actions={actions} />);
    expect(document.querySelector('.sk-reader__foot .sk-reader__logo')).not.toBeNull();
    expect(buttons('.sk-reader__foot')).toEqual(['Close reader', 'Pages', 'Like', 'Save to My list', 'Reading options', 'Full screen']);
  });

  it('takes its actions in their slot too, on a desk and in Reading options', () => {
    const held = <span slot="actions">{actions}</span>;
    const { rerender } = render(<MangaReader compact={false} title="The Winter" pages={pages}>{held}</MangaReader>);
    expect(screen.getByRole('button', { name: 'Like' })).toBeTruthy();
    rerender(<MangaReader compact title="The Winter" pages={pages}>{held}</MangaReader>);
    fireEvent.click(screen.getByRole('button', { name: 'Reading options' }));
    expect(screen.getByRole('button', { name: 'Like' })).toBeTruthy();
  });

  it('Reading options holds the direction, then the actions, or compactActions in their place', () => {
    const { rerender } = render(<MangaReader compact title="The Winter" pages={pages} actions={actions} />);
    const sheet = options();
    expect(within(sheet).getAllByRole('radio').map((r) => r.textContent)).toEqual(['Left to right', 'Right to left']);
    expect(within(sheet).getByRole('button', { name: 'Like' })).toBeTruthy();
    rerender(<MangaReader compact title="The Winter" pages={pages} actions={actions} compactActions={<ListRow icon="heart" title="Like" sub="128 likes" />} />);
    expect(within(sheet).getByText('128 likes')).toBeTruthy();
    expect(within(sheet).queryByRole('button', { name: 'Like' })).toBeNull();
  });

  it('stands over both bars: the sheet is the reader’s own child, never inside one', () => {
    render(<MangaReader compact title="The Winter" pages={pages} />);
    expect(options().parentElement).toBe(screen.getByRole('region', { name: 'The Winter, reader' }));
  });

  it('a row that toggles leaves the sheet open, one that goes somewhere closes it; rows left out draw nothing', () => {
    const like = vi.fn(), share = vi.fn(), signedIn = false;
    render(<MangaReader compact title="The Winter" pages={pages}
      compactActions={[{ icon: 'heart', label: 'Like', pressed: false, onClick: like }, signedIn && { icon: 'flag', label: 'Report' }, undefined, <p key="note">Ends on Friday</p>, { icon: 'share', label: 'Share', onClick: share }]} />);
    const sheet = options();
    expect(within(sheet).getAllByRole('button').map((b) => b.textContent)).toEqual(['Like', 'Share']);
    expect(within(sheet).getByText('Ends on Friday')).toBeTruthy();
    expect(within(sheet).getByRole('button', { name: 'Like' }).getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(within(sheet).getByRole('button', { name: 'Like' }));
    expect(like).toHaveBeenCalledTimes(1);
    expect(sheet.classList.contains('is-leaving')).toBe(false);
    fireEvent.click(within(sheet).getByRole('button', { name: 'Share' }));
    expect(share).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Reading options' }).getAttribute('aria-expanded')).toBe('false');
  });
});
