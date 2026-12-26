'use strict';
const { test, expect } = require('@playwright/test');
const { open, takeTurn } = require('./helpers');

async function start(page, mode) {
  await page.locator('#tabLocal').click();
  await page.locator(`#modes [data-mode=${mode}]`).click();
  await page.locator('#adv summary').click();
  await page.locator('#tossOn').uncheck();
  await page.locator('#posOn').uncheck();
  await page.locator('#start').click();
}

test('a budget match is saved and resumes after a reload', async ({ page }) => {
  const errors = await open(page);
  await start(page, 'budget');
  const name = await takeTurn(page);
  await expect(page.locator('#wallets')).toBeVisible();
  await page.reload();
  await page.locator('#resume').click();
  await expect(page.locator('#game')).toContainText(name);
  expect(errors).toEqual([]);
});

test('the computer takes its turn and the AI Lab opens', async ({ page }) => {
  const errors = await open(page);
  await start(page, 'ai');
  await takeTurn(page);
  await expect(page.locator('#aiMsg')).toContainText('Computer picked', { timeout: 30000 });
  // open the Lab while the computer is in the middle of its next spin: the button must still work
  await page.waitForFunction(() => S.busy);
  await page.locator('#gameWhy').click();
  await expect(page.locator('#labWhy')).toContainText('took');
  await page.waitForFunction(() => !S.busy);
  await expect(page.locator('#labPage')).toBeVisible();
  await expect(page.locator('#game')).toBeHidden();
  await page.locator('#labBack').click();
  await expect(page.locator('#game')).toBeVisible();
  expect(errors).toEqual([]);
});

test('every home screen opens and closes', async ({ page }) => {
  const errors = await open(page);
  await page.locator('#tabLocal').click();
  await page.locator('#modes [data-mode=budget]').click();
  await page.locator('#openBudget').click();
  await expect(page.locator('#bpList li').first()).toBeVisible();
  await page.locator('#bpBack').click();
  await page.locator('#modes [data-mode=challenge]').click();
  await page.locator('#openChallenge').click();
  await expect(page.locator('#cpList li').first()).toBeVisible();
  await page.locator('#cpBack').click();
  expect(errors).toEqual([]);
});
