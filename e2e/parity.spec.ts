import { expect, test, type Page } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';

/* The design's own preview of each ported component, drawn once by Sakuga Version 221's bundle and once by the port, must be the
   same picture to the pixel, in both themes. The screenshot baselines in stories.spec.ts catch change; this catches difference
   from the design. A preview that draws a part this package doesn't have is skipped, and says which. */
const exported = (file: string) => [...readFileSync(file, 'utf8').matchAll(/export \{ ([A-Z]\w*)/g)].map((m) => m[1]);
const ported = exported('src/ui/index.ts').filter((n) => n !== 'Sakuga' && !/^Inspector\w/.test(n)); // <Sakuga> sets up the app; Inspector's parts are drawn in Inspector's own preview

async function draw(page: Page, side: 'ref' | 'port', name: string, theme: string) {
  await page.goto(`http://localhost:5199/frame.html?side=${side}&c=${name}&theme=${theme}`);
  await page.waitForFunction(() => document.getElementById('root')?.childElementCount || document.body.textContent?.startsWith('No preview'));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => [...document.querySelectorAll('svg.sk-icon use')].filter((u) => u.closest('svg')!.checkVisibility()).every((u) => (u as SVGGraphicsElement).getBBox().width > 0));
  /* What stays native on phones (docs/PORTING.md · Not ported) is hidden on both sides, keeping its place, as is the reference's + for putting an item in, a part this package doesn't have */
  await page.addStyleTag({ content: '[class*="--glass"]:not(.sk-seg--glass),.sk-glass,.sk-tabbar:not(.is-web){visibility:hidden!important}.sk-ins__btn{display:none!important}' });
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.complete ? null : new Promise((r) => { i.onload = i.onerror = r; }))));
  await page.waitForTimeout(400);
  /* SMIL (the Loader's bounce) is not a CSS animation, so animations: 'disabled' leaves it running: both sides hold it at its first drawing */
  await page.evaluate(() => document.querySelectorAll('svg').forEach((s) => { s.pauseAnimations(); s.setCurrentTime(0); }));
  return page;
}

/* The port draws these in the browser's top layer, which blends their soft shadow on its own: up to 3 levels of 255 from the same
   shadow drawn in the page, and only there. A wider difference, or any in another component, still counts */
const TOP_LAYER = new Set(['Popover', 'Picker', 'DateField']), SHADOW_LEVELS = 3;
function settleShadow(ref: PNG, port: PNG) {
  for (let i = 0; i < ref.data.length; i += 4) {
    if ([0, 1, 2].every((c) => Math.abs(ref.data[i + c] - port.data[i + c]) <= SHADOW_LEVELS)) ref.data.copy(port.data, i, i, i + 4);
  }
}

/* A picture can be redrawn sharper a moment after it first paints, so a side is shot until two shots in a row are the same */
async function settled(page: Page) {
  let last = await page.locator('#root').screenshot({ animations: 'disabled' });
  for (let i = 0; i < 8; i++) {
    await page.waitForTimeout(150);
    const next = await page.locator('#root').screenshot({ animations: 'disabled' });
    if (next.equals(last)) return PNG.sync.read(next);
    last = next;
  }
  return PNG.sync.read(last);
}

for (const name of ported) {
  for (const theme of ['dark', 'light'] as const) {
    test(`${name} · ${theme} matches Version 221`, async ({ page }) => {
      await draw(page, 'port', name, theme);
      const body = (await page.textContent('body')) ?? '';
      test.skip(body.startsWith('No preview'), `${name} has no preview in Version 221`);
      const gaps = [...body.matchAll(/(Sakuga|AniCanonKit)\.(\w+) not ported/g)].map((m) => m[2]);
      test.skip(gaps.length > 0, `its preview also draws ${[...new Set(gaps)].join(', ')}, not in this package`);
      const port = await settled(page);
      await draw(page, 'ref', name, theme);
      const ref = await settled(page);

      expect({ width: port.width, height: port.height }, 'the port is a different size').toEqual({ width: ref.width, height: ref.height });
      if (TOP_LAYER.has(name)) settleShadow(ref, port);
      const diff = new PNG({ width: ref.width, height: ref.height });
      const changed = pixelmatch(ref.data, port.data, diff.data, ref.width, ref.height, { threshold: 0 });
      if (changed) {
        const dir = test.info().outputPath();
        mkdirSync(dir, { recursive: true });
        writeFileSync(`${dir}/ref.png`, PNG.sync.write(ref));
        writeFileSync(`${dir}/port.png`, PNG.sync.write(port));
        writeFileSync(`${dir}/diff.png`, PNG.sync.write(diff));
      }
      expect(changed, `${changed} pixels differ from the design; see ref.png, port.png and diff.png in test-results`).toBe(0);
    });
  }
}

/* At 1x a line's end is a pixel or two, so a cap drawn square where the design rounds it (an icon's own stroked path) can pass.
   The icon set, which every component draws from, is compared again at 2x. */
test.describe('at 2x', () => {
  test.use({ deviceScaleFactor: 2 });
  for (const theme of ['dark', 'light'] as const) {
    test(`Icon · ${theme} @2x matches Version 221`, async ({ page }) => {
      await draw(page, 'port', 'Icon', theme);
      const port = await settled(page);
      await draw(page, 'ref', 'Icon', theme);
      const ref = await settled(page);
      expect({ width: port.width, height: port.height }).toEqual({ width: ref.width, height: ref.height });
      const changed = pixelmatch(ref.data, port.data, null, ref.width, ref.height, { threshold: 0 });
      expect(changed, `${changed} pixels differ from the design at 2x`).toBe(0);
    });
  }
});
