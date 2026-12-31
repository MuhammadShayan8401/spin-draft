'use strict';
const { test, expect } = require('@playwright/test');
const { open } = require('./helpers');

/* count notes started, without caring what the engine calls its audio classes */
const spy = () => {
  window.started = 0;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  const make = Ctx.prototype.createOscillator;
  Ctx.prototype.createOscillator = function () { window.started++; return make.call(this); };
};

test('sound starts after a tap, the sliders work and the choice is remembered', async ({ page }) => {
  await page.addInitScript(spy);
  const errors = await open(page);
  await page.locator('#muteBtn').click();
  await page.locator('#soundTest').click();
  await expect.poll(() => page.evaluate(() => window.started)).toBeGreaterThan(1);

  await page.locator('#vol_music').fill('30');
  await expect(page.locator('#out_music')).toHaveText('30%');
  await page.locator('#soundMute').click();
  await expect(page.locator('#muteBtn')).toHaveAttribute('data-level', '0');
  await page.waitForTimeout(800);
  const after = await page.evaluate(() => window.started);
  await page.waitForTimeout(800);
  expect(await page.evaluate(() => window.started)).toBe(after);

  await page.reload();
  expect(await page.evaluate(() => [SOUND.muted, SOUND.music])).toEqual([true, 30]);
  expect(errors).toEqual([]);
});

test('settings saved by the old on/off switches carry over', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('sd_sound', JSON.stringify({ music: false, effects: true })));
  const errors = await open(page);
  expect(await page.evaluate(() => [SOUND.muted, SOUND.music, SOUND.effects])).toEqual([false, 0, 70]);
  expect(errors).toEqual([]);
});
