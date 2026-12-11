import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { capped, piecesOf, plainOf, pointOf, storedOf, toPlain, widen } from './prose';
import { ScreenplayEditor, type ScreenplayEditorHandle } from './ScreenplayEditor';

afterEach(cleanup);

const mentions = {
  cast: [
    { id: 'c-kiko', name: 'Kiko', looks: [{ name: 'Winter' }] },
    { id: 'c-ken', name: 'Ken', line: 'The brother' },
  ],
  places: [
    { id: 'l-tower', name: 'The tower' },
    { id: 'd-old', name: 'Old town', category: 'district' as const },
    { id: 'b-roof', name: 'Tower roof', category: 'backdrop' as const },
  ],
};

describe('prose, the stored string', () => {
  it('reads the new form, the two older ones written back new, and keeps a category it does not know as it came', () => {
    const text = '@[Kiko:character:c-kiko] meets @[Ken:c-ken] at @[The tower:l-tower:location] and @[Map:prop:p-1].';
    const P = piecesOf(text);
    expect(storedOf(P)).toBe('@[Kiko:character:c-kiko] meets @[Ken:character:c-ken] at @[The tower:location:l-tower] and @[Map:prop:p-1].');
    expect(plainOf(P)).toBe('Kiko meets Ken at The tower and Map.');
  });

  it('leaves an @[ that is not a token as words: no id, a line break or a [ inside', () => {
    expect(piecesOf('@[Kiko] @[Ken:\nc] @[a[b:c]').every((p) => !p.tok)).toBe(true);
  });

  it('gives plain offsets, a point in a token at its edge, and widens a range that cuts one', () => {
    const P = piecesOf('Hi @[Ken:character:c-ken]!');
    expect(toPlain(P, 3)).toBe(3);
    expect(toPlain(P, 10)).toBe(6);
    expect(toPlain(P, 26)).toBe(7);
    expect(widen(P, 5, 10)).toEqual({ a: 3, b: 25 });
    expect(widen(P, 0, 2)).toEqual({ a: 0, b: 2 });
  });

  it('cuts at the cap, never inside a token', () => {
    expect(capped('ab @[Ken:character:c-ken] cd', 10)).toBe('ab ');
    expect(capped('abcdef', 4)).toBe('abcd');
  });
});

/** Puts the caret at a stored offset, as a person would, then fires the browser's beforeinput. */
function input(page: HTMLElement, at: number, inputType: string, data: string | null = null) {
  const p = pointOf(page, at), r = document.createRange(), sel = window.getSelection()!;
  r.setStart(p.node, p.off);
  r.collapse(true);
  sel.removeAllRanges();
  sel.addRange(r);
  const e = new InputEvent('beforeinput', { inputType, data, cancelable: true, bubbles: true });
  act(() => { page.dispatchEvent(e); });
  return e;
}

