'use strict';
const { test, expect } = require('@playwright/test');
const { open, takeTurn } = require('./helpers');

test('two players: budget, challenges and legends in one online room', async ({ browser }) => {
  const [a, b] = [await browser.newPage(), await browser.newPage()];
  const errors = [await open(a), await open(b)];
  await a.locator('#tabOnline').click();
  await a.locator('#onName').fill('Asha');
  await a.locator('#onCreate').click();
  await expect(a.locator('#lobby')).toBeVisible();
  const code = (await a.locator('#lobby').innerText()).match(/\b[A-HJKMNP-Z2-9]{6}\b/)[0];
  await b.locator('#tabOnline').click();
  await b.locator('#onName').fill('Bilal');
  await b.locator('#onCode').fill(code);
  await b.locator('#onJoin').click();
  await expect(b.locator('#lobby')).toBeVisible();

  await a.locator('#lobAdv summary').click();
  await a.locator('#lobToss').uncheck();
  await a.locator('#lobPos').uncheck();
  await a.locator('#lobBudget').selectOption('100');
  await a.locator('#lobEra').selectOption('both');
  await a.locator('#lobChSel').selectOption('classic');
  await expect(b.locator('#lobBudget')).toHaveValue('100');
  await a.locator('#lobStart').click();

  const first = await takeTurn(a);
  await expect(b.locator('#game')).toContainText(first, { timeout: 15000 });
  const second = await takeTurn(b);
  await expect(a.locator('#game')).toContainText(second, { timeout: 15000 });
  await expect(a.locator('#wallets')).toBeVisible();
  expect(errors.flat()).toEqual([]);
});
