/* Prose with tokens: text written as prose, with cast and places as tokens in it. The stored string is plain text where a mention is
   `@[Label:category:id]` (character, location, district, backdrop). The older `@[Label:id:category]` and `@[Label:id]` (a character)
   are read and written back in the new form; a token of a category the editor doesn't know passes through as it came. Offsets
   given out index the stored string, and the plain text (labels alone). */

const CATEGORIES = ['character', 'location', 'district', 'backdrop'];

export interface ProseTok {
  label: string;
  cat: string;
  id: string;
  /** As it came, for a category the editor doesn't know. */
  raw: string;
  keep?: boolean;
  /** As it is written back. */
  stored: string;
  /** The offset just past it, in the text it was read from. */
  end: number;
}

export type ProsePiece = { text: string; tok?: undefined } | { tok: ProseTok; text?: undefined };

/** The token starting at `i`, if one does. */
export function tokenAt(text: string, i: number): ProseTok | null {
  if (text.charAt(i) !== '@' || text.charAt(i + 1) !== '[') return null;
  const close = text.indexOf(']', i + 2), nl = text.indexOf('\n', i + 2);
  if (close < 0 || (nl >= 0 && nl < close) || text.slice(i + 2, close).indexOf('[') >= 0) return null;
  const parts = text.slice(i + 2, close).split(':');
  if (parts.length < 2 || !parts[0]) return null;
  const raw = text.slice(i, close + 1);
  let cat: string, id: string, keep = false;
  if (parts.length >= 3 && CATEGORIES.includes(parts[1])) { cat = parts[1]; id = parts.slice(2).join(':'); }
  else if (parts.length >= 3 && CATEGORIES.includes(parts[parts.length - 1])) { cat = parts[parts.length - 1]; id = parts.slice(1, -1).join(':'); }
  else if (parts.length === 2) { cat = 'character'; id = parts[1]; }
  else { cat = parts[1]; id = parts.slice(2).join(':'); keep = true; }
  if (!id) return null;
  return { label: parts[0], cat, id, raw, keep, stored: keep ? raw : '@[' + parts[0] + ':' + cat + ':' + id + ']', end: close + 1 };
}

/** The stored string as pieces: words, and tokens written in the new form. */
export function piecesOf(value: string | null | undefined): ProsePiece[] {
  const text = String(value || '').replace(/\r/g, '');
  const out: ProsePiece[] = [];
  let buf = '', i = 0;
  while (i < text.length) {
    const t = text.charAt(i) === '@' ? tokenAt(text, i) : null;
    if (t) { if (buf) out.push({ text: buf }); buf = ''; out.push({ tok: t }); i = t.end; }
    else { buf += text.charAt(i); i++; }
  }
  if (buf) out.push({ text: buf });
  return out;
}

export const storedOf = (pieces: ProsePiece[]) => pieces.map((p) => (p.tok ? p.tok.stored : p.text)).join('');
export const plainOf = (pieces: ProsePiece[]) => pieces.map((p) => (p.tok ? p.tok.label : p.text)).join('');
export const isPlace = (cat: string) => cat === 'location' || cat === 'district' || cat === 'backdrop';
const storedLength = (p: ProsePiece) => (p.tok ? p.tok.stored.length : p.text.length);

/** The plain offset of a stored offset; a point inside a token goes to its edge. */
export function toPlain(pieces: ProsePiece[], at: number): number {
  let s = 0, p = 0;
  for (const x of pieces) {
    const sl = storedLength(x), pl = x.tok ? x.tok.label.length : sl;
    if (at <= s + sl) return x.tok ? (at <= s ? p : p + pl) : p + (at - s);
    s += sl; p += pl;
  }
  return p;
}

/** [a, b) widened so it never cuts a token. */
export function widen(pieces: ProsePiece[], a: number, b: number): { a: number; b: number } {
  let s = 0;
  for (const x of pieces) {
    const sl = storedLength(x);
    if (x.tok) { if (a > s && a < s + sl) a = s; if (b > s && b < s + sl) b = s + sl; }
    s += sl;
  }
  return { a, b };
}

