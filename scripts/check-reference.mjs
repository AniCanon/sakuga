// Every drawing a ported component carries (an SVG path's d) must be the one the reference draws: a path typed by hand
// drifts by a digit and nothing else notices. Every token must also hold the design's value; the design may name more than this package ships.
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { readDesign, root, skipWithoutDesign } from './design.mjs';
skipWithoutDesign('check:reference');

const ref = readDesign('bundle.js');
const bad = [];
const walk = (d) => {
  for (const e of readdirSync(d, { withFileTypes: true })) {
    const p = join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.tsx$/.test(e.name) && !e.name.endsWith('.test.tsx')) {
      for (const m of readFileSync(p, 'utf8').matchAll(/\bd="([^"]{12,})"/g)) if (!ref.includes(m[1])) bad.push(`${relative(root, p)}: ${m[1].slice(0, 48)}…`);
    }
  }
};
walk(join(root, 'src'));
if (bad.length) { console.error('Paths that are not in the reference bundle:\n' + bad.join('\n')); process.exit(1); }

const tokens = (o, out = new Map()) => {
  if (o && typeof o === 'object') {
    if (typeof o.name === 'string' && 'value' in o) out.set(o.name, JSON.stringify(o.value));
    for (const v of Object.values(o)) tokens(v, out);
  }
  return out;
};
const ours = tokens(JSON.parse(readFileSync(join(root, 'src/tokens/tokens.json'), 'utf8')));
/* A token the design keeps only in its stylesheet is there by name */
const css = readDesign('bundle.css');
const theirs = tokens(JSON.parse(readDesign('tokens.json')));
const off = [...ours].filter(([name, value]) => (theirs.has(name) ? theirs.get(name) !== value : !css.includes(`--${name}:`)));
if (off.length) {
  console.error('Tokens that do not hold the design\'s value:\n' + off.map(([name, value]) => `${name}: ${value}, the design says ${theirs.get(name) ?? 'nothing'}`).join('\n'));
  process.exit(1);
}
console.log('Every path and token matches the reference');
