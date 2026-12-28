'use strict';
const { test, expect } = require('@playwright/test');
const { open, takeTurn } = require('./helpers');

test.use({ serviceWorkers: 'allow' });

test('after one online visit the computer can be played with no connection', async ({ page, context }) => {
  const errors = await open(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await page.locator('#modes [data-mode=ai]').click();
  await page.locator('#aiLevel').selectOption('expert');
  await page.locator('#adv summary').click();
  await page.locator('#tossOn').uncheck();
  await page.locator('#start').click();
  await takeTurn(page);
  await expect(page.locator('#aiMsg')).toContainText('Computer picked', { timeout: 30000 });
  expect(errors).toEqual([]);
});
