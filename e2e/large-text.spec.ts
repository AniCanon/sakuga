import { expect, test, type Page } from '@playwright/test';

async function story(page: Page, id: string) {
  await page.goto('/?story=sakuga--' + id + '&mode=preview');
  await page.waitForSelector('html[data-storyloaded]', { state: 'attached' });
  await page.evaluate(() => document.fonts.ready);
}

const controls = [
  ['actions--button--sizes', '.sk-btn--sm', 28, 36],
  ['actions--button--sizes', '.sk-btn--md', 32, 44],
  ['actions--button--sizes', '.sk-btn--lg', 40, 52],
  ['actions--segmentedcontrol--fill', '.sk-seg button', 28, 44],
  ['content--badge--on-artwork', '.sk-badge', 20, 20],
  ['actions--chip--filter', '.sk-chip', 32, 44],
  ['actions--chip--soft', '.sk-chip--soft', 32, 32],
  ['actions--providerbutton--sign-in', '.sk-provider', 40, 52],
  ['actions--panelrow--long-value', '.sk-panelrow', 32, 44],
  ['containers--menu--more', '.sk-menu__item:last-child', 28, 36],
  ['forms--textfield--filled', '.sk-tf__control', 32, 44],
  ['forms--searchfield--typed', '.sk-search__control', 32, 44],
  ['forms--select--closed', '.sk-select', 32, 44],
  ['forms--select--open', '.sk-select__option', 28, 36],
  ['forms--datefield--open-date', '.sk-datefield__day', 28, 36],
  ['forms--datefield--closed', '.sk-datefield__trigger', 32, 44],
  ['forms--numberfield--units', '.sk-num__input', 28, 36],
  ['forms--colorpicker--alone', '.sk-colorpick__hex', 28, 36],
  ['content--taglist--with-input', '.sk-tag', 28, 28],
  ['content--taglist--with-input', '.sk-tags__input', 24, 24],
  ['navigation--tabbar--web', '.sk-tab', 40, 52],
  ['navigation--sidenav--waiting', '.sk-sidenav__item', 28, 36],
] as const;

for (const touch of [false, true]) {
  test.describe(touch ? 'touch' : 'desk', () => {
    test.use({ hasTouch: touch });
    test('control heights keep room for their line as root text increases', async ({ page }) => {
      for (const [id, selector, deskHeight, touchHeight] of controls) {
        await story(page, id);
        const measure = () => page.locator(selector).first().evaluate(el => {
          const style = getComputedStyle(el);
          return { height: (el as HTMLElement).offsetHeight, font: parseFloat(style.fontSize), line: parseFloat(style.lineHeight) };
        });
        const normal = await measure();
        expect.soft(normal.height, selector).toBe(touch ? touchHeight : deskHeight);
        await page.addStyleTag({ content: 'html:root { font-size: 200% }' });
        const large = await measure();
        expect.soft(large.height, selector).toBeGreaterThan(normal.height);
        expect.soft(large.font, selector).toBe(normal.font * 2);
        expect.soft(large.line, selector).toBe(normal.line * 2);
        expect.soft(large.height - large.line, selector).toBeGreaterThanOrEqual(normal.height - normal.line);
      }
    });

    test('icon buttons stay square and keep their targets', async ({ page }) => {
      await story(page, 'actions--iconbutton--sizes');
      const sizes = () => page.locator('.sk-ib').evaluateAll(icons => icons.map(el => [el.clientWidth, el.clientHeight]));
      const normal = await sizes();
      await page.addStyleTag({ content: 'html:root { font-size: 200% }' });
      expect(await sizes()).toEqual(normal);
      expect(normal).toEqual(touch ? [[44, 44], [52, 52]] : [[32, 32], [40, 40]]);
    });
  });
}

test('a full button fits both lines with equal space, while the pill stays on one', async ({ page }) => {
  await story(page, 'actions--button--large-text');
  const full = page.locator('.sk-btn--full');
  await expect(full).toHaveCSS('font-size', '32px');
  const lines = await full.evaluate(el => {
    const range = document.createRange();
    range.selectNodeContents(el.lastChild!);
    const rects = range.getClientRects();
    const box = el.getBoundingClientRect();
    return { count: rects.length, above: rects[0].top - box.top, below: box.bottom - rects[rects.length - 1].bottom };
  });
  expect(lines.count).toBe(2);
  expect(lines.above).toBeGreaterThan(0);
  expect(Math.abs(lines.above - lines.below)).toBeLessThanOrEqual(2);
  const pill = page.locator('.sk-btn--pill');
  await expect(pill).toHaveCSS('white-space', 'nowrap');
  expect(await pill.evaluate(el => parseFloat(getComputedStyle(el).borderRadius) >= el.clientHeight / 2)).toBe(true);
});

