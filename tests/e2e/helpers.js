'use strict';
const { expect } = require('@playwright/test');

/** Opens the game as a guest and fails the test on any script error. */
async function open(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await page.goto('/');
  await page.locator('#guestBtn').click();
  return errors;
}

/** Spin (all wheels), then take the first player on offer. */
async function takeTurn(page) {
  const pick = page.locator('#pick');
  // wait until the game wants something from us: a spin (button ready) or a player
  const next = () => page.waitForFunction(() => {
    const shown = (e) => e && !e.disabled && e.getClientRects().length > 0;
    if (shown(document.querySelector('#spinBtn'))) return 'spin';
    return shown(document.querySelector('#pick')) ? 'pick' : false;
  }, null, { timeout: 30000 }).then((h) => h.jsonValue());
  for (let i = 0; i < 4 && (await next()) === 'spin'; i++) await page.locator('#spinBtn').click();
  await expect(pick).toBeVisible();
  if (!(await page.locator('#squad .pl').count())) await page.locator('.sl.open').first().click();
  const player = page.locator('#squad .pl:not([disabled])').first();
  await expect(player).toBeVisible();
  const name = await player.getAttribute('data-name');
  await player.click();
  await page.locator('#add').click();
  return name;
}

module.exports = { open, takeTurn };
