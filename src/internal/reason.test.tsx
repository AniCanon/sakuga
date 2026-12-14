import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Button } from '../ui/Button/Button';
import { IconButton } from '../ui/IconButton/IconButton';
import { PanelRow } from '../ui/PanelRow/PanelRow';

afterEach(() => { cleanup(); vi.useRealTimers(); });

const why = 'This panel’s picture can’t change while its clip is being made.';
const tip = (c: HTMLElement) => c.querySelector('.sk-hint--reason');

describe('a control that is off and says why', () => {
  const run = vi.fn();
  const controls = {
    Button: <Button disabled reason={why} onClick={run}>Draw it again</Button>,
    IconButton: <IconButton icon="play" label="Draw it again" disabled reason={why} onClick={run} />,
    PanelRow: <PanelRow icon="type" title="Draw it again" disabled reason={why} onClick={run} />,
  };
  Object.entries(controls).forEach(([name, control]) => it(`${name}: keeps its tab stop, reads the reason after its name, and a press shows it and runs nothing`, () => {
    run.mockClear();
    const { container } = render(control);
    const b = screen.getByRole('button', { name: /^Draw it again/ });
    expect(b.hasAttribute('disabled')).toBe(false);
    expect(b.getAttribute('aria-disabled')).toBe('true');
    expect(document.getElementById(b.getAttribute('aria-describedby')!)!.textContent).toBe(why);
    expect(tip(container)).toBeNull();
    fireEvent.click(b);
    expect(run).not.toHaveBeenCalled();
    expect(tip(container)!.textContent).toContain(why);
    fireEvent.pointerDown(document.body);
    expect(tip(container)).toBeNull();
  }));

  it('shows on hover after the delay, with an icon button’s name above it and no hint of its own beside it', () => {
    vi.useFakeTimers();
    const { container } = render(<IconButton icon="play" label="Play" hint disabled reason={why} />);
    fireEvent.pointerEnter(screen.getByRole('button'));
    act(() => { vi.advanceTimersByTime(400); });
    expect(container.querySelectorAll('.sk-hint')).toHaveLength(1);
    expect(tip(container)!.querySelector('b')!.textContent).toBe('Play');
  });

  it('Escape puts the reason away and nothing else: the dialog around it stays', () => {
    const close = vi.fn();
    const { container } = render(<div onKeyDown={(e) => { if (e.key === 'Escape') close(); }}><Button disabled reason={why}>Draw</Button></div>);
    const b = screen.getByRole('button');
    fireEvent.click(b);
    fireEvent.keyDown(b, { key: 'Escape' });
    expect(tip(container)).toBeNull();
    expect(close).not.toHaveBeenCalled();
    fireEvent.keyDown(b, { key: 'Escape' });
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('a link with a reason is a button that goes nowhere; without one, disabled leaves the tab order as before', () => {
    render(<><Button href="/x" disabled reason={why}>Read</Button><Button disabled>Plain</Button></>);
    expect(screen.queryByRole('link')).toBeNull();
    expect((screen.getByRole('button', { name: 'Plain' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('turned on again while its reason shows, it runs and the reason does not come back by itself', () => {
    const { container, rerender } = render(<Button disabled reason={why} onClick={run}>Draw</Button>);
    run.mockClear();
    fireEvent.click(screen.getByRole('button'));
    rerender(<Button onClick={run}>Draw</Button>);
    fireEvent.click(screen.getByRole('button'));
    expect(run).toHaveBeenCalledTimes(1);
    rerender(<Button disabled reason={why} onClick={run}>Draw</Button>);
    expect(tip(container)).toBeNull();
  });
});
