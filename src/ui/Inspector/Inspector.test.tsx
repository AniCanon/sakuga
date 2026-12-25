import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Sakuga } from '../Sakuga';
import { Inspector } from './Inspector';
import { InspectorActions, InspectorAlign, InspectorChoice } from './InspectorChoice';
import { InspectorField, InspectorSlider, InspectorText } from './InspectorField';
import { InspectorItem, InspectorNote } from './InspectorItem';
import { InspectorPicker } from './InspectorPicker';
import { InspectorLink, InspectorRow, InspectorSection } from './InspectorSection';

beforeEach(() => vi.stubGlobal('PointerEvent', class extends MouseEvent {
  pointerId: number;
  constructor(type: string, init: PointerEventInit = {}) { super(type, init); this.pointerId = init.pointerId ?? 1; }
}));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

function Number({ start = 10, log, ...rest }: { start?: number; log?: (n: number) => void; onChangeEnd?: (n: number) => void; step?: number; unit?: string }) {
  const [x, setX] = useState(start);
  return <InspectorField label="X position" prefix="X" unit="%" min={0} max={100} value={x} onChange={(n) => { setX(n); log?.(n); }} {...rest} />;
}
const input = () => screen.getByRole('spinbutton', { name: 'X position' }) as HTMLInputElement;
const letter = (c: HTMLElement) => c.querySelector('.sk-insp__letter') as HTMLElement;
const type = (el: HTMLInputElement, text: string) => { el.focus(); el.value = text; };
const moveTo = (x: number, more: MouseEventInit = {}) => act(() => { window.dispatchEvent(new PointerEvent('pointermove', { clientX: x, pointerId: 1, ...more })); });
const letGo = (x: number) => act(() => { window.dispatchEvent(new PointerEvent('pointerup', { clientX: x, pointerId: 1 })); });

