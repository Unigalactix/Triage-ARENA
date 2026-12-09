import { test } from 'node:test';
import assert from 'node:assert/strict';
import { advance, caseFor, command, currentRank, finished, getHint, metrics, newGame, promotionEligibility, rankFor, restoreGame, runCli } from '../src/engine.js';
import { askAssistant } from '../src/assistant.js';
import { MATRIX_CARDS } from '../src/content.js';

function setup(caseId = 'optic', tick = 0) {
  const game = newGame();
  command(game, null, 'start');
  advance(game, tick);
  const item = game.incidents.find(entry => entry.caseId === caseId);
  assert.ok(item, `case ${caseId} must have arrived at ${tick}`);
  const run = (action, value) => command(game, item.id, action, value);
  return { game, item, run };
}
function open(run) {
  assert.ok(run('move', 'Assigned').ok);
  assert.ok(run('move', 'Open').ok);
}
function diagnose(run, kind) {
  run('inspect', 'journal');
  run('inspect', 'bmc');
  assert.ok(run('diagnose', kind).ok);
}
function close(run) {
  assert.ok(run('move', 'Retest').ok);
  assert.ok(run('verify').ok);
  assert.ok(run('move', 'Closed').ok);
}

test('new shifts start with three alerts, scheduled arrivals, and a frozen pre-shift clock', () => {
  const game = newGame();
  advance(game, 50);
  assert.equal(game.tick, 0);
  assert.equal(game.incidents.length, 3);
  assert.equal(game.schedule.length, 7);
  assert.equal(command(game, game.incidents[0].id, 'inspect', 'journal').ok, false);
  command(game, null, 'start');
  advance(game, 20);
  assert.equal(game.incidents.at(-1).caseId, 'ram');
  command(game, null, 'pause');
  advance(game, 30);
  assert.equal(game.tick, 20);
});

test('lifecycle cannot skip a stage, fake a fix, or close before verification', () => {
  const { item, run } = setup();
  assert.equal(run('move', 'Closed').ok, false);
  assert.equal(item.stage, 'New');
  open(run);
  assert.equal(run('move', 'Fixed').ok, false);
  diagnose(run, 'hardware');
  assert.ok(run('hardware', { component: 'optic', step: 'clean' }).ok);
  assert.equal(item.stage, 'Fixed');
  run('move', 'Retest');
  assert.equal(run('move', 'Closed').ok, false);
  run('verify');
  assert.ok(run('move', 'Closed').ok);
});

test('optic cleaning resolves without replacement, earns exactly 85 XP, and records cost avoidance', () => {
  const { game, item, run } = setup();
  open(run); diagnose(run, 'hardware');
  run('hardware', { component: 'optic', step: 'clean' });
  close(run);
  assert.equal(item.energy, 6);
  assert.equal(game.spent, 0);
  assert.equal(game.budget, 12000);
  assert.equal(game.avoided, 1800);
  assert.equal(game.xp, 85);
  assert.equal(metrics(game).resolved, 1);
  assert.equal(run('hardware', { component: 'optic', step: 'replace' }).ok, false);
  assert.equal(game.xp, 85);
});

test('wrong motherboard replacement spends budget and explains root cause without resolving', () => {
  const { game, item, run } = setup();
  open(run); diagnose(run, 'hardware');
  const result = run('hardware', { component: 'mainboard', step: 'replace' });
  assert.equal(result.ok, false);
  assert.match(result.debrief.explanation, /optical connector/);
  assert.equal(game.spent, 2400);
  assert.equal(game.budget, 9600);
  assert.equal(item.repaired, false);
});

test('fault isolation requires two independent sources and wrong diagnoses consume energy', () => {
  const { item, run } = setup('software');
  open(run);
  assert.equal(run('diagnose', 'code').ok, false);
  run('inspect', 'journal');
  run('inspect', 'journal');
  assert.equal(item.evidence.length, 1);
  assert.equal(item.energy, 10);
  run('inspect', 'kernel');
  assert.equal(run('diagnose', 'hardware').ok, false);
  assert.equal(item.diagnosis, null);
  assert.ok(run('diagnose', 'code').ok);
  assert.equal(run('remedy', 'config').ok, false);
  assert.equal(item.repaired, false);
});

