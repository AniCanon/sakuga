import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ManuscriptSection } from './ManuscriptSection';

afterEach(cleanup);

describe('ManuscriptSection', () => {
  it('reads "#" and its number, the title as a level-3 heading, the prose and its word count; not focusable', () => {
    const { container } = render(<ManuscriptSection number={1} title="The roof" words={240}>After the fire, Toddy wires a second watch.</ManuscriptSection>);
    const s = container.firstElementChild!;
    expect(s.className).toBe('sk-msec');
    expect(s.getAttribute('aria-current')).toBeNull();
    expect(screen.getByRole('heading', { level: 3, name: 'The roof' }).className).toBe('');
    expect(s.textContent).toBe('#1The roofAfter the fire, Toddy wires a second watch.240 words');
    expect(s.querySelectorAll('[tabindex], button, a')).toHaveLength(0);
  });

  it('current is marked current; slug sets the title as a slugline', () => {
    const { container } = render(<ManuscriptSection number={4} title="INT. FLAT — NIGHT" slug current>His phone lights up.</ManuscriptSection>);
    expect(container.firstElementChild!.className).toBe('sk-msec is-current');
    expect(container.firstElementChild!.getAttribute('aria-current')).toBe('true');
    expect(screen.getByRole('heading', { level: 3 }).className).toBe('is-slug');
    expect(container.querySelector('.sk-msec__words')).toBeNull();
  });

  it('the margin follows the words in reading order; the overlay sits in the body', () => {
    const { container } = render(
      <ManuscriptSection number={2}>Words<span slot="margin"><i className="m" /></span><span slot="overlay"><i className="o" /></span></ManuscriptSection>,
    );
    expect(container.querySelector('.sk-msec')!.lastElementChild!.className).toBe('sk-msec__margin');
    expect(container.querySelector('.sk-msec__margin .m')).toBeTruthy();
    expect(container.querySelector('.sk-msec__body > .o')).toBeTruthy();
    expect(container.querySelector('h3')).toBeNull();
  });

  it('with says the scene happens at the same time as another, and how the two are told, under its heading', () => {
    const { container } = render(<ManuscriptSection number={5} title="Sé station" with={{ number: 4, title: "Toddy's bedroom", told: 'Cut between them' }}>Kiko steps out of the smoke.</ManuscriptSection>);
    expect(container.firstElementChild!.className).toBe('sk-msec is-with');
    expect(container.querySelector('.sk-msec__with')!.textContent).toBe("At the same time as #4 · Toddy's bedroom · Cut between them");
    expect(container.querySelector('.sk-msec__with svg')).toBeTruthy();
  });

  it('with onTold the told words are a button that opens the told menu, and a choice says how', () => {
    const onTold = vi.fn();
    render(<ManuscriptSection number={5} title="Sé station" with={{ number: 4, title: "Toddy's bedroom", told: 'Cut between them' }} onTold={onTold}>Kiko steps out of the smoke.</ManuscriptSection>);
    const button = screen.getByRole('button', { name: 'How the two are told: Cut between them' });
    expect(button.getAttribute('aria-haspopup')).toBe('menu');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('menu')).toBeNull();
    fireEvent.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    const menu = screen.getByRole('menu', { name: 'How the two are told: Cut between them' });
    expect([...menu.querySelectorAll('[role="menuitem"]')].map(item => item.textContent)).toEqual(['Cut between them', 'One after the other', 'Not at the same time']);
    fireEvent.click(screen.getByRole('menuitem', { name: 'One after the other' }));
    expect(onTold).toHaveBeenCalledWith('after');
  });

  it('with.how checks how the two are told now; Not at the same time stays an action', () => {
    const { rerender } = render(<ManuscriptSection number={5} title="Sé station" with={{ number: 4, title: "Toddy's bedroom", told: 'Cut between them', how: 'between' }} onTold={() => {}} toldOpen>Kiko.</ManuscriptSection>);
    expect(screen.getByRole('menuitemradio', { name: 'Cut between them' }).getAttribute('aria-checked')).toBe('true');
    expect(screen.getByRole('menuitemradio', { name: 'One after the other' }).getAttribute('aria-checked')).toBe('false');
    expect(screen.getByRole('menuitem', { name: 'Not at the same time' })).toBeTruthy();
    rerender(<ManuscriptSection number={5} title="Sé station" with={{ number: 4, title: "Toddy's bedroom", told: 'Cut between them' }} onTold={() => {}} toldOpen>Kiko.</ManuscriptSection>);
    expect(screen.queryAllByRole('menuitemradio')).toHaveLength(0);
  });

  it('the same-time line is not a paragraph, so the told menu never sits inside one', () => {
    render(<ManuscriptSection number={5} title="Sé station" with={{ number: 4, title: "Toddy's bedroom", told: 'Cut between them' }} onTold={() => {}} toldOpen>Kiko.</ManuscriptSection>);
    expect(document.querySelector('.sk-msec__with')!.tagName).toBe('DIV');
    expect(document.querySelector('.sk-msec__with [role="menu"]')!.closest('p')).toBeNull();
  });

  it('Not at the same time is set apart, and says apart', () => {
    const onTold = vi.fn();
    render(<ManuscriptSection number={5} title="Sé station" with={{ number: 4, title: "Toddy's bedroom", told: 'One after the other' }} onTold={onTold} toldOpen>Kiko.</ManuscriptSection>);
    fireEvent.click(screen.getByRole('menuitem', { name: 'Not at the same time' }));
    expect(onTold).toHaveBeenCalledWith('apart');
  });

  it('without onTold the told words stay words, and without told there is no button', () => {
    const { rerender } = render(<ManuscriptSection number={5} title="Sé station" with={{ number: 4, title: "Toddy's bedroom", told: 'Cut between them' }}>Kiko.</ManuscriptSection>);
    expect(screen.queryByRole('button')).toBeNull();
    rerender(<ManuscriptSection number={5} title="Sé station" with={{ number: 4, title: "Toddy's bedroom" }} onTold={() => {}}>Kiko.</ManuscriptSection>);
    expect(screen.queryByRole('button')).toBeNull();
    expect(document.querySelector('.sk-msec__with')!.textContent).toBe("At the same time as #4 · Toddy's bedroom");
  });

  describe('renamed in place', () => {
    const field = () => screen.queryByRole('textbox', { name: 'Section title' }) as HTMLInputElement | null;
    const open = () => {
      fireEvent.doubleClick(screen.getByRole('heading', { level: 3 }));
      act(() => { vi.runAllTimers(); });
      return field()!;
    };
    beforeEach(() => { vi.useFakeTimers(); });
    afterEach(() => { vi.useRealTimers(); });

    it('without onRename a double-click opens nothing', () => {
      render(<ManuscriptSection number={1} title="The roof">Words</ManuscriptSection>);
      fireEvent.doubleClick(screen.getByRole('heading', { level: 3 }));
      expect(field()).toBeNull();
    });

    it('a double-click makes the heading its own field, focused with its words selected', () => {
      render(<ManuscriptSection number={1} title="The roof" onRename={() => {}}>Words</ManuscriptSection>);
      const f = open();
      expect(screen.queryByRole('heading')).toBeNull();
      expect(document.activeElement).toBe(f);
      expect([f.selectionStart, f.selectionEnd]).toEqual([0, 8]);
    });

    it('Enter saves the trimmed name once, and leaving the field saves too', () => {
      const onRename = vi.fn();
      render(<ManuscriptSection number={1} title="The roof" onRename={onRename}>Words</ManuscriptSection>);
      let f = open();
      fireEvent.change(f, { target: { value: '  The harbour ' } });
      fireEvent.keyDown(f, { key: 'Enter' });
      fireEvent.blur(f);
      expect(onRename.mock.calls).toEqual([['The harbour']]);
      expect(field()).toBeNull();
      f = open();
      fireEvent.change(f, { target: { value: 'The quay' } });
      fireEvent.blur(f);
      expect(onRename.mock.calls).toEqual([['The harbour'], ['The quay']]);
    });

    it('Escape leaves the name, and neither a blank nor the same name is saved', () => {
      const onRename = vi.fn();
      render(<ManuscriptSection number={1} title="The roof" onRename={onRename}>Words</ManuscriptSection>);
      let f = open();
      fireEvent.change(f, { target: { value: 'Gone' } });
      fireEvent.keyDown(f, { key: 'Escape' });
      f = open();
      expect(f.value).toBe('The roof');
      fireEvent.change(f, { target: { value: '   ' } });
      fireEvent.keyDown(f, { key: 'Enter' });
      fireEvent.keyDown(open(), { key: 'Enter' });
      expect(onRename).not.toHaveBeenCalled();
    });

    it('renaming opens it from elsewhere, onRenaming says when it closes, and focus goes back to what had it', () => {
      const onRenaming = vi.fn();
      const page = (renaming: boolean) => <><button>More</button><ManuscriptSection number={1} title="The roof" onRename={() => {}} renaming={renaming} onRenaming={onRenaming}>Words</ManuscriptSection></>;
      const { rerender } = render(page(false));
      const more = screen.getByRole('button', { name: 'More' });
      more.focus();
      rerender(page(true));
      act(() => { vi.runAllTimers(); });
      expect(document.activeElement).toBe(field());
      fireEvent.keyDown(field()!, { key: 'Escape' });
      expect(onRenaming.mock.calls).toEqual([[false]]);
      rerender(page(false));
      act(() => { vi.runAllTimers(); });
      expect(document.activeElement).toBe(more);
    });

    it('a name still being composed is not saved by the Enter that ends the composition', () => {
      const onRename = vi.fn();
      render(<ManuscriptSection number={1} title="The roof" onRename={onRename}>Words</ManuscriptSection>);
      const f = open();
      fireEvent.change(f, { target: { value: '屋上' } });
      fireEvent.keyDown(f, { key: 'Enter', isComposing: true });
      expect(onRename).not.toHaveBeenCalled();
      expect(field()).toBe(f);
    });
  });
});
