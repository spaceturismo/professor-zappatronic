const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const os = require('node:os');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

test('library, profile transfer, filters, media gating and bug clipboard workflows', async () => {
  const root = path.resolve(__dirname, '..');
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
  const server = http.createServer((request, response) => {
    let file = path.resolve(root, '.' + new URL(request.url, 'http://localhost').pathname);
    if (file !== root && !file.startsWith(root + path.sep)) { response.writeHead(403).end(); return; }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!fs.existsSync(file)) { response.writeHead(404).end(); return; }
    response.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream');
    fs.createReadStream(file).pipe(response);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    browser = await chromium.launch({ channel: 'chrome', headless: true });
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, permissions: ['clipboard-read', 'clipboard-write'] });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    let mediaRequests = 0;
    await context.route('**/www.tiktok.com/**', route => { mediaRequests++; return route.fulfill({ contentType: 'text/html', body: '<h1>Media fixture</h1>' }); });
    await context.route('**/intro.js', route => route.fulfill({ contentType: 'text/javascript', body: '' }));
    const base = 'http://127.0.0.1:' + server.address().port;
    await page.goto(base + '/?search=Heartbox&controller=tested#games');
    await page.locator('#game-results').filter({ hasText: '1 game found' }).waitFor();
    assert.equal(await page.locator('#game-search').inputValue(), 'Heartbox');
    assert.equal(mediaRequests, 0);
    await page.getByRole('radio', { name: 'Rate Heartbox Dodge 3D Expanded 4 stars', exact: true }).check();
    await page.getByRole('button', { name: 'Favorite Heartbox Dodge 3D Expanded', exact: true }).click();
    await page.reload();
    assert.equal(await page.getByRole('button', { name: 'Favorite Heartbox Dodge 3D Expanded', exact: true }).getAttribute('aria-pressed'), 'true');
    await page.locator('#game-search').fill('');
    await page.locator('#game-library').selectOption('favorites');
    assert.ok(page.url().includes('collection=favorites'));
    assert.match(await page.locator('#game-results').innerText(), /1 game found/);
    await page.goto(base + '/player.html?game=orb-runner');
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('zappatronic-library-v1') || '{}').recent?.[0]?.slug === 'orb-runner');
    await page.goto(base + '/?collection=recent#games');
    await page.locator('#game-results').filter({ hasText: '1 game found' }).waitFor();
    await page.getByRole('button', { name: 'Manage profiles' }).click();
    const downloadEvent = page.waitForEvent('download');
    await page.locator('#profile-export').click();
    const download = await downloadEvent;
    const exported = JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
    assert.ok(exported.library.favorites.includes('heartbox-dodge-3d-expanded'));
    assert.equal(exported.ratings['heartbox-dodge-3d-expanded'], 4);
    await page.locator('#profile-import').setInputFiles({ name: 'invalid.json', mimeType: 'application/json', buffer: Buffer.from('{"version":99}') });
    await page.locator('#profile-status').filter({ hasText: 'Import failed' }).waitFor();
    await page.locator('#profile-import').setInputFiles({ name: 'profile.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(exported)) });
    await page.waitForFunction(() => document.querySelector('#profile-select').value !== '');
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('zappatronic-profiles-v1')).profiles.length), 1);
    await page.goto(base + '/?collection=favorites#games');
    await page.getByRole('button', { name: 'Favorite Heartbox Dodge 3D Expanded', exact: true }).click();
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('zappatronic-library-v1')).favorites.includes('heartbox-dodge-3d-expanded')), true);
    assert.equal(await page.evaluate(() => window.zappatronicLibrary.state.favorites.length), 0);
    await page.goto(base + '/#feedback');
    await page.locator('#bug-game').selectOption('orb-runner');
    await page.locator('#bug-description').fill('Fixture report');
    await page.locator('#bug-copy').click();
    await page.locator('#bug-status').filter({ hasText: 'Report copied' }).waitFor();
    assert.match(await page.evaluate(() => navigator.clipboard.readText()), /Fixture report/);
    await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: () => Promise.reject(new Error('blocked')) } }));
    await page.locator('#bug-copy').click();
    await page.locator('#bug-copy-fallback').waitFor({ state: 'visible' });
    assert.match(await page.locator('#bug-copy-fallback').inputValue(), /orb-runner/);
    await page.goto(base + '/#music');
    assert.equal(mediaRequests, 0);
    const tracks = await page.locator('#tiktok-beats article').evaluateAll(articles => articles.map(article => ({ title: article.querySelector('h3').textContent, href: article.querySelector('a').href, id: article.querySelector('[data-media]').dataset.media })));
    assert.equal(tracks.length, 8);
    assert.equal(new Set(tracks.map(track => track.id)).size, 8);
    assert.deepEqual(tracks.slice(0, 5).map(track => track.title), ['Larp Hype Empire', 'Larp A Million', 'Larp Tensions', 'Larp for your thoughts', 'Larp-Maniac']);
    for (const track of tracks) assert.equal(track.href, 'https://www.tiktok.com/@dahgoat0001/video/' + track.id);
    assert.equal(await page.locator('a[href*="tiktok.com/@professorzappatronic"]').count(), 0);
    await page.getByRole('button', { name: 'Play Microlarp', exact: true }).click();
    await page.locator('iframe.tiktok-player').waitFor();
    await page.frameLocator('iframe.tiktok-player').getByRole('heading', { name: 'Media fixture' }).waitFor();
    assert.equal(mediaRequests, 1);
    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(base + '/#games');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2), false);
      await page.screenshot({ path: path.join(os.tmpdir(), 'zappatronic-improvements-' + width + '.png') });
    }
    assert.deepEqual(errors, []);
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});