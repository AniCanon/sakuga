import { expect, test, type Page } from '@playwright/test';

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

function sceneLayout() {
  const dialog = document.querySelector('.sk-dialog--scene')!;
  const body = dialog.querySelector<HTMLElement>('.sk-dialog__body')!;
  const sheet = body.querySelector('.sk-dialog__sheet')!;
  const words = sheet.querySelector('.sk-dialog__desc')!.getBoundingClientRect();
  const foot = dialog.querySelector('.sk-dialog__foot')!;
  const footer = foot.getBoundingClientRect().top;
  const button = foot.querySelector('button')!.getBoundingClientRect().top;
  const gap = parseFloat(getComputedStyle(sheet).rowGap);
  return {
    art: sheet.getBoundingClientRect().top - body.getBoundingClientRect().top + body.scrollTop,
    available: body.clientHeight - gap, sheet: sheet.getBoundingClientRect().height,
    words: words.height, clearance: button - words.bottom, gap, footer, button,
    room: button - footer, overlap: body.getBoundingClientRect().bottom - footer,
    overflow: body.scrollHeight - body.clientHeight, scroll: body.scrollTop,
  };
}

function setSceneLines(lines: number) {
  const description = document.querySelector<HTMLElement>('.sk-dialog--scene .sk-dialog__desc')!;
  description.style.whiteSpace = 'pre-line';
  description.textContent = Array(lines).fill('Nothing was uploaded.').join('\n');
}

for (const { width, height, minRoom } of [
  { width: 375, height: 667, minRoom: 96 },
  { width: 375, height: 700, minRoom: 160 },
  { width: 390, height: 800, minRoom: 160 },
  { width: 1024, height: 800, minRoom: 160 },
]) {
  test.describe(`stacked scene on a ${width} by ${height} px screen`, () => {
    test.use({ viewport: { width, height }, reducedMotion: 'reduce' });

    test.beforeEach(async ({ page }) => {
      const { stories } = await (await page.request.get('/meta.json')).json();
      const story = Object.keys(stories).find((id) => id.endsWith('--dialog--scene'));
      expect(story).toBeDefined();
      await page.goto(`/?story=${story}&mode=preview`);
      await page.waitForSelector('html[data-storyloaded]', { state: 'attached' });
      await page.evaluate(() => document.fonts.ready);
    });

    test('short words leave all spare height to the picture', async ({ page }) => {
      const short = await page.evaluate(sceneLayout);
      expect(short.art).toBeGreaterThan(short.available * 0.44);
      expect(short.art).toBeCloseTo(short.available - short.sheet, 0);
      expect(short.clearance).toBeCloseTo(short.gap, 0);
      expect(short.overflow).toBe(0);
    });

    test('longer words use the bottom of the picture before scrolling', async ({ page }) => {
      const short = await page.evaluate(sceneLayout);
      const picture = page.locator('.sk-dialog__scene img');
      const crop = await picture.boundingBox();
      // Add whole lines while open, aiming halfway between the usual room and the minimum.
      const lines = 1 + Math.round((short.art - (short.available * 0.44 + minRoom) / 2) / short.words);
      await page.evaluate(setSceneLines, lines);
      const longer = await page.evaluate(sceneLayout);
      expect(longer.art).toBeLessThan(short.available * 0.44);
      expect(longer.art).toBeGreaterThan(minRoom);
      expect(longer.words).toBeCloseTo(short.words * lines, 0);
      expect(longer.clearance).toBeCloseTo(short.gap, 0);
      expect(longer.footer).toBe(short.footer);
      expect(longer.overflow).toBe(0);
      expect(longer.scroll).toBe(0);
      await expect(picture).toHaveCSS('object-fit', 'cover');
      expect(await picture.boundingBox()).toEqual(crop);
      await page.evaluate(setSceneLines, 1);
      expect(await page.evaluate(sceneLayout)).toEqual(short);
    });

    test(`the picture stops at ${minRoom} px and the last line scrolls clear of the footer`, async ({ page }) => {
      await page.evaluate(setSceneLines, 50);
      const long = await page.evaluate(sceneLayout);
      expect(long.art).toBe(minRoom);
      expect(long.overflow).toBeGreaterThan(0);
      expect(long.room).toBe(12);
      expect(long.overlap).toBe(12);
      const dialog = page.locator('.sk-dialog--scene');
      const background = await dialog.evaluate((el) => getComputedStyle(el).backgroundColor);
      const footer = dialog.locator('.sk-dialog__foot');
      await expect(footer).toHaveCSS('background-color', background);
      await footer.getByRole('button').first().focus();
      const focused = await page.evaluate(sceneLayout);
      expect(focused.room).toBe(12);
      expect(focused.button).toBe(long.button);
      await page.locator('.sk-dialog__body').evaluate((body) => { body.scrollTop = body.scrollHeight; });
      const end = await page.evaluate(sceneLayout);
      expect(end.scroll).toBeGreaterThan(0);
      expect(end.footer).toBe(long.footer);
      expect(end.clearance).toBeCloseTo(long.gap, 0);
    });

    test('a viewport change brings the focused field above the footer', async ({ page }) => {
      await page.evaluate(setSceneLines, 50);
      const field = page.locator('.sk-dialog__sheet input');
      await page.locator('.sk-dialog__sheet').evaluate((sheet) => {
        const input = document.createElement('input');
        sheet.append(input);
        input.focus({ preventScroll: true });
      });
      await expect(field).not.toBeInViewport();
      await page.evaluate(() => window.visualViewport!.dispatchEvent(new Event('resize')));
      await expect(field).toBeFocused();
      await expect(field).toBeInViewport({ ratio: 1 });
      const bounds = await field.boundingBox();
      const layout = await page.evaluate(sceneLayout);
      expect(layout.scroll).toBeGreaterThan(0);
      expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(layout.button - layout.gap + 1);
    });
  });
}

