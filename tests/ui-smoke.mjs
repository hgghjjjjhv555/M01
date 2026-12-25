#!/usr/bin/env node
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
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
const pageConsoleErrors = [];
const failedRequests = [];
page.on('pageerror', error => pageErrors.push(error.message));
page.on('console', message => { if (message.type() === 'error') pageConsoleErrors.push(message.text()); });
page.on('requestfailed', request => failedRequests.push({ url:request.url(), failure:request.failure()?.errorText || 'unknown' }));
page.on('request', request => {
  // The standalone UI must remain usable when remote requests are unavailable.
});
await page.route('**/*', route => {
  const url = route.request().url();
  if (url.startsWith('file:') || url.startsWith('data:') || url.startsWith('blob:')) return route.continue();
  return route.abort();
});

const touchTap = async targetOrSelector => {
  const target = typeof targetOrSelector === 'string' ? page.locator(targetOrSelector).first() : targetOrSelector;
  await target.waitFor({ state: 'visible' });
  await target.scrollIntoViewIfNeeded();
  const box = await target.boundingBox();
  assert(box && box.width > 0 && box.height > 0, 'touch target must have a visible hit area: ' + String(targetOrSelector));
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
};
const pointerHold = async (targetOrSelector, duration = 650) => {
  const target = typeof targetOrSelector === 'string' ? page.locator(targetOrSelector).first() : targetOrSelector;
  await target.waitFor({ state:'visible' });
  await target.scrollIntoViewIfNeeded();
  const box = await target.boundingBox();
  assert(box && box.width > 0 && box.height > 0, 'long-press target must have a visible hit area');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  try {
    await page.waitForTimeout(duration);
  } finally {
    await page.mouse.up();
  }
};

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
  // The diagnostics exercise navigation in their own fixtures. Reload so the
  // touchscreen journey starts with a clean browser history and route state.
  await page.goto(htmlUrl, { waitUntil: 'load' });
  await page.waitForFunction(() => document.querySelector('#home-screen')?.classList.contains('active'));
  const screenAnimationName = () => page.locator('#home-screen').evaluate(el => getComputedStyle(el).animationName);
  assert.equal(await screenAnimationName(),'ux-screen-enter','active screens must use the canonical CSS14 entry animation');
  await page.emulateMedia({ reducedMotion:'reduce' });
  assert.equal(await screenAnimationName(),'none','reduced-motion must disable the screen entry animation');
  await page.emulateMedia({ reducedMotion:'no-preference' });
  assert.equal(await screenAnimationName(),'ux-screen-enter','normal motion must restore the canonical screen entry animation');

  // Verify the home lobby, global settings and About page at the user's 811×384 landscape viewport.
  await page.setViewportSize({width:811,height:384});
  await page.evaluate(() => window.MTGOrientation?.apply());
  await page.waitForFunction(() => document.querySelector('#app')?.dataset.layoutOrientation === 'landscape');
  await page.waitForTimeout(180);
  const homeCompactLandscape=await page.evaluate(()=>{
    const rect=el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom};};
    const screen=document.querySelector('#home-screen'),layout=screen.querySelector('.home-layout');
    return {
      orientation:document.querySelector('#app').dataset.layoutOrientation,
      viewport:{width:innerWidth,height:innerHeight},
      screen:rect(screen),layout:rect(layout),
      brand:rect(screen.querySelector('.home-brand')),
      nav:rect(screen.querySelector('.home-nav')),
      buttons:[...screen.querySelectorAll('.home-action')].map(rect),
      gear:rect(document.querySelector('#home-settings-gear')),
      scrollWidth:document.documentElement.scrollWidth
    };
  });
  assert.equal(homeCompactLandscape.orientation,'landscape');
  assert.deepEqual(homeCompactLandscape.viewport,{width:811,height:384});
  assert.equal(homeCompactLandscape.buttons.length,3,'lobby must retain all three primary destinations');
  assert(homeCompactLandscape.brand.width>250&&homeCompactLandscape.brand.height>0,'lobby brand must remain visible in compact landscape: '+JSON.stringify(homeCompactLandscape));
  assert(homeCompactLandscape.buttons.every(box=>box.width>=140&&box.height>=50&&box.x>=0&&box.right<=811&&box.y>=0&&box.bottom<=384),'all lobby destinations must remain touchable and inside the viewport: '+JSON.stringify(homeCompactLandscape));
  assert(homeCompactLandscape.gear.width>=43.5&&homeCompactLandscape.gear.height>=43.5&&homeCompactLandscape.gear.x>=0&&homeCompactLandscape.gear.right<=811,'lobby settings control must retain a full touch target: '+JSON.stringify(homeCompactLandscape));
  assert(homeCompactLandscape.scrollWidth<=811,'lobby must not create horizontal page overflow: '+JSON.stringify(homeCompactLandscape));
  await page.screenshot({path:resolve(outputDir,'home-lobby-landscape-811x384.png'),fullPage:false});

  await touchTap('#home-settings-gear');
  await page.waitForFunction(() => document.querySelector('#settings-screen')?.classList.contains('active'));
  await page.waitForTimeout(140);
  const settingsCompactLandscape=await page.evaluate(()=>{
    const screen=document.querySelector('#settings-screen');
    const content=screen.querySelector('.screen-scroll');
    const rect=el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom};};
    return {
      screen:rect(screen),content:rect(content),
      screenOverflowY:getComputedStyle(screen).overflowY,
      contentOverflowY:getComputedStyle(content).overflowY,
      screenScrollHeight:screen.scrollHeight,screenClientHeight:screen.clientHeight,
      contentHeight:content.scrollHeight,
      rowCount:screen.querySelectorAll('.setting-row').length,
      rows:[...screen.querySelectorAll('.setting-row')].map(rect),
      volume:rect(screen.querySelector('#setting-music-volume').closest('.music-volume-row')),
      documentWidth:document.documentElement.scrollWidth
    };
  });
  assert(settingsCompactLandscape.rowCount>=9,'settings must retain the screen, gameplay and audio controls');
  assert.equal(settingsCompactLandscape.screenOverflowY,'auto','settings screen must own vertical scrolling');
  assert(settingsCompactLandscape.screenScrollHeight>settingsCompactLandscape.screenClientHeight,'compact settings must expose all groups through the screen scroll owner: '+JSON.stringify(settingsCompactLandscape));
  assert.equal(settingsCompactLandscape.contentOverflowY,'visible','settings content must not create a competing nested scroller');
  assert(settingsCompactLandscape.volume.width>200,'music volume control must retain a usable width: '+JSON.stringify(settingsCompactLandscape));
  assert(settingsCompactLandscape.documentWidth<=811,'settings must not create horizontal page overflow');
  await page.screenshot({path:resolve(outputDir,'settings-landscape-811x384.png'),fullPage:false});
  const settingsBottom=await page.locator('#settings-screen').evaluate(el=>{
    el.scrollTop=el.scrollHeight;
    const volume=document.querySelector('#setting-music-volume').closest('.music-volume-row').getBoundingClientRect();
    const viewport=el.getBoundingClientRect();
    return {scrollTop:el.scrollTop,maxScroll:el.scrollHeight-el.clientHeight,volumeBottom:volume.bottom,screenBottom:viewport.bottom};
  });
  assert(settingsBottom.maxScroll>0&&settingsBottom.scrollTop>0,'settings screen must scroll to the audio controls at 811×384: '+JSON.stringify(settingsBottom));
  assert(settingsBottom.volumeBottom<=settingsBottom.screenBottom+1,'music volume row must remain reachable at the bottom of settings: '+JSON.stringify(settingsBottom));
  await page.locator('#settings-screen').evaluate(el=>{el.scrollTop=0;});
  await touchTap('#settings-screen [data-back]');
  await page.waitForFunction(() => document.querySelector('#home-screen')?.classList.contains('active'));

  await touchTap('#home-screen .home-action[data-go="about"]');
  await page.waitForFunction(() => document.querySelector('#about-screen')?.classList.contains('active'));
  const aboutCompactLandscape=await page.evaluate(()=>{
    const screen=document.querySelector('#about-screen'),scroll=screen.querySelector('.screen-scroll');
    const panel=screen.querySelector('.about-panel'),button=panel.querySelector('[data-go="home"]');
    const rect=el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom};};
    return {
      screen:rect(screen),scroll:rect(scroll),panel:rect(panel),button:rect(button),
      scrollHeight:scroll.scrollHeight,clientHeight:scroll.clientHeight,
      documentWidth:document.documentElement.scrollWidth
    };
  });
  assert(aboutCompactLandscape.panel.width>260&&aboutCompactLandscape.panel.width<=811,'About panel must remain readable at 811×384: '+JSON.stringify(aboutCompactLandscape));
  assert(aboutCompactLandscape.button.width>=120&&aboutCompactLandscape.button.height>=38,'About return action must remain touchable: '+JSON.stringify(aboutCompactLandscape));
  assert(aboutCompactLandscape.documentWidth<=811,'About page must not create horizontal page overflow');
  await page.locator('#about-screen .screen-scroll').evaluate(el=>{el.scrollTop=el.scrollHeight;});
  const aboutReturn=await page.locator('#about-screen [data-go="home"]').boundingBox();
  assert(aboutReturn&&aboutReturn.y>=0&&aboutReturn.y+aboutReturn.height<=384,'About return action must remain reachable at the bottom of the short viewport');
  await page.screenshot({path:resolve(outputDir,'about-landscape-811x384.png'),fullPage:false});
  await touchTap('#about-screen [data-go="home"]');
  await page.waitForFunction(() => document.querySelector('#home-screen')?.classList.contains('active'));
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(() => window.MTGOrientation?.apply());
  await page.waitForFunction(() => document.querySelector('#app')?.dataset.layoutOrientation === 'portrait');

  // The active filter stays neutral, while the button's scale transition remains visible.
  await page.evaluate(() => {
    const button=document.createElement('button');
    button.id='css-active-feedback-test';
    button.className='btn';
    button.textContent='Press QA';
    button.style.cssText='position:fixed;left:12px;top:12px;z-index:99999;';
    document.body.appendChild(button);
  });
  const feedbackButton=page.locator('#css-active-feedback-test');
  const feedbackBox=await feedbackButton.boundingBox();
  assert(feedbackBox,'active feedback fixture must have a visible hit area');
  await page.mouse.move(feedbackBox.x+feedbackBox.width/2,feedbackBox.y+feedbackBox.height/2);
  await page.mouse.down();
  try {
    await page.waitForTimeout(220);
    const activeStyle=await feedbackButton.evaluate(element=>{
      const style=getComputedStyle(element);
      return {filter:style.filter,scale:new DOMMatrixReadOnly(style.transform).a};
    });
    assert.equal(activeStyle.filter,'none','pressed buttons must not receive the legacy brightness filter');
    assert(activeStyle.scale<1,'pressed buttons must retain the scale feedback');
  } finally {
    await page.mouse.up();
    await feedbackButton.evaluate(element=>element.remove());
  }
  // Exercise real touchscreen input through group navigation, opening, creation and back.
  await touchTap('#home-screen .home-action[data-go="decks"]');
  await page.waitForFunction(() => document.querySelector('#decks-screen')?.classList.contains('active'));
  const templateTile = page.locator('#preset-deck-grid .character-template-tile').first();
  await templateTile.waitFor({ state:'visible' });
  const templateGeometry = await templateTile.evaluate(tile => {
    const art=tile.querySelector('.deck-tile-art'),copy=tile.querySelector('.deck-tile-copy');
    const box=tile.getBoundingClientRect(),artBox=art.getBoundingClientRect(),copyBox=copy.getBoundingClientRect();
    return {
      tileRatio:box.width/box.height,artRatio:artBox.width/artBox.height,
      artBeforeCopy:artBox.bottom<=copyBox.top+1,
      aspectRatio:getComputedStyle(tile).aspectRatio,
      artAspectRatio:getComputedStyle(art).aspectRatio
    };
  });
  assert(Math.abs(templateGeometry.tileRatio-.65)<.09,'character template tile must keep the 0.65 portrait ratio: '+JSON.stringify(templateGeometry));
  assert(Math.abs(templateGeometry.artRatio-1)<.08&&templateGeometry.artAspectRatio==='1 / 1','character template artwork must remain square: '+JSON.stringify(templateGeometry));
  assert(templateGeometry.artBeforeCopy,'character template name must remain below the artwork');
  await touchTap('#user-deck-grid .user-deck-tile');
  await page.waitForFunction(() => document.querySelector('#deck-detail-screen')?.classList.contains('active'));

  // Exercise the full catalogue, responsive filter drawer and card detail at 811×384.
  await page.setViewportSize({width:811,height:384});
  await page.evaluate(() => window.MTGOrientation?.apply());
  await page.waitForFunction(() => document.querySelector('#app')?.dataset.layoutOrientation === 'landscape');
  await page.waitForTimeout(160);
  await touchTap('#open-full-catalog');
  await page.waitForFunction(() => document.querySelector('#editor-screen')?.classList.contains('active'));
  await page.waitForTimeout(180);
  await touchTap('#filter-toggle');
  await page.waitForFunction(() => document.querySelector('#filter-toggle')?.getAttribute('aria-expanded')==='true');
  const catalogCompactLandscape=await page.evaluate(()=>{
    const screen=document.querySelector('#editor-screen');
    const shell=screen.querySelector('.catalog-page-shell');
    const drawer=document.querySelector('#catalog-filter-drawer');
    const scroll=document.querySelector('#catalog-scroll');
    const rect=el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom};};
    return {
      viewport:{width:innerWidth,height:innerHeight},
      screen:rect(screen),shell:rect(shell),
      head:rect(screen.querySelector('.catalog-page-head')),
      search:rect(screen.querySelector('.catalog-search-row')),
      tabs:rect(screen.querySelector('.catalog-category-tabs')),
      drawer:rect(drawer),
      meta:rect(screen.querySelector('.catalog-meta')),
      results:rect(scroll),
      footer:rect(screen.querySelector('.catalog-selection-bar')),
      drawerOverflowY:getComputedStyle(drawer).overflowY,
      drawerScrollHeight:drawer.scrollHeight,
      drawerClientHeight:drawer.clientHeight,
      selectCount:drawer.querySelectorAll('.custom-select-shell.is-advanced-select').length,
      selectBoxes:[...drawer.querySelectorAll('.custom-select-shell.is-advanced-select')].map(shell=>rect(shell.querySelector('.custom-select-trigger'))),
      nativeSourceWidths:[...drawer.querySelectorAll('select.advanced-select')].map(select=>select.getBoundingClientRect().width),
      resultColumns:getComputedStyle(document.querySelector('#catalog-grid')).gridTemplateColumns.split(' ').length,
      mountedCards:document.querySelectorAll('#catalog-grid .catalog-card').length,
      documentWidth:document.documentElement.scrollWidth
    };
  });
  assert.deepEqual(catalogCompactLandscape.viewport,{width:811,height:384});
  assert.equal(await page.locator('#catalog-filter-drawer').evaluate(el=>el.classList.contains('open')),true);
  assert(catalogCompactLandscape.head.bottom<=catalogCompactLandscape.search.y+2&&catalogCompactLandscape.search.bottom<=catalogCompactLandscape.tabs.y+2,'catalog header and search must keep separate rows: '+JSON.stringify(catalogCompactLandscape));
  assert(catalogCompactLandscape.drawer.width>300&&catalogCompactLandscape.drawer.x>=0&&catalogCompactLandscape.drawer.right<=811,'catalog filter drawer must remain within screen width: '+JSON.stringify(catalogCompactLandscape));
  assert(catalogCompactLandscape.drawer.height>0&&catalogCompactLandscape.drawer.height<=112,'compact landscape filter drawer must fit its 28.5dvh budget: '+JSON.stringify(catalogCompactLandscape));
  assert.equal(catalogCompactLandscape.drawerOverflowY,'auto','advanced filters must remain internally scrollable');
  assert.equal(catalogCompactLandscape.selectCount,5,'all five visible custom filter controls must remain present');
  assert(catalogCompactLandscape.selectBoxes.every(box=>box.width>=100&&box.height>=38&&box.x>=0&&box.right<=811&&box.y>=catalogCompactLandscape.drawer.y-1&&box.bottom<=catalogCompactLandscape.drawer.bottom+1),'visible custom filter triggers must fit within the drawer: '+JSON.stringify(catalogCompactLandscape));
  assert(catalogCompactLandscape.nativeSourceWidths.every(width=>width<=1.1),'the original native selects should remain visually hidden behind custom triggers: '+JSON.stringify(catalogCompactLandscape));
  assert(catalogCompactLandscape.results.height>=50&&catalogCompactLandscape.results.y>=catalogCompactLandscape.drawer.bottom-1,'catalog result area must retain visible space below the filter drawer: '+JSON.stringify(catalogCompactLandscape));
  assert(catalogCompactLandscape.resultColumns>=4,'catalog cards must retain a multi-column grid in compact landscape: '+JSON.stringify(catalogCompactLandscape));
  assert(catalogCompactLandscape.footer.height>0&&catalogCompactLandscape.footer.bottom<=384+1,'catalog selection bar must remain visible at the bottom of the viewport');
  assert(catalogCompactLandscape.documentWidth<=811,'catalog page must not create horizontal page overflow');
  await page.screenshot({path:resolve(outputDir,'card-catalog-filters-landscape-811x384.png'),fullPage:false});
  await touchTap('#filter-toggle');
  await page.waitForFunction(() => document.querySelector('#filter-toggle')?.getAttribute('aria-expanded')==='false');
  await page.evaluate(() => window.openDetails('70781052',false));
  await page.waitForFunction(() => document.querySelector('#detail-overlay')?.classList.contains('open'));
  await page.waitForTimeout(260);
  const catalogDetailCompactLandscape=await page.evaluate(()=>{
    const panel=document.querySelector('#detail-overlay .detail-panel');
    const art=document.querySelector('#detail-overlay .detail-art');
    const close=document.querySelector('#detail-overlay .detail-close');
    const rect=el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom};};
    return {
      panel:rect(panel),art:rect(art),close:rect(close),
      opacity:Number(getComputedStyle(panel).opacity),
      documentWidth:document.documentElement.scrollWidth
    };
  });
  assert(catalogDetailCompactLandscape.panel.width>250&&catalogDetailCompactLandscape.panel.right<=811,'card detail must remain readable and inside the compact landscape viewport: '+JSON.stringify(catalogDetailCompactLandscape));
  assert(catalogDetailCompactLandscape.panel.y>=0&&catalogDetailCompactLandscape.panel.bottom<=384,'card detail panel must remain within the short viewport: '+JSON.stringify(catalogDetailCompactLandscape));
  assert(catalogDetailCompactLandscape.art.width>=90&&catalogDetailCompactLandscape.art.height>100,'card artwork must remain visible in compact landscape: '+JSON.stringify(catalogDetailCompactLandscape));
  assert(catalogDetailCompactLandscape.close.width>=44&&catalogDetailCompactLandscape.close.height>=44,'card-detail close control must retain a touch target');
  assert(catalogDetailCompactLandscape.opacity>=.99&&catalogDetailCompactLandscape.documentWidth<=811,'card-detail overlay must settle without horizontal overflow');
  await page.screenshot({path:resolve(outputDir,'card-detail-landscape-811x384.png'),fullPage:false});
  await touchTap('#detail-overlay .detail-close');
  await page.waitForFunction(() => !document.querySelector('#detail-overlay')?.classList.contains('open'));
  await touchTap('#editor-screen [data-back]');
  await page.waitForFunction(() => document.querySelector('#deck-detail-screen')?.classList.contains('active'));
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(() => window.MTGOrientation?.apply());
  await page.waitForFunction(() => document.querySelector('#app')?.dataset.layoutOrientation === 'portrait');
  await page.waitForTimeout(540); // respect the app's 520ms repeated-back guard after the previous navigation
  await touchTap('#deck-detail-screen [data-back]');
  await page.waitForFunction(() => document.querySelector('#decks-screen')?.classList.contains('active'));
  await page.waitForTimeout(540);
  await touchTap('#new-deck');
  await page.locator('#new-deck-name-field').fill('Chromium Touch QA');
  await touchTap(page.locator('#modal-actions button').first());
  await page.waitForFunction(() =>
    !document.querySelector('#modal-backdrop')?.classList.contains('open') &&
    document.querySelector('#deck-detail-screen')?.classList.contains('active'));
  await touchTap('#rename-deck');
  await page.locator('#rename-deck-field').fill('Chromium Touch QA Renamed');
  await touchTap(page.locator('#modal-actions button').first());
  await page.waitForFunction(() =>
    !document.querySelector('#modal-backdrop')?.classList.contains('open') &&
    document.querySelector('#detail-deck-name')?.textContent === 'Chromium Touch QA Renamed');

  // Return to the deck list before opening its import control.
  await touchTap('#deck-detail-screen [data-back]');
  await page.waitForFunction(() => document.querySelector('#decks-screen')?.classList.contains('active'));
  // Import a real YDK payload, then inspect the downloaded export byte-for-byte.
  await touchTap('#add-deck-open');
  await page.locator('#ydk-import-file').setInputFiles({
    name:'Chromium YDK QA.ydk',
    mimeType:'text/plain',
    buffer:Buffer.from('#main\n46986414\n#extra\n23995346\n!side\n44095762\n')
  });
  await page.waitForFunction(() => document.querySelector('#ydk-import-file-name')?.textContent === 'Chromium YDK QA.ydk');
  await touchTap(page.locator('#modal-actions button').first());
  await page.waitForFunction(() =>
    document.querySelector('#deck-detail-screen')?.classList.contains('active') &&
    document.querySelector('#detail-deck-name')?.textContent === 'Chromium YDK QA');
  assert.equal(await page.locator('#detail-main-count').innerText(),'1 / 60');
  assert.equal(await page.locator('#detail-extra-count').innerText(),'1 / 15');
  assert.equal(await page.locator('#detail-side-count').innerText(),'1 / 15');
  const ydkDownloadPromise=page.waitForEvent('download');
  await touchTap('#open-export-menu');
  await touchTap(page.locator('#modal-actions button').nth(2));
  const ydkDownload=await ydkDownloadPromise;
  const ydkPath=await ydkDownload.path();
  const ydkText=await readFile(ydkPath,'utf8');
  await touchTap(page.locator('#modal-actions button').last());
  await page.waitForFunction(() => !document.querySelector('#modal-backdrop')?.classList.contains('open'));
  assert(ydkText.includes('#main\n46986414'),'YDK export must contain the imported Main Deck card');
  assert(ydkText.includes('#extra\n23995346'),'YDK export must contain the imported Extra Deck card');
  assert(ydkText.includes('!side\n44095762'),'YDK export must contain the imported Side Deck card');

  await touchTap('#deck-detail-screen [data-back]');
  await page.waitForFunction(() => document.querySelector('#decks-screen')?.classList.contains('active'));
  await page.waitForTimeout(540);
  await touchTap('#add-deck-open');
  const shareYdkText='#created by MTG ENDLESS - Chromium Code QA\n#main\n46986414\n#extra\n23995346\n!side\n44095762\n';
  const shareYdkCode=Buffer.from(shareYdkText,'utf8').toString('base64url');
  await page.locator('#ydk-import-code').fill('https://share.example/#ydk='+shareYdkCode);
  await touchTap(page.locator('#modal-actions button').first());
  await page.waitForFunction(() => document.querySelector('#detail-deck-name')?.textContent === 'Chromium Code QA');
  await touchTap('#deck-detail-screen [data-back]');
  await page.waitForFunction(() => document.querySelector('#decks-screen')?.classList.contains('active'));
  await page.waitForTimeout(540);
  await touchTap('#decks-screen [data-back]');
  await page.waitForFunction(() => document.querySelector('#home-screen')?.classList.contains('active'));
  await touchTap('#home-screen .home-action[data-go="setup"]');
  await page.waitForFunction(() => document.querySelector('#setup-screen')?.classList.contains('active'));
  await touchTap('#open-character-library');
  await page.waitForFunction(() => document.querySelector('#character-library-screen')?.classList.contains('active'));
  const libraryScroll = await page.locator('#character-library-screen').evaluate(el => { el.scrollTop = el.scrollHeight; return {top:el.scrollTop,height:el.scrollHeight,client:el.clientHeight}; });
  assert(libraryScroll.height > libraryScroll.client && libraryScroll.top > 0, 'character library must scroll to later groups');
  await page.locator('#character-library-screen').evaluate(el => { el.scrollTop = 0; });

  // Repeat the library scroll and tile-layout checks at the user's 811×384 landscape viewport.
  await page.setViewportSize({ width:811, height:384 });
  await page.evaluate(() => window.MTGOrientation?.apply());
  await page.waitForFunction(() => document.querySelector('#app')?.dataset.layoutOrientation === 'landscape');
  await page.waitForTimeout(180);
  const libraryCompactLandscape = await page.evaluate(() => {
    const screen=document.querySelector('#character-library-screen');
    const list=screen.querySelector('.library-list');
    const items=[...list.querySelectorAll('.library-item')];
    const rect=el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom};};
    return {
      orientation:document.querySelector('#app').dataset.layoutOrientation,
      viewport:{width:innerWidth,height:innerHeight},
      app:rect(document.querySelector('#app')),
      screen:rect(screen),
      screenOverflowY:getComputedStyle(screen).overflowY,
      listOverflowY:getComputedStyle(list).overflowY,
      columns:getComputedStyle(list).gridTemplateColumns.split(' ').length,
      itemCount:items.length,
      contentHeight:screen.scrollHeight,
      clientHeight:screen.clientHeight,
      maxItemRight:Math.max(...items.map(item=>item.getBoundingClientRect().right)),
      documentWidth:document.documentElement.scrollWidth
    };
  });
  assert.equal(libraryCompactLandscape.orientation,'landscape');
  assert.deepEqual(libraryCompactLandscape.viewport,{width:811,height:384});
  assert.equal(libraryCompactLandscape.screenOverflowY,'auto','character library screen must own vertical scrolling');
  assert.equal(libraryCompactLandscape.listOverflowY,'visible','character library list must not create a competing nested scroller');
  assert.equal(libraryCompactLandscape.columns,5,'compact landscape character library must use five readable portrait columns: '+JSON.stringify(libraryCompactLandscape));
  assert(libraryCompactLandscape.itemCount>0&&libraryCompactLandscape.contentHeight>libraryCompactLandscape.clientHeight,'character library must contain scrollable groups in compact landscape: '+JSON.stringify(libraryCompactLandscape));
  assert(libraryCompactLandscape.maxItemRight<=libraryCompactLandscape.screen.right+1,'character tiles must remain inside the screen width: '+JSON.stringify(libraryCompactLandscape));
  assert(libraryCompactLandscape.documentWidth<=811,'character library must not create horizontal page overflow: '+JSON.stringify(libraryCompactLandscape));
  const libraryLandscapeScroll=await page.locator('#character-library-screen').evaluate(el=>{
    el.scrollTop=el.scrollHeight;
    const last=el.querySelector('.library-item:last-child').getBoundingClientRect();
    const box=el.getBoundingClientRect();
    return {top:el.scrollTop,max:el.scrollHeight-el.clientHeight,lastBottom:last.bottom,screenBottom:box.bottom};
  });
  assert(libraryLandscapeScroll.top>0&&libraryLandscapeScroll.max>0,'character library must reach later rows in compact landscape: '+JSON.stringify(libraryLandscapeScroll));
  assert(libraryLandscapeScroll.lastBottom<=libraryLandscapeScroll.screenBottom+1,'last character tile must remain reachable without a nested scroll area: '+JSON.stringify(libraryLandscapeScroll));
  await page.locator('#character-library-screen').evaluate(el=>{el.scrollTop=0;});
  await page.screenshot({path:resolve(outputDir,'character-library-landscape-811x384.png'),fullPage:false});
  await touchTap('#character-library-screen [data-library-tab="custom"]');
  await page.waitForFunction(() => document.querySelector('#character-library-screen [data-library-tab="custom"]')?.classList.contains('active'));
  const customLibraryCompactLandscape=await page.evaluate(()=>{
    const screen=document.querySelector('#character-library-screen');
    const list=screen.querySelector('#library-list');
    const rect=el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom};};
    return {
      viewport:{width:innerWidth,height:innerHeight},
      screen:rect(screen),list:rect(list),
      itemCount:list.querySelectorAll('.library-item').length,
      scrollHeight:screen.scrollHeight,clientHeight:screen.clientHeight,
      documentWidth:document.documentElement.scrollWidth
    };
  });
  assert.deepEqual(customLibraryCompactLandscape.viewport,{width:811,height:384});
  assert(customLibraryCompactLandscape.list.width>300&&customLibraryCompactLandscape.list.x>=0&&customLibraryCompactLandscape.list.right<=811,'custom character library must remain within viewport width: '+JSON.stringify(customLibraryCompactLandscape));
  assert(customLibraryCompactLandscape.documentWidth<=811,'custom character library must not create horizontal page overflow');
  assert.equal(customLibraryCompactLandscape.itemCount,0,'fresh QA storage should render the explicit empty state before creating a custom character deck');
  assert(await page.locator('#library-list .deck-empty').isVisible(),'empty custom library must explain that no customized character decks exist yet');
  await page.screenshot({path:resolve(outputDir,'character-library-custom-empty-landscape-811x384.png'),fullPage:false});

  // Create a real custom character-deck copy through the visible interface, then measure its rendered library tile.
  await touchTap('#new-character-deck');
  await page.waitForFunction(() => document.querySelector('#modal-backdrop')?.classList.contains('open'));
  await page.locator('#new-character-deck-name').fill('Chromium Character QA');
  await touchTap(page.locator('#modal-actions button').first());
  await page.waitForFunction(() =>
    !document.querySelector('#modal-backdrop')?.classList.contains('open') &&
    document.querySelector('#character-library-screen')?.classList.contains('active') &&
    document.querySelector('#library-list .library-item[data-deck-id]'));
  const customLibraryPopulatedLandscape=await page.evaluate(()=>{
    const screen=document.querySelector('#character-library-screen');
    const list=screen.querySelector('#library-list');
    const tile=list.querySelector('.library-item[data-deck-id]');
    const rect=el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom};};
    const screenBox=rect(screen);
    return {
      viewport:{width:innerWidth,height:innerHeight},
      screen:screenBox,list:rect(list),tile:rect(tile),
      columns:getComputedStyle(list).gridTemplateColumns.split(' ').length,
      itemCount:list.querySelectorAll('.library-item[data-deck-id]').length,
      tileText:tile.textContent,
      emptyVisible:!!list.querySelector('.deck-empty'),
      scrollHeight:screen.scrollHeight,clientHeight:screen.clientHeight,
      documentWidth:document.documentElement.scrollWidth
    };
  });
  assert.deepEqual(customLibraryPopulatedLandscape.viewport,{width:811,height:384});
  assert.equal(customLibraryPopulatedLandscape.columns,5,'custom library must share the five-column compact grid');
  assert.equal(customLibraryPopulatedLandscape.itemCount,1,'creating a custom character deck must add one library tile');
  assert(customLibraryPopulatedLandscape.tileText.includes('Chromium Character QA'),'custom library tile must display the saved name');
  assert(customLibraryPopulatedLandscape.tile.width>=120&&customLibraryPopulatedLandscape.tile.height>=120&&customLibraryPopulatedLandscape.tile.height<=280,'custom library tile must retain portrait artwork while fitting compact landscape: '+JSON.stringify(customLibraryPopulatedLandscape));
  assert(customLibraryPopulatedLandscape.tile.x>=0&&customLibraryPopulatedLandscape.tile.right<=811&&customLibraryPopulatedLandscape.tile.y>=0&&customLibraryPopulatedLandscape.tile.bottom<=384,'custom library tile must remain inside the viewport: '+JSON.stringify(customLibraryPopulatedLandscape));
  assert(!customLibraryPopulatedLandscape.emptyVisible,'saved custom character deck must replace the empty state');
  assert(customLibraryPopulatedLandscape.documentWidth<=811,'populated custom library must not create horizontal page overflow');
  await page.screenshot({path:resolve(outputDir,'character-library-custom-populated-landscape-811x384.png'),fullPage:false});

  // Select the saved custom deck through its real library tile and verify the setup deck picker updates.
  const customDeckId=await page.locator('#library-list .library-item[data-deck-id]').getAttribute('data-deck-id');
  await touchTap('#library-list .library-item[data-deck-id]');
  await page.waitForFunction(() => document.querySelector('#setup-screen')?.classList.contains('active'));
  const customLibrarySelection=await page.evaluate(()=>{
    const select=document.querySelector('#user-deck-select');
    return {
      screen:document.querySelector('.screen.active')?.id,
      selectedDeckId:select?.value,
      selectedOption:select?.selectedOptions?.[0]?.textContent?.trim()||''
    };
  });
  assert.equal(customLibrarySelection.selectedDeckId,customDeckId,'selecting the custom library tile must activate its saved deck');
  assert(customLibrarySelection.selectedOption.includes('Chromium Character QA'),'setup deck picker must display the selected custom deck name');
  await touchTap('#open-character-library');
  await page.waitForFunction(() => document.querySelector('#character-library-screen')?.classList.contains('active'));

  await touchTap('#character-library-screen [data-library-tab="characters"]');
  await page.waitForFunction(() => document.querySelector('#character-library-screen [data-library-tab="characters"]')?.classList.contains('active'));
  await page.locator('#character-library-screen').evaluate(el=>{el.scrollTop=0;});
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(() => window.MTGOrientation?.apply());
  await page.waitForFunction(() => document.querySelector('#app')?.dataset.layoutOrientation === 'portrait');

  // Export and re-import the actual JSON library; invalid input must leave all groups intact.
  const jsonDownloadPromise=page.waitForEvent('download');
  await touchTap('#library-export');
  const jsonDownload=await jsonDownloadPromise;
  const jsonPath=await jsonDownload.path();
  const exportedLibrary=JSON.parse(await readFile(jsonPath,'utf8'));
  assert(exportedLibrary.decks.some(item=>item.name==='Chromium Touch QA Renamed'),'JSON export must include the renamed group');
  assert(exportedLibrary.decks.some(item=>item.name==='Chromium YDK QA'&&item.main[0]==='46986414'),'JSON export must retain imported card data');
  const exportedCustomCharacter=exportedLibrary.customCharacterDecks?.find(item=>item.name==='Chromium Character QA'&&item.deckId===customDeckId);
  assert(exportedCustomCharacter,'JSON export must preserve the custom-character library entry and its deck ID');
  const exportedCustomDeck=exportedLibrary.decks.find(item=>item.id===customDeckId);
  assert(exportedCustomDeck&&exportedCustomDeck.name==='Chromium Character QA','JSON export must include the deck record referenced by the custom-character entry');
  await page.locator('#library-import-file').setInputFiles({
    name:'Chromium library round-trip.json',
    mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify(exportedLibrary))
  });
  await page.waitForFunction(() => document.querySelector('#toast')?.textContent.includes('تم استيراد مكتبة المجموعات.'));
  await touchTap('#character-library-screen [data-library-tab="custom"]');
  await page.waitForFunction(() => document.querySelector('#character-library-screen [data-library-tab="custom"]')?.classList.contains('active'));
  assert.equal(await page.locator('#library-list .library-item[data-deck-id]').count(),1,'JSON round-trip import must restore exactly one custom-character library tile');
  assert.equal(await page.locator('#library-list .library-item[data-deck-id]').getAttribute('data-deck-id'),customDeckId,'JSON round-trip import must preserve the custom-character deck ID');
  assert((await page.locator('#library-list .library-item[data-deck-id]').innerText()).includes('Chromium Character QA'),'JSON round-trip import must restore the custom-character name in the visible library');
  const invalidLibrary={format:'mtg-endless-library',version:1,decks:[{id:'invalid-over-limit',name:'Invalid',main:Array(61).fill('1'),extra:[],side:[]}],customCharacterDecks:[]};
  await page.locator('#library-import-file').setInputFiles({
    name:'Chromium invalid library.json',
    mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify(invalidLibrary))
  });
  await page.waitForFunction(() => document.querySelector('#toast')?.textContent.includes('ملف المكتبة غير صالح'));
  assert(await page.evaluate(() => [...document.querySelectorAll('#user-deck-select option')].some(option=>option.textContent==='Chromium Touch QA Renamed')),'invalid JSON import must preserve existing groups');
  assert.equal(await page.locator('#library-list .library-item[data-deck-id]').count(),1,'a rejected import must leave the already imported custom-character library intact');
  assert.equal(await page.locator('#library-list .library-item[data-deck-id]').getAttribute('data-deck-id'),customDeckId,'a rejected import must not change the custom-character deck reference');
  await page.reload({waitUntil:'load'});
  await page.waitForFunction(() => document.querySelector('#home-screen')?.classList.contains('active'));
  assert.equal(await page.evaluate(() => history.state?.screen),'home','reload must reset stale route history to the visible home screen');
  assert.equal(await page.evaluate(() => location.hash),'#home','reload must align the URL hash with the visible home screen');
  await touchTap('#home-screen .home-action[data-go="decks"]');
  await page.waitForFunction(() => document.querySelector('#decks-screen')?.classList.contains('active'));
  assert.equal(await page.locator('#user-deck-grid .user-deck-tile').filter({hasText:'Chromium Touch QA Renamed'}).count(),1,'renamed group must persist after a full reload');
  assert.equal(await page.locator('#user-deck-grid .user-deck-tile').filter({hasText:'Chromium YDK QA'}).count(),1,'YDK-imported group must persist after a full reload');

  // Reopen the custom-character library after a real page reload and select the persisted deck again.
  await touchTap('#decks-screen [data-back]');
  await page.waitForFunction(() => document.querySelector('#home-screen')?.classList.contains('active'));
  await touchTap('#home-screen .home-action[data-go="setup"]');
  await page.waitForFunction(() => document.querySelector('#setup-screen')?.classList.contains('active'));
  await touchTap('#open-character-library');
  await page.waitForFunction(() => document.querySelector('#character-library-screen')?.classList.contains('active'));
  await touchTap('#character-library-screen [data-library-tab="custom"]');
  await page.waitForFunction(() => document.querySelector('#character-library-screen [data-library-tab="custom"]')?.classList.contains('active'));
  assert.equal(await page.locator('#library-list .library-item[data-deck-id]').count(),1,'custom-character library entry must persist after a full page reload');
  assert.equal(await page.locator('#library-list .library-item[data-deck-id]').getAttribute('data-deck-id'),customDeckId,'persisted custom-character entry must retain the same deck ID after reload');
  assert((await page.locator('#library-list .library-item[data-deck-id]').innerText()).includes('Chromium Character QA'),'persisted custom-character entry must retain its saved name after reload');
  await touchTap('#library-list .library-item[data-deck-id]');
  await page.waitForFunction(() => document.querySelector('#setup-screen')?.classList.contains('active'));
  assert.equal(await page.locator('#user-deck-select').inputValue(),customDeckId,'persisted custom-character tile must still activate the correct deck after reload');
  assert((await page.locator('#user-deck-select option:checked').innerText()).includes('Chromium Character QA'),'setup deck picker must display the persisted custom-character name after reload');
  await touchTap('#setup-screen [data-back]');
  await page.waitForFunction(() => document.querySelector('#home-screen')?.classList.contains('active'));
  await touchTap('#home-screen .home-action[data-go="decks"]');
  await page.waitForFunction(() => document.querySelector('#decks-screen')?.classList.contains('active'));

  // Verify the full deck-manager surface and its single scroll owner at 811×384.
  await page.setViewportSize({width:811,height:384});
  await page.evaluate(() => window.MTGOrientation?.apply());
  await page.waitForFunction(() => document.querySelector('#app')?.dataset.layoutOrientation === 'landscape');
  await page.waitForTimeout(180);
  const decksCompactLandscape=await page.evaluate(()=>{
    const screen=document.querySelector('#decks-screen'),shell=screen.querySelector('.decks-shell');
    const rect=el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom};};
    const tiles=[...screen.querySelectorAll('.deck-tile')];
    return {
      orientation:document.querySelector('#app').dataset.layoutOrientation,
      viewport:{width:innerWidth,height:innerHeight},
      screen:rect(screen),shell:rect(shell),
      screenOverflowY:getComputedStyle(screen).overflowY,
      shellOverflowY:getComputedStyle(shell).overflowY,
      screenScrollHeight:screen.scrollHeight,screenClientHeight:screen.clientHeight,
      tileCount:tiles.length,
      maxTileRight:Math.max(...tiles.map(tile=>tile.getBoundingClientRect().right)),
      screenRight:screen.getBoundingClientRect().right,
      documentWidth:document.documentElement.scrollWidth
    };
  });
  assert.equal(decksCompactLandscape.orientation,'landscape');
  // The screen is the sole scroll owner; the inner shell deliberately grows to max-content.
  assert.equal(decksCompactLandscape.screenOverflowY,'auto','deck manager screen must own its vertical scroll');
  assert.equal(decksCompactLandscape.shellOverflowY,'visible','deck manager content shell must not create a nested scroller');
  assert(decksCompactLandscape.tileCount>0&&decksCompactLandscape.screenScrollHeight>decksCompactLandscape.screenClientHeight,'deck manager sections must remain reachable by scrolling at 811×384: '+JSON.stringify(decksCompactLandscape));
  assert(decksCompactLandscape.maxTileRight<=decksCompactLandscape.screenRight+1,'deck tiles must remain inside the manager screen: '+JSON.stringify(decksCompactLandscape));
  assert(decksCompactLandscape.documentWidth<=811,'deck manager must not create horizontal page overflow: '+JSON.stringify(decksCompactLandscape));
  const deckManagerScroll=await page.locator('#decks-screen').evaluate(el=>{
    el.scrollTop=el.scrollHeight;
    const last=[...el.querySelectorAll('.deck-tile')].at(-1).getBoundingClientRect();
    const screen=el.getBoundingClientRect();
    return {top:el.scrollTop,max:el.scrollHeight-el.clientHeight,lastBottom:last.bottom,screenBottom:screen.bottom};
  });
  assert(deckManagerScroll.top>0&&deckManagerScroll.max>0,'deck manager must scroll to later sections at 811×384: '+JSON.stringify(deckManagerScroll));
  assert(deckManagerScroll.lastBottom<=deckManagerScroll.screenBottom+1,'last deck tile must be reachable at the bottom of the manager: '+JSON.stringify(deckManagerScroll));
  await page.screenshot({path:resolve(outputDir,'deck-manager-landscape-811x384.png'),fullPage:false});
  await page.locator('#decks-screen').evaluate(el=>{el.scrollTop=0;});
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(() => window.MTGOrientation?.apply());
  await page.waitForFunction(() => document.querySelector('#app')?.dataset.layoutOrientation === 'portrait');
  await page.waitForTimeout(540);
  await touchTap('#user-deck-grid .user-deck-tile');
  await page.waitForFunction(() => document.querySelector('#deck-detail-screen')?.classList.contains('active'));
  await page.setViewportSize({width:811,height:384});
  await page.evaluate(() => window.MTGOrientation?.apply());
  await page.waitForFunction(() => document.querySelector('#app')?.dataset.layoutOrientation === 'landscape');
  await page.waitForTimeout(160);
  const deckDetailCompactLandscape=await page.evaluate(()=>{
    const screen=document.querySelector('#deck-detail-screen');
    const shell=screen.querySelector('.deck-detail-shell');
    const header=screen.querySelector('.deck-detail-head');
    const rect=el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom};};
    return {
      orientation:document.querySelector('#app').dataset.layoutOrientation,
      viewport:{width:innerWidth,height:innerHeight},
      screen:rect(screen),shell:rect(shell),header:rect(header),
      back:rect(header.querySelector(':scope>[data-back]')),
      rename:rect(header.querySelector(':scope>#rename-deck')),
      title:rect(header.querySelector(':scope>.head-copy')),
      exportButton:rect(header.querySelector(':scope>#open-export-menu')),
      headerChildren:[...header.children].map(el=>el.id||el.className),
      shellOverflowY:getComputedStyle(shell).overflowY,
      shellScrollWidth:shell.scrollWidth,shellClientWidth:shell.clientWidth,
      documentWidth:document.documentElement.scrollWidth
    };
  });
  assert.equal(deckDetailCompactLandscape.orientation,'landscape');
  assert(deckDetailCompactLandscape.shell.width>300&&deckDetailCompactLandscape.shell.height>0,'deck detail must retain its content frame at 811×384: '+JSON.stringify(deckDetailCompactLandscape));
  assert(deckDetailCompactLandscape.header.x>=deckDetailCompactLandscape.screen.x-1&&deckDetailCompactLandscape.header.right<=deckDetailCompactLandscape.screen.right+1,'deck detail header must remain inside the screen: '+JSON.stringify(deckDetailCompactLandscape));
  assert.deepEqual(deckDetailCompactLandscape.headerChildren,['icon-btn','rename-deck','head-copy','open-export-menu']);
  assert(deckDetailCompactLandscape.rename.x<deckDetailCompactLandscape.back.x&&deckDetailCompactLandscape.rename.right<=deckDetailCompactLandscape.back.x+2,'rename must sit immediately left of the back button: '+JSON.stringify(deckDetailCompactLandscape));
  assert(deckDetailCompactLandscape.exportButton.x<deckDetailCompactLandscape.title.x,'export must stay at the far left of the RTL toolbar: '+JSON.stringify(deckDetailCompactLandscape));
  const toolbarCenters=[deckDetailCompactLandscape.back,deckDetailCompactLandscape.rename,deckDetailCompactLandscape.exportButton].map(box=>box.y+box.height/2);
  assert(Math.max(...toolbarCenters)-Math.min(...toolbarCenters)<=2,'back, rename and export must share a vertical centerline: '+JSON.stringify({toolbarCenters,...deckDetailCompactLandscape}));
  assert(deckDetailCompactLandscape.shellScrollWidth<=deckDetailCompactLandscape.shellClientWidth+1,'deck detail must not overflow horizontally inside its scroll frame: '+JSON.stringify(deckDetailCompactLandscape));
  assert(deckDetailCompactLandscape.documentWidth<=811,'deck detail must not create horizontal page overflow: '+JSON.stringify(deckDetailCompactLandscape));
  await page.screenshot({path:resolve(outputDir,'deck-detail-landscape-811x384.png'),fullPage:false});
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(() => window.MTGOrientation?.apply());
  await page.waitForFunction(() => document.querySelector('#app')?.dataset.layoutOrientation === 'portrait');
  await touchTap('#deck-detail-screen [data-back]');
  await page.waitForFunction(() => document.querySelector('#decks-screen')?.classList.contains('active'));
  await page.waitForTimeout(540);

  // Exercise long-press selection and the real trash flow with touch, using only the synthetic QA deck.
  const qaDeck = page.locator('#user-deck-grid .user-deck-tile').filter({ hasText:'Chromium Touch QA Renamed' });
  assert.equal(await qaDeck.count(),1,'the synthetic touch-QA group must exist before deletion tests');
  await pointerHold(qaDeck,650);
  await page.waitForFunction(() => [...document.querySelectorAll('#user-deck-grid .user-deck-tile')]
    .some(tile=>tile.textContent.includes('Chromium Touch QA Renamed')&&tile.classList.contains('selected')));
  assert(await qaDeck.evaluate(tile=>tile.classList.contains('selected')),'long press must select the QA group');
  await touchTap('#select-all-user-decks');
  await page.waitForFunction(() => {
    const tiles=[...document.querySelectorAll('#user-deck-grid .user-deck-tile')];
    return tiles.length>0&&tiles.every(tile=>tile.classList.contains('selected'));
  });
  await touchTap('#select-all-user-decks');
  await page.waitForFunction(() =>
    [...document.querySelectorAll('#user-deck-grid .user-deck-tile')].every(tile=>!tile.classList.contains('selected')));
  await pointerHold(qaDeck,650);
  await page.waitForFunction(() => [...document.querySelectorAll('#user-deck-grid .user-deck-tile')]
    .some(tile=>tile.textContent.includes('Chromium Touch QA Renamed')&&tile.classList.contains('selected')));
  await touchTap('#delete-selected-user-decks');
  await page.waitForFunction(() => document.querySelector('#modal-backdrop')?.classList.contains('open'));
  assert((await page.locator('#modal-content').innerText()).includes('1'),'trash confirmation must report exactly one group');
  await touchTap(page.locator('#modal-actions button').last());
  await page.waitForFunction(() => !document.querySelector('#modal-backdrop')?.classList.contains('open'));
  assert.equal(await qaDeck.count(),1,'cancel must retain the selected QA group');
  assert(await qaDeck.evaluate(tile=>tile.classList.contains('selected')),'cancel must preserve the pending selection');
  await touchTap('#delete-selected-user-decks');
  await page.waitForFunction(() => document.querySelector('#modal-backdrop')?.classList.contains('open'));
  await touchTap(page.locator('#modal-actions button').first());
  await page.waitForFunction(() => !document.querySelector('#modal-backdrop')?.classList.contains('open'));
  await page.waitForFunction(() =>
    ![...document.querySelectorAll('#user-deck-grid .user-deck-tile')].some(tile=>tile.textContent.includes('Chromium Touch QA Renamed')));
  assert(await page.locator('#decks-screen').evaluate(el=>el.classList.contains('active')),'deleting a group must keep the deck manager open');

  const deckBackDiagnostic = await page.locator('#decks-screen [data-back]').evaluate(el => {
    const r=el.getBoundingClientRect();
    const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
    const active=[...document.querySelectorAll('.screen.active')].map(node=>node.id);
    return {
      rect:{x:r.x,y:r.y,width:r.width,height:r.height},
      visible:getComputedStyle(el).visibility,
      display:getComputedStyle(el).display,
      pointerEvents:getComputedStyle(el).pointerEvents,
      hitTarget:hit?.tagName+'.'+String(hit?.className||''),
      currentScreen:typeof currentScreen!=='undefined'?currentScreen:null,
      routeStack:typeof routeStack!=='undefined'?[...routeStack]:null,
      historyState:history.state,
      hash:location.hash,
      activeScreens:active,
      overlays:['modal-backdrop','action-overlay','detail-overlay','game-settings-overlay','exit-confirm-overlay'].filter(id=>document.getElementById(id)?.classList.contains('open'))
    };
  });
  await page.screenshot({path:resolve(outputDir,'deck-back-before.png'),fullPage:false});
  await touchTap('#decks-screen [data-back]');
  await page.waitForTimeout(650);
  const homeAfterDeckBack = await page.evaluate(() => ({
    currentScreen:typeof currentScreen!=='undefined'?currentScreen:null,
    routeStack:typeof routeStack!=='undefined'?[...routeStack]:null,
    historyState:history.state,
    hash:location.hash,
    activeScreens:[...document.querySelectorAll('.screen.active')].map(node=>node.id),
    overlays:['modal-backdrop','action-overlay','detail-overlay','game-settings-overlay','exit-confirm-overlay'].filter(id=>document.getElementById(id)?.classList.contains('open'))
  }));
  await page.screenshot({path:resolve(outputDir,'deck-back-after.png'),fullPage:false});
  assert(homeAfterDeckBack.activeScreens.includes('home-screen'),'deck back must return home; before='+JSON.stringify(deckBackDiagnostic)+' after='+JSON.stringify(homeAfterDeckBack)+' pageErrors='+JSON.stringify(pageErrors));
  await page.waitForTimeout(540);

  // Return to setup through touch, then open and select a group in the custom listbox.
  await touchTap('#home-screen .home-action[data-go="setup"]');
  await page.waitForFunction(() => document.querySelector('#setup-screen')?.classList.contains('active'));
  await page.waitForTimeout(260);
  const setupCharacterRail = await page.locator('#character-track .character').evaluateAll(items=>items.map(item=>{
    const name=item.querySelector('.character-name')?.textContent.trim()||'';
    const art=item.querySelector('.character-portrait');
    const mark=art?.querySelector('.character-art-monogram');
    return {id:item.dataset.opponent,name,monogram:mark?.textContent||'',hasProfileFallback:!!art?.querySelector('.default-profile-avatar'),
      hasImage:!!art?.querySelector('img')};
  }));
  assert.equal(setupCharacterRail.length,41,'Duel Setup must render all 41 character choices in its horizontal rail');
  assert(setupCharacterRail.every((item,index)=>item.id===String(index)&&!item.hasProfileFallback&&
    (item.hasImage||item.monogram===item.name[0]?.toUpperCase())),
    'each setup character must keep its own image/initial instead of sharing the profile placeholder: '+JSON.stringify(setupCharacterRail.slice(0,6)));
  await touchTap('#open-character-library');
  await page.waitForFunction(() => document.querySelector('#character-library-screen')?.classList.contains('active'));
  const libraryTile = page.locator('#character-library-screen .library-item').first();
  await libraryTile.waitFor({ state:'visible' });
  const libraryGeometry = await libraryTile.evaluate(tile => {
    const art=tile.querySelector('.library-character-art'),name=tile.querySelector('b');
    const box=tile.getBoundingClientRect(),artBox=art.getBoundingClientRect(),nameBox=name.getBoundingClientRect();
    return {
      tileRatio:box.width/box.height,artRatio:artBox.width/artBox.height,
      artBeforeName:artBox.bottom<=nameBox.top+1,
      aspectRatio:getComputedStyle(tile).aspectRatio,
      artAspectRatio:getComputedStyle(art).aspectRatio
    };
  });
  assert(Math.abs(libraryGeometry.tileRatio-.65)<.09,'character library tile must keep the 0.65 portrait ratio: '+JSON.stringify(libraryGeometry));
  assert(Math.abs(libraryGeometry.artRatio-1)<.08&&libraryGeometry.artAspectRatio==='1 / 1','character library artwork must remain square: '+JSON.stringify(libraryGeometry));
  assert(libraryGeometry.artBeforeName,'character library name must remain below the artwork');
  const characterFallbacks=await page.locator('#character-library-screen .library-character-art').evaluateAll(arts=>arts.map(art=>({
    avatar:!!art.querySelector('.default-profile-avatar'),
    monogram:art.querySelector('.character-art-monogram')?.textContent||'',
    image:!!art.querySelector('img')
  })));
  assert(characterFallbacks.length>0&&characterFallbacks.every(item=>!item.avatar&&(item.image||item.monogram)),
    'character library must keep character artwork/initials and must not inherit the profile silhouette: '+JSON.stringify(characterFallbacks.slice(0,5)));
  // Selected library cards and button hover states must remain distinct and neutral in both themes.
  const libraryThemeStates=await page.evaluate(()=>{
    const app=document.querySelector('#app'),root=document.documentElement;
    const item=document.querySelector('#character-library-screen .library-item');
    if(!app||!item)throw new Error('character library visual fixture is missing');
    const oldApp=app.getAttribute('data-theme'),oldRoot=root.getAttribute('data-theme'),oldClass=item.className;
    const values=[];
    item.classList.add('selected');
    for(const theme of ['dark','amoled']){
      app.setAttribute('data-theme',theme);root.setAttribute('data-theme',theme);
      const style=getComputedStyle(item);
      values.push({theme,selectedBackground:style.backgroundColor,selectedBorder:style.borderColor});
    }
    item.className=oldClass;
    if(oldApp===null)app.removeAttribute('data-theme');else app.setAttribute('data-theme',oldApp);
    if(oldRoot===null)root.removeAttribute('data-theme');else root.setAttribute('data-theme',oldRoot);
    return values;
  });
  assert.deepEqual(libraryThemeStates.map(x=>x.selectedBackground),['rgb(36, 40, 44)','rgb(17, 17, 17)'],
    'selected character tile must use a distinct theme surface in Dark and AMOLED: '+JSON.stringify(libraryThemeStates));
  // Hover is validated in a separate desktop context; the main Chromium page emulates touch input.
  const desktopHoverPage=await browser.newPage({viewport:{width:1024,height:768},deviceScaleFactor:1});
  await desktopHoverPage.route('**/*',route=>{
    const url=route.request().url();
    if(url.startsWith('file:')||url.startsWith('data:')||url.startsWith('blob:'))return route.continue();
    return route.abort();
  });
  await desktopHoverPage.goto(htmlUrl,{waitUntil:'load'});
  await desktopHoverPage.waitForFunction(()=>document.querySelector('#home-screen')?.classList.contains('active'));
  await desktopHoverPage.locator('#home-screen .home-action[data-go="setup"]').click();
  await desktopHoverPage.waitForFunction(()=>document.querySelector('#setup-screen')?.classList.contains('active'));
  await desktopHoverPage.locator('#open-character-library').click();
  await desktopHoverPage.waitForFunction(()=>document.querySelector('#character-library-screen')?.classList.contains('active'));
  const libraryOtherTab=desktopHoverPage.locator('#character-library-screen .filter-tab:not(.active)');
  const oldThemeState=await desktopHoverPage.evaluate(()=>({app:document.querySelector('#app').getAttribute('data-theme'),root:document.documentElement.getAttribute('data-theme')}));
  const neutralHoverStates=[];
  for(const theme of ['dark','amoled']){
    await desktopHoverPage.evaluate(theme=>{
      document.querySelector('#app').setAttribute('data-theme',theme);
      document.documentElement.setAttribute('data-theme',theme);
    },theme);
    await libraryOtherTab.hover();
    await desktopHoverPage.waitForTimeout(220);
    neutralHoverStates.push(await libraryOtherTab.evaluate(el=>{
      const style=getComputedStyle(el);return {background:style.backgroundColor,border:style.borderColor,shadow:style.boxShadow};
    }));
  }
  await desktopHoverPage.mouse.move(0,0);
  await desktopHoverPage.evaluate(old=>{
    const app=document.querySelector('#app'),root=document.documentElement;
    if(old.app===null)app.removeAttribute('data-theme');else app.setAttribute('data-theme',old.app);
    if(old.root===null)root.removeAttribute('data-theme');else root.setAttribute('data-theme',old.root);
  },oldThemeState);
  await desktopHoverPage.close();
  assert.deepEqual(neutralHoverStates.map(x=>x.background),['rgb(40, 45, 49)','rgb(21, 21, 21)'],
    'button hover must use neutral Dark/AMOLED surfaces instead of the legacy teal treatment: '+JSON.stringify(neutralHoverStates));
  assert(neutralHoverStates.every(x=>x.border==='rgb(104, 112, 120)'||x.border==='rgb(85, 85, 85)'),
    'button hover border must follow the current neutral theme: '+JSON.stringify(neutralHoverStates));
  await touchTap('#character-library-screen [data-back]');
  await page.waitForFunction(() => document.querySelector('#setup-screen')?.classList.contains('active'));
  const nativeDeckSelect = page.locator('#user-deck-select');
  const currentDeckValue = await nativeDeckSelect.inputValue();
  await touchTap('#setup-screen .custom-select-shell .custom-select-trigger');
  await page.waitForFunction(() =>
    [...document.querySelectorAll('body > .custom-select-menu')].some(menu => !menu.hidden));
  const deckOptionValues = await page.locator('body > .custom-select-menu:not([hidden]) .custom-select-option:not(:disabled)')
    .evaluateAll(options => options.map(option => option.dataset.value));
  assert(deckOptionValues.length > 0, 'group dropdown must expose selectable options');
  const nextDeckValue = deckOptionValues.find(value => value !== currentDeckValue) || deckOptionValues[0];
  const nextDeckIndex = deckOptionValues.indexOf(nextDeckValue);
  await touchTap(page.locator('body > .custom-select-menu:not([hidden]) .custom-select-option:not(:disabled)').nth(nextDeckIndex));
  await page.waitForFunction(value => document.querySelector('#user-deck-select')?.value === value, nextDeckValue);
  await page.waitForFunction(() =>
    ![...document.querySelectorAll('body > .custom-select-menu')].some(menu => !menu.hidden));
  const readSetupGeometry = () => page.evaluate(() => {
    const rect = selector => {
      const r = document.querySelector(selector).getBoundingClientRect();
      return { x:r.x, y:r.y, width:r.width, height:r.height, right:r.right, bottom:r.bottom };
    };
    return {
      orientation:document.querySelector('#app').dataset.layoutOrientation,
      app:rect('#app'),
      lp:rect('#setup-screen .setup-bottom>.lp-panel'),
      startWrap:rect('#setup-screen .setup-bottom>.start-wrap'),
      start:rect('#setup-screen #start-duel'),
      choices:[...document.querySelectorAll('#setup-screen .setup-bottom .lp-choice')].map(el => {
        const r=el.getBoundingClientRect();
        return {x:r.x,y:r.y,width:r.width,height:r.height,bottom:r.bottom,selected:el.classList.contains('selected')};
      })
    };
  });
  const setupPortrait = await readSetupGeometry();
  assert.equal(setupPortrait.orientation,'portrait');
  assert(setupPortrait.lp.width > 300 && setupPortrait.lp.height >= 48,'portrait LP selector must remain visible and full-width');
  assert(setupPortrait.start.y >= setupPortrait.lp.bottom + 8,'portrait Start action must be below LP choices');
  assert(setupPortrait.start.height <= 40,'portrait Start action must stay compact');
  assert.equal(setupPortrait.choices.length,2,'both LP choices must be available');
  assert(setupPortrait.choices.every(choice => choice.width >= 70 && choice.height >= 30),'both LP choices must remain visible and tappable');
  await page.screenshot({path:resolve(outputDir,'setup-portrait.png'),fullPage:false});

  await page.setViewportSize({width:1280,height:720});
  await page.evaluate(() => window.MTGOrientation?.apply());
  await page.waitForFunction(() => document.querySelector('#app')?.dataset.layoutOrientation === 'landscape');
  await page.waitForTimeout(180);
  const setupLandscape = await readSetupGeometry();
  assert.equal(setupLandscape.orientation,'landscape');
  assert(setupLandscape.lp.width > 300 && setupLandscape.lp.height >= 48,'landscape LP selector must remain visible and full-width');
  assert(setupLandscape.start.y >= setupLandscape.lp.bottom + 8,'landscape Start action must be below LP choices');
  assert(setupLandscape.start.height <= 40 && setupLandscape.start.width <= 220,'landscape Start action must remain compact');
  assert.equal(setupLandscape.choices.length,2,'landscape must retain both LP choices');
  await page.screenshot({path:resolve(outputDir,'setup-landscape.png'),fullPage:false});

  await page.setViewportSize({width:811,height:384});
  await page.evaluate(() => window.MTGOrientation?.apply());
  await page.waitForFunction(() => document.querySelector('#app')?.dataset.layoutOrientation === 'landscape');
  await page.waitForTimeout(220);
  const setupCompactLandscape = await page.evaluate(() => {
    const rect=selector=>{
      const el=document.querySelector(selector),r=el.getBoundingClientRect();
      return {x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom};
    };
    const character=document.querySelector('#setup-screen .character');
    const portrait=character?.querySelector('.character-portrait');
    const name=character?.querySelector('.character-name');
    return {
      orientation:document.querySelector('#app').dataset.layoutOrientation,
      app:rect('#app'),
      mediaShortHeight:window.matchMedia('(max-height:520px)').matches,
      mediaLandscape:window.matchMedia('(orientation:landscape)').matches,
      row:rect('#setup-screen .opponent-row'),
      rowStyle:(() => {const s=getComputedStyle(document.querySelector('#setup-screen .opponent-row'));return {height:s.height,minHeight:s.minHeight,paddingTop:s.paddingTop,paddingBottom:s.paddingBottom,boxSizing:s.boxSizing};})(),
      track:rect('#setup-screen .character-track'),
      trackStyle:(() => {const s=getComputedStyle(document.querySelector('#setup-screen .character-track'));return {height:s.height,minHeight:s.minHeight,paddingTop:s.paddingTop,paddingBottom:s.paddingBottom,boxSizing:s.boxSizing};})(),
      character:rect('#setup-screen .character'),
      portrait:portrait?{width:portrait.getBoundingClientRect().width,height:portrait.getBoundingClientRect().height}:null,
      nameFont:name?getComputedStyle(name).fontSize:null,
      lp:rect('#setup-screen .setup-bottom>.lp-panel'),
      start:rect('#setup-screen #start-duel')
    };
  });
  assert.equal(setupCompactLandscape.orientation,'landscape');
  assert(setupCompactLandscape.row.height>=74 && setupCompactLandscape.row.height<=82,'compact landscape opponent row should stay around 78px: '+JSON.stringify(setupCompactLandscape));
  assert(setupCompactLandscape.track.height>=74 && setupCompactLandscape.track.height<=82,'compact landscape character rail should stay around 78px: '+JSON.stringify(setupCompactLandscape));
  assert(setupCompactLandscape.character.width>=68 && setupCompactLandscape.character.width<=72,'compact landscape character tile width should stay near 70px: '+JSON.stringify(setupCompactLandscape));
  assert(setupCompactLandscape.character.height>=66 && setupCompactLandscape.character.height<=70,'compact landscape character tile height should stay near 68px: '+JSON.stringify(setupCompactLandscape));
  assert(setupCompactLandscape.portrait && setupCompactLandscape.portrait.width>=34 && setupCompactLandscape.portrait.height>=34,'compact landscape portrait art should remain square and readable');
  assert(parseFloat(setupCompactLandscape.nameFont)>=7.5,'compact landscape character name should remain readable');
  assert(setupCompactLandscape.start.y>=setupCompactLandscape.lp.bottom+8,'compact landscape Start must remain below LP choices');
  assert(setupCompactLandscape.start.height<=40,'compact landscape Start remains compact');
  assert(setupCompactLandscape.start.bottom<=setupCompactLandscape.app.bottom-4,'compact landscape Start must remain fully visible above the viewport bottom: '+JSON.stringify(setupCompactLandscape));
  await page.evaluate(() => window.showToast('رسالة اختبار موضع الإشعار'));
  await page.waitForTimeout(260);
  const toastOverlap = await page.evaluate(() => {
    const toast=document.querySelector('#toast'),start=document.querySelector('#setup-screen #start-duel');
    const t=toast.getBoundingClientRect(),s=start.getBoundingClientRect();
    return {
      visible:getComputedStyle(toast).opacity,
      toast:{x:t.x,y:t.y,width:t.width,height:t.height,right:t.right,bottom:t.bottom},
      start:{x:s.x,y:s.y,width:s.width,height:s.height,right:s.right,bottom:s.bottom},
      overlaps:!(t.right<=s.x||t.x>=s.right||t.bottom<=s.y||t.y>=s.bottom)
    };
  });
  assert(parseFloat(toastOverlap.visible)>=0.99,'compact-landscape toast should be visible for overlap testing');
  assert.equal(toastOverlap.overlaps,false,'compact-landscape toast must not cover Start: '+JSON.stringify(toastOverlap));
  await page.screenshot({path:resolve(outputDir,'setup-compact-landscape.png'),fullPage:false});
  await page.evaluate(() => document.querySelector('#toast')?.classList.remove('show'));

  await page.setViewportSize({width:390,height:844});
  await page.evaluate(() => window.MTGOrientation?.apply());
  await page.waitForFunction(() => document.querySelector('#app')?.dataset.layoutOrientation === 'portrait');
  await touchTap('[data-lp="8000"]');
  await touchTap('#start-duel');
  await page.waitForFunction(() => document.querySelector('#duel-screen')?.classList.contains('active'));
  await page.waitForTimeout(120);
  const duelPolish = await page.evaluate(() => {
    const rect = selector => { const r=document.querySelector(selector).getBoundingClientRect(); return {width:r.width,height:r.height}; };
    const phase=document.querySelector('#context-orb'),phaseStyle=getComputedStyle(phase);return {own:rect('#duel-screen .own-hud'),opponent:rect('#duel-screen .player-hud.opponent'),ownAvatarRadius:getComputedStyle(document.querySelector('#own-avatar')).borderRadius,opponentAvatarRadius:getComputedStyle(document.querySelector('#opponent-avatar')).borderRadius,handCard:rect('#duel-screen .hand-card'),phaseRadius:parseFloat(phaseStyle.borderTopLeftRadius),phaseHeight:phase.getBoundingClientRect().height,phaseWidth:phase.getBoundingClientRect().width,phaseBorderRadius:phaseStyle.borderRadius,backBackgroundImage:getComputedStyle(document.querySelector('#arena-mat .corner-pile')).backgroundImage,opponentHandBackBackground:getComputedStyle(document.querySelector('#opponent-hand-row .opponent-hand-card')).backgroundImage,faceDownBoardBackground:(()=>{const probe=document.createElement('div');probe.className='board-card-face facedown';document.querySelector('#arena-mat').append(probe);const value=getComputedStyle(probe).backgroundImage;probe.remove();return value;})()};
  });
  assert(duelPolish.own.width < 250 && duelPolish.opponent.width < 250, 'both player HUDs should be compact');
  assert.equal(duelPolish.ownAvatarRadius,'50%');assert.equal(duelPolish.opponentAvatarRadius,'50%');
  assert(duelPolish.handCard.width >= 54, 'hand cards should be larger than before');
  assert(Math.abs(duelPolish.phaseWidth-duelPolish.phaseHeight)<=1&&duelPolish.phaseBorderRadius==='50%','phase control must be a true circle: '+JSON.stringify(duelPolish));
  assert(duelPolish.backBackgroundImage.includes('repeating-conic-gradient')&&duelPolish.opponentHandBackBackground.includes('repeating-conic-gradient')&&duelPolish.faceDownBoardBackground.includes('repeating-conic-gradient'),
    'deck piles, opponent hand and face-down field cards must use the same local spiral back without an external image');
  await touchTap('#hand-row .hand-card');
  await page.waitForFunction(() => document.querySelector('#action-overlay')?.classList.contains('open'));
  const actionSheetReport=await page.evaluate(()=>{const close=document.querySelector('#close-action-sheet'),style=getComputedStyle(close),icon=getComputedStyle(close.querySelector('.icon')),rect=close.getBoundingClientRect();return {height:document.querySelector('#action-overlay .sheet').getBoundingClientRect().height,viewport:innerHeight,labels:[...document.querySelectorAll('#sheet-actions .sheet-action')].map(el=>el.innerText),closeBackground:style.backgroundColor,closeColor:style.color,closeImage:style.backgroundImage,iconStroke:icon.stroke,width:rect.width,heightX:rect.height};});
  assert(actionSheetReport.height < actionSheetReport.viewport*.55, 'card action sheet should not cover most of the field');
  assert(!actionSheetReport.labels.some(label=>label.includes('تفاصيل البطاقة')), 'details should stay on long-press only');
  assert(actionSheetReport.closeBackground==='rgb(27, 30, 33)'&&actionSheetReport.closeColor==='rgb(242, 243, 244)'&&actionSheetReport.closeImage==='none'&&actionSheetReport.iconStroke==='rgb(242, 243, 244)'&&actionSheetReport.width===36&&actionSheetReport.heightX===36,'action X must be neutral grey: '+JSON.stringify(actionSheetReport));
  await touchTap('#close-action-sheet');
  await page.waitForFunction(() => !document.querySelector('#action-overlay')?.classList.contains('open'));
  const phaseSequence=[];
  const phaseIconByLabel={'استعداد':'#i-phase-standby','رئيسية 1':'#i-phase-main1','هجوم':'#i-phase-battle','رئيسية 2':'#i-phase-main2','إنهاء':'#i-phase-end'};
  assert.equal(await page.locator('#context-orb .icon use').getAttribute('href'),'#i-phase-draw','draw phase must have its own card icon');
  for(const expected of ['استعداد','رئيسية 1','هجوم','رئيسية 2','إنهاء']){
    await touchTap('#context-orb');await page.waitForTimeout(35);
    const actual=(await page.locator('#context-orb-label').innerText()).trim();
    const iconHref=await page.locator('#context-orb .icon use').getAttribute('href');
    phaseSequence.push(actual);
    assert.equal(actual,expected,'phase control advances through the real sequence');
    assert.equal(iconHref,phaseIconByLabel[expected],'each phase must display its own icon: '+expected);
  }
  const phaseIconGeometry=await page.evaluate(()=>{
    const orb=document.querySelector('#context-orb'),icon=orb.querySelector('.icon'),label=orb.querySelector('.context-orb-label');
    const center=el=>{const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};};
    return {orb:center(orb),icon:center(icon),label:center(label)};
  });
  assert(Math.abs(phaseIconGeometry.icon.x-phaseIconGeometry.orb.x)<=3&&phaseIconGeometry.icon.y<phaseIconGeometry.label.y,'phase icon must be centered with its label underneath: '+JSON.stringify(phaseIconGeometry));
  const cameraReport=await page.evaluate(()=>{
    const select=document.querySelector('#setting-camera'),root=document.documentElement,mat=document.querySelector('#arena-mat');
    const measure=value=>{select.value=String(value);select.dispatchEvent(new Event('change',{bubbles:true}));return {angle:getComputedStyle(root).getPropertyValue('--board-angle').trim(),transform:getComputedStyle(mat).transform};};
    const at45=measure(45),at60=measure(60),restore=measure(25);return {at45,at60,restore};
  });
  assert.equal(cameraReport.at45.angle,'45deg','45 degree camera angle must be applied');
  assert.equal(cameraReport.at60.angle,'60deg','60 degree camera angle must be applied');
  assert.notEqual(cameraReport.at45.transform,cameraReport.at60.transform,'45° and 60° must create distinct board projections');
  assert.equal(cameraReport.restore.angle,'25deg','camera test restores angle');
  const boardGeometry=await page.evaluate(()=>{
    const box=s=>{const e=document.querySelector(s),r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom,layoutWidth:e.offsetWidth,layoutHeight:e.offsetHeight};};
    const style=getComputedStyle(document.querySelector('#arena-mat'));
    const oppAvatar=box('#opponent-avatar'),oppLP=box('#top-opp-lp'),oppName=box('#opponent-label'),ownAvatar=box('#own-avatar'),ownLP=box('#bottom-own-lp'),ownName=box('#duel-screen .own-hud .player-info b');
    return {columns:style.gridTemplateColumns.split(' ').length,ownHandCard:box('#hand-row .hand-card'),opponentHandCard:box('#opponent-hand-row .opponent-hand-card'),
      ownMonsterRow:box('#own-monster-row'),opponentMonsterRow:box('#opp-monster-row'),
      graveOwn:box('[data-pile="grave-own"]'),banOwn:box('[data-pile="banished-own"]'),graveOpponent:box('[data-pile="grave-opponent"]'),banOpponent:box('[data-pile="banished-opponent"]'),
      fieldOwn:box('[data-pile="field-own"]'),fieldOpponent:box('[data-pile="field-opponent"]'),deckOwn:box('[data-pile="deck-own"]'),deckOpponent:box('[data-pile="deck-opponent"]'),
      oppAvatar,oppLP,oppName,ownAvatar,ownLP,ownName,ownAvatarSvg:document.querySelector('#own-avatar .default-profile-avatar svg')?.outerHTML||'',
      setupAvatarSvg:document.querySelector('#you-avatar .default-profile-avatar svg')?.outerHTML||'',
      defaultBackground:getComputedStyle(document.querySelector('#own-avatar .default-profile-avatar')).backgroundColor};
  });
  assert.equal(boardGeometry.columns,9,'arena mat has nine columns');
  for(const pile of ['graveOwn','banOwn','graveOpponent','banOpponent','fieldOwn','fieldOpponent','deckOpponent']){
    assert(Math.abs(boardGeometry[pile].layoutWidth-boardGeometry.deckOwn.layoutWidth)<=1&&Math.abs(boardGeometry[pile].layoutHeight-boardGeometry.deckOwn.layoutHeight)<=1,
      'all grave/banish/field/deck cells must share the same pre-perspective card dimensions: '+pile+' '+JSON.stringify({pile:boardGeometry[pile],deck:boardGeometry.deckOwn}));
  }
  assert(Math.abs(boardGeometry.deckOwn.layoutHeight/boardGeometry.deckOwn.layoutWidth-(86/59))<.04,
    'board slots must preserve the card aspect ratio before perspective projection: '+JSON.stringify(boardGeometry.deckOwn));
  assert(boardGeometry.oppAvatar.x>boardGeometry.oppLP.x&&boardGeometry.oppLP.right<=boardGeometry.oppAvatar.x+1&&boardGeometry.oppName.bottom<=boardGeometry.oppLP.y+2,'opponent image to right and name/LP to left');
  assert(boardGeometry.ownAvatar.right<=boardGeometry.ownName.x+1&&boardGeometry.ownName.bottom<=boardGeometry.ownLP.y+2,'own avatar, name and LP without overlap');
  assert(boardGeometry.graveOpponent.x<boardGeometry.opponentMonsterRow.x&&boardGeometry.banOpponent.x<boardGeometry.opponentMonsterRow.x,'opponent graveyard and banish zones must sit left of the monster row');
  assert(boardGeometry.graveOwn.x>=boardGeometry.ownMonsterRow.right-1&&boardGeometry.banOwn.x>=boardGeometry.ownMonsterRow.right-1,'own graveyard and banish zones must sit right of the monster row');
  assert(boardGeometry.fieldOpponent.x>boardGeometry.opponentMonsterRow.right-1&&Math.abs(boardGeometry.fieldOpponent.y-boardGeometry.opponentMonsterRow.y)<=1,'opponent field spell zone is to the right of its monster row');
  assert(boardGeometry.fieldOwn.x<boardGeometry.ownMonsterRow.x+1&&Math.abs(boardGeometry.fieldOwn.y-boardGeometry.ownMonsterRow.y)<=1,'own field spell zone is to the left of its monster row');
  assert(boardGeometry.deckOwn.y>boardGeometry.ownMonsterRow.y&&boardGeometry.deckOpponent.y<boardGeometry.opponentMonsterRow.y,'main decks remain at the back corners');
  assert(boardGeometry.ownHandCard.width>=56&&boardGeometry.opponentHandCard.width>=40,'both hands enlarged');
  assert(boardGeometry.ownAvatarSvg.includes('<circle')&&boardGeometry.ownAvatarSvg.includes('<path')&&boardGeometry.setupAvatarSvg.includes('<circle')&&boardGeometry.defaultBackground==='rgb(23, 75, 136)','same yellow avatar on blue at setup and duel');
  await page.waitForTimeout(100);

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
  assert(portrait.mat.x >= portrait.app.x - 1 && portrait.mat.right <= portrait.app.right + 1, 'portrait mat must remain inside viewport edges: '+JSON.stringify({app:portrait.app,mat:portrait.mat,stage:portrait.stage,stagePaddingTop:portrait.stagePaddingTop,viewport:{width:390,height:844}}));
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
      opponentHandHeader: rect('#opponent-hand-row-header'),
      opponentHandHeaderDisplay: getComputedStyle(document.querySelector('#opponent-hand-row-header')).display,
      playerHud: rect('#duel-screen .own-hud'),
      hand: rect('#duel-screen .hand-row'),
    };
  });
  assert.equal(landscape.orientation, 'landscape');
  assert.equal(landscape.tall, false);
  assert(landscape.gridAreas.includes('stage stage'), 'landscape board stage should span both columns');
  assert(landscape.stage.height >= 220, `landscape board stage too short: ${landscape.stage.height}`);
  assert(landscape.mat.width >= 280 && landscape.mat.height >= 220, `landscape mat is too small: ${JSON.stringify(landscape.mat)}`);
  assert.equal(landscape.stagePaddingTop,'0px','desktop landscape must recover the 74px top reserve');
  assert.equal(landscape.opponentHandHeaderDisplay,'flex','desktop landscape must use the opponent-hand lane in the top header');
  assert(landscape.opponentHandHeader.y>=landscape.app.y&&landscape.opponentHandHeader.bottom<=landscape.stage.y+2,'the opponent hand must fit inside the header above the field: '+JSON.stringify(landscape.opponentHandHeader));
  await page.screenshot({ path: resolve(outputDir, 'duel-landscape.png'), fullPage: false });
  assert(landscape.mat.bottom <= landscape.hand.y + 1, `landscape mat overlaps hand by ${(landscape.mat.bottom-landscape.hand.y).toFixed(1)}px (mat bottom ${landscape.mat.bottom}, hand top ${landscape.hand.y}, stage padding ${landscape.stagePaddingTop})`);
  assert(landscape.playerHud.width <= 230, 'player HUD must stay compact in landscape: '+JSON.stringify(landscape.playerHud));
  assert(landscape.playerHud.x <= landscape.app.x + 12, 'player HUD must sit at the far left in landscape: '+JSON.stringify(landscape.playerHud));
  assert(landscape.opponentHud.width <= 230, 'opponent HUD must stay compact in landscape: '+JSON.stringify(landscape.opponentHud));
  assert(landscape.opponentHud.x > landscape.app.x + landscape.app.width * 0.45, 'opponent HUD should remain on the far right');
  assert(landscape.playerHud.x < landscape.app.x + landscape.app.width * 0.35, 'player HUD should remain at bottom-left');
  assert(landscape.hand.x > landscape.app.x + landscape.app.width * 0.20, 'player hand should share the bottom-right band');

  // Validate the active duel and card-action sheet at the user's exact short-landscape viewport.
  await page.setViewportSize({width:811,height:384});
  await page.evaluate(() => window.MTGOrientation?.apply());
  await page.waitForFunction(() => document.querySelector('#app')?.dataset.layoutOrientation === 'landscape');
  await page.waitForTimeout(180);
  await page.evaluate(() => document.querySelector('#toast')?.classList.remove('show'));
  await page.waitForTimeout(240);
  const duelCompactLandscape=await page.evaluate(()=>{
    const rect=selector=>{const r=document.querySelector(selector).getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom};};
    const app=rect('#app'),stage=rect('#duel-screen .board-stage'),matElement=document.querySelector('#duel-screen .arena-mat');
    const mat=rect('#duel-screen .arena-mat'),hand=rect('#duel-screen .hand-row'),opponentHand=rect('#opponent-hand-row');
    const own=rect('#duel-screen .own-hud'),opponent=rect('#duel-screen .duel-top .player-hud.opponent'),phaseElement=document.querySelector('#context-orb'),phase=rect('#context-orb');
    const phaseLayout={width:phaseElement.offsetWidth,height:phaseElement.offsetHeight};
    const ownAvatar=rect('#own-avatar'),ownName=rect('#duel-screen .own-hud .player-info b'),ownLifeLabel=rect('#duel-screen .own-hud .player-info small'),ownLP=rect('#bottom-own-lp');
    const opponentAvatar=rect('#opponent-avatar'),opponentName=rect('#duel-screen .player-hud.opponent .player-info b'),opponentLifeLabel=rect('#duel-screen .player-hud.opponent .player-info small'),opponentLP=rect('#top-opp-lp');
    const ownMonsterRow=rect('#own-monster-row'),opponentMonsterRow=rect('#opp-monster-row');
    const piles=Object.fromEntries(['grave-own','banished-own','grave-opponent','banished-opponent','field-own','field-opponent','deck-own','deck-opponent'].map(name=>[name,rect('[data-pile="'+name+'"]')]));
    const matStyle=getComputedStyle(matElement),stageStyle=getComputedStyle(document.querySelector('#duel-screen .board-stage'));
    const ownDefault= document.querySelector('#own-avatar .default-profile-avatar'),opponentDefault=document.querySelector('#opponent-avatar .default-profile-avatar');
    return {
      orientation:document.querySelector('#app').dataset.layoutOrientation,
      viewport:{width:innerWidth,height:innerHeight},
      app,stage,mat,hand,opponentHand,own,opponent,phase,phaseLayout,ownAvatar,ownName,ownLifeLabel,ownLP,opponentAvatar,opponentName,opponentLifeLabel,opponentLP,ownMonsterRow,opponentMonsterRow,piles,
      matLayout:{width:matElement.offsetWidth,height:matElement.offsetHeight,cardWidth:matStyle.getPropertyValue('--card-w'),cardHeight:matStyle.getPropertyValue('--card-h'),mid:matStyle.getPropertyValue('--mid'),transform:matStyle.transform},
      stagePaddingTop:stageStyle.paddingTop,
      avatarFallback:{own:!!ownDefault,opponent:!!opponentDefault,ownSvg:ownDefault?.querySelector('svg')?.outerHTML||'',opponentSvg:opponentDefault?.querySelector('svg')?.outerHTML||'',background:ownDefault?getComputedStyle(ownDefault).backgroundColor:'',ownFill:ownDefault?getComputedStyle(ownDefault.querySelector('circle')).fill:''},
      documentWidth:document.documentElement.scrollWidth,
      phaseRadius:getComputedStyle(document.querySelector('#context-orb')).borderRadius
    };
  });
  await page.screenshot({path:resolve(outputDir,'duel-landscape-811x384.png'),fullPage:false});
  assert.equal(duelCompactLandscape.orientation,'landscape');
  assert.deepEqual(duelCompactLandscape.viewport,{width:811,height:384});
  // The opponent's hand uses the free center lane in the top HUD row, so the short-landscape mat can use the full stage height.
  assert.equal(duelCompactLandscape.stagePaddingTop,'0px','short-landscape board stage must not waste vertical space below the relocated opponent hand');
  assert(duelCompactLandscape.opponentHand.y>=0&&duelCompactLandscape.opponentHand.bottom<=duelCompactLandscape.stage.y+2,'opponent hand must sit in the free top-center lane without covering the field: '+JSON.stringify(duelCompactLandscape));
  assert(duelCompactLandscape.matLayout.width>=220,'duel mat must use the recovered short-landscape height to grow beyond the previous 167px layout: '+JSON.stringify(duelCompactLandscape));
  assert(duelCompactLandscape.mat.width>=210&&duelCompactLandscape.mat.height>=160,'duel mat must remain substantially larger and visible at 811×384: '+JSON.stringify(duelCompactLandscape));
  assert(duelCompactLandscape.mat.x>=duelCompactLandscape.app.x-1&&duelCompactLandscape.mat.right<=duelCompactLandscape.app.right+1,'duel mat must remain inside the mobile landscape frame: '+JSON.stringify(duelCompactLandscape));
  assert(duelCompactLandscape.mat.bottom<=duelCompactLandscape.hand.y+2,'duel mat must not cover the player hand at 811×384: '+JSON.stringify(duelCompactLandscape));
  assert(duelCompactLandscape.own.width<=230&&duelCompactLandscape.opponent.width<=230,'both player HUDs must remain compact at 811×384: '+JSON.stringify(duelCompactLandscape));
  assert(duelCompactLandscape.opponentAvatar.x>=duelCompactLandscape.opponentLP.right-1&&duelCompactLandscape.opponentAvatar.x-duelCompactLandscape.opponentLP.right<=10&&duelCompactLandscape.opponentName.bottom<=duelCompactLandscape.opponentLifeLabel.y+2&&duelCompactLandscape.opponentLifeLabel.bottom<=duelCompactLandscape.opponentLP.y+2,'opponent avatar/name/life-point label/LP spacing must be compact and non-overlapping: '+JSON.stringify(duelCompactLandscape));
  assert(duelCompactLandscape.ownAvatar.right<=duelCompactLandscape.ownName.x+1&&duelCompactLandscape.ownName.bottom<=duelCompactLandscape.ownLifeLabel.y+2&&duelCompactLandscape.ownLifeLabel.bottom<=duelCompactLandscape.ownLP.y+2,'player avatar/name/life-point label must stay in separate grid cells: '+JSON.stringify(duelCompactLandscape));
  assert(duelCompactLandscape.avatarFallback.own&&duelCompactLandscape.avatarFallback.opponent&&duelCompactLandscape.avatarFallback.ownSvg.includes('<circle')&&duelCompactLandscape.avatarFallback.ownSvg.includes('<path')&&duelCompactLandscape.avatarFallback.opponentSvg.includes('<circle')&&duelCompactLandscape.avatarFallback.opponentSvg.includes('<path')&&duelCompactLandscape.avatarFallback.background==='rgb(23, 75, 136)'&&duelCompactLandscape.avatarFallback.ownFill==='rgb(255, 223, 75)','both players must display the yellow silhouette on blue when no personal photo is set: '+JSON.stringify(duelCompactLandscape.avatarFallback));
  for(const pile of ['grave-own','banished-own'])assert(duelCompactLandscape.piles[pile].x>=duelCompactLandscape.ownMonsterRow.right-1,'own '+pile+' pile must remain to the right of own monster row: '+JSON.stringify(duelCompactLandscape.piles[pile]));
  for(const pile of ['grave-opponent','banished-opponent'])assert(duelCompactLandscape.piles[pile].right<=duelCompactLandscape.opponentMonsterRow.x+1,'opponent '+pile+' pile must remain to the left of opponent monster row: '+JSON.stringify(duelCompactLandscape.piles[pile]));
  assert(duelCompactLandscape.piles['field-own'].right<=duelCompactLandscape.ownMonsterRow.x+1&&Math.abs(duelCompactLandscape.piles['field-own'].y-duelCompactLandscape.ownMonsterRow.y)<=1,'own field spell zone must stay immediately left of own monster row: '+JSON.stringify(duelCompactLandscape.piles['field-own']));
  assert(duelCompactLandscape.piles['field-opponent'].x>=duelCompactLandscape.opponentMonsterRow.right-1&&Math.abs(duelCompactLandscape.piles['field-opponent'].y-duelCompactLandscape.opponentMonsterRow.y)<=1,'opponent field spell zone must stay immediately right of opponent monster row: '+JSON.stringify(duelCompactLandscape.piles['field-opponent']));
  assert(duelCompactLandscape.phase.width>=40&&duelCompactLandscape.phase.height>=40&&duelCompactLandscape.phaseLayout.width===duelCompactLandscape.phaseLayout.height&&duelCompactLandscape.phaseRadius==='50%','phase control must retain a square untransformed layout and a visible circular projected hit area: '+JSON.stringify(duelCompactLandscape));
  assert(duelCompactLandscape.documentWidth<=811,'duel must not create horizontal page overflow: '+JSON.stringify(duelCompactLandscape));
  await page.screenshot({path:resolve(outputDir,'duel-landscape-811x384.png'),fullPage:false});
  // A hand monster has no legal summon/set actions during END. Advance through the real phase control
  // until MAIN1 so this test proves the ordinary tap opens a populated action sheet.
  for(let step=0;step<6;step++){
    const currentPhase=(await page.locator('#context-orb-label').innerText()).trim();
    if(currentPhase==='رئيسية 1')break;
    await touchTap('#context-orb');
  }
  const actionTestPhase=(await page.locator('#context-orb-label').innerText()).trim();
  assert.equal(actionTestPhase,'رئيسية 1','action-sheet test must enter MAIN1 using the visible phase control');
  await touchTap('#hand-row .hand-card');
  await page.waitForFunction(() => document.querySelector('#action-overlay')?.classList.contains('open'));
  await page.waitForTimeout(220); // allow the sheet's 180ms entrance animation to finish before screenshot
  const actionSheetCompactLandscape=await page.evaluate(()=>{
    const sheet=document.querySelector('#action-overlay .sheet');
    const close=document.querySelector('#close-action-sheet');
    const buttons=[...document.querySelectorAll('#sheet-actions .sheet-action')];
    const box=el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom};};
    return {
      sheet:box(sheet),viewport:{width:innerWidth,height:innerHeight},
      close:box(close),closeBackground:getComputedStyle(close).backgroundColor,
      closeColor:getComputedStyle(close).color,
      actionHeights:buttons.map(button=>button.getBoundingClientRect().height),
      actionLabels:buttons.map(button=>button.innerText)
    };
  });
  assert(actionSheetCompactLandscape.sheet.height<=actionSheetCompactLandscape.viewport.height*.62,'landscape action sheet must leave most of the duel board visible: '+JSON.stringify(actionSheetCompactLandscape));
  assert(actionSheetCompactLandscape.close.width>=32&&actionSheetCompactLandscape.close.height>=32,'landscape action sheet close target must remain visible: '+JSON.stringify(actionSheetCompactLandscape));
  assert.equal(actionSheetCompactLandscape.closeBackground,'rgb(27, 30, 33)');
  assert.equal(actionSheetCompactLandscape.closeColor,'rgb(242, 243, 244)');
  assert(actionSheetCompactLandscape.actionHeights.length>0,'ordinary hand-card tap in MAIN1 must produce at least one legal action: '+JSON.stringify(actionSheetCompactLandscape));
  assert(actionSheetCompactLandscape.actionHeights.every(height=>height>=38),'landscape action choices must remain touchable: '+JSON.stringify(actionSheetCompactLandscape));
  assert(actionSheetCompactLandscape.actionLabels.every(label=>label.trim().length>0),'landscape action labels must remain readable');
  await page.screenshot({path:resolve(outputDir,'duel-action-sheet-landscape-811x384.png'),fullPage:false});
  await touchTap('#close-action-sheet');
  await page.waitForFunction(() => !document.querySelector('#action-overlay')?.classList.contains('open'));
  await page.setViewportSize({width:1280,height:720});
  await page.evaluate(() => window.MTGOrientation?.apply());
  await page.waitForTimeout(160);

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

  const dialogGeometry = await page.evaluate(() => {
    const box = selector => {
      const r = document.querySelector(selector).getBoundingClientRect();
      return { width:r.width, height:r.height, x:r.x, y:r.y, right:r.right, bottom:r.bottom };
    };
    return {
      card: box('#game-settings-overlay .game-menu-card'),
      row: box('#game-settings-overlay .game-menu-row'),
      action: box('#game-settings-overlay .game-menu-action'),
      volume: box('#game-settings-overlay .game-music-volume'),
      overlayOpen: document.querySelector('#game-settings-overlay').classList.contains('open')
    };
  });
  assert.equal(dialogGeometry.overlayOpen, true);
  assert(dialogGeometry.card.width <= 440 && dialogGeometry.card.width > 260, 'game settings dialog width must remain bounded');
  assert(dialogGeometry.card.height <= 720 && dialogGeometry.card.height > 200, 'game settings dialog must fit the viewport');
  assert(dialogGeometry.row.height >= 38, 'game settings rows must remain tappable');
  assert(dialogGeometry.action.height >= 44, 'game settings actions must remain tappable');
  assert(dialogGeometry.volume.height >= 44, 'music volume slider must retain a touch-sized row');

  // Re-check the game-settings dialog at the compact 811×384 phone landscape viewport.
  await page.setViewportSize({width:811,height:384});
  await page.evaluate(() => window.MTGOrientation?.apply());
  await page.waitForTimeout(160);
  const compactSettings=await page.evaluate(()=>{
    const overlay=document.querySelector('#game-settings-overlay');
    const card=overlay.querySelector('.game-menu-card');
    const rect=el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom};};
    return {
      viewport:{width:innerWidth,height:innerHeight},
      overlay:rect(overlay),card:rect(card),
      overlayOverflowY:getComputedStyle(overlay).overflowY,
      cardOverflowY:getComputedStyle(card).overflowY,
      cardScrollHeight:card.scrollHeight,cardClientHeight:card.clientHeight,
      rows:[...overlay.querySelectorAll('.game-menu-row')].map(row=>rect(row)),
      resume:rect(overlay.querySelector('#resume-duel')),
      exit:rect(overlay.querySelector('#request-exit')),
      documentWidth:document.documentElement.scrollWidth
    };
  });
  assert.deepEqual(compactSettings.viewport,{width:811,height:384});
  assert(compactSettings.card.width>260&&compactSettings.card.width<=811,'compact settings panel must retain readable width: '+JSON.stringify(compactSettings));
  assert(compactSettings.card.x>=0&&compactSettings.card.right<=811&&compactSettings.card.y>=0&&compactSettings.card.bottom<=384,'compact settings card must remain inside the viewport: '+JSON.stringify(compactSettings));
  assert(compactSettings.card.height<=376,'compact settings card must respect the short viewport height: '+JSON.stringify(compactSettings));
  assert.equal(compactSettings.cardOverflowY,'auto','compact settings content must remain internally scrollable');
  assert(compactSettings.rows.length>=3&&compactSettings.rows.every(row=>row.height>=38),'compact settings rows must preserve touch height: '+JSON.stringify(compactSettings));
  assert(compactSettings.documentWidth<=811,'compact settings overlay must not create horizontal overflow');
  const compactSettingsScroll=await page.locator('#game-settings-overlay .game-menu-card').evaluate(el=>{
    el.scrollTop=el.scrollHeight;
    const exit=document.querySelector('#request-exit').getBoundingClientRect();
    const card=el.getBoundingClientRect();
    return {top:el.scrollTop,max:el.scrollHeight-el.clientHeight,exitBottom:exit.bottom,cardBottom:card.bottom};
  });
  assert(compactSettingsScroll.top>0&&compactSettingsScroll.max>0,'compact settings must expose lower controls by scrolling: '+JSON.stringify(compactSettingsScroll));
  assert(compactSettingsScroll.exitBottom<=compactSettingsScroll.cardBottom+1,'exit control must be reachable at the bottom of compact settings: '+JSON.stringify(compactSettingsScroll));
  await page.screenshot({path:resolve(outputDir,'duel-settings-landscape-811x384.png'),fullPage:false});
  await page.locator('#game-settings-overlay .game-menu-card').evaluate(el=>{el.scrollTop=0;});
  await page.setViewportSize({width:1280,height:720});
  await page.evaluate(() => window.MTGOrientation?.apply());
  await page.waitForTimeout(160);

  const soundToggle = page.locator('#game-settings-overlay button.toggle[data-game-toggle="sound"]');
  const soundBefore = await soundToggle.getAttribute('aria-pressed');
  const soundBox = await soundToggle.boundingBox();
  assert(soundBox && soundBox.width >= 44 && soundBox.height >= 44, 'in-duel switch must expose a 44px touch target');
  await page.touchscreen.tap(soundBox.x + soundBox.width / 2, soundBox.y + soundBox.height / 2);
  const soundAfter = await soundToggle.getAttribute('aria-pressed');
  assert.notEqual(soundAfter, soundBefore, 'touch tap must toggle the in-duel switch');
  const soundAfterBox = await soundToggle.boundingBox();
  await page.touchscreen.tap(soundAfterBox.x + soundAfterBox.width / 2, soundAfterBox.y + soundAfterBox.height / 2);
  assert.equal(await soundToggle.getAttribute('aria-pressed'), soundBefore, 'second touch tap must restore the switch state');

  const dialogThemes = await page.evaluate(async () => {
    const app = document.querySelector('#app');
    const html = document.documentElement;
    const card = document.querySelector('#game-settings-overlay .game-menu-card');
    const row = document.querySelector('#game-settings-overlay .game-menu-row');
    const action = document.querySelector('#game-settings-overlay .game-menu-action');
    const select = document.querySelector('#game-settings-overlay .setting-select');
    const result = {};
    for (const theme of ['dark', 'amoled']) {
      app.dataset.theme = theme;
      html.dataset.theme = theme;
      await new Promise(resolve => setTimeout(resolve, 280));
      result[theme] = {
        card:getComputedStyle(card).backgroundColor,
        cardBorder:getComputedStyle(card).borderTopColor,
        rowBorder:getComputedStyle(row).borderBottomColor,
        action:getComputedStyle(action).backgroundColor,
        select:getComputedStyle(select).backgroundColor
      };
    }
    app.dataset.theme = 'dark';
    html.dataset.theme = 'dark';
    await new Promise(resolve => setTimeout(resolve, 280));
    return result;
  });
  assert.equal(dialogThemes.dark.card, 'rgb(20, 20, 20)', 'dark settings panel should use neutral graphite');
  assert.equal(dialogThemes.dark.cardBorder, 'rgb(58, 58, 58)');
  assert.equal(dialogThemes.dark.rowBorder, 'rgb(58, 58, 58)');
  assert.equal(dialogThemes.dark.action, 'rgb(28, 28, 28)');
  assert.equal(dialogThemes.dark.select, 'rgb(27, 27, 27)');
  assert.equal(dialogThemes.amoled.card, 'rgb(0, 0, 0)', 'AMOLED settings panel should be pure black');
  assert.equal(dialogThemes.amoled.cardBorder, 'rgb(41, 41, 41)');
  assert.equal(dialogThemes.amoled.rowBorder, 'rgb(41, 41, 41)');
  assert.equal(dialogThemes.amoled.action, 'rgb(9, 9, 9)');
  assert.equal(dialogThemes.amoled.select, 'rgb(9, 9, 9)');

  await page.locator('#request-exit').click();
  await page.waitForFunction(() => document.querySelector('#exit-confirm-overlay')?.classList.contains('open'));
  const exitPanel = await page.locator('#exit-confirm-overlay .game-menu-card').evaluate(el => ({
    background:getComputedStyle(el).backgroundColor,
    width:el.getBoundingClientRect().width,
    height:el.getBoundingClientRect().height
  }));
  assert.equal(exitPanel.background, 'rgb(20, 20, 20)', 'exit confirmation should share the neutral dark panel');
  assert(exitPanel.width <= 440 && exitPanel.height > 150, 'exit confirmation panel should remain bounded');
  await page.locator('#continue-duel').click();
  await page.waitForFunction(() => !document.querySelector('#exit-confirm-overlay')?.classList.contains('open'));
  await page.locator('#open-game-settings').click();
  await page.locator('#resume-duel').click();
  await page.waitForFunction(() => !document.querySelector('#game-settings-overlay')?.classList.contains('open'));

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

  const detailReport = {};
  for (const mode of ['portrait','landscape']) {
    if (mode==='portrait') {
      await page.setViewportSize({width:390,height:844});
    } else {
      await page.setViewportSize({width:1280,height:720});
    }
    await page.evaluate(() => window.MTGOrientation?.apply());
    await page.waitForTimeout(220);
    await page.evaluate(() => window.openDetails('70781052',false));
    await page.waitForFunction(() => document.querySelector('#detail-overlay')?.classList.contains('open'));
    await page.waitForTimeout(260);
    detailReport[mode] = await page.evaluate(() => {
      const rect = selector => {
        const r=document.querySelector(selector).getBoundingClientRect();
        return {x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom};
      };
      const panel=document.querySelector('#detail-overlay .detail-panel');
      const close=document.querySelector('#detail-overlay .detail-close');
      return {
        orientation:document.querySelector('#app').dataset.layoutOrientation,
        panel:rect('#detail-overlay .detail-panel'),
        art:rect('#detail-overlay .detail-art'),
        close:rect('#detail-overlay .detail-close'),
        panelBackground:getComputedStyle(panel).backgroundColor,
        closeBackground:getComputedStyle(close).backgroundColor,
        closePointerEvents:getComputedStyle(close).pointerEvents,
        panelOpacity:Number(getComputedStyle(panel).opacity)
      };
    });
    assert(detailReport[mode].panel.width>250,'detail panel should remain readable');
    await page.screenshot({path:resolve(outputDir,`card-detail-${mode}.png`),fullPage:false});
    assert(detailReport[mode].panel.height>180,'detail panel should not collapse: '+JSON.stringify(detailReport[mode]));
    assert(detailReport[mode].panelOpacity>=0.99,'detail panel entrance animation should be settled before capture');
    assert(detailReport[mode].panel.width<= (mode==='portrait'?370:430),'detail panel should stay within responsive width');
    assert(detailReport[mode].close.width>=44 && detailReport[mode].close.height>=44,'detail close should retain a touch-sized target');
    assert.equal(detailReport[mode].closePointerEvents,'auto');
    if(mode==='portrait')assert.equal(detailReport[mode].orientation,'portrait');
    else assert.equal(detailReport[mode].orientation,'landscape');
    const closeBox=await page.locator('#detail-overlay .detail-close').boundingBox();
    await page.touchscreen.tap(closeBox.x+closeBox.width/2,closeBox.y+closeBox.height/2);
    await page.waitForFunction(() => !document.querySelector('#detail-overlay')?.classList.contains('open'));
  }
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(() => window.MTGOrientation?.apply());
  await page.waitForTimeout(220);
  const detailThemeReport=await page.evaluate(async () => {
    const app=document.querySelector('#app'),html=document.documentElement;
    const panel=document.querySelector('#detail-overlay .detail-panel');
    const close=document.querySelector('#detail-overlay .detail-close');
    const result={};
    for(const theme of ['dark','amoled']){
      app.dataset.theme=theme;html.dataset.theme=theme;
      await new Promise(resolve=>setTimeout(resolve,280));
      result[theme]={
        panel:getComputedStyle(panel).backgroundColor,
        border:getComputedStyle(panel).borderTopColor,
        close:getComputedStyle(close).backgroundColor
      };
    }
    app.dataset.theme='dark';html.dataset.theme='dark';
    return result;
  });
  assert.equal(detailThemeReport.dark.panel,'rgb(20, 22, 24)');
  assert.equal(detailThemeReport.dark.border,'rgb(58, 64, 69)');
  assert.equal(detailThemeReport.dark.close,'rgb(27, 30, 33)');
  assert.equal(detailThemeReport.amoled.panel,'rgb(0, 0, 0)');
  assert.equal(detailThemeReport.amoled.border,'rgb(41, 41, 41)');
  assert.equal(detailThemeReport.amoled.close,'rgb(5, 5, 5)');

  if (pageErrors.length) throw new Error(`Browser page errors:\n${pageErrors.join('\n')}`);
  process.stdout.write(JSON.stringify({ selfTest: 'pass', homeCompactLandscape, settingsCompactLandscape, aboutCompactLandscape, catalogCompactLandscape, catalogDetailCompactLandscape, customLibraryCompactLandscape, customLibraryPopulatedLandscape, customLibrarySelection, libraryCompactLandscape, decksCompactLandscape, deckDetailCompactLandscape, setupPortrait, setupLandscape, setupCompactLandscape, portrait, landscape, duelCompactLandscape, actionSheetCompactLandscape, compactSettings, controls, themeColors, detailReport, detailThemeReport }, null, 2) + '\n');
} catch (error) {
  let snapshot = null;
  try {
    snapshot = await page.evaluate(() => ({
      url:location.href,
      activeScreens:[...document.querySelectorAll('.screen.active')].map(el=>el.id),
      openModal:document.querySelector('#modal-backdrop')?.classList.contains('open') || false,
      modalText:document.querySelector('#modal-content')?.innerText || '',
      toast:document.querySelector('#toast')?.innerText || '',
      activeElement:document.activeElement?.outerHTML?.slice(0,600) || '',
      scroll:[...document.querySelectorAll('.screen')].filter(el=>el.scrollHeight>el.clientHeight).map(el=>({id:el.id,top:el.scrollTop,height:el.scrollHeight,client:el.clientHeight}))
    }));
  } catch (snapshotError) {
    snapshot = { captureError:String(snapshotError) };
  }
  await writeFile(resolve(outputDir,'browser-failure.json'),JSON.stringify({
    message:String(error),stack:error?.stack || '',pageErrors,pageConsoleErrors,failedRequests,snapshot
  },null,2));
  throw error;
} finally {
  await browser.close();
}
