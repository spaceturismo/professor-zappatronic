const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const vm = require('node:vm');
const http = require('node:http');
const { installProbes, drainProbes, waitReady, exercise } = require('./browser-probes.cjs');

const root = path.resolve(__dirname, '..');
const excluded = /^(?:\.git|node_modules|diagnostics-output|backups|\.env(?:\..*)?|.*\.(?:pem|key|pfx))$/i;
const hash = data => crypto.createHash('sha256').update(data).digest('hex');
const inside = (parent, child) => child.startsWith(parent + path.sep);

function files(directory, prefix = '') {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    if (excluded.test(entry.name) || entry.isSymbolicLink()) return [];
    const relative = prefix + entry.name;
    return entry.isDirectory() ? files(path.join(directory, entry.name), relative + '/') : [relative];
  });
}

function resolveFile(directory, relative) {
  if (typeof relative !== 'string' || !relative || relative.includes('\\') || path.isAbsolute(relative) || /^[a-z]:/i.test(relative)) throw new Error('Invalid relative file path');
  const resolved = path.resolve(directory, relative);
  if (!inside(path.resolve(directory), resolved)) throw new Error('File path escapes root');
  return resolved;
}

function analyze(directory) {
  const issues = [];
  const inventory = files(directory).map(file => ({ file, bytes: fs.statSync(resolveFile(directory, file)).size }));
  for (const entry of inventory.filter(entry => /\.(?:js|cjs)$/.test(entry.file))) {
    try { new vm.Script(fs.readFileSync(resolveFile(directory, entry.file), 'utf8'), { filename: entry.file }); }
    catch (error) { issues.push({ file: entry.file, kind: 'syntax', message: error.message }); }
  }
  let catalog;
  try {
    catalog = JSON.parse(fs.readFileSync(path.join(directory, 'catalog.json'), 'utf8'));
    const slugs = new Set();
    for (const item of [...catalog.games, ...catalog.apps]) {
      if (!item.slug || slugs.has(item.slug)) issues.push({ kind: 'catalog', message: 'Missing or duplicate slug: ' + item.slug });
      slugs.add(item.slug);
      for (const field of ['url', 'image']) {
        if (!item[field]) { issues.push({ kind: 'catalog', message: item.slug + ': missing ' + field }); continue; }
        try {
          const url = new URL(item[field]);
          if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Unsupported URL protocol');
          if (url.hostname !== 'zappatronic.com') continue;
          let target = resolveFile(directory, decodeURIComponent(url.pathname).replace(/^\//, ''));
          if (fs.existsSync(target) && fs.statSync(target).isDirectory()) target = path.join(target, 'index.html');
          if (!fs.existsSync(target)) issues.push({ kind: 'missing-file', message: item.slug + ': ' + url.pathname });
        } catch (error) { issues.push({ kind: 'catalog', message: item.slug + ': ' + error.message }); }
      }
    }
  } catch (error) { issues.push({ kind: 'catalog', message: error.message }); }
  return { kind: 'analysis', files: inventory.length, bytes: inventory.reduce((total, entry) => total + entry.bytes, 0), largestFiles: inventory.sort((first, second) => second.bytes - first.bytes).slice(0, 10), issues };
}

function backup(directory, destination) {
  directory = path.resolve(directory);
  destination = path.resolve(destination);
  if (destination === directory || inside(directory, destination)) throw new Error('Backups must be outside the source tree');
  fs.mkdirSync(destination, { recursive: false });
  const entries = [];
  try {
    for (const file of files(directory)) {
      const data = fs.readFileSync(resolveFile(directory, file));
      const target = resolveFile(path.join(destination, 'files'), file);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, data, { flag: 'wx' });
      entries.push({ file, bytes: data.length, sha256: hash(data) });
    }
    const manifest = { version: 1, created: new Date().toISOString(), entries };
    fs.writeFileSync(path.join(destination, 'manifest.json'), JSON.stringify(manifest, null, 2), { flag: 'wx' });
    fs.writeFileSync(path.join(destination, 'manifest.sha256'), hash(fs.readFileSync(path.join(destination, 'manifest.json'))), { flag: 'wx' });
    return { kind: 'backup', destination, files: entries.length, ...verify(destination) };
  } catch (error) {
    error.message += ' (incomplete snapshot: ' + destination + ')';
    throw error;
  }
}

function verify(destination) {
  const manifestData = fs.readFileSync(path.join(destination, 'manifest.json'));
  if (hash(manifestData) !== fs.readFileSync(path.join(destination, 'manifest.sha256'), 'utf8').trim()) throw new Error('Manifest checksum mismatch');
  const manifest = JSON.parse(manifestData);
  if (manifest.version !== 1 || !Array.isArray(manifest.entries)) throw new Error('Invalid backup manifest');
  const issues = [];
  const seen = new Set();
  for (const entry of manifest.entries) {
    const target = resolveFile(path.join(destination, 'files'), entry.file);
    if (seen.has(entry.file)) throw new Error('Duplicate backup path');
    seen.add(entry.file);
    if (!fs.existsSync(target) || fs.lstatSync(target).isSymbolicLink() || !fs.lstatSync(target).isFile()) { issues.push({ file: entry.file, message: 'Missing or invalid backup file' }); continue; }
    const real = fs.realpathSync(target);
    if (!inside(fs.realpathSync(path.join(destination, 'files')), real)) throw new Error('Backup symlink escapes root');
    const data = fs.readFileSync(target);
    if (data.length !== entry.bytes || hash(data) !== entry.sha256) issues.push({ file: entry.file, message: 'Checksum mismatch' });
  }
  return { issues, verifiedFiles: manifest.entries.length - issues.length };
}

function restore(snapshot, destination) {
  const result = verify(snapshot);
  if (result.issues.length) throw new Error('Backup verification failed; restore refused');
  if (fs.existsSync(destination)) throw new Error('Restore destination must not exist');
  fs.mkdirSync(destination, { recursive: true });
  const manifest = JSON.parse(fs.readFileSync(path.join(snapshot, 'manifest.json'), 'utf8'));
  for (const entry of manifest.entries) {
    const target = resolveFile(destination, entry.file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(resolveFile(path.join(snapshot, 'files'), entry.file), target, fs.constants.COPYFILE_EXCL);
  }
  return { kind: 'restore', destination, files: manifest.entries.length, issues: [] };
}

function collectErrors(page, origin, issues) {
  const safeUrl = value => { const url = new URL(value); return url.origin + url.pathname; };
  page.on('pageerror', error => issues.push({ kind: 'runtime', message: error.message }));
  page.on('crash', () => issues.push({ kind: 'crash', message: 'Browser page crashed' }));
  page.on('console', message => { if (message.type() === 'error') issues.push({ kind: 'console', message: message.text() }); });
  page.on('requestfailed', request => {
    if (new URL(request.url()).origin === origin) issues.push({ kind: 'request', url: safeUrl(request.url()), message: request.failure()?.errorText });
  });
  page.on('response', response => {
    if (new URL(response.url()).origin === origin && response.status() >= 400) issues.push({ kind: 'http', url: safeUrl(response.url()), status: response.status() });
  });
}

function bounded(value, fallback, maximum) {
  const number = Number(value === undefined ? fallback : value);
  if (!Number.isInteger(number) || number < 1 || number > maximum) throw new Error('Expected integer from 1 to ' + maximum);
  return number;
}

async function stress(directory, options = {}) {
  const rounds = bounded(options.rounds, 2, 10);
  const workers = bounded(options.workers, 2, 4);
  const cycles = bounded(options.cycles, 2, 10);
  const catalog = JSON.parse(fs.readFileSync(path.join(directory, 'catalog.json'), 'utf8'));
  const targets = ['/', '/catalog.html', '/player.html?game=heartbox-dodge-3d-expanded'];
  if (options.slugs) for (const slug of options.slugs.split(',')) {
    const item = [...catalog.games, ...catalog.apps].find(item => item.slug === slug);
    if (!item) throw new Error('Unknown catalog slug: ' + slug);
    const url = new URL(item.url);
    if (url.hostname !== 'zappatronic.com') throw new Error('Stress targets must be local');
    targets.push(url.pathname);
  }
  if (targets.length * rounds > 200) throw new Error('Stress job limit is 200');
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
  const server = http.createServer((request, response) => {
    try {
      const relative = decodeURIComponent(new URL(request.url, 'http://localhost').pathname).replace(/^\//, '') || 'index.html';
      if (relative.split('/').some(part => excluded.test(part))) { response.writeHead(403).end(); return; }
      let file = resolveFile(directory, relative);
      if (!fs.existsSync(file)) { response.writeHead(404).end(); return; }
      if (fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
      if (!fs.existsSync(file)) { response.writeHead(404).end(); return; }
      if (!inside(fs.realpathSync(directory), fs.realpathSync(file))) { response.writeHead(403).end(); return; }
      response.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream');
      const stream = fs.createReadStream(file);
      stream.on('error', () => response.destroy());
      stream.pipe(response);
    } catch { response.writeHead(400).end(); }
  });
  let browser;
  const results = [];
  try {
    await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
    const origin = 'http://127.0.0.1:' + server.address().port;
    const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
    browser = await chromium.launch({ channel: 'chrome', headless: true });
    const jobs = Array.from({ length: rounds }, (_, round) => targets.map(target => ({ round: round + 1, target }))).flat();
    let cursor = 0;
    await Promise.all(Array.from({ length: workers }, async () => {
      while (cursor < jobs.length) {
        const job = jobs[cursor++];
        console.error('Stress start: round ' + job.round + ' ' + job.target);
        const context = await browser.newContext({ viewport: { width: job.round % 2 ? 390 : 1280, height: 844 } });
        await context.addInitScript(installProbes);
        const page = await context.newPage();
        const issues = [];
        const samples = [];
        collectErrors(page, origin, issues);
        await page.route('**/*', route => {
          const url = new URL(route.request().url());
          if (url.hostname.includes('tiktok.com')) return route.fulfill({ status: 204, body: '' });
          return route.continue();
        });
        await page.route('**/intro.js', route => route.fulfill({ contentType: 'text/javascript', body: '' }));
        const started = performance.now();
        try {
          const response = await page.goto(origin + job.target, { waitUntil: 'load', timeout: 60000 });
          if (!response || response.status() !== 200) issues.push({ kind: 'navigation', message: 'Expected HTTP 200' });
          await waitReady(page, job.target);
          for (let cycle = 1; cycle <= cycles; cycle++) {
            await exercise(page, job.target, cycle);
            samples.push({ cycle, phase: 'before-reload', frames: await drainProbes(page, issues) });
            const reloaded = await page.reload({ waitUntil: 'load', timeout: 60000 });
            if (!reloaded || reloaded.status() !== 200) issues.push({ kind: 'navigation', message: 'Reload expected HTTP 200' });
            await waitReady(page, job.target);
            await exercise(page, job.target, cycle);
            samples.push({ cycle, phase: 'after-reload', frames: await drainProbes(page, issues) });
          }
        } catch (error) { issues.push({ kind: 'check', message: error.message }); }
        finally {
          try { samples.push({ phase: 'final', frames: await drainProbes(page, issues) }); }
          catch (error) { issues.push({ kind: 'probe', message: error.message }); }
          await context.close();
        }
        results.push({ ...job, durationMs: Math.round(performance.now() - started), samples, issues });
        console.error('Stress complete: round ' + job.round + ' ' + job.target + ', issues=' + issues.length);
      }
    }));
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
  return { kind: 'stress', rounds, workers, cycles, results, issues: results.flatMap(result => result.issues.map(issue => ({ target: result.target, round: result.round, ...issue }))) };
}

async function main() {
  const [command, ...args] = process.argv.slice(2);
  const option = name => { const index = args.indexOf('--' + name); return index < 0 ? undefined : args[index + 1]; };
  const output = path.resolve(option('output') || path.join(os.tmpdir(), 'zappatronic-diagnostics'));
  fs.mkdirSync(output, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  let result;
  if (command === 'analyze') result = analyze(root);
  else if (command === 'stress') result = await stress(root, { rounds: option('rounds'), workers: option('workers'), cycles: option('cycles'), slugs: option('slugs') });
  else if (command === 'backup') result = backup(root, path.join(output, 'backup-' + stamp));
  else if (command === 'verify' && option('snapshot')) result = verify(path.resolve(option('snapshot')));
  else if (command === 'restore' && option('snapshot') && option('to')) result = restore(path.resolve(option('snapshot')), path.resolve(option('to')));
  else throw new Error('Use analyze, stress, backup, verify --snapshot PATH, or restore --snapshot PATH --to NEW_DIRECTORY');
  const report = path.join(output, command + '-' + stamp + '.json');
  fs.writeFileSync(report, JSON.stringify({ created: new Date().toISOString(), ...result }, null, 2));
  console.log(JSON.stringify({ command, report, issues: result.issues.length, files: result.files, jobs: result.results?.length, snapshot: result.destination }, null, 2));
  if (result.issues.length) process.exitCode = 1;
}

module.exports = { analyze, backup, verify, restore, collectErrors, bounded, resolveFile, stress };
if (require.main === module) main().catch(error => { console.error(error.message); process.exitCode = 1; });