describe('a number in the side panel', () => {
  it('moves a step a pixel as its letter is dragged, and stops at its least and its most', () => {
    const { container } = render(<Number />);
    fireEvent.pointerDown(letter(container), { clientX: 100, pointerId: 1 });
    moveTo(125);
    expect(input().value).toBe('35%');
    expect(container.querySelector('.sk-insp__field.is-drag')).toBeTruthy();
    moveTo(900);
    expect(input().value).toBe('100%');
    moveTo(-900);
    expect(input().value).toBe('0%');
    letGo(-900);
    expect(container.querySelector('.is-drag')).toBeNull();
  });

  it('moves ten steps a pixel with Shift', () => {
    const { container } = render(<Number />);
    fireEvent.pointerDown(letter(container), { clientX: 100, pointerId: 1 });
    moveTo(106, { shiftKey: true });
    expect(input().value).toBe('70%');
    letGo(106);
  });

  it('goes back on Escape during a drag, and the rest of that drag does nothing', () => {
    const outer = vi.fn();
    const { container } = render(<div onKeyDown={outer}><Number /></div>);
    fireEvent.pointerDown(letter(container), { clientX: 100, pointerId: 1 });
    moveTo(125);
    fireEvent.keyDown(input(), { key: 'Escape' });
    expect(input().value).toBe('10%');
    expect(outer).not.toHaveBeenCalled();
    moveTo(160);
    letGo(160);
    expect(input().value).toBe('10%');
  });

  it('keeps what was typed on Enter and on leaving the field, inside its range, and puts back what is not a number', () => {
    render(<Number />);
    type(input(), '44');
    fireEvent.keyDown(input(), { key: 'Enter' });
    expect(input().value).toBe('44%');
    type(input(), '400');
    fireEvent.blur(input());
    expect(input().value).toBe('100%');
    type(input(), 'abc');
    fireEvent.blur(input());
    expect(input().value).toBe('100%');
  });

  it('shows its number again when the page turns down what was typed', () => {
    const change = vi.fn();
    render(<InspectorField label="Tilt" value={10} unit="%" onChange={change} />);
    const field = screen.getByRole('spinbutton') as HTMLInputElement;
    type(field, '24');
    fireEvent.blur(field);
    expect(change).toHaveBeenCalledWith(24);
    expect(field.value).toBe('10%');
  });

  it('puts back what was typed on Escape, which then leaves the panel around it open', () => {
    const outer = vi.fn();
    render(<div onKeyDown={outer}><Number /></div>);
    type(input(), '44');
    fireEvent.keyDown(input(), { key: 'Escape' });
    expect(input().value).toBe('10%');
    expect(outer).not.toHaveBeenCalled();
    fireEvent.keyDown(input(), { key: 'Escape' });
    expect(outer).toHaveBeenCalledOnce();
  });

  it('steps with Up and Down, ten at a time with Shift, and hands over what was typed before it steps', () => {
    render(<Number />);
    fireEvent.keyDown(input(), { key: 'ArrowUp' });
    expect(input().value).toBe('11%');
    fireEvent.keyDown(input(), { key: 'ArrowDown', shiftKey: true });
    expect(input().value).toBe('1%');
    type(input(), '50');
    fireEvent.keyDown(input(), { key: 'ArrowUp' });
    expect(input().value).toBe('50%');
  });

  it('reads and writes decimals with a comma in Portuguese', () => {
    const log = vi.fn();
    render(<Sakuga icons="/icons.svg" locale="pt-BR"><Number start={1.5} step={0.5} log={log} /></Sakuga>);
    expect(input().value).toBe('1,5%');
    type(input(), '2,5');
    fireEvent.keyDown(input(), { key: 'Enter' });
    expect(log).toHaveBeenLastCalledWith(2.5);
    expect(input().value).toBe('2,5%');
  });

  it('a negative number keeps its sign when typed over', () => {
    const log = vi.fn();
    render(<InspectorField label="X position" value={-3} onChange={log} />);
    expect(input().value).toBe('−3');
    type(input(), '−12');
    fireEvent.keyDown(input(), { key: 'Enter' });
    expect(log).toHaveBeenCalledWith(-12);
  });

  it('is said with its unit, its least and its most', () => {
    render(<Number />);
    const el = input();
    expect([el.getAttribute('aria-valuenow'), el.getAttribute('aria-valuetext'), el.getAttribute('aria-valuemin'), el.getAttribute('aria-valuemax')]).toEqual(['10', '10%', '0', '100']);
  });

  it('words in a field are handed over on Enter and on leaving it', () => {
    const log = vi.fn();
    render(<InspectorField label="Name" value="The window" onChange={log} />);
    const el = screen.getByRole('textbox', { name: 'Name' }) as HTMLInputElement;
    type(el, 'The door');
    fireEvent.blur(el);
    expect(log).toHaveBeenCalledWith('The door');
  });

  it('a slider and its number are one value', () => {
    const log = vi.fn();
    render(<InspectorSlider label="Border" value={6} unit=" px" min={0} max={24} onChange={log} />);
    expect(screen.getByRole('slider', { name: 'Border' }).getAttribute('aria-valuetext')).toBe('6 px');
    fireEvent.keyDown(screen.getByRole('slider', { name: 'Border' }), { key: 'End' });
    expect(log).toHaveBeenLastCalledWith(24);
    fireEvent.keyDown(screen.getByRole('spinbutton', { name: 'Border' }), { key: 'ArrowUp' });
    expect(log).toHaveBeenLastCalledWith(7);
  });

  it('the slider steps in its own units from the keyboard, however short its range', () => {
    const log = vi.fn();
    render(<InspectorSlider label="Border" value={6} unit=" px" min={0} max={24} onChange={log} />);
    const slider = screen.getByRole('slider', { name: 'Border' });
    fireEvent.keyDown(slider, { key: 'ArrowRight' });
    expect(log).toHaveBeenLastCalledWith(7);
    fireEvent.keyDown(slider, { key: 'ArrowLeft' });
    expect(log).toHaveBeenLastCalledWith(5);
    expect([slider.getAttribute('aria-valuenow'), slider.getAttribute('aria-valuemax')]).toEqual(['6', '24']);
  });
});

