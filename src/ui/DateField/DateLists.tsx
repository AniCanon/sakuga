import { useEffect, useLayoutEffect, useRef, useState, type FocusEvent, type KeyboardEvent } from 'react';
import { cx } from '../../internal/cx';
import { heldControl } from '../../internal/focus';
import { follow, lift } from '../../internal/lift';
import { announce, statusWords } from '../../internal/live';
import { useUid } from '../../internal/uid';
import { useWords } from '../../internal/words';
import { Button } from '../Button/Button';
import { Icon } from '../Icon/Icon';
import { Popover } from '../Popover/Popover';
import { fieldAria, fieldShell } from '../TextField/field';
import { dayOf, todayIso, validDay } from './dates';
import type { DateFieldProps } from './DateField';
import { words as ownWords } from './words';

type Part = 'day' | 'month' | 'year';
type Parts = Record<Part, number | null>;

const EARLIEST = '1900-01-01';
/* Letters typed within this long of each other are one word: "sep", "1987" */
const TYPED_TOGETHER_MS = 1200;
const GAP = 4, EDGE = 8;

const two = (n: number) => String(n).padStart(2, '0');
const isoOfParts = (g: Parts) => `${g.year}-${two(g.month!)}-${two(g.day!)}`;
const fullDay = (iso: unknown): iso is string => typeof iso === 'string' && iso.length === 10 && validDay(iso);
/* 2000 is a leap year, so 29 February stays open until the year says otherwise */
const daysIn = (g: Parts) => (g.month ? new Date(Date.UTC(g.year || 2000, g.month, 0)).getUTCDate() : 31);
const monthStart = (month: number) => new Date(Date.UTC(2000, month - 1, 1));
const upTo = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

/** Whether some date within min and max has these parts; one not chosen yet rules nothing out. */
function possible(g: Parts, min: string, max: string): boolean {
  if (g.day && g.day > daysIn(g)) return false;
  if (!g.year || !g.month) return true;
  const month = `${g.year}-${two(g.month)}`;
  if (month > max.slice(0, 7) || month < min.slice(0, 7)) return false;
  return !g.day || (isoOfParts(g) <= max && isoOfParts(g) >= min);
}

/** The parts once `part` is `n`: what no longer fits beside it is let go, never moved. Null where `n` itself can't be chosen. */
function withPart(got: Parts, part: Part, n: number, min: string, max: string): Parts | null {
  const next = { ...got, [part]: n };
  if (!possible(next, min, max) && part !== 'day') next.day = null;
  if (!possible(next, min, max) && part === 'year') next.month = null;
  return possible(next, min, max) ? next : null;
}

interface DateListProps {
  id: string;
  part: Part;
  name: string;
  all: number[];
  chosen: number | null;
  word: (n: number) => string;
  off: (n: number) => boolean;
  onChoose: (n: number) => void;
}

