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

test('OptionTiles keeps the original value sizes in a list without notes', async ({ page }) => {
  await page.goto('/?story=sakuga--actions--optiontiles--without-end-notes&mode=preview');
  await page.waitForSelector('html[data-storyloaded]', { state: 'attached' });
  await page.evaluate(() => document.fonts.ready);
  const rows = page.getByRole('radio');
  const end = rows.nth(2).locator('.sk-tile__end');
  await expect(end).toHaveCSS('font-size', '14px');
  await expect(end).toHaveCSS('line-height', '20px');
  await expect(end.locator('s')).toHaveCSS('font-size', '12px');
  expect(await rows.evaluateAll((tiles) => tiles.map((tile) => tile.getBoundingClientRect().height))).toEqual([60, 60, 60, 60]);
});

test('OptionTiles shares the value size across mixed rows and grows to fit three lines', async ({ page }) => {
  await page.goto('/?story=sakuga--actions--optiontiles--end-note&mode=preview');
  await page.waitForSelector('html[data-storyloaded]', { state: 'attached' });
  await page.evaluate(() => document.fonts.ready);
  const rows = page.getByRole('radio');
  const ends = rows.locator('.sk-tile__end');
  for (const end of await ends.all()) {
    await expect(end).toHaveCSS('font-size', '16px');
    await expect(end).toHaveCSS('font-weight', '600');
  }
  await expect(ends.first()).toHaveCSS('line-height', '20px');
  const stack = ends.nth(2);
  await expect(stack).toHaveCSS('line-height', '22px');
  await expect(stack.locator('s')).toHaveCSS('font-size', '14px');
  await expect(stack.locator('s')).toHaveCSS('line-height', '20px');
  const note = stack.locator('.sk-tile__end-note');
  await expect(note).toHaveCSS('font-size', '14px');
  await expect(note).toHaveCSS('line-height', '18px');
  await expect(note).toHaveCSS('font-weight', '500');
  await expect(note).toHaveCSS('font-variant-numeric', 'tabular-nums');
  await expect(note).toHaveCSS('white-space', 'nowrap');
  const heights = await rows.evaluateAll((tiles) => tiles.map((tile) => tile.getBoundingClientRect().height));
  expect(heights).toEqual([60, 60, 76, 60]);
  const insets = await note.evaluate((el) => {
    const row = el.closest('.sk-tile')!.getBoundingClientRect(), end = el.parentElement!.getBoundingClientRect();
    return [end.top - row.top, row.bottom - end.bottom];
  });
  expect(insets).toEqual([8, 8]);

  // At twice the text size the value can move below the words, but the note stays whole.
  await page.setViewportSize({ width: 320, height: 640 });
  await page.addStyleTag({ content: `
    .sk-tile__end { font-size: 32px !important; line-height: 44px !important }
    .sk-tile__was { font-size: 28px !important; line-height: 40px !important }
    .sk-tile__end-note { font-size: 28px; line-height: 36px }
  ` });
  for (const dir of ['ltr', 'rtl']) {
    await page.getByRole('radiogroup').evaluate((group, direction) => group.setAttribute('dir', direction), dir);
    const fits = await page.locator('.sk-tile__end-note').evaluateAll((notes, direction) => notes.map((el) => {
      const row = el.closest('.sk-tile')!.getBoundingClientRect(), value = el.previousElementSibling!.getBoundingClientRect();
      const line = el.getBoundingClientRect(), edge = direction === 'rtl' ? 'left' : 'right';
      return line[edge] === value[edge] && line.top === value.bottom && line.height === 36 &&
        line.left >= row.left && line.right <= row.right && el.scrollWidth <= el.clientWidth;
    }), dir);
    expect(fits).toEqual([true, true, true]);
  }
});

for (const theme of ['light', 'dark']) {
  test(`OptionTiles keeps the note at 72% of primary on hover, focus, selection and disabled rows in ${theme}`, async ({ page }) => {
    await page.goto(`/?story=sakuga--actions--optiontiles--end-note&mode=preview&theme=${theme}`);
    await page.waitForSelector('html[data-storyloaded]', { state: 'attached' });
    await page.waitForFunction((t) => (document.documentElement.getAttribute('data-theme') ?? 'dark') === t, theme);
    const rows = page.getByRole('radio');
    const expectedColors = () => rows.first().evaluate((row) => {
      const probe = document.createElement('span');
      row.append(probe);
      const resolve = (color: string) => {
        probe.style.color = color;
        return getComputedStyle(probe).color;
      };
      const primary = resolve('var(--text-primary)');
      const secondary = resolve('var(--tile-text-secondary)');
      const note = resolve('color-mix(in srgb, var(--text-primary) 72%, transparent)');
      const was = resolve('var(--option-card-foot)');
      probe.remove();
      return { primary, secondary, note, was };
    });
    const colors = await expectedColors();
    await rows.nth(1).hover();
    await page.getByRole('radio', { checked: true }).focus();
    await expect(rows.nth(2).locator('s')).toHaveCSS('color', colors.was);
    const disabled = page.getByRole('radio', { disabled: true });
    await expect(disabled.locator('.sk-tile__amount')).toHaveCSS('color', colors.secondary);
    await expect(disabled.locator('.sk-tile__end')).toHaveCSS('color', colors.secondary);
    const enabled = [rows.nth(1), rows.nth(2)];
    for (const row of enabled) {
      await expect(row.locator('.sk-tile__end')).toHaveCSS('color', colors.primary);
    }
    for (const row of [...enabled, disabled]) {
      await expect(row).toHaveCSS('opacity', '1');
      await expect(row.locator('.sk-tile__end-note')).toHaveCSS('color', colors.note);
    }

    await page.getByRole('radiogroup').evaluate((group, nested) => {
      group.setAttribute('data-theme', nested);
    }, theme === 'light' ? 'dark' : 'light');
    const nested = await expectedColors();
    expect(nested.note).not.toBe(colors.note);
    await expect(rows.nth(2).locator('.sk-tile__end')).toHaveCSS('color', nested.primary);
    await expect(rows.nth(2).locator('.sk-tile__end-note')).toHaveCSS('color', nested.note);
  });
}