const open = async (page: Page, story: string) => {
  await page.goto(`/?story=${story}&mode=preview`);
  await page.waitForSelector('html[data-storyloaded]', { state: 'attached' });
  await page.evaluate(() => document.fonts.ready);
};

test('SliderRow draws its start, its line and its large size to the pixel, and a word never wraps', async ({ page }) => {
  await open(page, 'sakuga--forms--sliderrow--start');
  const row = (name: string) => page.locator('.sk-sliderrow', { has: page.getByRole('slider', { name }) });
  const box = async (name: string, part: string) => (await row(name).locator(part).boundingBox())!;
  const track = await box('Warmth', '.sk-slidertrack'), mark = await box('Warmth', '.sk-slidertrack__start'), line = await box('Warmth', '.sk-slidertrack__line'), knob = await box('Warmth', '.sk-slidertrack__thumb');
  const middle = (b: { x: number; width: number }) => b.x + b.width / 2;
  expect([mark.width, mark.height, line.height, knob.width]).toEqual([2, 12, 4, 16]);
  expect(Math.abs(middle(mark) - middle(track))).toBeLessThan(0.6);
  expect(Math.abs(line.x - middle(knob))).toBeLessThan(0.6);
  expect(Math.abs(line.x + line.width - middle(mark))).toBeLessThan(0.6);
  await expect(row('Contrast').locator('.sk-slidertrack__start, .sk-slidertrack__line')).toHaveCount(0);
  /* The readout's column is 40 px until a word needs more */
  expect((await box('Warmth', '.sk-sliderrow__value')).width).toBe(40);
  await page.getByRole('slider', { name: 'Pace' }).press('End');
  const word = await box('Pace', '.sk-sliderrow__value');
  expect(word.width).toBeGreaterThan(40);
  expect(word.height).toBe(16);

  await open(page, 'sakuga--forms--sliderrow--large');
  const whole = (await row('Warmth').boundingBox())!, big = await box('Warmth', '.sk-slidertrack__thumb');
  expect([big.width, big.height]).toEqual([28, 28]);
  const slider = page.getByRole('slider', { name: 'Warmth' });
  const reach = await slider.evaluate((e) => parseFloat(getComputedStyle(e, '::before').height));
  expect(reach).toBe(44);
  await slider.press('Home');
  await expect.poll(async () => (await box('Warmth', '.sk-slidertrack__thumb')).x).toBeGreaterThanOrEqual(whole.x - 3);
});

test('SliderRow rests on its start under a real pointer', async ({ page }) => {
  await open(page, 'sakuga--forms--sliderrow--start');
  const slider = page.getByRole('slider', { name: 'Saturation' }), b = (await slider.boundingBox())!;
  const x = (v: number) => b.x + ((v + 100) / 200) * b.width;
  await page.mouse.move(x(60), b.y + 2);
  await page.mouse.down();
  await page.mouse.move(x(2), b.y + 2, { steps: 4 });
  await expect(slider).toHaveAttribute('aria-valuenow', '0');
  await page.mouse.move(x(-30), b.y + 2, { steps: 4 });
  await page.mouse.up();
  await expect(slider).not.toHaveAttribute('aria-valuenow', '0');
});

