import { CASES, GLOSSARY, LESSONS, MATRIX_CARDS, PROMOTION_INTERVIEWS, QUIZZES, RANKS, STAGES } from './content.js';
import { CURRICULUM_MODULES } from './modules.js';
import { SHADOW_LEVELS } from './onboarding.js';

export const VERSION = 1;
export const SHIFT_LENGTH = 240;
export const rankFor = xp => [...RANKS].reverse().find(rank => xp >= rank.xp) || RANKS[0];
export const currentRank = game => RANKS[Math.min(RANKS.length - 1, Math.max(0, game.rankIndex || 0))];
export const nextRankFor = game => RANKS[(game.rankIndex || 0) + 1] || null;
export const promotionEligibility = game => {
  const next = nextRankFor(game);
  if (!next) return { eligible: false, next: null, xpNeeded: 0, shiftsNeeded: 0 };
  const xpNeeded = Math.max(0, next.xp - game.xp);
  const shiftsNeeded = Math.max(0, next.minShifts - game.completedShifts);
  return { eligible: xpNeeded === 0 && shiftsNeeded === 0, next, xpNeeded, shiftsNeeded };
};
export const caseFor = incident => {
  const info = CASES[incident.caseId];
  return { ...info, title: info.title.replace(info.rack, incident.rack), rack: incident.rack, tenant: incident.tenant };
};
export const finished = incident => ['Closed', 'Duplicate', 'Rejected'].includes(incident.stage);

function incident(caseId, index, at) {
  return {
    id: `INC-${String(1001 + index).padStart(4, '0')}`, caseId, at, stage: 'New',
    rack: CASES[caseId].rack, tenant: 'Core platform',
    energy: 12, evidence: [], diagnosis: null, repaired: false, verified: false,
    breached: false, resolvedAt: null, steps: [], feedA: caseId !== 'power', feedB: true,
    network: { pathA: true, pathB: true, link: false, withdrawn: false, relay: false, dora: [], pxe: false, dns: false },
  };
}

export function newGame() {
  const game = {
    version: VERSION, phase: 'ready', paused: false, shift: 1, tick: 0,
    xp: 0, rankIndex: 0, budget: 12000, spent: 0, avoided: 0, outageTicks: 0, completedShifts: 0,
    incidents: [], schedule: [], events: [], debriefs: [],
    matrix: { index: 0, remaining: 25, answered: [], results: [], active: false },
    academy: { quizzes: [], lessons: [], shadowed: [], onboardingDone: false, modules: {} },
  };
  prepareShift(game);
  return game;
}

function prepareShift(game) {
  const rank = currentRank(game);
  const level = rank.hallLevel;
  const ids = ['optic', 'software', 'config', 'ram', 'network', 'dhcp', 'power', 'pcie', 'duplicate', 'invalid'];
  game.schedule = ids.map((id, i) => incident(id, i, i < 3 ? 0 : (i - 2) * (level === 0 ? 20 : 15)));
  if (level >= 1) {
    game.schedule.find(item => item.caseId === 'config').rack = 'B-05';
    game.schedule.find(item => item.caseId === 'dhcp').rack = 'B-06';
  }
  if (level === 2) {
    game.schedule.push(incident('software', 10, 125), incident('power', 11, 125), incident('network', 12, 125));
    for (const [offset, rack, tenant] of [[10, 'A-07', 'Mercury commerce'], [11, 'B-08', 'Atlas compute'], [12, 'A-08', 'Stratus cloud']]) {
      Object.assign(game.schedule[offset], { rack, tenant });
    }
  }
  game.incidents = game.schedule.filter(item => item.at === 0);
  game.schedule = game.schedule.filter(item => item.at > 0);
  game.events = [{ tick: 0, text: `Hall ${rank.hall} ready (${rank.name}). Your watch begins here.`, tone: 'info' }];
}

function log(game, text, tone = 'info') {
  game.events.unshift({ tick: game.tick, text, tone });
  game.events = game.events.slice(0, 40);
}

