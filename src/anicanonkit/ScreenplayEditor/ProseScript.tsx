import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent, type MouseEvent, type Ref } from 'react';
import { cx } from '../../internal/cx';
import { useUid } from '../../internal/uid';
import { useWords, type SakugaMessages } from '../../internal/words';
import { Icon } from '@anicanon/sakuga/ui';
import { words as ownWords } from './words';
import { capped, drawPage, inToken, offsetOf, piecesOf, plainOf, pointOf, readPage, storedOf, toPlain, widen } from './prose';
import type { ScreenplayEditorHandle, ScreenplayEditorProps, ScreenplayProseToken } from './ScreenplayEditor';
import type { ScreenplayMention } from './screenplay';
import '../Mention/Mention.css';

const MIME = 'application/x-sakuga-mentions';
const GROUP_WORD: Record<string, keyof SakugaMessages> = { location: 'mentionPlaces', district: 'proseDistricts', backdrop: 'proseBackdrops' };

interface Item extends ScreenplayProseToken { image?: string; looks?: { name: string }[]; look?: string; group?: string | null }
interface List { trigger: string; start: number; end: number; items: Item[]; active: number; top: number; step?: Item }
interface Card { el: Element; item: ScreenplayMention; top: number; left: number }
type Range2 = { a: number; b: number };