test('FlowHeader keeps a short title on one line beside two buttons at 320 px, and its desk spacing above a phone', async ({ page }) => {
  /* The story stands 24 px in from each side */
  await page.setViewportSize({ width: 320 + 48, height: 640 });
  await open(page, 'sakuga--navigation--flowheader--buttons');
  const title = page.getByRole('heading', { name: 'Choose a format' }), line = await title.evaluate((e) => parseFloat(getComputedStyle(e).lineHeight));
  expect((await title.boundingBox())!.height).toBe(line);
  const spacing = () => page.locator('.sk-flowhead').evaluate((e) => [getComputedStyle(e).paddingLeft, getComputedStyle(e).columnGap, getComputedStyle(e.querySelector('.sk-flowhead__end')!).columnGap]);
  expect(await spacing()).toEqual(['16px', '6px', '4px']);
  await page.setViewportSize({ width: 768, height: 640 });
  expect(await spacing()).toEqual(['24px', '12px', '12px']);
});

test('OptionTiles lines its pictures up at the top when one name takes two lines', async ({ page }) => {
  await open(page, 'sakuga--actions--optiontiles--pictures-long-name');
  const pics = await page.locator('.sk-tile__pic').evaluateAll((all) => all.map((e) => e.getBoundingClientRect().top));
  const heights = await page.getByRole('radio').evaluateAll((all) => all.map((e) => e.getBoundingClientRect().height));
  expect(new Set(pics).size).toBe(1);
  expect(new Set(heights).size).toBe(1);
  await open(page, 'sakuga--actions--optiontiles--pictures');
  expect((await page.getByRole('radio').first().boundingBox())!.height).toBeLessThan(heights[0]);
});

test('Picker sets every square picture at 36 px, so the names share one edge', async ({ page }) => {
  await open(page, 'sakuga--containers--picker--square');
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished)));
  const rows = await page.getByRole('option').evaluateAll((all) => all.map((e) => {
    const r = e.getBoundingClientRect(), pic = e.firstElementChild!.getBoundingClientRect(), name = e.querySelector('.sk-picker__label')!.getBoundingClientRect();
    return { pic: [pic.width, pic.height, pic.left - r.left], name: name.left - r.left, tall: r.height };
  }));
  expect(new Set(rows.map((r) => r.pic.join())).size).toBe(1);
  expect(rows[0].pic).toEqual([36, 36, 8]);
  expect(new Set(rows.map((r) => r.name)).size).toBe(1);
  expect(Math.min(...rows.map((r) => r.tall))).toBe(52);
  await open(page, 'sakuga--containers--picker--options');
  expect(await page.getByRole('option').first().locator('.sk-picker__slot').evaluate((e) => [e.clientWidth, getComputedStyle(e).backgroundColor])).toEqual([20, 'rgba(0, 0, 0, 0)']);
});

test('SliderRow gives every readout one width, so the tracks are one length, and a long one takes two centred lines', async ({ page }) => {
  await open(page, 'sakuga--forms--sliderrow--value-width');
  const rows = () => page.locator('.sk-sliderrow').evaluateAll((all) => all.map((row) => {
    const box = (s: string) => row.querySelector(s)!.getBoundingClientRect(), track = box('.sk-slidertrack'), value = row.querySelector('.sk-sliderrow__value')!, v = value.getBoundingClientRect();
    return { track: track.width, width: v.width, height: v.height, off: Math.abs(v.top + v.height / 2 - (track.top + track.height / 2)), cut: value.scrollWidth > value.clientWidth };
  }));
  const normal = await rows();
  expect(new Set(normal.map((r) => r.track)).size).toBe(1);
  expect(normal.map((r) => [r.width, r.height])).toEqual([[72, 16], [72, 16], [72, 32]]);
  for (const r of normal) expect([r.off < 0.6, r.cut]).toEqual([true, false]);
  await open(page, 'sakuga--forms--sliderrow--value-width-large-text');
  const large = await rows();
  expect(large.map((r) => [r.width, r.height, r.cut])).toEqual([[144, 32, false], [144, 32, false], [144, 64, false]]);
  expect(new Set(large.map((r) => r.track)).size).toBe(1);
  expect(large[0].track).toBeGreaterThanOrEqual(160);
});

