import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TemplateTiles, type PageTemplate } from './TemplateTiles';

afterEach(cleanup);

const templates: PageTemplate[] = [
  { value: 'grid', label: 'Grid', frames: [{ x: 4, y: 4, w: 44, h: 44 }] },
  { value: 'splash', label: 'Splash', frames: [{ x: 4, y: 4, w: 92, h: 92 }], focus: 0 },
  { value: 'slant', label: 'Slant', frames: [{ points: [{ x: 0, y: 0 }, { x: 40, y: 0 }, { x: 40, y: 50 }] }] },
];

describe('TemplateTiles', () => {
  it('is a radio group named Templates, each tile read by its name, the chosen one checked and the one Tab stop', () => {
    const { container } = render(<TemplateTiles templates={templates} value="splash" columns={3} className="x" />);
    const group = screen.getByRole('radiogroup', { name: 'Templates' });
    expect(group.className).toBe('sk-tpltiles x');
    expect(group.style.gridTemplateColumns).toBe('repeat(3, minmax(0, 1fr))');
    const radios = screen.getAllByRole('radio');
    expect(radios.map((r) => r.textContent)).toEqual(['Grid', 'Splash', 'Slant']);
    expect(radios.map((r) => r.getAttribute('aria-checked'))).toEqual(['false', 'true', 'false']);
    expect(radios.map((r) => r.tabIndex)).toEqual([-1, 0, -1]);
    expect(container.querySelectorAll('.sk-tplpic[aria-hidden="true"]')).toHaveLength(3);
  });

  it('a press or an arrow chooses a template', () => {
    const onChange = vi.fn();
    render(<TemplateTiles templates={templates} value="grid" onChange={onChange} />);
    fireEvent.click(screen.getByRole('radio', { name: 'Slant' }));
    expect(onChange).toHaveBeenLastCalledWith('slant');
    fireEvent.keyDown(screen.getByRole('radio', { name: 'Grid' }), { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith('splash');
  });

  it('save is a button before the group’s tiles, and right-to-left mirrors the pictures', () => {
    const onClick = vi.fn();
    const { container } = render(<TemplateTiles templates={templates} dir="rtl" save={{ label: 'Save this page', onClick }} />);
    const first = container.querySelector('.sk-tpltile') as HTMLElement;
    expect(first.className).toBe('sk-tpltile is-save');
    expect(first.getAttribute('role')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Save this page' }));
    expect(onClick).toHaveBeenCalledTimes(1);
    const paths = [...container.querySelectorAll('.sk-tplpic__frame')].map((p) => p.getAttribute('d'));
    expect(paths[0]).toBe('M36.40 3.96h30.80v43.56h-30.80Z');
    expect(paths[2]).toBe('M70.00 0.00L42.00 0.00L42.00 49.50Z');
  });
  it('a template of the creator’s own keeps its own ⋯ after it: a Tab stop of its own that opens its menu, and Escape puts focus back on it', () => {
    const rename = vi.fn();
    const own: PageTemplate[] = [
      templates[0],
      { ...templates[1], value: 'mine', label: 'Back and forth', menu: { items: [{ label: 'Rename', onClick: rename }, { label: 'Remove', tone: 'danger', separated: true }] } },
      { ...templates[2], menu: { label: 'Slant options', items: [{ label: 'Rename' }] } },
    ];
    const { container } = render(<TemplateTiles templates={own} value="grid" />);
    expect(screen.getAllByRole('radio').map((r) => r.textContent)).toEqual(['Grid', 'Back and forth', 'Slant']);
    const more = screen.getByRole('button', { name: 'More for Back and forth' });
    expect([more.getAttribute('aria-haspopup'), more.getAttribute('aria-expanded'), more.tabIndex]).toEqual(['menu', 'false', 0]);
    expect(screen.getByRole('button', { name: 'Slant options' })).toBeTruthy();
    // The ⋯ follows its own tile, in a wrapper the grid lays out as the tile
    const wrap = more.closest('.sk-tpltile-wrap') as HTMLElement;
    expect(wrap.parentElement!.className).toBe('sk-tpltiles');
    expect(wrap.firstElementChild!.textContent).toBe('Back and forth');
    expect(container.querySelectorAll('.sk-tpltile-wrap')).toHaveLength(2);
    // The arrows still move between the tiles alone
    const onChange = vi.fn();
    cleanup();
    render(<TemplateTiles templates={own} value="grid" onChange={onChange} />);
    fireEvent.keyDown(screen.getByRole('radio', { name: 'Grid' }), { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith('mine');
    const button = screen.getByRole('button', { name: 'More for Back and forth' });
    fireEvent.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(screen.getByRole('menuitem', { name: 'Rename' }));
    expect(rename).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledTimes(1);
    button.focus();
    fireEvent.click(button);
    expect(document.activeElement).not.toBe(button);
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });
    expect(screen.queryByRole('menu')).toBeNull();
    expect(document.activeElement).toBe(button);
  });
});
