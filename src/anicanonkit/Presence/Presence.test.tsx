import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Presence } from './Presence';

afterEach(cleanup);

describe('Presence', () => {
  it('is a list named Who’s here, each person read as here, their initial or face hidden', () => {
    const { container } = render(<Presence people={[{ name: 'Ana', image: 'a.jpg', ink: 2 }, { name: 'Bo' }]} className="x" />);
    const list = screen.getByRole('list', { name: 'Who’s here' });
    expect(list.className).toBe('sk-presence x');
    const items = within(list).getAllByRole('listitem');
    expect(items.map((li) => li.className)).toEqual(['sk-presence__dot is-ink-2', 'sk-presence__dot is-ink-2']);
    expect(items[0].textContent).toBe('Ana is here');
    expect(items[1].textContent).toBe('BBo is here');
    expect(items[1].querySelector('[aria-hidden="true"]')!.textContent).toBe('B');
    expect(container.querySelector('img')!.getAttribute('alt')).toBe('');
    expect(container.querySelectorAll('button, a, [tabindex]')).toHaveLength(0);
  });

  it('past max the rest are a count read as more here, and a fifth ink takes the first again', () => {
    render(<Presence people={[{ name: 'A', ink: 5 }, { name: 'B' }, { name: 'C' }, { name: 'D' }, { name: 'E' }]} max={2} label="On this issue" />);
    const items = within(screen.getByRole('list', { name: 'On this issue' })).getAllByRole('listitem');
    expect(items).toHaveLength(3);
    expect(items[0].className).toBe('sk-presence__dot is-ink-1');
    expect(items[2].className).toBe('sk-presence__dot is-more');
    expect(items[2].textContent).toBe('+33 more here');
  });
});