function result(ok, message, extra = {}) { return { ok, message, ...extra }; }
function debrief(game, item, title, explanation) {
  const content = item ? caseFor(item) : null;
  const entry = {
    title, explanation, incident: item?.id || 'RATING LAB', tick: game.tick,
    concept: content?.concept || 'Triage Engineering',
    workflow: content?.workflow || '',
  };
  game.debriefs.unshift(entry);
  game.debriefs = game.debriefs.slice(0, 40);
  log(game, title, 'warn');
  return result(false, title, { debrief: entry });
}
function spend(game, item, cost) {
  if (game.phase !== 'running' || game.paused) return result(false, 'Start or resume your shift before taking action.');
  if (finished(item)) return result(false, 'This report is already resolved.');
  if (item.energy < cost) return result(false, 'Investigation energy exhausted. Escalate for a fresh pair of eyes.');
  item.energy -= cost;
  return null;
}
function repair(game, item) {
  item.repaired = true;
  item.stage = 'Fixed';
  log(game, `${item.id}: mitigation applied. Retest before closing.`, 'good');
  return result(true, 'Mitigation applied. Move to Retest, run verification, then close.');
}
function resolveIncident(game, item, stage, xp) {
  item.stage = stage;
  item.resolvedAt = game.tick;
  const onTime = game.tick - item.at <= caseFor(item).sla && !item.breached;
  game.xp += xp + (onTime && stage === 'Closed' ? 15 : 0);
  if (stage === 'Closed') {
    const saved = caseFor(item).kind === 'hardware' ? (item.caseId === 'ram' ? 300 : 1800) : 900;
    game.avoided += saved;
  }
  log(game, `${item.id} ${stage.toLowerCase()}${onTime ? ' within SLA' : ' after SLA'}. +${xp + (onTime && stage === 'Closed' ? 15 : 0)} XP`, 'good');
  const content = caseFor(item);
  const entry = {
    title: 'Incident resolved: ' + content.title,
    explanation: `${content.root} ${content.lesson}`,
    incident: item.id, tick: game.tick,
    concept: content.concept,
    workflow: content.workflow,
  };
  game.debriefs.unshift(entry);
  game.debriefs = game.debriefs.slice(0, 40);
  return result(true, stage === 'Closed' ? 'Verified and closed. Good engineering.' : `Report ${stage.toLowerCase()} with evidence.`, { debrief: entry });
}

export function tickMatrix(game) {
  if (game.phase !== 'running' || game.paused || !game.matrix.active) return false;
  if (game.matrix.remaining > 0) {
    game.matrix.remaining--;
    if (game.matrix.remaining === 0) {
      answerMatrix(game, null, null);
      return true;
    }
  }
  return false;
}

export function advance(game, count = 1, { tickMatrixTimer = true } = {}) {
  if (game.phase !== 'running' || game.paused) return;
  for (let i = 0; i < count && game.phase === 'running'; i++) {
    game.tick++;
    const arriving = game.schedule.filter(item => item.at <= game.tick);
    game.schedule = game.schedule.filter(item => item.at > game.tick);
    for (const item of arriving) {
      game.incidents.push(item);
      log(game, `${item.id}: ${caseFor(item).title}`, 'warn');
    }
    for (const item of game.incidents) {
      if (!finished(item) && !item.breached && game.tick - item.at > caseFor(item).sla) {
        item.breached = true;
        log(game, `${item.id} breached its response SLA. Keep working to restore service.`, 'warn');
      }
    }
    if (game.incidents.some(item => {
      const info = caseFor(item);
      return !item.repaired && !finished(item) && info.severity === 1 && !['duplicate', 'invalid'].includes(info.kind);
    })) game.outageTicks++;
    if (tickMatrixTimer && game.matrix.active && game.matrix.remaining > 0) {
      game.matrix.remaining--;
      if (game.matrix.remaining === 0) answerMatrix(game, null, null);
    }
    if (game.tick >= SHIFT_LENGTH) endShift(game);
  }
}

export function metrics(game) {
  const resolved = game.incidents.filter(finished);
  const due = game.incidents.filter(item => finished(item) || item.breached || game.phase === 'ended');
  const compliant = due.filter(item => finished(item) && !item.breached && item.resolvedAt - item.at <= caseFor(item).sla);
  return {
    mttr: resolved.length ? Math.round(resolved.reduce((sum, item) => sum + item.resolvedAt - item.at, 0) / resolved.length) : 0,
    sla: due.length ? Math.round(compliant.length / due.length * 100) : 100,
    uptime: game.tick ? Math.max(0, (1 - game.outageTicks / game.tick) * 100).toFixed(1) : '100.0',
    open: game.incidents.filter(item => !finished(item)).length,
    resolved: resolved.length,
  };
}

export function endShift(game) {
  if (game.phase !== 'running') return result(false, 'No active shift to end.');
  game.phase = 'ended';
  game.paused = false;
  game.matrix.active = false;
  game.completedShifts++;
  log(game, 'Shift handed over. Review your postmortem and start the next watch.', 'good');
  return result(true, 'Shift complete. Your career progress has been saved.', { summary: true });
}

export function getHint(game, id) {
  const item = game.incidents.find(entry => entry.id === id);
  if (!item) return 'Select an active incident from the queue or click a glowing rack on the floor.';
  const info = caseFor(item);
  if (finished(item)) return `${item.id} is already resolved. Pick another open alert or practice in the Severity Lab or SRE Academy.`;
  if (item.stage === 'New') return `Step 1 (DRV Lifecycle): Click "Take ownership" to move ${item.id} from New -> Assigned.`;
  if (item.stage === 'Assigned') return `Step 2 (DRV Lifecycle): Click "Begin investigation" to move ${item.id} to Open so you can run diagnostics.`;
  if (item.stage === 'Fixed') return `Mitigation applied! Move ${item.id} to Retest so you can independently verify service health.`;
  if (item.stage === 'Retest') return item.verified ? 'Verification passed! Click "Close incident" to record MTTR and earn XP.' : 'Click "Run verification" to confirm the fix before closing.';
  if (['duplicate', 'invalid'].includes(info.kind)) {
    if (!item.evidence.includes('journal')) return info.hints[0];
    return info.hints[2];
  }
  if (item.evidence.length < 2) return info.hints[0];
  if (!item.diagnosis) return info.hints[1];
  return info.hints[2];
}