for (const [caseId, kind, remedy] of [['software', 'code', 'rollback'], ['config', 'config', 'config']]) {
  test(`${caseId}: correct mitigation passes independent retest`, () => {
    const { game, item, run } = setup(caseId);
    open(run); diagnose(run, kind);
    assert.ok(run('remedy', remedy).ok);
    close(run);
    assert.ok(finished(item));
    assert.equal(game.xp, 85);
  });
}

for (const [caseId, tick, steps] of [['ram', 20, ['clean', 'reseat', 'replace']], ['pcie', 100, ['clean', 'reseat']]]) {
  test(`${caseId}: follows CRR and stops at the effective step`, () => {
    const { game, item, run } = setup(caseId, tick);
    open(run); diagnose(run, 'hardware');
    for (const step of steps) assert.ok(run('hardware', { component: caseId, step }).ok);
    assert.equal(item.stage, 'Fixed');
    close(run);
    assert.equal(game.spent, caseId === 'ram' ? 450 : 0);
  });
}

test('CRR prevents skipping directly to replacing the correct component', () => {
  const { item, run } = setup('ram', 20);
  open(run); diagnose(run, 'hardware');
  assert.equal(run('hardware', { component: 'ram', step: 'replace' }).ok, false);
  assert.equal(item.stage, 'Open');
  assert.deepEqual(item.steps, []);
});

test('a failed retest can reopen a ticket without granting resolution XP', () => {
  const { game, item, run } = setup();
  open(run); diagnose(run, 'hardware'); run('hardware', { component: 'optic', step: 'clean' });
  run('move', 'Retest');
  assert.ok(run('move', 'Open').ok);
  assert.equal(item.repaired, false);
  assert.equal(item.verified, false);
  assert.deepEqual(item.steps, []);
  assert.equal(game.xp, 0);
  assert.ok(run('hardware', { component: 'optic', step: 'clean' }).ok);
  close(run);
  assert.equal(game.xp, 85);
});

test('energy depletion is explicit; escalation adds energy and advances all deadlines', () => {
  const { game, item, run } = setup();
  open(run);
  for (let i = 0; i < 12; i++) run('diagnose', 'hardware');
  assert.equal(item.energy, 0);
  assert.equal(run('inspect', 'bmc').ok, false);
  assert.ok(run('escalate').ok);
  assert.equal(item.energy, 4);
  assert.equal(game.tick, 10);
});

test('power interlock preserves the last healthy feed; facilities restoration is verified', () => {
  const { item, run } = setup('power', 80);
  open(run); diagnose(run, 'hardware');
  const unsafe = run('feed', 'disconnect-b');
  assert.equal(unsafe.ok, false);
  assert.match(unsafe.debrief.title, /Safety interlock/);
  assert.equal(item.feedB, true);
  assert.ok(run('feed', 'restore-a').ok);
  assert.equal(item.feedA, true);
  close(run);
});

test('fabric repair rejects advertising a dead path and restores both ECMP paths in order', () => {
  const { item, run } = setup('network', 40);
  open(run); diagnose(run, 'config');
  assert.equal(run('network', 'advertise').ok, false);
  assert.equal(run('network', 'repair-link').ok, false);
  for (const action of ['withdraw', 'repair-link', 'advertise', 'test']) assert.ok(run('network', action).ok);
  assert.equal(item.network.pathB, true);
  close(run);
});

test('DHCP requires relay, ordered DORA, PXE, and DNS and fits exactly into 12 energy', () => {
  const { item, run } = setup('dhcp', 60);
  open(run); diagnose(run, 'config');
  for (const action of ['relay', 'Discover', 'Offer', 'Request', 'Acknowledge', 'pxe', 'dns', 'test']) assert.ok(run('network', action).ok, action);
  close(run);
  assert.equal(item.energy, 0);
});

