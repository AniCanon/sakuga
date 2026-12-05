/* Plain 1.2: the whole script as the Markdown AniCanon reads, the MCP writes and Maki drafts, in one text box. The model is the scenes
   joined by one line break; a `## ` line opens a scene, as the server splits them. Cast shows as @Name and goes back as @[Name:id],
   each name's ids kept in the order they were written; a @Name the cast doesn't have stays plain words. A told line
   (<!-- at-the-same-time: … -->) is a locked row: never typed over, cut, copied or pasted. */
import { parseScreenplay, type BlockKind, type ScreenplayMention } from './screenplay';

/** Each cast name's ids, in the order its mentions are written. */
export type PlainIds = Record<string, (string | undefined)[]>;

/** The script read for plain: its words as one text, scenes joined by one line break, and each cast name's ids. */
export interface PlainModel {
  ids: PlainIds;
  text: string;
}

/** A piece of a scene row: words, or a told line, locked. */
export type PlainPiece = { text: string; told?: undefined } | { told: string; text?: undefined };

/** A told line, alone on its line. */
export const TOLD_LINE = /^[ \t]*<!--\s*at-the-same-time:[^\n]*-->[ \t]*$/;
const LONE = /^(INT\.|EXT\.|INT\.?\s*\/\s*EXT\.?|EXT\.?\s*\/\s*INT\.?|I\/E\.)\s+\S/i;
const SPLIT = /\n(?=##[ \t])/;
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const mention = (name: string) => new RegExp('@' + escape(name) + '(?![\\p{L}\\p{N}])', 'gu');
/* A scene as the page keeps it: no blank lines at its ends, a bare heading written `## ` with its space */
const tidy = (sc: string) => sc.replace(/^\n+/, '').replace(/\s+$/, '').replace(/^##$/, '## ');

/** The whole script's Markdown as plain words, cast as @Name with their ids kept beside. */
export function readPlain(md: string | null | undefined): PlainModel {
  const ids: PlainIds = {};
  const text = String(md || '').replace(/\r/g, '').replace(/@\[([^\]:\n]+):([^\]\n]*)\]/g, (_m, name: string, id: string) => {
    (ids[name] = ids[name] || []).push(id);
    return '@' + name;
  });
  return { ids, text: text.split(SPLIT).map(tidy).filter((sc) => sc.trim()).join('\n') };
}

/**
 * The words back as the script's Markdown, a blank line between scenes: each @Name of the cast as its token, taking the ids it had in
 * order, then the first of the cast by that name; a name the cast doesn't have stays plain words.
 */
export function writePlain(text: string, ids: PlainIds, cast: ScreenplayMention[] = []): string {
  const md = text.split(SPLIT).map(tidy).filter((sc) => sc.trim()).join('\n\n');
  const byLength = cast.slice().sort((a, b) => b.name.length - a.name.length);
  if (!byLength.length) return md;
  const first: Record<string, string> = {}, used: Record<string, number> = {};
  byLength.forEach((c) => { if (!(c.name in first)) first[c.name] = c.id; });
  return md.replace(new RegExp('@(' + byLength.map((c) => escape(c.name)).join('|') + ')(?![\\p{L}\\p{N}])', 'gu'), (_m, name: string) => {
    const k = used[name] || 0;
    used[name] = k + 1;
    return '@[' + name + ':' + ((ids[name] || [])[k] || first[name]) + ']';
  });
}

/** The scene rows of the words: a `## ` line starts one. */
export const plainRows = (text: string) => text.split(SPLIT);

/** A scene row cut into its words and its told lines. */
export function plainPieces(scene: string): PlainPiece[] {
  const out: PlainPiece[] = [];
  let buf: string | null = null;
  scene.split('\n').forEach((l) => {
    if (TOLD_LINE.test(l)) {
      if (buf !== null) out.push({ text: buf });
      buf = null;
      out.push({ told: l.trim() });
    } else buf = buf === null ? l : buf + '\n' + l;
  });
  if (buf !== null) out.push({ text: buf });
  return out;
}

/** What the line at [at] in a scene's words is, read the way the parser reads it: the block around it, and its line in that block. */
export function plainKind(text: string, at: number): BlockKind | null {
  let start = text.lastIndexOf('\n\n', at - 1), end = text.indexOf('\n\n', at);
  start = start < 0 ? 0 : start + 2;
  if (end < 0) end = text.length;
  let block = text.slice(start, end), row = text.slice(start, at).split('\n').length - 1;
  if (!block.trim()) return null;
  if (/^##[ \t]/.test(block)) {
    if (row === 0) return 'slug';
    block = block.split('\n').slice(1).join('\n');
    row -= 1;
    if (!block.trim()) return 'action';
  }
  const lines = block.split('\n').filter((l) => !TOLD_LINE.test(l));
  /* Read behind a heading of its own, so a lone INT./EXT. below the top reads as the action it is */
  const res = parseScreenplay('## \n\n' + lines.join('\n')).slice(1);
  if (!res.length) return null;
  if (res[0].type === 'cue') return row === 0 ? 'cue' : res[1] && res[1].type === 'paren' && row === 1 ? 'paren' : 'dialogue';
  return res[0].type;
}

/** The line around [at]: where it starts, and where it ends (its line break, or the end). */
export function lineAt(text: string, at: number) {
  const a = text.lastIndexOf('\n', at - 1) + 1, b = text.indexOf('\n', at);
  return { a, b: b < 0 ? text.length : b };
}

/**
 * What a collapsed delete removes when the browser can't say: a character (a whole surrogate pair), a word, or to the line's edge,
 * by the input type. Null when there is nothing that way.
 */
