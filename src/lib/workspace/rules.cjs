// RankLens workspace: demo accounts, permissions, plan limits and browser-local
// data workflows (internal values, issues, feature requests, targets).
//
// This is a SIMULATION of an access model. Nothing here is server-side security:
// a pilot would replace it with SSO, tenant isolation and enforced permissions.
(function (root) {
  'use strict';

  var ROLES = {
    // needsHome: the role only makes sense for someone who belongs to an institution.
    rep:        { label: 'Institutional representative', needsHome: true, maxPeers: 5, export: true, verify: true, targets: 'edit', review: false, brief: true, scope: 'home' },
    leadership: { label: 'University leadership', needsHome: true, maxPeers: 5, export: true, verify: false, targets: 'view', review: false, brief: true, scope: 'none' },
    faculty:    { label: 'Faculty member', needsHome: true, maxPeers: 5, export: true, verify: false, targets: 'view', review: false, brief: true, scope: 'none' },
    analyst:    { label: 'Independent analyst', needsHome: false, maxPeers: 5, export: true, verify: false, targets: 'none', review: false, brief: true, scope: 'none' },
    guest:      { label: 'Guest', needsHome: false, maxPeers: 3, export: false, verify: false, targets: 'none', review: false, brief: false, scope: 'none', save: false },
    visitor:    { label: 'Registered visitor', needsHome: false, maxPeers: 3, export: false, verify: false, targets: 'none', review: false, brief: false, scope: 'none', save: true },
    student:    { label: 'Student', needsHome: false, maxPeers: 3, export: false, verify: false, targets: 'none', review: false, brief: false, scope: 'none' },
    admin:      { label: 'Platform administrator', needsHome: false, maxPeers: 5, export: true, verify: true, targets: 'edit', review: true, brief: true, scope: 'all' },
  };

  // Pilot plan limits (one tenant = one institution).
  var PLAN = { name: 'Institutional pilot', exportsPerDay: 20, workspaces: 1 };

  // Demo account = role + (optionally) the institution the person represents (their tenant).
  // Any institution in the dataset can be chosen; nothing is fixed to one university.
  // Independent users (analysts, prospective students) and the platform admin have no tenant.
  // Leadership has named seats so several leaders of one university can take part in a calibration round.
  var SEATS = ['President', 'Provost', 'VP Research', 'Director of Strategy'];
  function makeAccount(roleKey, home, seat) {
    if (!ROLES[roleKey]) throw new Error('Unknown role.');
    if (roleKey === 'admin') home = null;
    if (ROLES[roleKey].needsHome && !home) throw new Error('This role requires the institution you represent.');
    if (seat && SEATS.indexOf(seat) < 0) throw new Error('Unknown leadership seat.');
    if (roleKey !== 'leadership') seat = null;
    return { id: roleKey + ':' + (home || 'independent') + (seat ? ':' + seat.toLowerCase().replace(/\s+/g, '-') : ''), role: roleKey, home: home || null, seat: seat || null,
      name: seat ? 'Demo ' + seat : 'Demo ' + ROLES[roleKey].label.toLowerCase() };
  }

  var ISSUE_STATUSES = ['Open', 'Under review', 'Resolved', 'Rejected'];
  var REQUEST_STATUSES = ['New', 'Under review', 'Planned', 'Declined'];
  var KEY = 'ranklens.workspace.v5';

  function blank() {
    return { account: null, focus: null, edition: null, peers: {}, internal: {}, issues: [], requests: [], targets: {},
      criteria: { rank: true, size: true, ownership: true, region: true }, exports: {}, onboarded: false, seq: 1,
      leads: [], saved: [], rounds: [], instRequests: [], metrics: { guestSessions: 0, guestComparisons: 0, registrations: 0 } };
  }

  function load() {
    try {
      var s = root.localStorage && root.localStorage.getItem(KEY);
      if (s) { var v = JSON.parse(s); var b = blank(); for (var k in b) if (!(k in v)) v[k] = b[k]; return v; }
    } catch (e) { /* storage unavailable: run in memory */ }
    return blank();
  }
  function save(state) { try { root.localStorage && root.localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { } }
  function reset() { try { root.localStorage && root.localStorage.removeItem(KEY); } catch (e) { } return blank(); }

  function account(state) { var a = state.account; return a && typeof a === 'object' && ROLES[a.role] ? a : null; }
  function role(state) { var a = account(state); return a ? ROLES[a.role] : null; }

  // Can this account change data that belongs to an institution?
  function canEditInstitution(state, instId) {
    var a = account(state), r = role(state);
    if (!a || !r) return false;
    if (r.scope === 'all') return true;
    if (r.scope === 'home') return a.home === instId;
    return false;
  }

  function today() { return new Date().toISOString().slice(0, 10); }
  function exportsLeft(state) { return PLAN.exportsPerDay - (state.exports[today()] || 0); }
  function countExport(state) { state.exports[today()] = (state.exports[today()] || 0) + 1; } // call when the file is actually copied or downloaded

  function nextId(state, prefix) { return prefix + '-' + String(state.seq++).padStart(4, '0'); }

  function log(entry, a, text) { entry.history.push({ at: new Date().toISOString(), by: a ? a.name + ' (' + ROLES[a.role].label + ')' : 'system', text: text }); }

  // ---- Internal values (reconciliation) ----
  // Saved next to, never over, the published value.
  function setInternal(state, instId, param, value, period, note) {
    if (!canEditInstitution(state, instId)) throw new Error('Your account cannot record internal values for this institution.');
    state.internal[instId] = state.internal[instId] || {};
    state.internal[instId][param] = { value: String(value).trim(), period: period || '', note: note || '', at: new Date().toISOString(), by: account(state).name };
  }

  // Strict two-column import: header "parameter,value", known parameters only, all-or-nothing.
  function importInternal(state, instId, rows, allowed, period) {
    var errors = [];
    if (!rows.length) errors.push('The file is empty.');
    else if (rows[0].length !== 2 || rows[0][0].trim().toLowerCase() !== 'parameter' || rows[0][1].trim().toLowerCase() !== 'value') {
      errors.push('Line 1 must be exactly: parameter,value');
    }
    var seen = {}, ok = [];
    rows.slice(1).forEach(function (r, i) {
      var ln = i + 2;
      if (r.length !== 2) { errors.push('Line ' + ln + ': expected 2 columns, found ' + r.length + '.'); return; }
      var p = r[0].trim(), v = r[1].trim();
      if (allowed.indexOf(p) < 0) { errors.push('Line ' + ln + ': unknown parameter "' + p + '".'); return; }
      if (!v) { errors.push('Line ' + ln + ': value is empty.'); return; }
      if (seen[p]) { errors.push('Line ' + ln + ': "' + p + '" appears twice.'); return; }
      seen[p] = 1; ok.push([p, v]);
    });
    if (errors.length) return { imported: 0, errors: errors };
    ok.forEach(function (pv) { setInternal(state, instId, pv[0], pv[1], period, 'Imported from CSV'); });
    return { imported: ok.length, errors: [] };
  }

  // ---- Issues ----
  // Lifecycle: Open → Under review → Resolved | Rejected (admin, reason required),
  // or Open → Withdrawn (reporter). Reporter and admin can comment; each side sees unread updates.
  var SEVERITIES = ['Low', 'Medium', 'High'];
  var CLOSED = ['Resolved', 'Rejected', 'Withdrawn'];
  function isOpen(it) { return CLOSED.indexOf(it.status) < 0; }
  function findIssue(state, id) { return state.issues.filter(function (x) { return x.id === id; })[0] || null; }
  function isOwner(state, it) { var a = account(state); return !!a && it.createdId === a.id; }
  function canSee(state, it) {
    var a = account(state), r = role(state);
    return !!a && (r.review || it.createdId === a.id || (it.supporters || []).indexOf(a.id) >= 0);
  }
  function validEmail(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(e || '').trim()); }

  // Same institution + parameter (+ edition when both have one) and still open = duplicate.
  function findDuplicate(state, f) {
    if (!f.parameter) return null;
    return state.issues.filter(function (x) {
      return isOpen(x) && x.institution === f.institution && x.parameter === f.parameter &&
        (!x.edition || !f.edition || String(x.edition) === String(f.edition));
    })[0] || null;
  }

  // Returns {issue, duplicate:boolean}. A duplicate report becomes a +1 (and a comment) on the existing issue.
  function createIssue(state, f) {
    var a = account(state);
    if (!a) throw new Error('Sign in or continue as a guest to report an issue.');
    if (!f.description || f.description.trim().length < 10) throw new Error('Describe the issue in at least 10 characters.');
    if (f.evidence && !/^https?:\/\/\S+$/i.test(f.evidence.trim())) throw new Error('Evidence must be a web address starting with http:// or https://');
    if (a.role === 'guest' && !validEmail(f.contact)) throw new Error('Guests need to leave an email so we can reply.');
    var dup = findDuplicate(state, f);
    if (dup) {
      if (f.category === 'Missing data') throw new Error('An open request already exists for this field (' + dup.id + ').');
      if (dup.createdId !== a.id && (dup.supporters || []).indexOf(a.id) < 0) (dup.supporters = dup.supporters || []).push(a.id);
      addCommentRaw(dup, a, '+1 from a duplicate report: ' + f.description.trim());
      return { issue: dup, duplicate: true };
    }
    var it = { id: nextId(state, 'ISS'), category: f.category, institution: f.institution, edition: f.edition || null,
      parameter: f.parameter || '', published: f.published || '', internal: f.internal || '', description: f.description.trim(),
      evidence: (f.evidence || '').trim(), source: f.source || '', severity: SEVERITIES.indexOf(f.severity) >= 0 ? f.severity : 'Medium',
      contact: a.role === 'guest' ? String(f.contact).trim().toLowerCase() : (a.email || ''),
      status: 'Open', createdId: a.id, createdBy: a.name, createdRole: a.role, createdHome: a.home,
      createdAt: new Date().toISOString(), supporters: [], comments: [], history: [], unreadReporter: false, unreadAdmin: true };
    log(it, a, 'Reported');
    state.issues.unshift(it);
    return { issue: it, duplicate: false };
  }

  function notifyReporters(it, exceptId) {
    it.unreadFor = [it.createdId].concat(it.supporters || []).filter(function (x) { return x && x !== exceptId; });
    it.unreadReporter = it.unreadFor.length > 0;
  }
  function addCommentRaw(it, a, text) {
    it.comments = it.comments || [];
    it.comments.push({ at: new Date().toISOString(), by: a.name, role: a.role, text: text });
    if (a.role === 'admin') notifyReporters(it, a.id); else it.unreadAdmin = true;
  }

  function addComment(state, id, text) {
    var it = findIssue(state, id), a = account(state), r = role(state);
    if (!it) throw new Error('Issue not found.');
    if (!(r.review || isOwner(state, it) || (it.supporters || []).indexOf(a.id) >= 0)) throw new Error('Only the reporter and administrators can comment.');
    if (!text || text.trim().length < 2) throw new Error('Write a comment first.');
    addCommentRaw(it, a, text.trim());
  }

  function editIssue(state, id, f) {
    var it = findIssue(state, id);
    if (!it || !isOwner(state, it)) throw new Error('You can only edit your own issues.');
    if (it.status !== 'Open') throw new Error('Only open issues can be edited.');
    if (!f.description || f.description.trim().length < 10) throw new Error('Describe the issue in at least 10 characters.');
    if (f.evidence && !/^https?:\/\/\S+$/i.test(f.evidence.trim())) throw new Error('Evidence must be a web address starting with http:// or https://');
    it.description = f.description.trim(); it.evidence = (f.evidence || '').trim();
    if (SEVERITIES.indexOf(f.severity) >= 0) it.severity = f.severity;
    it.unreadAdmin = true; log(it, account(state), 'Edited by reporter');
  }

  function withdrawIssue(state, id) {
    var it = findIssue(state, id);
    if (!it || !isOwner(state, it)) throw new Error('You can only withdraw your own issues.');
    if (it.status !== 'Open') throw new Error('Only open issues can be withdrawn.');
    it.status = 'Withdrawn'; it.unreadAdmin = true; log(it, account(state), 'Withdrawn by reporter');
  }

  function setIssueStatus(state, id, status, note) {
    var r = role(state);
    if (!r || !r.review) throw new Error('Only administrators can change review status.');
    var it = findIssue(state, id);
    if (!it || ISSUE_STATUSES.indexOf(status) < 0) throw new Error('Unknown issue or status.');
    if ((status === 'Resolved' || status === 'Rejected') && (!note || note.trim().length < 5)) throw new Error('Explain the decision so the reporter knows why (at least 5 characters).');
    it.status = status; notifyReporters(it, account(state).id);
    log(it, account(state), 'Status → ' + status + (note ? ': ' + note.trim() : '') + (status === 'Resolved' ? ' (ranking dataset unchanged)' : ''));
    if (note) it.resolution = note.trim();
  }

  // Unread updates for the badge: reporters see admin activity on their issues; admins see new reporter activity.
  function isUnread(state, it) { var a = account(state), r = role(state); return !!a && (r.review ? !!it.unreadAdmin : (it.unreadFor || []).indexOf(a.id) >= 0); }
  function unreadCount(state) {
    var a = account(state), r = role(state); if (!a) return 0;
    return state.issues.filter(function (x) { return r.review ? x.unreadAdmin : (x.unreadFor || []).indexOf(a.id) >= 0; }).length;
  }
  function markSeen(state) {
    var a = account(state), r = role(state); if (!a) return;
    state.issues.forEach(function (x) {
      if (r.review) x.unreadAdmin = false;
      else if (x.unreadFor) { x.unreadFor = x.unreadFor.filter(function (id) { return id !== a.id; }); x.unreadReporter = x.unreadFor.length > 0; }
    });
  }

  // ---- Feature / data requests (voice of the user) ----
  function createRequest(state, f) {
    var a = account(state);
    if (!a) throw new Error('Sign in to suggest a feature.');
    if (!f.title || f.title.trim().length < 4) throw new Error('Give the request a short title.');
    if (!f.useCase || f.useCase.trim().length < 10) throw new Error('Explain the use case in at least 10 characters.');
    var it = { id: nextId(state, 'REQ'), title: f.title.trim(), useCase: f.useCase.trim(), benefit: (f.benefit || '').trim(),
      priority: f.priority || 'Medium', status: 'New', createdId: a.id, createdBy: a.name, createdRole: a.role, createdHome: a.home,
      createdAt: new Date().toISOString(), votes: [a.id], history: [] };
    log(it, a, 'Submitted');
    state.requests.unshift(it);
    return it;
  }

  // Toggle a "+1, I need this too" vote. Everyone signed in (including guests) can vote once per request.
  function voteRequest(state, id) {
    var a = account(state); if (!a) throw new Error('Sign in to vote.');
    var it = state.requests.filter(function (x) { return x.id === id; })[0]; if (!it) return 0;
    it.votes = it.votes || [];
    var i = it.votes.indexOf(a.id);
    if (i >= 0) it.votes.splice(i, 1); else it.votes.push(a.id);
    return it.votes.length;
  }

  function setRequestStatus(state, id, status) {
    var r = role(state);
    if (!r || !r.review) throw new Error('Only administrators can triage requests.');
    var it = state.requests.filter(function (x) { return x.id === id; })[0];
    if (!it || REQUEST_STATUSES.indexOf(status) < 0) return;
    it.status = status; log(it, account(state), 'Status → ' + status);
  }

  // ---- Targets ----
  function setTarget(state, instId, rank, edition, note) {
    var r = role(state);
    if (!r || r.targets !== 'edit' || !canEditInstitution(state, instId)) throw new Error('Your account cannot set targets for this institution.');
    rank = parseInt(rank, 10); edition = parseInt(edition, 10);
    if (!(rank >= 1 && rank <= 1500)) throw new Error('Target rank must be between 1 and 1500.');
    if (!(edition >= 2025 && edition <= 2040)) throw new Error('Target edition must be between 2025 and 2040.');
    state.targets[instId] = { rank: rank, edition: edition, note: note || '', by: account(state).name, at: new Date().toISOString() };
  }

  // ---- Guest access and lead capture ----
  var CONSENT_VERSION = 'demo-2026-11';
  function canSave(state) { var r = role(state); return !!r && r.save !== false; }

  function registerLead(state, f) {
    var email = String(f.email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw new Error('Enter a valid email address.');
    if (!f.consent) throw new Error('Tick the consent box to create a free account.');
    var lead = { id: nextId(state, 'LEAD'), email: email, profile: f.profile || 'Other', marketing: !!f.marketing,
      consentVersion: CONSENT_VERSION, at: new Date().toISOString(),
      comparison: f.comparison || null, source: 'guest comparison' };
    state.leads.unshift(lead);
    state.metrics.registrations++;
    state.account = makeAccount('visitor', null);
    state.account.email = email; state.account.name = email;
    return lead;
  }

  function saveComparison(state, focus, peers, edition) {
    if (!canSave(state)) throw new Error('Create a free account to save comparisons.');
    var dup = state.saved.filter(function (x) { return x.owner === account(state).id && x.focus === focus && x.peers.join() === peers.join() && x.edition === edition; })[0];
    if (dup) throw new Error('This comparison is already saved.');
    var it = { id: nextId(state, 'CMP'), owner: account(state).id, focus: focus, peers: peers.slice(), edition: edition, at: new Date().toISOString() };
    state.saved.unshift(it); return it;
  }

  function funnel(state) {
    var m = state.metrics;
    return { sessions: m.guestSessions, comparisons: m.guestComparisons, registrations: m.registrations,
      conversion: m.guestSessions ? m.registrations / m.guestSessions : null };
  }

  // ---- Calibration rounds: independent, blind estimates of a strategic target ----
  // open → estimates hidden from everyone but their author → revealed (when the minimum is reached) → decided.
  function canRunRound(state, instId) { var r = role(state); return !!r && r.targets === 'edit' && canEditInstitution(state, instId); }
  function canEstimate(state, round) {
    var a = account(state);
    return !!a && a.home === round.inst && ['rep', 'leadership', 'faculty'].indexOf(a.role) >= 0;
  }
  function findRound(state, id) { return (state.rounds || []).filter(function (x) { return x.id === id; })[0] || null; }
  function activeRound(state, instId) { return (state.rounds || []).filter(function (x) { return x.inst === instId && x.status !== 'decided'; })[0] || null; }

  function openRound(state, instId, targetEdition, minEstimates) {
    if (!canRunRound(state, instId)) throw new Error('Only the institutional representative or an administrator can start a round.');
    if (activeRound(state, instId)) throw new Error('A calibration round is already running for this institution.');
    targetEdition = parseInt(targetEdition, 10); minEstimates = parseInt(minEstimates, 10) || 3;
    if (!(targetEdition >= 2025 && targetEdition <= 2040)) throw new Error('Target edition must be between 2025 and 2040.');
    if (!(minEstimates >= 2 && minEstimates <= 10)) throw new Error('Ask for between 2 and 10 estimates.');
    var a = account(state);
    var rd = { id: nextId(state, 'RND'), inst: instId, targetEdition: targetEdition, min: minEstimates, status: 'open',
      createdBy: a.name, createdAt: new Date().toISOString(), estimates: [], decision: null, history: [] };
    log(rd, a, 'Round opened: target for ' + targetEdition + ', at least ' + minEstimates + ' independent estimates');
    state.rounds.unshift(rd); return rd;
  }

  function submitEstimate(state, id, rank, rationale) {
    var rd = findRound(state, id), a = account(state);
    if (!rd || rd.status !== 'open') throw new Error('This round is not accepting estimates.');
    if (!canEstimate(state, rd)) throw new Error('Only staff of this institution can submit an estimate.');
    rank = parseInt(rank, 10);
    if (!(rank >= 1 && rank <= 1500)) throw new Error('Enter a rank between 1 and 1500.');
    var mine = rd.estimates.filter(function (e) { return e.by === a.id; })[0];
    if (mine) { mine.rank = rank; mine.rationale = (rationale || '').trim(); mine.at = new Date().toISOString(); log(rd, a, 'Estimate updated'); }
    else { rd.estimates.push({ by: a.id, name: a.name, role: a.role, rank: rank, rationale: (rationale || '').trim(), at: new Date().toISOString() }); log(rd, a, 'Estimate submitted'); }
  }

  // While a round is open, only the author sees their own value.
  function visibleEstimates(state, rd) {
    if (rd.status !== 'open') return rd.estimates.slice();
    var a = account(state);
    return rd.estimates.filter(function (e) { return a && e.by === a.id; });
  }

  function revealRound(state, id) {
    var rd = findRound(state, id);
    if (!rd || rd.status !== 'open') throw new Error('Only an open round can be revealed.');
    if (!canRunRound(state, rd.inst)) throw new Error('Only the institutional representative or an administrator can reveal a round.');
    if (rd.estimates.length < rd.min) throw new Error('Wait for at least ' + rd.min + ' estimates (' + rd.estimates.length + ' so far).');
    rd.status = 'revealed'; log(rd, account(state), 'Estimates revealed (' + rd.estimates.length + ')');
  }

  function quantile(sorted, q) {
    var pos = (sorted.length - 1) * q, lo = Math.floor(pos), hi = Math.ceil(pos);
    return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
  }
  // Agreement: spread of the middle half relative to the median (quartile coefficient of dispersion).
  function roundStats(rd) {
    var v = rd.estimates.map(function (e) { return e.rank; }).sort(function (a, b) { return a - b; });
    if (!v.length) return null;
    var med = quantile(v, 0.5), q1 = quantile(v, 0.25), q3 = quantile(v, 0.75);
    var qcd = (q3 + q1) ? (q3 - q1) / (q3 + q1) : 0;
    var agreement = qcd <= 0.1 ? 'High' : qcd <= 0.25 ? 'Moderate' : 'Low';
    var far = rd.estimates.map(function (e) { return { by: e.by, name: e.name, rank: e.rank, dist: Math.abs(e.rank - med) / med }; })
      .filter(function (e) { return e.dist > 0.25; });
    return { n: v.length, min: v[0], max: v[v.length - 1], median: med, q1: q1, q3: q3, qcd: qcd, agreement: agreement, outliers: far };
  }

  function decideRound(state, id, rank, note) {
    var rd = findRound(state, id);
    if (!rd || rd.status !== 'revealed') throw new Error('Reveal the estimates before deciding.');
    if (!canRunRound(state, rd.inst)) throw new Error('Only the institutional representative or an administrator can decide.');
    var st = roundStats(rd);
    setTarget(state, rd.inst, rank, rd.targetEdition, 'Calibration round ' + rd.id + ': ' + st.n + ' independent estimates, median ' + Math.round(st.median) + (note ? '. ' + note : ''));
    rd.decision = { rank: parseInt(rank, 10), note: (note || '').trim(), by: account(state).name, at: new Date().toISOString() };
    rd.status = 'decided'; log(rd, account(state), 'Target adopted: top ' + parseInt(rank, 10) + ' by ' + rd.targetEdition);
  }

  function cancelRound(state, id) {
    var rd = findRound(state, id);
    if (!rd || rd.status === 'decided') throw new Error('Nothing to cancel.');
    if (!canRunRound(state, rd.inst)) throw new Error('Only the institutional representative or an administrator can cancel a round.');
    state.rounds = state.rounds.filter(function (x) { return x.id !== id; });
  }

  // ---- "My university isn't listed": demand for institutions outside the dataset ----
  var INST_REQUEST_STATUSES = ['New', 'Under review', 'Added', 'Declined'];
  function normName(n) { return String(n || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\b(the|of|university|universite|universidad|universitat)\b/g, '').replace(/[^a-z0-9]/g, ''); }
  // known: list of {name} already in the dataset. Works without an account (email required then).
  function requestInstitution(state, f, known) {
    var a = account(state), name = String(f.name || '').trim();
    if (name.length < 3) throw new Error('Enter the university’s name.');
    if (f.url && !/^https?:\/\/\S+$/i.test(String(f.url).trim())) throw new Error('The link must start with http:// or https://');
    var email = String(f.contact || '').trim().toLowerCase();
    if ((!a || a.role === 'guest') && !validEmail(email)) throw new Error('Leave an email so we can tell you when it is added.');
    var key = normName(name);
    var inData = (known || []).filter(function (k) { return normName(k.name) === key; })[0];
    if (inData) throw new Error(inData.name + ' is already in RankLens. Choose it from the list.');
    var who = a && a.role !== 'guest' ? a.id : 'email:' + email;
    state.instRequests = state.instRequests || [];
    var ex = state.instRequests.filter(function (x) { return x.key === key && (x.status === 'New' || x.status === 'Under review'); })[0];
    if (ex) {
      if (ex.requesters.indexOf(who) < 0) { ex.requesters.push(who); if (f.reason) ex.reasons.push(f.reason); }
      return { request: ex, duplicate: true };
    }
    var it = { id: nextId(state, 'UNI'), key: key, name: name, country: String(f.country || '').trim(), url: String(f.url || '').trim(),
      requesters: [who], reasons: f.reason ? [f.reason] : [], contacts: email ? [email] : [], status: 'New', at: new Date().toISOString(), history: [] };
    log(it, a, 'Requested');
    state.instRequests.unshift(it);
    return { request: it, duplicate: false };
  }
  function setInstitutionRequestStatus(state, id, status) {
    var r = role(state);
    if (!r || !r.review) throw new Error('Only administrators can review institution requests.');
    var it = (state.instRequests || []).filter(function (x) { return x.id === id; })[0];
    if (!it || INST_REQUEST_STATUSES.indexOf(status) < 0) return;
    it.status = status; log(it, account(state), 'Status → ' + status);
  }

  var API = { INST_REQUEST_STATUSES: INST_REQUEST_STATUSES, requestInstitution: requestInstitution, setInstitutionRequestStatus: setInstitutionRequestStatus, SEATS: SEATS, canRunRound: canRunRound, canEstimate: canEstimate, activeRound: activeRound, findRound: findRound, openRound: openRound,
    submitEstimate: submitEstimate, visibleEstimates: visibleEstimates, revealRound: revealRound, roundStats: roundStats, decideRound: decideRound, cancelRound: cancelRound,
    CONSENT_VERSION: CONSENT_VERSION, canSave: canSave, registerLead: registerLead, saveComparison: saveComparison, funnel: funnel, ROLES: ROLES, PLAN: PLAN, makeAccount: makeAccount, ISSUE_STATUSES: ISSUE_STATUSES, REQUEST_STATUSES: REQUEST_STATUSES,
    blank: blank, load: load, save: save, reset: reset, account: account, role: role, canEditInstitution: canEditInstitution,
    exportsLeft: exportsLeft, countExport: countExport, setInternal: setInternal, importInternal: importInternal,
    createIssue: createIssue, setIssueStatus: setIssueStatus, createRequest: createRequest, setRequestStatus: setRequestStatus,
    SEVERITIES: SEVERITIES, isOpen: isOpen, canSee: canSee, isOwner: isOwner, findIssue: findIssue, findDuplicate: findDuplicate, addComment: addComment,
    editIssue: editIssue, withdrawIssue: withdrawIssue, unreadCount: unreadCount, isUnread: isUnread, markSeen: markSeen, voteRequest: voteRequest,
    setTarget: setTarget };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.RLW = API;
})(typeof window !== 'undefined' ? window : globalThis);
