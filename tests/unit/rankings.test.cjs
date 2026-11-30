// Run: node tests/logic.test.js   (no dependencies)
const assert = require('assert');
const DATA = require('../../src/data/rankings.cjs');
const RL = require('../../src/lib/rankings/analytics.cjs');
const RLI = require('../../src/lib/rankings/intelligence.cjs');
const RLW = require('../../src/lib/workspace/rules.cjs');

let passed = 0;
function t(name, fn) {
  try {
    fn();
    passed++;
    console.log('  ok  ' + name);
  } catch (e) {
    console.error('  FAIL ' + name + '\n       ' + e.message);
    process.exitCode = 1;
  }
}
const idx = RL.makeIndex(DATA);

console.log('Dataset');
t('32 institutions, 4 editions, 128 observations', () => {
  assert.strictEqual(DATA.institutions.length, 32);
  assert.deepStrictEqual(DATA.editions, [2024, 2025, 2026, 2027]);
  assert.strictEqual(DATA.observations.length, 128);
});
t('every observation has a source URL and consistent bounds', () => {
  DATA.observations.forEach((o) => {
    assert.ok(/^https:\/\/www\.topuniversities\.com\//.test(o.sourceUrl));
    const p = RL.parseRank(o.label);
    assert.strictEqual(p.lo, o.lo, o.id + ' ' + o.edition);
    assert.strictEqual(p.hi, o.hi);
    assert.strictEqual(p.tie, o.tie);
  });
});

console.log('Rank parsing and comparison');
t('parses ties, exact ranks and bands', () => {
  assert.deepStrictEqual(RL.parseRank('=258'), {
    label: '=258',
    lo: 258,
    hi: 258,
    tie: true,
    exact: true,
  });
  assert.deepStrictEqual(RL.parseRank('801-850'), {
    label: '801-850',
    lo: 801,
    hi: 850,
    tie: false,
    exact: false,
  });
  assert.strictEqual(RL.parseRank(''), null);
  assert.strictEqual(RL.parseRank('n/a'), null);
});
t('exact movement only between two exact ranks', () => {
  const m = RL.movement(RL.parseRank('=272'), RL.parseRank('=258'));
  assert.ok(m.exact);
  assert.strictEqual(m.lo, 14);
  assert.strictEqual(m.dir, 'up');
  assert.strictEqual(RL.describeMovement(m), 'Up 14 places');
});
t('University of Dubai 2025 -> 2026 (same band) is unclear, not "no change"', () => {
  const m = RL.movement(idx.rank('ud', 2025), idx.rank('ud', 2026));
  assert.strictEqual(m.dir, 'unclear');
  assert.strictEqual(m.exact, false);
});
t('University of Dubai 2026 -> 2027 is a range-based improvement', () => {
  const m = RL.movement(idx.rank('ud', 2026), idx.rank('ud', 2027));
  assert.strictEqual(m.dir, 'up');
  assert.strictEqual(m.lo, 61);
  assert.strictEqual(m.hi, 119);
  assert.ok(/range-based/.test(RL.describeMovement(m)));
});
t('identical bands are reported as "same band", not as no change', () => {
  const m = RL.movement(idx.rank('university-bahrain', 2026), idx.rank('university-bahrain', 2027));
  assert.ok(m.sameBand);
  assert.strictEqual(m.dir, 'unclear');
  assert.ok(/Same published band/.test(RL.describeMovement(m)));
});
t('reconcile: tolerance, rank bands, text', () => {
  assert.strictEqual(RL.reconcile('Total students', '5799', '5800').status, 'Within ±1% tolerance');
  assert.ok(/Differs \+3\.5%/.test(RL.reconcile('Total students', '5799', '6000').status));
  assert.strictEqual(RL.reconcile('Total students', '5799', '5799').status, 'Matches');
  assert.strictEqual(
    RL.reconcile('QS rank 2027', '801-850', '820').status,
    'Within published band',
  );
  assert.strictEqual(RL.reconcile('QS rank 2027', '=258', '258').status, 'Matches');
  assert.strictEqual(RL.reconcile('Ownership type', 'Public', 'public').status, 'Matches');
  assert.strictEqual(RL.reconcile('Total students', '', '10').status, 'No published value');
});
t('historic pace is a least-squares slope over all exact ranks', () => {
  const p = RL.historicPace(idx, 'aus', 2027); // 364, 332, 272, 258 -> slope -37.8 rank/yr -> +37.8 places
  assert.strictEqual(p.n, 4);
  assert.ok(Math.abs(p.perYear - 37.8) < 1e-9);
});
t('published ties are "tied", not "not separable"', () => {
  const s = RL.groupStanding(idx, 'uj', ['koc-university'], 2027); // =329 vs =329
  assert.deepStrictEqual(s.tied, ['koc-university']);
  assert.strictEqual(s.overlap.length, 0);
  assert.strictEqual(s.bestPos, 1);
  assert.strictEqual(s.worstPos, 2);
});
t('gap order: ahead / behind / overlap', () => {
  assert.strictEqual(RL.gap(RL.parseRank('100'), RL.parseRank('200')).order, 'ahead');
  assert.strictEqual(RL.gap(RL.parseRank('300'), RL.parseRank('200')).order, 'behind');
  assert.strictEqual(RL.gap(RL.parseRank('820'), RL.parseRank('801-850')).order, 'overlap');
});
t('volatility uses exact ranks only and population SD', () => {
  const v = RL.volatility(idx, 'ox', 2027); // 3,3,4,4 -> sd 0.5
  assert.strictEqual(v.n, 4);
  assert.strictEqual(v.value, 0.5);
  assert.strictEqual(RL.volatility(idx, 'university-bahrain', 2027).value, null);
});
t('group standing counts clearly ahead / behind / overlapping', () => {
  const s = RL.groupStanding(idx, 'aus', ['uaeu', 'uos', 'ku', 'qu', 'aub'], 2027);
  assert.strictEqual(s.ahead.length, 4);
  assert.strictEqual(s.behind.length, 1);
  assert.strictEqual(s.bestPos, 5);
});
t('target status: met / overlap / open with pace', () => {
  assert.strictEqual(RL.targetStatus(RL.parseRank('200'), 250, 2027, 2030).state, 'met');
  assert.strictEqual(RL.targetStatus(RL.parseRank('801-850'), 820, 2027, 2030).state, 'overlap');
  const o = RL.targetStatus(RL.parseRank('258'), 200, 2027, 2030);
  assert.strictEqual(o.state, 'open');
  assert.strictEqual(o.remaining.lo, 58);
  assert.ok(Math.abs(o.paceNeeded.lo - 58 / 3) < 1e-9);
});
t('CSV round trip with quotes and commas', () => {
  const rows = [
    ['a', 'b, c', 'say "hi"'],
    ['1', '', 'x'],
  ];
  assert.deepStrictEqual(RL.parseCsv(RL.toCsv(rows)), rows);
});
t('export covers focus + peers through the selected edition', () => {
  const rows = RL.exportRows(idx, 'aus', ['ku'], 2026);
  assert.strictEqual(rows.length, 1 + 2 * 3);
  assert.strictEqual(rows[1][3], 'focus');
});

console.log('Intelligence');
t('peer suggestions exclude focus and current peers, scores in [0,1]', () => {
  const s = RLI.suggestPeers(
    idx,
    'aus',
    2027,
    { rank: true, size: true, ownership: true, region: true },
    ['ku'],
    6,
  );
  assert.strictEqual(s.length, 6);
  s.forEach((x) => {
    assert.ok(x.id !== 'aus' && x.id !== 'ku');
    assert.ok(x.score >= 0 && x.score <= 1);
  });
});
t('rank proximity is relative (log), region partial credit', () => {
  const sig = (a, b) => RLI.signals(idx, idx.institution(a), idx.institution(b), 2027);
  // Oxford (4) vs NUS (10) is farther apart than AUS (=258) vs Sharjah (=283)
  assert.ok(sig('ox', 'national-university-singapore-nus').rank < sig('aus', 'uos').rank);
  assert.strictEqual(RLI.regionScore('GCC', 'Middle East & North Africa'), 0.5);
  assert.strictEqual(RLI.regionScore('GCC', 'Europe'), 0);
  assert.strictEqual(
    sig('ox', 'farabi-university-former-al-farabi-kazakh-national-university').region,
    0.5,
  );
});
t('missing signals reduce coverage instead of counting as zero', () => {
  const s = RLI.suggestPeers(
    idx,
    'aus',
    2027,
    { rank: true, size: true, ownership: true, region: true },
    [],
    40,
  );
  const k = s.find((x) => x.id === 'king-fahd-university-petroleum-minerals');
  assert.strictEqual(k.coverage, 0.6); // size (25) and ownership (15) unavailable
});
t('quality: KFUPM 4/9, Qatar University 8/9, AUS 9/9', () => {
  assert.strictEqual(RLI.quality(idx, 'king-fahd-university-petroleum-minerals').have, 4);
  assert.strictEqual(RLI.quality(idx, 'qu').have, 8);
  assert.strictEqual(RLI.quality(idx, 'aus').have, 9);
});
t('missing register lists exactly six missing core fields', () => {
  assert.strictEqual(RLI.missingRegister(idx).filter((r) => r.category === 'Core field').length, 6);
});
t('brief never claims causes', () => {
  const b = RLI.brief(idx, 'aus', ['uaeu', 'ku'], 2027, { rank: 200, edition: 2030 });
  assert.ok(b.headline.includes('=258'));
  assert.ok(b.caveats.some((c) => /indicator scores are not in this dataset/i.test(c)));
});

console.log('Workspace and access');
function ws(acc) {
  const [r, h] = acc.split('-');
  const s = RLW.blank();
  s.account = RLW.makeAccount(r === 'lead' ? 'leadership' : r === 'stu' ? 'student' : r, h);
  return s;
}
t('representative can edit own institution only', () => {
  const s = ws('rep-aus');
  assert.ok(RLW.canEditInstitution(s, 'aus'));
  assert.ok(!RLW.canEditInstitution(s, 'ku'));
  assert.throws(() => RLW.setInternal(s, 'ku', 'Total students', '1'));
  assert.throws(() => RLW.setTarget(s, 'ku', 100, 2030));
});
t('leadership and students cannot edit targets; admin can edit any', () => {
  assert.throws(() => RLW.setTarget(ws('lead-aus'), 'aus', 200, 2030));
  assert.throws(() => RLW.setTarget(ws('stu-aus'), 'aus', 200, 2030));
  const a = ws('admin');
  RLW.setTarget(a, 'ku', 100, 2030);
  assert.strictEqual(a.targets.ku.rank, 100);
});
t('student peer limit is three, export disabled', () => {
  assert.strictEqual(RLW.ROLES.student.maxPeers, 3);
  assert.strictEqual(RLW.ROLES.student.export, false);
});
t('strict CSV import is all-or-nothing', () => {
  const s = ws('rep-aus');
  let r = RLW.importInternal(
    s,
    'aus',
    RL.parseCsv('parameter,value\nTotal students,5800\nBogus,1\n'),
    ['Total students'],
  );
  assert.strictEqual(r.imported, 0);
  assert.strictEqual(r.errors.length, 1);
  assert.ok(!s.internal.aus);
  r = RLW.importInternal(s, 'aus', RL.parseCsv('parameter,value\r\nTotal students,5800\r\n'), [
    'Total students',
  ]);
  assert.strictEqual(r.imported, 1);
  assert.strictEqual(s.internal.aus['Total students'].value, '5800');
  r = RLW.importInternal(s, 'aus', RL.parseCsv('param,val\n'), ['Total students']);
  assert.ok(r.errors[0].includes('Line 1'));
});
t('duplicate open missing-data requests are prevented', () => {
  const s = ws('rep-aus');
  const f = {
    category: 'Missing data',
    institution: 'qu',
    parameter: 'International students',
    description: 'Please source this field.',
  };
  RLW.createIssue(s, f);
  assert.throws(() => RLW.createIssue(s, f), /already exists/);
});
t('only admin changes issue status; history is recorded', () => {
  const s = ws('rep-aus');
  const it = RLW.createIssue(s, {
    category: 'Ranking value',
    institution: 'aus',
    parameter: 'QS rank 2027',
    description: 'Internal figure differs.',
  }).issue;
  assert.throws(() => RLW.setIssueStatus(s, it.id, 'Under review'));
  s.account = RLW.makeAccount('admin');
  RLW.setIssueStatus(s, it.id, 'Under review');
  assert.strictEqual(it.status, 'Under review');
  assert.strictEqual(it.history.length, 2);
});
t('any institution can be represented; admin has no tenant', () => {
  const s = ws('rep-ud');
  assert.ok(RLW.canEditInstitution(s, 'ud'));
  assert.ok(!RLW.canEditInstitution(s, 'aus'));
  assert.strictEqual(RLW.makeAccount('admin', 'aus').home, null);
  assert.throws(() => RLW.makeAccount('rep'));
});
t('independent analyst and prospective student need no institution', () => {
  const a = RLW.blank();
  a.account = RLW.makeAccount('analyst', null);
  assert.strictEqual(a.account.home, null);
  assert.ok(!RLW.canEditInstitution(a, 'aus'));
  assert.strictEqual(RLW.makeAccount('student').home, null);
  assert.throws(() => RLW.makeAccount('leadership'), /requires/);
  assert.throws(() => RLW.makeAccount('faculty'), /requires/);
  assert.throws(() => RLW.setTarget(a, 'aus', 100, 2030));
});
t('guest: no login, 3 peers, no export; lead needs valid email and consent', () => {
  const s = RLW.blank();
  s.account = RLW.makeAccount('guest');
  assert.strictEqual(RLW.role(s).maxPeers, 3);
  assert.ok(!RLW.role(s).export);
  assert.ok(!RLW.canSave(s));
  assert.throws(() => RLW.saveComparison(s, 'aus', ['ku'], 2027));
  assert.throws(() => RLW.registerLead(s, { email: 'not-an-email', consent: true }), /valid email/);
  assert.throws(() => RLW.registerLead(s, { email: 'a@b.com', consent: false }), /consent/);
  s.metrics.guestSessions = 4;
  const lead = RLW.registerLead(s, {
    email: 'A@B.com',
    consent: true,
    profile: 'Prospective student',
  });
  assert.strictEqual(lead.email, 'a@b.com');
  assert.strictEqual(lead.marketing, false);
  assert.strictEqual(RLW.account(s).role, 'visitor');
  assert.strictEqual(RLW.funnel(s).conversion, 0.25);
  RLW.saveComparison(s, 'aus', ['ku'], 2027);
  assert.throws(() => RLW.saveComparison(s, 'aus', ['ku'], 2027), /already saved/);
});
t('resolve/reject requires a reason; reporter is notified', () => {
  const s = ws('rep-aus');
  const it = RLW.createIssue(s, {
    category: 'Profile fact',
    institution: 'aus',
    parameter: 'Total students',
    description: 'QS shows 5799, we report 5810.',
  }).issue;
  const rep = s.account;
  s.account = RLW.makeAccount('admin');
  assert.strictEqual(RLW.unreadCount(s), 1);
  RLW.markSeen(s);
  assert.strictEqual(RLW.unreadCount(s), 0);
  assert.throws(() => RLW.setIssueStatus(s, it.id, 'Rejected'), /Explain/);
  RLW.setIssueStatus(s, it.id, 'Resolved', 'Confirmed with QS; corrected next edition.');
  assert.strictEqual(it.resolution, 'Confirmed with QS; corrected next edition.');
  s.account = rep;
  assert.strictEqual(RLW.unreadCount(s), 1);
});
t('comments: reporter and admin only; comment notifies the other side', () => {
  const s = ws('rep-aus');
  const it = RLW.createIssue(s, {
    category: 'Ranking value',
    institution: 'aus',
    edition: 2027,
    parameter: 'QS rank 2027',
    description: 'Rank looks wrong to us.',
  }).issue;
  const rep = s.account;
  s.account = RLW.makeAccount('admin');
  RLW.markSeen(s);
  RLW.addComment(s, it.id, 'Can you share the source?');
  assert.ok(it.unreadReporter);
  s.account = RLW.makeAccount('faculty', 'aus');
  assert.throws(() => RLW.addComment(s, it.id, 'hello'));
  s.account = rep;
  RLW.addComment(s, it.id, 'Link added.');
  assert.ok(it.unreadAdmin);
  assert.strictEqual(it.comments.length, 2);
});
t('reporter can edit and withdraw only own open issues', () => {
  const s = ws('rep-aus');
  const it = RLW.createIssue(s, {
    category: 'Other',
    institution: 'aus',
    parameter: 'x',
    description: 'Something is off here.',
  }).issue;
  RLW.editIssue(s, it.id, { description: 'Something is clearly off here.', severity: 'High' });
  assert.strictEqual(it.severity, 'High');
  const other = RLW.blank();
  other.issues = s.issues;
  other.account = RLW.makeAccount('rep', 'ku');
  assert.throws(() => RLW.withdrawIssue(other, it.id));
  RLW.withdrawIssue(s, it.id);
  assert.strictEqual(it.status, 'Withdrawn');
  assert.ok(!RLW.isOpen(it));
  assert.throws(() => RLW.editIssue(s, it.id, { description: 'Too late to edit now.' }));
});
t('duplicate report becomes +1 on the open issue', () => {
  const s = ws('rep-aus');
  const a = RLW.createIssue(s, {
    category: 'Ranking value',
    institution: 'ku',
    edition: 2027,
    parameter: 'QS rank 2027',
    description: 'First report of this.',
  }).issue;
  s.account = RLW.makeAccount('analyst');
  const r = RLW.createIssue(s, {
    category: 'Ranking value',
    institution: 'ku',
    edition: 2027,
    parameter: 'QS rank 2027',
    description: 'Same problem here.',
  });
  assert.ok(r.duplicate);
  assert.strictEqual(r.issue.id, a.id);
  assert.strictEqual(a.supporters.length, 1);
  assert.strictEqual(s.issues.length, 1);
  assert.ok(RLW.canSee(s, a));
});
t('status change notifies the reporter and everyone who added +1', () => {
  const s = ws('rep-aus');
  const it = RLW.createIssue(s, {
    category: 'Ranking value',
    institution: 'ku',
    edition: 2027,
    parameter: 'QS rank 2027',
    description: 'First report of this.',
  }).issue;
  const rep = s.account,
    analyst = RLW.makeAccount('analyst');
  s.account = analyst;
  RLW.createIssue(s, {
    category: 'Ranking value',
    institution: 'ku',
    edition: 2027,
    parameter: 'QS rank 2027',
    description: 'Same here, please check.',
  });
  s.account = RLW.makeAccount('admin');
  RLW.setIssueStatus(s, it.id, 'Under review');
  s.account = analyst;
  assert.strictEqual(RLW.unreadCount(s), 1);
  RLW.markSeen(s);
  assert.strictEqual(RLW.unreadCount(s), 0);
  s.account = rep;
  assert.strictEqual(RLW.unreadCount(s), 1);
});
t('guests can report but must leave an email', () => {
  const s = RLW.blank();
  s.account = RLW.makeAccount('guest');
  assert.throws(
    () =>
      RLW.createIssue(s, {
        category: 'Ranking value',
        institution: 'aus',
        description: 'Looks wrong to me.',
      }),
    /email/,
  );
  const it = RLW.createIssue(s, {
    category: 'Ranking value',
    institution: 'aus',
    description: 'Looks wrong to me.',
    contact: 'G@x.org',
  }).issue;
  assert.strictEqual(it.contact, 'g@x.org');
});
t('feature votes toggle once per account', () => {
  const s = ws('rep-aus');
  const r = RLW.createRequest(s, {
    title: 'Subject rankings',
    useCase: 'Compare by subject area.',
  });
  assert.strictEqual(r.votes.length, 1);
  s.account = RLW.makeAccount('analyst');
  assert.strictEqual(RLW.voteRequest(s, r.id), 2);
  assert.strictEqual(RLW.voteRequest(s, r.id), 1);
});
t('calibration round: blind until reveal, minimum enforced, median adopted', () => {
  const s = ws('rep-aus');
  const rep = s.account;
  assert.throws(() => {
    const x = RLW.blank();
    x.account = RLW.makeAccount('leadership', 'aus', 'President');
    RLW.openRound(x, 'aus', 2030, 3);
  });
  const rd = RLW.openRound(s, 'aus', 2030, 3);
  assert.throws(() => RLW.openRound(s, 'aus', 2030, 3), /already running/);
  RLW.submitEstimate(s, rd.id, 220, 'Steady trend');
  const seats = [
    ['President', 180],
    ['Provost', 200],
    ['VP Research', 300],
  ];
  seats.forEach(([seat, r]) => {
    s.account = RLW.makeAccount('leadership', 'aus', seat);
    RLW.submitEstimate(s, rd.id, r, '');
  });
  // blind: Provost sees only own estimate; KU leadership cannot take part
  s.account = RLW.makeAccount('leadership', 'aus', 'Provost');
  assert.deepStrictEqual(
    RLW.visibleEstimates(s, rd).map((e) => e.rank),
    [200],
  );
  RLW.submitEstimate(s, rd.id, 210, 'changed my mind');
  assert.strictEqual(rd.estimates.length, 4);
  s.account = RLW.makeAccount('leadership', 'ku', 'President');
  assert.throws(() => RLW.submitEstimate(s, rd.id, 100));
  s.account = RLW.makeAccount('leadership', 'aus', 'President');
  assert.throws(() => RLW.revealRound(s, rd.id));
  s.account = rep;
  RLW.revealRound(s, rd.id);
  const st = RLW.roundStats(rd); // 180, 210, 220, 300
  assert.strictEqual(st.median, 215);
  assert.strictEqual(st.min, 180);
  assert.strictEqual(st.max, 300);
  assert.deepStrictEqual(
    st.outliers.map((o) => o.rank),
    [300],
  );
  RLW.decideRound(s, rd.id, 215, 'Agreed in senate');
  assert.strictEqual(s.targets.aus.rank, 215);
  assert.strictEqual(s.targets.aus.edition, 2030);
  assert.ok(/RND-/.test(s.targets.aus.note));
  assert.strictEqual(rd.status, 'decided');
  assert.strictEqual(RLW.activeRound(s, 'aus'), null);
});
t('reveal needs the minimum number of estimates', () => {
  const s = ws('rep-aus');
  const rd = RLW.openRound(s, 'aus', 2030, 3);
  RLW.submitEstimate(s, rd.id, 200);
  assert.throws(() => RLW.revealRound(s, rd.id), /at least 3/);
});
t(
  '“My university isn’t listed”: email without account, +1 on duplicates, blocks known names',
  () => {
    const s = RLW.blank(); // nobody signed in
    assert.throws(
      () => RLW.requestInstitution(s, { name: 'Ajman University' }, DATA.institutions),
      /email/,
    );
    assert.throws(
      () =>
        RLW.requestInstitution(
          s,
          { name: 'Ajman University', contact: 'a@b.co' },
          DATA.institutions,
        ),
      /already in RankLens/,
    );
    const r1 = RLW.requestInstitution(
      s,
      { name: 'University of Kuwait', country: 'Kuwait', contact: 'a@b.co', reason: 'Peer' },
      DATA.institutions,
    );
    assert.ok(!r1.duplicate);
    s.account = RLW.makeAccount('rep', 'aus');
    const r2 = RLW.requestInstitution(s, { name: 'Kuwait University' }, DATA.institutions); // same normalised name
    assert.ok(r2.duplicate);
    assert.strictEqual(r2.request.requesters.length, 2);
    assert.strictEqual(s.instRequests.length, 1);
    assert.throws(() => RLW.setInstitutionRequestStatus(s, r1.request.id, 'Added'));
    s.account = RLW.makeAccount('admin');
    RLW.setInstitutionRequestStatus(s, r1.request.id, 'Under review');
    assert.strictEqual(r1.request.status, 'Under review');
  },
);
t('evidence URL must be http(s)', () => {
  assert.throws(() =>
    RLW.createIssue(ws('rep-aus'), {
      category: 'Other',
      institution: 'aus',
      description: 'Long enough text',
      evidence: 'javascript:alert(1)',
    }),
  );
});

console.log('\n' + passed + ' passed' + (process.exitCode ? ', some FAILED' : ''));