test.describe('a slider under a finger', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 640 } });
  type Point = [number, number];
  /* A page with somewhere to go, both ways */
  const roomy = '[data-sk-story]{width:900px;height:2400px;padding-top:300px}';
  async function touch(page: Page, story: string, name: string, css = '') {
    await open(page, story);
    if (css) await page.addStyleTag({ content: css });
    const slider = page.getByRole('slider', { name, exact: true }).first(), cdp = await page.context().newCDPSession(page);
    await slider.scrollIntoViewIfNeeded();
    const b = (await slider.boundingBox())!, from: Point = [b.x + b.width * 0.7, b.y + b.height / 2];
    return {
      slider, left: b.x, width: b.width,
      value: async () => Number(await slider.getAttribute('aria-valuenow')),
      settled: () => page.locator('output').textContent(),
      scrolled: () => page.evaluate(() => [scrollX, scrollY]),
      /* The finger down 70% along the track, through each place counted from there, and up */
      async move(...by: Point[]) {
        const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', at?: Point) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: at ? [{ x: from[0] + at[0], y: from[1] + at[1] }] : [] });
        await send('touchStart', [0, 0]);
        for (const at of by) await send('touchMove', at);
        await send('touchEnd');
        await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
      },
    };
  }
  const line = (from: Point, to: Point, steps = 12): Point[] => Array.from({ length: steps }, (_, i) => [from[0] + ((to[0] - from[0]) * (i + 1)) / steps, from[1] + ((to[1] - from[1]) * (i + 1)) / steps]);
  const settle = 'sakuga--forms--sliderrow--settle';

  for (const aside of [1, 2]) {
    test(`a swipe up that starts ${aside} px to the side scrolls the page, and changes and settles nothing`, async ({ page }) => {
      const t = await touch(page, settle, 'Warmth', roomy), before = await t.value();
      await t.move([aside, 0], ...line([aside, 0], [aside + 20, -200]));
      await expect.poll(async () => (await t.scrolled())[1]).toBeGreaterThan(100);
      expect([await t.value(), await t.settled()]).toEqual([before, 'Settled 0 times']);
    });
  }

  for (const [taken, css] of [['', ''], [' and the browser leaves it to the slider', '.sk-slidertrack.is-live{touch-action:none}']]) test(`a swipe up where nothing can scroll${taken} changes and settles nothing`, async ({ page }) => {
    const t = await touch(page, settle, 'Warmth', 'html,body{overflow:hidden;height:100%}' + css), before = await t.value();
    await t.move(...line([0, 0], [3, -120]));
    expect([await t.value(), await t.settled(), await t.scrolled()]).toEqual([before, 'Settled 0 times', [0, 0]]);
  });

  test('a finger that goes more than 8 px down and comes back is no tap', async ({ page }) => {
    /* The browser takes no swipe here, so the slider alone has to tell it from a tap */
    const t = await touch(page, settle, 'Warmth', '.sk-slidertrack.is-live{touch-action:none}'), before = await t.value();
    await t.move(...line([0, 0], [0, 14], 7), ...line([0, 14], [0, 0], 7));
    expect([await t.value(), await t.settled()]).toEqual([before, 'Settled 0 times']);
  });

  test('a tap moves it to the finger, and settles once', async ({ page }) => {
    const t = await touch(page, settle, 'Warmth');
    await t.move([2, 3]);
    expect(Math.abs((await t.value()) - 40)).toBeLessThanOrEqual(3);
    expect(await t.settled()).toBe('Settled 1 time');
  });

  test('a sideways drag that drifts up follows the finger from 8 px, leaves the page still and settles once', async ({ page }) => {
    const t = await touch(page, settle, 'Warmth', roomy);
    await t.move(...line([0, 0], [-t.width * 0.45, -30]));
    expect(Math.abs((await t.value()) + 50)).toBeLessThanOrEqual(2);
    expect([await t.settled(), await t.scrolled()]).toEqual(['Settled 1 time', [0, 0]]);
  });

  for (const [what, story, name] of [
    ['an Inspector slider', 'sakuga--content--inspector--panel', 'Border'],
    ['Cropper\'s zoom', 'sakuga--inputs--cropper--zoom', 'Zoom'],
  ] as const) {
    test(`${what} keeps its value under a swipe up and follows a sideways drag`, async ({ page }) => {
      const t = await touch(page, story, name), before = await t.value();
      await t.move([1, 0], ...line([1, 0], [8, -90]));
      expect(await t.value()).toBe(before);
      await t.slider.scrollIntoViewIfNeeded();
      await t.move(...line([0, 0], [-t.width * 0.4, -6]));
      expect(await t.value()).not.toBe(before);
    });
  }
});
