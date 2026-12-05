import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Icon } from '@anicanon/sakuga/ui';
import { cx } from '../../internal/cx';
import { pictureNet } from '../../internal/picture';
import { useUid } from '../../internal/uid';
import { useWords, type SakugaMessages } from '../../internal/words';
import { mentionMarks } from './marks';
import { escapePlain, plainKind, readPlain, writePlain, type PlainScene, type PlainScript as PlainData, type PlainSegment } from './plain';
import { caretOf, placeCaret, type BlockKind, type ScreenplayMention } from './screenplay';
import { words as ownWords } from './words';
import type { ScreenplayEditorProps } from './ScreenplayEditor';

/** The mention list open under a piece of a scene: which piece, the trigger, the run it replaces, the matches and where it sits. */
interface Lookup {
  s: number;
  g: number;
  trigger: '@' | '#';
  start: number;
  end: number;
  items: ScreenplayMention[];
  active: number;
  top: number;
}

/** A @Name the cast doesn't have, in the scene it is in, at the height of its line. */
interface Unknown {
  name: string;
  scene: number;
  top: number;
}

/** ScreenplayEditor in plain: the whole script as the words a person types, a scene to a row. */
export function PlainScript(props: ScreenplayEditorProps & { kindWord: Record<BlockKind, keyof SakugaMessages> }) {
  const tx = useWords(ownWords), help = useUid('sk-sped') + '-help';
  const [data, setData] = useState<PlainData>(() => readPlain(props.value));
  const last = useRef(props.value), box = useRef<HTMLDivElement>(null);
  const [cur, setCur] = useState<{ scene: number; kind: BlockKind | null; top: number }>({ scene: -1, kind: null, top: 0 });
  const [notes, setNotes] = useState<Unknown[]>([]);
  const [list, setList] = useState<Lookup | null>(null);
  const cast = props.mentions?.cast || [];

  /* A value from outside (a load, an undo) replaces the scenes; the value this editor wrote does not */
  useEffect(() => { if (props.value !== last.current) { last.current = props.value; setData(readPlain(props.value)); } }, [props.value]);
  const seg = (s: number, g: number) => box.current?.querySelector<HTMLElement>(`[data-s="${s}"][data-g="${g}"]`) || null;
  /* The scenes as written: each piece's words read from the page, where typing put them */
  const read = (): Pick<PlainScene, 'segs'>[] => data.scenes.map((sc, s) => ({ segs: sc.segs.map((g, k): PlainSegment => (g.told ? g : { text: seg(s, k)?.textContent ?? g.text ?? '' })) }));
  const emit = () => { const md = writePlain(read(), data.ids, cast); last.current = md; props.onChange?.(md); };

  /* @ and # drawn over the live words in Mention's colours; a @Name the cast doesn't have, marked, with its note beside the line */
  useEffect(() => {
    const root = box.current;
    if (!root) return undefined;
    const marks = mentionMarks();
    const names = cast.map((c) => c.name).sort((a, b) => b.length - a.length);
    const places = (props.mentions?.places || []).map((p) => '#' + p.name).sort((a, b) => b.length - a.length);
    let mine: [Highlight, Range][] = [];
    const paint = () => {
      mine.forEach(([set, r]) => set.delete(r));
      mine = [];
      const found: Unknown[] = [], top = root.getBoundingClientRect().top;
      root.querySelectorAll<HTMLElement>('.sk-sped__seg').forEach((el) => {
        const t = el.firstChild;
        if (!t || t.nodeType !== 3) return;
        const v = t.nodeValue || '', re = /(^|[\s(])@([\p{Lu}\p{N}][\p{L}\p{N}’'-]*)/gu;
        const add = (set: Highlight | undefined, a: number, b: number) => {
          if (!set) return null;
          const r = document.createRange();
          r.setStart(t, a);
          r.setEnd(t, b);
          set.add(r);
          mine.push([set, r]);
          return r;
        };
        for (let m = re.exec(v); m; m = re.exec(v)) {
          const at = m.index + m[1].length, rest = v.slice(at + 1);
          const name = names.find((n) => rest.startsWith(n) && !/[\p{L}\p{N}]/u.test(rest.charAt(n.length)));
          if (name) { add(marks?.cast, at, at + 1 + name.length); re.lastIndex = at + 1 + name.length; continue; }
          /* A name still being written is not marked yet */
          if (el === document.activeElement && caretOf(el) === at + 1 + m[2].length) continue;
          const r = add(marks?.unknown, at, at + 1 + m[2].length);
          const q = (r || el).getBoundingClientRect();
          found.push({ name: m[2], scene: Number(el.getAttribute('data-s')), top: q.top - top });
        }
        places.forEach((p) => {
          for (let a = 0, k = v.indexOf(p); k >= 0; a = k + p.length, k = v.indexOf(p, a)) add(marks?.place, k, k + p.length);
        });
      });
      setNotes((old) => (JSON.stringify(old) === JSON.stringify(found) ? old : found));
    };
    paint();
    root.addEventListener('input', paint);
    return () => { root.removeEventListener('input', paint); mine.forEach(([set, r]) => set.delete(r)); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, props.mentions]);

  /* Where the caret is: its scene, the kind of its line, and its height, for the kind in the margin */
  function where(el: HTMLElement) {
    const s = Number(el.getAttribute('data-s')), g = Number(el.getAttribute('data-g')), at = caretOf(el), text = el.textContent || '';
    const kind = plainKind(text, at), sel = window.getSelection();
    let top = 0;
    if (sel && sel.rangeCount && box.current) {
      const r = sel.getRangeAt(0).cloneRange();
      r.collapse(true);
      const q = r.getClientRects()[0] || el.getBoundingClientRect();
      top = q.top - box.current.getBoundingClientRect().top;
    }
    setCur({ scene: s, kind, top });
    if (kind) props.onKind?.(kind);
    return { s, g, at, text, top };
  }
  /* @ or # at the start of a word opens the cast or the places under the line */
  function lookUp(el: HTMLElement) {
    const w = where(el), before = w.text.slice(0, w.at), m = before.match(/([@#])([\p{L}\p{N}’' -]{0,30})$/u);
    if (!m || (m.index! > 0 && !/\s|\(/.test(before.charAt(m.index! - 1)))) { if (list) setList(null); return; }
    const pool = props.mentions?.[m[1] === '@' ? 'cast' : 'places'] || [], q = m[2].toLowerCase();
    const items = pool.filter((p) => p.name.toLowerCase().includes(q)).slice(0, 8);
    setList(items.length ? { s: w.s, g: w.g, trigger: m[1] as '@' | '#', start: m.index!, end: w.at, items, active: 0, top: w.top } : null);
  }
  function choose(item: ScreenplayMention) {
    const L = list, el = L && seg(L.s, L.g);
    if (!L || !el) return;
    const v = el.textContent || '', ins = L.trigger + item.name + ' ';
    if (L.trigger === '@') {
      /* The id picked goes in at this mention's place among the same name's mentions */
      const re = new RegExp('@' + escapePlain(item.name) + '(?![\\p{L}\\p{N}])', 'gu');
      let n = 0;
      read().forEach((sc, s) => sc.segs.forEach((g, k) => {
        if (g.told) return;
        const t = s === L.s && k === L.g ? v.slice(0, L.start) : s < L.s || (s === L.s && k < L.g) ? g.text || '' : '';
        n += (t.match(re) || []).length;
      }));
      (data.ids[item.name] = data.ids[item.name] || []).splice(n, 0, item.id);
    }
    el.textContent = v.slice(0, L.start) + ins + v.slice(L.end);
    setList(null);
    placeCaret(el, L.start + ins.length);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }
  function keys(e: KeyboardEvent<HTMLDivElement>) {
    if (!list) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const n = list.items.length;
      setList({ ...list, active: (list.active + (e.key === 'ArrowDown' ? 1 : n - 1)) % n });
    } else if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); choose(list.items[list.active]); }
    else if (e.key === 'Escape') { e.preventDefault(); setList(null); }
  }
  /* Notes in a scene's margin stand at their line's height, one under another when two lines are close */
  useLayoutEffect(() => {
    box.current?.querySelectorAll<HTMLElement>('.sk-sped__notes').forEach((col) => {
      let low = 0;
      const gap = parseFloat(getComputedStyle(col).rowGap) || 0;
      col.querySelectorAll<HTMLElement>('.sk-sped__note').forEach((n) => {
        const y = Math.max(Number(n.getAttribute('data-y')) || 0, low);
        n.style.top = y + 'px';
        low = y + n.offsetHeight + gap;
      });
      col.style.minHeight = low > 0 ? low + 'px' : '';
    });
  });

  const listId = help + '-list';
  const offset = (selector: string, s: number) => {
    const root = box.current, el = root?.querySelectorAll(selector)[s];
    return root && el ? el.getBoundingClientRect().top - root.getBoundingClientRect().top : 0;
  };
  return (
    <div ref={box} className={cx('sk-sped', 'sk-sped--plain', props.className)} role="group" aria-label={props.label || tx('screenplayScript')} aria-describedby={help}>
      {data.scenes.map((sc, s) => (
        <section key={sc.id} className={cx('sk-sped__scene', cur.scene === s && 'is-current')} aria-label={tx('plainScene', { n: s + 1 })}>
          <span className="sk-sped__num" aria-hidden="true">{'#' + (s + 1)}</span>
          <div className="sk-sped__body">
            {sc.segs.map((g, k) => (g.told ? (
              <div key={'t' + k} className="sk-sped__told">
                <Icon name="lock" size={16} />
                <span>{props.toldLabel ? props.toldLabel(g.told) : tx('plainTold')}</span>
              </div>
            ) : (
              <div key={'g' + k} data-s={s} data-g={k} className="sk-sped__seg" contentEditable="plaintext-only" suppressContentEditableWarning
                role="textbox" aria-multiline="true" aria-label={tx('plainScene', { n: s + 1 })} spellCheck
                aria-controls={list && list.s === s && list.g === k ? listId : undefined}
                aria-activedescendant={list && list.s === s && list.g === k ? listId + '-' + list.active : undefined}
                onFocus={(e) => where(e.currentTarget)}
                onKeyUp={(e) => { if (!/^Arrow(Up|Down)$/.test(e.key) || !list) where(e.currentTarget); }}
                onMouseUp={(e) => where(e.currentTarget)}
                onBlur={() => { setTimeout(() => setList((l) => (l && l.s === s && l.g === k && document.activeElement !== seg(s, k) ? null : l)), 120); }}
                onKeyDown={keys}
                onInput={(e) => { emit(); lookUp(e.currentTarget); }}>{g.text}</div>
            )))}
            {cur.scene === s && cur.kind && (
              <span className="sk-sped__kind" style={{ top: cur.top - offset('.sk-sped__body', s) + 'px' }} aria-hidden="true">{tx(props.kindWord[cur.kind])}</span>
            )}
          </div>
          <div className="sk-sped__notes">
            {notes.filter((x) => x.scene === s).map((x, k) => (
              <p key={k} className="sk-sped__note" data-y={Math.max(0, x.top - offset('.sk-sped__scene', s))}>
                <Icon name="warning" size={16} />
                <span>{tx('plainUnknownName', { name: x.name })}</span>
              </p>
            ))}
          </div>
        </section>
      ))}
      {list && (
        <div id={listId} role="listbox" className="sk-sped__list" style={{ top: list.top + 28 + 'px', left: 'calc(var(--sped-plain-number-width) + var(--sped-plain-gap))' }}>
          {list.items.map((it, k) => (
            <div key={it.id || it.name} id={listId + '-' + k} role="option" aria-selected={k === list.active ? 'true' : 'false'} className={cx('sk-sped__opt', k === list.active && 'is-active')}
              onMouseDown={(e) => { e.preventDefault(); choose(it); }}>
              {it.image ? <img {...pictureNet} src={it.image} alt="" /> : <Icon name={list.trigger === '@' ? 'characters' : 'backdrops'} size={16} />}
              <span>{list.trigger + it.name}</span>
            </div>
          ))}
        </div>
      )}
      {props.showKeys && <p className="sk-sped__keys">{tx('screenplayKeysPlain')}</p>}
      <span id={help} className="sk-sr">{tx('screenplayKeysPlain')}</span>
    </div>
  );
}
