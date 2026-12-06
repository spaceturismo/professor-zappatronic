const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/zavie/AppData/Local/Temp/zap-image-tools/node_modules/playwright');
const base = process.env.CHECKLIST_BASE || 'http://127.0.0.1:8801';

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    for (const slug of ['heartbox-dodge-3d-expanded', 'photon-arena']) {
      for (const width of [360, 390, 844]) {
        const page = await browser.newPage({ viewport: { width, height: width < 600 ? 844 : 390 }, isMobile: true, hasTouch: true });
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.goto(base + '/player.html?game=' + slug, { waitUntil: 'domcontentloaded' });
        await page.waitForFunction(() => {
          const gameDocument = document.getElementById('game').contentDocument;
          return gameDocument && gameDocument.readyState === 'complete';
        }, null, { timeout: 60000 });
        const frame = page.frameLocator('#game');
        const heartbox = slug === 'heartbox-dodge-3d-expanded';
        if (heartbox) {
          await frame.locator('#startBtn').tap();
          await frame.locator('body').evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
          if (await frame.locator('#menuScreen').isVisible()) await frame.locator('#startBtn').tap();
          await frame.locator('#xLook').waitFor({ state: 'visible' });
          for (let count = 0; count < 40; count++) {
            if (await frame.locator('#xJump').isVisible()) break;
            await frame.locator('#xLook').tap({ position: { x: 150, y: 100 } });
          }
          await frame.locator('#cutsceneScreen').waitFor({ state: 'hidden' });
          await frame.locator('#xJump').waitFor({ state: 'visible' });
        } else {
          await frame.getByRole('button', { name: 'Drop in', exact: true }).tap();
          await frame.locator('#jumpBtn').waitFor({ state: 'visible', timeout: 15000 });
        }
        const session = await page.context().newCDPSession(page);
        const gameBounds = await page.locator('#game').boundingBox();
        const stick = heartbox ? await frame.locator('#xStick').boundingBox() : { x: gameBounds.x + 50, y: gameBounds.y + gameBounds.height / 2, width: 80, height: 80 };
        const point = { x: stick.x + stick.width / 2, y: stick.y + stick.height / 2 };
        await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
        await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: point.x + 40, y: point.y - 20 }] });
        const knob = frame.locator(heartbox ? '#xKnob' : '#knob');
        await knob.evaluate(element => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        assert.ok((await knob.evaluate(element => element.style.transform)).includes('translate'));
        await frame.locator('body').evaluate(() => new Promise(resolve => {
          let frames = 20;
          function next() { if (--frames) requestAnimationFrame(next); else resolve(); }
          requestAnimationFrame(next);
        }));
        await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        const lookPoint = { x: gameBounds.x + gameBounds.width * .7, y: gameBounds.y + gameBounds.height * .35 };
        await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [lookPoint] });
        await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: lookPoint.x + 30, y: lookPoint.y + 20 }] });
        await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        for (const selector of heartbox ? ['#xJump', '#xDash', '#xAct'] : ['#jumpBtn', '#dashBtn', '#fireBtn', '#swapBtn', '#abBtn', '#grBtn']) {
          await frame.locator(selector).tap({ timeout: 5000 });
        }
        assert.deepEqual(errors, []);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2));
        const conflicts = await frame.locator('body').evaluate((body, isHeartbox) => {
          const controls = [...body.querySelectorAll(isHeartbox ? '#xJump,#xDash,#xAct,#xPause' : '#touch .tbtn')];
          const panels = [...body.querySelectorAll(isHeartbox ? '#hud,#bossLabel,#bossVitals,#xPotBar,#msg,#wingsBar,#dashBar' : '.bl,#tutBox,#radar,#gadHud')];
          const visible = element => {
            const style = getComputedStyle(element);
            return style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0' && element.getBoundingClientRect().width > 0;
          };
          const failures = [];
          for (const panel of panels.filter(visible)) {
            const bounds = panel.getBoundingClientRect();
            if (bounds.left < -1 || bounds.right > innerWidth + 1) failures.push(panel.id + ' exceeds viewport');
            for (const control of controls.filter(visible)) {
              const target = control.getBoundingClientRect();
              if (bounds.left < target.right && bounds.right > target.left && bounds.top < target.bottom && bounds.bottom > target.top) failures.push(panel.id + ' overlaps ' + control.id);
            }
          }
          return failures;
        }, heartbox);
        assert.deepEqual(conflicts, []);
        await page.screenshot({ path: (process.env.TEMP || '.') + '/' + slug + '-phone-verified-' + width + '.png' });
        await page.close();
        console.log('PASS ' + slug + ' touch launch, movement, look and actions ' + width);
      }
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });