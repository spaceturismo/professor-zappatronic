function installProbes() {
  const state = { issues: [], longTasks: 0, longTaskMs: 0 };
  globalThis.__zapDiagnostics = state;
  const record = issue => { if (state.issues.length < 200) state.issues.push(issue); };
  addEventListener('unhandledrejection', event => record({ kind: 'rejection', message: String(event.reason?.message || event.reason).slice(0, 2000) }));
  addEventListener('error', event => {
    if (event.target !== globalThis && event.target?.tagName) record({ kind: 'resource', tag: event.target.tagName, message: 'Resource failed to load' });
  }, true);
  addEventListener('securitypolicyviolation', event => record({ kind: 'csp', message: event.violatedDirective }));
  addEventListener('webglcontextlost', () => record({ kind: 'webgl-context-lost', message: 'WebGL context lost' }), true);
  if (PerformanceObserver.supportedEntryTypes.includes('longtask')) {
    new PerformanceObserver(list => {
      for (const entry of list.getEntries()) { state.longTasks++; state.longTaskMs += entry.duration; }
    }).observe({ type: 'longtask', buffered: true });
  }
}

async function drainProbes(page, issues) {
  const samples = [];
  for (const frame of page.frames()) {
    if (frame.isDetached()) continue;
    const sample = await frame.evaluate(() => {
      const state = globalThis.__zapDiagnostics;
      return { url: location.origin + location.pathname, issues: state?.issues.splice(0) || [], nodes: document.getElementsByTagName('*').length, heapBytes: performance.memory?.usedJSHeapSize ?? null, longTasks: state?.longTasks || 0, longTaskMs: Math.round(state?.longTaskMs || 0) };
    });
    issues.push(...sample.issues.map(issue => ({ ...issue, frame: sample.url })));
    delete sample.issues;
    samples.push(sample);
  }
  return samples;
}

async function waitReady(page, target) {
  if (target.startsWith('/player.html')) await page.waitForFunction(() => {
    const content = document.querySelector('iframe')?.contentDocument;
    return content?.URL !== 'about:blank' && content?.readyState === 'complete' && !content.querySelector('meta[http-equiv="refresh" i]');
  }, null, { timeout: 60000 });
  else await page.waitForFunction(() => !document.querySelector('meta[http-equiv="refresh" i]') && document.readyState === 'complete', null, { timeout: 60000 });
}

async function exercise(page, target, cycle) {
  await page.setViewportSize({ width: cycle % 2 ? 390 : 1280, height: 844 });
  if (target.startsWith('/player.html')) {
    await page.locator('#zoom-in').click();
    await page.locator('#pan').click();
    await page.locator('#zoom-reset').click();
    await page.locator('#controller').click();
    await page.locator('#controller').click();
    if (await page.locator('#zoom-reset').innerText() !== '100%' || await page.locator('#controller').getAttribute('aria-pressed') !== 'false' || await page.locator('#pan').getAttribute('aria-pressed') !== 'false') throw new Error('Player controls failed to reset');
  } else {
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await page.evaluate(() => scrollTo(0, 0));
  }
  const layout = await page.evaluate(() => ({ width: innerWidth, documentWidth: document.documentElement.scrollWidth }));
  if (layout.documentWidth > layout.width + 2) throw new Error('Horizontal overflow after interaction: ' + JSON.stringify(layout));
}

module.exports = { installProbes, drainProbes, waitReady, exercise };