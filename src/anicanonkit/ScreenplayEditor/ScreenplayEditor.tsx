import { forwardRef, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { cx } from '../../internal/cx';
import { useUid } from '../../internal/uid';
import { useWords, type SakugaMessages } from '../../internal/words';
import { words as ownWords } from './words';
import { mentionMarks } from './marks';
import { PlainScript } from './PlainScript';
import { ProseScript } from './ProseScript';
import { Icon } from '@anicanon/sakuga/ui';
import { KIND_CYCLE, NEXT_KIND, caretOf, nextId, parseScreenplay, placeCaret, serializeScreenplay, type BlockKind, type ScreenplayBlock, type ScreenplayMention } from './screenplay';
import '../../base.css';
import '../ScreenplayLine/ScreenplayLine.css';
import './ScreenplayEditor.css';
import { pictureNet } from '../../internal/picture';

export type { BlockKind, ScreenplayMention } from './screenplay';

export interface ScreenplayEditorProps {
  /** The scene's Markdown: `## SLUG`, then blocks parted by a blank line; cast mentions as @[Name:id]. */
  value: string;
  /** Called with the scene's Markdown at every change (prose: the stored string, then its plain text and counts). */
  onChange?: (value: string, info?: { stored: string; plain: string; words: number; chars: number }) => void;
  /** Who @ and # can name; a typed @Name of the cast is saved as its token. */
  mentions?: { cast?: ScreenplayMention[]; places?: ScreenplayMention[] };
  /** Words shown in an empty line, by kind ("INT. or EXT. · the place · the time"). */
  placeholders?: Partial<Record<BlockKind, string>>;
  /** The kind at the caret, and the kinds offered there (a heading below the top line only with `onSplit`), as they change
   *  (focus, Enter, Tab): a toolbar can show them. */
  onKind?: (kind: BlockKind, offered?: BlockKind[]) => void;
  /** Page view: a heading chosen below the top line (the Block bar through `kind`, or Enter after INT./EXT. or a transition; never
   *  Tab) opens a new scene there. One call, in place of onChange: this scene's Markdown above the line, and the new scene's from its
   *  `## ` line, to put right after it. Without it, a heading isn't offered below the top line. */
  onSplit?: (above: string, below: string) => void;
  /** A kind asked for from outside (a toolbar): the line last written in takes it, the caret where it was. */
  kind?: BlockKind;
  /** Names the group (default "Script"). */
  label?: string;
  /** The whole script as text (Markdown, a `## ` line starts each scene): value and onChange are then the whole script. Cast shows as @Name and is given back as @[Name:id]; told lines are locked rows. */
  plain?: boolean;
  /** Words for a told row in plain (default: a generic line). */
  toldLabel?: (raw: string) => string;
  /** Shows the keys under the script, not only to screen readers. */
  showKeys?: boolean;
  /** Prose with tokens (manga Script sections): value is a plain string where a mention is `@[Label:category:id]`; `@[Label:id:category]`
   *  and `@[Label:id]` (a character) are read and written back in the new form; other categories pass through. @ lists `mentions.cast`
   *  (a character with `looks` asks which, stored as "Name (Look)" with the character's id), # lists `mentions.places` grouped by
   *  category. A ref gives insert, setSelection and focus. */
  prose?: boolean;
  /** Prose: every change of the selection or caret, in stored and plain offsets; a selection that cuts a token takes the whole token. */
  onSelect?: (selection: ScreenplayProseSelection) => void;
  /** Prose: the most stored characters it holds; typing and pastes past it are cut, never inside a token. */
  maxLength?: number;
  /** Prose: shows the text and its mentions, no editing. */
  readOnly?: boolean;
  /** Prose: words shown while it's empty. */
  placeholder?: string;
  /** Extra class on the root element. */
  className?: string;
}

/** Prose: the selection or caret, in offsets of the stored string and of the plain text. */
export interface ScreenplayProseSelection {
  /** Where it starts in the stored string. */
  storedStart: number;
  /** Where it ends in the stored string. */
  storedEnd: number;
  /** The stored string it holds, tokens in their stored form. */
  selectedStoredText: string;
  /** Where it starts in the plain text. */
  plainStart: number;
  /** Where it ends in the plain text. */
  plainEnd: number;
  /** The plain text it holds, mentions as their labels. */
  selectedPlainText: string;
  /** It is a caret, holding nothing. */
  collapsed: boolean;
}

/** Prose: a mention as a token. */
export interface ScreenplayProseToken {
  /** The name it shows ("Kiko (Winter)"). */
  label: string;
  /** What it names: character, location, district or backdrop. */
  category: 'character' | 'location' | 'district' | 'backdrop' | (string & {});
  /** The id it carries. */
  id: string;
}

/** Prose: what a ref to ScreenplayEditor reaches. */
export interface ScreenplayEditorHandle {
  /** Puts the token at the caret, or over the selection, as one undo step. */
  insert(token: ScreenplayProseToken): void;
  /** Selects stored [storedStart, storedEnd), widened to whole tokens. */
  setSelection(range: { storedStart: number; storedEnd: number }): void;
  /** Puts focus in the editor. */
  focus(): void;
}

const KIND_WORD: Record<BlockKind, keyof SakugaMessages> = {
  slug: 'blockSlug', action: 'blockAction', cue: 'blockCue', paren: 'blockParen', dialogue: 'blockDialogue', transition: 'blockTransition',
};

/** The mention list open under a line: which line, the trigger, the run it replaces and the matches. */
interface Lookup {
  i: number;
  trigger: '@' | '#';
  start: number;
  end: number;
  items: ScreenplayMention[];
  active: number;
}

/**
 * ScreenplayEditor is a scene written on the page: each block is a `ScreenplayLine` of its kind, typed in place, with no box around
 * the words. It reads and writes the scene's Markdown; with `onSplit`, a heading below the top line opens a new scene. With `plain` it
 * is the whole script as one text box, a row per scene, its current block's kind in the margin; told lines are locked rows, and a
 * @Name the cast doesn't have stays plain words, marked, with a note beside it. With `prose` it is prose with cast and places as
 * tokens in it, each one piece. `showKeys` puts the keys under the script.
 *
 * Not for a scene that only reads (`ScreenplayLine`s); the prompt that makes a take (`PromptComposer`); a plain multi-line field
 * (`TextField`).
 *
 * Accessibility: A group named by `label` (default "Script") and described by its keys ("Enter starts the next block, … Escape,
 * then Tab, leaves the script"). Each block is a textbox named by its kind ("Scene heading", "Action", "Character",
 * "Parenthetical", "Dialogue", "Transition"), multi-line for action and dialogue, one Tab stop for the whole script (the block
 * last written in). A change of kind is said in a polite live region. The mention list is a listbox the line controls, its
 * active option the line's active descendant. On the page, `onKind`'s offered kinds let a Block bar hide what Tab won't reach,
 * and a heading that opens a new scene says "New scene". Plain is one multi-line textbox named by `label` (default "Script"),
 * described by the plain text's rules; moving into another scene says "Scene n", and a line that becomes a heading says "New
 * scene", politely. A told row is text ("Told at the same time…"), not a textbox and not colour alone. The @/# list is a
 * listbox the text box controls, its active option the text box's active descendant. The current scene's rule and the
 * unknown-name underline also show in forced colours, and an unknown name's note is words, not colour alone. Prose is one
 * multi-line textbox named by `label` (default "Script", aria-readonly when read-only), described by its keys ("Type @ for cast
 * or # for places. …"). A mention reads as its sign and label. The @/# list is a listbox named Cast, Places or "Outfit for
 * {name}", tied with aria-controls and aria-activedescendant; its group names are drawn, not read. The hover card is a tooltip
 * and repeats the label; nothing in it is needed to write.
 *
 * @version 1.3
 * @see README.md for when to use it, its states and its accessibility in full.
 */
export const ScreenplayEditor = forwardRef<ScreenplayEditorHandle, ScreenplayEditorProps>(function ScreenplayEditor(props, ref) {
  if (props.prose) return <ProseScript {...props} handle={ref} />;
  return props.plain ? <PlainScript {...props} kindWord={KIND_WORD} /> : <PageScript {...props} />;
});

function PageScript(props: ScreenplayEditorProps) {
  const tx = useWords(ownWords), help = useUid('sk-sped') + '-help';
  const [lines, setLines] = useState<ScreenplayBlock[]>(() => parseScreenplay(props.value));
  const last = useRef(props.value), box = useRef<HTMLDivElement>(null);
  const focusAt = useRef<{ i: number; at: number } | null>(null), current = useRef(0), leaving = useRef(false);
  const [said, setSaid] = useState('');
  const [list, setList] = useState<Lookup | null>(null);
  const lastCaret = useRef(0), told = useRef<BlockKind | null>(null);
  const cast = props.mentions?.cast || [];
  const [kindNow, setKindNow] = useState<BlockKind | null>(null);
  /* The kinds a line can take: a heading only on the top line, or anywhere when a heading can open a new scene */
  const offered = (i: number) => (i === 0 || props.onSplit ? KIND_CYCLE : KIND_CYCLE.filter((k) => k !== 'slug'));
  const toldKey = useRef('');
  const tell = (kind: BlockKind | undefined) => {
    if (!kind) return;
    const o = offered(current.current), key = kind + '|' + o.length;
    if (kind === told.current && key === toldKey.current) return;
    told.current = kind;
    toldKey.current = key;
    setKindNow(kind);
    props.onKind?.(kind, o);
  };
  const say = (kind: BlockKind) => setSaid(tx('blockNow', { kind: tx(KIND_WORD[kind]) }));
  /* A heading below the top line opens a new scene: the lines above stay here, the rest go to onSplit as the new scene */
  const split = (ls: ScreenplayBlock[], i: number) => {
    const below = ls.slice(i);
    below[0] = { ...below[0], type: 'slug' };
    const above = ls.slice(0, i), md = serializeScreenplay(above, cast);
    last.current = md;
    setLines(above);
    setSaid(tx('plainSceneOpened'));
    props.onSplit?.(md, serializeScreenplay(below, cast));
  };

  /* The lines as written: each block's text read from the page, where typing put it */
  const read = () => lines.map((l, i) => {
    const el = box.current?.querySelector<HTMLElement>(`[data-i="${i}"]`);
    return { ...l, text: el ? el.textContent || '' : l.text };
  });
  const emit = (ls: ScreenplayBlock[]) => { const md = serializeScreenplay(ls, cast); last.current = md; props.onChange?.(md); };
  const commit = (ls: ScreenplayBlock[], at: { i: number; at: number }) => { focusAt.current = at; setLines(ls); emit(ls); };

  /* A kind asked for from a toolbar: the line last written in takes it, the caret where it was */
  useEffect(() => {
    if (!props.kind) return;
    const i = current.current, l = lines[i];
    if (!l || l.type === props.kind || props.kind === told.current) return;
    if (props.kind === 'slug' && i > 0) { if (props.onSplit) split(read(), i); return; }
    const ls = read();
    ls[i] = { ...ls[i], type: props.kind, id: nextId() };
    told.current = props.kind;
    say(props.kind);
    commit(ls, { i, at: lastCaret.current });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.kind]);
  /* A value from outside (a load, an undo) replaces the lines; the value this editor wrote does not */
  useEffect(() => { if (props.value !== last.current) { last.current = props.value; setLines(parseScreenplay(props.value)); } }, [props.value]);
  useLayoutEffect(() => {
    const f = focusAt.current;
    focusAt.current = null;
    if (!f || !box.current) return;
    const el = box.current.querySelector<HTMLElement>(`[data-i="${f.i}"]`);
    if (el) { current.current = f.i; placeCaret(el, f.at); }
  });
  /* Mentions drawn over the live words, in Mention's colours */
  useEffect(() => {
    const root = box.current;
    const marks = root && mentionMarks();
    if (!root || !marks) return;
    const names = (k: 'cast' | 'places', mark: string) => (props.mentions?.[k] || []).map((m) => mark + m.name).sort((a, b) => b.length - a.length);
    let mine: [Highlight, Range][] = [];
    const paint = () => {
      mine.forEach(([hl, r]) => hl.delete(r));
      mine = [];
      root.querySelectorAll('.sk-sped__line').forEach((el) => {
        const t = el.firstChild;
        if (!t || t.nodeType !== 3) return;
        ([[names('cast', '@'), marks.cast], [names('places', '#'), marks.place]] as [string[], Highlight][]).forEach(([all, hl]) => {
          all.forEach((nm) => {
            let at = 0, k: number;
            while ((k = (t.nodeValue || '').indexOf(nm, at)) >= 0) {
              const r = document.createRange();
              r.setStart(t, k);
              r.setEnd(t, k + nm.length);
              hl.add(r);
              mine.push([hl, r]);
              at = k + nm.length;
            }
          });
        });
      });
    };
    paint();
    root.addEventListener('input', paint);
    return () => { root.removeEventListener('input', paint); mine.forEach(([hl, r]) => hl.delete(r)); };
  });

  /* @ or # at the start of a word opens the cast or the places under the line */
  function lookUp(el: HTMLElement, i: number) {
    const at = caretOf(el), before = (el.textContent || '').slice(0, at), m = before.match(/([@#])([\p{L}\p{N}’' -]{0,30})$/u);
    if (!m || (m.index! > 0 && !/\s|\(/.test(before.charAt(m.index! - 1)))) { if (list) setList(null); return; }
    const pool = props.mentions?.[m[1] === '@' ? 'cast' : 'places'] || [], q = m[2].toLowerCase();
    const items = pool.filter((p) => p.name.toLowerCase().includes(q)).slice(0, 8);
    setList(items.length ? { i, trigger: m[1] as '@' | '#', start: m.index!, end: at, items, active: 0 } : null);
  }
  function choose(item: ScreenplayMention) {
    if (!list) return;
    const ls = read(), l = ls[list.i], text = l.text.slice(0, list.start) + list.trigger + item.name + ' ' + l.text.slice(list.end);
    ls[list.i] = { ...l, text, id: nextId() };
    setList(null);
    commit(ls, { i: list.i, at: list.start + item.name.length + 2 });
  }
  function keys(e: KeyboardEvent<HTMLDivElement>, i: number) {
    const el = e.currentTarget;
    if (list && list.i === i) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const n = list.items.length;
        setList({ ...list, active: (list.active + (e.key === 'ArrowDown' ? 1 : n - 1)) % n });
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); choose(list.items[list.active]); return; }
      if (e.key === 'Escape') { e.preventDefault(); setList(null); return; }
    }
    /* Escape, then Tab, leaves the script: inside it Tab changes a block's kind */
    if (e.key === 'Escape') { leaving.current = true; setSaid(''); return; }
    if (e.key === 'Tab' && !leaving.current) {
      e.preventDefault();
      const ls = read(), l = ls[i];
      /* Tab never reaches a heading below the top line, so a key can't split a scene by surprise */
      const cyc = i > 0 ? KIND_CYCLE.filter((x) => x !== 'slug') : KIND_CYCLE, k = cyc.indexOf(l.type);
      const next = cyc[(Math.max(0, k) + (e.shiftKey ? cyc.length - 1 : 1)) % cyc.length];
      ls[i] = { ...l, type: next, id: nextId() };
      say(next);
      tell(next);
      commit(ls, { i, at: caretOf(el) });
      return;
    }
    if (e.key === 'Enter' && e.shiftKey) { e.preventDefault(); document.execCommand('insertText', false, '\n'); return; }
    if (e.key === 'Enter') {
      e.preventDefault();
      const ls = read(), l = ls[i], at = caretOf(el);
      const head = l.text.slice(0, at), tail = l.text.slice(at);
      let type = NEXT_KIND[l.type];
      if (type === 'slug' && !props.onSplit) type = 'action';
      ls[i] = { ...l, text: head, id: nextId() };
      /* An action that begins INT. or EXT. becomes a heading on Enter: on the top line this scene's, below it a new scene's (with
         nowhere to open one, it stays action) */
      if (l.type === 'action' && /^(INT\.|EXT\.|I\/E\.)\s+/i.test(head.trim()) && !head.includes('\n')) {
        if (i > 0 && props.onSplit) {
          if (tail) ls.splice(i + 1, 0, { id: nextId(), type: 'action', text: tail });
          split(ls, i);
          return;
        }
        if (i === 0) { ls[i] = { ...ls[i], type: 'slug' }; type = 'action'; }
      }
      ls.splice(i + 1, 0, { id: nextId(), type, text: tail });
      if (type === 'slug') { split(ls, i + 1); return; }
      tell(type);
      say(type);
      commit(ls, { i: i + 1, at: 0 });
      return;
    }
    if (e.key === 'Backspace' && i > 0 && caretOf(el) === 0 && window.getSelection()?.isCollapsed) {
      e.preventDefault();
      const ls = read(), prev = ls[i - 1], join = prev.text.length;
      ls[i - 1] = { ...prev, text: prev.text + ls[i].text, id: nextId() };
      ls.splice(i, 1);
      commit(ls, { i: i - 1, at: join });
      return;
    }
    if (e.key === 'ArrowUp' && i > 0 && caretOf(el) === 0) {
      e.preventDefault();
      const pe = box.current?.querySelector<HTMLElement>(`[data-i="${i - 1}"]`);
      if (pe) placeCaret(pe, (pe.textContent || '').length);
      return;
    }
    if (e.key === 'ArrowDown' && i < lines.length - 1 && caretOf(el) === (el.textContent || '').length) {
      e.preventDefault();
      const ne = box.current?.querySelector<HTMLElement>(`[data-i="${i + 1}"]`);
      if (ne) placeCaret(ne, 0);
    }
  }

  const listId = help + '-list';
  const listTop = () => {
    const el = list && box.current?.querySelector<HTMLElement>(`[data-i="${list.i}"]`);
    return el ? el.offsetTop + el.offsetHeight + 'px' : 0;
  };
  return (
    <div ref={box} className={cx('sk-sped', props.className)} role="group" aria-label={props.label || tx('screenplayScript')} aria-describedby={help}>
      {lines.map((l, i) => (
        <div key={l.id} data-i={i} className={cx('sk-spl', 'sk-spl--' + l.type, 'sk-sped__line', !l.text && 'is-empty')}
          contentEditable suppressContentEditableWarning role="textbox" aria-multiline={l.type === 'action' || l.type === 'dialogue' ? 'true' : 'false'}
          aria-label={tx(KIND_WORD[l.type])} tabIndex={i === current.current ? 0 : -1} spellCheck
          data-placeholder={props.placeholders?.[l.type] || undefined}
          aria-controls={list && list.i === i ? listId : undefined} aria-activedescendant={list && list.i === i ? listId + '-' + list.active : undefined}
          onFocus={() => { current.current = i; leaving.current = false; tell(lines[i]?.type); }}
          onKeyUp={(e) => { lastCaret.current = caretOf(e.currentTarget); }}
          onMouseUp={(e) => { lastCaret.current = caretOf(e.currentTarget); }}
          onBlur={() => { if (list && list.i === i) setTimeout(() => setList(null), 120); }}
          onKeyDown={(e) => keys(e, i)}
          onInput={(e) => { const el = e.currentTarget; el.classList.toggle('is-empty', !el.textContent); emit(read()); lookUp(el, i); }}>{l.text}</div>
      ))}
      {list && (
        <div id={listId} role="listbox" className="sk-sped__list" style={{ top: listTop() }}>
          {list.items.map((it, k) => (
            <div key={it.id || it.name} id={listId + '-' + k} role="option" aria-selected={k === list.active ? 'true' : 'false'} className={cx('sk-sped__opt', k === list.active && 'is-active')}
              onMouseDown={(e) => { e.preventDefault(); choose(it); }}>
              {it.image ? <img {...pictureNet} src={it.image} alt="" /> : <Icon name={list.trigger === '@' ? 'characters' : 'backdrops'} size={16} />}
              <span>{list.trigger + it.name}</span>
            </div>
          ))}
        </div>
      )}
      {props.showKeys && <p className="sk-sped__keys">{tx('screenplayKeys', { next: tx(KIND_WORD[NEXT_KIND[kindNow || 'action']]) })}</p>}
      <span id={help} className="sk-sr">{tx('screenplayHelp')}</span>
      <span className="sk-sr" aria-live="polite">{said}</span>
    </div>
  );
}
