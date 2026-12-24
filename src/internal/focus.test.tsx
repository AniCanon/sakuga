import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useRef, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useFocusScope } from './focus';

function Surface({ onClose, outside }: { onClose: () => void; outside?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const keys = useFocusScope(box, { open: true, onClose, outside, trap: !outside });
  return <div ref={box} data-testid="surface" onKeyDown={keys}><button type="button">Inside</button></div>;
}

function Page({ outside = true, keepFocus }: { outside?: boolean; keepFocus?: boolean }) {
  const [open, set] = useState(false);
  return (
    <div data-testid="around" tabIndex={-1}>
      <input aria-label="Words" />
      <button type="button" aria-expanded={open} onMouseDown={keepFocus ? (e) => e.preventDefault() : undefined} onClick={() => set(!open)}>Opener</button>
      {open && <Surface onClose={() => set(false)} outside={outside} />}
    </div>
  );
}

/* A press as Safari does it: the button is never focused, and focus goes to `lands`, what holds the button, or to nothing */
function pressSafari(el: HTMLElement, lands?: HTMLElement) {
  fireEvent.pointerDown(el);
  if (fireEvent.mouseDown(el)) act(() => { if (lands) lands.focus(); else (document.activeElement as HTMLElement | null)?.blur(); });
  fireEvent.pointerUp(el);
  fireEvent.mouseUp(el);
  fireEvent.click(el, { detail: 1 });
}

const opener = () => screen.getByRole('button', { name: 'Opener' });

describe('useFocusScope, where a press gives a button no focus (Safari)', () => {
  beforeEach(() => {
    vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue([{}] as unknown as DOMRectList);
    vi.spyOn(document, 'hasFocus').mockReturnValue(true);
  });
  afterEach(() => { cleanup(); vi.restoreAllMocks(); });

  it.each([true, false])('gives focus back to the button that opened it (closes on a press outside: %s)', (outside) => {
    render(<Page outside={outside} />);
    pressSafari(opener());
    expect(document.activeElement?.textContent).toBe('Inside');
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(screen.queryByTestId('surface')).toBeNull();
    expect(document.activeElement).toBe(opener());
  });

  it('a second press on that button closes it, and does not open it again', () => {
    render(<Page />);
    pressSafari(opener());
    pressSafari(opener());
    expect(screen.queryByTestId('surface')).toBeNull();
  });

  it('so does one where the press puts focus on what holds the button, as in a Dialog', () => {
    render(<Page />);
    const around = screen.getByTestId('around');
    pressSafari(opener(), around);
    pressSafari(opener(), around);
    expect(screen.queryByTestId('surface')).toBeNull();
    pressSafari(opener(), around);
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(document.activeElement).toBe(opener());
  });

  it('a button that leaves focus in a field gives it back to the field', () => {
    render(<Page keepFocus />);
    const words = screen.getByLabelText('Words');
    words.focus();
    pressSafari(opener());
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(document.activeElement).toBe(words);
  });

  it('opened by a key, focus goes back to what had it, not to an earlier press', () => {
    render(<Page />);
    pressSafari(opener());
    pressSafari(opener());
    const words = screen.getByLabelText('Words');
    words.focus();
    fireEvent.keyDown(words, { key: 'k' });
    fireEvent.click(opener());
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(document.activeElement).toBe(words);
  });
});
