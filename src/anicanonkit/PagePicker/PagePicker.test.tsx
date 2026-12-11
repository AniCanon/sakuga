import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PagePicker } from './PagePicker';

afterEach(cleanup);

const pages = [
  { value: 'cover', label: 'Front cover', image: 'cover.png' },
  { value: 'p1', label: 'Page 1', image: 'p1.png' },
  { value: 'p2', label: 'Page 2', image: 'p2.png' },
  { value: 'p5', label: 'Page 5', image: 'p5.png' },
];

function Live({ onChange, disabled }: { onChange?: (v: string) => void; disabled?: boolean }) {
  const [v, set] = useState('p1');
  return <PagePicker label="Cover" value={v} options={pages} disabled={disabled} onChange={(x) => { set(x); onChange?.(x); }} />;
}

describe('PagePicker', () => {
  it('is a radio group named by its label, each page a radio named by its label, checked when chosen', () => {
    render(<Live />);
    expect(screen.getByRole('radiogroup', { name: 'Cover' })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Page 1', checked: true })).toBeTruthy();
    expect(screen.getAllByRole('radio', { checked: false })).toHaveLength(3);
  });

  it('draws each page as a MangaPage at 40 wide by default, the chosen one with its selected ring, on a light page surface', () => {
    const { container, rerender } = render(<PagePicker label="Cover" value="p1" options={pages} />);
    const drawn = container.querySelectorAll<HTMLElement>('.sk-mpage');
    expect(drawn).toHaveLength(4);
    expect(drawn[0].style.width).toBe('40px');
    expect(Array.from(drawn).map((p) => p.classList.contains('is-selected'))).toEqual([false, true, false, false]);
    expect(screen.getByRole('radiogroup').getAttribute('data-theme')).toBe('light');
    rerender(<PagePicker label="Cover" value="p1" options={pages} width={56} />);
    expect(container.querySelector<HTMLElement>('.sk-mpage')!.style.width).toBe('56px');
  });

  it('is one Tab stop, on the chosen page, else the first', () => {
    const { rerender } = render(<PagePicker label="Cover" value="p2" options={pages} />);
    expect(screen.getAllByRole('radio').map((r) => r.tabIndex)).toEqual([-1, -1, 0, -1]);
    rerender(<PagePicker label="Other" options={pages} />);
    expect(screen.getAllByRole('radio').map((r) => r.tabIndex)).toEqual([0, -1, -1, -1]);
  });

  it('arrows move to a page and choose it; Home and End go to the first and last', () => {
    const changed = vi.fn();
    render(<Live onChange={changed} />);
    screen.getByRole('radio', { name: 'Page 1' }).focus();
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'Page 2', checked: true }));
    fireEvent.keyDown(document.activeElement!, { key: 'End' });
    expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'Page 5', checked: true }));
    fireEvent.keyDown(document.activeElement!, { key: 'Home' });
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowLeft' });
    expect(changed.mock.calls.map((c) => c[0])).toEqual(['p2', 'p5', 'cover', 'p5']);
  });

  it('a press chooses a page', () => {
    const changed = vi.fn();
    render(<Live onChange={changed} />);
    fireEvent.click(screen.getByRole('radio', { name: 'Page 5' }));
    expect(changed).toHaveBeenCalledWith('p5');
  });

  it('disabled, shows the choice and takes no press', () => {
    const changed = vi.fn();
    render(<Live onChange={changed} disabled />);
    const radios = screen.getAllByRole('radio');
    radios.forEach((r) => expect((r as HTMLButtonElement).disabled).toBe(true));
    fireEvent.click(radios[3]);
    expect(changed).not.toHaveBeenCalled();
    expect(screen.getByRole('radio', { name: 'Page 1', checked: true })).toBeTruthy();
  });
});
