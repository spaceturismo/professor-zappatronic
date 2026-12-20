const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { EventEmitter } = require('node:events');
const { analyze, backup, verify, restore, collectErrors, bounded, resolveFile } = require('./diagnostics.cjs');

test('analysis detects syntax, duplicate slugs and missing catalog files', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'zap-analysis-'));
  try {
    fs.writeFileSync(path.join(directory, 'broken.js'), 'const broken = ;');
    const item = { slug: 'duplicate', url: 'https://zappatronic.com/missing/', image: 'https://zappatronic.com/missing.jpg' };
    fs.writeFileSync(path.join(directory, 'catalog.json'), JSON.stringify({ games: [item, item], apps: [] }));
    const kinds = analyze(directory).issues.map(issue => issue.kind);
    assert.ok(kinds.includes('syntax'));
    assert.ok(kinds.includes('catalog'));
    assert.ok(kinds.includes('missing-file'));
  } finally { fs.rmSync(directory, { recursive: true, force: true }); }
});

test('backup round trip, exclusions, corruption and overwrite protection', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'zap-backup-'));
  try {
    const source = path.join(directory, 'source');
    fs.mkdirSync(source);
    fs.writeFileSync(path.join(source, 'index.html'), '<h1>Test</h1>');
    fs.writeFileSync(path.join(source, '.env'), 'SECRET=excluded');
    const snapshot = path.join(directory, 'snapshot');
    assert.throws(() => backup(source, path.join(source, 'backup')), /outside/);
    assert.equal(backup(source, snapshot).verifiedFiles, 1);
    assert.throws(() => backup(source, snapshot), /EEXIST/);
    const destination = path.join(directory, 'restored');
    restore(snapshot, destination);
    assert.equal(fs.readFileSync(path.join(destination, 'index.html'), 'utf8'), '<h1>Test</h1>');
    assert.equal(fs.existsSync(path.join(destination, '.env')), false);
    assert.throws(() => restore(snapshot, destination), /must not exist/);
    fs.writeFileSync(path.join(snapshot, 'files', 'index.html'), 'tampered');
    assert.equal(verify(snapshot).issues.length, 1);
    assert.throws(() => restore(snapshot, path.join(directory, 'blocked')), /verification failed/);
    fs.appendFileSync(path.join(snapshot, 'manifest.json'), ' ');
    assert.throws(() => verify(snapshot), /Manifest checksum/);
  } finally { fs.rmSync(directory, { recursive: true, force: true }); }
});

test('path escapes and excessive stress settings are rejected', () => {
  assert.throws(() => resolveFile(os.tmpdir(), '../outside'), /escapes/);
  assert.throws(() => resolveFile(os.tmpdir(), 'C:/outside'), /Invalid/);
  assert.throws(() => bounded('100', 2, 4));
  assert.throws(() => bounded('NaN', 2, 4));
  assert.equal(bounded(undefined, 2, 4), 2);
});

test('error catcher records runtime, crash, console, HTTP and failed requests', () => {
  const page = new EventEmitter();
  const issues = [];
  collectErrors(page, 'http://localhost', issues);
  page.emit('pageerror', new Error('fixture failure'));
  page.emit('crash');
  page.emit('console', { type: () => 'error', text: () => 'console failure' });
  page.emit('response', { url: () => 'http://localhost/missing?secret=hidden', status: () => 404 });
  page.emit('requestfailed', { url: () => 'http://localhost/script.js', failure: () => ({ errorText: 'failed' }) });
  page.emit('response', { url: () => 'https://external.test/missing', status: () => 404 });
  assert.deepEqual(issues.map(issue => issue.kind), ['runtime', 'crash', 'console', 'http', 'request']);
  assert.equal(issues[3].url, 'http://localhost/missing');
});