/** Prose with tokens: one page of plain text where each mention is a token, never typed into, split or half selected. */
export function ProseScript(props: ScreenplayEditorProps & { handle?: Ref<ScreenplayEditorHandle> }) {
  const tx = useWords(ownWords), help = useUid('sk-prose') + '-help';
  const box = useRef<HTMLDivElement>(null), page = useRef<HTMLDivElement>(null);
  const stored = useRef(storedOf(piecesOf(props.value))), last = useRef(props.value);
  const hist = useRef<{ back: { text: string; a: number; b: number }[]; fwd: { text: string; a: number; b: number }[]; burst: number }>({ back: [], fwd: [], burst: 0 });
  const composing = useRef(false), sel = useRef<Range2>({ a: stored.current.length, b: stored.current.length }), told = useRef('');
  const [list, setList] = useState<List | null>(null), [card, setCard] = useState<Card | null>(null), [empty, setEmpty] = useState(!stored.current);
  const live = useRef({ props, list, card });
  live.current = { props, list, card };

  const pieces = () => piecesOf(stored.current);
  const find = (cat: string | null, id: string | null) => {
    const m = props.mentions || {};
    return ((cat === 'character' ? m.cast : m.places) || []).find((x) => x.id === id);
  };
  const info = () => {
    const plain = plainOf(pieces()), w = plain.trim() ? plain.trim().split(/\s+/).length : 0;
    return { stored: stored.current, plain, words: w, chars: plain.length };
  };
  const emit = () => { last.current = stored.current; setEmpty(!stored.current); live.current.props.onChange?.(stored.current, info()); };
  const caret = (): Range2 | null => {
    const s = window.getSelection();
    if (!s || !s.rangeCount || !page.current || !page.current.contains(s.anchorNode)) return null;
    const r = s.getRangeAt(0);
    return { a: offsetOf(page.current, r.startContainer, r.startOffset, false), b: offsetOf(page.current, r.endContainer, r.endOffset, true) };
  };
  const put = (a: number, b?: number) => {
    const s = window.getSelection();
    if (!page.current || !s) return;
    const r = document.createRange(), p = pointOf(page.current, a), q = b === undefined || b === a ? p : pointOf(page.current, b);
    r.setStart(p.node, p.off); r.setEnd(q.node, q.off); s.removeAllRanges(); s.addRange(r);
  };
  const report = (a: number, b: number) => {
    sel.current = { a, b };
    const onSelect = live.current.props.onSelect;
    if (!onSelect) return;
    const P = pieces(), pa = toPlain(P, a), pb = toPlain(P, b), key = a + ':' + b + ':' + stored.current.length;
    if (told.current === key) return;
    told.current = key;
    onSelect({ storedStart: a, storedEnd: b, selectedStoredText: stored.current.slice(a, b), plainStart: pa, plainEnd: pb, selectedPlainText: plainOf(P).slice(pa, pb), collapsed: a === b });
  };
  const draw = (a?: number, b?: number) => {
    if (!page.current) return;
    drawPage(page.current, pieces());
    if (a !== undefined && document.activeElement === page.current) put(a, b);
  };
  const push = () => {
    const H = hist.current;
    H.back.push({ text: stored.current, a: sel.current.a, b: sel.current.b });
    if (H.back.length > 200) H.back.shift();
    H.fwd = [];
  };
  /* Every edit the editor makes: [a, b) of the stored string becomes ins, as one undo step, capped by maxLength */
  const change = (a: number, b: number, ins: string) => {
    ({ a, b } = widen(pieces(), a, b));
    const T = stored.current, max = live.current.props.maxLength, room = max ? max - (T.length - (b - a)) : Infinity;
    ins = capped(storedOf(piecesOf(String(ins).replace(/\r/g, ''))), room);
    if (!ins && a === b) return;
    push();
    hist.current.burst = 0;
    stored.current = T.slice(0, a) + ins + T.slice(b);
    const at = a + ins.length;
    sel.current = { a: at, b: at };
    emit(); draw(at); report(at, at);
  };
  const undo = (back: boolean) => {
    const H = hist.current, from = back ? H.back : H.fwd, to = back ? H.fwd : H.back;
    if (!from.length) return;
    const c = caret() || sel.current;
    to.push({ text: stored.current, a: c.a, b: c.b });
    const st = from.pop()!;
    H.burst = 0;
    stored.current = st.text;
    emit(); draw(st.a, st.b); report(st.a, st.b);
  };
  /* space: a space after the token unless a space or a mark follows; before: a space ahead of it after anything but a space or a line start */
  const insertToken = (t: ScreenplayProseToken, a: number, b: number, space?: boolean, before?: boolean) => {
    let s = '@[' + t.label + ':' + (t.category || 'character') + ':' + t.id + ']';
    if (space) { const after = stored.current.charAt(b); if (!after || !/[\s.,;:!?)’”]/.test(after)) s += ' '; }
    if (before && a > 0 && !/\s/.test(stored.current.charAt(a - 1))) s = ' ' + s;
    change(a, b, s);
  };

  useImperativeHandle(props.handle, () => ({
    insert(t) {
      const c = (document.activeElement === page.current && caret()) || sel.current;
      if (page.current && !live.current.props.readOnly) { page.current.focus(); insertToken(t, c.a, c.b, false, true); }
    },
    setSelection(r) {
      const n = stored.current.length, clamp = (x: number) => Math.max(0, Math.min(x, n));
      const W = widen(pieces(), clamp(r.storedStart), clamp(r.storedEnd));
      if (page.current) { page.current.focus(); put(W.a, W.b); }
      report(W.a, W.b);
    },
    focus() { page.current?.focus(); },
  }));

  useEffect(() => {
    if (props.value === last.current) return;
    last.current = props.value;
    stored.current = storedOf(piecesOf(props.value));
    hist.current = { back: [], fwd: [], burst: 0 };
    const n = stored.current.length;
    sel.current = { a: Math.min(sel.current.a, n), b: Math.min(sel.current.b, n) };
    setEmpty(!stored.current);
    draw();
  }, [props.value]); // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => { draw(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /* The selection given out on every change; one that cuts a token takes the whole token */
  useEffect(() => {
    const on = () => {
      const s = window.getSelection();
      if (!page.current || composing.current || !s || !s.rangeCount || !page.current.contains(s.anchorNode)) return;
      const c = caret();
      if (!c) return;
      const r = s.getRangeAt(0);
      if (!s.isCollapsed && (inToken(r.startContainer) || inToken(r.endContainer))) put(c.a, c.b);
      report(c.a, c.b);
    };
    document.addEventListener('selectionchange', on);
    return () => document.removeEventListener('selectionchange', on);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /* Typing is the browser's; whatever touches a token, a line break, a paste and undo are the editor's. React's onBeforeInput
     carries no inputType, so the native event is read. */
  useEffect(() => {
    const el = page.current;
    if (!el) return;
    const f = (e: Event) => before(e as InputEvent);
    el.addEventListener('beforeinput', f);
    return () => el.removeEventListener('beforeinput', f);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function lookUp() {
    const open = live.current.list, c = caret();
    if (!c || c.a !== c.b || composing.current) { if (open) setList(null); return; }
    const T = stored.current, from = Math.max(T.lastIndexOf('\n', c.a - 1) + 1, T.lastIndexOf(']', c.a - 1) + 1), text = T.slice(from, c.a);
    const m = text.match(/([@#])([\p{L}\p{N}’' -]{0,30})$/u);
    if (!m || (m.index! > 0 && !/\s|\(/.test(text.charAt(m.index! - 1))) || (m[2] && /^\s/.test(m[2]))) { if (open) setList(null); return; }
    const q = m[2].toLowerCase(), M = live.current.props.mentions || {}, hit = (x: ScreenplayMention) => x.name.toLowerCase().includes(q), items: Item[] = [];
    if (m[1] === '@') (M.cast || []).filter(hit).slice(0, 8).forEach((x) => items.push({ label: x.name, category: 'character', id: x.id, image: x.image, looks: x.looks }));
    else ['location', 'district', 'backdrop'].forEach((cat) => {
      (M.places || []).filter((x) => (x.category || 'location') === cat && hit(x)).slice(0, 6)
        .forEach((x, k) => items.push({ label: x.name, category: cat, id: x.id, image: x.image, group: k === 0 ? cat : null }));
    });
    let top = 0;
    const s = window.getSelection();
    if (s && s.rangeCount && box.current) {
      const rr = s.getRangeAt(0).cloneRange(); rr.collapse(true);
      const qr = rr.getClientRects?.()[0];
      if (qr) top = qr.bottom - box.current.getBoundingClientRect().top;
    }
    setList(items.length ? { trigger: m[1], start: c.a - m[0].length, end: c.a, items, active: 0, top } : null);
  }

  function choose(it: Item) {
    const L = live.current.list;
    if (!L) return;
    if (it.looks && it.looks.length && !L.step) {
      const items: Item[] = [{ label: it.label, category: 'character', id: it.id, image: it.image, look: tx('outfitDefault') }]
        .concat(it.looks.map((o) => ({ label: it.label + ' (' + o.name + ')', category: 'character', id: it.id, image: it.image, look: o.name })));
      setList({ ...L, step: it, items, active: 0 });
      return;
    }
    setList(null);
    insertToken(it, L.start, L.end, true);
  }

  function keys(e: KeyboardEvent<HTMLDivElement>) {
    const L = live.current.list;
    if (L && !e.nativeEvent.isComposing) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const n = L.items.length;
        setList({ ...L, active: (L.active + (e.key === 'ArrowDown' ? 1 : n - 1)) % n });
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); choose(L.items[L.active]); return; }
      if (e.key === 'Escape') { e.preventDefault(); setList(null); return; }
    }
    if ((e.metaKey || e.ctrlKey) && !e.altKey && (e.key === 'z' || e.key === 'Z' || e.key === 'y')) { e.preventDefault(); undo(e.key === 'y' ? false : !e.shiftKey); }
  }

  function before(e: InputEvent) {
    const t = e.inputType || '', P0 = live.current.props;
    if (P0.readOnly) { e.preventDefault(); return; }
    if (t === 'historyUndo' || t === 'historyRedo') { e.preventDefault(); undo(t === 'historyUndo'); return; }
    if (composing.current || e.isComposing || /^insertComposition/.test(t)) return;
    const c = caret();
    if (!c) return;
    if (t === 'insertFromDrop') { e.preventDefault(); return; }
    if (t === 'insertFromPaste' || (t === 'insertReplacementText' && e.dataTransfer)) return;
    if (t === 'insertParagraph' || t === 'insertLineBreak') { e.preventDefault(); change(c.a, c.b, '\n'); return; }
    if (/^delete/.test(t)) {
      const P = pieces();
      let W = c;
      if (c.a === c.b && /^deleteContent/.test(t)) {
        const back = /Backward$/.test(t);
        let s = 0;
        for (const p of P) {
          const len = p.tok ? p.tok.stored.length : p.text.length;
          if (p.tok && ((back && s + len === c.a) || (!back && s === c.a))) { W = { a: s, b: s + len }; break; }
          s += len;
        }
      }
      if (W !== c || (P.some((p) => p.tok) && c.a !== c.b)) { e.preventDefault(); change(W.a, W.b, ''); }
      else { const H = hist.current; if (H.burst !== 2) { push(); H.burst = 2; } }
      return;
    }
    if (t === 'insertText' || t === 'insertReplacementText') {
      const ins = e.data || (e.dataTransfer && e.dataTransfer.getData('text/plain')) || '';
      if (P0.maxLength && stored.current.length - (c.b - c.a) + ins.length > P0.maxLength) { e.preventDefault(); return; }
      if (c.a !== c.b) { e.preventDefault(); change(c.a, c.b, ins); return; }
      const H = hist.current;
      if (H.burst !== 1 || /\s/.test(ins)) { push(); H.burst = 1; }
    }
  }

  function paste(e: ClipboardEvent<HTMLDivElement>) {
    e.preventDefault();
    if (props.readOnly) return;
    const d = e.clipboardData, text = d.getData(MIME) || d.getData('text/plain') || '', c = caret() || sel.current;
    change(c.a, c.b, text);
  }

  function clip(e: ClipboardEvent<HTMLDivElement>, cut: boolean) {
    const c = caret();
    if (!c || c.a === c.b) return;
    e.preventDefault();
    const W = widen(pieces(), c.a, c.b), P = piecesOf(stored.current.slice(W.a, W.b));
    e.clipboardData.setData('text/plain', plainOf(P));
    e.clipboardData.setData(MIME, storedOf(P));
    if (cut && !props.readOnly) change(W.a, W.b, '');
  }

  function after() {
    if (!page.current) return;
    const T = readPage(page.current), c = caret();
    if (T === stored.current) { lookUp(); return; }
    stored.current = storedOf(piecesOf(T));
    const odd = Array.prototype.some.call(page.current.childNodes, (k: Node) => k instanceof Element && !(k.getAttribute('data-tok') || k.nodeName === 'BR'));
    if (odd || T !== stored.current) draw(c ? c.a : undefined);
    emit();
    if (c) report(c.a, c.b);
    lookUp();
  }

  function hover(e: MouseEvent<HTMLDivElement>) {
    const t = e.target instanceof Element ? e.target.closest('[data-tok]') : null;
    if (!t || !box.current) { if (card) setCard(null); return; }
    const x = find(t.getAttribute('data-cat'), t.getAttribute('data-id')), r = t.getBoundingClientRect(), b = box.current.getBoundingClientRect();
    if (!x || (!x.image && !x.line)) { if (card) setCard(null); return; }
    if (card && card.el === t) return;
    setCard({ el: t, item: x, top: r.bottom - b.top + 6, left: Math.max(0, r.left - b.left) });
  }

  const listId = help + '-list';
  return (
    <div ref={box} className={cx('sk-sped', 'sk-prose', props.readOnly && 'is-readonly', props.className)} onMouseOver={hover} onMouseLeave={() => setCard(null)}>
      <div
        ref={page}
        className="sk-sped__page sk-prose__page"
        contentEditable={props.readOnly ? 'false' : ('plaintext-only' as unknown as boolean)}
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-readonly={props.readOnly ? 'true' : undefined}
        aria-label={props.label || tx('screenplayScript')}
        aria-describedby={help}
        aria-placeholder={props.placeholder || undefined}
        spellCheck
        tabIndex={props.readOnly ? 0 : undefined}
        aria-controls={list ? listId : undefined}
        aria-activedescendant={list ? listId + '-' + list.active : undefined}
        onKeyDown={keys}
        onPaste={paste}
        onCopy={(e) => clip(e, false)}
        onCut={(e) => clip(e, true)}
        onBlur={() => { setTimeout(() => { if (document.activeElement !== page.current) setList(null); }, 120); }}
        onCompositionStart={() => {
          composing.current = true;
          setList(null);
          const c = caret();
          if (c && c.a !== c.b) change(c.a, c.b, ''); else push();
          hist.current.burst = 0;
        }}
        onCompositionEnd={() => { composing.current = false; setTimeout(after, 0); }}
        onInput={(e) => { if (composing.current || (e.nativeEvent as InputEvent).isComposing) return; after(); }}
      />
      {empty && props.placeholder && <span className="sk-prose__placeholder" aria-hidden="true">{props.placeholder}</span>}
      {list && (
        <div id={listId} role="listbox" aria-label={list.step ? tx('outfitFor', { name: list.step.label }) : tx(list.trigger === '@' ? 'mentionCast' : 'mentionPlaces')} className="sk-sped__list" style={{ top: list.top + 4 + 'px', left: 0 }}>
          {list.step && <div className="sk-prose__group" aria-hidden="true">{tx('outfitFor', { name: list.step.label })}</div>}
          {list.items.map((it, k) => {
            const opt = (
              <div
                key={it.category + it.id + (it.look || '')}
                id={listId + '-' + k}
                role="option"
                aria-selected={k === list.active ? 'true' : 'false'}
                className={cx('sk-sped__opt', k === list.active && 'is-active')}
                onMouseDown={(e) => { e.preventDefault(); choose(it); }}
              >
                {it.image ? <img src={it.image} alt="" /> : <Icon name={it.category === 'character' ? 'characters' : 'backdrops'} size={16} />}
                <span>{list.step ? it.look : list.trigger + it.label}</span>
                {!list.step && it.looks && it.looks.length ? <Icon name="chevron-right" size={16} className="sk-prose__more" /> : null}
              </div>
            );
            return it.group
              ? [<div key={'g' + it.group} className="sk-prose__group" aria-hidden="true">{tx(GROUP_WORD[it.group])}</div>, opt]
              : opt;
          })}
        </div>
      )}
      {card && (
        <div className="sk-prose__card" role="tooltip" style={{ top: card.top + 'px', left: card.left + 'px' }}>
          {card.item.image && <img src={card.item.image} alt="" />}
          <span><b>{card.item.name}</b>{card.item.line && <small>{card.item.line}</small>}</span>
        </div>
      )}
      <span id={help} className="sk-sr">{tx('proseKeys')}</span>
    </div>
  );
}
