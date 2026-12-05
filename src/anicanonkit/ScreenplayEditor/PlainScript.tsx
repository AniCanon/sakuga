import { useEffect, useLayoutEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react';
import { Icon } from '@anicanon/sakuga/ui';
import { cx } from '../../internal/cx';
import { pictureNet } from '../../internal/picture';
import { useUid } from '../../internal/uid';
import { useWords, type SakugaMessages } from '../../internal/words';
import { mentionMarks } from './marks';
import { drawRows, pageOffset, pagePoint, pageText } from './page';
import {
  TOLD_LINE, countMentions, deleteRange, editIds, idsIn, lineAt, loneHeading, plainKind, plainRows, readPlain, stepOverTold, writePlain,
  type PlainIds, type PlainModel,
} from './plain';
import type { BlockKind, ScreenplayMention } from './screenplay';
import { words as ownWords } from './words';
import type { ScreenplayEditorProps } from './ScreenplayEditor';

/** The mention list open at the caret: the trigger, the run it replaces, the matches and where it sits. */
interface Lookup {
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

/** A step of the editor's own undo history: the words, the ids and the selection. */
interface Step {
  text: string;
  ids: PlainIds;
  a: number;
  b: number;
}

/** How typing and deleting runs are grouped into undo steps. */
interface History {
  back: Step[];
  fwd: Step[];
  typing: number;
  deleting: number;
  delKind?: string;
  delAt?: number;
}

/** The options of one edit: ids for the mentions it makes, lines to turn into headings, and what not to do yet. */
interface ChangeOptions {
  ids?: PlainIds;
  convert?: [number, number];
  after?: boolean;
  noHistory?: boolean;
  noDraw?: boolean;
}

/* What this editor last cut or copied, so a paste of it keeps its ids; where the last drop landed, for a browser that names no range */
let clipboard: { text: string; ids: PlainIds } | null = null;
let dropAt: { x: number; y: number } | null = null;
const copy = (ids: PlainIds): PlainIds => JSON.parse(JSON.stringify(ids));

/**
 * ScreenplayEditor in plain: the whole script as one text box, a scene to a row. The browser types a letter into one run of words;
 * every other edit (a delete, a paste, a line break, a drag) is made by the editor, so a told line stays locked and every edit goes
 * on the editor's own undo history.
 */
export function PlainScript(props: ScreenplayEditorProps & { kindWord: Record<BlockKind, keyof SakugaMessages> }) {
  const tx = useWords(ownWords), help = useUid('sk-sped') + '-help';
  const model = useRef<PlainModel | null>(null);
  if (!model.current) model.current = readPlain(props.value);
  const last = useRef(props.value), box = useRef<HTMLDivElement>(null), page = useRef<HTMLDivElement>(null), lockIcon = useRef<HTMLSpanElement>(null);
  const hist = useRef<History>({ back: [], fwd: [], typing: 0, deleting: 0 });
  const dirty = useRef<number | null>(null), composing = useRef(false), drawn = useRef<string | null>(null), drag = useRef<[number, number] | null>(null);
  const [tick, setTick] = useState(0);
  const [cur, setCur] = useState<{ scene: number; kind: BlockKind | null; top: number }>({ scene: -1, kind: null, top: 0 });
  const [notes, setNotes] = useState<Unknown[]>([]);
  const [list, setList] = useState<Lookup | null>(null);
  const [said, setSaid] = useState('');
  const rerender = () => setTick((n) => n + 1);
  const m = () => model.current!;
  /* The cast's names, each once, the longest first */
  const known = () => Array.from(new Set((props.mentions?.cast || []).map((c) => c.name))).sort((a, b) => b.length - a.length);
  const toldWords = (raw: string) => (props.toldLabel ? props.toldLabel(raw) : tx('plainTold'));

  const emit = () => { const md = writePlain(m().text, m().ids, props.mentions?.cast || []); last.current = md; props.onChange?.(md); };
  const caret = () => {
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount || !page.current || !page.current.contains(sel.anchorNode)) return null;
    const r = sel.getRangeAt(0);
    return { a: pageOffset(page.current, r.startContainer, r.startOffset), b: pageOffset(page.current, r.endContainer, r.endOffset) };
  };
  const put = (at: number, to?: number) => {
    const sel = window.getSelection(), el = page.current;
    if (!sel || !el) return;
    const p = pagePoint(el, at), q = to === undefined ? p : pagePoint(el, to), r = document.createRange();
    r.setStart(p.node, p.off);
    r.setEnd(q.node, q.off);
    sel.removeAllRanges();
    sel.addRange(r);
  };
  /* Draws the rows again only when the scenes or locked rows changed; the browser's own typing is kept */
  const draw = (at?: number | null, to?: number) => {
    const el = page.current;
    if (!el) return;
    if (drawn.current !== m().text || pageText(el) !== m().text) { drawRows(el, m().text, toldWords, lockIcon.current?.firstElementChild || null); drawn.current = m().text; }
    if (at !== undefined && at !== null) put(at, to);
    rerender();
  };
  const keep = (): Step => { const c = caret(); return { text: m().text, ids: copy(m().ids), a: c ? c.a : 0, b: c ? c.b : 0 }; };
  const push = () => { const H = hist.current; H.back.push(keep()); if (H.back.length > 200) H.back.shift(); H.fwd = []; };
  /* Every edit the editor makes: [a, b) becomes ins; told lines inside it stay, each on its own line after the new words */
  const change = (a: number, b: number, insert: string, opts: ChangeOptions = {}) => {
    const T = m().text, locks = T.slice(a, b).split('\n').filter((l) => TOLD_LINE.test(l)).map((l) => l.trim());
    const ins = String(insert).replace(/\r/g, '').split('\n').filter((l) => !TOLD_LINE.test(l)).join('\n');
    if (!opts.noHistory) push();
    hist.current.typing = 0;
    hist.current.deleting = 0;
    editIds(m().ids, known(), T, a, b, ins, opts.ids || (clipboard && clipboard.text === ins ? clipboard.ids : null));
    const head = T.slice(0, a) + ins, tail = T.slice(b);
    const mid = locks.length ? (head && !/\n$/.test(head) ? '\n' : '') + locks.join('\n') + (tail && tail.charAt(0) !== '\n' ? '\n' : '') : '';
    let text = head + mid + tail, at = a + ins.length;
    if (opts.convert) {
      /* The lines the writer just left or pasted, lone INT./EXT., become headings */
      let to = opts.convert[1] + ins.length - (b - a), opened = 0;
      for (let p = opts.convert[0]; p <= Math.min(to, text.length);) {
        const L = loneHeading(text, p);
        if (L) {
          text = text.slice(0, L.a) + '## ' + text.slice(L.a);
          if (L.a < at || (L.a === at && opts.after)) at += 3;
          to += 3;
          opened++;
          p = L.b + 4;
        } else {
          const nl = text.indexOf('\n', p);
          if (nl < 0) break;
          p = nl + 1;
        }
      }
      if (opened) setSaid(tx('plainSceneOpened'));
    }
    m().text = text;
    if (opts.noDraw) return at;
    emit();
    draw(at);
    return at;
  };
  /* The line the caret left, a lone INT./EXT., becomes a heading */
  const convertLeft = (lineStart: number, away?: boolean) => {
    const T = m().text, L = loneHeading(T, lineStart);
    if (!L) return;
    const c = caret(), at = c ? c.a : null;
    push();
    m().text = T.slice(0, L.a) + '## ' + T.slice(L.a);
    emit();
    setSaid(tx('plainSceneOpened'));
    draw(away ? undefined : at !== null && at >= L.a ? at + 3 : at);
  };

  /* A value from outside (a load, an undo of the app's) replaces the words and the history; the value this editor wrote does not */
  useEffect(() => {
    if (props.value === last.current) return;
    last.current = props.value;
    model.current = readPlain(props.value);
    hist.current = { back: [], fwd: [], typing: 0, deleting: 0 };
    draw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.value]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => { if (page.current && drawn.current === null) draw(); }, []);
  /* The numbers, the margin kind and the notes are placed by measuring: measured again when the width or the fonts change */
  useEffect(() => {
    if (!box.current) return undefined;
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => rerender()) : null;
    ro?.observe(box.current);
    void document.fonts?.ready.then(() => rerender());
    return () => ro?.disconnect();
  }, []);
  /* @ and # drawn over the live words in Mention's colours; a @Name the cast doesn't have, marked, with its note beside the line */
  useEffect(() => {
    const root = box.current, el = page.current;
    if (!root || !el) return undefined;
    const marks = mentionMarks();
    const places = (props.mentions?.places || []).map((p) => '#' + p.name).sort((a, b) => b.length - a.length);
    let mine: [Highlight, Range][] = [];
    const paint = () => {
      mine.forEach(([set, r]) => set.delete(r));
      mine = [];
      const names = known(), found: Unknown[] = [], top = root.getBoundingClientRect().top, sel = window.getSelection();
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let t = walk.nextNode(); t; t = walk.nextNode()) {
        const parent = t.parentElement;
        if (parent?.closest('[data-told]')) continue;
        const node = t, v = node.nodeValue || '', re = /(^|[\s(])@([\p{Lu}\p{N}][\p{L}\p{N}’'-]*)/gu, row = parent?.closest('.sk-sped__scene');
        const add = (set: Highlight | undefined, a: number, b: number) => {
          if (!set) return null;
          const r = document.createRange();
          r.setStart(node, a);
          r.setEnd(node, b);
          set.add(r);
          mine.push([set, r]);
          return r;
        };
        for (let x = re.exec(v); x; x = re.exec(v)) {
          const at = x.index + x[1].length, rest = v.slice(at + 1);
          const name = names.find((n) => rest.startsWith(n) && !/[\p{L}\p{N}]/u.test(rest.charAt(n.length)));
          if (name) { add(marks?.cast, at, at + 1 + name.length); re.lastIndex = at + 1 + name.length; continue; }
          /* A name still being written is not marked yet */
          if (document.activeElement === el && sel?.anchorNode === node && sel.anchorOffset === at + 1 + x[2].length) continue;
          const r = add(marks?.unknown, at, at + 1 + x[2].length), q = (r || row || el).getBoundingClientRect();
          found.push({ name: x[2], scene: row ? Number(row.getAttribute('data-s')) : 0, top: q.top - top });
        }
        places.forEach((p) => {
          for (let a = 0, k = v.indexOf(p); k >= 0; a = k + p.length, k = v.indexOf(p, a)) add(marks?.place, k, k + p.length);
        });
      }
      setNotes((old) => (JSON.stringify(old) === JSON.stringify(found) ? old : found));
    };
    paint();
    el.addEventListener('input', paint);
    return () => { el.removeEventListener('input', paint); mine.forEach(([set, r]) => set.delete(r)); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick, props.mentions]);

  /* Where the caret is: its scene, what its line is, and the line left behind with a lone INT./EXT. on it */
  function where() {
    const c = caret();
    if (!c || !page.current || !box.current) return null;
    const T = m().text, rows = plainRows(T);
    let base = 0, s = 0, top = 0;
    while (s < rows.length - 1 && c.a > base + rows[s].length) { base += rows[s].length + 1; s++; }
    const kind = plainKind(rows[s], c.a - base), sel = window.getSelection();
    if (sel && sel.rangeCount) {
      const r = sel.getRangeAt(0).cloneRange();
      r.collapse(true);
      const q = r.getClientRects()[0] || (page.current.children[s] || page.current).getBoundingClientRect();
      top = q.top - box.current.getBoundingClientRect().top;
    }
    if (cur.scene !== s && cur.scene >= 0) setSaid(tx('plainScene', { n: s + 1 }));
    setCur({ scene: s, kind, top });
    if (kind) props.onKind?.(kind);
    const line = lineAt(T, c.a).a;
    if (dirty.current !== null && dirty.current !== line && !composing.current) { const d = dirty.current; dirty.current = null; convertLeft(d); }
    return { at: c.a, top, collapsed: c.a === c.b };
  }
  useEffect(() => {
    const on = () => { if (page.current && document.activeElement === page.current) where(); };
    document.addEventListener('selectionchange', on);
    return () => document.removeEventListener('selectionchange', on);
  });
  /* @ or # at the start of a word opens the cast or the places under the line */
  function lookUp() {
    const w = where();
    if (!w || !w.collapsed) { if (list) setList(null); return; }
    const T = m().text, before = T.slice(lineAt(T, w.at).a, w.at), x = before.match(/([@#])([\p{L}\p{N}’' -]{0,30})$/u);
    if (!x || (x.index! > 0 && !/\s|\(/.test(before.charAt(x.index! - 1)))) { if (list) setList(null); return; }
    const pool = props.mentions?.[x[1] === '@' ? 'cast' : 'places'] || [], q = x[2].toLowerCase();
    const items = pool.filter((p) => p.name.toLowerCase().includes(q)).slice(0, 8);
    setList(items.length ? { trigger: x[1] as '@' | '#', start: w.at - x[0].length, end: w.at, items, active: 0, top: w.top } : null);
  }
  function choose(item: ScreenplayMention) {
    const L = list;
    if (!L) return;
    /* The id picked goes in at this mention's place among the same name's mentions */
    const given: PlainIds = L.trigger === '@' ? { [item.name]: [item.id] } : {};
    setList(null);
    change(L.start, L.end, L.trigger + item.name + ' ', { ids: given });
  }
  function undo(back: boolean) {
    const H = hist.current, from = back ? H.back : H.fwd, to = back ? H.fwd : H.back;
    if (!from.length) return;
    to.push(keep());
    const st = from.pop()!;
    H.typing = 0;
    H.deleting = 0;
    dirty.current = null;
    m().text = st.text;
    m().ids = st.ids;
    emit();
    draw(st.a, st.b);
  }
  function keys(e: KeyboardEvent<HTMLDivElement>) {
    if (list) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const n = list.items.length;
        setList({ ...list, active: (list.active + (e.key === 'ArrowDown' ? 1 : n - 1)) % n });
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); choose(list.items[list.active]); return; }
      if (e.key === 'Escape') { e.preventDefault(); setList(null); return; }
    }
    const mod = e.metaKey || e.ctrlKey;
    if (mod && !e.altKey && (e.key === 'z' || e.key === 'Z')) { e.preventDefault(); undo(!e.shiftKey); return; }
    if (mod && !e.altKey && (e.key === 'y' || e.key === 'Y')) { e.preventDefault(); undo(false); }
  }
  /* The browser types a letter into one run of words; everything else is the editor's */
  function before(e: InputEvent) {
    const t = e.inputType, c = caret(), el = page.current;
    if (!c || !el) return;
    if (t === 'historyUndo' || t === 'historyRedo') { e.preventDefault(); undo(t === 'historyUndo'); return; }
    if (/^insertComposition/.test(t) || composing.current) return;
    if (t === 'insertText' && c.a === c.b) {
      const H = hist.current, now = Date.now();
      if (!H.typing || now - H.typing > 1000) push();
      H.typing = now;
      H.deleting = 0;
      return;
    }
    const rg = e.getTargetRanges?.()[0];
    /* A spelling fix with no range names its own word: the browser makes it, and the input reads it back */
    if (t === 'insertReplacementText' && !rg) { push(); hist.current.typing = 0; return; }
    e.preventDefault();
    let a = c.a, b = c.b;
    if (rg && t !== 'insertFromDrop') { a = pageOffset(el, rg.startContainer, rg.startOffset); b = pageOffset(el, rg.endContainer, rg.endOffset); }
    if (a > b) [a, b] = [b, a];
    const T = m().text;
    if (t === 'deleteByDrag') {
      /* Held until the drop, so the drop's place is read before anything is drawn again; a drop outside deletes it alone */
      drag.current = [a, b];
      setTimeout(() => { if (drag.current) { const d = drag.current; drag.current = null; change(d[0], d[1], ''); } }, 0);
      return;
    }
    let run = false;
    if (/^delete/.test(t) && a === b) {
      /* What the key removes is the browser's call (a grapheme, a word, a line as it wraps), read by moving the selection */
      let dr: { a: number; b: number } | null = null;
      const sel = window.getSelection(), g = /Word/.test(t) ? 'word' : /SoftLine/.test(t) ? 'lineboundary' : /^deleteContent/.test(t) ? 'character' : null;
      const modify = sel && (sel as Selection & { modify?: (alter: string, direction: string, granularity: string) => void }).modify;
      if (g && sel && modify) {
        modify.call(sel, 'extend', /Backward$/.test(t) ? 'backward' : 'forward', g);
        const moved = caret();
        if (moved && moved.a !== moved.b) dr = moved;
        put(a);
      }
      if (!dr) dr = deleteRange(T, a, g && modify ? (/Backward$/.test(t) ? 'deleteContentBackward' : 'deleteContentForward') : t);
      if (!dr) return;
      a = dr.a;
      b = dr.b;
      const H = hist.current, now = Date.now();
      run = /^deleteContent/.test(t) && !!H.deleting && now - H.deleting < 1000 && H.delKind === t;
      if (/^deleteContent/.test(t)) { H.delKind = t; H.delAt = now; }
    }
    if (/^delete/.test(t)) { const over = stepOverTold(T, a, b, /Backward$/.test(t)); if (over >= 0) { put(over); return; } }
    /* Backspace at the start of a scene's heading moves to the end of the scene above; it doesn't join them */
    if (/^delete/.test(t) && b === a + 1 && T.charAt(a) === '\n' && /^##[ \t]/.test(T.slice(b))) { put(/Forward$/.test(t) ? b : a); return; }
    if (t === 'insertParagraph' || t === 'insertLineBreak') { const left = lineAt(T, a).a; dirty.current = null; change(a, b, '\n', { convert: [left, left] }); return; }
    if (t === 'insertText' || t === 'insertReplacementText') { change(a, b, e.data ?? e.dataTransfer?.getData('text/plain') ?? ''); return; }
    if (t === 'insertFromPaste' || t === 'insertFromDrop' || t === 'insertFromYank') {
      /* A plain-text box gets the words in data; a rich one in dataTransfer */
      const ins = e.dataTransfer?.getData('text/plain') || e.data || '';
      if (t === 'insertFromDrop') {
        let dp: { node: Node; off: number } | null = rg ? { node: rg.startContainer, off: rg.startOffset } : null;
        const fromPoint = (document as Document & { caretRangeFromPoint?: (x: number, y: number) => Range | null }).caretRangeFromPoint;
        if (!dp && dropAt && fromPoint) {
          const cr = fromPoint.call(document, dropAt.x, dropAt.y);
          if (cr && el.contains(cr.startContainer)) dp = { node: cr.startContainer, off: cr.startOffset };
        }
        dropAt = null;
        if (dp) a = b = pageOffset(el, dp.node, dp.off);
      }
      if (t === 'insertFromDrop' && drag.current) {
        const d = drag.current;
        drag.current = null;
        if (a >= d[0] && a <= d[1]) { put(d[0], d[1]); return; }
        const moved = idsIn(m().ids, known(), T, d[0], d[1]);
        push();
        change(d[0], d[1], '', { noHistory: true, noDraw: true });
        if (a > d[1]) a -= d[1] - d[0];
        change(a, a, ins, { noHistory: true, ids: moved, convert: [lineAt(m().text, a).a, a + 1] });
        return;
      }
      change(a, b, ins, { convert: [lineAt(T, a).a, a + 1] });
      return;
    }
    if (/^delete/.test(t)) {
      change(a, b, '', { noHistory: run });
      const H = hist.current;
      if (H.delAt) { H.deleting = H.delAt; H.delAt = 0; }
    }
  }
  function clip(e: ClipboardEvent<HTMLDivElement>, cut: boolean) {
    const c = caret();
    if (!c || c.a === c.b) return;
    e.preventDefault();
    const T = m().text, words = T.slice(c.a, c.b).split('\n').filter((l) => !TOLD_LINE.test(l)).join('\n').replace(/([^\n])\n(?=##[ \t])/g, '$1\n\n');
    e.clipboardData.setData('text/plain', words);
    clipboard = { text: words, ids: idsIn(m().ids, known(), T, c.a, c.b) };
    if (cut) change(c.a, c.b, '');
  }
  /* React's onBeforeInput has no getTargetRanges, so the native event is listened to directly */
  const onBefore = useRef(before);
  onBefore.current = before;
  useEffect(() => {
    const el = page.current;
    if (!el) return undefined;
    const f = (e: Event) => onBefore.current(e as InputEvent), d = (e: DragEvent) => { dropAt = { x: e.clientX, y: e.clientY }; };
    el.addEventListener('beforeinput', f);
    el.addEventListener('drop', d, true);
    return () => { el.removeEventListener('beforeinput', f); el.removeEventListener('drop', d, true); };
  }, []);
  /* Notes stand at their line's height, one under another when two lines are close */
  useLayoutEffect(() => {
    const col = box.current?.querySelector<HTMLElement>('.sk-sped__notes');
    if (!col) return;
    let low = 0;
    const gap = parseFloat(getComputedStyle(col).rowGap) || 0;
    col.querySelectorAll<HTMLElement>('.sk-sped__note').forEach((n) => {
      const y = Math.max(Number(n.getAttribute('data-y')) || 0, low);
      n.style.top = y + 'px';
      low = y + n.offsetHeight + gap;
    });
    col.style.minHeight = low > 0 ? low + 'px' : '';
  });

  const listId = help + '-list';
  const rows = page.current ? Array.from(page.current.children) : [], top0 = box.current ? box.current.getBoundingClientRect().top : 0;
  rows.forEach((r, s) => r.classList.toggle('is-current', cur.scene === s));
  return (
    <div ref={box} className={cx('sk-sped', 'sk-sped--plain', props.className)}>
      <div className="sk-sped__gutter" aria-hidden="true">
        {rows.map((r, s) => (
          <span key={s} className={cx('sk-sped__num', cur.scene === s && 'is-current')} style={{ top: r.getBoundingClientRect().top - top0 + 'px' }}>{'#' + (s + 1)}</span>
        ))}
        {cur.kind && <span className="sk-sped__kind" style={{ top: cur.top + 'px' }}>{tx(props.kindWord[cur.kind])}</span>}
      </div>
      <div ref={page} className="sk-sped__page" contentEditable="plaintext-only" suppressContentEditableWarning role="textbox" aria-multiline="true"
        aria-label={props.label || tx('screenplayScript')} aria-describedby={help} spellCheck
        aria-controls={list ? listId : undefined} aria-activedescendant={list ? listId + '-' + list.active : undefined}
        onFocus={() => { where(); }}
        onBlur={() => {
          if (dirty.current !== null) { const d = dirty.current; dirty.current = null; convertLeft(d, true); }
          setTimeout(() => { if (document.activeElement !== page.current) setList(null); }, 120);
        }}
        onKeyDown={keys} onCopy={(e) => clip(e, false)} onCut={(e) => clip(e, true)}
        onCompositionStart={() => { const c = caret(); if (c && c.a !== c.b) change(c.a, c.b, ''); else push(); composing.current = true; }}
        onCompositionEnd={() => { composing.current = false; }}
        onInput={() => {
          const el = page.current!, T = pageText(el), c = caret(), was = m().text, ids = m().ids;
          /* A mention typed or taken out letter by letter: its id slot goes in or out where the caret is */
          if (c) known().forEach((n) => {
            const d = countMentions(T, n) - countMentions(was, n);
            if (!d) return;
            const at = countMentions(T.slice(0, c.a), n), slots = (ids[n] = ids[n] || []);
            if (d > 0) slots.splice(at - d, 0, ...new Array<string | undefined>(d));
            else slots.splice(at, -d);
          });
          m().text = T;
          emit();
          if (c) dirty.current = lineAt(T, c.a).a;
          if (!composing.current && plainRows(T).length !== el.children.length) draw(c ? c.a : undefined);
          else { drawn.current = T; rerender(); }
          lookUp();
        }} />
      <div className="sk-sped__notes">
        {notes.map((x, k) => (
          <p key={k} className="sk-sped__note" data-y={Math.max(0, x.top)}>
            <Icon name="warning" size={16} />
            <span>{tx('plainUnknownName', { name: x.name })}</span>
          </p>
        ))}
      </div>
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
      <span className="sk-sr" aria-live="polite">{said}</span>
      <span ref={lockIcon} hidden><Icon name="lock" size={16} /></span>
    </div>
  );
}
