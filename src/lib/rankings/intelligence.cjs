// RankLens explainable intelligence: Peer Finder, data-quality scorecard,
// missing-data register and the leadership brief. Pure functions; depends on analytics.cjs.
(function (root) {
  'use strict';
  var RL = (typeof module !== 'undefined' && module.exports) ? require('./analytics.cjs') : root.RL;

  var CRITERIA = [
    { key: 'rank', label: 'Ranking proximity', weight: 45, explain: 'max(0, 1 − |ln(rank A ÷ rank B)| ÷ ln 4), band midpoints, selected edition. Relative distance: 250 vs 300 is close, 5 vs 30 is far.' },
    { key: 'size', label: 'Size similarity', weight: 25, explain: 'average of (smaller ÷ larger) for total students and for faculty staff, using whichever is available' },
    { key: 'ownership', label: 'Same ownership type', weight: 15, explain: '1 if the QS ownership type matches, else 0' },
    { key: 'region', label: 'Region', weight: 15, explain: '1 same region, 0.5 neighbouring region, else 0' },
  ];

  // Neighbouring regions score 0.5 in the Peer Finder.
  var NEAR = { 'GCC|Middle East & North Africa': 1, 'Middle East & North Africa|Türkiye & Central Asia': 1, 'Europe|Türkiye & Central Asia': 1 };
  function regionScore(a, b) { if (a === b) return 1; return (NEAR[a + '|' + b] || NEAR[b + '|' + a]) ? 0.5 : 0; }
  function ratio(x, y) { return (x && y) ? Math.min(x, y) / Math.max(x, y) : null; }

  function signals(index, focus, cand, ed) {
    var s = {};
    var a = index.rank(focus.id, ed), b = index.rank(cand.id, ed);
    s.rank = (a && b) ? Math.max(0, 1 - Math.abs(Math.log(RL.midpoint(a) / RL.midpoint(b))) / Math.log(4)) : null;
    var sz = [ratio(focus.profile.total_students, cand.profile.total_students), ratio(focus.profile.faculty_staff, cand.profile.faculty_staff)].filter(function (v) { return v != null; });
    s.size = sz.length ? sz.reduce(function (t, v) { return t + v; }, 0) / sz.length : null;
    var o1 = focus.profile.ownership_type, o2 = cand.profile.ownership_type;
    s.ownership = (o1 && o2) ? (o1 === o2 ? 1 : 0) : null;
    s.region = regionScore(focus.region, cand.region);
    return s;
  }

  // enabled: {rank:true,...}. Score uses only available, enabled signals;
  // coverage = available weight / enabled weight, reported next to the score.
  // weights (optional): {rank, size, ownership, region} overrides the defaults (calibration).
  function suggestPeers(index, focusId, ed, enabled, exclude, limit, weights) {
    var focus = index.institution(focusId);
    var en = CRITERIA.filter(function (c) { return enabled[c.key]; }).map(function (c) {
      var w = weights && weights[c.key] != null ? Number(weights[c.key]) : c.weight;
      return { key: c.key, label: c.label, weight: w > 0 ? w : 0 };
    }).filter(function (c) { return c.weight > 0; });
    var enabledW = en.reduce(function (t, c) { return t + c.weight; }, 0);
    if (!enabledW) return [];
    var out = index.all().filter(function (i) { return i.id !== focusId && exclude.indexOf(i.id) < 0; }).map(function (cand) {
      var s = signals(index, focus, cand, ed), num = 0, den = 0, parts = [];
      en.forEach(function (c) {
        var v = s[c.key];
        parts.push({ key: c.key, label: c.label, weight: c.weight, value: v, points: v == null ? null : v * c.weight });
        if (v != null) { num += v * c.weight; den += c.weight; }
      });
      return { id: cand.id, score: den ? num / den : 0, coverage: den / enabledW, parts: parts };
    });
    out.sort(function (a, b) { return b.score - a.score || b.coverage - a.coverage; });
    return out.slice(0, limit || 6);
  }

  // Latest published QS WUR methodology (checked 30 Nov 2026). Weights can change by edition.
  var QS_INDICATORS = [
    { key: 'ar', name: 'Academic Reputation', weight: 30, lens: 'Research' },
    { key: 'er', name: 'Employer Reputation', weight: 15, lens: 'Employability' },
    { key: 'fsr', name: 'Faculty Student Ratio', weight: 10, lens: 'Learning experience' },
    { key: 'cpf', name: 'Citations per Faculty', weight: 20, lens: 'Research' },
    { key: 'ifr', name: 'International Faculty Ratio', weight: 5, lens: 'Global engagement' },
    { key: 'isr', name: 'International Student Ratio', weight: 5, lens: 'Global engagement' },
    { key: 'irn', name: 'International Research Network', weight: 5, lens: 'Global engagement' },
    { key: 'eo', name: 'Employment Outcomes', weight: 5, lens: 'Employability' },
    { key: 'sus', name: 'Sustainability', weight: 5, lens: 'Sustainability' },
    { key: 'isd', name: 'International Student Diversity', weight: 0, lens: 'Global engagement' },
  ];

  var PROFILE_FIELDS = [
    { key: 'total_students', label: 'Total students' },
    { key: 'international_students', label: 'International students' },
    { key: 'faculty_staff', label: 'Faculty staff' },
    { key: 'international_staff_percent', label: 'International staff %' },
    { key: 'ownership_type', label: 'Ownership type' },
  ];

  // Availability across nine expected core fields: four annual ranks + five profile fields.
  function quality(index, id, issues) {
    var inst = index.institution(id), have = 0, missing = [];
    index.editions.forEach(function (ed) {
      if (index.observation(id, ed)) have++; else missing.push({ param: 'QS rank ' + ed, edition: ed });
    });
    PROFILE_FIELDS.forEach(function (f) {
      if (inst.profile[f.key] != null) have++; else missing.push({ param: f.label, edition: null });
    });
    var total = index.editions.length + PROFILE_FIELDS.length;
    var bands = index.editions.filter(function (ed) { var r = index.rank(id, ed); return r && !r.exact; }).length;
    var open = (issues || []).filter(function (x) { return x.institution === id && x.status !== 'Resolved' && x.status !== 'Rejected'; }).length;
    return { have: have, total: total, score: have / total, missing: missing, bands: bands, openIssues: open,
      source: inst.sourceUrl, retrieved: inst.profileRetrieved, reportingPeriod: inst.reportingPeriod };
  }

  // Register: missing core fields (all institutions) + indicator scores (not in the curated dataset).
  function missingRegister(index) {
    var rows = [];
    index.all().forEach(function (inst) {
      quality(index, inst.id, []).missing.forEach(function (m) {
        rows.push({ institution: inst.id, category: 'Core field', parameter: m.param, edition: m.edition,
          status: 'Missing at source', note: 'Not shown on the QS profile on retrieval date' });
      });
      index.editions.forEach(function (ed) {
        rows.push({ institution: inst.id, category: 'Indicator scores', parameter: 'QS indicator scores ' + ed, edition: ed,
          status: 'Not in dataset', note: 'Requires licensed QS data; not transcribed in this prototype' });
      });
    });
    return rows;
  }

  // Leadership brief: plain statements, each traceable to a rule.
  function brief(index, focusId, peerIds, ed, target) {
    var inst = index.institution(focusId), eds = index.editions.filter(function (e) { return e <= ed; });
    var cur = index.rank(focusId, ed), prev = eds.length > 1 ? index.rank(focusId, eds[eds.length - 2]) : null;
    var first = index.rank(focusId, eds[0]);
    var out = { headline: '', points: [], questions: [], caveats: [] };
    if (!cur) { out.headline = inst.name + ' has no published QS rank in ' + ed + ' in this dataset.'; return out; }
    out.headline = inst.name + ' is ranked ' + cur.label + ' in the QS World University Rankings ' + ed + '.';
    if (prev) out.points.push('Since ' + eds[eds.length - 2] + ': ' + RL.describeMovement(RL.movement(prev, cur)).toLowerCase() + '.');
    if (first && eds.length > 2) out.points.push('Since ' + eds[0] + ' (' + first.label + '): ' + RL.describeMovement(RL.movement(first, cur)).toLowerCase() + '.');
    var st = RL.groupStanding(index, focusId, peerIds, ed);
    if (peerIds.length) {
      var pos = st.bestPos === st.worstPos ? String(st.bestPos) : st.bestPos + '–' + st.worstPos;
      out.points.push('Position in the selected peer group of ' + st.size + ': ' + pos + '. ' +
        st.ahead.length + ' peer(s) clearly ahead, ' + st.behind.length + ' clearly behind' +
        (st.tied.length ? ', ' + st.tied.length + ' tied' : '') + (st.overlap.length ? ', ' + st.overlap.length + ' not separable because of published bands' : '') + '.');
      var nearestAhead = null;
      st.rows.forEach(function (r) {
        if (r.gap && r.gap.order === 'behind' && (!nearestAhead || r.gap.hi > nearestAhead.gap.hi)) nearestAhead = r;
      });
      if (nearestAhead) out.points.push('Nearest peer ahead: ' + index.institution(nearestAhead.id).name + ' (' + nearestAhead.rank.label + '), ' + RL.fmtInterval(nearestAhead.gap) + ' places ahead.');
      // Peers that moved more than the focus over the period.
      var fm = first ? RL.movement(first, cur) : null;
      peerIds.forEach(function (pid) {
        var a = index.rank(pid, eds[0]), b = index.rank(pid, ed);
        var pm = RL.movement(a, b);
        if (pm && fm && pm.exact && fm.exact && pm.lo - fm.lo >= 30) {
          out.questions.push('What explains ' + index.institution(pid).name + ' climbing ' + pm.lo + ' places since ' + eds[0] + ', versus ' + fm.lo + ' for ' + inst.short + '?');
        }
      });
    }
    var vol = RL.volatility(index, focusId, ed);
    if (vol.value != null) out.points.push('Volatility across ' + vol.n + ' exact ranks: ±' + vol.value.toFixed(1) + ' places (population SD).');
    if (target) {
      var ts = RL.targetStatus(cur, target.rank, ed, target.edition, RL.historicPace(index, focusId, ed));
      if (ts.state === 'met') out.points.push('Strategic target (top ' + target.rank + ' by ' + target.edition + ') is met.');
      else if (ts.state === 'overlap') out.points.push('Strategic target (top ' + target.rank + ') falls inside the published band; it cannot be confirmed as met.');
      else {
        var need = ts.paceNeeded ? ', about ' + Math.ceil(ts.paceNeeded.lo) + ' places per edition' : '';
        out.points.push('Strategic target: top ' + target.rank + ' by ' + target.edition + '. ' + RL.fmtInterval({ lo: ts.remaining.lo, hi: ts.remaining.hi, exact: cur.exact }) + ' places to go' + need + '.');
        var hp = ts.historicPace;
        if (hp && hp.perYear != null && ts.paceNeeded && hp.perYear < ts.paceNeeded.lo) {
          out.questions.push('The target needs ' + Math.ceil(ts.paceNeeded.lo) + ' places a year; the historic pace is ' + hp.perYear.toFixed(1) + '. Is the target or the plan to be revisited?');
        }
      }
    }
    if (prev && RL.movement(prev, cur).dir === 'down') out.questions.unshift('Which QS indicators drove the decline since ' + eds[eds.length - 2] + '? (Indicator scores are needed to answer this.)');
    if (!cur.exact) out.caveats.push('The ' + ed + ' rank is a published band (' + cur.label + '); differences are reported as ranges.');
    if (cur.tie) out.caveats.push('The ' + ed + ' rank is a tie (' + cur.label + ').');
    out.caveats.push('Overall rank only. QS indicator scores are not in this dataset, so causes of movement cannot be attributed.');
    out.caveats.push('Peer group drawn from a 32-institution sample, not the full ranking.');
    return out;
  }

  var API = { regionScore: regionScore, QS_INDICATORS: QS_INDICATORS, CRITERIA: CRITERIA, PROFILE_FIELDS: PROFILE_FIELDS, signals: signals, suggestPeers: suggestPeers,
    quality: quality, missingRegister: missingRegister, brief: brief };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.RLI = API;
})(typeof window !== 'undefined' ? window : globalThis);
