import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { plainKind, readPlain, writePlain } from './plain';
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
const toPlain = (md: string) => { const p = readPlain(md); return writePlain(p.scenes, p.ids, cast); };

describe('ScreenplayEditor plain, the text', () => {
  it('comes back word for word: every kind of block, each name’s ids in order, two people with one name apart, the told line', () => {
    expect(toPlain(SCRIPT)).toBe(SCRIPT);
  });

  it('shows cast as @Name, keeps the told line out of the words, and cuts a scene around it', () => {
    const p = readPlain(SCRIPT);
    expect(p.scenes).toHaveLength(2);
    expect(p.scenes[1].segs.map((g) => g.told ?? g.text)).toEqual([
      '## INT. RED LINE · SÉ STATION · NIGHT', TOLD, 'The last train is late. @Ken waits with @Ken.\n\n@Kiko:\n(quiet)\nCome here.\n\nCUT TO:',
    ]);
    expect(p.ids).toEqual({ Ken: ['c-ken', 'c-ken', 'c-ken-2'], Kiko: ['c-kiko'] });
  });

  it('a new @Name takes the first of the cast by that name; one the cast doesn’t have stays plain words', () => {
    expect(writePlain([{ segs: [{ text: '## HALL\n\n@Kiko and @Kenji wait.' }] }], {}, cast)).toBe('## HALL\n\n@[Kiko:c-kiko] and @Kenji wait.');
  });

  it('drops only what the page drops: space at a scene’s ends and empty scenes', () => {
    expect(toPlain('## A\n\nRain.  \n\n\n## B\n\n')).toBe('## A\n\nRain.\n\n## B');
  });

  it('reads a line’s kind as the parser does', () => {
    const text = '## INT. HALL\n\nRain.\n\n@Kiko:\n(quiet)\nWait.\n\nCUT TO:';
    expect(plainKind(text, 3)).toBe('slug');
    expect(plainKind(text, text.indexOf('Rain'))).toBe('action');
    expect(plainKind(text, text.indexOf('@Kiko'))).toBe('cue');
    expect(plainKind(text, text.indexOf('(quiet)'))).toBe('paren');
    expect(plainKind(text, text.indexOf('Wait.'))).toBe('dialogue');
    expect(plainKind(text, text.indexOf('CUT TO'))).toBe('transition');
  });
});

describe('ScreenplayEditor plain, on the page', () => {
  it('is a scene to a row, each a region and a textbox named Scene n, the told line a locked row in its words', () => {
    render(<ScreenplayEditor plain value={SCRIPT} mentions={{ cast }} toldLabel={(raw) => (raw.includes('cut-between') ? 'Cut between scene 1 and 2' : 'Told')} />);
    expect(screen.getAllByRole('region').map((r) => r.getAttribute('aria-label'))).toEqual(['Scene 1', 'Scene 2']);
    expect(screen.getAllByRole('textbox', { name: 'Scene 2' })).toHaveLength(2);
    expect(screen.getByText('Cut between scene 1 and 2').closest('[role="textbox"]')).toBeNull();
    const group = screen.getByRole('group', { name: 'Script' });
    expect(document.getElementById(group.getAttribute('aria-describedby')!)!.textContent).toContain('## starts a scene');
  });

  it('typing gives the whole script back with the ids it had and the told line where it was', () => {
    const onChange = vi.fn();
    render(<ScreenplayEditor plain value={SCRIPT} mentions={{ cast }} onChange={onChange} />);
    const words = screen.getAllByRole('textbox', { name: 'Scene 2' })[1];
    words.textContent = (words.textContent || '').replace('Come here.', 'Come here, Ken.');
    fireEvent.input(words);
    expect(onChange).toHaveBeenLastCalledWith(SCRIPT.replace('Come here.', 'Come here, Ken.'));
  });

  it('marks a name the cast doesn’t have with a note beside its scene', () => {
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
