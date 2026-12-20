import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProgramBar, type ProgramBarProps } from './ProgramBar';

afterEach(cleanup);

const sections: ProgramBarProps['sections'] = [
  { label: '#1', start: 0, length: 110 },
  { label: '#2 The roof', start: 110, length: 160, state: 'partial' },
  { label: '#5 Red Line', start: 480, length: 180, state: 'missing' },
];

describe('ProgramBar', () => {
  it('is a group named The whole timeline by default, its total read as text, and nothing is focusable', () => {
    const { container } = render(<ProgramBar duration={400} planned={660} total="6:40 of 11:00" className="x" />);
    const g = screen.getByRole('group', { name: 'The whole timeline' });
    expect(g.className).toBe('sk-pbar x');
    expect(g.querySelector('.sk-pbar__total')!.textContent).toBe('6:40 of 11:00');
    expect(container.querySelectorAll('button, a, [tabindex]')).toHaveLength(0);
  });

  it('reads each scene with partly cut or not cut yet, its number on a chip that is not read, in planned proportion', () => {
    render(<ProgramBar duration={400} planned={660} sections={sections} label="Episode 3" />);
    const secs = [...screen.getByRole('group', { name: 'Episode 3' }).querySelectorAll('.sk-pbar__sec')] as HTMLElement[];
    expect(secs.map((s) => s.querySelector('.sk-sr')!.textContent)).toEqual(['#1', '#2 The roof, partly cut', '#5 Red Line, Not cut yet']);
    expect(secs.map((s) => s.querySelector('b')!.textContent)).toEqual(['1', '2', '3']);
    expect(secs.every((s) => s.querySelector('b')!.getAttribute('aria-hidden') === 'true')).toBe(true);
    expect(secs.map((s) => s.className)).toEqual(['sk-pbar__sec is-cut is-first', 'sk-pbar__sec is-partial', 'sk-pbar__sec is-missing is-last']);
    expect(secs[2].style.left).toContain(String(480 / 660));
  });

  it('a scene shows its still, and its own number when it has one; a scene not cut yet shows no picture', () => {
    const { container } = render(<ProgramBar duration={400} planned={660} sections={[
      { label: 'A', start: 0, length: 200, image: '/a.jpg', number: 23 },
      { label: 'B', start: 200, length: 460, image: '/b.jpg', state: 'missing' },
    ]} />);
    const secs = [...container.querySelectorAll('.sk-pbar__sec')] as HTMLElement[];
    expect(secs[0].style.backgroundImage).toContain('/a.jpg');
    expect(secs[1].style.backgroundImage).toBe('');
    expect(secs[0].querySelector('b')!.textContent).toBe('23');
  });

  it('reads the window, the playhead and the marks with done', () => {
    const { container } = render(<ProgramBar duration={400} planned={660} window={{ start: 140, length: 40 }} playhead={161} marks={[{ at: 96, label: '1', done: true }, { at: 402, label: '2' }]} />);
    expect(container.querySelector('.sk-pbar__window')!.textContent).toBe('Timeline shows 2:20 to 3:00');
    expect(container.querySelector('.sk-pbar__playhead')!.textContent).toBe('Playhead at 2:41');
    const marks = [...container.querySelectorAll('.sk-pbar__mark')];
    expect(marks.map((m) => m.textContent)).toEqual(['1, done', '2']);
    expect(marks[0].className).toBe('sk-pbar__mark is-done');
  });

  it('with no plan the duration is the whole bar', () => {
    const { container } = render(<ProgramBar duration={200} playhead={50} sections={[{ label: '#1', start: 0, length: 200 }]} />);
    expect((container.querySelector('.sk-pbar__playhead') as HTMLElement).style.left).toContain('0.25');
  });

  it('the readout starts with the scene the playhead is in, and at the end of the cut names the last cut scene', () => {
    const three: ProgramBarProps['sections'] = [
      { label: '#1', start: 0, length: 200 },
      { label: '#2', start: 200, length: 200 },
      { label: '#3', start: 400, length: 260, state: 'missing' },
    ];
    const { container, rerender } = render(<ProgramBar duration={400} planned={660} playhead={250} sections={three} total="6:40 of 11:00" />);
    expect(container.querySelector('.sk-pbar__total')!.textContent).toBe('#2 of 3 · 6:40 of 11:00');
    rerender(<ProgramBar duration={400} planned={660} playhead={400} sections={three} total="6:40 of 11:00" />);
    expect(container.querySelector('.sk-pbar__total em')!.textContent).toBe('#2 of 3');
  });

  it('draws nothing when it carries nothing the ruler does not: no sections, notes, time not cut yet or zoomed window', () => {
    expect(render(<ProgramBar duration={200} playhead={50} />).container.firstChild).toBeNull();
    expect(render(<ProgramBar duration={200} planned={200} window={{ start: 0, length: 200 }} />).container.firstChild).toBeNull();
    expect(render(<ProgramBar duration={200} planned={300} />).container.firstChild).not.toBeNull();
    expect(render(<ProgramBar duration={200} window={{ start: 0, length: 50 }} />).container.firstChild).not.toBeNull();
    expect(render(<ProgramBar duration={200} marks={[{ at: 10, label: '1' }]} />).container.firstChild).not.toBeNull();
  });
});