describe('the end of a change, to save it once', () => {
  it('a drag ends once, with its last number', () => {
    const end = vi.fn();
    const { container } = render(<Number onChangeEnd={end} />);
    fireEvent.pointerDown(letter(container), { clientX: 100, pointerId: 1 });
    moveTo(110);
    moveTo(125);
    expect(end).not.toHaveBeenCalled();
    letGo(125);
    expect(end.mock.calls).toEqual([[35]]);
  });

  it('a drag put back with Escape ends with nothing to save', () => {
    const end = vi.fn();
    const { container } = render(<Number onChangeEnd={end} />);
    fireEvent.pointerDown(letter(container), { clientX: 100, pointerId: 1 });
    moveTo(125);
    fireEvent.keyDown(input(), { key: 'Escape' });
    letGo(125);
    expect(end).not.toHaveBeenCalled();
  });

  it('a held arrow ends when it is released, and a typed number when it is kept', () => {
    const end = vi.fn();
    render(<Number onChangeEnd={end} />);
    fireEvent.keyDown(input(), { key: 'ArrowUp' });
    fireEvent.keyDown(input(), { key: 'ArrowUp' });
    expect(end).not.toHaveBeenCalled();
    fireEvent.keyUp(input(), { key: 'ArrowUp' });
    expect(end.mock.calls).toEqual([[12]]);
    type(input(), '44');
    fireEvent.keyDown(input(), { key: 'Enter' });
    expect(end).toHaveBeenLastCalledWith(44);
    expect(end).toHaveBeenCalledTimes(2);
  });

  it('a slider ends as its number does, by key and by drag', () => {
    const end = vi.fn();
    function Border() {
      const [v, set] = useState(6);
      return <InspectorSlider label="Border" value={v} max={24} onChange={set} onChangeEnd={end} />;
    }
    render(<Border />);
    const slider = screen.getByRole('slider', { name: 'Border' });
    fireEvent.keyDown(slider, { key: 'ArrowRight' });
    fireEvent.keyDown(slider, { key: 'ArrowRight' });
    fireEvent.keyUp(slider, { key: 'ArrowRight' });
    expect(end.mock.calls).toEqual([[8]]);
    slider.getBoundingClientRect = () => ({ left: 0, width: 240, right: 240, top: 0, bottom: 4, height: 4, x: 0, y: 0, toJSON: () => null });
    fireEvent.pointerDown(slider, { clientX: 80, pointerId: 1 });
    fireEvent.pointerMove(slider, { clientX: 100, pointerId: 1 });
    fireEvent.pointerMove(slider, { clientX: 120, pointerId: 1 });
    fireEvent.pointerUp(slider, { clientX: 120, pointerId: 1 });
    expect(end).toHaveBeenLastCalledWith(12);
    expect(end).toHaveBeenCalledTimes(2);
  });

  it('a text box ends when it is left, if its words changed', () => {
    const end = vi.fn();
    function Words() {
      const [v, set] = useState('Why');
      return <InspectorText label="Text" value={v} onChange={set} onChangeEnd={end} />;
    }
    render(<Words />);
    const box = screen.getByRole('textbox', { name: 'Text' });
    fireEvent.focus(box);
    fireEvent.blur(box);
    expect(end).not.toHaveBeenCalled();
    fireEvent.focus(box);
    fireEvent.change(box, { target: { value: 'Why not' } });
    fireEvent.blur(box);
    expect(end.mock.calls).toEqual([['Why not']]);
  });
});