describe('ScreenplayEditor prose', () => {
  it('is one textbox named Script, described by its keys, each mention one token that cannot be typed into', () => {
    render(<ScreenplayEditor prose value="@[Kiko:c-kiko] climbs to @[The tower:l-tower:location]." mentions={mentions} />);
    const box = screen.getByRole('textbox', { name: 'Script' });
    expect(box.getAttribute('aria-multiline')).toBe('true');
    expect(document.getElementById(box.getAttribute('aria-describedby')!)!.textContent).toContain('Type @ for cast or # for places');
    const toks = box.querySelectorAll('[data-tok]');
    expect(Array.from(toks).map((t) => t.textContent)).toEqual(['@Kiko', '#The tower']);
    expect(toks[0].getAttribute('contenteditable')).toBe('false');
    expect(toks[0].className).toContain('sk-mention--character');
    expect(toks[1].className).toContain('sk-mention--place');
  });

  it('removes a token whole on Backspace after it, as one change with its plain text and counts', () => {
    const onChange = vi.fn();
    render(<ScreenplayEditor prose value="Hi @[Ken:character:c-ken]" onChange={onChange} />);
    const page = screen.getByRole('textbox');
    const e = input(page, 25, 'deleteContentBackward');
    expect(e.defaultPrevented).toBe(true);
    expect(onChange).toHaveBeenLastCalledWith('Hi ', { stored: 'Hi ', plain: 'Hi ', words: 1, chars: 3 });
  });

  it('owns Enter and undo: a line break is one step, and undo puts the words back', () => {
    const onChange = vi.fn();
    render(<ScreenplayEditor prose value="One two" onChange={onChange} />);
    const page = screen.getByRole('textbox');
    input(page, 3, 'insertParagraph');
    expect(onChange).toHaveBeenLastCalledWith('One\n two', expect.objectContaining({ words: 2 }));
    input(page, 4, 'historyUndo');
    expect(onChange).toHaveBeenLastCalledWith('One two', expect.objectContaining({ chars: 7 }));
  });

  it('stops typing past maxLength', () => {
    render(<ScreenplayEditor prose value="abcd" maxLength={4} />);
    expect(input(screen.getByRole('textbox'), 4, 'insertText', 'e').defaultPrevented).toBe(true);
  });

  it('a ref inserts a token at the caret, in the new form, as one change', () => {
    const onChange = vi.fn(), ref = createRef<ScreenplayEditorHandle>();
    render(<ScreenplayEditor prose ref={ref} value="Look: " onChange={onChange} />);
    act(() => ref.current!.setSelection({ storedStart: 6, storedEnd: 6 }));
    act(() => ref.current!.insert({ label: 'Old town', category: 'district', id: 'd-old' }));
    expect(onChange).toHaveBeenLastCalledWith('Look: @[Old town:district:d-old] ', expect.objectContaining({ plain: 'Look: Old town ' }));
  });

  it('a ref puts the token in as a word of its own: a space before it unless a space or a line start is, and after it unless a space or a mark is', () => {
    const put = (value: string, at: number) => {
      const onChange = vi.fn(), ref = createRef<ScreenplayEditorHandle>();
      const { unmount } = render(<ScreenplayEditor prose ref={ref} value={value} onChange={onChange} />);
      act(() => ref.current!.setSelection({ storedStart: at, storedEnd: at }));
      act(() => ref.current!.insert({ label: 'Night Porter', category: 'character', id: 'c-np' }));
      unmount();
      return onChange.mock.lastCall![0];
    };
    expect(put('the rule of the river.', 22)).toBe('the rule of the river. @[Night Porter:character:c-np] ');
    expect(put('He waits at @[The tower:location:l-tower]', 41)).toBe('He waits at @[The tower:location:l-tower] @[Night Porter:character:c-np] ');
    expect(put('Look: ', 6)).toBe('Look: @[Night Porter:character:c-np] ');
    expect(put('First line\nSecond', 11)).toBe('First line\n@[Night Porter:character:c-np] Second');
    expect(put('Kiko waits.', 10)).toBe('Kiko waits @[Night Porter:character:c-np].');
    expect(put('Rain.', 0)).toBe('@[Night Porter:character:c-np] Rain.');
  });

  it('gives the selection out in stored and plain offsets, widened to whole tokens', () => {
    const onSelect = vi.fn(), ref = createRef<ScreenplayEditorHandle>();
    render(<ScreenplayEditor prose ref={ref} value="Hi @[Ken:character:c-ken]!" onSelect={onSelect} />);
    act(() => ref.current!.setSelection({ storedStart: 5, storedEnd: 10 }));
    expect(onSelect).toHaveBeenLastCalledWith({ storedStart: 3, storedEnd: 25, selectedStoredText: '@[Ken:character:c-ken]', plainStart: 3, plainEnd: 6, selectedPlainText: 'Ken', collapsed: false });
  });

  it('opens the @ list as it is typed, asks which look for a character with looks, and puts "Name (Look)" in', () => {
    const onChange = vi.fn();
    render(<ScreenplayEditor prose value="" mentions={mentions} onChange={onChange} />);
    const page = screen.getByRole('textbox');
    page.textContent = '@Ki';
    const sel = window.getSelection()!, r = document.createRange();
    r.setStart(page.firstChild!, 3);
    r.collapse(true);
    sel.removeAllRanges();
    sel.addRange(r);
    fireEvent.input(page);
    expect(screen.getByRole('listbox', { name: 'Cast' })).toBeTruthy();
    expect(screen.getByRole('option', { name: '@Kiko' })).toBeTruthy();
    fireEvent.keyDown(page, { key: 'Enter' });
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['default', 'Winter']);
    expect(screen.getByRole('listbox', { name: 'Outfit for Kiko' })).toBeTruthy();
    fireEvent.keyDown(page, { key: 'ArrowDown' });
    fireEvent.keyDown(page, { key: 'Enter' });
    expect(onChange).toHaveBeenLastCalledWith('@[Kiko (Winter):character:c-kiko] ', expect.anything());
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('lists places under #, grouped by category', () => {
    render(<ScreenplayEditor prose value="" mentions={mentions} />);
    const page = screen.getByRole('textbox');
    page.textContent = '#tow';
    const sel = window.getSelection()!, r = document.createRange();
    r.setStart(page.firstChild!, 4);
    r.collapse(true);
    sel.removeAllRanges();
    sel.addRange(r);
    fireEvent.input(page);
    expect(screen.getByRole('listbox', { name: 'Places' })).toBeTruthy();
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['#The tower', '#Old town', '#Tower roof']);
    expect(screen.getByText('Districts')).toBeTruthy();
    expect(screen.getByText('Backdrops')).toBeTruthy();
  });

  it('reads only, with its placeholder while empty', () => {
    const { container } = render(<ScreenplayEditor prose readOnly value="" placeholder="What happens here" />);
    const page = screen.getByRole('textbox');
    expect(page.getAttribute('aria-readonly')).toBe('true');
    expect(page.getAttribute('contenteditable')).toBe('false');
    expect(container.querySelector('.sk-prose__placeholder')!.textContent).toBe('What happens here');
    expect(input(page, 0, 'insertText', 'x').defaultPrevented).toBe(true);
  });
});
