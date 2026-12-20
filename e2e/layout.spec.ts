import { expect, test } from '@playwright/test';

test('segmentedcontrol indicator follows selection and container resizing', async ({ page }) => {
  await page.goto('/?story=sakuga--actions--segmentedcontrol--full-width&mode=preview');
  await page.waitForSelector('html[data-storyloaded]', { state: 'attached' });
  await page.evaluate(() => document.fonts.ready);
  await page.getByRole('button', { name: 'World', exact: true }).click();
  const delta = () => page.evaluate(() => {
    const selected = document.querySelector('button[aria-pressed="true"]')!.getBoundingClientRect();
    const glide = document.querySelector('.sk-glide')!.getBoundingClientRect();
    return Math.max(Math.abs(selected.left - glide.left), Math.abs(selected.width - glide.width));
  });
  await expect.poll(delta).toBeLessThan(1);
  await page.setViewportSize({ width: 300, height: 640 });
  await expect.poll(delta).toBeLessThan(1);
});

test('timeline markers remeasure after a container resize without a React update', async ({ page }) => {
  await page.goto('/?story=sakuga--media--timeline--markers&mode=preview');
  await page.waitForSelector('html[data-storyloaded]', { state: 'attached' });
  await page.evaluate(() => document.fonts.ready);
  const flag = page.locator('.sk-tl__flag').nth(1);
  const before = await flag.evaluate(el => parseFloat((el as HTMLElement).style.maxWidth));
  await page.locator('.sk-tl').evaluate(el => { (el.parentElement as HTMLElement).style.width = '400px'; });
  await expect.poll(() => flag.evaluate(el => parseFloat((el as HTMLElement).style.maxWidth))).toBeLessThan(before);
});

test('a full-width spend button wraps a long label inside its column, the price on one line beside it', async ({ page }) => {
  await page.goto('/?story=anicanonkit--fragments--spendbutton--full-width-long-label&mode=preview');
  await page.waitForSelector('html[data-storyloaded]', { state: 'attached' });
  await page.evaluate(() => document.fonts.ready);
  const fit = await page.evaluate(() => [...document.querySelectorAll('.sk-btn')].map((b) => {
    const col = b.parentElement!.getBoundingClientRect(), r = b.getBoundingClientRect();
    const cost = b.querySelector('.sk-btn__cost')!.getBoundingClientRect();
    const line = parseFloat(getComputedStyle(b).lineHeight);
    return { inside: r.left >= col.left - 0.5 && r.right <= col.right + 0.5 && b.scrollWidth <= b.clientWidth, costInside: cost.right <= r.right, costOneLine: cost.height < line * 1.5, height: r.height };
  }));
  expect(fit).toHaveLength(2);
  for (const f of fit) expect(f).toMatchObject({ inside: true, costInside: true, costOneLine: true });
  expect(fit[0].height).toBeGreaterThan(fit[1].height);
});

/* Glass over a page takes the page's colours, so the controls looked different on every page; the bars are solid, dark in a light page too */
for (const story of ['spread', 'phone', 'compact-in-safari']) {
  test(`the manga reader's bars are solid in a light page (${story})`, async ({ page }) => {
    await page.goto(`/?story=anicanonkit--manga--mangareader--${story}&mode=preview&theme=light`);
    await page.waitForSelector('html[data-storyloaded]', { state: 'attached' });
    const bars = await page.evaluate(() => [...document.querySelectorAll('.sk-reader__head,.sk-reader__foot')].map((el) => {
      const s = getComputedStyle(el), rgb = s.backgroundColor.match(/[\d.]+/g)!.map(Number);
      return { blur: s.backdropFilter, opaque: rgb.length === 3 || rgb[3] === 1, dark: Math.max(...rgb.slice(0, 3)) < 64 };
    }));
    expect(bars.length).toBeGreaterThan(0);
    for (const bar of bars) expect(bar).toEqual({ blur: 'none', opaque: true, dark: true });
  });
}

