import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { MangaPage, type MangaFrame } from './MangaPage';

afterEach(cleanup);

const frames: MangaFrame[] = [
  { x: 4, y: 4, w: 92, h: 30, number: '6.1' },
  { x: 4, y: 36, w: 44, h: 28, number: '6.2', state: 'drawing' },
  { x: 52, y: 36, w: 44, h: 28, number: '6.3', state: 'waiting' },
  { x: 4, y: 66, w: 92, h: 30, number: '6.4', state: 'waiting', label: 'Queued' },
];

describe('MangaPage', () => {
  it('is one image named by label, at its trim, and not focusable', () => {
    const { container } = render(<MangaPage image="p.jpg" label="Page 3" alt="ignored" className="x" />);
    const page = screen.getByRole('img', { name: 'Page 3' });
    expect(page.className).toBe('sk-mpage x');
    expect([page.style.width, page.style.height]).toEqual(['120px', Math.round(120 * 2048 / 1448) + 'px']);
    expect(page.querySelector('img')!.getAttribute('alt')).toBe('');
    expect(container.querySelectorAll('button, a, [tabindex]')).toHaveLength(0);
  });

  it('is named by alt, then title, else "Page", followed by selected and how many frames are drawing or waiting', () => {
    const { rerender } = render(<MangaPage alt="The roof" selected />);
    expect(screen.getByRole('img', { name: 'The roof, selected' }).className).toBe('sk-mpage is-selected');
    rerender(<MangaPage frames={frames} />);
    expect(screen.getByRole('img', { name: 'Page, 1 frame drawing, 2 frames waiting' })).toBeTruthy();
    rerender(<MangaPage blank />);
    expect(screen.getByRole('img', { name: 'Page' }).className).toBe('sk-mpage is-blank');
  });

  it('a frame drawing or waiting says so inside it when the page is 96 wide or more; numbers print each frame\'s number', () => {
    const { container, rerender } = render(<MangaPage frames={frames} numbers width={120} />);
    const fs = [...container.querySelectorAll('.sk-mpage__frame')] as HTMLElement[];
    expect(fs.map((f) => f.className)).toEqual(['sk-mpage__frame', 'sk-mpage__frame is-drawing', 'sk-mpage__frame is-waiting', 'sk-mpage__frame is-waiting']);
    expect(fs.map((f) => f.textContent)).toEqual(['6.1', '6.2Drawing…', '6.3Waiting', '6.4Queued']);
    expect([fs[1].style.left, fs[1].style.top, fs[1].style.width, fs[1].style.height]).toEqual(['4%', '36%', '44%', '28%']);
    rerender(<MangaPage frames={frames} width={30} />);
    expect(container.querySelectorAll('.sk-mpage__frame small, .sk-mpage__frame b')).toHaveLength(0);
  });

  it('the mask and the selection are drawn, and the page\'s one name says them (maskLabel, selectionLabel)', () => {
    const { container, rerender } = render(<MangaPage mask={{ x: 1, y: 2, w: 3, h: 4 }} selection={{ x: 4, y: 36, w: 44, h: 28 }} ratio={1} width={100} />);
    const page = screen.getByRole('img', { name: 'Page, the area to redraw marked, an item selected' });
    expect(page.style.height).toBe('100px');
    expect(screen.getAllByRole('img')).toHaveLength(1);
    expect(screen.queryByRole('group')).toBeNull();
    expect(container.querySelector('.sk-mpage__mask')!.hasAttribute('aria-label')).toBe(false);
    expect(container.querySelectorAll('.sk-mpage__sel .sk-mpage__h')).toHaveLength(8);
    rerender(<MangaPage label="Page 4" selected mask={{ x: 1, y: 2, w: 3, h: 4 }} maskLabel="the sky to redraw" selection={{ x: 4, y: 36, w: 44, h: 28 }} selectionLabel="panel 4.2 selected" ratio={1} width={100} />);
    expect(screen.getByRole('img', { name: 'Page 4, selected, the sky to redraw, panel 4.2 selected' })).toBeTruthy();
  });

  it('with title or meta it sits in a figure captioned by them, where the action slot takes focus', () => {
    const { container } = render(
      <MangaPage image="p.jpg" title="3 · Bruce" meta="Lettered" align="end" className="x" width={96}>
        <span slot="action"><button type="button">Page menu</button></span>
      </MangaPage>,
    );
    const fig = container.firstElementChild as HTMLElement;
    expect(fig.tagName).toBe('FIGURE');
    expect(fig.className).toBe('sk-mpage-fig is-end x');
    expect(screen.getByRole('img', { name: '3 · Bruce' }).className).toBe('sk-mpage');
    const cap = fig.querySelector('figcaption') as HTMLElement;
    expect(cap.style.width).toBe('96px');
    expect(cap.textContent).toBe('3 · BruceLetteredPage menu');
    expect(screen.getByRole('figure')).toBe(fig);
    expect(screen.getByRole('button', { name: 'Page menu' }).closest('figcaption')).toBe(cap);
  });

  it('says a failed frame couldn\'t be drawn, inside it and with the page, and reads proposals and markers with its name', () => {
    const { getByRole, container } = render(
      <MangaPage
        width={240}
        label="Page 5"
        frames={[{ x: 0, y: 0, w: 100, h: 50, state: 'failed' }, { x: 0, y: 50, w: 100, h: 50 }]}
        proposal={[{ x: 0, y: 0, w: 50, h: 50, number: '1' }, { x: 50, y: 0, w: 50, h: 50, number: '2' }]}
        markers={[{ x: 20, y: 30, tone: 'motion', label: 'Panel 5.1 moves for 5 seconds', short: 'Moves · 5 s' }]}
      />,
    );
    const page = getByRole('img');
    expect(page.getAttribute('aria-label')).toBe('Page 5, 1 frame couldn’t be drawn, 2 proposed panels, Panel 5.1 moves for 5 seconds');
    const failed = container.querySelector('.sk-mpage__frame.is-failed')!;
    expect(failed.querySelector('small')!.textContent).toBe('Couldn’t draw');
    expect(container.querySelectorAll('.sk-mpage__prop b')).toHaveLength(2);
    const marker = container.querySelector('.sk-mpage__marker.is-motion')!;
    expect(marker.getAttribute('aria-hidden')).toBe('true');
    expect(marker.textContent).toBe('Moves · 5 s');
  });

  it('a marker takes its tone’s icon unless it names one: motion, clock for a moment, else warning', () => {
    const { container } = render(
      <MangaPage width={240} markers={[{ x: 1, y: 1, tone: 'motion', label: 'a' }, { x: 2, y: 2, tone: 'moment', label: 'b' }, { x: 3, y: 3, label: 'c' }, { x: 4, y: 4, tone: 'motion', icon: 'bolt', label: 'd' }]} />,
    );
    const icons = [...container.querySelectorAll('.sk-mpage__marker use')].map((u) => u.getAttribute('href')!.split('#')[1]);
    expect(icons).toEqual(['motion', 'clock', 'warning', 'bolt']);
  });

  it('lays a shaped frame out in its own box, outlined and its picture clipped to its corners', () => {
    const { container } = render(
      <MangaPage width={240} frames={[{ points: [{ x: 10, y: 10 }, { x: 60, y: 10 }, { x: 50, y: 40 }, { x: 10, y: 40 }], image: 'p.png', inset: true }]} />,
    );
    const frame = container.querySelector('.sk-mpage__frame') as HTMLElement;
    expect(frame.className).toBe('sk-mpage__frame is-poly is-inset has-image');
    expect([frame.style.left, frame.style.top, frame.style.width, frame.style.height]).toEqual(['10%', '10%', '50%', '30%']);
    expect(frame.querySelector('polygon')!.getAttribute('points')).toBe('0.00,0.00 100.00,0.00 80.00,100.00 0.00,100.00');
    expect((frame.querySelector('.sk-mpage__fpic') as HTMLElement).style.clipPath).toContain('polygon(');
  });
  it('laying out from a template draws the margins as a dashed box, pixel labels over the page and a tag under it, all read with the page', () => {
    const { container, rerender } = render(
      <MangaPage
        label="Page 5"
        width={240}
        className="x"
        margins={{ x: 9, y: 6.36 }}
        measures={[{ x: 4.5, y: 50, text: '130 px', label: 'Margin 130 px' }, { x: 50, y: 38.85, text: '51 px' }]}
        tag="Preview · Place, then people"
      />,
    );
    const guide = container.querySelector('.sk-mpage .sk-mpage__guide') as HTMLElement;
    expect([guide.style.left, guide.style.right, guide.style.top, guide.style.bottom]).toEqual(['9%', '9%', '6.36%', '6.36%']);
    const page = screen.getByRole('img', { name: 'Page 5, Margin 130 px, 51 px, Preview · Place, then people' });
    // The labels and the tag stand outside the page's clip, in a wrapper as wide as the page that takes the class
    const wrap = container.firstElementChild as HTMLElement;
    expect([wrap.className, wrap.style.width]).toEqual(['sk-mpage-tagged x', '240px']);
    expect(page.className).toBe('sk-mpage');
    const measures = [...wrap.querySelectorAll(':scope > .sk-mpage__measure')] as HTMLElement[];
    expect(measures.map((m) => [m.textContent, m.style.left, m.style.top, m.getAttribute('aria-hidden')])).toEqual([['130 px', '4.5%', '50%', 'true'], ['51 px', '50%', '38.85%', 'true']]);
    const tag = wrap.querySelector(':scope > .sk-mpage__tag') as HTMLElement;
    expect([tag.textContent, tag.getAttribute('aria-hidden')]).toEqual(['Preview · Place, then people', 'true']);
    rerender(<MangaPage label="Page 5" tag="Custom · gutters kept" title="5" />);
    const fig = container.firstElementChild as HTMLElement;
    expect(fig.tagName).toBe('FIGURE');
    expect(fig.firstElementChild!.className).toBe('sk-mpage-tagged');
    expect(screen.getByRole('img', { name: 'Page 5, Custom · gutters kept' })).toBeTruthy();
    rerender(<MangaPage label="Page 5" />);
    expect(container.querySelectorAll('.sk-mpage-tagged, .sk-mpage__guide, .sk-mpage__measure, .sk-mpage__tag')).toHaveLength(0);
  });
});

