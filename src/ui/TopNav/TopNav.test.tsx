import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { IconButton } from '../IconButton/IconButton';
import { TopNav } from './TopNav';

afterEach(cleanup);

const links = ['Home', 'Series', 'Shorts', 'Manga', 'Creators'].map((label) => ({ label, href: '/' + label.toLowerCase(), current: label === 'Series' }));

describe('TopNav', () => {
  it('sets a section link\'s own line height, so a real link draws as a button does inside a page with its own', () => {
    const css = readFileSync('src/ui/TopNav/TopNav.css', 'utf8');
    expect(css).toContain('.sk-nav__links>a,.sk-nav__links>button{line-height:var(--topnav-links-a-line-height)}');
    expect(css).toContain('--topnav-links-a-line-height:normal');
  });

  it('keeps the account\'s place while it waits, hidden and no button, and still offers search', () => {
    const { container, rerender } = render(<TopNav links={links} account={{ loading: true }} />);
    expect(container.querySelector('.sk-nav__account.is-waiting')!.getAttribute('aria-hidden')).toBe('true');
    expect(screen.queryByRole('button', { name: /account/ })).toBeNull();
    expect(screen.getByRole('button', { name: 'Search' })).toBeTruthy();
    rerender(<TopNav links={links} account={{ name: 'Aiko Mori' }} />);
    expect(container.querySelector('.is-waiting')).toBeNull();
    expect(screen.getByRole('button', { name: 'Your account, Aiko Mori' })).toBeTruthy();
  });

  it('says only the name it is given: none stands in, and with no brand there is no brand', () => {
    const { container, rerender } = render(<TopNav brand={{ logo: '/mark.svg' }} links={links} />);
    expect(container.querySelector('.sk-nav__brand')!.textContent).toBe('');
    rerender(<TopNav links={links} />);
    expect(container.querySelector('.sk-nav__brand')).toBeNull();
  });

  it('is a header whose brand link reads the name, the logo hidden', () => {
    const { container } = render(<TopNav brand={{ logo: '/mark.svg', name: 'AniCanon', href: '/' }} links={links} />);
    expect(container.firstElementChild!.tagName).toBe('HEADER');
    const brand = screen.getByRole('link', { name: 'AniCanon' });
    expect(brand.getAttribute('href')).toBe('/');
    expect(brand.querySelector('img')!.getAttribute('alt')).toBe('');
  });

  it('then a navigation named by label (default "Main") whose links mark the current page', () => {
    const { rerender } = render(<TopNav links={links} />);
    const nav = screen.getByRole('navigation', { name: 'Main' });
    const as = [...nav.querySelectorAll('a')];
    expect(as.map((a) => a.textContent)).toEqual(['Home', 'Series', 'Shorts', 'Manga', 'Creators']);
    expect(screen.getByRole('link', { name: 'Series', current: 'page' }).getAttribute('href')).toBe('/series');
    expect(as.filter((a) => a.hasAttribute('aria-current'))).toHaveLength(1);
    rerender(<TopNav links={links} label="Sections" />);
    expect(screen.getByRole('navigation', { name: 'Sections' })).toBeTruthy();
  });

  it('with an account: Search (running onSearch), Create, then the account button (running account.onClick), in Tab order', () => {
    const search = vi.fn(), me = vi.fn();
    const { container } = render(<TopNav links={links} onSearch={search} create={{ href: '/new' }} account={{ name: 'Aiko Mori', onClick: me }} />);
    const actions = container.querySelector('.sk-nav__actions')!;
    expect([...actions.querySelectorAll('a,button')].map((el) => el.getAttribute('aria-label') || el.textContent)).toEqual(['Search', 'Create', 'Your account, Aiko Mori']);
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));
    fireEvent.click(screen.getByRole('button', { name: 'Your account, Aiko Mori' }));
    expect([search.mock.calls.length, me.mock.calls.length]).toEqual([1, 1]);
    expect(screen.getByRole('link', { name: 'Create' }).getAttribute('href')).toBe('/new');
    expect(screen.getByRole('button', { name: 'Your account, Aiko Mori' }).textContent).toBe('AM');
  });

  it('shows Search only with an account or Create; search false drops it', () => {
    const { rerender } = render(<TopNav links={links} />);
    expect(screen.queryByRole('button', { name: 'Search' })).toBeNull();
    rerender(<TopNav links={links} account={{ name: 'Aiko Mori', image: '/aiko.jpg' }} search={false} />);
    expect(screen.queryByRole('button', { name: 'Search' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Your account, Aiko Mori' }).querySelector('img')!.getAttribute('alt')).toBe('');
  });

  it('actions, a prop or slot="actions", sit before Search', () => {
    const { container, rerender } = render(<TopNav links={links} account={{ name: 'Aiko Mori' }} actions={<IconButton variant="plain" icon="bell" label="Notifications" attention />} />);
    const names = () => [...container.querySelectorAll('.sk-nav__actions button')].map((b) => b.getAttribute('aria-label'));
    expect(names()).toEqual(['Notifications', 'Search', 'Your account, Aiko Mori']);
    rerender(<TopNav links={links} account={{ name: 'Aiko Mori' }}><span slot="actions"><IconButton variant="plain" icon="bell" label="Notifications" /></span></TopNav>);
    expect(names()).toEqual(['Notifications', 'Search', 'Your account, Aiko Mori']);
  });

  it('runs a link’s onClick; an item without href is a button that runs it, never a link to #, and can be the current one', () => {
    const go = vi.fn(), home = vi.fn();
    const { container } = render(<TopNav links={[{ label: 'Home', href: '/', onClick: home }, { label: 'Series', onClick: go, current: true }]} />);
    fireEvent.click(screen.getByRole('link', { name: 'Home' }));
    expect(home).toHaveBeenCalledTimes(1);
    const series = screen.getByRole('button', { name: 'Series', current: 'page' });
    expect(series.getAttribute('type')).toBe('button');
    fireEvent.click(series);
    expect(go).toHaveBeenCalledTimes(1);
    expect(container.querySelector('[href="#"]')).toBeNull();
  });

  it('a brand without href is only the mark, not a link; Create without href is a button that runs create.onClick', () => {
    const make = vi.fn();
    const { container } = render(<TopNav brand={{ name: 'AniCanon' }} links={links} create={{ onClick: make }} />);
    expect(screen.queryByRole('link', { name: 'AniCanon' })).toBeNull();
    expect(container.querySelector('.sk-nav__brand')!.tagName).toBe('SPAN');
    fireEvent.click(screen.getByRole('button', { name: 'Create' }));
    expect(make).toHaveBeenCalledTimes(1);
    expect(container.querySelector('[href="#"]')).toBeNull();
  });

  it('with search as an object, Search opens the field where the links were, with Close search after it; closing gives focus back to Search', () => {
    function Bar({ start = false }: { start?: boolean }) {
      const [open, setOpen] = useState(start);
      return <TopNav links={links} account={{ name: 'Raul Menezes' }} search={{ open, onOpen: () => setOpen(true), onClose: () => setOpen(false), label: 'Search AniCanon', placeholder: 'Series, creators, characters' }} />;
    }
    const { container } = render(<Bar />);
    const find = screen.getByRole('button', { name: 'Search' });
    expect(screen.queryByRole('search')).toBeNull();
    find.focus();
    fireEvent.click(find);
    expect(container.firstElementChild!.className).toBe('sk-nav is-searching');
    const field = screen.getByRole('searchbox', { name: 'Search AniCanon' });
    expect(document.activeElement).toBe(field);
    expect(screen.queryByRole('navigation', { name: 'Main' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Search' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Close search' }));
    expect(screen.queryByRole('search')).toBeNull();
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Search' }));
  });

  it('Escape on the empty field closes the search and gives focus back to Search', () => {
    function Bar() {
      const [open, setOpen] = useState(true);
      return <TopNav links={links} create={{ label: 'Create' }} search={{ open, onOpen: () => setOpen(true), onClose: () => setOpen(false) }} />;
    }
    render(<Bar />);
    const field = screen.getByRole('searchbox', { name: 'Search' });
    fireEvent.keyDown(field, { key: 'Escape' });
    expect(screen.queryByRole('search')).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Search' }));
  });

  it('pinned, stays at the top as a band on the page\'s surface; over art it is clear in the dark theme until the page moves', () => {
    const { container, rerender } = render(<TopNav links={links} pinned gutter={56} />);
    const bar = container.querySelector('header')!;
    expect(bar.className).toBe('sk-nav sk-nav--pinned is-solid');
    expect(bar.style.paddingLeft).toBe('56px');
    rerender(<TopNav links={links} pinned overArt />);
    expect(bar.className).toBe('sk-nav sk-nav--pinned is-clear');
    expect(bar.getAttribute('data-theme')).toBe('dark');
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 40 });
    act(() => { window.dispatchEvent(new Event('scroll')); });
    expect(bar.className).toBe('sk-nav sk-nav--pinned is-solid');
    expect(bar.getAttribute('data-theme')).toBeNull();
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 });
    act(() => { window.dispatchEvent(new Event('scroll')); });
    expect(bar.className).toBe('sk-nav sk-nav--pinned is-clear');
  });

  it('scrolled sets the clear or solid state from outside; unpinned it is neither', () => {
    const { container, rerender } = render(<TopNav links={links} pinned overArt scrolled />);
    expect(container.querySelector('header')!.className).toBe('sk-nav sk-nav--pinned is-solid');
    rerender(<TopNav links={links} pinned overArt scrolled={false} />);
    expect(container.querySelector('header')!.className).toBe('sk-nav sk-nav--pinned is-clear');
    rerender(<TopNav links={links} overArt />);
    expect(container.querySelector('header')!.className).toBe('sk-nav');
  });

  it('folds the links that don\'t fit into More, keeping the current page out, and More opens the rest as a menu', () => {
    /* jsdom lays nothing out: a bar 600 wide, a 150 brand, 200 of actions, each link and More 120 */
    const width = (el: Element) => el.classList.contains('sk-nav') ? 600 : el.classList.contains('sk-nav__brand') ? 150 : el.classList.contains('sk-nav__actions') ? 200 : el.closest('.sk-nav__measure') ? 120 : 0;
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) { return width(this); });
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) { return width(this); });
    class Observer { constructor(private run: () => void) {} observe() { this.run(); } disconnect() {} }
    vi.stubGlobal('ResizeObserver', Observer);
    const links = ['Home', 'Series', 'Shorts', 'Manga', 'Creators'].map((label) => ({ label, href: '/' + label.toLowerCase(), current: label === 'Manga' }));
    render(<TopNav brand={{ name: 'Ember' }} links={links} />);
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(Array.from(nav.querySelectorAll('a')).map((a) => a.textContent)).toEqual(['Manga']);
    const more = screen.getByRole('button', { name: 'More' });
    expect(more.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(more);
    expect(more.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getAllByRole('menuitem').map((m) => m.textContent)).toEqual(['Home', 'Series', 'Shorts', 'Creators']);
    vi.unstubAllGlobals();
  });

  it('keeps every link out when they fit, with no More', () => {
    render(<TopNav links={[{ label: 'Home', href: '/', current: true }, { label: 'Series', href: '/series' }]} />);
    expect(screen.queryByRole('button', { name: 'More' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Series' })).toBeTruthy();
  });
});
