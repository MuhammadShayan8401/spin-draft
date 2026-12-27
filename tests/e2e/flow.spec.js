'use strict';
const { test, expect } = require('@playwright/test');
const { open } = require('./helpers');

test('a new player reaches a first pick without scrolling to the pitch, and back returns home', async ({ page }) => {
  const errors = await open(page);
  await expect(page.locator('#locBox')).toBeVisible();          // guests start on "This device"
  await page.locator('#modes [data-mode=ai]').click();
  await expect(page.locator('#names input').last()).toBeDisabled();
  await page.locator('#modes [data-mode=classic]').click();
  await page.locator('#adv summary').click();
  await page.locator('#tossOn').uncheck();
  await page.locator('#start').click();
  await page.locator('#spinBtn').click();
  await expect(page.locator('#squad .pl').first()).toBeVisible({ timeout: 20000 });
  await expect(page.locator('.sl.open.on')).toHaveCount(0);      // nothing is chosen for the player
  const player = page.locator('#squad .pl:not([disabled])').first();
  const spot = (await player.locator('em').innerText()).split('/')[0];
  await player.click();
  await expect(page.locator('.sl.open.on .dot')).toHaveText(spot); // he goes to his own position
  await page.goBack();
  await expect(page.locator('#setup')).toBeVisible();
  await expect(page.locator('#resume')).toBeVisible();
  await page.locator('#resume').click();
  await expect(page.locator('#game')).toBeVisible();
  expect(errors).toEqual([]);
});
