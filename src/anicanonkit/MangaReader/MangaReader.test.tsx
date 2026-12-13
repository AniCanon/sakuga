import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { liveRegion } from '../../internal/live';
import { MangaReader } from './MangaReader';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

const pages = Array.from({ length: 6 }, (_, k) => ({ image: `/page-${k}.jpg`, alt: k === 0 ? 'The Winter, cover' : undefined }));
const issue = { title: 'The Winter', meta: 'Issue 1 · Raul Menezes', series: 'Bad Memories', pages, total: 5 };

describe('MangaReader', () => {
  it('is a region named "{title}, reader" that opens on the cover alone, with the series under its title', () => {
    render(<MangaReader {...issue} compact={false} spread />);
    const region = screen.getByRole('region', { name: 'The Winter, reader' });
    expect(region.getAttribute('data-theme')).toBe('dark');
    expect(screen.getByRole('group', { name: 'Cover' })).toBeTruthy();
    expect(screen.getByRole('slider', { name: 'Page' }).getAttribute('aria-valuetext')).toBe('Cover');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('The Winter');
    expect(screen.getByText('Bad Memories')).toBeTruthy();
    expect(screen.queryByText('Issue 1 · Raul Menezes')).toBeNull();
  });

  it('turns spread by spread: the cover, then pages 1–2, 3–4; Home and End go to either end', async () => {
    const onPage = vi.fn();
    render(<MangaReader {...issue} compact={false} spread onPage={onPage} />);
    const region = screen.getByRole('region', { name: 'The Winter, reader' });
    fireEvent.keyDown(region, { key: 'ArrowRight' });
    expect(onPage).toHaveBeenLastCalledWith(1);
    expect(screen.getByRole('group', { name: 'Page 1, Page 2' })).toBeTruthy();
    await waitFor(() => expect(liveRegion()!.textContent).toBe('Pages 1–2 of 5'));
    fireEvent.keyDown(region, { key: 'ArrowRight' });
    expect(onPage).toHaveBeenLastCalledWith(3);
    fireEvent.keyDown(region, { key: 'Home' });
    expect(onPage).toHaveBeenLastCalledWith(0);
    fireEvent.keyDown(region, { key: 'End' });
    expect(onPage).toHaveBeenLastCalledWith(5);
  });

  it('right to left, Left goes forward and the turns are named for the way they go', () => {
    const onPage = vi.fn();
    render(<MangaReader {...issue} compact={false} spread defaultDirection="rtl" onPage={onPage} />);
    fireEvent.keyDown(screen.getByRole('region', { name: 'The Winter, reader' }), { key: 'ArrowLeft' });
    expect(onPage).toHaveBeenLastCalledWith(1);
    const turns = Array.from(document.querySelectorAll('.sk-reader__turn')).map((b) => b.getAttribute('aria-label'));
    expect(turns).toEqual(['Next page', 'Previous page']);
  });

  it('lets the viewer change the direction, and hands it to onDirection', () => {
    const onDirection = vi.fn();
    render(<MangaReader {...issue} compact={false} spread onDirection={onDirection} />);
    fireEvent.click(screen.getByRole('button', { name: 'Reading options' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Right to left' }));
    expect(onDirection).toHaveBeenCalledWith('rtl');
  });

  it('offers the next issue on an end page of its own, never over the pages, and Escape closes the reader', () => {
    const onClose = vi.fn();
    render(<MangaReader {...issue} compact={false} spread defaultPage={5} next={{ title: 'The Winter — Issue 2', meta: 'Bad Memories · 12 pages', href: '/bad-memories/issues/issue-2' }} onClose={onClose} />);
    expect(screen.queryByText('Read next')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(screen.getByRole('group', { name: 'The end' }).textContent).toContain('Read next');
    expect(screen.getByRole('link', { name: /The Winter — Issue 2/ }).getAttribute('href')).toBe('/bad-memories/issues/issue-2');
    fireEvent.keyDown(screen.getByRole('region', { name: 'The Winter, reader' }), { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('on a phone held upright shows one page, with a button that shows or hides the controls', () => {
    render(<MangaReader {...issue} compact spread={false} defaultPage={2} />);
    expect(screen.getByRole('group', { name: 'Page 2' })).toBeTruthy();
    const toggle = screen.getByRole('button', { name: 'Hide reader controls' });
    fireEvent.click(toggle);
    expect(screen.getByRole('button', { name: 'Show reader controls' })).toBeTruthy();
    expect(document.querySelector('.sk-reader')!.classList.contains('is-bare')).toBe(true);
  });
  it('turns from the last page onto the end, a group named "The end", and back returns to the last page', async () => {
    const onPage = vi.fn();
    render(<MangaReader {...issue} compact={false} defaultPage={5} onPage={onPage} end={<button type="button">Like</button>} />);
    const region = screen.getByRole('region', { name: 'The Winter, reader' });
    fireEvent.keyDown(region, { key: 'ArrowRight' });
    expect(onPage).toHaveBeenLastCalledWith(6);
    const end = screen.getByRole('group', { name: 'The end' });
    expect(end.querySelector('button')?.textContent).toBe('Like');
    expect(region.classList.contains('is-end')).toBe(true);
    await waitFor(() => expect(liveRegion()!.textContent).toBe('The end'));
    fireEvent.keyDown(region, { key: 'ArrowRight' });
    expect(onPage).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(region, { key: 'ArrowLeft' });
    expect(onPage).toHaveBeenLastCalledWith(5);
    expect(screen.queryByRole('group', { name: 'The end' })).toBeNull();
  });

  it('an end page of the issue’s own holds the next issue itself: the reader adds no second one', () => {
    render(<MangaReader {...issue} compact={false} defaultPage={6} end={<p>Thanks for reading</p>} next={{ title: 'The Winter — Issue 2' }} />);
    expect(screen.getByRole('group', { name: 'The end' }).textContent).toBe('Thanks for reading');
  });

  it('a layout picked on the end page keeps the end page', () => {
    render(<MangaReader {...issue} compact={false} defaultPage={6} end={<p>Thanks for reading</p>} />);
    fireEvent.click(screen.getByRole('button', { name: 'Reading options' }));
    fireEvent.click(screen.getByRole('radio', { name: 'One page' }));
    expect(screen.getByRole('group', { name: 'The end' })).toBeTruthy();
  });

  it('an issue with no pages yet draws no slider', () => {
    render(<MangaReader {...issue} pages={[]} compact={false} />);
    expect(screen.queryByRole('slider')).toBeNull();
  });

  it('without an end, the last page stays the last', () => {
    const onPage = vi.fn();
    render(<MangaReader {...issue} compact={false} defaultPage={5} onPage={onPage} />);
    fireEvent.keyDown(screen.getByRole('region', { name: 'The Winter, reader' }), { key: 'ArrowRight' });
    expect(onPage).not.toHaveBeenCalled();
  });

  it('a page that did not load keeps its place and says so, with Try again', () => {
    const onRetry = vi.fn();
    const failing = pages.map((pg, k) => (k === 1 ? { ...pg, failed: { onRetry } } : pg));
    render(<MangaReader {...issue} pages={failing} compact={false} spread defaultPage={1} />);
    expect(screen.getByRole('alert').textContent).toContain('This page didn’t load.');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('group', { name: 'Page 1, Page 2' })).toBeTruthy();
  });
  it('keys typed in a field on the end page stay the field\'s: no turn, no full screen, no close', () => {
    const onPage = vi.fn(), onClose = vi.fn();
    render(<MangaReader {...issue} compact={false} defaultPage={6} onPage={onPage} onClose={onClose}
      end={<><textarea aria-label="Add a comment" /><div contentEditable aria-label="Note" /></>} />);
    for (const field of [screen.getByRole('textbox', { name: 'Add a comment' }), screen.getByLabelText('Note')]) {
      for (const key of ['f', 'ArrowLeft', 'Home', 'End', 'Escape']) {
        const ev = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
        field.dispatchEvent(ev);
        expect(ev.defaultPrevented).toBe(false);
      }
    }
    expect(onPage).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole('group', { name: 'The end' })).toBeTruthy();
  });

  it('takes the end page from an end slot too', () => {
    render(<MangaReader {...issue} compact={false} defaultPage={5}><div slot="end"><button type="button">Next issue</button></div></MangaReader>);
    fireEvent.keyDown(screen.getByRole('region', { name: 'The Winter, reader' }), { key: 'ArrowRight' });
    expect(screen.getByRole('group', { name: 'The end' }).textContent).toBe('Next issue');
  });
});
