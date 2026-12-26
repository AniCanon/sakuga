import react from '@vitejs/plugin-react';
import { readdirSync, readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { coreEntry } from '../../vite.config.mjs';
import { designDir } from '../../scripts/design.mjs';
import { readIconSource } from '../../scripts/icon-source.mjs';

/* The previews point their sample art at /_blob/<id>. The same files, in .design/blobs,
   answer here, so both sides of a pair draw the real pictures. */
const blobs = designDir + '/blobs/';
const types = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
const sampleArt = {
  name: 'sample-art',
  configureServer(server) {
    server.middlewares.use('/_blob', (req, res, next) => {
      const id = req.url.slice(1).split(/[?#]/)[0];
      const file = readdirSync(blobs).find((f) => f.startsWith(id + '.'));
      if (!file) return next();
      res.setHeader('Content-Type', types[file.split('.').pop()] ?? 'application/octet-stream');
      res.end(readFileSync(blobs + file));
    });
  },
};

/* One sprite, as an app that adds icons makes it: the icons this package ships, then the reference's others, with the tall ones' shapes */
function sprite() {
  const own = readFileSync(new URL('../../src/icons/icons.svg', import.meta.url), 'utf8');
  const others = readIconSource().symbols.filter((s) => !own.includes(`<symbol id="${s.match(/id="([^"]+)"/)[1]}"`));
  return own.replace('</svg>', others.join('') + '</svg>');
}
const shapes = () => Object.fromEntries([...sprite().matchAll(/<symbol id="([^"]+)" viewBox="([^"]+)"/g)]
  .map(([, id, box]) => [id, box.split(' ').slice(2).map(Number)]).filter(([, [w, h]]) => h > w * 1.25 || w > h * 1.25)
  .map(([id, [w, h]]) => [id, `${w} / ${h}`]));
const referenceIcons = {
  name: 'reference-icons',
  resolveId: (id) => (id.startsWith('virtual:reference-') ? '\0' + id : undefined),
  load(id) {
    if (id === '\0virtual:reference-icons') return "export default '/reference-icons.svg'";
    if (id === '\0virtual:reference-names') return `export default ${JSON.stringify(readIconSource().listed)}`;
    if (id === '\0virtual:reference-shapes') return `export default ${JSON.stringify(shapes())}`;
  },
  configureServer(server) {
    server.middlewares.use('/reference-icons.svg', (_req, res) => {
      res.setHeader('Content-Type', 'image/svg+xml');
      res.end(sprite());
    });
  },
};

export default defineConfig({
  root: new URL('.', import.meta.url).pathname,
  plugins: [react(), sampleArt, referenceIcons],
  resolve: { alias: coreEntry },
  server: { port: 5199, fs: { allow: ['../..'] } },
});
