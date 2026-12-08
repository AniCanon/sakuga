import { readFileSync } from 'node:fs';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Menu } from './Menu';

const css = readFileSync('src/ui/Menu/Menu.css', 'utf8');

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

function More({ onDelete }: { onDelete?: () => void }) {
  const [open, set] = useState(true);
  return (
    <div style={{ position: 'relative' }}>
      <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => set(!open)}>More for Smith</button>
      <Menu open={open} label="More for Smith" align="end" onClose={() => set(false)} items={[
        { label: 'Face sheet and variants', icon: 'frame-portrait', href: '/smith/face' },
        { label: 'Archive', icon: 'trash', disabled: true },
        { label: 'Delete Smith', icon: 'trash', tone: 'danger', separated: true, onClick: onDelete },
      ]} />
    </div>
  );
}

describe('Menu', () => {
  /* jsdom lays nothing out: every control counts as shown, as it would on a page */
  beforeEach(() => { vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue([{}] as unknown as DOMRectList); });

  it('is a menu named by its label; each row a link or a button, left-aligned, the danger row after a rule', () => {
    render(<More />);
    const menu = screen.getByRole('menu', { name: 'More for Smith' });
    expect(menu.className).toBe('sk-popover is-anchored is-end sk-menu');
    const rows = screen.getAllByRole('menuitem');
    expect(rows.map((r) => [r.tagName, r.textContent, r.className])).toEqual([
      ['A', 'Face sheet and variants', 'sk-menu__item'],
      ['BUTTON', 'Archive', 'sk-menu__item'],
      ['BUTTON', 'Delete Smith', 'sk-menu__item is-danger'],
    ]);
    expect(rows[0].getAttribute('href')).toBe('/smith/face');
    expect(rows[1].getAttribute('aria-disabled')).toBe('true');
    expect(rows[2].previousElementSibling!.getAttribute('role')).toBe('separator');
    expect(css).toContain('justify-content:flex-start');
  });

  it('one Tab stop: arrows wrap past the disabled row, Home and End go to either end', () => {
    render(<More />);
    const [face, , del] = screen.getAllByRole('menuitem');
    expect(screen.getAllByRole('menuitem').map((r) => r.tabIndex)).toEqual([0, -1, -1]);
    face.focus();
    fireEvent.keyDown(face, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(del);
    fireEvent.keyDown(del, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(face);
    fireEvent.keyDown(face, { key: 'End' });
    expect(document.activeElement).toBe(del);
    fireEvent.keyDown(del, { key: 'Home' });
    expect(document.activeElement).toBe(face);
  });

  it('choosing a row runs it and closes the menu; a disabled row does nothing', () => {
    const onDelete = vi.fn();
    render(<More onDelete={onDelete} />);
    fireEvent.click(screen.getByRole('menuitem', { name: 'Archive' }));
    expect(screen.getByRole('menu')).toBeTruthy();
    fireEvent.click(screen.getByRole('menuitem', { name: 'Delete Smith' }));
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'More for Smith' }).getAttribute('aria-expanded')).toBe('false');
  });

  it('a row with checked is a menu item radio, read checked or not, and the chosen one draws its check; arrows reach it', () => {
    const pick = vi.fn();
    render(<Menu open label="How the two are told" items={[
      { label: 'Cut between them', checked: true, onClick: pick },
      { label: 'One after the other', checked: false, onClick: pick },
      { label: 'Not at the same time', separated: true, onClick: pick },
    ]} />);
    const between = screen.getByRole('menuitemradio', { name: 'Cut between them' });
    const after = screen.getByRole('menuitemradio', { name: 'One after the other' });
    expect(between.getAttribute('aria-checked')).toBe('true');
    expect(after.getAttribute('aria-checked')).toBe('false');
    expect(between.querySelector('.sk-menu__check')).not.toBeNull();
    expect(after.querySelector('.sk-menu__check')).toBeNull();
    expect(screen.getByRole('menuitem', { name: 'Not at the same time' }).getAttribute('aria-checked')).toBeNull();
    between.focus();
    fireEvent.keyDown(between, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(after);
    fireEvent.keyDown(after, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Not at the same time' }));
    expect(css).toContain('@media (forced-colors:active){.sk-menu__item>.sk-menu__check{color:Highlight}}');
  });

  it('Escape closes it', () => {
    render(<More />);
    fireEvent.keyDown(screen.getAllByRole('menuitem')[0], { key: 'Escape' });
    expect(screen.getByRole('button', { name: 'More for Smith' }).getAttribute('aria-expanded')).toBe('false');
  });

  it('keeps a focused row ringed in forced colours, in Highlight', () => {
    expect(css).toContain('@media (forced-colors:active){.sk-menu__item:focus-visible{outline-color:Highlight}}');
  });

  it('re-reads its theme roles in a section with its own data-theme, so a light panel on a dark page draws dark words', () => {
    const css = readFileSync('src/ui/Menu/Menu.css', 'utf8');
    expect(css).toContain('[data-theme]{--menu-item-fg:var(--text-primary);--menu-item-icon-fg:var(--text-secondary);--menu-item-hover-bg:var(--bg-fill-subtle);--menu-item-danger-fg:var(--text-danger);--menu-rule:var(--border-hairline)}');
  });

  it('reads a row\'s trailing value after its label, its mark hidden, at the row\'s end', () => {
    render(<Menu open label="More for Page 1" items={[{ label: 'Suggest a name', trailing: { mark: <svg aria-hidden="true" />, value: '~68', label: 'Fragments' } }]} />);
    const row = screen.getByRole('menuitem', { name: /^Suggest a name ?~68 Fragments$/ });
    const cost = row.querySelector('.sk-menu__cost')!;
    expect(cost.previousElementSibling!.className).toBe('sk-menu__label');
    expect(cost.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
    expect(css).toContain('.sk-menu__cost{flex:none;');
  });
  it('a row with no icon, among rows with one, keeps its label in line with theirs; with no icons at all, none is kept', () => {
    const { container } = render(<Menu open label="Page 3" items={[
      { label: 'Rename', icon: 'type' },
      { label: 'Move after…' },
      { label: 'Delete page', icon: 'trash', tone: 'danger' },
    ]} />);
    const [, move] = screen.getAllByRole('menuitem');
    expect(move.firstElementChild!.className).toBe('sk-menu__icon-space');
    expect(move.firstElementChild!.getAttribute('aria-hidden')).toBe('true');
    expect(container.querySelectorAll('.sk-menu__icon-space')).toHaveLength(1);
    expect(css).toContain('.sk-menu__icon-space{flex:none;width:var(--menu-item-icon-size)');
    cleanup();
    render(<Menu open label="Sort" items={[{ label: 'By name' }, { label: 'By date' }]} />);
    expect(document.querySelector('.sk-menu__icon-space')).toBeNull();
  });
});
