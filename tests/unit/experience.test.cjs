const assert = require('node:assert/strict');
const {
  demoWorkspace,
  comparisonLink,
  parseComparison,
  sharedWorkspace,
  changes,
} = require('../../src/lib/rankings/experience.cjs');
const RL = require('../../src/lib/rankings/analytics.cjs'),
  data = require('../../src/data/rankings.cjs');
const before = JSON.stringify(data),
  demo = demoWorkspace();
assert.equal(demo.focus, 'aus');
assert.equal(demo.peers.aus.length, 5);
assert.equal(demo.targets.aus.rank, 200);
assert.equal(demo.targets.aus.demonstration, true);
assert.equal(JSON.stringify(data), before, 'Demo must not change source data');
const fresh = demoWorkspace();
demo.targets.aus.rank = 99;
assert.equal(fresh.targets.aus.rank, 200, 'Reset must produce a fresh scenario');
const link = comparisonLink(
  'https://ranklens.example/?private=secret#old',
  'aus',
  fresh.peers.aus,
  2027,
);
assert.equal(new URL(link).searchParams.has('private'), false);
assert.deepEqual(parseComparison(link), { focus: 'aus', peers: fresh.peers.aus, edition: 2027 });
const shared = sharedWorkspace(parseComparison(link));
assert.equal(shared.account.role, 'analyst');
assert.deepEqual(shared.targets, {});
assert.deepEqual(shared.internal, {});
assert.throws(() => parseComparison('https://ranklens.example/?university=unknown&edition=2027'));
assert.throws(() => parseComparison('https://ranklens.example/?university=aus&edition=2099'));
assert.throws(() =>
  parseComparison('https://ranklens.example/?university=aus&edition=2027&peers=aus'),
);
assert.throws(() => comparisonLink('file:///app/index.html', 'aus', [], 2027));
assert.equal(changes('aus', [], 2024).previous, null);
assert.match(changes('aus', fresh.peers.aus, 2027).points.join(' '), /Up 14 places/);
const idx = RL.makeIndex(data),
  bandId = data.institutions.find((i) => i.name === 'University of Dubai').id;
assert.match(changes(bandId, [], 2025).points.join(' '), /range-based|overlap|band/i);
assert.equal(idx.rank('aus', 2027).label, '=258');
console.log(
  'PASS experience rules: demo isolation/reset, share roundtrip/privacy/validation, exact and range-aware changes.',
);
