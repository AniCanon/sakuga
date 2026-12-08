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
});