/* One list: a listbox with one Tab stop. Moving chooses nothing; Enter, Space or a press does. */
function DateList({ id, part, name, all, chosen, word, off, onChoose }: DateListProps) {
  const [at, setAt] = useState<number | null>(null), typed = useRef({ text: '', at: 0 });
  const stop = at ?? chosen ?? all[0];
  function moveTo(list: HTMLElement, n: number) {
    const row = list.querySelector<HTMLElement>(`[data-k="${n}"]`);
    if (!row) return;
    /* Focus would scroll the page with the list, so only the list is scrolled */
    row.focus({ preventScroll: true });
    const top = row.offsetTop, bottom = top + row.offsetHeight;
    if (top < list.scrollTop) list.scrollTop = top;
    else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
  }
  function keys(e: KeyboardEvent<HTMLElement>, n: number) {
    const list = e.currentTarget.parentElement!, i = all.indexOf(n), last = all.length - 1;
    const steps: Record<string, number> = { ArrowDown: i + 1, ArrowUp: i - 1, PageDown: i + 10, PageUp: i - 10, Home: 0, End: last };
    if (e.key in steps) {
      e.preventDefault();
      moveTo(list, all[Math.max(0, Math.min(last, steps[e.key]))]);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onChoose(n);
    } else if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const now = Date.now(), text = (now - typed.current.at < TYPED_TOGETHER_MS ? typed.current.text : '') + e.key.toLowerCase();
      typed.current = { text, at: now };
      const match = all.find((x) => word(x).toLowerCase().startsWith(text));
      if (match !== undefined) moveTo(list, match);
    }
  }
  return (
    <div className={`sk-datefield__col is-${part}`}>
      <span className="sk-datefield__colname" id={id}>{name}</span>
      <div className="sk-datefield__list" role="listbox" aria-labelledby={id}>
        {all.map((n) => {
          const out = off(n);
          return (
            <div key={n} data-k={n} role="option" tabIndex={n === stop ? 0 : -1} aria-selected={n === chosen ? 'true' : 'false'} aria-disabled={out ? 'true' : undefined}
              className={cx('sk-datefield__pick', n === chosen && 'is-end', out && 'is-off')} onClick={() => onChoose(n)} onFocus={() => setAt(n)} onKeyDown={(e) => keys(e, n)}>
              {word(n)}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* Under the field, or over it where there is more room, lined up with its leading edge and kept inside the window */
function place(pop: HTMLElement, field: HTMLElement) {
  const at = field.getBoundingClientRect(), width = pop.offsetWidth, height = pop.offsetHeight, vw = document.documentElement.clientWidth, vh = window.innerHeight;
  const left = getComputedStyle(pop).direction === 'rtl' ? at.right - width : at.left;
  const below = vh - at.bottom - GAP - EDGE, above = at.top - GAP - EDGE, up = height > below && above > below;
  pop.style.left = Math.max(EDGE, Math.min(left, vw - width - EDGE)) + 'px';
  pop.style.top = Math.max(EDGE, up ? at.top - GAP - height : Math.min(at.bottom + GAP, vh - EDGE - height)) + 'px';
  pop.setAttribute('data-side', up ? 'above' : 'below');
}

/* DateField with entry="lists": day, month and year side by side, for a date decades back. Nothing is chosen until every part is
   and Done is pressed; Escape and a press outside put the field back as it was. A day the month doesn't have can't be chosen, and
   one that stops existing is let go, never moved to another day. `year` fixes a year already known: its list goes, and the field
   reads as a day and month. */
export function DateLists(props: DateFieldProps) {
  const tx = useWords(ownWords), locale = props.locale || tx.locale;
  const id = useUid('sk-date', props.id), named = fieldAria(props, id);
  const max = props.max || (fullDay(props.today) ? props.today : todayIso()), min = props.min || EARLIEST, fixed = props.year || null;
  const given = fullDay(props.value) ? props.value : '';
  const [value, setValue] = useState(given);
  useEffect(() => { setValue(given); }, [given]);
  const read = (): Parts => (value ? { year: fixed || +value.slice(0, 4), month: +value.slice(5, 7), day: +value.slice(8, 10) } : { year: fixed, month: null, day: null });
  const [open, setOpen] = useState(!!props.open), [got, setGot] = useState<Parts>(read);
  const wrap = useRef<HTMLDivElement>(null);
  /* The lists count in the Gregorian calendar, so the names and the written date do too, whatever the locale's own calendar is */
  const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, { timeZone: 'UTC', calendar: 'gregory', ...o });
  const whole = fmt(fixed ? { day: 'numeric', month: 'long' } : { day: 'numeric', month: 'long', year: 'numeric' }), long = fmt({ month: 'long' });
  const order = whole.formatToParts(monthStart(1)).map((p) => p.type).filter((t): t is Part => t === 'day' || t === 'month' || t === 'year');
  const lists: Record<Part, number[]> = { day: upTo(31), month: upTo(12), year: [] };
  for (let y = +max.slice(0, 4); y >= +min.slice(0, 4); y--) lists.year.push(y);
  const word = (part: Part, n: number) => (part === 'month' ? long.format(monthStart(n)) : String(n));
  const ready = !!(got.day && got.month && got.year) && possible(got, min, max);

  useLayoutEffect(() => {
    const field = wrap.current, pop = open ? field?.querySelector<HTMLElement>('.sk-datefield__pop') : null;
    if (!field || !pop) return undefined;
    /* In the top layer, as Select's list is, so a Dialog or a fixed footer never cuts it */
    lift(pop);
    pop.querySelectorAll<HTMLElement>('.sk-datefield__list').forEach((list) => {
      const row = list.querySelector<HTMLElement>('[aria-selected="true"]');
      list.scrollTop = row ? row.offsetTop - (list.clientHeight - row.offsetHeight) / 2 : 0;
    });
    const fit = () => place(pop, field);
    fit();
    return follow(pop, fit);
  }, [open]);

  function show(v: boolean) {
    setOpen(v);
    if (v) setGot(read());
  }
  /* Tab past Done with nothing after it on the page: focus leaves the page, which Popover never hears of. A press on the field is
     the field's own, though Safari leaves nothing focused */
  function left(e: FocusEvent) {
    if (e.relatedTarget) return;
    window.setTimeout(() => {
      const at = heldControl();
      if (!at || at === document.body || at === document.documentElement) setOpen(false);
    }, 0);
  }
  /* Safari's Tab passes over buttons unless the Mac is set otherwise. Past Done, what was chosen would be lost */
  function toDone(e: KeyboardEvent<HTMLElement>) {
    if (e.key !== 'Tab' || e.shiftKey || !ready || !e.currentTarget.lastElementChild!.contains(e.target as Node)) return;
    const button = e.currentTarget.nextElementSibling;
    if (button instanceof HTMLButtonElement) { e.preventDefault(); button.focus(); }
  }
  function choose(part: Part, n: number) {
    const next = withPart(got, part, n, min, max);
    if (!next) return;
    setGot(next);
    announce(statusWords(...order.filter((p) => got[p] && !next[p]).map((p) => tx('notChosen', { name: tx(p) }))));
  }
  function done() {
    if (!ready) return;
    const v = isoOfParts(got);
    setValue(v);
    setOpen(false);
    props.onChange?.(v);
  }

  const text = value ? whole.format(dayOf(value)!) : '';
  return fieldShell(props, (
    <div ref={wrap} className="sk-select-wrap sk-datefield" onBlur={left}>
      <button type="button" id={id} className={cx('sk-tf__control', 'sk-select', 'sk-datefield__trigger', !text && 'is-empty')} disabled={props.disabled}
        aria-haspopup="dialog" aria-expanded={open ? 'true' : 'false'} aria-labelledby={props.label ? named['aria-labelledby'] + ' ' + id + '-value' : undefined}
        aria-describedby={named['aria-describedby']} onClick={() => show(!open)}>
        <span className="sk-select__value">
          <Icon name="calendar" size="var(--datefield-icon-size)" />
          <span className="sk-select__text" id={id + '-value'}>{text || props.placeholder || ''}</span>
        </span>
        <Icon name="chevron-down" size="var(--datefield-chevron-size)" className="sk-select__chevron" />
      </button>
      <Popover open={open} onClose={() => setOpen(false)} label={props.label} anchored={false} className="sk-datefield__pop is-lists">
        <div className="sk-datefield__cols" onKeyDown={toDone}>
          {order.map((part) => (
            <DateList key={part} id={`${id}-${part}`} part={part} name={tx(part)} all={lists[part]} chosen={got[part]} word={(n) => word(part, n)}
              off={(n) => !withPart(got, part, n, min, max)} onChoose={(n) => choose(part, n)} />
          ))}
        </div>
        <Button variant="primary" fullWidth disabled={!ready} onClick={done}>{tx('done')}</Button>
      </Popover>
    </div>
  ), id);
}