export function runCli(game, id, rawInput) {
  const text = String(rawInput || '').trim();
  if (!text) return result(false, 'Type a command or `help` to list available diagnostics.');
  const lower = text.toLowerCase();
  if (lower === 'help' || lower === '?') {
    return result(true, 'Commands listed.', {
      output: [
        'AVAILABLE SIMULATED COMMANDS:',
        '  journalctl / systemctl          - Inspect service & deployment logs (1 energy)',
        '  dmesg / edac-util               - Check kernel MCE, EDAC ECC & PCIe AER (1 energy)',
        '  ipmitool sel / redfish          - Read out-of-band BMC & Redfish health log (1 energy)',
        '  show optics / ethtool / oci     - Check optical DOM Rx/Tx dBm & ICI/CRC counters (1 energy)',
        '  kubectl / tsh / temporal / kea  - Inspect K8s pods, Teleport, Temporal & Kea DHCP (free sim)',
        '  netbox / dcim                   - Look up exact Rack, RU, Machine & Port coordinates (free)',
        '  diagnose <code|config|hardware> - Commit fault domain after 2 logs (1 energy)',
        '  hint                            - Ask the SRE coach for a step-by-step triage hint (free)',
        '  explain <term>                  - Look up any of 38 SRE/DC terms from the glossary (free)',
        '  status                          - Show current incident stage, energy & collected evidence',
      ].join('\n'),
    });
  }
  if (lower === 'hint') return result(true, 'Coach hint ready.', { output: `COACH HINT: ${getHint(game, id)}` });
  if (lower.startsWith('explain ')) {
    const query = lower.slice(8).trim();
    const match = GLOSSARY.find(entry => entry.term.toLowerCase().includes(query) || entry.short.toLowerCase().includes(query));
    if (!match) return result(false, `No glossary entry for "${query}".`, { output: `No glossary match for "${query}". Try: explain ecmp, explain mce, explain dora, explain crr.` });
    return result(true, `Explained ${match.term}.`, { output: `${match.term} (${match.short}) [${match.category}]\n${match.detail}` });
  }
  const item = game.incidents.find(entry => entry.id === id);
  if (!item) return result(false, 'Select an incident first.');
  if (lower === 'status' || lower === 'ls') {
    const info = caseFor(item);
    return result(true, 'Status printed.', {
      output: `${item.id} | ${info.title} | Rack ${info.rack} | Stage: ${item.stage} | Energy: ${item.energy}/12 | Evidence: ${item.evidence.join(', ') || 'none'} | Diagnosis: ${item.diagnosis || 'unisolated'}`,
    });
  }
  if (lower.startsWith('netbox') || lower.startsWith('dcim')) {
    const info = caseFor(item);
    const d = info.dcim || { ru: 'RU-20', machine: `node-${info.rack.toLowerCase()}`, port: 'eth0 / BMC' };
    return result(true, 'DCIM topology retrieved.', {
      output: `NETBOX / FOUNDRY DCIM LOOKUP:\n  Rack: ${info.rack} | RU: ${d.ru} | Machine: ${d.machine} | Port: ${d.port}\n  Tenant: ${info.tenant} | Service: ${info.service}\n  Use these exact coordinates in any DC Technician child work order.`,
    });
  }
  if (lower.startsWith('tsh')) {
    return result(true, 'Teleport session active.', {
      output: 'TELEPORT BASTION: Authenticated as oncall@triage-arena (prod-superpod). Ready for `kubectl`, `redfish`, and `journalctl`.',
    });
  }
  if (lower.startsWith('kubectl')) {
    const info = caseFor(item);
    return result(true, 'Kubernetes pod check complete.', {
      output: `NAMESPACE     POD                       STATUS    NOTE\nkube-system   coredns-7c65d6cfc9-x4k9   ${item.caseId === 'dhcp' ? 'CrashLoop' : 'Running  '} ${item.caseId === 'dhcp' ? 'DNS resolver unreachable' : 'Healthy'}\nturnup        kea-dhcp4-0               ${item.caseId === 'dhcp' ? 'Degraded ' : 'Running  '} ${item.caseId === 'dhcp' ? 'Relay VLAN 110 != 120' : 'Pools nominal'}\nturnup        temporal-worker-5f9b      ${info.kind === 'code' || info.kind === 'config' ? 'Warn     ' : 'Running  '} Correlate with journalctl`,
    });
  }
  if (lower.startsWith('temporal') || lower.startsWith('kea') || lower.startsWith('subiquity') || lower.startsWith('mtls') || lower.startsWith('certs')) {
    return command(game, id, 'inspect', 'journal');
  }
  if (lower.startsWith('journalctl') || lower.startsWith('systemctl')) return command(game, id, 'inspect', 'journal');
  if (lower.startsWith('dmesg') || lower.startsWith('edac')) return command(game, id, 'inspect', 'kernel');
  if (lower.startsWith('ipmitool') || lower.startsWith('bmc') || lower.startsWith('redfish')) return command(game, id, 'inspect', 'bmc');
  if (lower.startsWith('show optics') || lower.startsWith('show interfaces') || lower.startsWith('ethtool') || lower.startsWith('oci') || lower.startsWith('ici') || lower === 'optics') return command(game, id, 'inspect', 'optics');
  if (lower.startsWith('diagnose ')) return command(game, id, 'diagnose', lower.slice(9).trim());
  return result(false, `Unknown command: ${text}`, { output: `sh: ${text}: command not found. Type "help" for simulated diagnostics.` });
}

