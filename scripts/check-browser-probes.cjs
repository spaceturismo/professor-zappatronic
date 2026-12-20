const test = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const { installProbes, drainProbes } = require('./browser-probes.cjs');
const { collectErrors } = require('./diagnostics.cjs');

test('browser catchers detect real rejection, resource, frame runtime, CSP and WebGL events', async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const context = await browser.newContext();
    await context.addInitScript(installProbes);
    await context.route('http://diagnostics.test/**', route => {
      if (route.request().url().endsWith('/missing.png')) return route.fulfill({ status: 404, body: '' });
      return route.fulfill({ contentType: 'text/html', body: '<!doctype html><img src="/missing.png"><iframe srcdoc="<script>throw new Error(\'frame fixture\')</script>"></iframe><script>Promise.reject(new Error("rejection fixture"))</script>' });
    });
    const page = await context.newPage();
    const issues = [];
    collectErrors(page, 'http://diagnostics.test', issues);
    await page.goto('http://diagnostics.test/', { waitUntil: 'load' });
    await page.waitForFunction(() => globalThis.__zapDiagnostics.issues.some(issue => issue.kind === 'rejection'));
    await page.evaluate(() => {
      dispatchEvent(new SecurityPolicyViolationEvent('securitypolicyviolation', { violatedDirective: 'fixture-policy' }));
      const canvas = document.createElement('canvas');
      document.body.append(canvas);
      canvas.dispatchEvent(new Event('webglcontextlost', { bubbles: true }));
    });
    const samples = await drainProbes(page, issues);
    for (const kind of ['rejection', 'resource', 'runtime', 'http', 'csp', 'webgl-context-lost']) assert.ok(issues.some(issue => issue.kind === kind), 'Missing ' + kind);
    assert.equal(samples.length, 2);
    assert.ok(samples.every(sample => sample.nodes > 0));
    assert.ok(issues.some(issue => issue.message?.includes('frame fixture')));
    const drained = [];
    await drainProbes(page, drained);
    assert.equal(drained.length, 0);
  } finally { await browser.close(); }
});