import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Shelf } from './Shelf';

afterEach(cleanup);

describe('Shelf', () => {
  it('is a region named by its label holding a list, each card a list item', () => {
    render(
      <Shelf label="Continue watching" columns={2.4}>
        <a href="/1">One</a>
        <a href="/2">Two</a>
        <a href="/3">Three</a>
      </Shelf>,
    );
    const shelf = screen.getByRole('region', { name: 'Continue watching' });
    expect(shelf.style.getPropertyValue('--shelf-columns')).toBe('2.4');
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
  });

  it('keeps Back and More out of the Tab order, and Back gone at the start', () => {
    render(
      <Shelf label="Shorts">
        <a href="/1">One</a>
      </Shelf>,
    );
    const back = screen.getByRole('button', { name: 'Back', hidden: true });
    expect(back.closest('.sk-shelf__turn')!.hasAttribute('hidden')).toBe(true);
    expect(screen.getByRole('button', { name: 'More', hidden: true }).tabIndex).toBe(-1);
  });

  it('bleed runs the row to the screen\'s edges past the gutter', () => {
    render(
      <Shelf label="Manga" bleed={20}>
        <a href="/1">One</a>
      </Shelf>,
    );
    const shelf = screen.getByRole('region', { name: 'Manga' });
    expect(shelf.className).toBe('sk-shelf sk-shelf--bleed');
    expect(shelf.style.getPropertyValue('--shelf-bleed')).toBe('20px');
  });
});
