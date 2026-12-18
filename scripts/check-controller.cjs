const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.CHECKLIST_BASE || 'http://127.0.0.1:8801';
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => {
      window.testPad = { index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
      Object.defineProperty(navigator, 'getGamepads', { value: () => window.testPad.connected ? [window.testPad] : [] });
    });
    const settle = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    async function press(index) {
      await page.evaluate(index => { testPad.buttons[index] = { pressed: true, value: 1 }; }, index);
      await settle();
      await page.evaluate(index => { testPad.buttons[index] = { pressed: false, value: 0 }; }, index);
      await settle();
    }
    await page.setContent('<button>First</button><input id="check" type="checkbox"><select id="choice"><option value="a">A</option><option value="b">B</option></select>');
    await page.evaluate(() => {
      window.testPad = { index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
      Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [testPad] });
    });
    await page.addScriptTag({ path: require('node:path').join(__dirname, '../controller.js') });
    await page.locator('#check').focus();
    await press(0);
    assert.equal(await page.locator('#check').isChecked(), true);
    await page.locator('#choice').focus();
    await press(0);
    await press(13);
    assert.equal(await page.locator('#choice').inputValue(), 'b');
    await press(0);
    console.log('PASS controller checkbox and select activation');
    if (process.argv.includes('--forms-only')) return;
    await page.route('**/intro.js', route => route.fulfill({ body: '' }));
    await page.route('**/www.tiktok.com/**', route => route.abort());
    await page.goto(base + '/#games', { waitUntil: 'domcontentloaded' });
    await press(13);
    assert.equal(await page.locator('[data-controller-focus]').count(), 1);
    const original = await page.locator('[data-controller-focus]').evaluate(element => element.outerHTML);
    await press(15);
    assert.notEqual(await page.locator('[data-controller-focus]').evaluate(element => element.outerHTML), original);
    console.log('PASS controller homepage navigation');
    await page.goto(base + '/player.html?game=heartbox-dodge-3d-expanded', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.getElementById('game').contentDocument?.readyState === 'complete');
    const frame = page.frameLocator('#game');
    await frame.locator('#startBtn').waitFor();
    await settle();
    await press(8);
    assert.equal(await page.locator('#controller').getAttribute('aria-pressed'), 'true');
    await frame.locator('#startBtn').evaluate(element => element.focus());
    await press(0);
    await frame.locator('#cutsceneScreen').waitFor({ state: 'visible' });
    await frame.locator('body').evaluate(() => {
      window.controllerEvents = [];
      for (const type of ['keydown', 'keyup']) window.addEventListener(type, event => controllerEvents.push([type, event.code]));
    });
    await page.evaluate(() => { testPad.axes[0] = 1; });
    await settle();
    assert.ok(await frame.locator('body').evaluate(() => controllerEvents.some(([type, code]) => type === 'keydown' && code === 'KeyD')));
    await page.evaluate(() => { testPad.connected = false; });
    await settle();
    assert.ok(await frame.locator('body').evaluate(() => controllerEvents.some(([type, code]) => type === 'keyup' && code === 'KeyD')));
    await page.evaluate(() => { testPad.connected = true; testPad.axes[0] = 0; });
    await press(3);
    assert.ok(await frame.locator('body').evaluate(() => controllerEvents.some(([type, code]) => type === 'keydown' && code === 'Enter')));
    await press(8);
    assert.equal(await page.locator('#controller').getAttribute('aria-pressed'), 'false');
    console.log('PASS Heartbox controller menu, mapped keys, dialogue and disconnect release');
    for (const width of [360, 390, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      assert.ok(await page.locator('#toolbar').evaluate(element => element.scrollWidth <= innerWidth));
      await page.screenshot({ path: (process.env.TEMP || '.') + '/controller-player-' + width + '.png' });
    }
    await page.route('**/games/photon-arena/**', route => route.fulfill({ contentType: 'text/html', body: '<div id="menu"><button id="native">Native menu</button></div><script>window.activations=0;document.getElementById("native").onclick=()=>activations++;let previous=false;function poll(){const down=parent.testPad.buttons[0].pressed;if(down&&!previous)document.getElementById("native").click();previous=down;requestAnimationFrame(poll)}requestAnimationFrame(poll)</script>' }));
    await page.goto(base + '/player.html?game=photon-arena');
    await page.frameLocator('#game').locator('#native').waitFor();
    await press(8);
    await press(0);
    assert.equal(await page.frameLocator('#game').locator('body').evaluate(() => activations), 1);
    console.log('PASS native Photon controller activation is not duplicated');
    assert.deepEqual(errors, []);
    console.log('PASS controller player responsive toolbar and runtime errors');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });