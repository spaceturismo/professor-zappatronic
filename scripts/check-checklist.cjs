const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.CHECKLIST_BASE || 'http://127.0.0.1:8801';

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    for (const width of [360, 1280]) {
      const page = await browser.newPage({ viewport: { width, height: 844 } });
      await page.route('**/intro.js', route => route.fulfill({ body: '' }));
      await page.route('**/www.tiktok.com/**', route => route.abort());
      await page.goto(base + '/#games', { waitUntil: 'domcontentloaded' });
      await page.getByRole('searchbox', { name: 'Search games' }).waitFor();
      assert.equal(await page.locator('.game img').count(), 48);
      assert.equal(await page.locator('#featured-games .game').count(), 3);
      assert.equal(await page.locator('#profile-dialog').isVisible(), false);
      assert.equal(await page.locator('a[href="catalog.json"]').count(), 0);
      assert.equal(await page.getByText('Now loading', { exact: true }).count(), 0);
      assert.ok((await page.title()).includes('Free Browser Games'));
      await page.getByRole('link', { name: 'About & Channels', exact: true }).click();
      await page.locator('#channels').waitFor({ state: 'visible' });
      assert.equal(await page.locator('#channels').isVisible(), true);
      assert.equal(await page.getByText('The games here are free to play.', { exact: false }).isVisible(), true);
      await page.getByRole('link', { name: 'Music', exact: true }).click();
      await page.locator('#tiktok-beats').waitFor({ state: 'visible' });
      assert.equal(await page.locator('#tiktok-beats').isVisible(), true);
      assert.equal(await page.locator('.tiktok-player').count(), 0);
      assert.equal(await page.locator('#tiktok-beats [data-media]').count(), 3);
      await page.getByRole('link', { name: 'Latest drops', exact: true }).click();
      await page.locator('#tiktok-beats').waitFor({ state: 'hidden' });
      await page.getByRole('link', { name: 'Contact', exact: true }).click();
      await page.locator('#feedback').waitFor({ state: 'visible' });
      assert.equal(await page.getByText('Feedback and business inquiries share one Google Form.', { exact: false }).isVisible(), true);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2));
      await page.goto(base + '/catalog.html');
      assert.equal(await page.locator('a[href^="player.html?game="]').count(), 48);
      assert.equal(await page.getByText('Open directly', { exact: true }).count(), 0);
      await page.close();
      console.log('PASS checklist presentation ' + width);
    }
    const plain = await browser.newPage({ javaScriptEnabled: false });
    await plain.goto(base + '/catalog.html');
    assert.equal(await plain.locator('a[data-player][href^="https://zappatronic.com/"]').count(), 48);
    await plain.close();
    console.log('PASS single-link no-JavaScript catalog');
    for (const width of [390, 844]) {
      const page = await browser.newPage({ viewport: { width, height: width === 390 ? 844 : 390 }, isMobile: true, hasTouch: true });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(base + '/player.html?game=Pixel_Omniverse', { waitUntil: 'domcontentloaded' });
      const frame = page.frameLocator('#game');
      await frame.getByRole('button', { name: 'Continue as guest', exact: true }).tap();
      await frame.locator('#pf3dHub .hdim').first().tap();
      await frame.locator('#playBtn').tap();
      await frame.getByRole('button', { name: /Choose Fighters/ }).tap();
      await frame.getByRole('button', { name: 'Fox', exact: true }).first().tap();
      await frame.getByRole('button', { name: 'Byte', exact: true }).last().tap();
      await frame.getByRole('button', { name: /Extra Deck/ }).tap();
      await frame.getByRole('button', { name: /Let's Brawl/ }).tap();
      await frame.locator('#countdownScreen').waitFor({ state: 'hidden', timeout: 15000 });
      const right = frame.locator('#pf3dTouch button[data-key="KeyD"]');
      await right.waitFor({ state: 'visible', timeout: 15000 });
      const bounds = await right.boundingBox();
      assert.ok(bounds.width >= 32 && bounds.height >= 32);
      const session = await page.context().newCDPSession(page);
      await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 }] });
      assert.ok((await right.getAttribute('class')).includes('on'));
      await frame.locator('body').evaluate(() => new Promise(resolve => {
        let remaining = 30;
        function next() { if (--remaining) requestAnimationFrame(next); else resolve(); }
        requestAnimationFrame(next);
      }));
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      assert.ok(!(await right.getAttribute('class')).includes('on'));
      await frame.locator('#pf3dTouch button[data-key="KeyF"]').tap();
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2));
      assert.deepEqual(errors, []);
      await page.screenshot({ path: (process.env.TEMP || '.') + '/pixel-touch-checklist-' + width + '.png' });
      await page.close();
      console.log('PASS Pixel brawler touch launch, movement hold/release and attack ' + width);
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });