import { readFileSync } from 'node:fs';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { EditorShell } from './EditorShell';

afterEach(cleanup);

/* jsdom has no container queries, so the one-column layout is checked as its CSS contract,
   and the DOM order it relies on (tool, centre, inspector) as rendered. */
const css = () => readFileSync('src/anicanonkit/EditorShell/EditorShell.css', 'utf8').replace(/\s+/g, ' ');
const compact = () => {
  const s = css();
  const at = s.indexOf('@container sk-editor (max-width:767px)');
  expect(at).toBeGreaterThan(-1);
  return s.slice(at);
};

describe('EditorShell, wide', () => {
  it('scrolls the tool panel and the inspector on their own, with no timeline under them', () => {
    const wide = css();
    for (const pane of ['tool', 'inspector']) {
      const rule = wide.match(new RegExp(`\\.sk-editor__${pane}\\{flex:none;[^}]*\\}`))?.[0] ?? '';
      expect(rule).toMatch(/overflow:hidden auto/);
      expect(rule).toMatch(/min-height:0/);
    }
  });
});

describe('EditorShell 1.7, compact', () => {
  it('is a size container, so a narrow shell inside a wide page collapses too', () => {
    expect(css()).toMatch(/\.sk-editor\{[^}]*container:sk-editor \/ inline-size/);
  });

  it('below 768 stacks the panes in one scrolling column and drops the resize handles', () => {
    const c = compact();
    expect(c).toMatch(/\.sk-editor__body\{[^}]*flex-direction:column[^}]*overflow-y:auto/);
    expect(c).toMatch(/\.sk-editor__grip\{display:none\}/);
    expect(c).toMatch(/\.sk-editor__tc\{display:none\}/);
  });

  it('lays a collapsed rail flat over the header, its views and tools hidden', () => {
    const c = compact();
    expect(c).toContain('.sk-prodnav.is-collapsed');
    expect(c).toMatch(/>:is\(\.sk-prodnav__rail,\.sk-prodnav__sep\)\{display:none\}/);
  });

  it('keeps the panes in reading order, tool, centre, inspector, the order the column shows them', () => {
    const { container } = render(
      <EditorShell>
        <span slot="tool">Tool</span>
        <span>Centre</span>
        <span slot="inspector">Inspector</span>
      </EditorShell>,
    );
    const body = container.querySelector('.sk-editor__body')!;
    const panes = [...body.children].filter((c) => !c.classList.contains('sk-editor__grip'));
    expect(panes.map((p) => p.className)).toEqual(['sk-editor__tool', 'sk-editor__center', 'sk-editor__inspector']);
  });
});