test('out-of-order DORA and a lease without a boot chain cannot resolve provisioning', () => {
  const { item, run } = setup('dhcp', 60);
  open(run); diagnose(run, 'config');
  assert.equal(run('network', 'Discover').ok, false);
  run('network', 'relay');
  assert.equal(run('network', 'Offer').ok, false);
  assert.deepEqual(item.network.dora, []);
  assert.equal(run('network', 'test').ok, false);
});

test('duplicates need evidence and the matching canonical incident', () => {
  const { game, item, run } = setup('duplicate', 120);
  open(run);
  assert.equal(run('dispose', { type: 'duplicate', canonical: 'INC-1002' }).ok, false);
  run('inspect', 'journal');
  assert.equal(run('dispose', { type: 'duplicate', canonical: 'INC-1001' }).ok, false);
  assert.ok(run('dispose', { type: 'duplicate', canonical: 'INC-1002' }).ok);
  assert.equal(item.stage, 'Duplicate');
  assert.equal(item.canonical, 'INC-1002');
  assert.equal(game.xp, 45);
});

test('invalid rejection is evidence-led and cannot dismiss a valid defect', () => {
  const { item, run } = setup('invalid', 140);
  open(run); run('inspect', 'journal');
  assert.ok(run('dispose', { type: 'reject' }).ok);
  assert.equal(item.stage, 'Rejected');
  const valid = setup('software');
  open(valid.run); valid.run('inspect', 'journal');
  assert.equal(valid.run('dispose', { type: 'reject' }).ok, false);
  assert.equal(valid.item.stage, 'Open');
});

test('SLA threshold is inclusive and expired open incidents reduce compliance', () => {
  const { game, item, run } = setup();
  open(run); diagnose(run, 'hardware'); run('hardware', { component: 'optic', step: 'clean' });
  advance(game, caseFor(item).sla);
  assert.equal(item.breached, false);
  close(run);
  assert.equal(game.xp, 85);
  assert.equal(metrics(game).mttr, 85);
  assert.ok(metrics(game).sla < 100);
});

test('late closure earns no SLA bonus and critical outage minutes stop after mitigation', () => {
  const { game, item, run } = setup('software');
  advance(game, 76);
  assert.ok(item.breached);
  const before = game.outageTicks;
  open(run); diagnose(run, 'code'); run('remedy', 'rollback');
  advance(game, 4);
  assert.equal(game.outageTicks, before);
  close(run);
  assert.equal(game.xp, 70);
  assert.equal(metrics(game).uptime, '5.0');
});

test('matrix scores separately, times out, prevents XP farming, and continues after 60 rounds', () => {
  const { game } = setup();
  for (let i = 0; i < 64; i++) {
    assert.ok(command(game, null, 'matrix-start').ok);
    const card = MATRIX_CARDS[i % MATRIX_CARDS.length];
    assert.equal(game.matrix.index, i % MATRIX_CARDS.length);
    assert.ok(command(game, null, 'matrix-answer', { severity: card.severity, priority: card.priority }).ok);
  }
  assert.equal(game.xp, 120);
  command(game, null, 'matrix-start');
  advance(game, 25);
  assert.equal(game.matrix.active, false);
  assert.match(game.debriefs[0].title, /Time expired/);
  assert.equal(game.xp, 120);
});

test('shift end records unresolved SLA misses and interview-gated promotions unlock harder shifts', () => {
  const { game } = setup();
  game.xp = 3200;
  game.rankIndex = 4; // Staff Reliability Engineer (Hall 03)
  advance(game, 240);
  assert.equal(game.phase, 'ended');
  assert.equal(game.completedShifts, 1);
  assert.equal(metrics(game).sla, 0);
  assert.equal(rankFor(599).hall, '01');
  assert.equal(rankFor(600).hall, '02');
  assert.equal(rankFor(2200).hall, '03');
  assert.ok(command(game, null, 'next').ok);
  assert.equal(game.xp, 3200);
  assert.equal(game.rankIndex, 4);
  assert.equal(game.shift, 2);
  assert.equal(game.phase, 'ready');
  assert.equal(game.incidents.find(item => item.caseId === 'config').rack, 'B-05');
  command(game, null, 'start');
  advance(game, 125);
  assert.equal(game.incidents.length, 13);
  assert.equal(game.incidents.at(-1).tenant, 'Stratus cloud');
  assert.equal(caseFor(game.incidents.at(-2)).title, 'Rack B-08 lost power feed A');
});

