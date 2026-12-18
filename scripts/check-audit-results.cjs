const assert = require('node:assert/strict');
const failures = require('./audit-results.cjs');
const good = { status: 200, errors: [], failed: [], initial: { overflow: false } };
assert.deepEqual(failures([good]), []);
for (const change of [{ status: 404 }, { checkError: 'Launch timed out' }, { errors: ['Runtime error'] }, { failed: ['missing.js'] }, ...['initial', 'started', 'editor', 'duel'].map(name => ({ [name]: { overflow: true } }))]) {
  assert.equal(failures([{ ...good, ...change }]).length, 1);
}
console.log('PASS audit detects HTTP, launch, runtime, script and all screen-overflow failures');