export function deleteRange(T: string, at: number, type: string): { a: number; b: number } | null {
  const back = /Backward$/.test(type), L = lineAt(T, at);
  let a = at, b = at;
  if (/^deleteContent/.test(type)) {
    if (back) { if (!at) return null; a = at - (/[\uDC00-\uDFFF]/.test(T.charAt(at - 1)) && at > 1 ? 2 : 1); }
    else { if (at >= T.length) return null; b = at + (/[\uD800-\uDBFF]/.test(T.charAt(at)) ? 2 : 1); }
  } else if (/^deleteWord/.test(type)) {
    if (back) {
      if (at === L.a) { if (!at) return null; a = at - 1; }
      else {
        const head = T.slice(L.a, at);
        let k = head.length;
        while (k && /\s/.test(head.charAt(k - 1))) k--;
        while (k && !/\s/.test(head.charAt(k - 1))) k--;
        a = L.a + k;
      }
    } else if (at === L.b) { if (at >= T.length) return null; b = at + 1; }
    else {
      const tail = T.slice(at, L.b);
      let j = 0;
      while (j < tail.length && /\s/.test(tail.charAt(j))) j++;
      while (j < tail.length && !/\s/.test(tail.charAt(j))) j++;
      b = at + j;
    }
  } else if (/Line/.test(type)) {
    if (back) { if (at === L.a) { if (!at) return null; a = at - 1; } else a = L.a; }
    else if (at === L.b) { if (at >= T.length) return null; b = at + 1; }
    else b = L.b;
  } else return null;
  return { a, b };
}

/**
 * A delete of [a, b) that reaches a told row steps over it instead: where the caret goes, past the row the way the key deletes, or
 * -1 when no told row is in reach. The row is locked, and the line breaks around it are its own.
 */
export function stepOverTold(T: string, a: number, b: number, back: boolean): number {
  for (let i = a; i <= b && i <= T.length;) {
    const L = lineAt(T, i);
    if (TOLD_LINE.test(T.slice(L.a, L.b))) {
      if (a >= L.a - 1 && b <= L.b + 1) return back ? Math.max(0, L.a - 1) : Math.min(T.length, L.b + 1);
      return -1;
    }
    i = L.b + 1;
  }
  return -1;
}

/** A lone INT./EXT. line around [at]: alone in its block, at a scene's top or after an empty line, and not a heading yet. */
export function loneHeading(text: string, at: number): { a: number; b: number } | null {
  const L = lineAt(text, at), line = text.slice(L.a, L.b);
  if (!LONE.test(line.trim()) || /^##/.test(line)) return null;
  const prev = L.a === 0 ? '' : text.slice(text.lastIndexOf('\n', L.a - 2) + 1, L.a - 1);
  const next = L.b >= text.length ? '' : text.slice(L.b + 1, lineAt(text, L.b + 1).b);
  const atTop = L.a === 0 || /^##[ \t]/.test(text.slice(L.a));
  return (atTop || !prev.trim()) && (!next.trim() || /^##[ \t]/.test(next)) && !/^##[ \t]/.test(prev) ? L : null;
}

/**
 * Ids follow their mentions by place, through an edit that makes [a, b) of [T] into [ins]: a mention before the edit, or after it
 * (moved by the change in length), that still reads as the same name keeps its id. A mention the edit touched or made takes the ids
 * given (a pick, a paste of this editor's own copy), or the ids the edit took away when the count matches, or none.
 */
export function editIds(ids: PlainIds, names: string[], T: string, a: number, b: number, ins: string, given?: PlainIds | null) {
  const N = T.slice(0, a) + ins + T.slice(b), d = ins.length - (b - a);
  names.forEach((n) => {
    const re = mention(n);
    const spans = (x: string) => { const o: [number, number][] = []; re.lastIndex = 0; for (let m = re.exec(x); m; m = re.exec(x)) o.push([m.index, m.index + m[0].length]); return o; };
    const was = spans(T), now = spans(N);
    if (!was.length && !now.length) return;
    const list = ids[n] || [], at: Record<string, number> = {}, out: (string | undefined)[] = new Array(now.length), held: Record<number, boolean> = {}, lost: (string | undefined)[] = [];
    now.forEach((s, k) => { at[s[0] + ':' + s[1]] = k; });
    was.forEach((s, k) => {
      const t = s[1] <= a ? s : s[0] >= b ? [s[0] + d, s[1] + d] : null, j = t ? at[t[0] + ':' + t[1]] : undefined;
      if (j !== undefined && !held[j]) { out[j] = list[k]; held[j] = true; } else lost.push(list[k]);
    });
    const fresh = now.map((_s, k) => k).filter((k) => !held[k]), from = (given && given[n]) || (fresh.length === lost.length ? lost : []);
    fresh.forEach((k, q) => { out[k] = from[q]; });
    ids[n] = out;
  });
}

/** The ids of the mentions inside [a, b) of [T], by name: what a cut or a copy carries. */
export function idsIn(ids: PlainIds, names: string[], T: string, a: number, b: number): PlainIds {
  const out: PlainIds = {};
  names.forEach((n) => {
    const re = mention(n), at = (T.slice(0, a).match(re) || []).length, k = (T.slice(a, b).match(re) || []).length;
    if (k) out[n] = (ids[n] || []).slice(at, at + k);
  });
  return out;
}

/** How many mentions of [name] [text] holds. */
export const countMentions = (text: string, name: string) => (text.match(mention(name)) || []).length;
