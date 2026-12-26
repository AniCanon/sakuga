// A test or a story may import Sakuga by its package name, as an app does; inside this repo that name is the source, so tests,
// stories and the parity page run one copy of each component.
// `@design` is the fetched design (scripts/design.mjs): stories draw its sample art and previews.
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

export const coreEntry = {
  '@anicanon/sakuga/ui': fileURLToPath(new URL('./src/ui/index.ts', import.meta.url)),
  '@design': fileURLToPath(new URL('./.design', import.meta.url)),
};

export default defineConfig({ resolve: { alias: coreEntry } });
