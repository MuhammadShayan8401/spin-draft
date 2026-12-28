'use strict';
const { test, expect } = require('@playwright/test');
const { open, takeTurn } = require('./helpers');

test('sound starts after a tap, plays through a turn and stays muted once muted', async ({ page }) => {
  await page.addInitScript(() => {
    window.started = 0;
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...a) { window.started++; return start.apply(this, a); };
  });
  const errors = await open(page);
  await page.locator('#tabLocal').click();
  await page.locator('#adv summary').click();
  await page.locator('#tossOn').uncheck();
  await page.locator('#start').click();
  await takeTurn(page);
  expect(await page.evaluate(() => window.started)).toBeGreaterThan(5);
  await page.locator('#muteBtn').click();
  await page.waitForTimeout(800);
  const after = await page.evaluate(() => window.started);
  await page.waitForTimeout(800);
  expect(await page.evaluate(() => window.started)).toBe(after);
  await page.reload();
  expect(await page.evaluate(() => [SOUND.music, SOUND.effects])).toEqual([false, false]);
  expect(errors).toEqual([]);
});
