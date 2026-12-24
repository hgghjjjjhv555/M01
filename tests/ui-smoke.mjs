#!/usr/bin/env node
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { chromium } from 'playwright';

const outputDir = resolve('artifacts');
await mkdir(outputDir, { recursive: true });
const htmlUrl = pathToFileURL(resolve('MTG-ENDLESS-v13-UX-v14-Final.html')).href;
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 1,
  isMobile: true,
  hasTouch: true,
});
const pageErrors = [];
page.on('pageerror', error => pageErrors.push(error.message));
page.on('request', request => {
  // The standalone UI must remain usable when remote requests are unavailable.
});
await page.route('**/*', route => {
  const url = route.request().url();
  if (url.startsWith('file:') || url.startsWith('data:') || url.startsWith('blob:')) return route.continue();
  return route.abort();
});

try {
  await page.goto(`${htmlUrl}?selftest`, { waitUntil: 'load' });
  await page.waitForFunction(
    () => document.documentElement.dataset.selftest === 'pass' || document.documentElement.dataset.selftest === 'fail',
    null,
    { timeout: 25000 },
  );
  const selfTestReport = await page.locator('#selftest-results').innerText();
  assert.equal(
    await page.evaluate(() => document.documentElement.dataset.selftest),
    'pass',
    selfTestReport,
  );
  await page.locator('#selftest-results').evaluate(element => element.remove());

  await page.locator('[data-go="setup"]').click();
  await page.locator('[data-lp="8000"]').click();
  await page.locator('#start-duel').click();
  await page.waitForFunction(() => document.querySelector('#duel-screen')?.classList.contains('active'));
  await page.waitForTimeout(120);

  const portrait = await page.evaluate(() => {
    const rect = selector => {
      const r = document.querySelector(selector).getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height, right: r.right, bottom: r.bottom };
    };
    return {
      orientation: document.querySelector('#app').dataset.layoutOrientation,
      tall: document.querySelector('.duel-shell').classList.contains('tall'),
      app: rect('#app'),
      stage: rect('#duel-screen .board-stage'),
      stagePaddingTop: getComputedStyle(document.querySelector('#duel-screen .board-stage')).paddingTop,
      mat: rect('#duel-screen .arena-mat'),
      opponentHud: rect('#duel-screen .duel-top .player-hud.opponent'),
      playerHud: rect('#duel-screen .own-hud'),
      hand: rect('#duel-screen .hand-row'),
      opponentLife: document.querySelector('#top-opp-lp').textContent.trim(),
    };
  });
  assert.equal(portrait.orientation, 'portrait');
  assert.equal(portrait.tall, true);
  assert.equal(portrait.opponentLife, '8,000');
  assert(portrait.stage.width > 300, 'portrait board stage should occupy the available width');
  assert(portrait.mat.width > 180 && portrait.mat.height > 200, 'portrait mat should not collapse');
  assert(portrait.mat.x >= portrait.app.x - 1 && portrait.mat.right <= portrait.app.right + 1, 'portrait mat must remain inside viewport edges');
  assert(portrait.mat.bottom <= portrait.hand.y + 12, 'portrait mat must not overlap the player hand');
  await page.screenshot({ path: resolve(outputDir, 'duel-portrait.png'), fullPage: false });

  await page.setViewportSize({ width: 1280, height: 720 });
  await page.evaluate(() => window.MTGOrientation?.apply());
  await page.waitForFunction(() => document.querySelector('#app')?.dataset.layoutOrientation === 'landscape');
  await page.waitForTimeout(200);
  const landscape = await page.evaluate(() => {
    const rect = selector => {
      const r = document.querySelector(selector).getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height, right: r.right, bottom: r.bottom };
    };
    const shell = document.querySelector('.duel-shell');
    return {
      orientation: document.querySelector('#app').dataset.layoutOrientation,
      tall: shell.classList.contains('tall'),
      gridAreas: getComputedStyle(shell).gridTemplateAreas,
      app: rect('#app'),
      stage: rect('#duel-screen .board-stage'),
      stagePaddingTop: getComputedStyle(document.querySelector('#duel-screen .board-stage')).paddingTop,
      matTransform: getComputedStyle(document.querySelector('#duel-screen .arena-mat')).transform,
      mat: rect('#duel-screen .arena-mat'),
      opponentHud: rect('#duel-screen .duel-top .player-hud.opponent'),
      playerHud: rect('#duel-screen .own-hud'),
      hand: rect('#duel-screen .hand-row'),
    };
  });
  assert.equal(landscape.orientation, 'landscape');
  assert.equal(landscape.tall, false);
  assert(landscape.gridAreas.includes('stage stage'), 'landscape board stage should span both columns');
  assert(landscape.stage.height >= 220, `landscape board stage too short: ${landscape.stage.height}`);
  assert(landscape.mat.width >= 280 && landscape.mat.height >= 220, `landscape mat is too small: ${JSON.stringify(landscape.mat)}`);
  await page.screenshot({ path: resolve(outputDir, 'duel-landscape.png'), fullPage: false });
  assert(landscape.mat.bottom <= landscape.hand.y + 1, `landscape mat overlaps hand by ${(landscape.mat.bottom-landscape.hand.y).toFixed(1)}px (mat bottom ${landscape.mat.bottom}, hand top ${landscape.hand.y}, stage padding ${landscape.stagePaddingTop})`);
  assert(landscape.opponentHud.x > landscape.app.x + landscape.app.width * 0.45, 'opponent HUD should remain on the far right');
  assert(landscape.playerHud.x < landscape.app.x + landscape.app.width * 0.35, 'player HUD should remain at bottom-left');
  assert(landscape.hand.x > landscape.app.x + landscape.app.width * 0.20, 'player hand should share the bottom-right band');
  await page.locator('#open-game-settings').click();
  await page.waitForFunction(() => document.querySelector('#game-settings-overlay')?.classList.contains('open'));
  const controls = await page.evaluate(() => {
    const music = document.querySelector('#game-settings-overlay .music-play-toggle');
    const toggle = document.querySelector('#game-settings-overlay button.toggle');
    const gear = document.querySelector('#open-game-settings');
    return {
      music: { width: getComputedStyle(music).width, height: getComputedStyle(music).height, radius: getComputedStyle(music).borderRadius },
      toggle: {
        width: getComputedStyle(toggle).width,
        height: getComputedStyle(toggle).height,
        trackWidth: getComputedStyle(toggle, '::before').width,
        trackHeight: getComputedStyle(toggle, '::before').height,
      },
      gear: { background: getComputedStyle(gear).backgroundColor, backgroundImage: getComputedStyle(gear).backgroundImage, shadow: getComputedStyle(gear).boxShadow },
    };
  });
  assert.equal(controls.music.width, '40px');
  assert.equal(controls.music.height, '40px');
  assert.equal(controls.music.radius, '50%');
  assert.equal(controls.toggle.width, '48px');
  assert.equal(controls.toggle.height, '44px');
  assert.equal(controls.toggle.trackWidth, '42px');
  assert.equal(controls.toggle.trackHeight, '24px');
  assert.equal(controls.gear.backgroundImage, 'none');
  assert.equal(controls.gear.shadow, 'none');

  const themeColors = await page.evaluate(async () => {
    const app = document.querySelector('#app');
    const html = document.documentElement;
    const selectors = {
      opponentHud: '#duel-screen .duel-top .player-hud.opponent',
      setupBack: '#setup-screen [data-back]',
      deckBack: '#decks-screen .deck-library-head [data-back]',
      deleteDeck: '#decks-screen .delete-decks-icon',
      newDeck: '#decks-screen #new-deck',
    };
    const result = {};
    for (const theme of ['dark', 'amoled']) {
      app.dataset.theme = theme;
      html.dataset.theme = theme;
      await new Promise(resolve => setTimeout(resolve, 260));
      result[theme] = Object.fromEntries(Object.entries(selectors).map(([key, selector]) => [
        key, getComputedStyle(document.querySelector(selector)).backgroundColor,
      ]));
    }
    app.dataset.theme = 'dark';
    html.dataset.theme = 'dark';
    return result;
  });
  for (const theme of ['dark', 'amoled']) {
    const expected = theme === 'dark' ? 'rgb(27, 30, 33)' : 'rgb(5, 5, 5)';
    for (const key of ['opponentHud', 'setupBack', 'deckBack']) {
      assert.equal(themeColors[theme][key], expected, `${theme} ${key} surface`);
    }
    assert.equal(themeColors[theme].deleteDeck, theme === 'dark' ? expected : 'rgb(9, 9, 9)', `${theme} delete surface`);
    assert.equal(themeColors[theme].newDeck, 'rgb(255, 255, 255)', `${theme} new-deck primary action`);
  }

  if (pageErrors.length) throw new Error(`Browser page errors:\n${pageErrors.join('\n')}`);
  process.stdout.write(JSON.stringify({ selfTest: 'pass', portrait, landscape, controls, themeColors }, null, 2) + '\n');
} finally {
  await browser.close();
}
