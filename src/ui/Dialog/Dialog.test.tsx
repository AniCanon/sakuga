import { readFileSync } from 'node:fs';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Button } from '../Button/Button';
import { Dialog } from './Dialog';

beforeEach(() => {
  vi.useFakeTimers();
  /* jsdom lays nothing out: every control counts as shown, as it would on a page */
  vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue([{}] as unknown as DOMRectList);
  vi.spyOn(document, 'hasFocus').mockReturnValue(true);
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

function Plan({ body, footer = true }: { body?: ReactNode; footer?: boolean }) {
  const [open, set] = useState(false), close = () => set(false);
  return (
    <div style={{ position: 'relative' }}>
      <button type="button" onClick={() => set(true)}>Choose a video plan</button>
      <Dialog open={open} onClose={close} title="Choose a video plan" description="Plans differ in motion polish." footer={footer ? [<Button key="a" variant="ghost" onClick={close}>Cancel</Button>, <Button key="b" onClick={close}>Use Regular</Button>] : undefined}>
        {body}
      </Dialog>
    </div>
  );
}

function openIt() {
  const opener = screen.getByRole('button', { name: 'Choose a video plan' });
  opener.focus();
  fireEvent.click(opener);
  return opener;
}

describe('Dialog', () => {
  it('is a modal dialog named by its title and described by its description', () => {
    render(<Plan />);
    expect(screen.queryByRole('dialog')).toBeNull();
    openIt();
    const d = screen.getByRole('dialog', { name: 'Choose a video plan', description: 'Plans differ in motion polish.' });
    expect(d.getAttribute('aria-modal')).toBe('true');
    expect(screen.getByRole('heading', { level: 2, name: 'Choose a video plan' })).toBeTruthy();
  });

  it('a picture leads: the title is said and not drawn, Close is on the picture, and focus opens on the dialog', () => {
    const onClose = vi.fn();
    render(
      <Dialog open onClose={onClose} title="A quiet harbour" description="Three walks by the sea." media={<><img src="/harbour.jpg" alt="" /><img src="/logo.png" alt="" /></>}>
        <button type="button">Open</button>
      </Dialog>,
    );
    const d = screen.getByRole('dialog', { name: 'A quiet harbour', description: 'Three walks by the sea.' });
    expect(screen.queryByRole('heading', { name: 'A quiet harbour' })).toBeNull();
    expect(d.classList.contains('sk-dialog--media')).toBe(true);
    const body = d.querySelector('.sk-dialog__body')!;
    expect(body.firstElementChild?.querySelectorAll('img')).toHaveLength(2);
    // Outside what scrolls, so it stays as the picture scrolls away
    const close = screen.getByRole('button', { name: 'Close' });
    expect(body.contains(close)).toBe(false);
    expect(document.activeElement).toBe(d);
    fireEvent.click(close);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('takes its picture from slot="media", and keeps its head when there is none', () => {
    const { rerender } = render(<Dialog open title="A quiet harbour"><span slot="media"><img src="/harbour.jpg" alt="" /></span><p>Words</p></Dialog>);
    expect(document.querySelector('.sk-dialog__media img')).toBeTruthy();
    rerender(<Dialog open title="A quiet harbour"><p>Words</p></Dialog>);
    expect(document.querySelector('.sk-dialog__media')).toBeNull();
    expect(screen.getByRole('heading', { level: 2, name: 'A quiet harbour' })).toBeTruthy();
  });

  it('opens on the dialog itself, with no ring, when its body leads with no field', () => {
    render(<Plan body={<><button type="button" aria-pressed="false">Everyday</button><button type="button" aria-pressed="true">Festival</button></>} />);
    openIt();
    expect(document.activeElement).toBe(screen.getByRole('dialog'));
  });

  it('focus moves to the field a form leads with; a control before the field opens it on the dialog', () => {
    render(<Plan body={<label>Name <input defaultValue="Fire" /></label>} />);
    openIt();
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Name' }));
    cleanup();
    render(<Plan body={<><button type="button">Help</button><label>Name <input defaultValue="Fire" /></label></>} />);
    openIt();
    expect(document.activeElement).toBe(screen.getByRole('dialog'));
  });

  it('the surface itself takes focus by script, never by Tab, so a press on its words keeps focus inside and Escape still closes it', () => {
    render(<Plan body={<p>Plans differ.</p>} />);
    openIt();
    const d = screen.getByRole('dialog');
    expect(d.getAttribute('tabindex')).toBe('-1');
    d.focus();
    fireEvent.keyDown(d, { key: 'Escape' });
    act(() => { vi.advanceTimersByTime(600); });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('with only words in its body it opens on the dialog too, footer or not', () => {
    render(<Plan body={<p>Plan cards go here.</p>} />);
    openIt();
    expect(document.activeElement).toBe(screen.getByRole('dialog'));
    cleanup();
    render(<Plan body={<p>Plan cards go here.</p>} footer={false} />);
    openIt();
    expect(document.activeElement).toBe(screen.getByRole('dialog'));
  });

  it('Tab and Shift+Tab stay inside it', () => {
    render(<Plan body={<button type="button">Regular</button>} />);
    openIt();
    const close = screen.getByRole('button', { name: 'Close' }), last = screen.getByRole('button', { name: 'Use Regular' });
    last.focus();
    fireEvent.keyDown(last, { key: 'Tab' });
    expect(document.activeElement).toBe(close);
    fireEvent.keyDown(close, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(last);
  });

  it('Escape runs onClose, its exit plays on the scrim, and focus goes back to what opened it', () => {
    render(<Plan body={<button type="button">Regular</button>} />);
    const opener = openIt();
    fireEvent.keyDown(screen.getByRole('button', { name: 'Regular' }), { key: 'Escape' });
    const scrim = screen.getByRole('dialog').parentElement!;
    expect(scrim.className).toBe('sk-dialog-scrim is-leaving');
    expect(document.activeElement).toBe(opener);
    act(() => { vi.advanceTimersByTime(1000); });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('"Close" and a click on the scrim run onClose; a click inside does not', () => {
    const close = vi.fn();
    render(<Dialog open title="Plan" onClose={close}><p>Body</p></Dialog>);
    fireEvent.click(screen.getByText('Body'));
    expect(close).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('dialog').parentElement!);
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(close).toHaveBeenCalledTimes(2);
  });

  it('the footer is footer or children in slot="footer"; width sets --dialog-width, so it applies from 768 px up', () => {
    const { container } = render(<Dialog open title="Plan" width={520}><p>Body</p><span slot="footer"><button type="button">Done</button></span></Dialog>);
    expect(container.querySelector('.sk-dialog__foot')!.textContent).toBe('Done');
    expect(container.querySelector('.sk-dialog__body')!.textContent).toBe('Body');
    expect((screen.getByRole('dialog') as HTMLElement).style.getPropertyValue('--dialog-width')).toBe('520px');
    expect(screen.getByRole('dialog').getAttribute('aria-describedby')).toBeNull();
  });
});

describe('Dialog in a phone browser', () => {
  it('stays a centred dialog below 768 px, all corners round, inset from the edges inside the safe area, never a bottom sheet', () => {
    const css = readFileSync('src/ui/Dialog/Dialog.css', 'utf8');
    expect(css).toContain('@media (max-width:767px){.sk-dialog-scrim{align-items:center;box-sizing:border-box;padding:max(var(--dialog-phone-inset),env(safe-area-inset-top,0px))');
    expect(css).toContain('@media (max-width:767px){.sk-dialog{width:100%;max-width:var(--dialog-width);max-height:100%;border-radius:var(--dialog-radius);padding-bottom:0}}');
    expect(css).toContain('.sk-dialog__foot:empty{display:none}');
  });
  it('with the on-screen keyboard up, the scrim covers only what the keyboard leaves', () => {
    const vv = Object.assign(new EventTarget(), { height: 812, offsetTop: 0 });
    vi.stubGlobal('visualViewport', vv);
    render(<Plan body={<p>Plan cards</p>} />);
    openIt();
    const scrim = document.querySelector('.sk-dialog-scrim') as HTMLElement;
    expect(scrim.style.getPropertyValue('--dialog-viewport-height')).toBe('812px');
    act(() => { vv.height = 460; vv.offsetTop = 12; vv.dispatchEvent(new Event('resize')); });
    expect(scrim.style.getPropertyValue('--dialog-viewport-height')).toBe('460px');
    expect(scrim.style.getPropertyValue('--dialog-viewport-top')).toBe('12px');
    vi.unstubAllGlobals();
  });
  it('a body that has scrolled marks the dialog is-scrolled, so a hairline parts the head from it; back at the top it goes', () => {
    render(<Plan body={<p>Plan cards</p>} />);
    openIt();
    const body = document.querySelector('.sk-dialog__body') as HTMLElement, dialog = body.parentElement!;
    body.scrollTop = 40;
    fireEvent.scroll(body);
    expect(dialog.classList.contains('is-scrolled')).toBe(true);
    body.scrollTop = 0;
    fireEvent.scroll(body);
    expect(dialog.classList.contains('is-scrolled')).toBe(false);
  });
});

describe('Dialog with a scene', () => {
  it('is one dark window that draws its title, and keeps focus when its words change', () => {
    const onClose = vi.fn();
    const scene = <img src="scene.webp" alt="" />;
    const { rerender } = render(<Dialog open title="Full" description="Nothing was uploaded." scene={scene} onClose={onClose} footer={<button type="button">Make room</button>} />);
    const dialog = screen.getByRole('dialog', { name: 'Full' });
    expect(dialog.getAttribute('data-theme')).toBe('dark');
    expect(screen.getByRole('heading', { name: 'Full' })).toBeTruthy();
    expect(screen.queryByRole('img')).toBeNull();
    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledOnce();

    rerender(<Dialog open title="Added" scene={scene} onClose={onClose} />);
    expect(screen.getByRole('dialog', { name: 'Added' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Added' }).parentElement?.getAttribute('aria-live')).toBe('polite');
  });

  it('keeps what the scene holds out of reach of Tab', () => {
    render(<Dialog open title="Full" scene={<a href="/more">More</a>} />);
    expect(screen.getByRole('dialog').querySelector('a')?.closest('[inert]')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('brings the field it opens on into view, and starts a new step at its top', () => {
    const into = vi.fn();
    Element.prototype.scrollIntoView = into;
    vi.spyOn(document, 'hasFocus').mockReturnValue(true);
    vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue([{}] as unknown as DOMRectList);
    const scene = <img src="scene.webp" alt="" />;
    const { rerender } = render(<Dialog open title="Name it" scene={scene}><input aria-label="Name" /></Dialog>);
    expect(into).toHaveBeenCalledWith({ block: 'nearest' });
    const body = screen.getByRole('dialog').querySelector('.sk-dialog__body') as HTMLElement;
    body.scrollTop = 120;
    rerender(<Dialog open title="Name it" scene={scene}><p>Same step</p></Dialog>);
    expect(body.scrollTop).toBe(120);
    rerender(<Dialog open title="Added" scene={scene} />);
    expect(body.scrollTop).toBe(0);
    vi.restoreAllMocks();
    delete (Element.prototype as Partial<Element>).scrollIntoView;
  });

  it('takes focus back when a part of it removes the focused control by itself', async () => {
    vi.spyOn(document, 'hasFocus').mockReturnValue(true);
    let next = () => {};
    function Step() {
      const [done, setDone] = useState(false);
      next = () => setDone(true);
      return done ? <p>Done</p> : <button type="button">Pay</button>;
    }
    render(<Dialog open title="Pay" scene={<img src="scene.webp" alt="" />}><Step /></Dialog>);
    screen.getByRole('button', { name: 'Pay' }).focus();
    act(() => next());
    await vi.waitFor(() => expect(document.activeElement).toBe(screen.getByRole('dialog')));
    vi.restoreAllMocks();
  });

  it('starts a new step\'s buttons at their top too', () => {
    const scene = <img src="scene.webp" alt="" />, footer = <button type="button">Next</button>;
    const { rerender } = render(<Dialog open title="One" scene={scene} footer={footer} />);
    const foot = screen.getByRole('dialog').querySelector('.sk-dialog__foot') as HTMLElement;
    foot.scrollTop = 80;
    rerender(<Dialog open title="Two" scene={scene} footer={footer} />);
    expect(foot.scrollTop).toBe(0);
  });
});