export function command(game, id, action, value) {
  if (action === 'start') {
    if (game.phase !== 'ready') return result(false, 'A shift has already started.');
    game.phase = 'running';
    log(game, 'Shift started. Three incidents need a calm pair of hands.');
    return result(true, 'You are on call. Take ownership of an incoming incident.');
  }
  if (action === 'pause') {
    if (game.phase !== 'running') return result(false, 'Start a shift first.');
    game.paused = !game.paused;
    return result(true, game.paused ? 'Shift paused. Take a breath.' : 'Back on call.');
  }
  if (action === 'end') return endShift(game);
  if (action === 'next') {
    if (game.phase !== 'ended') return result(false, 'Finish the current shift first.');
    const next = newGame();
    Object.assign(next, { xp: game.xp, rankIndex: game.rankIndex || 0, completedShifts: game.completedShifts, shift: game.shift + 1 });
    next.matrix.answered = [...game.matrix.answered];
    next.academy = {
      quizzes: [...(game.academy?.quizzes || [])],
      lessons: [...(game.academy?.lessons || [])],
      shadowed: [...(game.academy?.shadowed || [])],
      onboardingDone: !!game.academy?.onboardingDone,
      modules: JSON.parse(JSON.stringify(game.academy?.modules || {})),
    };
    prepareShift(next);
    Object.assign(game, next);
    return result(true, `Shift ${game.shift} ready. New hall access follows your promoted rank.`);
  }
  if (action === 'interview-submit') {
    const elig = promotionEligibility(game);
    if (!elig.next) return result(false, 'You already hold the highest rank: Lead Systems Architect.');
    if (!elig.eligible) return result(false, `Not yet eligible for ${elig.next.name}. Need ${elig.xpNeeded} more XP and ${elig.shiftsNeeded} more completed shift(s).`);
    const panel = PROMOTION_INTERVIEWS[elig.next.id];
    const answers = value?.answers;
    if (!panel || !Array.isArray(answers) || answers.length !== panel.questions.length || !value?.acknowledged) {
      return result(false, 'Acknowledge the interview and answer all panel questions first.');
    }
    const details = panel.questions.map((q, idx) => ({
      question: q.q,
      correct: answers[idx] === q.answer,
      why: q.why,
    }));
    const score = details.filter(d => d.correct).length;
    const passed = score >= 2;
    if (passed) {
      game.rankIndex = (game.rankIndex || 0) + 1;
      const promoted = currentRank(game);
      log(game, `PROMOTED to ${promoted.name}! (${score}/${panel.questions.length} interview score · Hall ${promoted.hall})`, 'good');
      return result(true, `Promoted to ${promoted.name}!`, { promoted, score, total: panel.questions.length, details });
    }
    log(game, `Promotion interview for ${elig.next.name} not passed (${score}/${panel.questions.length}). Review Academy & retry.`, 'warn');
    return result(false, `Panel scored ${score}/${panel.questions.length} (need 2/3 to pass). Review feedback and retry when ready.`, { score, total: panel.questions.length, details });
  }
  if (action === 'quiz-answer') {
    const quiz = QUIZZES.find(q => q.id === value?.quizId);
    if (!quiz || !Number.isInteger(value?.choice) || value.choice < 0 || value.choice >= quiz.options.length) return result(false, 'Select a valid quiz answer.');
    const correct = value.choice === quiz.answer;
    game.academy ||= { quizzes: [], lessons: [] };
    let earnedXp = 0;
    if (correct && !game.academy.quizzes.includes(quiz.id)) {
      game.academy.quizzes.push(quiz.id);
      game.xp += 15;
      earnedXp = 15;
      log(game, `Academy quiz passed (${quiz.category}). +15 XP`, 'good');
    }
    return result(correct, correct ? (earnedXp ? 'Correct! +15 XP earned.' : 'Correct! (Already mastered)') : 'Not quite — review the explanation below.', { explanation: quiz.explanation, earnedXp });
  }
  if (action === 'lesson-check') {
    const lesson = LESSONS.find(l => l.id === value?.lessonId);
    if (!lesson || !Number.isInteger(value?.choice) || value.choice < 0 || value.choice >= lesson.check.options.length) return result(false, 'Select a valid answer.');
    const correct = value.choice === lesson.check.answer;
    game.academy ||= { quizzes: [], lessons: [] };
    let earnedXp = 0;
    if (correct && !game.academy.lessons.includes(lesson.id)) {
      game.academy.lessons.push(lesson.id);
      game.xp += 15;
      earnedXp = 15;
      log(game, `Lesson mastered: ${lesson.title}. +15 XP`, 'good');
    }
    return result(correct, correct ? (earnedXp ? 'Lesson check passed! +15 XP' : 'Correct! Lesson already mastered.') : 'Try again — review the lesson above.', { explanation: lesson.check.explanation, earnedXp });
  }
  if (action === 'shadow-check') {
    const level = SHADOW_LEVELS.find(l => l.id === value?.levelId);
    if (!level || !Number.isInteger(value?.choice) || value.choice < 0 || value.choice >= level.check.options.length) return result(false, 'Select a valid answer.');
    const correct = value.choice === level.check.answer;
    game.academy ||= { quizzes: [], lessons: [], shadowed: [], onboardingDone: false };
    game.academy.shadowed ||= [];
    let earnedXp = 0;
    if (correct && !game.academy.shadowed.includes(level.id)) {
      game.academy.shadowed.push(level.id);
      game.xp += 20;
      earnedXp = 20;
      log(game, `Shadow Mode mastered: ${level.rank}. +20 XP`, 'good');
    }
    return result(correct, correct ? (earnedXp ? 'Shadow check passed! +20 XP' : 'Correct! Level already shadowed.') : 'Not quite — review the mentor notes above.', { explanation: level.check.explanation, earnedXp });
  }
  if (action === 'onboarding-complete') {
    game.academy ||= { quizzes: [], lessons: [], shadowed: [], onboardingDone: false };
    let earnedXp = 0;
    if (!game.academy.onboardingDone) {
      game.academy.onboardingDone = true;
      game.xp += 25;
      earnedXp = 25;
      log(game, 'Onboarding Tutorial completed! +25 XP', 'good');
    }
    return result(true, earnedXp ? 'Onboarding complete! +25 XP earned. Ready for on-call!' : 'Onboarding tutorial reviewed.', { earnedXp });
  }
  if (action === 'module-task') {
    const mod = CURRICULUM_MODULES.find(m => m.id === value?.moduleId);
    const idx = value?.taskIdx;
    if (!mod || !Number.isInteger(idx) || idx < 0 || idx >= mod.tasks.length) return result(false, 'Invalid module task.');
    game.academy ||= { quizzes: [], lessons: [], shadowed: [], onboardingDone: false, modules: {} };
    game.academy.modules ||= {};
    const entry = game.academy.modules[mod.id] ||= { tasks: [], assignmentPassed: false, completed: false };
    if (entry.tasks.includes(idx)) entry.tasks = entry.tasks.filter(t => t !== idx);
    else entry.tasks.push(idx);
    return result(true, `Module ${mod.num} checklist updated (${entry.tasks.length}/${mod.tasks.length}).`);
  }
  if (action === 'module-assign') {
    const mod = CURRICULUM_MODULES.find(m => m.id === value?.moduleId);
    if (!mod || !Number.isInteger(value?.choice) || value.choice < 0 || value.choice >= mod.assignment.options.length) return result(false, 'Select a valid assignment answer.');
    const correct = value.choice === mod.assignment.answer;
    game.academy ||= { quizzes: [], lessons: [], shadowed: [], onboardingDone: false, modules: {} };
    game.academy.modules ||= {};
    const entry = game.academy.modules[mod.id] ||= { tasks: [], assignmentPassed: false, completed: false };
    if (correct) entry.assignmentPassed = true;
    return result(correct, correct ? `Module ${mod.num} assignment passed! Click "Complete Module" for +25 XP.` : 'Not quite — review the explanation below and retry.', { explanation: mod.assignment.explanation });
  }
  if (action === 'module-complete') {
    const mod = CURRICULUM_MODULES.find(m => m.id === value?.moduleId);
    if (!mod) return result(false, 'Unknown module.');
    game.academy ||= { quizzes: [], lessons: [], shadowed: [], onboardingDone: false, modules: {} };
    game.academy.modules ||= {};
    const entry = game.academy.modules[mod.id] ||= { tasks: [], assignmentPassed: false, completed: false };
    if (!entry.assignmentPassed) return result(false, 'Pass the module assignment before completing this module.');
    let earnedXp = 0;
    if (!entry.completed) {
      entry.completed = true;
      entry.tasks = mod.tasks.map((_, i) => i);
      game.xp += 25;
      earnedXp = 25;
      log(game, `Module ${mod.num} completed: ${mod.title}. +25 XP`, 'good');
    }
    return result(true, earnedXp ? `Module ${mod.num} completed! +25 XP earned.` : `Module ${mod.num} already completed.`, { earnedXp });
  }
  if (action === 'matrix-start') {
    if (game.phase !== 'running' || game.paused) return result(false, 'Start or resume your shift first.');
    if (game.matrix.active) return result(false, 'A rating round is already running.');
    game.matrix.index = (game.matrix.index + (game.matrix.results.length ? 1 : 0)) % MATRIX_CARDS.length;
    game.matrix.remaining = 25;
    game.matrix.active = true;
    return result(true, '25 seconds. Rate impact separately from urgency.');
  }
  if (action === 'matrix-answer') return answerMatrix(game, value?.severity, value?.priority);
  const item = game.incidents.find(entry => entry.id === id);
  if (!item) return result(false, 'Select an incoming incident first.');
  const info = caseFor(item);
  if (game.phase !== 'running' || game.paused) return result(false, 'Start or resume your shift before taking action.');
  if (finished(item)) return result(false, 'This report is already resolved.');
  if (action === 'move') {
    if (!STAGES.includes(value)) return result(false, 'Unknown lifecycle stage.');
    if (item.stage === 'Retest' && value === 'Open') {
      item.repaired = false;
      item.verified = false;
      item.steps = [];
      item.stage = 'Open';
      log(game, `${item.id} reopened for further investigation.`);
      return result(true, 'Reopened. Investigate before applying a new fix.');
    }
    if (STAGES.indexOf(value) !== STAGES.indexOf(item.stage) + 1) return debrief(game, item, 'Follow the lifecycle, not a shortcut.', 'Take ownership, investigate, fix, retest, and verify before closing. Tickets may only advance one stage at a time.');
    if (value === 'Fixed' && !item.repaired) return result(false, 'A status change is not a fix. Apply an evidence-led mitigation first.');
    if (value === 'Closed' && !item.verified) return result(false, 'Run verification in Retest before closing.');
    if (value === 'Closed') return resolveIncident(game, item, 'Closed', 70);
    item.stage = value;
    log(game, `${item.id} moved to ${value}.`);
    return result(true, `${item.id} is now ${value}.`);
  }
  if (action === 'escalate') {
    if (item.energy > 4) return result(false, 'Use the available investigation budget before escalating (4 energy or less).');
    item.energy = Math.min(12, item.energy + 4);
    log(game, `${item.id}: specialist joined. +4 energy; 10 minutes elapsed.`, 'warn');
    advance(game, 10);
    return result(true, 'Specialist support added 4 energy. All SLAs advanced by 10 minutes.');
  }
  if (action === 'inspect') {
    if (!Object.hasOwn(info.logs, value)) return result(false, 'Unknown diagnostic source.');
    if (item.evidence.includes(value)) return result(true, 'Evidence already collected.', { output: info.logs[value] });
    const error = spend(game, item, 1);
    if (error) return error;
    item.evidence.push(value);
    log(game, `${item.id}: inspected ${value}.`);
    return result(true, 'Evidence collected.', { output: info.logs[value] });
  }
  if (item.stage !== 'Open' && !(action === 'verify' && item.stage === 'Retest')) return result(false, 'Take ownership and move this ticket to Open before investigating a fix.');
  if (action === 'diagnose') {
    if (!['code', 'config', 'hardware'].includes(value)) return result(false, 'Select code, configuration, or hardware.');
    const error = spend(game, item, 1);
    if (error) return error;
    if (item.evidence.length < 2) return debrief(game, item, 'Evidence before assumptions.', 'Correlate at least two independent diagnostic sources before isolating the fault domain.');
    if (value !== info.kind) return debrief(game, item, 'That fault domain does not match the evidence.', `${info.root} ${info.lesson}`);
    item.diagnosis = value;
    return result(true, `Fault isolated: ${value}. Choose the least disruptive remedy.`);
  }
  if (action === 'verify') {
    const error = spend(game, item, 1);
    if (error) return error;
    if (!item.repaired) return debrief(game, item, 'Verification failed.', 'A mitigation must actually restore the affected path before a retest can pass.');
    item.verified = true;
    log(game, `${item.id}: regression and service-health checks passed.`, 'good');
    return result(true, 'Verification passed. Close the ticket to record resolution and XP.');
  }
  if (action === 'dispose') {
    const error = spend(game, item, 1);
    if (error) return error;
    if (!item.evidence.includes('journal')) return debrief(game, item, 'Reproduce before disposition.', 'Inspect service logs to confirm the reported behavior and environment before rejecting or linking a duplicate.');
    if (value?.type === 'duplicate' && info.kind === 'duplicate') {
      const canonical = game.incidents.find(entry => entry.id === value.canonical && entry.caseId === 'software');
      if (!canonical) return debrief(game, item, 'Choose the matching canonical incident.', 'The duplicate shares the checkout exception and deployment version. Link it to the original checkout regression, not an unrelated alert.');
      item.canonical = canonical.id;
      return resolveIncident(game, item, 'Duplicate', 45);
    }
    if (value?.type === 'reject' && info.kind === 'invalid') return resolveIncident(game, item, 'Rejected', 45);
    return debrief(game, item, 'This report needs a different disposition.', `${info.root} ${info.lesson}`);
  }
  if (!item.diagnosis) return result(false, 'Collect evidence and isolate the fault domain at the diagnostic workbench first.');
  if (action === 'remedy') {
    const error = spend(game, item, 2);
    if (error) return error;
    if (value !== info.repair || !['rollback', 'config'].includes(value)) return debrief(game, item, 'The remedy missed the root cause.', `${info.root} ${info.lesson}`);
    return repair(game, item);
  }
  if (action === 'hardware') {
    if (!['clean', 'reseat', 'replace'].includes(value?.step) || !['optic', 'ram', 'pcie', 'mainboard'].includes(value?.component)) return result(false, 'Select a supported component and maintenance step.');
    const error = spend(game, item, 2);
    if (error) return error;
    const cost = value.step === 'replace' ? ({ optic: 300, ram: 450, pcie: 1200, mainboard: 2400 }[value.component]) : 0;
    if (game.budget < cost) return result(false, 'Replacement exceeds the remaining shift budget.');
    game.budget -= cost;
    game.spent += cost;
    if (value.component !== info.component) return debrief(game, item, 'Healthy hardware, unnecessary intervention.', `${info.root} ${cost ? `$${cost} was spent without restoring service. ` : ''}${info.lesson}`);
    const expected = ['clean', 'reseat', 'replace'][item.steps.length];
    if (value.step !== expected) return debrief(game, item, 'Use the CRR order.', 'Clean/inspect -> verify -> reseat -> verify -> replace. The least invasive effective step protects uptime and budget.');
    item.steps.push(value.step);
    if (value.step === info.repair) return repair(game, item);
    return result(true, `${value.step === 'clean' ? 'Inspection and cleaning complete' : 'Reseat complete'}; fault persists on verification. Try the next CRR step.`);
  }
  if (action === 'feed') {
    if (!['restore-a', 'disconnect-b'].includes(value)) return result(false, 'Unknown power operation.');
    const error = spend(game, item, 2);
    if (error) return error;
    if (value === 'disconnect-b' && !item.feedA) return debrief(game, item, 'Safety interlock: last healthy feed.', 'Feed B is carrying the rack. Disconnecting it would cause a full outage. Preserve B and dispatch qualified facilities staff to restore feed A.');
    if (info.repair !== 'power' || value !== 'restore-a') return result(false, 'No feed restoration is required on this incident.');
    item.feedA = true;
    return repair(game, item);
  }
  if (action === 'network') {
    const allowed = ['withdraw', 'repair-link', 'advertise', 'relay', 'Discover', 'Offer', 'Request', 'Acknowledge', 'pxe', 'dns', 'test'];
    if (!allowed.includes(value)) return result(false, 'Unknown network operation.');
    const error = spend(game, item, 1);
    if (error) return error;
    const net = item.network;
    if (info.repair === 'fabric') {
      if (value === 'withdraw') { net.pathB = false; net.withdrawn = true; }
      else if (value === 'repair-link') {
        if (!net.withdrawn || net.pathB) return debrief(game, item, 'Withdraw the broken next hop first.', 'Remove the black-hole route before repairing the failed physical path.');
        net.link = true;
      } else if (value === 'advertise') {
        if (!net.link) return debrief(game, item, 'Do not advertise an untested path.', 'Spine B needs a repaired, healthy uplink before it can rejoin ECMP.');
        net.pathB = true;
      } else if (value === 'test' && net.pathA && net.pathB && net.link) return repair(game, item);
      else return debrief(game, item, 'The fabric is not healthy yet.', 'Withdraw spine B, repair and test its uplink, re-advertise it, then probe both ECMP paths.');
      return result(true, 'Fabric state updated. Verify both healthy paths after repair.');
    }
    if (info.repair === 'boot') {
      if (value === 'relay') net.relay = true;
      else if (['Discover', 'Offer', 'Request', 'Acknowledge'].includes(value)) {
        if (!net.relay) return debrief(game, item, 'No DHCP offer can cross the wrong VLAN.', 'Correct the DHCP relay to provisioning VLAN 120 before replaying DORA.');
        const expected = ['Discover', 'Offer', 'Request', 'Acknowledge'][net.dora.length];
        if (value !== expected) return debrief(game, item, 'DORA handshake out of order.', `The next packet should be ${expected || 'a new validation probe'}. Discover finds a server; Offer proposes a lease; Request selects it; Acknowledge confirms it.`);
        net.dora.push(value);
      } else if (value === 'pxe' || value === 'dns') {
        if (net.dora.length !== 4) return debrief(game, item, 'Addressing comes first.', 'Complete DORA before validating the boot target and resolver.');
        net[value] = true;
      } else if (value === 'test' && net.dora.length === 4 && net.pxe && net.dns) return repair(game, item);
      else return debrief(game, item, 'The boot chain is incomplete.', 'Correct relay -> DORA -> PXE boot filename -> DNS -> end-to-end probe.');
      return result(true, 'Provisioning state updated.');
    }
    return result(false, 'This incident does not require network reconfiguration.');
  }
  return result(false, 'Unknown action.');
}