test('valid saves resume paused and malformed versions or incidents are rejected explicitly', () => {
  const { game } = setup();
  advance(game, 8);
  const restored = restoreGame(JSON.stringify(game));
  assert.equal(restored.tick, 8);
  assert.equal(restored.paused, true);
  assert.throws(() => restoreGame('{broken'), SyntaxError);
  assert.throws(() => restoreGame(JSON.stringify({ ...game, version: 2 })), /unsupported/);
  game.incidents[0].network = null;
  assert.throws(() => restoreGame(JSON.stringify(game)), /incident data/);
});

test('a complete evidence-led shift can meet every SLA within the energy and hardware budgets', () => {
  const game = newGame();
  command(game, null, 'start');
  for (let i = 0; i < MATRIX_CARDS.length; i++) {
    command(game, null, 'matrix-start');
    const card = MATRIX_CARDS[game.matrix.index];
    command(game, null, 'matrix-answer', { severity: card.severity, priority: card.priority });
  }
  while (game.incidents.some(item => !finished(item)) || game.schedule.length) {
    for (const item of game.incidents.filter(entry => !finished(entry))) {
      const run = (action, value) => command(game, item.id, action, value);
      const info = caseFor(item);
      open(run);
      if (info.kind === 'duplicate' || info.kind === 'invalid') {
        run('inspect', 'journal');
        assert.ok(run('dispose', { type: info.kind === 'duplicate' ? 'duplicate' : 'reject', canonical: 'INC-1002' }).ok);
        continue;
      }
      diagnose(run, info.kind);
      if (['rollback', 'config'].includes(info.repair)) assert.ok(run('remedy', info.repair).ok);
      else if (['clean', 'reseat', 'replace'].includes(info.repair)) {
        for (const step of ['clean', 'reseat', 'replace']) {
          assert.ok(run('hardware', { component: info.component, step }).ok);
          if (step === info.repair) break;
        }
      } else if (info.repair === 'power') assert.ok(run('feed', 'restore-a').ok);
      else {
        const actions = info.repair === 'fabric' ? ['withdraw', 'repair-link', 'advertise', 'test'] : ['relay', 'Discover', 'Offer', 'Request', 'Acknowledge', 'pxe', 'dns', 'test'];
        for (const action of actions) assert.ok(run('network', action).ok);
      }
      close(run);
      assert.ok(item.energy >= 0);
    }
    if (game.schedule.length) advance(game, game.schedule[0].at - game.tick);
  }
  command(game, null, 'end');
  assert.deepEqual(metrics(game), { mttr: 0, sla: 100, uptime: '100.0', open: 0, resolved: 10 });
  assert.equal(game.xp, 890);
  assert.equal(game.spent, 450);
  assert.equal(game.avoided, 9300);
  assert.equal(currentRank(game).level, 1);
  assert.equal(promotionEligibility(game).eligible, true);
  assert.ok(command(game, null, 'interview-submit', { acknowledged: true, answers: [0, 1, 1] }).ok);
  assert.equal(currentRank(game).name, 'Associate Triage Engineer');
  command(game, null, 'next');
  assert.equal(currentRank(game).level, 2);
});