/* A ticked picker item in a narrow column: the fact shortens first and takes the ellipsis, the title stays whole, nothing leaves the row */
test('an inspector item keeps its title whole and shortens its fact first', async ({ page }) => {
  await page.goto('/?story=sakuga--content--inspector--long-fact&mode=preview');
  await page.waitForSelector('html[data-storyloaded]', { state: 'attached' });
  await page.evaluate(() => document.fonts.ready);
  const rows = await page.evaluate(() => [...document.querySelectorAll('.sk-insp__item')].map((item) => {
    const row = item.getBoundingClientRect();
    const title = item.querySelector('.sk-insp__words') as HTMLElement, fact = item.querySelector('.sk-insp__fact') as HTMLElement;
    const inside = [...item.children].filter((c) => !c.matches('.sk-insp__itemhit')).every((c) => { const r = c.getBoundingClientRect(); return r.left >= row.left - 0.5 && r.right <= row.right + 0.5; });
    return { titleWhole: title.scrollWidth <= title.clientWidth, factCut: fact.scrollWidth > fact.clientWidth, inside };
  }));
  expect(rows).toEqual([
    { titleWhole: true, factCut: true, inside: true },
    { titleWhole: true, factCut: false, inside: true },
  ]);
});

/* A reason with a line break shows it: the second line starts under the first. A reason without one is drawn as before */
test('a button reason keeps its line breaks, and a one-line reason keeps its size', async ({ page }) => {
  await page.goto('/?story=sakuga--actions--button--reason-lines&mode=preview');
  await page.waitForSelector('html[data-storyloaded]', { state: 'attached' });
  await page.evaluate(() => document.fonts.ready);
  const [two, one] = await page.evaluate(() => [...document.querySelectorAll('.sk-hint--reason')].map((bubble) => {
    const why = bubble.querySelector(':scope > span') as HTMLElement, text = why.firstChild as Text, at = text.data.indexOf('1.5');
    const box = (from: number) => { const r = document.createRange(); r.setStart(text, from); r.setEnd(text, from + 1); return r.getBoundingClientRect(); };
    const size = () => { const r = bubble.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; };
    const drawn = size();
    (bubble as HTMLElement).style.whiteSpace = 'normal';
    const before = size();
    (bubble as HTMLElement).style.whiteSpace = '';
    return { first: at > 0 ? box(0) : null, second: at > 0 ? box(at) : null, drawn, before };
  }));
  expect(Math.abs(two.second!.left - two.first!.left)).toBeLessThan(1);
  expect(two.second!.top).toBeGreaterThan(two.first!.bottom - 1);
  expect(one.drawn).toEqual(one.before);
});

test('a partly cut scene shows its pictures under the canvas colour at half strength, a cut one shows them as they are', async ({ page }) => {
  await page.goto('/?story=anicanonkit--productions--programbar--cut&mode=preview');
  await page.waitForSelector('html[data-storyloaded]', { state: 'attached' });
  const read = await page.evaluate(() => {
    const probe = document.createElement('i');
    probe.style.background = 'var(--bg-canvas)';
    document.body.append(probe);
    const canvas = getComputedStyle(probe).backgroundColor.match(/[\d.]+/g)!.map(Number).slice(0, 3);
    const veil = (sel: string) => {
      const el = document.querySelector(sel)!, a = getComputedStyle(el, '::after');
      return { content: a.content, rgba: a.backgroundColor.match(/[\d.]+/g)?.map(Number) ?? [], width: parseFloat(a.width), of: el.getBoundingClientRect().width };
    };
    return { canvas, partial: veil('.sk-pbar__sec.is-partial'), cut: veil('.sk-pbar__sec.is-cut') };
  });
  expect(read.partial.content).toBe('""');
  expect(read.partial.width).toBeCloseTo(read.partial.of, 0);
  const [r, g, b, alpha] = read.partial.rgba.length === 4 ? read.partial.rgba : [...read.partial.rgba.slice(-4)];
  expect([r, g, b].map(Math.round)).toEqual(read.canvas.map(Math.round));
  expect(alpha).toBeCloseTo(0.5, 2);
  expect(read.cut.content).toBe('none');
});
