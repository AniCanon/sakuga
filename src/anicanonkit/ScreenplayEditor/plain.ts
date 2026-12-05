/* Plain: the whole script as the Markdown AniCanon reads, the MCP writes and Maki drafts, a scene to a row. Cast shows as @Name and
   goes back as @[Name:id], each name's ids kept in the order they were written, one picked from the @ list keeping the id picked; a
   @Name the cast doesn't have stays plain words. A told line (<!-- at-the-same-time: … -->) is never text: a locked row, written
   back where it was. Only what the page drops goes: space at a scene's ends, empty scenes. */
import { nextId, parseScreenplay, type BlockKind, type ScreenplayMention } from './screenplay';

/** A piece of a scene: words typed in place, or a told line, locked. */
export type PlainSegment = { text: string; told?: undefined } | { told: string; text?: undefined };

/** A scene as plain text: its words, cut around its told lines. */
export interface PlainScene {
  id: number;
  segs: PlainSegment[];
}

/** The script read for plain: its scenes, and each cast name's ids in the order they were written. */
export interface PlainScript {
  ids: Record<string, string[]>;
  scenes: PlainScene[];
}

const TOLD = /^(<!--\s*at-the-same-time:[^\n]*-->)[ \t]*$/m;
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The whole script's Markdown as scenes of plain words, cast as @Name with their ids kept beside. */
export function readPlain(md: string | null | undefined): PlainScript {
  const ids: Record<string, string[]> = {};
  const text = String(md || '').replace(/\r/g, '').replace(/@\[([^\]:\n]+):([^\]\n]*)\]/g, (_m, name: string, id: string) => {
    (ids[name] = ids[name] || []).push(id);
    return '@' + name;
  });
  let scenes = text.split(/\n(?=##[ \t])/).map((sc) => sc.replace(/^\n+/, '').replace(/\s+$/, '')).filter(Boolean);
  if (!scenes.length) scenes = [''];
  return {
    ids,
    scenes: scenes.map((sc) => {
      const segs: PlainSegment[] = [];
      let rest = sc;
      for (let m = TOLD.exec(rest); m; m = TOLD.exec(rest)) {
        segs.push({ text: rest.slice(0, m.index).replace(/\n$/, '') });
        segs.push({ told: m[1] });
        rest = rest.slice(m.index + m[0].length).replace(/^\n/, '');
      }
      segs.push({ text: rest });
      return { id: nextId(), segs };
    }),
  };
}

/**
 * The scenes back as the script's Markdown: each @Name of the cast as its token, taking the ids it had in order, then the first of
 * the cast by that name; a name the cast doesn't have stays plain words.
 */
export function writePlain(scenes: Pick<PlainScene, 'segs'>[], ids: Record<string, string[]>, cast: ScreenplayMention[] = []): string {
  const md = scenes
    .map((sc) => {
      let s = '';
      sc.segs.forEach((g, i) => {
        if (i > 0 && !(i === 1 && sc.segs[0].text === '')) s += '\n';
        s += g.told ?? g.text;
      });
      return s.replace(/^\n+/, '').replace(/\s+$/, '');
    })
    .filter(Boolean)
    .join('\n\n');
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

/** The kind of the line [at] in [text], read as the parser reads it: the block around it, and its line in that block. */
export function plainKind(text: string, at: number): BlockKind | null {
  let start = text.lastIndexOf('\n\n', at - 1), end = text.indexOf('\n\n', at);
  start = start < 0 ? 0 : start + 2;
  if (end < 0) end = text.length;
  const block = text.slice(start, end);
  if (!block.trim()) return null;
  let row = text.slice(start, at).split('\n').length - 1, res = parseScreenplay(block);
  if (/^##[ \t]/.test(block)) {
    if (row === 0) return 'slug';
    res = res.slice(1);
    row -= 1;
    if (!res.length) return 'action';
  }
  if (res[0].type === 'cue') return row === 0 ? 'cue' : res[1] && res[1].type === 'paren' && row === 1 ? 'paren' : 'dialogue';
  return res[0].type;
}

export { escape as escapePlain };
