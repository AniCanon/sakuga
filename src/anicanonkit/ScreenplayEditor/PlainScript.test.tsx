import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { drawRows, pageOffset, pagePoint, pageText } from './page';
import { deleteRange, editIds, idsIn, loneHeading, plainKind, readPlain, stepOverTold, writePlain, type PlainIds } from './plain';
import { ScreenplayEditor } from './ScreenplayEditor';

afterEach(cleanup);

const TOLD = '<!-- at-the-same-time: cut-between -->';
const SCRIPT = [
  '## INT. THE STAIRS · NIGHT',
  '',
  '@[Ken:c-ken] takes the stairs two at a time.',
  '',
  '## INT. RED LINE · SÉ STATION · NIGHT',
  TOLD,
  'The last train is late. @[Ken:c-ken] waits with @[Ken:c-ken-2].',
  '',
  '@[Kiko:c-kiko]:',
  '(quiet)',
  'Come here.',
  '',
  'CUT TO:',
].join('\n');
const cast = [{ id: 'c-kiko', name: 'Kiko' }, { id: 'c-ken', name: 'Ken' }, { id: 'c-ken-2', name: 'Ken' }];
const toPlain = (md: string) => { const p = readPlain(md); return writePlain(p.text, p.ids, cast); };

describe('ScreenplayEditor plain, the text', () => {
  it('comes back word for word: every kind of block, each name’s ids in order, two people with one name apart, the told line', () => {
    expect(toPlain(SCRIPT)).toBe(SCRIPT);
  });

  it('is the scenes joined by one line break, cast as @Name, the told line kept in place, each name’s ids beside', () => {
    const p = readPlain(SCRIPT);
    expect(p.text).toContain('the stairs two at a time.\n## INT. RED LINE · SÉ STATION · NIGHT\n' + TOLD + '\nThe last train is late. @Ken waits with @Ken.');
    expect(p.ids).toEqual({ Ken: ['c-ken', 'c-ken', 'c-ken-2'], Kiko: ['c-kiko'] });
  });

  it('a new @Name takes the first of the cast by that name; one the cast doesn’t have stays plain words', () => {
    expect(writePlain('## HALL\n\n@Kiko and @Kenji wait.', {}, cast)).toBe('## HALL\n\n@[Kiko:c-kiko] and @Kenji wait.');
  });

  it('drops only what the page drops, space at a scene’s ends and empty scenes, and writes a bare heading as "## "', () => {
    expect(toPlain('## A\n\nRain.  \n\n\n## B\n\n')).toBe('## A\n\nRain.\n\n## B');
    expect(writePlain('##', {})).toBe('## ');
  });

  it('reads a line’s kind as the parser does, a lone INT./EXT. below a heading as action', () => {
    const text = '## INT. HALL\n\nRain.\n\n@Kiko:\n(quiet)\nWait.\n\nCUT TO:\n\nEXT. ROOF';
    expect(plainKind(text, 3)).toBe('slug');
    expect(plainKind(text, text.indexOf('Rain'))).toBe('action');
    expect(plainKind(text, text.indexOf('@Kiko'))).toBe('cue');
    expect(plainKind(text, text.indexOf('(quiet)'))).toBe('paren');
    expect(plainKind(text, text.indexOf('Wait.'))).toBe('dialogue');
    expect(plainKind(text, text.indexOf('CUT TO'))).toBe('transition');
    expect(plainKind(text, text.indexOf('EXT. ROOF'))).toBe('action');
  });

  it('finds a lone INT./EXT. line alone in its block, and never a heading already written', () => {
    expect(loneHeading('Rain.\n\nEXT. ROOF', 8)).toEqual({ a: 7, b: 16 });
    expect(loneHeading('Rain.\nEXT. ROOF', 7)).toBeNull();
    expect(loneHeading('## EXT. ROOF', 3)).toBeNull();
    expect(loneHeading('EXT. ROOF\nRain.', 0)).toBeNull();
  });

  it('works out what a delete removes when the browser can’t say: a character, a whole emoji, a word, to the line’s edge', () => {
    expect(deleteRange('ab', 2, 'deleteContentBackward')).toEqual({ a: 1, b: 2 });
    expect(deleteRange('a😀', 3, 'deleteContentBackward')).toEqual({ a: 1, b: 3 });
    expect(deleteRange('one two', 7, 'deleteWordBackward')).toEqual({ a: 4, b: 7 });
    expect(deleteRange('one\ntwo', 6, 'deleteSoftLineBackward')).toEqual({ a: 4, b: 6 });
    expect(deleteRange('', 0, 'deleteContentBackward')).toBeNull();
  });

  it('steps a delete over a told line, the way the key deletes, and lets one that doesn’t reach it through', () => {
    const T = 'Rain.\n' + TOLD + '\nWind.', after = 6 + TOLD.length + 1;
    expect(stepOverTold(T, after - 1, after, true)).toBe(5);
    expect(stepOverTold(T, 5, 6, false)).toBe(after);
    expect(stepOverTold(T, 0, 1, true)).toBe(-1);
  });

  it('keeps each mention’s id through an edit before or after it, and gives a pasted copy back its ids', () => {
    const ids: PlainIds = { Ken: ['a', 'b'] }, T = '@Ken and @Ken';
    editIds(ids, ['Ken'], T, 0, 0, 'Then ', null);
    expect(ids.Ken).toEqual(['a', 'b']);
    const copied = idsIn(ids, ['Ken'], 'Then ' + T, 14, 18);
    expect(copied).toEqual({ Ken: ['b'] });
    editIds(ids, ['Ken'], 'Then ' + T, 0, 0, '@Ken ', copied);
    expect(ids.Ken).toEqual(['b', 'a', 'b']);
  });
});

