// RankLens analytics core: pure functions over the observation dataset.
// No DOM access here, so every rule can be unit-tested in Node (see tests/).
//
// Core rules
//  * A published rank is an interval [lo, hi]. "=258" -> [258,258] tie; "801-850" -> [801,850].
//  * Exact arithmetic (deltas, volatility) only when both sides are exact (lo === hi).
//  * Otherwise comparisons return an interval and say whether the order can be determined.
//  * Missing observations stay missing: no interpolation, no artificial rank.
//  * Band midpoints are used only to place marks on a chart and to rank-order suggestions.
(function (root) {
  'use strict';

  function parseRank(label) {
    if (label == null) return null;
    var s = String(label).trim();
    if (!s) return null;
    var tie = s.charAt(0) === '=';
    var body = s.replace(/^=/, '').replace(/\+$/, '');
    var m = body.match(/^(\d+)\s*[-–]\s*(\d+)$/);
    if (m) return { label: s, lo: +m[1], hi: +m[2], tie: tie, exact: false };
    if (/^\d+$/.test(body)) return { label: s, lo: +body, hi: +body, tie: tie, exact: true };
    return null;
  }

  function fromObservation(o) {
    if (!o || o.lo == null || o.hi == null) return null;
    return { label: o.label, lo: o.lo, hi: o.hi, tie: !!o.tie, exact: o.lo === o.hi };
  }

  function midpoint(r) { return r ? (r.lo + r.hi) / 2 : null; }

  function makeIndex(data) {
    var byId = {}, obs = {};
    data.institutions.forEach(function (i) { byId[i.id] = i; obs[i.id] = {}; });
    data.observations.forEach(function (o) { if (obs[o.id]) obs[o.id][o.edition] = o; });
    return {
      data: data,
      editions: data.editions.slice(),
      institution: function (id) { return byId[id] || null; },
      observation: function (id, ed) { return (obs[id] || {})[ed] || null; },
      rank: function (id, ed) { return fromObservation((obs[id] || {})[ed]); },
      all: function () { return data.institutions.slice(); },
    };
  }

  // How far is b from a, in places? Positive = b is lower (worse) than a.
  // Returns {lo, hi, exact, order}: order is 'ahead' (a better), 'behind' (a worse), 'overlap', or null.
  function gap(a, b) {
    if (!a || !b) return null;
    var lo = b.lo - a.hi, hi = b.hi - a.lo;
    var exact = a.exact && b.exact;
    var order = lo > 0 ? 'ahead' : hi < 0 ? 'behind' : (exact && lo === 0 ? 'level' : 'overlap');
    return { lo: lo, hi: hi, exact: exact, order: order };
  }

  // Movement from prev edition to cur edition. Positive = improved (moved up).
  function movement(prev, cur) {
    if (!prev || !cur) return null;
    var lo = prev.lo - cur.hi, hi = prev.hi - cur.lo;
    var exact = prev.exact && cur.exact;
    var sameBand = !exact && prev.lo === cur.lo && prev.hi === cur.hi;
    var dir = lo > 0 ? 'up' : hi < 0 ? 'down' : (exact ? 'same' : 'unclear');
    return { lo: lo, hi: hi, exact: exact, dir: dir, sameBand: sameBand };
  }

  function fmtInterval(x) {
    if (!x) return '—';
    var a = Math.abs(x.lo), b = Math.abs(x.hi);
    if (x.exact || x.lo === x.hi) return String(Math.abs(x.lo));
    if (x.lo < 0 && x.hi > 0) return 'between ' + x.lo + ' and +' + x.hi;
    return Math.min(a, b) + '–' + Math.max(a, b);
  }

  function describeMovement(m) {
    if (!m) return 'No comparison available';
    if (m.dir === 'same') return 'No change';
    if (m.sameBand) return 'Same published band; exact change unknown';
    if (m.dir === 'unclear') return 'Change cannot be determined (published bands overlap)';
    var n = fmtInterval(m);
    var places = (m.exact && Math.abs(m.lo) === 1) ? ' place' : ' places';
    return (m.dir === 'up' ? 'Up ' : 'Down ') + n + places + (m.exact ? '' : ' (range-based)');
  }

  // Population standard deviation of exact ranks across editions <= upTo.
  function volatility(index, id, upTo) {
    var vals = [];
    index.editions.forEach(function (ed) {
      if (ed > upTo) return;
      var r = index.rank(id, ed);
      if (r && r.exact) vals.push(r.lo);
    });
    if (vals.length < 2) return { value: null, n: vals.length };
    var mean = vals.reduce(function (s, v) { return s + v; }, 0) / vals.length;
    var v = vals.reduce(function (s, x) { return s + (x - mean) * (x - mean); }, 0) / vals.length;
    return { value: Math.sqrt(v), n: vals.length };
  }

  // Position of focus within the group (focus + peers) for one edition.
  function groupStanding(index, focusId, peerIds, ed) {
    var f = index.rank(focusId, ed);
    var res = { focus: f, ahead: [], behind: [], overlap: [], tied: [], missing: [], rows: [] };
    peerIds.forEach(function (pid) {
      var p = index.rank(pid, ed);
      if (!p || !f) { res.missing.push(pid); res.rows.push({ id: pid, rank: p, gap: null }); return; }
      var g = gap(f, p); // positive => peer is below focus
      res.rows.push({ id: pid, rank: p, gap: g });
      if (g.order === 'ahead') res.behind.push(pid);       // focus ahead of peer -> peer behind
      else if (g.order === 'behind') res.ahead.push(pid);  // peer ahead of focus
      else if (g.order === 'level') res.tied.push(pid);    // same exact rank (published tie)
      else res.overlap.push(pid);
    });
    // Best possible / worst possible position of focus in group (1 = top).
    if (f) {
      res.bestPos = 1 + res.ahead.length;
      res.worstPos = 1 + res.ahead.length + res.overlap.length + res.tied.length;
      res.size = 1 + peerIds.length - res.missing.length;
    }
    return res;
  }

  // Strategic target: rank number to reach (or beat) by a target edition.
  function targetStatus(cur, target, curEdition, targetEdition, hist) {
    if (!cur || !target) return null;
    var t = { lo: target, hi: target, exact: true };
    var remaining = { lo: cur.lo - target, hi: cur.hi - target }; // places still to climb
    var state;
    if (cur.hi <= target) state = 'met';
    else if (cur.lo <= target) state = 'overlap';
    else state = 'open';
    var years = targetEdition - curEdition;
    var out = { state: state, remaining: remaining, years: years, target: t };
    if (state === 'open' && years > 0) {
      out.paceNeeded = { lo: remaining.lo / years, hi: remaining.hi / years };
    }
    if (hist && hist.n) out.historicPace = hist;
    return out;
  }

  // Trend of exact ranks up to an edition: least-squares slope over ALL exact points,
  // expressed as places gained per edition (positive = improving).
  function historicPace(index, id, upTo) {
    var pts = [];
    index.editions.forEach(function (ed) {
      if (ed > upTo) return;
      var r = index.rank(id, ed);
      if (r && r.exact) pts.push({ ed: ed, r: r.lo });
    });
    if (pts.length < 2) return { n: pts.length, perYear: null };
    var n = pts.length, mx = 0, my = 0;
    pts.forEach(function (p) { mx += p.ed / n; my += p.r / n; });
    var sxy = 0, sxx = 0;
    pts.forEach(function (p) { sxy += (p.ed - mx) * (p.r - my); sxx += (p.ed - mx) * (p.ed - mx); });
    return { n: n, perYear: -sxy / sxx, from: pts[0].ed, to: pts[n - 1].ed, method: 'least-squares slope of exact ranks' };
  }

  // Compare a published value with an internal one.
  // Ranks: interval logic. Numbers: equal, within tolerance (default ±1%), or differs with % gap.
  function reconcile(param, pub, internal, tol) {
    tol = tol == null ? 0.01 : tol;
    var res = { status: 'Not entered', kind: 'muted', pct: null };
    if (internal == null || String(internal).trim() === '') return res;
    if (pub == null || String(pub).trim() === '') return { status: 'No published value', kind: 'band', pct: null };
    if (/^QS rank/.test(param)) {
      var a = parseRank(pub), b = parseRank(internal);
      if (!b) return { status: 'Not a rank', kind: 'behind', pct: null };
      if (a.lo === b.lo && a.hi === b.hi) return { status: 'Matches', kind: 'ahead', pct: 0 };
      return gap(a, b).order === 'overlap' ? { status: 'Within published band', kind: 'tie', pct: null } : { status: 'Differs', kind: 'behind', pct: null };
    }
    var n1 = parseFloat(String(pub).replace(/[,%\s]/g, '')), n2 = parseFloat(String(internal).replace(/[,%\s]/g, ''));
    if (!isNaN(n1) && !isNaN(n2)) {
      if (n1 === n2) return { status: 'Matches', kind: 'ahead', pct: 0 };
      var pct = n1 === 0 ? null : (n2 - n1) / n1;
      if (pct != null && Math.abs(pct) <= tol) return { status: 'Within ±' + Math.round(tol * 100) + '% tolerance', kind: 'tie', pct: pct };
      return { status: 'Differs ' + (pct == null ? '' : (pct > 0 ? '+' : '') + (pct * 100).toFixed(1) + '%'), kind: 'behind', pct: pct };
    }
    return String(pub).trim().toLowerCase() === String(internal).trim().toLowerCase() ? { status: 'Matches', kind: 'ahead', pct: 0 } : { status: 'Differs', kind: 'behind', pct: null };
  }

  function csvEscape(v) {
    if (v == null) return '';
    var s = String(v);
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function toCsv(rows) {
    return rows.map(function (r) { return r.map(csvEscape).join(','); }).join('\r\n') + '\r\n';
  }

  // Peer group history through the selected edition.
  function exportRows(index, focusId, peerIds, upTo) {
    var head = ['institution_id', 'institution', 'country', 'group_role', 'edition', 'published_rank', 'lower_bound', 'upper_bound', 'tie', 'exact', 'source_url', 'retrieved_date'];
    var rows = [head];
    [focusId].concat(peerIds).forEach(function (id, i) {
      var inst = index.institution(id);
      index.editions.forEach(function (ed) {
        if (ed > upTo) return;
        var o = index.observation(id, ed);
        rows.push([id, inst.name, inst.country, i === 0 ? 'focus' : 'peer', ed,
          o ? o.label : '', o ? o.lo : '', o ? o.hi : '', o ? o.tie : '', o ? o.lo === o.hi : '',
          o ? o.sourceUrl : inst.sourceUrl, o ? o.retrieved : '']);
      });
    });
    return rows;
  }

  // Minimal RFC-4180 parser (quoted fields, escaped quotes, CRLF).
  function parseCsv(text) {
    var rows = [], row = [], f = '', q = false;
    text = String(text).replace(/^﻿/, '');
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; }
        else f += c;
      } else if (c === '"') q = true;
      else if (c === ',') { row.push(f); f = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(f); rows.push(row); row = []; f = '';
      } else f += c;
    }
    if (f !== '' || row.length) { row.push(f); rows.push(row); }
    return rows.filter(function (r) { return !(r.length === 1 && r[0].trim() === ''); });
  }

  var API = {
    parseRank: parseRank, fromObservation: fromObservation, midpoint: midpoint, makeIndex: makeIndex,
    gap: gap, movement: movement, fmtInterval: fmtInterval, describeMovement: describeMovement,
    volatility: volatility, groupStanding: groupStanding, reconcile: reconcile, targetStatus: targetStatus, historicPace: historicPace,
    toCsv: toCsv, parseCsv: parseCsv, exportRows: exportRows,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.RL = API;
})(typeof window !== 'undefined' ? window : globalThis);
