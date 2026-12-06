import { readFileSync } from 'node:fs';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { IconButton } from '../../ui/IconButton/IconButton';
import { ListRow } from '../../ui/ListRow/ListRow';
import { MangaReader } from './MangaReader';

afterEach(cleanup);
/* jsdom has no Element.scrollTo: the strip keeps the open page in view with it */
beforeEach(() => { Element.prototype.scrollTo = () => {}; });

/* jsdom lays nothing out, so the rows that keep the controls off the art are checked as CSS. */
const pages = [0, 1, 2, 3].map((k) => ({ alt: k === 0 ? 'Cover' : `Page ${k}` }));
const actions = <><IconButton variant="media" icon="heart" label="Like" /><IconButton variant="media" icon="bookmark" label="Save to My list" /></>;

describe('MangaReader 1.4, compact', () => {
  it('the bar holds close, the whole title with the page, and Reading options; no logo, no actions', () => {
    render(<MangaReader compact title="The Winter" logo="logo.png" series="Bad Memories" pages={pages} total={15} defaultPage={2} actions={actions} />);
    const bar = document.querySelector('.sk-reader__bar') as HTMLElement;
    expect(bar.querySelector('.sk-reader__logo')).toBeNull();
    expect(within(bar).getByRole('heading', { level: 1 }).textContent).toBe('The Winter');
    expect(bar.querySelector('.sk-reader__count')!.textContent).toContain('2 / 15');
    expect(within(bar).queryByRole('button', { name: 'Like' })).toBeNull();
    expect(within(bar).getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual(['Close reader', 'Reading options']);
  });

  it('puts the actions in Reading options under the direction, or compactActions in their place', () => {
    const { rerender } = render(<MangaReader compact title="The Winter" pages={pages} actions={actions} />);
    fireEvent.click(screen.getByRole('button', { name: 'Reading options' }));
    const dlg = screen.getByRole('dialog', { name: 'Reading options' });
    expect(within(dlg).getByRole('button', { name: 'Like' })).toBeTruthy();
    rerender(<MangaReader compact title="The Winter" pages={pages} actions={actions} compactActions={<ListRow icon="heart" title="Like" sub="128 likes" />} />);
    expect(within(screen.getByRole('dialog', { name: 'Reading options' })).getByText('128 likes')).toBeTruthy();
    expect(within(screen.getByRole('dialog', { name: 'Reading options' })).queryByRole('button', { name: 'Like' })).toBeNull();
  });

  it('keeps the desk header as it was: logo and actions beside the title', () => {
    render(<MangaReader compact={false} title="The Winter" logo="logo.png" series="Bad Memories" pages={pages} actions={actions} />);
    const head = document.querySelector('.sk-reader__head') as HTMLElement;
    expect(head.querySelector('.sk-reader__logo')).not.toBeNull();
    expect(within(head).getByRole('button', { name: 'Like' })).toBeTruthy();
  });

  it('on its side the count moves to the pager, so the capsule holds the title alone', () => {
    render(<MangaReader compact spread title="The Winter" pages={pages} total={15} defaultPage={1} />);
    expect(document.querySelector('.sk-reader__capsule .sk-reader__count')).toBeNull();
    expect(document.querySelector('.sk-reader__pager .sk-reader__count')).not.toBeNull();
  });

  it('the bar and the dock take rows of their own while shown, with a gutter or the safe area', () => {
    const css = readFileSync('src/anicanonkit/MangaReader/MangaReader.css', 'utf8').replace(/\s+/g, ' ');
    const F = '.sk-reader.is-compact:not(.is-bare):not(.is-end)';
    expect(css).toContain(`${F}>.sk-reader__stage{position:relative;inset:auto;flex:1}`);
    expect(css).toMatch(new RegExp(`${F.replace(/[.()]/g, '\\$&')}>\\.sk-reader__bar\\{position:relative`));
    expect(css).toContain('max(var(--reader-compact-gutter), env(safe-area-inset-right, 0px))');
    expect(css).not.toContain('.sk-reader.is-spread .sk-reader__capsule{display:none}');
  });
});