describe('ScreenplayEditor plain, its page', () => {
  it('maps every offset of the words outside a told line (its own line breaks included) to a point in the page and back', () => {
    const text = readPlain(SCRIPT).text, page = document.createElement('div');
    drawRows(page, text, () => 'Told', null);
    expect(pageText(page)).toBe(text);
    const start = text.indexOf(TOLD), end = start + TOLD.length;
    for (let at = 0; at <= text.length; at++) {
      if (at >= start && at <= end) continue;
      const p = pagePoint(page, at);
      expect([at, pageOffset(page, p.node, p.off)]).toEqual([at, at]);
    }
  });
});

/** A beforeinput as the browser fires it, after the caret is put where a person's would be. */
function input(page: HTMLElement, at: number, inputType: string, data: string | null = null) {
  const p = pagePoint(page, at), r = document.createRange(), sel = window.getSelection()!;
  r.setStart(p.node, p.off);
  r.collapse(true);
  sel.removeAllRanges();
  sel.addRange(r);
  const e = new InputEvent('beforeinput', { inputType, data, cancelable: true, bubbles: true });
  act(() => { page.dispatchEvent(e); });
  return e;
}

describe('ScreenplayEditor plain, on the page', () => {
  it('is one textbox named Script, described by its keys, a row per scene, the told line a locked row in its words', () => {
    render(<ScreenplayEditor plain value={SCRIPT} mentions={{ cast }} toldLabel={(raw) => (raw.includes('cut-between') ? 'Cut between scene 1 and 2' : 'Told')} />);
    const box = screen.getByRole('textbox', { name: 'Script' });
    expect(box.classList.contains('sk-sped__page')).toBe(true);
    expect(document.getElementById(box.getAttribute('aria-describedby')!)!.textContent).toContain('## starts a scene');
    expect(Array.from(box.querySelectorAll('.sk-sped__scene')).map((r) => r.getAttribute('data-s'))).toEqual(['0', '1']);
    const told = screen.getByText('Cut between scene 1 and 2').closest('[data-told]')!;
    expect(told.getAttribute('contenteditable')).toBe('false');
    expect(told.getAttribute('data-told')).toBe(TOLD);
    expect(told.querySelector('svg.sk-icon')).not.toBeNull();
  });

  it('typing gives the whole script back with the ids it had and the told line where it was', () => {
    const onChange = vi.fn();
    render(<ScreenplayEditor plain value={SCRIPT} mentions={{ cast }} onChange={onChange} />);
    const row = document.querySelector('.sk-sped__scene[data-s="1"]')!, words = Array.from(row.childNodes).filter((n) => n.nodeType === 3).pop()!;
    words.nodeValue = (words.nodeValue || '').replace('Come here.', 'Come here, Ken.');
    fireEvent.input(screen.getByRole('textbox', { name: 'Script' }));
    expect(onChange).toHaveBeenLastCalledWith(SCRIPT.replace('Come here.', 'Come here, Ken.'));
  });

  it('a delete beside a told line steps over it and leaves it', () => {
    const onChange = vi.fn();
    render(<ScreenplayEditor plain value={'## A\n' + TOLD + '\nRain.'} onChange={onChange} />);
    const page = screen.getByRole('textbox', { name: 'Script' }), at = ('## A\n' + TOLD + '\n').length;
    const e = input(page, at, 'deleteContentBackward');
    expect(e.defaultPrevented).toBe(true);
    expect(onChange).not.toHaveBeenCalled();
    expect(pageText(page)).toBe('## A\n' + TOLD + '\nRain.');
  });

  it('Enter after a lone INT./EXT. line makes it a heading that opens a new scene, and says so', () => {
    const onChange = vi.fn();
    render(<ScreenplayEditor plain value={'## A\n\nRain.\n\nEXT. ROOF'} onChange={onChange} />);
    const page = screen.getByRole('textbox', { name: 'Script' });
    input(page, '## A\n\nRain.\n\nEXT. ROOF'.length, 'insertParagraph');
    expect(onChange).toHaveBeenLastCalledWith('## A\n\nRain.\n\n## EXT. ROOF');
    expect(page.querySelectorAll('.sk-sped__scene')).toHaveLength(2);
    expect(screen.getByText('New scene').getAttribute('aria-live')).toBe('polite');
  });

  it('a paste with a lone INT./EXT. line opens a scene, and a told line in it is dropped', () => {
    const onChange = vi.fn();
    render(<ScreenplayEditor plain value={'## A\n\nRain.'} onChange={onChange} />);
    const page = screen.getByRole('textbox', { name: 'Script' });
    input(page, '## A\n\nRain.'.length, 'insertFromPaste', '\n\nEXT. ROOF\n' + TOLD + '\n\nWind.');
    expect(onChange).toHaveBeenLastCalledWith('## A\n\nRain.\n\n## EXT. ROOF\n\nWind.');
  });

  it('Backspace at the start of a scene’s heading moves to the end of the scene above; it doesn’t join them', () => {
    const onChange = vi.fn();
    render(<ScreenplayEditor plain value={'## A\n\nRain.\n\n## B'} onChange={onChange} />);
    const page = screen.getByRole('textbox', { name: 'Script' });
    input(page, '## A\n\nRain.\n'.length, 'deleteContentBackward');
    expect(onChange).not.toHaveBeenCalled();
    expect(page.querySelectorAll('.sk-sped__scene')).toHaveLength(2);
  });

  it('undo and redo are the editor’s own: one step per edit', () => {
    const onChange = vi.fn();
    render(<ScreenplayEditor plain value={'## A\n\nRain.'} onChange={onChange} />);
    const page = screen.getByRole('textbox', { name: 'Script' });
    input(page, '## A\n\nRain.'.length, 'insertFromPaste', ' Wind.');
    expect(onChange).toHaveBeenLastCalledWith('## A\n\nRain. Wind.');
    fireEvent.keyDown(page, { key: 'z', metaKey: true });
    expect(onChange).toHaveBeenLastCalledWith('## A\n\nRain.');
    fireEvent.keyDown(page, { key: 'z', metaKey: true, shiftKey: true });
    expect(onChange).toHaveBeenLastCalledWith('## A\n\nRain. Wind.');
  });

  it('a cut leaves the told line in place and out of the words it carries, and the paste of them keeps their ids', () => {
    const onChange = vi.fn();
    const value = '## A\n\n@[Ken:c-ken-2] waits.\n' + TOLD + '\nRain.\n\nEnd.';
    render(<ScreenplayEditor plain value={value} mentions={{ cast }} onChange={onChange} />);
    const page = screen.getByRole('textbox', { name: 'Script' }), text = pageText(page), sel = window.getSelection()!;
    const from = pagePoint(page, text.indexOf('@Ken')), to = pagePoint(page, text.indexOf('Rain.') + 5), r = document.createRange();
    r.setStart(from.node, from.off);
    r.setEnd(to.node, to.off);
    sel.removeAllRanges();
    sel.addRange(r);
    const data = new Map<string, string>();
    fireEvent.cut(page, { clipboardData: { setData: (k: string, v: string) => data.set(k, v) } });
    expect(data.get('text/plain')).toBe('@Ken waits.\nRain.');
    expect(onChange).toHaveBeenLastCalledWith('## A\n\n' + TOLD + '\n\nEnd.');
    input(page, pageText(page).indexOf('End.'), 'insertFromPaste', '@Ken waits.\nRain.');
    expect(onChange).toHaveBeenLastCalledWith('## A\n\n' + TOLD + '\n\n@[Ken:c-ken-2] waits.\nRain.End.');
  });

  it('marks a name the cast doesn’t have with a note', () => {
    render(<ScreenplayEditor plain value={'## HALL\n\n@Kenji waits.'} mentions={{ cast }} />);
    expect(screen.getByText('Kenji isn’t one of the characters, so it stays plain words. Pick from the @ list to name someone.')).toBeTruthy();
  });

  it('showKeys puts the plain text’s rules under the script', () => {
    const { rerender } = render(<ScreenplayEditor plain value={SCRIPT} />);
    expect(document.querySelector('.sk-sped__keys')).toBeNull();
    rerender(<ScreenplayEditor plain showKeys value={SCRIPT} />);
    expect(document.querySelector('.sk-sped__keys')!.textContent).toContain('## starts a scene');
  });
});

describe('ScreenplayEditor showKeys on the page', () => {
  it('says what Enter starts after the block being written', () => {
    render(<ScreenplayEditor showKeys value={'## INT. HALL\n\n@Kiko:\nWait.'} />);
    expect(document.querySelector('.sk-sped__keys')!.textContent).toContain('Enter: Action');
    fireEvent.focus(screen.getByRole('textbox', { name: 'Character' }));
    expect(document.querySelector('.sk-sped__keys')!.textContent).toContain('Enter: Dialogue');
  });
});
