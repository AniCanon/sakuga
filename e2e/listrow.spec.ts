import { expect, test } from '@playwright/test';

/* A Shift or Cmd press on a row that does something picks it, takes focus and selects none of the words between the presses */
for (const modifier of ['Shift', 'Meta'] as const)
  test(`a ${modifier}-click on a list row picks it and selects no text`, async ({ page }) => {
    await page.goto('/?story=sakuga--content--listrow--picking&mode=preview');
    await page.waitForSelector('html[data-storyloaded]', { state: 'attached' });
    await page.getByRole('link', { name: /^1\.1/ }).click();
    await page.getByRole('link', { name: /^1\.3/ }).click({ modifiers: [modifier] });
    await expect(page.locator('output')).toHaveText('1.1, 1.3');
    expect(await page.evaluate(() => getSelection()?.toString() ?? '')).toBe('');
    await expect(page.getByRole('link', { name: /^1\.3/ })).toBeFocused();
  });

test('the words of a row without an action can still be selected', async ({ page }) => {
  await page.goto('/?story=sakuga--content--listrow--selected&mode=preview');
  await page.waitForSelector('html[data-storyloaded]', { state: 'attached' });
  await page.getByText('Cue 1 · rain').click();
  await page.getByText('Cue 2 · wind').click({ modifiers: ['Shift'] });
  expect(await page.evaluate(() => getSelection()?.toString() ?? '')).toContain('Cue');
});