describe('a choice in the side panel', () => {
  function Mood() {
    const [open, setOpen] = useState(false);
    return (
      <Inspector label="Panel 5.3">
        <InspectorSection title="Direction">
          <InspectorRow label="Mood" value="Melancholic" open={open} onClick={() => setOpen(!open)}>
            <span slot="picker">
              <InspectorPicker title="Mood" open={open} onClose={() => setOpen(false)}>
                <button type="button">Tense</button>
                <button type="button" aria-pressed="true">Melancholic</button>
              </InspectorPicker>
            </span>
          </InspectorRow>
        </InspectorSection>
      </Inspector>
    );
  }
  const row = () => screen.getByRole('button', { name: 'Mood Melancholic' });

  it('is a button read as its name and value, and opens a dialog of the same name', () => {
    const focused = vi.spyOn(document, 'hasFocus').mockReturnValue(true);
    render(<Mood />);
    expect(row().getAttribute('aria-expanded')).toBe('false');
    row().focus();
    fireEvent.click(row());
    const box = screen.getByRole('dialog', { name: 'Mood' });
    expect(row().getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(within(box).getByRole('button', { name: 'Melancholic' }));
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(row().getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(row());
    focused.mockRestore();
  });

  it('a press outside closes it; the row it belongs to toggles it', () => {
    render(<Mood />);
    fireEvent.click(row());
    fireEvent.pointerDown(document.body);
    expect(row().getAttribute('aria-expanded')).toBe('false');
  });

  it('the … menu has no title bar and keeps its name', () => {
    render(<Inspector label="Page 5"><InspectorPicker title="Page" bare narrow onClose={() => {}}><button type="button">Delete</button></InspectorPicker></Inspector>);
    const box = screen.getByRole('dialog', { name: 'Page' });
    expect(within(box).queryByRole('heading')).toBeNull();
    expect(within(box).queryByRole('button', { name: 'Close' })).toBeNull();
  });

  it('an off choice keeps its place and says why', () => {
    const run = vi.fn();
    render(<InspectorRow label="Mood" value="Tense" disabled reason="Wait until the video is ready" onClick={run} />);
    const b = screen.getByRole('button', { name: /Mood Tense/ });
    expect(b.hasAttribute('disabled')).toBe(false);
    fireEvent.click(b);
    expect(run).not.toHaveBeenCalled();
    expect(document.getElementById(b.getAttribute('aria-describedby')!)!.textContent).toBe('Wait until the video is ready');
  });

  it('shapes are one radio group: the arrows choose, and the one in force says its name', () => {
    function Shape() {
      const [v, set] = useState('rect');
      return <InspectorChoice label="Shape" value={v} onChange={set} options={[{ value: 'rect', icon: 'shape-rect', label: 'Rectangle' }, { value: 'free', icon: 'shape-free', label: 'Freeform' }]} />;
    }
    render(<Shape />);
    const rect = screen.getByRole('radio', { name: 'Rectangle' });
    expect(rect.textContent).toBe('Rectangle');
    expect(screen.getByRole('radio', { name: 'Freeform' }).textContent).toBe('');
    rect.focus();
    fireEvent.keyDown(rect, { key: 'ArrowRight' });
    const free = screen.getByRole('radio', { name: 'Freeform' });
    expect(free.getAttribute('aria-checked')).toBe('true');
    expect(document.activeElement).toBe(free);
  });
});

describe('a faded item', () => {
  it("can't be pressed, says so, and keeps its words for a screen reader", () => {
    const open = vi.fn();
    render(<InspectorItem number={1} title="The alarm" value="Panel 5.1 draws it" muted onClick={open} />);
    const row = screen.getByRole('group', { name: 'The alarm, Panel 5.1 draws it' });
    expect(row.getAttribute('aria-disabled')).toBe('true');
    expect(screen.queryByRole('button')).toBeNull();
    fireEvent.click(row);
    expect(open).not.toHaveBeenCalled();
  });
});

describe('the side panel', () => {
  it('names its sections, and keeps the way out and the foot outside what scrolls', () => {
    const gone = vi.fn();
    const { container } = render(
      <Inspector label="Panel 5.3" remove={{ label: 'Delete panel', onClick: gone }}>
        <InspectorSection title="Panel 5.3" lead note="Drawn" />
        <InspectorSection title="Dialogue" note="2"><span slot="link"><InspectorLink label="Script 5.3" onClick={() => {}} /></span></InspectorSection>
        <span slot="foot"><button type="button">Draw</button></span>
      </Inspector>,
    );
    expect(screen.getByRole('group', { name: 'Panel 5.3' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: 'Panel 5.3' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 3, name: 'Dialogue' })).toBeTruthy();
    expect(within(screen.getByRole('region', { name: 'Dialogue' })).getByRole('button', { name: 'Script 5.3' })).toBeTruthy();
    const body = container.querySelector('.sk-insp__body')!;
    for (const name of ['Delete panel', 'Draw']) expect(body.contains(screen.getByRole('button', { name }))).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: 'Delete panel' }));
    expect(gone).toHaveBeenCalledOnce();
  });

  it('actions, the six ways to line up, a thing it holds, and what went wrong', () => {
    const run = vi.fn(), align = vi.fn(), open = vi.fn();
    render(
      <>
        <InspectorActions label="Picture" items={[{ icon: 'edit', label: 'Edit', disabled: true, reason: 'Wait until the video is ready', onClick: run }, { icon: 'crop', label: 'Adjust', pressed: true, onClick: run }]} />
        <InspectorAlign label="Line up" onAlign={align} options={[{ value: 'left', label: 'Left' }, { value: 'center', label: 'Centre' }, { value: 'right', label: 'Right' }, { value: 'top', label: 'Top' }, { value: 'middle', label: 'Middle' }, { value: 'bottom', label: 'Bottom' }]} />
        <InspectorItem title="Dinah" value="Happy" selected={false} onClick={open} />
        <InspectorNote title="The video failed" text="Nothing was charged" />
      </>,
    );
    fireEvent.click(screen.getByRole('button', { name: /^Edit/ }));
    expect(run).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Adjust', pressed: true }));
    expect(run).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole('button', { name: 'Middle' }));
    expect(align).toHaveBeenCalledWith('middle');
    fireEvent.click(screen.getByRole('button', { name: 'Dinah, Happy', pressed: false }));
    expect(open).toHaveBeenCalledOnce();
    expect(document.querySelector('.sk-insp__said[role=status]')!.textContent).toBe('The video failedNothing was charged');
  });

  it('an action that opens or folds something says whether it is open, and one that does not says nothing of it', () => {
    function Kept() {
      const [all, setAll] = useState(false);
      return <InspectorActions label="Kept pages" items={[{ label: all ? 'Show fewer' : 'Show all', expanded: all, onClick: () => setAll((v) => !v) }, { label: 'Keep this page' }]} />;
    }
    render(<Kept />);
    fireEvent.click(screen.getByRole('button', { name: 'Show all', expanded: false }));
    expect(screen.getByRole('button', { name: 'Show fewer', expanded: true })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Keep this page' }).hasAttribute('aria-expanded')).toBe(false);
  });
});