describe('ProgramBar with onSeek', () => {
  it('a press on the bar seeks a frame at a time, never past what is cut, and the playhead is a slider named Seek', () => {
    const seek = vi.fn();
    const { container } = render(<ProgramBar duration={400} planned={660} playhead={100} onSeek={seek} />);
    const track = container.querySelector<HTMLElement>('.sk-pbar__track')!;
    vi.spyOn(track, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 660, height: 8, right: 660, bottom: 8, x: 0, y: 0, toJSON: () => ({}) });
    /* jsdom's fireEvent.pointerDown carries no position: a MouseEvent of that type does */
    fireEvent(track, Object.assign(new MouseEvent('pointerdown', { bubbles: true, clientX: 600, button: 0 }), { pointerId: 1 }));
    expect(seek).toHaveBeenLastCalledWith(400);
    const slider = screen.getByRole('slider', { name: 'Seek' });
    expect(slider.getAttribute('aria-valuetext')).toBe('Playhead at 1:40');
    fireEvent.keyDown(slider, { key: 'ArrowRight', shiftKey: true });
    expect(seek).toHaveBeenLastCalledWith(110);
  });
});

describe('ProgramBar scrubbing and stepping by scene', () => {
  const at = (el: HTMLElement, type: string, clientX: number) =>
    fireEvent(el, Object.assign(new MouseEvent(type, { bubbles: true, clientX, button: 0 }), { pointerId: 1 }));
  const box = (el: HTMLElement) => vi.spyOn(el, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 660, height: 40, right: 660, bottom: 40, x: 0, y: 0, toJSON: () => ({}) });
  const scenes: ProgramBarProps['sections'] = [
    { label: '#1', start: 0, length: 100 },
    { label: '#2', start: 100, length: 200 },
    { label: '#3', start: 300, length: 100 },
  ];

  it('dragging the playhead scrubs: every move while pressed seeks, and pointing at a scene shows its card', () => {
    const seek = vi.fn();
    const { container } = render(<ProgramBar duration={400} planned={660} playhead={0} sections={scenes} onSeek={seek} />);
    const track = container.querySelector<HTMLElement>('.sk-pbar__track')!;
    box(track);
    at(track, 'pointerdown', 50);
    at(track, 'pointermove', 150);
    at(track, 'pointermove', 250);
    expect(seek.mock.calls.map((c) => c[0])).toEqual([50, 150, 250]);
    expect(container.querySelector('.sk-pbar__tip b')!.textContent).toBe('#2');
    at(track, 'pointerup', 250);
    at(track, 'pointermove', 320);
    expect(seek).toHaveBeenCalledTimes(3);
    expect(container.querySelector('.sk-pbar__tip b')!.textContent).toBe('#3');
  });

  it('Page Up goes to the next scene, Page Down back to the start of this one or, near it, the one before', () => {
    const seek = vi.fn();
    const { rerender } = render(<ProgramBar duration={400} planned={660} playhead={150} sections={scenes} onSeek={seek} />);
    const slider = () => screen.getByRole('slider', { name: 'Seek' });
    fireEvent.keyDown(slider(), { key: 'PageUp' });
    expect(seek).toHaveBeenLastCalledWith(300);
    fireEvent.keyDown(slider(), { key: 'PageDown' });
    expect(seek).toHaveBeenLastCalledWith(100);
    rerender(<ProgramBar duration={400} planned={660} playhead={100.2} sections={scenes} onSeek={seek} />);
    fireEvent.keyDown(slider(), { key: 'PageDown' });
    expect(seek).toHaveBeenLastCalledWith(0);
    rerender(<ProgramBar duration={400} planned={660} playhead={350} sections={scenes} onSeek={seek} />);
    fireEvent.keyDown(slider(), { key: 'PageUp' });
    expect(seek).toHaveBeenLastCalledWith(400);
  });
});