test('large avatars keep the circle, ellipsis and two-line clamp', async ({ page }) => {
  await story(page, 'content--castavatar--large-text');
  const small = page.locator('.sk-cast--sm .sk-cast__name');
  await expect(small).toHaveCSS('font-size', '24px');
  await expect(small).toHaveCSS('text-overflow', 'ellipsis');
  expect(await small.evaluate(el => el.scrollWidth > el.clientWidth && el.clientHeight === 32)).toBe(true);
  await expect(page.locator('.sk-cast--md .sk-cast__name')).toHaveCSS('height', '80px');
  await expect(page.locator('.sk-cast--md .sk-cast__role')).toHaveCSS('height', '64px');
  await expect(page.locator('.sk-cast--row .sk-cast__name')).toHaveCSS('font-size', '26px');
  for (const face of await page.locator('.sk-cast__face').all()) {
    await expect(face).toHaveCSS('border-radius', '50%');
    expect(await face.evaluate(el => el.clientWidth === el.clientHeight && el.querySelector('.sk-cast__initial')!.scrollHeight <= el.clientHeight)).toBe(true);
  }
});

test('the selection follows the taller segment and the badge keeps a single line', async ({ page }) => {
  await story(page, 'actions--segmentedcontrol--large-text');
  const segment = page.locator('.sk-seg button').first();
  await expect(segment).toHaveCSS('font-size', '28px');
  await expect(segment).toHaveCSS('white-space', 'nowrap');
  await expect(page.locator('.sk-seg .sk-glide').first()).toHaveCSS('height', await segment.evaluate(el => getComputedStyle(el).height));
  await story(page, 'content--badge--large-text');
  for (const badge of await page.locator('.sk-badge').all()) {
    await expect(badge).toHaveCSS('white-space', 'nowrap');
    await expect(badge).toHaveCSS('height', '36px');
  }
});

test('a comment already being written still fits after the text size changes', async ({ page }) => {
  await story(page, 'content--commentfield--writing');
  const area = page.locator('.sk-cfield__area');
  await area.fill('Uma animação muito bonita.\nQuero ver o próximo episódio!');
  const normal = await area.evaluate(el => el.clientHeight);
  const enlarged = await page.addStyleTag({ content: 'html:root { font-size: 200% }' });
  await expect(area).toHaveCSS('font-size', '28px');
  expect(await area.evaluate(el => el.scrollHeight <= el.clientHeight)).toBe(true);
  await area.press('End');
  await area.press('!');
  await enlarged.evaluate(sheet => (sheet as HTMLStyleElement).remove());
  expect(await area.evaluate(el => el.clientHeight)).toBe(normal);
});

test('normal text keeps the original insets, corners and alignment', async ({ page }) => {
  const geometry = (selector: string) => page.locator(selector).evaluateAll(elements => elements.map(el => {
    const s = getComputedStyle(el);
    return [s.height, s.padding, s.borderRadius, s.alignItems, s.justifyContent];
  }));
  await story(page, 'actions--button--sizes');
  expect(await geometry('.sk-btn')).toEqual([
    ['40px', '0px 24px', '12px', 'center', 'center'],
    ['32px', '0px 12px', '12px', 'center', 'center'],
    ['28px', '0px 12px', '12px', 'center', 'center'],
  ]);
  await story(page, 'actions--segmentedcontrol--fill');
  await expect(page.locator('.sk-seg')).toHaveCSS('padding', '2px');
  await expect(page.locator('.sk-seg button').first()).toHaveCSS('padding', '0px 16px');
  await story(page, 'content--badge--alert');
  expect(await geometry('.sk-badge')).toEqual(Array(2).fill(['20px', '0px 8px 0px 4px', '4px', 'center', 'normal']));
  await story(page, 'content--castavatar--sizes');
  expect(await page.locator('.sk-cast__face').evaluateAll(faces => faces.map(el => el.clientHeight))).toEqual([104, 72, 44, 36, 56]);
  await story(page, 'content--castavatar--row');
  await expect(page.locator('.sk-cast--row').first()).toHaveCSS('padding', '4px 12px 4px 4px');
});

test('wrapped navigation labels and date choices fit inside their controls', async ({ page }) => {
  for (const [id, selector] of [
    ['navigation--tabbar--web', '.sk-tab'],
    ['navigation--sidenav--compact', '.sk-sidenav__item'],
    ['forms--datefield--lists-portuguese', '.sk-datefield__pick'],
  ]) {
    await story(page, id);
    await page.addStyleTag({ content: 'html:root { font-size: 200% }' });
    const items = page.locator(selector);
    await expect(items.first()).toBeVisible();
    const overflowing = await items.evaluateAll(els => els
      .filter(el => el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight)
      .map(el => el.textContent));
    expect.soft(overflowing, selector).toEqual([]);
  }
});