/** Plain words cut to `room` stored characters, never inside a token. */
export function capped(ins: string, room: number): string {
  if (ins.length <= room) return ins;
  const keep: ProsePiece[] = [];
  let n = 0;
  piecesOf(ins).some((p) => {
    const s = p.tok ? p.tok.stored : p.text;
    if (n + s.length > room) { if (!p.tok) keep.push({ text: s.slice(0, room - n) }); return true; }
    keep.push(p); n += s.length; return false;
  });
  return storedOf(keep);
}

/** Draws the pieces into the page: words as text, each token one piece that can't be typed into. */
export function drawPage(page: HTMLElement, pieces: ProsePiece[]): void {
  page.textContent = '';
  let lastTok = true;
  for (const p of pieces) {
    if (!p.tok) { page.appendChild(document.createTextNode(p.text)); lastTok = false; continue; }
    if (lastTok) page.appendChild(document.createTextNode(''));
    const t = p.tok, place = isPlace(t.cat), el = document.createElement('span');
    el.className = 'sk-mention sk-prose__tok ' + (t.cat === 'character' ? 'sk-mention--character' : place ? 'sk-mention--place' : 'sk-mention--reference');
    el.setAttribute('contenteditable', 'false');
    el.setAttribute('data-tok', t.stored); el.setAttribute('data-id', t.id); el.setAttribute('data-cat', t.cat);
    el.textContent = (place ? '#' : '@') + t.label;
    page.appendChild(el); lastTok = true;
  }
  if (lastTok) page.appendChild(document.createTextNode(''));
  const end = page.lastChild;
  if (!end || end.nodeType !== 3 || /\n$/.test(end.nodeValue || '') || !end.nodeValue) {
    const br = document.createElement('br'); br.setAttribute('data-end', ''); page.appendChild(br);
  }
}

/** The stored string the page holds now, read the way it was drawn (anything the browser added is read as its words). */
export function readPage(node: Node): string {
  let out = '';
  node.childNodes.forEach((k, i) => {
    if (k.nodeType === 3) out += (k.nodeValue || '').replace(/​/g, '');
    else if (k instanceof Element && k.getAttribute('data-tok')) out += k.getAttribute('data-tok');
    else if (k.nodeName === 'BR') { if (!(k as Element).hasAttribute('data-end')) out += '\n'; }
    else if (k.nodeType === 1) { if (i > 0 && /^(DIV|P)$/.test(k.nodeName)) out += '\n'; out += readPage(k); }
  });
  return out;
}

const tokenOf = (node: Node): Element | null =>
  node instanceof Element && node.getAttribute('data-tok') ? node : (node.parentElement && node.parentElement.closest('[data-tok]')) || null;

/** A page point as a stored offset; a point in or on a token goes to its edge (its end if `late`). */
export function offsetOf(page: HTMLElement, node: Node, off: number, late: boolean): number {
  const tok = tokenOf(node);
  if (tok && page.contains(tok)) { node = page; off = Array.prototype.indexOf.call(page.childNodes, tok) + (late ? 1 : 0); }
  const r = document.createRange(); r.setStart(page, 0);
  try { r.setEnd(node, off); } catch { return 0; }
  const box = document.createElement('div'); box.appendChild(r.cloneContents());
  return readPage(box).length;
}

/** A stored offset as a page point. */
export function pointOf(page: HTMLElement, at: number): { node: Node; off: number } {
  let s = 0;
  const kids = page.childNodes;
  for (let i = 0; i < kids.length; i++) {
    const k = kids[i], tok = k instanceof Element ? k.getAttribute('data-tok') : null;
    const len = k.nodeType === 3 ? (k.nodeValue || '').length : tok ? tok.length : 0;
    if (k.nodeType === 3 && at <= s + len) return { node: k, off: at - s };
    if (k.nodeType !== 3 && len && at <= s) return { node: page, off: i };
    s += len;
  }
  return { node: page, off: Math.max(0, kids.length - (page.lastChild && page.lastChild.nodeName === 'BR' ? 1 : 0)) };
}

/** Whether a node is in, or is, a token. */
export const inToken = (node: Node) => !!tokenOf(node);