function answerMatrix(game, severity, priority) {
  if (game.phase !== 'running' || game.paused || !game.matrix.active) return result(false, 'Start an active rating round first.');
  const card = MATRIX_CARDS[game.matrix.index];
  const correct = severity === card.severity && priority === card.priority;
  const first = !game.matrix.answered.includes(game.matrix.index);
  game.matrix.active = false;
  game.matrix.results.push(correct);
  game.matrix.results = game.matrix.results.slice(-60);
  if (correct && first) {
    game.xp += 20;
    game.matrix.answered.push(game.matrix.index);
  }
  const title = severity === null ? 'Time expired. Separate impact from urgency.' : correct ? `Correct: S${card.severity} / P${card.priority}${first ? ' +20 XP' : ' (practice)'}` : `Expected S${card.severity} / P${card.priority}.`;
  const entry = { title, explanation: card.why, incident: 'RATING LAB', tick: game.tick };
  game.debriefs.unshift(entry);
  game.debriefs = game.debriefs.slice(0, 40);
  return result(correct, title, { debrief: entry });
}

export function restoreGame(raw) {
  const game = JSON.parse(raw);
  const validNumber = value => Number.isFinite(value) && value >= 0;
  if (!game || game.version !== VERSION || !['ready', 'running', 'ended'].includes(game.phase)
    || !['tick', 'xp', 'shift', 'budget', 'spent', 'avoided', 'outageTicks', 'completedShifts'].every(key => validNumber(game[key]))
    || game.tick > SHIFT_LENGTH || typeof game.paused !== 'boolean'
    || !Array.isArray(game.incidents) || !Array.isArray(game.schedule) || !Array.isArray(game.events) || !Array.isArray(game.debriefs)
    || !game.matrix || !Array.isArray(game.matrix.answered) || !Array.isArray(game.matrix.results)
    || !Number.isInteger(game.matrix.index) || game.matrix.index < 0 || game.matrix.index >= MATRIX_CARDS.length
    || !validNumber(game.matrix.remaining) || typeof game.matrix.active !== 'boolean') throw new Error('Saved career has an unsupported or invalid format.');
  const ids = new Set();
  for (const item of [...game.incidents, ...game.schedule]) {
    if (!item || !CASES[item.caseId] || typeof item.id !== 'string' || !/^INC-\d{4}$/.test(item.id) || ids.has(item.id)
      || ![...STAGES, 'Duplicate', 'Rejected'].includes(item.stage)
      || typeof item.rack !== 'string' || !/^[AB]-0[1-8]$/.test(item.rack) || typeof item.tenant !== 'string'
      || !validNumber(item.energy) || item.energy > 12 || !validNumber(item.at)
      || !Array.isArray(item.evidence) || item.evidence.some(key => !Object.hasOwn(CASES[item.caseId].logs, key))
      || !Array.isArray(item.steps) || item.steps.some(step => !['clean', 'reseat', 'replace'].includes(step))
      || ![null, 'code', 'config', 'hardware'].includes(item.diagnosis)
      || !item.network || !Array.isArray(item.network.dora) || item.network.dora.some(packet => !['Discover', 'Offer', 'Request', 'Acknowledge'].includes(packet))
      || !['repaired', 'verified', 'breached', 'feedA', 'feedB'].every(key => typeof item[key] === 'boolean')
      || (item.resolvedAt !== null && !validNumber(item.resolvedAt))
      || !['pathA', 'pathB', 'link', 'withdrawn', 'relay', 'pxe', 'dns'].every(key => typeof item.network[key] === 'boolean')) throw new Error('Saved incident data is incomplete or invalid.');
    ids.add(item.id);
  }
  if (game.events.some(entry => !entry || typeof entry.text !== 'string' || !validNumber(entry.tick) || !['info', 'warn', 'good'].includes(entry.tone))
    || game.debriefs.some(entry => !entry || typeof entry.title !== 'string' || typeof entry.explanation !== 'string' || typeof entry.incident !== 'string' || !validNumber(entry.tick))
    || game.matrix.answered.some(index => !Number.isInteger(index) || index < 0 || index >= MATRIX_CARDS.length)) throw new Error('Saved journal data is invalid.');
  game.rankIndex = Number.isInteger(game.rankIndex) && game.rankIndex >= 0 && game.rankIndex < RANKS.length ? game.rankIndex : 0;
  const restoredModules = {};
  if (game.academy?.modules && typeof game.academy.modules === 'object') {
    for (const mod of CURRICULUM_MODULES) {
      const m = game.academy.modules[mod.id];
      if (m && typeof m === 'object') {
        restoredModules[mod.id] = {
          tasks: Array.isArray(m.tasks) ? m.tasks.filter(i => Number.isInteger(i) && i >= 0 && i < mod.tasks.length) : [],
          assignmentPassed: !!m.assignmentPassed,
          completed: !!m.completed,
        };
      }
    }
  }
  game.academy = {
    quizzes: Array.isArray(game.academy?.quizzes) ? game.academy.quizzes.filter(id => QUIZZES.some(q => q.id === id)) : [],
    lessons: Array.isArray(game.academy?.lessons) ? game.academy.lessons.filter(id => LESSONS.some(l => l.id === id)) : [],
    shadowed: Array.isArray(game.academy?.shadowed) ? game.academy.shadowed.filter(id => SHADOW_LEVELS.some(l => l.id === id)) : [],
    onboardingDone: !!game.academy?.onboardingDone,
    modules: restoredModules,
  };
  if (game.phase === 'running') game.paused = true;
  return game;
}
