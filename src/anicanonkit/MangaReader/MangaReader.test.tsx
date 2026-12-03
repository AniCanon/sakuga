import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MangaReader } from './MangaReader';

/* jsdom has no Element.scrollTo: the strip keeps the open page in view with it */
beforeEach(() => { Element.prototype.scrollTo = () => {}; });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

const pages = Array.from({ length: 6 }, (_, k) => ({ image: `/page-${k}.jpg`, alt: k === 0 ? 'The Winter, cover' : undefined }));
const issue = { title: 'The Winter', meta: 'Issue 1 · Raul Menezes', series: 'Bad Memories', pages, total: 5 };

describe('MangaReader', () => {
  it('is a region named "{title}, reader" that opens on the cover alone, its strip a navigation of every page', () => {
    render(<MangaReader {...issue} compact={false} spread />);
    const region = screen.getByRole('region', { name: 'The Winter, reader' });
    expect(region.getAttribute('data-theme')).toBe('dark');
    expect(screen.getByRole('group', { name: 'Cover' })).toBeTruthy();
    expect(screen.getByText('Cover · 5 pages')).toBeTruthy();
    const strip = screen.getByRole('navigation', { name: 'Pages' });
    expect(strip.querySelectorAll('.sk-reader__thumb')).toHaveLength(6);
  });

  it('turns spread by spread: the cover, then pages 1–2, 3–4; Home and End go to either end', () => {
    const onPage = vi.fn();
    render(<MangaReader {...issue} compact={false} spread onPage={onPage} />);
    const region = screen.getByRole('region', { name: 'The Winter, reader' });
    fireEvent.keyDown(region, { key: 'ArrowRight' });
    expect(onPage).toHaveBeenLastCalledWith(1);
    expect(screen.getByRole('group', { name: 'Page 1, Page 2' })).toBeTruthy();
    expect(screen.getByText('Pages 1–2 of 5')).toBeTruthy();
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
    fireEvent.click(screen.getByRole('button', { name: 'Right to left' }));
    expect(onDirection).toHaveBeenCalledWith('rtl');
  });

  it('offers Read next, the next issue in the series, and Escape closes the reader', () => {
    const onClose = vi.fn();
    render(<MangaReader {...issue} compact={false} spread next={{ title: 'The Winter — Issue 2', meta: 'Bad Memories · 12 pages', href: '/bad-memories/issues/issue-2' }} onClose={onClose} />);
    expect(screen.getByText('Read next')).toBeTruthy();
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
    expect(screen.queryByRole('button', { name: 'Close reader' })).toBeNull();
  });
});
