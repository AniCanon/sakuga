import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PageWall, type PageWallProps } from './PageWall';

afterEach(cleanup);

/* The live region is the page's one region with aria-live */
const live = () => document.querySelector('[aria-live="polite"]');

const spreads: PageWallProps['spreads'] = [
  [{ image: 'c.jpg', label: 'Front cover', title: 'Cover', meta: 'Drawn', stage: 2 }],
  [{ image: '3.jpg', title: '3 · Bruce', meta: 'Lettered', stage: 3 }, { image: '4.jpg', alt: 'Page 4', title: '4', meta: 'Proofed', stage: 4 }],
  [{ blank: true, title: 'Back', meta: 'Not made', stage: 0 }],
  [{ image: '9.jpg', label: 'Page 9' }],
];

describe('PageWall', () => {
  it('is a list named The whole issue, a spread per item, and nothing is focusable', () => {
    const { container } = render(<PageWall spreads={spreads} className="x" />);
    const list = screen.getByRole('list', { name: 'The whole issue' });
    expect(list.className).toBe('sk-wall x');
    expect(list.style.gridTemplateColumns).toBe('repeat(3, max-content)');
    expect(within(list).getAllByRole('listitem')).toHaveLength(4);
    expect(container.querySelectorAll('figure, button, a, [tabindex]')).toHaveLength(0);
  });

  it('each page is an image named by its label, alt or title, then its title, meta and stage read as text', () => {
    const { container } = render(<PageWall spreads={spreads} label="Issue 1" size={64} />);
    expect(screen.getByRole('list', { name: 'Issue 1' })).toBeTruthy();
    expect(container.querySelectorAll('.sk-mpage')[1].getAttribute('aria-label')).toBe('3 · Bruce');
    expect(container.querySelectorAll('.sk-mpage')[2].getAttribute('aria-label')).toBe('Page 4');
    const caps = [...container.querySelectorAll('.sk-wall__cap')];
    expect(caps[1].textContent).toBe('3 · BruceLettered');
    const stage = within(caps[1] as HTMLElement).getByRole('img', { name: 'Lettered' });
    expect([...stage.children].map((i) => i.className)).toEqual(['is-on', 'is-on', 'is-on', '']);
    expect(within(caps[3] as HTMLElement).getByRole('img', { name: 'Not laid out' })).toBeTruthy();
    expect(caps[4].querySelector('.sk-wall__stage')).toBeNull();
    expect((container.querySelector('.sk-wall__page') as HTMLElement).style.width).toBe('64px');
  });

  it('a Page turn separator sits between spreads in a row, never at a row\'s end', () => {
    const { container } = render(<PageWall spreads={spreads} columns={2} steps={['A', 'B', 'C', 'D']} />);
    const cells = [...container.querySelectorAll('.sk-wall__cell')];
    expect(cells.map((c) => !!c.querySelector('[role="separator"]'))).toEqual([true, false, true, false]);
    expect(screen.getAllByRole('separator', { name: 'Page turn' })).toHaveLength(2);
    expect(screen.getAllByRole('img', { name: 'B' })).toHaveLength(1);
  });

  it('with onSelect each page is a button named by its title that opens it, the open one current', () => {
    const onSelect = vi.fn();
    const pages: PageWallProps['spreads'] = [[{ image: 'c.jpg', label: 'Cover', selected: true }], [{ image: '1.jpg', label: 'Page 1' }, { image: '2.jpg', label: 'Page 2' }]];
    render(<PageWall spreads={pages} onSelect={onSelect} />);
    const buttons = screen.getAllByRole('button');
    expect(buttons.map((b) => b.getAttribute('aria-label'))).toEqual(['Cover', 'Page 1', 'Page 2']);
    expect(buttons[0].getAttribute('aria-current')).toBe('page');
    expect(buttons[0].getAttribute('aria-describedby')).toBeNull();
    fireEvent.click(buttons[2]);
    expect(onSelect).toHaveBeenCalledWith(2);
  });

  it('with onMove Alt and an arrow moves the focused page, says where it went and tells each page how', () => {
    vi.useFakeTimers();
    const onMove = vi.fn(() => true);
    const pages: PageWallProps['spreads'] = [[{ image: 'c.jpg', label: 'Cover' }], [{ image: '1.jpg', label: 'Page 1' }, { image: '2.jpg', label: 'Page 2' }]];
    render(<PageWall spreads={pages} onMove={onMove} />);
    const page1 = screen.getByRole('button', { name: 'Page 1' });
    const hint = document.getElementById(page1.getAttribute('aria-describedby') as string);
    expect(hint?.textContent).toBe('Alt and an arrow key move it');
    page1.focus();
    fireEvent.keyDown(page1, { key: 'ArrowRight', altKey: true });
    expect(onMove).toHaveBeenCalledWith(1, 2);
    act(() => { vi.advanceTimersByTime(100); });
    expect(live()?.textContent).toBe('Page 1 moved to place 3 of 3');
    expect(document.activeElement?.getAttribute('data-n')).toBe('2');
    fireEvent.keyDown(screen.getByRole('button', { name: 'Cover' }), { key: 'ArrowLeft', altKey: true });
    expect(onMove).toHaveBeenCalledTimes(1);
    act(() => { vi.runAllTimers(); });
    vi.useRealTimers();
  });

  it('a move the app refuses is neither said aloud nor followed by focus', () => {
    vi.useFakeTimers();
    const onMove = vi.fn(() => false);
    const pages: PageWallProps['spreads'] = [[{ image: 'c.jpg', label: 'Cover' }], [{ image: '1.jpg', label: 'Page 1' }, { image: '2.jpg', label: 'Page 2' }]];
    render(<PageWall spreads={pages} onMove={onMove} />);
    const page1 = screen.getByRole('button', { name: 'Page 1' });
    page1.focus();
    fireEvent.keyDown(page1, { key: 'ArrowLeft', altKey: true });
    expect(onMove).toHaveBeenCalledWith(1, 0);
    act(() => { vi.advanceTimersByTime(100); });
    expect(live()?.textContent ?? '').toBe('');
    expect(document.activeElement).toBe(page1);
    vi.useRealTimers();
  });

  it('names its own words for a page that has passed no step', () => {
    render(<PageWall spreads={[[{ image: '1.jpg', label: 'Page 1', stage: 0 }]]} notStarted="Sem layout" />);
    expect(screen.getByRole('img', { name: 'Sem layout' })).toBeTruthy();
  });

  it('a page’s ⋯ sits on its number row, named More for the page, and opens its menu', () => {
    const pages: PageWallProps['spreads'] = [[{ image: 'c.jpg', label: 'Cover', title: 'Cover' }], [{ image: '1.jpg', label: 'Page 1', title: '1' }]];
    const { container } = render(<PageWall spreads={pages} menu={(_p, n) => (n === 1 ? { items: [{ label: 'Delete page' }] } : undefined)} />);
    expect(container.querySelectorAll('.sk-wall__head')).toHaveLength(1);
    const more = screen.getByRole('button', { name: 'More for Page 1' });
    expect(more.closest('.sk-wall__cap')).toBeTruthy();
    fireEvent.click(more);
    expect(screen.getByRole('menuitem', { name: 'Delete page' })).toBeTruthy();
  });

  it('a ⋯ row with a cost draws the fragment mark and the amount at its end, read as Fragments', () => {
    const pages: PageWallProps['spreads'] = [[{ image: '1.jpg', label: 'Page 1', title: '1', menu: { items: [{ label: 'Suggest a name', cost: '~68' }, { label: 'Delete page' }] } }]];
    render(<PageWall spreads={pages} />);
    fireEvent.click(screen.getByRole('button', { name: 'More for Page 1' }));
    const row = screen.getByRole('menuitem', { name: /^Suggest a name ?~68 Fragments$/ });
    expect(row.querySelector('.sk-menu__cost svg[aria-hidden="true"]')).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: 'Delete page' }).querySelector('.sk-menu__cost')).toBeNull();
  });
});
