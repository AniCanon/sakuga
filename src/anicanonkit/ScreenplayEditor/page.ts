/* Plain's page: one text box of scene rows (`.sk-sped__scene[data-s]`), each its words as text and its told lines as locked spans
   (`data-told`). The model offset of a point in the page, the page point of a model offset, and the rows drawn from the words; the
   rows meet at one line break, as the scenes do in the model. */
import { plainPieces, plainRows } from './plain';

const toldOf = (n: Node) => (n as Element).getAttribute?.('data-told');

/** A row's words as the model holds them: its text runs and told lines, one line break between pieces. */
export function rowText(row: Element): string {
  const out: string[] = [];
  let inText = false;
  row.childNodes.forEach((k) => {
    if (k.nodeType === 3) {
      if (!inText) { if (!(k.nodeValue || '').length) return; out.push(''); inText = true; }
      out[out.length - 1] += k.nodeValue;
    } else {
      const told = toldOf(k);
      if (told) { out.push(told); inText = false; }
    }
  });
  return out.join('\n');
}

/** The page's words as the model holds them. */
export const pageText = (page: Element) => Array.from(page.children).map(rowText).join('\n');

/** The model offset of a point in the page (node, offset), walking the page as the model is written. */
export function pageOffset(page: Element, node: Node, off: number): number {
  let W = 0, at = -1;
  const rows = page.children;
  if (node === page) {
    for (let r = 0; r < Math.min(off, rows.length); r++) W += rowText(rows[r]).length + 1;
    return Math.max(0, Math.min(W, pageText(page).length));
  }
  for (let s = 0; s < rows.length && at < 0; s++) {
    if (s > 0) W += 1;
    const row = rows[s], kids = row.childNodes;
    let count = 0, inText = false;
    for (let i = 0; i <= kids.length; i++) {
      if (node === row && off === i) { at = W + (inText || count === 0 ? 0 : kids[i] && kids[i].nodeType === 3 ? 1 : 0); break; }
      const k = kids[i];
      if (!k) break;
      if (k.nodeType === 3) {
        const len = (k.nodeValue || '').length;
        if (!inText && (len || node === k)) { if (count > 0) W += 1; count++; inText = true; }
        if (node === k) { at = W + off; break; }
        W += len;
      } else {
        const told = toldOf(k);
        if (!told) continue;
        if (k === node || k.contains(node)) { at = W + (count > 0 ? 1 : 0) + told.length; break; }
        if (count > 0) W += 1;
        W += told.length;
        count++;
        inText = false;
      }
    }
  }
  return at < 0 ? W : at;
}

/** The page point for a model offset: in a text run, or beside a locked row. */
export function pagePoint(page: Element, at: number): { node: Node; off: number } {
  let W = 0;
  const rows = page.children;
  for (let s = 0; s < rows.length; s++) {
    const t = rowText(rows[s]);
    if (at <= W + t.length || s === rows.length - 1) {
      const left = Math.min(at - W, t.length), pieces = plainPieces(t), kids = rows[s].childNodes;
      let k = 0, p = 0;
      for (const piece of pieces) {
        const len = (piece.told ?? piece.text).length;
        while (k < kids.length && kids[k].nodeType !== 3 && !toldOf(kids[k])) k++;
        if (piece.text !== undefined) { if (left <= p + len && kids[k]) return { node: kids[k], off: left - p }; }
        else if (left <= p) return { node: rows[s], off: k };
        p += len + 1;
        k++;
      }
      return { node: rows[s], off: kids.length };
    }
    W += t.length + 1;
  }
  return { node: page, off: 0 };
}

/** Draws the rows from the words: a row per scene, its told lines as locked spans with a copy of [lock] (the lock icon) and their
 *  words. */
export function drawRows(page: HTMLElement, text: string, toldWords: (raw: string) => string, lock: Element | null) {
  page.textContent = '';
  plainRows(text).forEach((sc, s) => {
    const row = document.createElement('div');
    row.className = 'sk-sped__scene';
    row.setAttribute('data-s', String(s));
    plainPieces(sc).forEach((p) => {
      if (p.text !== undefined) { row.appendChild(document.createTextNode(p.text)); return; }
      const told = document.createElement('span');
      told.className = 'sk-sped__told';
      told.setAttribute('contenteditable', 'false');
      told.setAttribute('data-told', p.told);
      if (lock) told.appendChild(lock.cloneNode(true));
      const words = document.createElement('span');
      words.textContent = toldWords(p.told);
      told.appendChild(words);
      row.appendChild(told);
    });
    /* An end the caret can stand on after a told line, a trailing line break or an empty row */
    const end = row.lastChild;
    if (!end || end.nodeType !== 3 || /\n$/.test(end.nodeValue || '') || !end.nodeValue) {
      const br = document.createElement('br');
      br.setAttribute('data-end', '');
      row.appendChild(br);
    }
    page.appendChild(row);
  });
}