test('promotions enforce both XP and completed shift thresholds, require acknowledgment and passing interview, and extend mid-level tenure', () => {
  const game = newGame();
  game.xp = 300;
  assert.equal(promotionEligibility(game).eligible, false);
  assert.equal(promotionEligibility(game).shiftsNeeded, 1);
  assert.equal(command(game, null, 'interview-submit', { acknowledged: true, answers: [0, 1, 1] }).ok, false);
  game.completedShifts = 1;
  assert.equal(promotionEligibility(game).eligible, true);
  assert.equal(command(game, null, 'interview-submit', { acknowledged: false, answers: [0, 1, 1] }).ok, false);
  assert.equal(command(game, null, 'interview-submit', { acknowledged: true, answers: [2, 0, 0] }).ok, false);
  assert.equal(game.rankIndex, 0);
  assert.ok(command(game, null, 'interview-submit', { acknowledged: true, answers: [0, 1, 1] }).ok);
  assert.equal(currentRank(game).name, 'Associate Triage Engineer');
  // Mid-level SRE Triage Engineer -> Senior SRE Triage Engineer requires extended tenure (5 shifts & 1400 XP)
  game.rankIndex = 2;
  game.xp = 1300;
  game.completedShifts = 3;
  const midElig = promotionEligibility(game);
  assert.equal(midElig.next.name, 'Senior SRE Triage Engineer');
  assert.equal(midElig.eligible, false);
  assert.equal(midElig.xpNeeded, 100);
  assert.equal(midElig.shiftsNeeded, 2);
});

test('interactive CLI parses commands, explains glossary terms, and gives progressive coach hints', () => {
  const { game, item, run } = setup('optic');
  assert.match(getHint(game, item.id), /Take ownership/);
  open(run);
  assert.match(runCli(game, item.id, 'help').output, /journalctl/);
  assert.match(runCli(game, item.id, 'explain ecmp').output, /Equal-Cost Multi-Path/);
  assert.ok(runCli(game, item.id, 'journalctl').ok);
  assert.ok(runCli(game, item.id, 'show optics').ok);
  assert.equal(item.evidence.length, 2);
  assert.match(getHint(game, item.id), /Physical Hardware/);
  assert.ok(runCli(game, item.id, 'diagnose hardware').ok);
  assert.equal(item.diagnosis, 'hardware');
  assert.match(getHint(game, item.id), /Clean \/ inspect/);
});

test('academy quizzes and lesson checks award XP once and carry across shifts', () => {
  const game = newGame();
  assert.ok(command(game, null, 'lesson-check', { lessonId: 'lesson-triage', choice: 1 }).ok);
  assert.equal(game.xp, 15);
  assert.ok(command(game, null, 'lesson-check', { lessonId: 'lesson-triage', choice: 1 }).ok);
  assert.equal(game.xp, 15);
  assert.equal(command(game, null, 'quiz-answer', { quizId: 'q1', choice: 0 }).ok, false);
  assert.ok(command(game, null, 'quiz-answer', { quizId: 'q1', choice: 1 }).ok);
  assert.equal(game.xp, 30);
  command(game, null, 'start');
  command(game, null, 'end');
  command(game, null, 'next');
  assert.deepEqual(game.academy.lessons, ['lesson-triage']);
  assert.deepEqual(game.academy.quizzes, ['q1']);
});

test('onboarding completion and multi-level shadow checks award XP once and persist across shifts', () => {
  const game = newGame();
  assert.ok(command(game, null, 'onboarding-complete').ok);
  assert.equal(game.xp, 25);
  assert.ok(command(game, null, 'onboarding-complete').ok);
  assert.equal(game.xp, 25);
  assert.equal(command(game, null, 'shadow-check', { levelId: 'level1', choice: 2 }).ok, false);
  assert.ok(command(game, null, 'shadow-check', { levelId: 'level1', choice: 0 }).ok);
  assert.ok(command(game, null, 'shadow-check', { levelId: 'level2', choice: 0 }).ok);
  assert.ok(command(game, null, 'shadow-check', { levelId: 'level3', choice: 0 }).ok);
  assert.equal(game.xp, 85);
  command(game, null, 'start');
  command(game, null, 'end');
  command(game, null, 'next');
  assert.equal(game.academy.onboardingDone, true);
  assert.deepEqual(game.academy.shadowed, ['level1', 'level2', 'level3']);
});

