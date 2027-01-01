import { expect, test } from '@playwright/test';

/* What a screen reader hears, exactly, in a real browser: jsdom joins inline parts without the spaces a browser computes, so the
   unit tests cannot pin these names down. */
const cases: { story: string; role: 'button' | 'group' | 'heading' | 'option' | 'radio'; name: string }[] = [
  { story: 'sakuga--actions--button--trailing', role: 'button', name: 'Subscribe $4 a month' },
  { story: 'sakuga--actions--optiontiles--end-note', role: 'radio', name: 'Large 20 × 30 cm instead of €25 €20 about £16' },
  { story: 'sakuga--containers--picker--group-end', role: 'group', name: 'Your albums 2 of 10' },
  { story: 'sakuga--containers--picker--spoken', role: 'option', name: 'Night Drive, your library, 24 songs' },
  { story: 'sakuga--navigation--sectionheader--group', role: 'heading', name: 'The Guild 4' },
];

for (const c of cases) {
  test(`${c.story} names "${c.name}"`, async ({ page }) => {
    await page.goto(`/?story=${c.story}&mode=preview`);
    await page.waitForSelector('html[data-storyloaded]');
    await expect(page.getByRole(c.role, { name: c.name, exact: true })).toHaveCount(1);
  });
}
