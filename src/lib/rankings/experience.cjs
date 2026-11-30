const RL = require('./analytics.cjs');
const RLI = require('./intelligence.cjs');
const W = require('../workspace/rules.cjs');
const data = require('../../data/rankings.cjs');
const index = RL.makeIndex(data);

function demoWorkspace() {
  const s = W.blank();
  s.settings = { tolerance: 1, weights: { rank: 45, size: 25, ownership: 15, region: 15 } };
  s.account = W.makeAccount('rep', 'aus');
  s.focus = 'aus';
  s.edition = index.editions.at(-1);
  s.peers.aus = RLI.suggestPeers(
    index,
    'aus',
    s.edition,
    s.criteria,
    [],
    5,
    s.settings.weights,
  ).map((p) => p.id);
  W.setTarget(
    s,
    'aus',
    200,
    2030,
    'Illustrative scenario only. This is not an adopted institutional target.',
  );
  s.targets.aus.demonstration = true;
  s.demo = true;
  return s;
}

// Links contain only public selection IDs, never workspace records or account data.
function comparisonLink(base, focus, peers, edition) {
  if (!index.institution(focus) || !index.editions.includes(edition))
    throw Error('Invalid comparison.');
  if (new URL(base).protocol === 'file:')
    throw Error('Open the web version to share a comparison link.');
  const url = new URL(base);
  if (!['https:', 'http:'].includes(url.protocol)) throw Error('A web address is required.');
  url.search = '';
  url.hash = '';
  url.searchParams.set('university', focus);
  url.searchParams.set('edition', String(edition));
  const ids = [...new Set(peers)].filter((id) => id !== focus && index.institution(id)).slice(0, 5);
  if (ids.length) url.searchParams.set('peers', ids.join(','));
  return url.toString();
}
function parseComparison(value) {
  const url = new URL(value);
  if (!url.searchParams.has('university')) return null;
  const focus = url.searchParams.get('university'),
    edition = Number(url.searchParams.get('edition'));
  const peers = [...new Set((url.searchParams.get('peers') || '').split(',').filter(Boolean))];
  if (
    !index.institution(focus) ||
    !index.editions.includes(edition) ||
    peers.length > 5 ||
    peers.some((id) => id === focus || !index.institution(id))
  ) {
    throw Error(
      'This comparison link is invalid. Choose an institution to start a new comparison.',
    );
  }
  return { focus, edition, peers };
}
function sharedWorkspace(selection) {
  const s = W.blank();
  // Analyst access permits reading a complete public five-peer comparison; no institutional edits.
  s.account = W.makeAccount('analyst', null);
  s.focus = selection.focus;
  s.edition = selection.edition;
  s.peers[selection.focus] = selection.peers.slice();
  s.shared = true;
  return s;
}

function changes(focus, peers, edition) {
  const previous = index.editions.filter((ed) => ed < edition).at(-1);
  if (!previous)
    return { previous: null, points: ['No earlier edition is available for this comparison.'] };
  const current = index.rank(focus, edition),
    before = index.rank(focus, previous);
  const movement = RL.movement(before, current);
  const points = [
    movement
      ? `Since QS ${previous}: ${RL.describeMovement(movement)}.`
      : 'A published rank is missing; change cannot be calculated.',
  ];
  const exact = [focus, ...peers]
    .map((id) => ({ id, movement: RL.movement(index.rank(id, previous), index.rank(id, edition)) }))
    .filter((p) => p.movement?.exact);
  const best = exact.filter((p) => p.movement.lo > 0).sort((a, b) => b.movement.lo - a.movement.lo);
  if (best.length) {
    const winners = best.filter((p) => p.movement.lo === best[0].movement.lo);
    points.push(
      `Largest exact improvement in this group: ${winners.map((p) => index.institution(p.id).short).join(', ')} (${best[0].movement.lo} places).`,
    );
  }
  if (exact.length < peers.length + 1)
    points.push(
      'Published bands or missing ranks prevent exact movement comparisons for part of this group.',
    );
  const comparable = peers
    .map((id) => ({
      id,
      then: RL.gap(before, index.rank(id, previous)),
      now: RL.gap(current, index.rank(id, edition)),
    }))
    .filter((p) => p.then?.exact && p.now?.exact);
  const closed = comparable.filter((p) => p.then.lo < 0 && p.now.lo <= 0 && p.now.lo > p.then.lo);
  const widened = comparable.filter((p) => p.then.lo < 0 && p.now.lo < p.then.lo);
  if (closed.length)
    points.push(
      `The gap narrowed to ${closed.map((p) => index.institution(p.id).short).join(', ')}; these peers remain ahead or tied.`,
    );
  if (widened.length)
    points.push(
      `The gap widened to ${widened.map((p) => index.institution(p.id).short).join(', ')}; these peers remain ahead.`,
    );
  return { previous, points };
}
module.exports = { demoWorkspace, comparisonLink, parseComparison, sharedWorkspace, changes };
