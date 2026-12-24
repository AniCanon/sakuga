import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DateField, type DateFieldProps } from './DateField';

/* jsdom lays nothing out: every control counts as shown, as it would on a page */
beforeEach(() => { vi.useFakeTimers(); vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue([{}] as unknown as DOMRectList); });
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

const live = () => document.querySelector('[aria-live="polite"]');
const presets = [{ label: 'This month', start: '2026-10-01', end: '2026-10-23' }, { label: 'Last month', start: '2026-09-01', end: '2026-09-30' }];
const base: DateFieldProps = { label: 'Dates', today: '2026-10-23', locale: 'en-US', weekStartsOn: 0 };
/* A day is a cell of its month's grid, named by its full date */
const day = (name: string) => document.querySelector<HTMLElement>(`[data-day][aria-label="${name}"]`)!;
const field = () => screen.getByRole('button', { name: /^Dates/ });

describe('DateField', () => {
  it('is a button named by its label and the dates, that opens a dialog named by its label', () => {
    render(<DateField {...base} value="2026-10-05" hint="When it airs." />);
    const f = screen.getByRole('button', { name: 'Dates Oct 5, 2026', description: 'When it airs.' });
    expect(f.getAttribute('aria-haspopup')).toBe('dialog');
    expect(f.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(f, { detail: 1 });
    expect(f.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('dialog', { name: 'Dates' })).toBeTruthy();
  });

  it('names a range by its preset first, then its dates', () => {
    render(<DateField {...base} range value={{ start: '2026-10-01', end: '2026-10-23' }} presets={presets} />);
    expect(screen.getByRole('button', { name: /^Dates This month Oct 1\s–\s23, 2026$/ })).toBeTruthy();
  });

  it('each month is a grid named by its month and year, with one Tab stop on the focused day', () => {
    render(<DateField {...base} value="2026-10-05" open />);
    const g = screen.getByRole('grid', { name: 'October 2026' });
    const stops = [...g.querySelectorAll<HTMLElement>('[data-day]')].filter((c) => c.tabIndex === 0);
    expect(stops).toEqual([day('Monday, October 5, 2026')]);
    expect(document.activeElement).toBe(day('Monday, October 5, 2026'));
    expect(day('Monday, October 5, 2026').getAttribute('aria-selected')).toBe('true');
    expect(day('Friday, October 23, 2026').getAttribute('aria-current')).toBe('date');
    expect(within(g).getAllByRole('columnheader')[0].getAttribute('abbr')).toBe('Sunday');
  });

  it('arrows move a day or a week, Page Up and Page Down a month (Shift a year), Home and End the week; the new month is announced', () => {
    render(<DateField {...base} value="2026-10-05" open />);
    const key = (k: string, shift = false) => fireEvent.keyDown(document.activeElement!, { key: k, shiftKey: shift });
    key('ArrowRight'); expect(document.activeElement).toBe(day('Tuesday, October 6, 2026'));
    key('ArrowDown'); expect(document.activeElement).toBe(day('Tuesday, October 13, 2026'));
    key('ArrowUp'); key('ArrowLeft'); expect(document.activeElement).toBe(day('Monday, October 5, 2026'));
    key('Home'); expect(document.activeElement).toBe(day('Sunday, October 4, 2026'));
    key('End'); expect(document.activeElement).toBe(day('Saturday, October 10, 2026'));
    act(() => { vi.advanceTimersByTime(1200); });
    key('PageDown');
    expect(screen.getByRole('grid', { name: 'November 2026' })).toBeTruthy();
    expect(document.activeElement).toBe(day('Tuesday, November 10, 2026'));
    act(() => { vi.advanceTimersByTime(100); });
    expect(live()!.textContent).toBe('November 2026');
    key('PageUp', true);
    expect(document.activeElement).toBe(day('Monday, November 10, 2025'));
  });

  it('Enter or Space picks a date, which closes it and gives focus back to the field', () => {
    const changed = vi.fn();
    render(<DateField {...base} value="2026-10-05" onChange={changed} />);
    field().focus();
    fireEvent.click(field(), { detail: 0 });
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' });
    fireEvent.keyDown(document.activeElement!, { key: 'Enter' });
    expect(changed).toHaveBeenCalledWith('2026-10-06');
    expect(field().getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(field());
    expect(screen.getByRole('button', { name: 'Dates Oct 6, 2026' })).toBe(field());
  });

  it('Space picks a date as Enter does', () => {
    const changed = vi.fn();
    render(<DateField {...base} value="2026-10-05" onChange={changed} />);
    field().focus();
    fireEvent.click(field(), { detail: 0 });
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowLeft' });
    fireEvent.keyDown(document.activeElement!, { key: ' ' });
    expect(changed).toHaveBeenCalledWith('2026-10-04');
    expect(document.activeElement).toBe(field());
  });

  it('a range by keys: Enter on the start, the arrows draw the band, Enter on the end; focus goes back to the field', () => {
    const changed = vi.fn();
    render(<DateField {...base} range month="2026-10" value={{ start: '2026-10-05', end: '2026-10-06' }} onChange={changed} />);
    field().focus();
    fireEvent.click(field(), { detail: 0 });
    expect(document.activeElement).toBe(day('Monday, October 5, 2026'));
    fireEvent.keyDown(document.activeElement!, { key: 'Enter' });
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(day('Monday, October 12, 2026'));
    expect(day('Thursday, October 8, 2026').className).toBe('sk-datefield__day is-band');
    expect(changed).not.toHaveBeenCalled();
    fireEvent.keyDown(document.activeElement!, { key: 'Enter' });
    expect(changed).toHaveBeenCalledWith({ start: '2026-10-05', end: '2026-10-12' });
    expect(document.activeElement).toBe(field());
  });

  it('a range takes two presses, the band following between them; a press before the start begins again', () => {
    const changed = vi.fn();
    render(<DateField {...base} range open month="2026-10" onChange={changed} />);
    fireEvent.click(day('Monday, October 12, 2026'));
    fireEvent.mouseEnter(day('Thursday, October 15, 2026'));
    expect(day('Tuesday, October 13, 2026').className).toBe('sk-datefield__day is-band');
    expect(day('Monday, October 12, 2026').getAttribute('aria-selected')).toBe('true');
    expect(day('Tuesday, October 13, 2026').getAttribute('aria-selected')).toBe('false');
    fireEvent.click(day('Saturday, October 10, 2026'));
    fireEvent.click(day('Friday, October 16, 2026'));
    expect(changed).toHaveBeenCalledWith({ start: '2026-10-10', end: '2026-10-16' });
  });

  it('in a range, days in it are selected; days out of reach are disabled and take no press', () => {
    const changed = vi.fn();
    render(<DateField {...base} range open month="2026-09" max="2026-10-23" value={{ start: '2026-10-01', end: '2026-10-03' }} onChange={changed} />);
    expect(['Thursday, October 1, 2026', 'Friday, October 2, 2026', 'Saturday, October 3, 2026'].map((n) => day(n).getAttribute('aria-selected'))).toEqual(['true', 'true', 'true']);
    const out = day('Saturday, October 24, 2026');
    expect(out.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(out);
    expect(changed).not.toHaveBeenCalled();
    expect(screen.getAllByRole('grid')).toHaveLength(2);
  });

  it('the presets are a listbox with one Tab stop; a preset applies in one press', () => {
    const changed = vi.fn();
    render(<DateField {...base} range open month="2026-09" presets={presets} value={{ start: '2026-10-01', end: '2026-10-23' }} onChange={changed} />);
    const list = screen.getByRole('listbox', { name: 'Presets' });
    const opts = within(list).getAllByRole('option');
    expect(opts.map((o) => o.tabIndex)).toEqual([0, -1]);
    expect(within(list).getByRole('option', { name: 'This month', selected: true })).toBeTruthy();
    opts[0].focus();
    fireEvent.keyDown(opts[0], { key: 'ArrowDown' });
    fireEvent.keyDown(document.activeElement!, { key: 'Enter' });
    expect(changed).toHaveBeenCalledWith({ start: '2026-09-01', end: '2026-09-30' });
  });

  it('a preset chosen closes it and gives focus back to the field', () => {
    const changed = vi.fn();
    render(<DateField {...base} range month="2026-09" presets={presets} value={{ start: '2026-10-01', end: '2026-10-23' }} onChange={changed} />);
    field().focus();
    fireEvent.click(field(), { detail: 0 });
    const last = screen.getByRole('option', { name: 'Last month' });
    last.focus();
    fireEvent.keyDown(last, { key: 'Enter' });
    expect(changed).toHaveBeenCalledWith({ start: '2026-09-01', end: '2026-09-30' });
    expect(field().getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(field());
  });

  it('Escape closes without a change', () => {
    const changed = vi.fn();
    render(<DateField {...base} value="2026-10-05" onChange={changed} />);
    field().focus();
    fireEvent.click(field(), { detail: 0 });
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(field().getAttribute('aria-expanded')).toBe('false');
    expect(changed).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(field());
  });

  it('opened by a pointer, the focused day draws no ring until a key is pressed; from the keyboard it does', () => {
    render(<DateField {...base} value="2026-10-05" />);
    fireEvent.click(field(), { detail: 1 });
    const body = document.querySelector('.sk-datefield__body')!;
    expect(body.className).toBe('sk-datefield__body is-quiet');
    fireEvent.keyDown(document.activeElement!, { key: 'Shift' });
    expect(body.className).toBe('sk-datefield__body');
  });

  it('a date shows the other months’ days muted; disabled leaves the tab order', () => {
    render(<><DateField {...base} value="2026-10-05" open /><DateField label="Ends" disabled placeholder="No end" /></>);
    expect(day('Wednesday, September 30, 2026').className).toBe('sk-datefield__day is-other');
    const ends = screen.getByRole('button', { name: 'Ends No end' }) as HTMLButtonElement;
    expect(ends.disabled).toBe(true);
    expect(ends.className).toContain('is-empty');
  });
});

describe('DateField with entry="lists"', () => {
  const birth: DateFieldProps = { label: 'Date of birth', entry: 'lists', today: '2026-10-23', locale: 'en-GB', placeholder: 'Choose' };
  const trigger = () => screen.getByRole('button', { name: /^Date of birth/ });
  const list = (name: string) => screen.getByRole('listbox', { name });
  const row = (part: string, name: string) => within(list(part)).getByRole('option', { name });
  const doneButton = () => screen.getByRole('button', { name: 'Done' }) as HTMLButtonElement;
  const pick = (day: string, month: string, year: string) => { fireEvent.click(row('Year', year)); fireEvent.click(row('Month', month)); fireEvent.click(row('Day', day)); };
  const chosen = () => screen.getAllByRole('option', { selected: true }).map((o) => o.textContent);

  it('opens with nothing chosen and Done off, and only Done gives the date, once', () => {
    const changed = vi.fn();
    render(<DateField {...birth} onChange={changed} />);
    expect(screen.getByRole('button', { name: 'Date of birth Choose' })).toBeTruthy();
    fireEvent.click(trigger());
    expect(screen.getByRole('dialog', { name: 'Date of birth' })).toBeTruthy();
    expect(screen.queryAllByRole('option', { selected: true })).toEqual([]);
    fireEvent.click(row('Year', '1999')); fireEvent.click(row('Month', 'September'));
    expect(doneButton().disabled).toBe(true);
    fireEvent.click(row('Day', '14'));
    expect(changed).not.toHaveBeenCalled();
    fireEvent.click(doneButton());
    expect(changed.mock.calls).toEqual([['1999-09-14']]);
    expect(screen.getByRole('button', { name: 'Date of birth 14 September 1999' })).toBe(trigger());
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
  });

  it('Escape and a press outside leave the field as it was, and it opens again on what the field says', () => {
    const changed = vi.fn();
    render(<><DateField {...birth} value="1999-09-14" onChange={changed} /><p>outside</p></>);
    trigger().focus();
    fireEvent.click(trigger());
    pick('2', 'May', '1980');
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    act(() => { vi.advanceTimersByTime(1000); });
    expect(document.activeElement).toBe(trigger());
    fireEvent.click(trigger());
    expect(chosen()).toEqual(['14', 'September', '1999']);
    pick('2', 'May', '1980');
    fireEvent.pointerDown(screen.getByText('outside'));
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(trigger().textContent).toBe('14 September 1999');
    expect(changed).not.toHaveBeenCalled();
  });

  it('a day the new month does not have is let go, never moved, and that is announced', () => {
    render(<DateField {...birth} value="1999-08-31" open />);
    act(() => { vi.advanceTimersByTime(1200); });
    fireEvent.click(row('Month', 'April'));
    act(() => { vi.advanceTimersByTime(100); });
    expect(chosen()).toEqual(['April', '1999']);
    expect(doneButton().disabled).toBe(true);
    expect(live()!.textContent).toBe('Day, not chosen');
    expect(row('Day', '31').getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(row('Day', '31'));
    expect(chosen()).toEqual(['April', '1999']);
  });

  it('29 February stays open until the year rules it out', () => {
    render(<DateField {...birth} open />);
    fireEvent.click(row('Month', 'February'));
    expect(row('Day', '29').hasAttribute('aria-disabled')).toBe(false);
    expect(row('Day', '30').getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(row('Day', '29'));
    fireEvent.click(row('Year', '2001'));
    expect(chosen()).toEqual(['February', '2001']);
    fireEvent.click(row('Year', '2000'));
    expect(row('Day', '29').hasAttribute('aria-disabled')).toBe(false);
  });

  it('runs from 1 January 1900 to today, newest year first, and what is still to come is disabled', () => {
    render(<DateField {...birth} open />);
    const years = within(list('Year')).getAllByRole('option').map((o) => o.textContent);
    expect([years[0], years[years.length - 1], years.length]).toEqual(['2026', '1900', 127]);
    fireEvent.click(row('Year', '2026'));
    expect(row('Month', 'November').getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(row('Month', 'October'));
    expect(row('Day', '24').getAttribute('aria-disabled')).toBe('true');
    expect(row('Day', '23').hasAttribute('aria-disabled')).toBe(false);
  });

  it('a year that rules out the day and the month lets both go, and says both', () => {
    render(<DateField {...birth} value="1999-12-25" open />);
    act(() => { vi.advanceTimersByTime(1200); });
    fireEvent.click(row('Year', '2026'));
    act(() => { vi.advanceTimersByTime(100); });
    expect(chosen()).toEqual(['2026']);
    expect(live()!.textContent).toBe('Day, not chosen. Month, not chosen');
  });

  it('each list has one Tab stop; keys move without choosing, and Enter or Space chooses', () => {
    render(<DateField {...birth} open />);
    const stops = () => ['Day', 'Month', 'Year'].map((n) => within(list(n)).getAllByRole('option').filter((o) => o.tabIndex === 0).map((o) => o.textContent));
    expect(stops()).toEqual([['1'], ['January'], ['2026']]);
    const key = (k: string) => fireEvent.keyDown(document.activeElement!, { key: k });
    row('Day', '1').focus();
    key('ArrowDown'); key('PageDown'); expect(document.activeElement).toBe(row('Day', '12'));
    key('End'); key('ArrowDown'); expect(document.activeElement).toBe(row('Day', '31'));
    key('PageUp'); key('ArrowUp'); expect(document.activeElement).toBe(row('Day', '20'));
    key('Home'); expect(document.activeElement).toBe(row('Day', '1'));
    key('ArrowDown');
    expect(screen.queryAllByRole('option', { selected: true })).toEqual([]);
    expect(stops()[0]).toEqual(['2']);
    key(' '); expect(chosen()).toEqual(['2']);
    fireEvent.click(row('Day', '9'));
    row('Month', 'March').focus(); key('Enter');
    expect(chosen()).toEqual(['9', 'March']);
    expect(stops().map((s) => s.length)).toEqual([1, 1, 1]);
  });

  it('Tab from the last list goes to Done once it can be pressed, in a browser whose Tab passes over buttons too', () => {
    render(<DateField {...birth} />);
    fireEvent.click(screen.getByRole('button', { name: /Date of birth/ }));
    const option = (list: string, name: string) => within(screen.getByRole('listbox', { name: list })).getByRole('option', { name });
    expect(fireEvent.keyDown(option('Year', '1999'), { key: 'Tab' })).toBe(true);
    fireEvent.click(option('Day', '14'));
    fireEvent.click(option('Month', 'September'));
    fireEvent.click(option('Year', '1999'));
    expect(fireEvent.keyDown(option('Month', 'September'), { key: 'Tab' })).toBe(true);
    expect(fireEvent.keyDown(option('Year', '1999'), { key: 'Tab', shiftKey: true })).toBe(true);
    expect(fireEvent.keyDown(option('Year', '1999'), { key: 'Tab' })).toBe(false);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Done' }));
  });

  it('typing goes to a match, and a pause starts a new word', () => {
    render(<DateField {...birth} open />);
    const type = (word: string) => [...word].forEach((k) => fireEvent.keyDown(document.activeElement!, { key: k }));
    row('Year', '2026').focus(); type('1987');
    expect(document.activeElement).toBe(row('Year', '1987'));
    row('Month', 'January').focus(); type('Sep');
    expect(document.activeElement).toBe(row('Month', 'September'));
    act(() => { vi.advanceTimersByTime(1300); });
    type('ma'); expect(document.activeElement).toBe(row('Month', 'March'));
    expect(screen.queryAllByRole('option', { selected: true })).toEqual([]);
  });

  it('`year` leaves its list out, reads as a day and month, and still gives the whole date', () => {
    const changed = vi.fn();
    render(<DateField {...birth} year={2001} open onChange={changed} />);
    expect(screen.getAllByRole('listbox')).toHaveLength(2);
    fireEvent.click(row('Month', 'February'));
    expect(row('Day', '29').getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(row('Day', '28')); fireEvent.click(doneButton());
    expect(changed).toHaveBeenCalledWith('2001-02-28');
    expect(trigger().textContent).toBe('28 February');
  });

  it('the order, the month names and the written date are the locale’s, in the Gregorian calendar', () => {
    const heads = () => screen.getAllByRole('listbox').map((l) => document.getElementById(l.getAttribute('aria-labelledby')!)!.textContent);
    const { unmount } = render(<DateField {...birth} locale="en-US" value="1999-09-14" open />);
    expect(heads()).toEqual(['Month', 'Day', 'Year']);
    expect(trigger().textContent).toBe('September 14, 1999');
    unmount();
    const pt = render(<DateField {...birth} locale="pt-BR" value="1999-09-14" open />);
    expect(trigger().textContent).toBe('14 de setembro de 1999');
    expect(row('Month', 'março')).toBeTruthy();
    pt.unmount();
    render(<DateField {...birth} locale="th-TH" value="1999-09-14" />);
    expect(trigger().textContent).toContain('1999');
  });

  it('a second press on the field closes it where a press leaves nothing focused (Safari)', () => {
    vi.useFakeTimers();
    try {
      render(<DateField {...birth} />);
      const field = screen.getByRole('button', { name: /Date of birth/ });
      const press = () => {
        fireEvent.pointerDown(field);
        fireEvent.mouseDown(field);
        act(() => { (document.activeElement as HTMLElement).blur(); vi.advanceTimersByTime(80); });
        fireEvent.click(field);
      };
      press();
      act(() => screen.getAllByRole('option')[0].focus());
      press();
      expect(field.getAttribute('aria-expanded')).toBe('false');
    } finally { vi.useRealTimers(); }
  });

  it('closes when Tab leaves the page past Done', () => {
    render(<DateField {...birth} value="1999-09-14" open />);
    doneButton().focus();
    act(() => { doneButton().blur(); vi.advanceTimersByTime(1); });
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
  });
});