test('live SRE assistant answers next steps, priority ranking, logs, glossary, and rank progression', () => {
  const game = newGame();
  assert.match(askAssistant(game, 'INC-1001', 'overview', 'What is my next step?').answer, /Start shift/);
  command(game, null, 'start');
  assert.match(askAssistant(game, 'INC-1001', 'overview', 'Which incident first?').answer, /INC-1002/);
  assert.match(askAssistant(game, 'INC-1001', 'diagnostics', 'Which logs should I check?').answer, /journalctl/);
  assert.match(askAssistant(game, 'INC-1001', 'overview', 'Explain ECMP').answer, /Equal-Cost Multi-Path/);
  assert.match(askAssistant(game, 'INC-1001', 'overview', 'Explain in plain English').answer, /dusty glass camera lens/);
  assert.match(askAssistant(game, 'INC-1001', 'overview', 'How do I rank up?').answer, /250 more XP/);
  const archReply = askAssistant(game, 'INC-1001', 'overview', 'How does power and cooling work in a data center?');
  assert.match(archReply.answer, /Layer 1/);
  assert.equal(archReply.actions[0].material.tab, 'architecture');
  assert.equal(archReply.actions[0].material.archLayer, 'facilities');
  assert.equal(archReply.actions[1].material.lessonId, 'lesson-power');
});

test('superpod turnup CLI commands, DCIM lookups, and JD-aligned lessons/quizzes work', () => {
  const { game, item } = setup('optic');
  assert.match(runCli(game, item.id, 'netbox').output, /RU-42 \(ToR\)/);
  assert.match(runCli(game, item.id, 'tsh ssh').output, /TELEPORT BASTION/);
  assert.match(runCli(game, item.id, 'kubectl get pods').output, /coredns/);
  assert.ok(runCli(game, item.id, 'redfish').ok);
  assert.ok(command(game, null, 'lesson-check', { lessonId: 'lesson-turnup', choice: 0 }).ok);
  assert.ok(command(game, null, 'quiz-answer', { quizId: 'q11', choice: 0 }).ok);
  const k8sReply = askAssistant(game, item.id, 'diagnostics', 'How do I use kubectl and Teleport tsh?');
  assert.equal(k8sReply.actions[1].material.lessonId, 'lesson-k8s-temporal');
  const videoReply = askAssistant(game, item.id, 'overview', 'Recommend videos on OSI and subnetting');
  assert.equal(videoReply.actions[0].material.tab, 'study');
  assert.equal(videoReply.actions[0].material.studyTrack, 'net-foundations');
  const rbReply = askAssistant(game, item.id, 'diagnostics', 'Why do we use only these 4 diagnostic logs?');
  assert.equal(rbReply.actions[0].material.tab, 'runbook');
});

test('10-module curriculum tracks tasks, gates completion on passing assignments, awards +25 XP once, and persists across saves', () => {
  const game = newGame();
  assert.ok(command(game, null, 'module-task', { moduleId: 'm1', taskIdx: 0 }).ok);
  assert.deepEqual(game.academy.modules.m1.tasks, [0]);
  assert.equal(command(game, null, 'module-complete', { moduleId: 'm1' }).ok, false);
  assert.equal(command(game, null, 'module-assign', { moduleId: 'm1', choice: 2 }).ok, false);
  assert.ok(command(game, null, 'module-assign', { moduleId: 'm1', choice: 0 }).ok);
  assert.ok(command(game, null, 'module-complete', { moduleId: 'm1' }).ok);
  assert.equal(game.xp, 25);
  assert.ok(command(game, null, 'module-complete', { moduleId: 'm1' }).ok);
  assert.equal(game.xp, 25);
  const restored = restoreGame(JSON.stringify(game));
  assert.equal(restored.academy.modules.m1.completed, true);
  assert.equal(restored.academy.modules.m1.assignmentPassed, true);
});
