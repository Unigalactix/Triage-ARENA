import { academyMarkup } from './academy.js';
import { askAssistant, assistantMarkup } from './assistant.js';
import { CAMPUS_ZONES, campusViewMarkup } from './campus.js';
import { GUIDE, MATRIX_CARDS, PROMOTION_INTERVIEWS, RANKS, STAGES } from './content.js';
import { advance, caseFor, command, currentRank, finished, getHint, metrics, newGame, promotionEligibility, restoreGame, runCli, SHIFT_LENGTH, tickMatrix } from './engine.js';
import { floorMapMarkup, nearestInteractable, rackCutawayMarkup, rackPositions } from './floor.js';
import { ONBOARDING_STEPS, onboardingBannerMarkup, SHADOW_LEVELS, shadowModeMarkup } from './onboarding.js';
import { isMuted, playSfx, toggleMute } from './sfx.js';
import { LIVE_SPACES, liveSpaceMarkup, nearestSpaceStation } from './spaces.js';

const STORAGE = 'triage-arena.career.v1';
const $ = selector => document.querySelector(selector);
const escape = text => String(text).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const money = amount => '$' + amount.toLocaleString('en-US');
const time = tick => {
  const hour24 = 9 + Math.floor(tick / 60);
  const hour12 = hour24 > 12 ? hour24 - 12 : hour24;
  const suffix = hour24 >= 12 ? 'PM' : 'AM';
  return `${hour12}:${String(tick % 60).padStart(2, '0')} ${suffix}`;
};

let game = newGame();
let view = 'overview';
let selected = 'INC-1001';
let output = '';
let component = 'optic';
let saveError = '';
let toastTimer;
let bootError = '';
let drawerOpen = true;
let floorMode = 'hall'; // 'hall' | 'campus' | 'space'
let campusState = { zoneId: 'server-hall', flows: { power: true, cooling: true, fiber: true } };
let spaceState = { spaceId: 'substation', stationId: '' };
let investigationOpen = false;
let beginnerMode = true;
let speedMode = 1; // 1 = Real-Time (10 real min = 1 sim hr; 40 min shift), 10 = Fast Drill (4 min shift)
let realSecCounter = 0;
let cliHistory = [];
const TECH_HOME = { x: 118, y: 255 };
let player = { x: 405, y: 272, tx: 405, ty: 272 };
let tech = { x: TECH_HOME.x, y: TECH_HOME.y, tx: TECH_HOME.x, ty: TECH_HOME.y, active: false, rack: '', task: '', status: '', phase: 'Standby at Tech Bay', anim: 'idle' };
let rackUi = { doorOpen: true, anim: 'idle', stepType: '' };
let techTimers = [];
let keys = new Set();
let academyState = { tab: 'runbook', archLayer: 'facilities', studyTrack: 'All', studyQuery: '', cmdQuery: '', moduleFilter: 'All', moduleFeedback: {}, openLessonId: '', glossaryQuery: '', glossaryCategory: 'All', quizFeedback: {}, lessonFeedback: {} };
let onboarding = { active: false, step: 0 };
let shadowState = { levelId: 'level1', stepIndex: 0, playing: false, feedback: {} };
let shadowTimer = null;
let assistantState = {
  open: false,
  messages: [{ role: 'bot', text: 'Hi engineer! I watch your live shift state. Ask me **"What is my next step?"**, **"Which incident first?"**, **"Which logs should I check?"**, or **"Explain ECMP / MCE / CRR"** anytime!', actions: [] }],
};

try {
  const saved = localStorage.getItem(STORAGE);
  if (saved) game = restoreGame(saved);
} catch (error) {
  bootError = `Your saved career could not be loaded: ${error.message} A fresh session is shown. The existing save will not be overwritten until you choose Reset career.`;
  saveError = bootError;
}

const paths = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  board: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16m6-16v16M5.5 9h1m5-1h1m5 5h1"/>',
  matrix: '<path d="M4 20V4m0 16h16M8 16l4-5 4 2 4-7"/><path d="m16 6h4v4"/>',
  terminal: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="m7 9 3 3-3 3m6 0h4"/>',
  server: '<rect x="4" y="3" width="16" height="7" rx="2"/><rect x="4" y="14" width="16" height="7" rx="2"/><path d="M8 6.5h.01M8 17.5h.01M12 6.5h5m-5 11h5"/>',
  network: '<rect x="8" y="2" width="8" height="6" rx="1"/><rect x="2" y="16" width="7" height="6" rx="1"/><rect x="15" y="16" width="7" height="6" rx="1"/><path d="M12 8v4m-7 4v-4h14v4"/>',
  book: '<path d="M12 5C8 2 4 3 2 4v15c4-2 7-1 10 1 3-2 6-3 10-1V4c-4-2-7-1-10 1Zm0 0v15"/>',
  bolt: '<path d="m13 2-9 12h7l-1 8 10-12h-7z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  arrow: '<path d="M5 12h14m-5-5 5 5-5 5"/>',
  back: '<path d="M19 12H5m5 5-5-5 5-5"/>',
  shield: '<path d="m12 2 9 4v6c0 5-9 10-9 10S3 17 3 12V6z"/><path d="m8 12 3 3 5-6"/>',
  activity: '<path d="M2 12h5l3-8 4 16 3-8h5"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  play: '<path d="m8 4 12 8-12 8z"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-1 .5-1 1-1 2M12 17h.01"/>',
  coin: '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 4 16 4 16 0V6M4 12v6c0 4 16 4 16 0"/>',
  flag: '<path d="M5 22V3m0 1c5-5 9 5 15 0v10c-6 5-10-5-15 0"/>',
  expand: '<path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>',
  sound: '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a9 9 0 0 1 0 14"/>',
  mute: '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="m22 9-6 6m0-6 6 6"/>',
  bulb: '<path d="M9 18h6m-5 4h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2Z"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
};
const icon = (name, cls = '') => `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.grid}</svg>`;
const navs = [
  ['overview', 'grid', 'Mission control', '1'],
  ['board', 'board', 'Defect lifecycle', '2'],
  ['matrix', 'matrix', 'Severity lab', '3'],
  ['diagnostics', 'terminal', 'Diagnostics', '4'],
  ['hall', 'server', 'Data center', '5'],
  ['network', 'network', 'Network lab', '6'],
  ['guide', 'book', 'Field guide', '7'],
  ['shadow', 'eye', 'Shadow mode', '8'],
];
const button = (text, action, cls = 'btn', extra = '') => `<button class="${cls}" data-action="${action}" ${extra}>${text}</button>`;
const badge = item => `<span class="severity sev-${caseFor(item).severity}">S${caseFor(item).severity}</span>`;
const selectedItem = () => game.incidents.find(item => item.id === selected) || game.incidents[0];

function save() {
  if (bootError) return;
  try {
    localStorage.setItem(STORAGE, JSON.stringify(game));
    if (saveError) { saveError = ''; render(); }
  } catch (error) {
    if (!saveError) {
      saveError = `Autosave unavailable: ${error.message} Keep this tab open to retain your progress.`;
      render();
    }
  }
}

function toast(message, error = false) {
  const element = $('#toast');
  element.textContent = message;
  element.className = `toast ${error ? 'error' : ''}`;
  element.hidden = false;
  $('#announcer').textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { element.hidden = true; }, 4800);
}

function dialog(title, body, footer = '') {
  const modal = $('#modal');
  modal.innerHTML = `<div class="modal-head"><span class="eyebrow">TRIAGE ARENA / FIELD NOTES</span><button class="icon-btn" data-action="close-modal" aria-label="Close dialog">${icon('close')}</button></div><h2 id="modal-title">${escape(title)}</h2>${body}<div class="modal-footer">${footer || button('Back to the shift ' + icon('arrow'), 'close-modal', 'btn primary')}</div>`;
  if (!modal.open) modal.showModal();
}

function feedback(result) {
  save();
  render();
  if (result.debrief) {
    playSfx(result.ok ? 'success' : 'warn');
    const d = result.debrief;
    dialog(d.title, `<p class="modal-meta">${escape(d.incident)} · ${escape(d.concept || 'POSTMORTEM DEBRIEF')}</p><p class="debrief-text">${escape(d.explanation)}</p>${d.workflow ? `<div class="workflow-box"><span>OPTIMAL WORKFLOW</span><p>${escape(d.workflow)}</p></div>` : ''}<div class="callout">${icon('book')} The best fix is the smallest one supported by evidence.</div>`);
  } else if (result.summary) {
    playSfx('levelup');
    showSummary();
  } else {
    playSfx(result.ok ? 'click' : 'warn');
    toast(result.message, !result.ok);
  }
}

function syncOnboardingProgress() {
  if (!onboarding.active) return;
  const inc = game.incidents.find(entry => entry.id === 'INC-1001');
  if (onboarding.step === 0 && game.phase === 'running') onboarding.step = 1;
  if (onboarding.step === 1 && inc && inc.stage === 'Open') onboarding.step = 2;
  if (onboarding.step === 2 && inc && inc.diagnosis === 'hardware') onboarding.step = 3;
  if (onboarding.step === 3 && inc && inc.repaired) onboarding.step = 4;
}

function stopShadowPlay() {
  shadowState.playing = false;
  if (shadowTimer) { clearInterval(shadowTimer); shadowTimer = null; }
}

function toggleShadowPlay() {
  if (shadowState.playing) { stopShadowPlay(); render(); return; }
  const level = SHADOW_LEVELS.find(l => l.id === shadowState.levelId) || SHADOW_LEVELS[0];
  if (shadowState.stepIndex >= level.steps.length - 1) shadowState.stepIndex = 0;
  shadowState.playing = true;
  render();
  shadowTimer = setInterval(() => {
    if (view !== 'shadow') { stopShadowPlay(); return; }
    const activeLevel = SHADOW_LEVELS.find(l => l.id === shadowState.levelId) || SHADOW_LEVELS[0];
    if (shadowState.stepIndex < activeLevel.steps.length - 1) {
      shadowState.stepIndex++;
      playSfx('click');
      render();
    } else {
      stopShadowPlay();
      playSfx('success');
      render();
    }
  }, 3500);
}

function act(action, value) {
  const res = command(game, selectedItem()?.id, action, value);
  syncOnboardingProgress();
  feedback(res);
}

function showInterviewInvite() {
  const elig = promotionEligibility(game);
  if (!elig.next) { toast('You already hold the highest rank: Lead Systems Architect.'); return; }
  if (!elig.eligible) {
    dialog(`Not Yet Eligible for L${elig.next.level} ${elig.next.name}`, `<p class="debrief-text">Promotions require both proven shift tenure and XP before entering the promotion interview panel.</p><div class="summary-stats"><div><strong>${game.xp} / ${elig.next.xp}</strong><span>XP required</span></div><div><strong>${game.completedShifts} / ${elig.next.minShifts}</strong><span>completed shifts</span></div><div><strong>Hall ${elig.next.hall}</strong><span>unlocked access</span></div></div><div class="callout">${icon('flag')} Complete ${elig.shiftsNeeded} more shift(s) and earn ${elig.xpNeeded} more XP to unlock your interview invitation.</div>`);
    return;
  }
  const panel = PROMOTION_INTERVIEWS[elig.next.id];
  dialog(`Promotion Interview Invitation: L${elig.next.level} ${panel.target}`, `
    <p class="modal-meta">PANEL INTERVIEWER · ${escape(panel.interviewer)}</p>
    <p class="debrief-text">Congratulations! You met both thresholds (**${game.xp} / ${elig.next.xp} XP** and **${game.completedShifts} / ${elig.next.minShifts} Shifts**) to interview for <strong>L${elig.next.level} ${escape(panel.target)}</strong>.</p>
    <div class="workflow-box"><span>ROLE SCOPE &amp; UNLOCK</span><p>${escape(elig.next.unlock)} — ${escape(panel.brief)}</p></div>
    <div class="callout">${icon('shield')} Pass at least <strong>2 of 3</strong> real-world triage panel questions to finalize your promotion. You can pause and review the Field Guide anytime before acknowledging.</div>
  `, button('Not yet (Review Field Guide)', 'close-modal', 'btn secondary') + button('I Acknowledge & Begin Interview ' + icon('arrow'), 'interview-ack', 'btn primary'));
}

function showInterviewQuestions() {
  const elig = promotionEligibility(game);
  if (!elig.eligible || !elig.next) { showInterviewInvite(); return; }
  const panel = PROMOTION_INTERVIEWS[elig.next.id];
  const formHtml = `
    <p class="modal-meta">LIVE PROMOTION PANEL · L${elig.next.level} ${escape(panel.target)} · ${escape(panel.interviewer)}</p>
    <form id="interview-form" class="interview-form">
      ${panel.questions.map((q, qi) => `<fieldset class="interview-q">
        <legend><span>Q${qi + 1}</span> ${escape(q.q)}</legend>
        ${q.options.map((opt, oi) => `<label class="interview-opt"><input type="radio" name="iq${qi}" value="${oi}" required><span>${escape(opt)}</span></label>`).join('')}
      </fieldset>`).join('')}
      <div class="modal-footer">
        ${button('Cancel', 'close-modal', 'btn secondary')}
        <button type="submit" class="btn primary">Submit Interview Panel ${icon('arrow')}</button>
      </div>
    </form>`;
  const modal = $('#modal');
  modal.innerHTML = `<div class="modal-head"><span class="eyebrow">TRIAGE ARENA · PROMOTION PANEL</span><button class="icon-btn" data-action="close-modal" aria-label="Close dialog">${icon('close')}</button></div><h2 id="modal-title">Interview for L${elig.next.level} ${escape(panel.target)}</h2>${formHtml}`;
  if (!modal.open) modal.showModal();
}

function toggleFullscreen() {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => toast('Fullscreen blocked by browser policy.', true));
  else document.exitFullscreen?.();
}

function render() {
  const prevWsScroll = $('.ws-body')?.scrollTop || 0;
  const prevTermScroll = $('#terminal-scroll')?.scrollTop || 0;
  const prevAssistantScroll = $('#assistant-scroll')?.scrollTop || 0;
  const focused = document.activeElement;
  const preserveFocus = focused?.closest('#app');
  const focusId = preserveFocus ? focused.id : '';
  const focusAction = preserveFocus ? focused.dataset.action : null;
  const focusValue = preserveFocus ? focused.dataset.value : null;
  const rank = currentRank(game);
  const elig = promotionEligibility(game);
  const next = elig.next;
  const pct = next ? Math.min(100, Math.round((game.xp - rank.xp) / (next.xp - rank.xp) * 100)) : 100;
  const data = metrics(game);
  const urgent = game.incidents.find(item => !finished(item) && !item.repaired && caseFor(item).severity <= 2);

  $('#app').innerHTML = `
    <div class="game-shell">
      <header class="hud">
        <div class="hud-left">
          <a class="brand" href="#overview" data-view="overview" aria-label="Triage ARENA mission control">
            <span class="brand-mark">T<span>›</span></span>
            <span>triage<span class="brand-arena">ARENA<span class="brand-dot">.</span></span></span>
          </a>
          <div class="shift-pill page-heading">
            <span class="tiny-dot"></span>
            <span>SHIFT ${String(game.shift).padStart(2, '0')} · HALL ${rank.hall}</span>
          </div>
          <button class="career-pill ${elig.eligible ? 'eligible' : ''}" data-action="open-interview" title="${elig.eligible ? `Eligible for L${next.level} ${next.name} Interview! Click to acknowledge.` : next ? `Next interview: L${next.level} ${next.name} (${next.xp} XP & ${next.minShifts} shifts)` : 'Top rank reached'}">
            <div class="career-top"><strong>L${rank.level} ${rank.name}</strong><span>${elig.eligible ? 'INTERVIEW READY!' : `${game.xp} XP`}</span></div>
            <div class="progress"><span style="width:${pct}%"></span></div>
          </button>
        </div>

        <div class="hud-kpis" aria-label="Live shift metrics">
          <div class="kpi" title="Mean Time to Resolution: average minutes taken to fix each issue"><span>MTTR</span><strong><b data-stat="mttr">${data.mttr || '--'}</b>m</strong></div>
          <div class="kpi" title="Service Level Agreement: % of issues fixed before their deadline"><span>SLA</span><strong><b data-stat="sla">${data.sla}</b>%</strong></div>
          <div class="kpi" title="Money saved by diagnosing properly instead of buying unnecessary hardware"><span>SAVED</span><strong data-stat="avoided">${money(game.avoided)}</strong></div>
          <div class="kpi" title="Percentage of your shift that critical customer services stayed online"><span>UPTIME</span><strong><b data-stat="uptime">${data.uptime}</b>%</strong></div>
        </div>

        <div class="hud-right">
          <div class="shift-clock" title="Real-Time Shift: 10 real min = 1 sim hour (40 real min total). Click speed to toggle 10x fast drill.">${icon('clock')} <strong data-clock>${time(game.tick)}</strong><span>– 1:00 PM</span><small data-shift-left>${Math.ceil((SHIFT_LENGTH - game.tick) * (speedMode === 1 ? 10 : 1) / 60)}m real</small></div>
          <button class="speed-btn" data-action="toggle-speed" title="Switch between 1x Real-Time (10 min = 1 hr, 40m shift) and 10x Fast Drill">${speedMode === 1 ? '1x · 40m' : '10x · 4m'}</button>
          ${game.phase === 'ready' ? button(icon('play') + ' Start shift', 'briefing', 'btn primary') : game.phase === 'ended' ? button('Shift report ' + icon('arrow'), 'summary', 'btn primary') : `${button(icon(game.paused ? 'play' : 'pause') + (game.paused ? ' Resume' : ' Pause'), 'pause', 'btn secondary')}${button('End shift', 'end-confirm', 'text-btn nowrap')}`}
          <button class="beginner-toggle ${beginnerMode ? 'on' : ''}" data-action="toggle-beginner" aria-pressed="${beginnerMode}" title="Toggle plain-English translations and everyday analogies for beginners">${icon('book')} <span>${beginnerMode ? 'Plain English: ON' : 'Plain English: OFF'}</span></button>
          <button class="icon-btn" data-action="sound" aria-label="${isMuted() ? 'Unmute sound effects' : 'Mute sound effects'}" title="${isMuted() ? 'Unmute SFX' : 'Mute SFX'}">${icon(isMuted() ? 'mute' : 'sound')}</button>
          <button class="icon-btn" data-action="fullscreen" aria-label="Toggle fullscreen" title="Toggle Fullscreen (F)">${icon('expand')}</button>
          <button class="icon-btn" data-action="how-to" aria-label="How to play" title="How to play">${icon('help')}</button>
        </div>
      </header>

      <main id="main" class="game-stage ${view === 'overview' ? 'floor-mode' : 'workstation-mode'}" tabindex="-1">
        ${saveError ? `<div class="save-error" role="alert">${escape(saveError)} ${button('Reset career', 'reset', 'text-btn')}</div>` : ''}
        ${game.phase === 'running' && game.paused ? `<div class="pause-banner">${icon('pause')} Shift paused. Your clock, SLAs, and rating timer are frozen. ${button('Resume shift', 'pause', 'text-btn')}</div>` : ''}
        ${onboarding.active ? onboardingBannerMarkup(onboarding.step, icon, button) : ''}

        ${view === 'overview' ? floorStage(data, rank, urgent) : workstationStage()}
      </main>

      <nav class="game-dock" aria-label="Main navigation">
        ${navs.map(([id, glyph, label, key]) => `<button data-view="${id}" class="dock-btn ${view === id ? 'active' : ''}" ${view === id ? 'aria-current="page"' : ''}>
          <kbd>${key}</kbd>
          ${icon(glyph)}
          <span>${label}</span>
          ${id === 'board' && data.open ? `<span class="dock-badge">${data.open}</span>` : ''}
        </button>`).join('')}
      </nav>
      ${assistantMarkup(assistantState, icon)}
    </div>`;

  const wsBody = $('.ws-body');
  if (wsBody) wsBody.scrollTop = prevWsScroll;
  const termBox = $('#terminal-scroll');
  if (termBox) termBox.scrollTop = prevTermScroll;
  const assistantBox = $('#assistant-scroll');
  if (assistantBox) assistantBox.scrollTop = prevAssistantScroll;

  if (focusId) document.getElementById(focusId)?.focus({ preventScroll: true });
  else if (focusAction) {
    const same = [...document.querySelectorAll('#app [data-action]')].find(element => element.dataset.action === focusAction && element.dataset.value === focusValue && !element.disabled);
    const nextBtn = same || (focusAction === 'move' ? $('.context-actions button:not(:disabled)') : null);
    nextBtn?.focus({ preventScroll: true });
  }
}

function floorStage(data, rank, urgent) {
  if (floorMode === 'campus') return campusViewMarkup(game, campusState, icon);
  if (floorMode === 'space' && LIVE_SPACES[spaceState.spaceId]) return liveSpaceMarkup(game, spaceState.spaceId, player, spaceState.stationId, icon);
  return `<div class="floor-world">
    <div class="floor-canvas-wrap">
      <div class="floor-mode-switch">
        <button class="mode-pill active" data-action="set-floor-mode" data-value="hall">${icon('server')} Server Hall Floor</button>
        <button class="mode-pill" data-action="set-floor-mode" data-value="campus">${icon('grid')} Whole Data Center (360° Tour)</button>
      </div>
      ${urgent && game.phase === 'running' ? `<button class="pager-pill" data-incident="${urgent.id}"><span class="pager-dot"></span><strong>PAGER · ${urgent.id}:</strong> ${escape(caseFor(urgent).title)} <span>(Rack ${caseFor(urgent).rack})</span> ${icon('arrow')}</button>` : ''}
      ${floorMapMarkup(game, selectedItem(), player, true, tech)}
      <div class="floor-controls-hint">
        <span><kbd>WASD</kbd> / <kbd>Arrows</kbd> or <strong>Click</strong> to walk</span>
        <span><kbd>E</kbd> Interact</span>
        <span><kbd>1</kbd>–<kbd>7</kbd> Stations</span>
        <span><kbd>F</kbd> Fullscreen</span>
      </div>
      <div class="floor-legend">
        <span><i class="legend-dot green"></i> Healthy</span>
        <span><i class="legend-dot orange"></i> Alert</span>
        <span><i class="legend-dot red"></i> S1 Critical</span>
        <span>HALL ${rank.hall} · ${Math.round(game.tick / SHIFT_LENGTH * 100)}% SHIFT</span>
      </div>
    </div>

    <aside class="floor-drawer ${drawerOpen ? 'open' : 'collapsed'}">
      <button class="drawer-toggle" data-action="toggle-drawer" aria-label="${drawerOpen ? 'Collapse mission panel' : 'Expand mission panel'}">${drawerOpen ? '›' : '‹'}</button>
      <div class="drawer-inner">
        <div class="drawer-hero">
          <span class="eyebrow"><span class="tiny-dot"></span> ON-CALL SIMULATOR</span>
          <h1>Keep the lights on.</h1>
          <p>Walk the data hall, inspect live telemetry, and resolve incidents before SLAs expire.</p>
        </div>

        <div class="drawer-section">
          <div class="drawer-head"><h2>Incoming queue <span class="count-badge">${data.open}</span></h2><button class="text-btn" data-view="board">DRV Board ${icon('arrow')}</button></div>
          ${queueMarkup()}
        </div>

        <div class="drawer-section">
          <div class="drawer-head"><h2>On the radar</h2><button class="text-btn" data-action="journal">Postmortems ${icon('arrow')}</button></div>
          <div class="activity-feed">${game.events.slice(0, 4).map(entry => `<div class="activity-entry"><span class="activity-marker ${entry.tone}"></span><div><p>${escape(entry.text)}</p><small>${time(entry.tick)}</small></div></div>`).join('')}</div>
        </div>

        <div class="drawer-footer">
          <div class="drawer-cta-row">
            ${button(icon('bulb') + (game.academy?.onboardingDone ? ' Replay Onboarding' : ' Onboarding Tour'), 'ob-start', 'btn secondary')}
            <button class="btn secondary" data-view="shadow">${icon('eye')} Shadow Mode</button>
          </div>
          <button class="btn secondary full-w" data-view="guide">${icon('book')} Open SRE Academy &amp; Quizzes</button>
        </div>
      </div>
    </aside>
  </div>`;
}

function workstationStage() {
  const titles = {
    board: ['Every defect has a journey.', 'Drag tickets across DRV stages, link duplicates, and verify before closing.'],
    matrix: ['Impact is not urgency.', 'Separate technical severity (S1–S4) from business priority (P1–P3) under pressure.'],
    diagnostics: ['Follow the evidence.', 'Run simulated Linux & BMC commands to isolate code, config, or physical hardware.'],
    hall: ['Where cloud meets metal.', 'Inspect the 12U server rack cutaway, execute CRR maintenance, and protect A/B power.'],
    network: ['Find the path forward.', 'Eliminate ECMP black holes and repair the DHCP DORA -> PXE -> DNS boot chain.'],
    guide: ['SRE Academy & Field Guide.', 'Interactive lessons, certification quizzes (+15 XP), and searchable infrastructure glossary.'],
    shadow: ['Shadow Mode · Watch All 3 Triage Levels.', 'Shadow a Junior Analyst, SRE Triage Engineer, or Lead Systems Architect live to see how experts diagnose and decide.'],
  };
  const [heading, subtitle] = titles[view];
  return `<div class="workstation-shell">
    <div class="ws-header">
      <div>
        <h1>${heading}</h1>
        <p>${subtitle}</p>
      </div>
      <div class="ws-actions">
        ${button(icon('back') + ' Back to Floor (Esc)', 'go-overview', 'btn secondary')}
      </div>
    </div>
    <div class="ws-body">
      ${({ board, matrix, diagnostics, hall, network, guide, shadow })[view]()}
    </div>
  </div>`;
}

function queueMarkup() {
  const active = game.incidents.filter(item => !finished(item));
  if (!active.length) return `<div class="empty-state">${icon('check')}<h3>Quiet queue!</h3><p>${game.schedule.length ? 'More alerts will arrive soon.' : 'All incidents resolved. End shift to view your handover.'}</p></div>`;
  return `<div class="queue-list">${active.slice(0, 5).map(item => `<button class="queue-row" data-incident="${item.id}">
    <div class="queue-row-top">${badge(item)} <span class="priority-label">P${caseFor(item).priority}</span> <span class="mono muted">${item.id}</span> <span class="sla-cell ${item.breached ? 'overdue' : ''}" data-sla="${item.id}">${Math.max(0, caseFor(item).sla - (game.tick - item.at))}m</span></div>
    <strong>${escape(caseFor(item).title)}</strong>
    <small>Rack ${escape(caseFor(item).rack)} · ${escape(caseFor(item).service)}</small>
  </button>`).join('')}</div>`;
}

function incidentPicker(mode) {
  const item = selectedItem();
  return `<div class="tool-toolbar">
    <div class="toolbar-left">${icon(({ diagnostics: 'terminal', hall: 'server', network: 'network', board: 'board' })[mode])}<span>ACTIVE INVESTIGATION</span></div>
    <div class="toolbar-right">
      <label class="sr-only" for="incident-picker">Select incident</label>
      <select id="incident-picker">${game.incidents.map(entry => `<option value="${entry.id}" ${entry.id === item?.id ? 'selected' : ''}>${entry.id} · ${escape(caseFor(entry).title)}${finished(entry) ? ' [resolved]' : ''}</option>`).join('')}</select>
      ${button(icon('bulb') + ' Coach Hint', 'coach-hint', 'btn secondary hint-btn')}
    </div>
  </div>`;
}

function investigationPill(mode) {
  const item = selectedItem();
  if (!item) return incidentPicker(mode);
  const info = caseFor(item);
  const next = STAGES[STAGES.indexOf(item.stage) + 1];
  const primaryAction = ['New', 'Assigned'].includes(item.stage)
    ? button(item.stage === 'New' ? 'Take ownership' : 'Begin investigation', 'move', 'btn primary', `data-value="${next}"`)
    : item.stage === 'Fixed'
      ? button('Move to Retest', 'move', 'btn primary', 'data-value="Retest"')
      : item.stage === 'Retest'
        ? `${button(item.verified ? icon('check') + ' Verified' : 'Run verification', 'verify', 'btn secondary', item.verified ? 'disabled' : '')}${button('Close incident', 'move', 'btn primary', `data-value="Closed" ${!item.verified ? 'disabled' : ''}`)}`
        : finished(item)
          ? `<span class="success-text">${icon('check')} Resolved</span>`
          : !finished(item) && item.energy <= 4
            ? button('Escalate (+4 energy)', 'escalate', 'btn secondary')
            : '';

  return `<div class="inv-pill-wrap">
    <div class="inv-pill panel">
      <div class="inv-pill-left">
        ${icon(({ diagnostics: 'terminal', hall: 'server', network: 'network' })[mode])}
        <label class="sr-only" for="incident-picker">Select incident</label>
        <select id="incident-picker">${game.incidents.map(entry => `<option value="${entry.id}" ${entry.id === item.id ? 'selected' : ''}>${entry.id} · ${escape(caseFor(entry).title)}${finished(entry) ? ' [resolved]' : ''}</option>`).join('')}</select>
        ${badge(item)}
        <span class="status-tag">${item.stage}</span>
        <span class="jira-tag">${escape(info.jiraKey || item.id)}</span>
        ${currentRank(game).hallLevel === 2 ? `<span class="tenant-label">${escape(info.tenant)} / ${escape(info.rack)}</span>` : ''}
        <span class="energy">${icon('bolt')} ${item.energy}/12</span>
        ${!finished(item) ? `<span class="inv-sla">SLA <strong data-sla="${item.id}">${Math.max(0, info.sla - (game.tick - item.at))}m</strong></span>` : ''}
      </div>
      <div class="inv-pill-right">
        ${primaryAction}
        <button class="btn secondary inv-expand-btn ${investigationOpen ? 'open' : ''}" data-action="toggle-investigation" aria-expanded="${investigationOpen}">${investigationOpen ? 'Hide Ticket ▴' : 'Active Investigation ▾'}</button>
        ${button(icon('bulb') + ' Hint', 'coach-hint', 'btn secondary hint-btn')}
      </div>
    </div>
    ${investigationOpen ? `<div class="inv-overlay-backdrop" data-action="toggle-investigation"></div><div class="inv-overlay">${incidentContext(true)}</div>` : ''}
  </div>`;
}

function incidentContext(inOverlay = false) {
  const item = selectedItem();
  if (!item) return '';
  const info = caseFor(item);
  const next = STAGES[STAGES.indexOf(item.stage) + 1];
  const stepNum = finished(item) ? 5
    : ['Fixed', 'Retest'].includes(item.stage) ? 4
      : item.diagnosis ? 3
        : item.stage === 'Open' && item.evidence.length >= 2 ? 2
          : item.stage === 'Open' ? 1 : 0;
  const plainSteps = ['1. Claim & Open', '2. Check 2 Clues', '3. Pick Root Cause', '4. Apply Fix', '5. Verify & Close'];
  return `<section class="incident-context panel">
    <div class="context-head">
      <div class="tag-row">${badge(item)}<span class="priority-label">P${info.priority}</span><span class="status-tag">${item.stage}</span><span class="jira-tag">${escape(info.jiraKey || item.id)}</span><span class="mono muted">${item.id}</span><span class="concept-tag">${escape(info.concept)}</span>${currentRank(game).hallLevel === 2 ? `<span class="tenant-label">${escape(info.tenant)} / ${escape(info.rack)}</span>` : ''}</div>
      <div class="context-head-right"><span class="energy">${icon('bolt')} ${item.energy}/12 energy</span>${inOverlay ? `<button class="icon-btn light-close" data-action="toggle-investigation" aria-label="Close active investigation overlay">${icon('close')}</button>` : ''}</div>
    </div>
    <h2>${escape(info.title)}</h2>
    <p>${escape(info.description)}</p>
    ${info.symptoms ? `<details class="ticket-brief">
      <summary><span><b>Ticket Details:</b> Reporter: ${escape(info.reporter)} · Runbook: <code>${escape(info.runbook)}</code></span><span class="brief-expand">View impact &amp; symptoms ▾</span></summary>
      <div class="ticket-brief-body">
        <p><strong>Impact:</strong> ${escape(info.impact)}</p>
        <ul>${info.symptoms.map(s => `<li>${escape(s)}</li>`).join('')}</ul>
      </div>
    </details>` : ''}
    ${beginnerMode ? `<div class="beginner-strip">
      <div class="plain-steps" aria-label="Plain-English triage steps">${plainSteps.map((label, idx) => `<span class="${idx < stepNum ? 'done' : idx === stepNum ? 'active' : ''}">${label}</span>`).join('')}</div>
      <p class="analogy-line">${icon('bulb')} <strong>In everyday terms:</strong> ${escape(info.analogy)} <span class="next-nudge">Next: ${escape(getHint(game, item.id))}</span></p>
    </div>` : ''}
    <div class="context-actions">
      ${['New', 'Assigned'].includes(item.stage) ? button(item.stage === 'New' ? 'Take ownership' : 'Begin investigation', 'move', 'btn primary', `data-value="${next}"`) : ''}
      ${item.stage === 'Fixed' ? button('Move to Retest', 'move', 'btn primary', 'data-value="Retest"') : ''}
      ${item.stage === 'Retest' ? `${button(item.verified ? icon('check') + ' Verification passed' : 'Run verification', 'verify', 'btn secondary', item.verified ? 'disabled' : '')}${button('Close incident', 'move', 'btn primary', `data-value="Closed" ${!item.verified ? 'disabled' : ''}`)}${button('Reopen', 'move', 'text-btn', 'data-value="Open"')}` : ''}
      ${item.stage === 'Open' ? `<span class="muted small">${icon('shield')} ${item.diagnosis ? `Isolated: ${item.diagnosis}` : 'Collect 2 logs & isolate the fault domain.'}</span>` : ''}
      ${finished(item) ? `<span class="success-text">${icon('check')} Resolved at ${time(item.resolvedAt)}${item.canonical ? ' / linked to ' + escape(item.canonical) : ''}</span>` : ''}
      ${!finished(item) && item.energy <= 4 ? button('Escalate (+4 energy / 10 min)', 'escalate', 'btn secondary') : ''}
      ${!finished(item) ? `<span class="context-sla">SLA <strong data-sla="${item.id}">${Math.max(0, info.sla - (game.tick - item.at))} min</strong></span>` : ''}
    </div>
  </section>`;
}

function board() {
  return `${incidentPicker('board')}<div class="board-help"><span>${icon('board')} Drag tickets across stages, or select a ticket and use the action bar below.</span><span>NEW → ASSIGNED → OPEN → FIXED → RETEST → CLOSED</span></div>
    <div class="kanban">${STAGES.map(stage => `<section class="kanban-column" data-stage="${stage}" aria-label="${stage} tickets"><div class="column-title"><span class="stage-dot stage-${stage.toLowerCase()}"></span><h2>${stage}</h2><span>${game.incidents.filter(item => item.stage === stage).length}</span></div><div class="column-cards">${game.incidents.filter(item => item.stage === stage).map(item => `<button draggable="true" data-ticket="${item.id}" class="ticket ${item.id === selected ? 'selected' : ''}" aria-label="Select ${item.id}: ${escape(caseFor(item).title)}"><div><span class="mono">${item.id}</span>${badge(item)}</div><h3>${escape(caseFor(item).title)}</h3><p>${escape(caseFor(item).service)}</p><footer><span>P${caseFor(item).priority}</span><span>${item.energy} ${icon('bolt')}</span></footer></button>`).join('') || '<div class="column-empty">Clear</div>'}</div></section>`).join('')}</div>
    ${incidentContext()}<div class="two-col"><section class="panel tool-panel"><span class="eyebrow">NEXT BEST ACTION</span><h2>Route to the right lab.</h2><p>Collect telemetry in Diagnostics, perform CRR in Data Center, or debug BGP/DORA in Network Lab.</p><div class="button-row">${button(icon('terminal') + ' Diagnostic workbench', 'go-diagnostics', 'btn primary')}${button(icon('server') + ' Data center', 'go-hall', 'btn secondary')}${button(icon('network') + ' Network lab', 'go-network', 'btn secondary')}</div></section><section class="panel tool-panel"><span class="eyebrow">REPORT VALIDATION</span><h2>Duplicate or not a defect?</h2><p>Inspect service logs first. Link duplicates to a canonical incident; reject invalid reports with evidence.</p><label for="canonical">Canonical incident</label><select id="canonical">${game.incidents.filter(item => item.id !== selected).map(item => `<option value="${item.id}">${item.id} · ${escape(caseFor(item).title)}</option>`).join('')}</select><div class="button-row">${button('Link duplicate', 'duplicate', 'btn secondary')}${button('Reject invalid report', 'reject', 'btn secondary')}${button('Inspect service logs (1 energy)', 'inspect', 'text-btn', 'data-value="journal"')}</div></section></div>
    ${output ? `<pre class="inline-output">${escape(output)}</pre>` : ''}<section class="dispositions"><h3>Resolved dispositions</h3>${game.incidents.filter(item => ['Duplicate', 'Rejected'].includes(item.stage)).map(item => `<span class="status-tag">${item.id} / ${item.stage}${item.canonical ? ' → ' + escape(item.canonical) : ''}</span>`).join('') || '<span class="muted small">No duplicate or invalid reports dispositioned yet.</span>'}</section>`;
}

function diagnostics() {
  const item = selectedItem();
  const rackName = item ? caseFor(item).rack.toLowerCase() : 'arena';
  return `${investigationPill('diagnostics')}<div class="diagnostic-grid">
    <section class="terminal-panel panel">
      <div class="terminal-title"><span class="terminal-dots"><i></i><i></i><i></i></span><span>oncall@${escape(rackName)}:~ · interactive simulated CLI</span>${icon('terminal')}</div>
      <div class="terminal-output" id="terminal-scroll">
        <div class="terminal-welcome">TRIAGE OS <span>v2.0 Interactive Shell</span><br><span class="terminal-muted">Type commands below (try <code>help</code>, <code>journalctl</code>, <code>dmesg</code>, <code>ipmitool sel</code>, <code>show optics</code>, <code>hint</code>, <code>explain mce</code>) or click a source.</span></div>
        ${item?.evidence.map(key => `<div class="terminal-block"><p><b>oncall@${escape(rackName)}</b><span>:~$</span> ${escape(({ journal: 'journalctl -u service --since shift-start', kernel: 'dmesg | grep -E "MCE|EDAC|AER"', bmc: 'ipmitool sel elist', optics: 'show interfaces transceiver detail' })[key])}</p><pre>${escape(caseFor(item).logs[key])}</pre>${beginnerMode && caseFor(item).plainLogs?.[key] ? `<div class="plain-log-box"><strong>Plain-English Decoder:</strong> ${escape(caseFor(item).plainLogs[key])}</div>` : ''}</div>`).join('') || ''}
        ${cliHistory.map(entry => `<div class="terminal-block"><p><b>oncall@${escape(rackName)}</b><span>:~$</span> ${escape(entry.cmd)}</p><pre class="${entry.ok ? '' : 'cli-err'}">${escape(entry.out)}</pre></div>`).join('')}
      </div>
      <form id="cli-form" class="cli-form" autocomplete="off">
        <span class="cli-prompt">oncall@${escape(rackName)}:~$</span>
        <label class="sr-only" for="cli-input">Simulated terminal command</label>
        <input id="cli-input" type="text" placeholder="Type command (help, journalctl, dmesg, ipmitool sel, explain ecmp)...">
        <button type="submit" class="cli-run">Run</button>
      </form>
      <div class="cli-chips">
        ${['help', 'netbox', 'kubectl get pods', 'redfish', 'tsh ssh', 'hint', 'explain crr'].map(cmd => `<button type="button" class="cli-chip" data-cli-chip="${cmd}">${cmd}</button>`).join('')}
      </div>
      <div class="terminal-controls">${[['journal', 'Service logs', 'systemctl / journalctl'], ['kernel', 'Kernel & memory', 'MCE / EDAC / PCIe'], ['bmc', 'BMC event log', 'IPMI / SEL'], ['optics', 'Link telemetry', 'DOM / CRC counters']].map(([key, title, sub]) => `<button class="${item?.evidence.includes(key) ? 'collected' : ''}" data-action="inspect" data-value="${key}"><span>${item?.evidence.includes(key) ? icon('check') : icon('terminal')} ${title}</span><small>${sub} <b>${item?.evidence.includes(key) ? 'collected' : '1 energy'}</b></small></button>`).join('')}</div>
      <div class="terminal-runbook-bar"><span>Not sure which of these 4 sources to check?</span><button type="button" class="text-btn" data-material='{"tab":"runbook"}'>Open 4-Pillar Triage Runbook →</button></div>
    </section>

    <section class="panel tool-panel hypothesis-panel">
      <span class="eyebrow">FAULT ISOLATION</span>
      <h2>What does the evidence say?</h2>
      <p>Correlate at least two independent sources, then commit to a fault domain.</p>
      <div class="domain-options">${[['code', 'terminal', 'Code regression', 'A deployment or application defect.'], ['config', 'network', 'Configuration', 'A setting, route, or environment mismatch.'], ['hardware', 'server', 'Physical hardware', 'A component, connection, or power fault.']].map(([key, glyph, title, sub]) => `<button data-action="diagnose" data-value="${key}" class="domain-card ${item?.diagnosis === key ? 'chosen' : ''}">${icon(glyph)}<span><strong>${title}</strong><small>${sub}</small></span>${item?.diagnosis === key ? icon('check') : '<span class="radio-ring"></span>'}</button>`).join('')}</div>
      <div class="callout">${icon('bolt')} Diagnosing costs 1 energy. Let the evidence narrow your search.</div>
      <h3>Apply a mitigation <small>2 energy</small></h3>
      <div class="button-stack">${button('Roll back release + stage null-guard fix', 'remedy', 'btn secondary', 'data-value="rollback"')}${button('Restore approved configuration', 'remedy', 'btn secondary', 'data-value="config"')}${button('Dispatch physical technician ' + icon('arrow'), 'go-hall', 'text-btn')}${button('Investigate network path ' + icon('arrow'), 'go-network', 'text-btn')}</div>
    </section>
  </div>`;
}

function hall() {
  const item = selectedItem();
  return `${investigationPill('hall')}<div class="hall-grid">
    <div class="hall-left-col">
      <section class="panel hall-preview">
        <div class="panel-top dark-top"><div><span class="eyebrow">PHYSICAL INFRASTRUCTURE · HALL ${currentRank(game).hall}</span><h2>Live Data Center Floor &amp; Smart Hands Dispatch</h2></div><span class="live-pill"><i></i> ${metrics(game).open} ALERTS</span></div>
        <div class="tech-dispatch-bar ${tech.active ? 'active' : ''}" role="status">
          <span class="tech-badge">DC TECH</span>
          <strong>${escape(tech.phase)}</strong>
          <small>${tech.rack ? `Target: Rack ${escape(tech.rack)} · ${escape(tech.task)}` : 'Isolate a hardware fault, then dispatch a technician to walk to the rack.'}</small>
        </div>
        <div class="map-scene full-map">${floorMapMarkup(game, item, null, false, tech)}</div>
      </section>
      <section class="panel cutaway-panel">${rackCutawayMarkup(item, component, rackUi)}</section>
    </div>

    <section class="panel tool-panel maintenance-panel">
      <span class="eyebrow">TECHNICIAN DISPATCH (CRR)</span>
      <h2>Smallest effective repair.</h2>
      <p>Isolate hardware at Diagnostics first. Click a module in the 12U cutaway or pick below. Each dispatch costs 2 energy.</p>
      ${beginnerMode ? `<div class="callout">${icon('bulb')} <span><strong>Why CRR (Clean → Reseat → Replace)?</strong> Just like a glitchy USB cable or game cartridge: wipe dust first ($0), unplug &amp; push firmly second ($0), and only buy a new part third!</span></div>` : ''}
      <div class="budget-meter"><span>SHIFT HARDWARE BUDGET</span><strong>${money(game.budget)}</strong><small>${money(game.spent)} spent · ${money(game.avoided)} avoided</small></div>
      ${item ? `<div class="dcim-card"><span>NETBOX DCIM · ACTIONABLE WORK ORDER</span><code>Rack: ${escape(caseFor(item).rack)} · ${escape(caseFor(item).dcim?.ru || 'RU-20')}<br>Host: ${escape(caseFor(item).dcim?.machine || 'node-' + caseFor(item).rack.toLowerCase())}<br>Port: ${escape(caseFor(item).dcim?.port || 'eth0 / BMC')}</code></div>` : ''}
      <label for="component">Target component</label>
      <select id="component">${[['optic', 'Optic / LC connector ($300 replacement)'], ['ram', 'RAM / DIMM ($450 replacement)'], ['pcie', 'PCIe accelerator ($1,200 replacement)'], ['mainboard', 'Motherboard ($2,400 replacement)']].map(([key, title]) => `<option value="${key}" ${component === key ? 'selected' : ''}>${title}</option>`).join('')}</select>
      <div class="crr-steps">${[['clean', '01', 'Clean / inspect'], ['reseat', '02', 'Reseat'], ['replace', '03', 'Replace']].map(([step, num, text]) => `<button data-action="hardware" data-value="${step}" class="${item?.steps.includes(step) ? 'done' : ''}"><span>${item?.steps.includes(step) ? icon('check') : num}</span><strong>${text}</strong>${icon('arrow')}</button>`).join('')}</div>
      <div class="power-inline">
        <span class="eyebrow">A/B POWER REDUNDANCY</span>
        <div class="power-feeds">
          <div class="feed ${item?.feedA ? 'healthy' : 'failed'}">${icon('bolt')}<span>FEED A<strong>${item?.feedA ? 'Online' : 'Input lost'}</strong></span></div>
          <div class="feed ${item?.feedB ? 'healthy' : 'failed'}">${icon('bolt')}<span>FEED B<strong>${item?.feedB ? 'Online' : 'Input lost'}</strong></span></div>
        </div>
        <div class="button-stack">${button('Dispatch: restore feed A', 'feed', 'btn primary', 'data-value="restore-a"')}${button('Test: disconnect feed B', 'feed', 'text-btn danger', 'data-value="disconnect-b"')}</div>
      </div>
      <div class="safety-note">${icon('shield')} Simulated maintenance only. Real hardware &amp; electrical work requires SOPs, ESD controls, and qualified staff.</div>
    </section>
  </div>`;
}

function matrix() {
  const lab = game.matrix;
  const card = MATRIX_CARDS[lab.index];
  return `<div class="matrix-grid"><section class="panel rating-panel"><div class="panel-top"><div class="section-kicker">${icon('matrix')} SEVERITY VS. PRIORITY</div><span class="round-label">ROUND ${lab.results.length + 1} <span>/</span> ${MATRIX_CARDS.length} SCENARIOS</span></div>
    <div class="rating-card"><span class="eyebrow">${lab.active ? 'INCOMING SCENARIO' : 'READY WHEN YOU ARE'}</span><div class="rating-countdown ${lab.active ? 'active' : ''}">${icon('clock')}<strong data-matrix-time>${lab.remaining}</strong><span>SEC</span></div><h2>${lab.active ? escape(card.title) : 'Same incident.<br>Two different questions.'}</h2><p>${lab.active ? escape(card.detail) : 'Severity asks “How broken is it?” Priority asks “How soon should we act?” You have 25 seconds to assign both.'}</p></div>
    <form id="rating-form"><div class="rating-choices"><fieldset ${!lab.active ? 'disabled' : ''}><legend>Severity <span>TECHNICAL IMPACT</span></legend>${[1, 2, 3, 4].map((n, i) => `<label class="rating-option"><input type="radio" name="severity" value="${n}" required><span>S${n}</span><strong>${['Critical', 'Major', 'Moderate', 'Cosmetic'][i]}</strong></label>`).join('')}</fieldset><fieldset ${!lab.active ? 'disabled' : ''}><legend>Priority <span>BUSINESS URGENCY</span></legend>${[1, 2, 3].map((n, i) => `<label class="rating-option"><input type="radio" name="priority" value="${n}" required><span>P${n}</span><strong>${['Act now', 'This shift', 'Backlog'][i]}</strong></label>`).join('')}</fieldset></div><div class="rating-footer"><span>${icon('bolt')} +20 XP per new correct scenario</span>${lab.active ? '<button type="submit" class="btn primary">Lock in ratings ' + icon('arrow') + '</button>' : button(lab.results.length ? 'Next scenario ' + icon('arrow') : 'Start a round ' + icon('play'), 'matrix-start', 'btn primary')}</div></form></section>
    <aside class="panel tool-panel"><span class="eyebrow">THE TWO-AXIS RULE</span><h2>Don't let urgency<br>rewrite the impact.</h2><div class="quadrant"><span class="axis-top">HIGH SEVERITY</span><div class="quad-cell"><b>Investigate</b><small>Major, not time-critical</small></div><div class="quad-cell hot"><b>All hands</b><small>Major and urgent</small></div><div class="quad-cell"><b>Plan it</b><small>Minor, not time-critical</small></div><div class="quad-cell warm"><b>Quick win</b><small>Minor but urgent</small></div><span class="axis-bottom">LOW PRIORITY <span>→ HIGH PRIORITY</span></span></div><p>A public typo during a launch can be S4 / P1. A failure in a rarely used internal tool may be S3 / P3.</p><div class="rating-score"><strong>${lab.results.filter(Boolean).length}<small> / ${lab.results.length}</small></strong><span>correct decisions this shift</span></div>${button('Read the rating rubric ' + icon('arrow'), 'rubric', 'text-btn')}</aside></div>`;
}

function network() {
  const item = selectedItem();
  const net = item?.network;
  const blackhole = net?.pathB && !net?.link;
  return `${investigationPill('network')}<div class="two-col">
    <section class="panel tool-panel fabric-panel">
      <span class="eyebrow">LIVE ECMP PACKET SIMULATOR</span>
      <h2>Restore the leaf-spine fabric.</h2>
      <p>Watch live packets route across Spine A and Spine B. Withdraw the black hole before repairing the physical link.</p>
      ${beginnerMode ? `<div class="callout">${icon('bulb')} <span><strong>Highway analogy:</strong> Spine A and B are two parallel highway lanes. Close broken Lane B first (Withdraw) so cars use Lane A safely, pave Lane B (Repair), then reopen it (Advertise)!</span></div>` : ''}
      <div class="fabric-diagram"><svg viewBox="0 0 500 220" role="img" aria-label="Animated leaf-spine ECMP routing diagram">
        <path id="route-a" d="M125 165 L160 55 L370 165" fill="none" stroke="#0aab8f" stroke-width="3" stroke-dasharray="6 5" class="flow-line"/>
        <path id="route-b" d="M125 165 L340 55 L370 165" fill="none" stroke="${net?.link ? '#0aab8f' : blackhole ? '#ef5350' : '#94a3b8'}" stroke-width="3" stroke-dasharray="${net?.link ? '6 5' : '4 6'}" class="${net?.link || blackhole ? 'flow-line' : ''}"/>
        <circle r="5" fill="#10b981"><animateMotion dur="2.2s" repeatCount="indefinite" path="M125 165 L160 55 L370 165"/></circle>
        ${net?.link && net?.pathB ? '<circle r="5" fill="#10b981"><animateMotion dur="2.2s" begin="1.1s" repeatCount="indefinite" path="M125 165 L340 55 L370 165"/></circle>' : ''}
        ${blackhole ? '<circle r="5" fill="#ef5350"><animateMotion dur="1.6s" repeatCount="indefinite" path="M125 165 L340 55"/></circle><text x="340" y="102" text-anchor="middle" fill="#ef5350" font-size="9" font-weight="700">PACKETS DROPPING!</text>' : ''}
        <rect x="102" y="25" width="116" height="46" rx="9" fill="#e1f4ef" stroke="#45b39d" stroke-width="1.5"/>
        <rect x="282" y="25" width="116" height="46" rx="9" fill="${net?.link ? '#e1f4ef' : '#fff1df'}" stroke="${net?.link ? '#45b39d' : '#e59866'}" stroke-width="1.5"/>
        <rect x="70" y="150" width="110" height="42" rx="8" fill="#edf1f4" stroke="#94a3b8"/>
        <rect x="315" y="150" width="110" height="42" rx="8" fill="#edf1f4" stroke="#94a3b8"/>
        <g text-anchor="middle" fill="#1c3540" font-size="11.5" font-weight="700"><text x="160" y="53">SPINE A ✓</text><text x="340" y="53">SPINE B ${net?.link ? '✓' : '!'}</text><text x="125" y="176">LEAF 01</text><text x="370" y="176">LEAF 02</text></g>
      </svg></div>
      <div class="network-state"><span><i class="tiny-dot"></i> A: ADVERTISED / HEALTHY</span><span class="${blackhole ? 'warning-text' : ''}">B: ${net?.pathB ? 'ADVERTISED' : 'WITHDRAWN'} / ${net?.link ? 'HEALTHY' : 'LINK DOWN'}</span></div>
      <div class="button-row">${button('1. Withdraw B', 'network', 'btn secondary', 'data-value="withdraw"')}${button('2. Repair + test uplink', 'network', 'btn secondary', 'data-value="repair-link"')}${button('3. Advertise B', 'network', 'btn secondary', 'data-value="advertise"')}</div>
      ${button('Probe both ECMP paths ' + icon('arrow'), 'network', 'btn primary', 'data-value="test"')}
    </section>

    <section class="panel tool-panel boot-panel">
      <span class="eyebrow">DHCP DORA + PXE + DNS PUZZLE</span>
      <h2>From bare metal to first boot.</h2>
      <p>Fix the VLAN relay, replay the four-packet DORA handshake in exact order, then restore PXE and DNS.</p>
      ${beginnerMode ? `<div class="callout">${icon('bulb')} <span><strong>DORA in plain English:</strong> <b>D</b>iscover ("Anyone have an IP?") → <b>O</b>ffer ("Here's one!") → <b>R</b>equest ("I'll take it!") → <b>A</b>cknowledge ("Confirmed, it's yours!").</span></div>` : ''}
      <div class="boot-step"><span class="step-number">01</span><div><h3>Reach the provisioning subnet</h3><p>Bare-metal provisioning lives on VLAN 120.</p>${button(net?.relay ? icon('check') + ' Relay: VLAN 120' : 'Correct DHCP relay (110 → 120)', 'network', 'btn secondary', `data-value="relay" ${net?.relay ? 'disabled' : ''}`)}</div></div>
      <div class="boot-step"><span class="step-number">02</span><div><h3>Complete DORA in order (${net?.dora.length || 0}/4)</h3><div class="dora-chain">${['Discover', 'Offer', 'Request', 'Acknowledge'].map(packet => button(`${net?.dora.includes(packet) ? icon('check') : ''}${packet}`, 'network', `dora-packet ${net?.dora.includes(packet) ? 'done' : ''}`, `data-value="${packet}" ${net?.dora.includes(packet) ? 'disabled' : ''}`)).join('')}</div></div></div>
      <div class="boot-step"><span class="step-number">03</span><div><h3>Finish the boot chain</h3><div class="button-row">${button(net?.pxe ? icon('check') + ' PXE ready' : 'Set PXE boot filename', 'network', 'btn secondary', `data-value="pxe" ${net?.pxe ? 'disabled' : ''}`)}${button(net?.dns ? icon('check') + ' DNS ready' : 'Restore DNS resolver', 'network', 'btn secondary', `data-value="dns" ${net?.dns ? 'disabled' : ''}`)}</div></div></div>
      ${button('Run end-to-end boot probe ' + icon('arrow'), 'network', 'btn primary', 'data-value="test"')}
    </section>
  </div>`;
}

function guide() {
  return academyMarkup(game, academyState, icon, button);
}

function shadow() {
  return shadowModeMarkup(game, shadowState, icon, button);
}

function showSummary() {
  const data = metrics(game);
  const rank = currentRank(game);
  const elig = promotionEligibility(game);
  dialog(`Shift ${game.shift} handed over.`, `<p class="debrief-text">The best engineers don't just restore service. They leave the next shift a better system.</p><div class="summary-stats"><div><strong>${data.resolved}/${game.incidents.length}</strong><span>reports resolved</span></div><div><strong>${data.mttr}m</strong><span>mean resolution</span></div><div><strong>${data.sla}%</strong><span>SLA compliance</span></div><div><strong>${data.uptime}%</strong><span>service uptime</span></div><div><strong>${money(game.avoided)}</strong><span>replacement cost avoided</span></div><div><strong>${game.xp} XP · ${game.completedShifts}s</strong><span>career progress</span></div></div><div class="callout">${icon('flag')} L${rank.level} ${rank.name} / Hall ${rank.hall} access${elig.eligible ? ` — ELIGIBLE FOR L${elig.next.level} ${elig.next.name} INTERVIEW!` : elig.next ? ` (Next interview: ${elig.xpNeeded} XP &amp; ${elig.shiftsNeeded} shift(s) left)` : ''}</div><p class="small muted">${metrics(game).open} unresolved reports and ${game.schedule.length} not-yet-arrived reports are recorded in the handover.</p>`, `${elig.eligible ? button(`Take L${elig.next.level} Interview ` + icon('flag'), 'open-interview', 'btn primary') : button('Review the shift', 'close-modal', 'btn secondary')}${button('Prepare next shift ' + icon('arrow'), 'next', elig.eligible ? 'btn secondary' : 'btn primary')}`);
}

function navigate(next) {
  if (!navs.some(n => n[0] === next)) return;
  if (next !== 'shadow') stopShadowPlay();
  investigationOpen = false;
  view = next;
  output = '';
  history.replaceState(null, '', '#' + view);
  render();
  const wsBody = $('.ws-body');
  if (wsBody) wsBody.scrollTop = 0;
}

function selectIncident(id, route = true) {
  const item = game.incidents.find(entry => entry.id === id);
  if (!item) return;
  selected = id;
  component = caseFor(item).component || 'optic';
  output = '';
  if (route) navigate(caseFor(item).mode === 'hall' || caseFor(item).mode === 'network' ? 'diagnostics' : caseFor(item).mode);
  else render();
}

function dispatchTechnician(rackId, taskLabel, stepType, succeeded) {
  const pos = rackPositions(game).find(r => r.id === rackId);
  if (!pos) return;
  techTimers.forEach(clearTimeout);
  techTimers = [];
  tech.active = true;
  tech.rack = rackId;
  tech.task = taskLabel;
  tech.tx = pos.x - 16;
  tech.ty = pos.y + 18;
  tech.anim = 'walking';
  tech.status = `Walking to ${rackId}...`;
  tech.phase = `1. Dispatched -> Walking to Rack ${rackId} (${taskLabel})`;
  rackUi = { doorOpen: false, anim: 'walking', stepType };
  playSfx('step');
  techTimers.push(setTimeout(() => {
    rackUi.doorOpen = true;
    rackUi.anim = 'opening';
    tech.status = `Opening ${rackId} door...`;
    tech.phase = `2. Arrived at Rack ${rackId} -> Unlocking & opening cabinet door`;
    playSfx('click');
    render();
  }, 450));
  techTimers.push(setTimeout(() => {
    tech.x = tech.tx;
    tech.y = tech.ty;
    tech.anim = 'fixing';
    rackUi.anim = 'fixing';
    tech.status = `Fixing ${rackId}: ${taskLabel}...`;
    tech.phase = `3. ESD Grounded -> Executing ${taskLabel} on Rack ${rackId}`;
    playSfx('click');
    render();
  }, 950));
  techTimers.push(setTimeout(() => {
    tech.anim = '';
    rackUi.anim = succeeded ? 'done' : 'idle';
    tech.status = succeeded ? `${rackId}: ${taskLabel} ✓` : `${rackId}: Review debrief`;
    tech.phase = succeeded ? `4. Completed at Rack ${rackId}: ${taskLabel} (Reported back to SRE)` : `Inspected Rack ${rackId}: ${taskLabel} — review debrief`;
    render();
  }, 2400));
  techTimers.push(setTimeout(() => {
    tech.tx = TECH_HOME.x;
    tech.ty = TECH_HOME.y;
    tech.anim = 'walking';
    tech.status = 'Returning to Tech Bay';
    render();
  }, 4800));
  techTimers.push(setTimeout(() => {
    tech.x = TECH_HOME.x;
    tech.y = TECH_HOME.y;
    tech.active = false;
    tech.anim = 'idle';
    tech.status = '';
    render();
  }, 6200));
}

function handleAssistantQuestion(question) {
  const q = String(question || '').trim();
  if (!q) return;
  assistantState.open = true;
  assistantState.messages.push({ role: 'user', text: q });
  const reply = askAssistant(game, selectedItem()?.id, view, q);
  assistantState.messages.push({ role: 'bot', text: reply.answer, actions: reply.actions });
  assistantState.messages = assistantState.messages.slice(-20);
  playSfx('click');
  render();
  const box = $('#assistant-scroll');
  if (box) box.scrollTop = box.scrollHeight;
  $('#assistant-input')?.focus();
}

function handleCliCommand(raw) {
  const item = selectedItem();
  const prevCount = item ? item.evidence.length : 0;
  const res = runCli(game, item?.id, raw);
  const addedEvidence = item && item.evidence.length > prevCount;
  if (!addedEvidence) {
    cliHistory.push({ cmd: raw, out: res.output || res.message, ok: res.ok });
    cliHistory = cliHistory.slice(-14);
  }
  if (res.debrief) feedback(res);
  else {
    playSfx(res.ok ? 'click' : 'warn');
    save();
    render();
    const box = $('#terminal-scroll');
    if (box) box.scrollTop = box.scrollHeight;
    $('#cli-input')?.focus();
  }
}

document.addEventListener('click', event => {
  const nav = event.target.closest('[data-view]');
  if (nav) { event.preventDefault(); playSfx('click'); navigate(nav.dataset.view); return; }
  const station = event.target.closest('[data-station]');
  if (station) { playSfx('click'); navigate(station.dataset.station); return; }
  const incident = event.target.closest('[data-incident], [data-ticket]');
  if (incident) { playSfx('click'); selectIncident(incident.dataset.incident || incident.dataset.ticket, !!incident.dataset.incident); return; }
  const pickComp = event.target.closest('[data-pick-comp]');
  if (pickComp) { playSfx('click'); component = pickComp.dataset.pickComp; render(); toast(`Selected ${component.toUpperCase()} for CRR maintenance.`); return; }
  const rack = event.target.closest('[data-rack]');
  if (rack) {
    const item = game.incidents.find(entry => caseFor(entry).rack === rack.dataset.rack && !finished(entry));
    if (item) {
      playSfx('click');
      selected = item.id;
      component = caseFor(item).component || 'optic';
      rackUi = { doorOpen: false, anim: 'opening', stepType: '' };
      navigate('hall');
      setTimeout(() => { rackUi.doorOpen = true; rackUi.anim = 'idle'; render(); }, 180);
    } else toast(`Rack ${rack.dataset.rack}: no active alerts. Healthy infrastructure is a good thing.`);
    return;
  }
  const academyTab = event.target.closest('[data-academy-tab]');
  if (academyTab) { playSfx('click'); academyState.tab = academyTab.dataset.academyTab; render(); return; }
  const studyTrackBtn = event.target.closest('[data-study-track]');
  if (studyTrackBtn) { playSfx('click'); academyState.studyTrack = studyTrackBtn.dataset.studyTrack; render(); return; }
  const archLayerBtn = event.target.closest('[data-arch-layer]');
  if (archLayerBtn) { playSfx('click'); academyState.archLayer = archLayerBtn.dataset.archLayer; render(); return; }
  const openLessonBtn = event.target.closest('[data-open-lesson]');
  if (openLessonBtn) {
    playSfx('click');
    academyState.tab = 'lessons';
    academyState.openLessonId = openLessonBtn.dataset.openLesson;
    navigate('guide');
    setTimeout(() => document.getElementById(openLessonBtn.dataset.openLesson)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 40);
    return;
  }
  const materialBtn = event.target.closest('[data-material]');
  if (materialBtn) {
    try {
      const mat = JSON.parse(materialBtn.dataset.material);
      playSfx('click');
      if (mat.tab) academyState.tab = mat.tab;
      if (mat.archLayer) academyState.archLayer = mat.archLayer;
      if (mat.studyTrack) academyState.studyTrack = mat.studyTrack;
      if (mat.lessonId) academyState.openLessonId = mat.lessonId;
      if (mat.glossaryQuery !== undefined) academyState.glossaryQuery = mat.glossaryQuery;
      navigate('guide');
      if (mat.lessonId) setTimeout(() => document.getElementById(mat.lessonId)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 40);
    } catch {
      navigate('guide');
    }
    return;
  }
  const glossaryCat = event.target.closest('[data-glossary-cat]');
  if (glossaryCat) { playSfx('click'); academyState.glossaryCategory = glossaryCat.dataset.glossaryCat; render(); return; }
  const quizBtn = event.target.closest('[data-quiz-answer]');
  if (quizBtn) {
    const res = command(game, null, 'quiz-answer', { quizId: quizBtn.dataset.quizAnswer, choice: Number(quizBtn.dataset.choice) });
    academyState.quizFeedback[quizBtn.dataset.quizAnswer] = res;
    playSfx(res.ok ? 'success' : 'warn');
    save(); render(); toast(res.message, !res.ok);
    return;
  }
  const lessonBtn = event.target.closest('[data-lesson-check]');
  if (lessonBtn) {
    const res = command(game, null, 'lesson-check', { lessonId: lessonBtn.dataset.lessonCheck, choice: Number(lessonBtn.dataset.choice) });
    academyState.lessonFeedback[lessonBtn.dataset.lessonCheck] = res;
    playSfx(res.ok ? 'success' : 'warn');
    save(); render(); toast(res.message, !res.ok);
    return;
  }
  const modFilter = event.target.closest('[data-module-filter]');
  if (modFilter) { playSfx('click'); academyState.moduleFilter = modFilter.dataset.moduleFilter; render(); return; }
  const modAssign = event.target.closest('[data-module-assign]');
  if (modAssign) {
    const modId = modAssign.dataset.moduleAssign;
    const res = command(game, null, 'module-assign', { moduleId: modId, choice: Number(modAssign.dataset.choice) });
    academyState.moduleFeedback[modId] = res;
    playSfx(res.ok ? 'success' : 'warn');
    save(); render(); toast(res.message, !res.ok);
    return;
  }
  const modComplete = event.target.closest('[data-module-complete]');
  if (modComplete) {
    const res = command(game, null, 'module-complete', { moduleId: modComplete.dataset.moduleComplete });
    playSfx(res.ok ? 'levelup' : 'warn');
    save(); render(); toast(res.message, !res.ok);
    return;
  }
  const cliChip = event.target.closest('[data-cli-chip]');
  if (cliChip) { handleCliCommand(cliChip.dataset.cliChip); return; }
  const assistantChip = event.target.closest('[data-assistant-q]');
  if (assistantChip) { handleAssistantQuestion(assistantChip.dataset.assistantQ); return; }
  const shadowLevel = event.target.closest('[data-shadow-level]');
  if (shadowLevel) { stopShadowPlay(); shadowState.levelId = shadowLevel.dataset.shadowLevel; shadowState.stepIndex = 0; playSfx('click'); render(); return; }
  const shadowStep = event.target.closest('[data-shadow-step]');
  if (shadowStep) { stopShadowPlay(); shadowState.stepIndex = Number(shadowStep.dataset.shadowStep); playSfx('click'); render(); return; }
  const campusZone = event.target.closest('[data-campus-zone]');
  if (campusZone && !event.target.closest('[data-action]')) { playSfx('click'); campusState.zoneId = campusZone.dataset.campusZone; render(); return; }
  const campusStep = event.target.closest('[data-campus-step]');
  if (campusStep) {
    playSfx('click');
    const nextZone = CAMPUS_ZONES[Number(campusStep.dataset.campusStep)];
    if (nextZone) campusState.zoneId = nextZone.id;
    render();
    return;
  }
  const campusFlow = event.target.closest('[data-campus-flow]');
  if (campusFlow) {
    playSfx('click');
    const key = campusFlow.dataset.campusFlow;
    campusState.flows[key] = !campusState.flows[key];
    render();
    return;
  }
  const enterSpace = event.target.closest('[data-enter-space]');
  if (enterSpace) {
    const id = enterSpace.dataset.enterSpace;
    playSfx('click');
    view = 'overview';
    if (id === 'server-hall') {
      floorMode = 'hall';
      player = { x: 405, y: 272, tx: 405, ty: 272 };
    } else if (LIVE_SPACES[id]) {
      floorMode = 'space';
      spaceState = { spaceId: id, stationId: LIVE_SPACES[id].stations[0].id };
      campusState.zoneId = id;
      player = { x: 420, y: 255, tx: 420, ty: 255 };
    }
    render();
    return;
  }
  const spaceStation = event.target.closest('[data-space-station]');
  if (spaceStation && LIVE_SPACES[spaceState.spaceId]) {
    const st = LIVE_SPACES[spaceState.spaceId].stations.find(s => s.id === spaceStation.dataset.spaceStation);
    if (st) {
      playSfx('click');
      spaceState.stationId = st.id;
      player.tx = st.x;
      player.ty = Math.min(404, st.y + 52);
      render();
    }
    return;
  }
  const shadowCheck = event.target.closest('[data-shadow-check]');
  if (shadowCheck) {
    const res = command(game, null, 'shadow-check', { levelId: shadowCheck.dataset.shadowCheck, choice: Number(shadowCheck.dataset.choice) });
    shadowState.feedback[shadowCheck.dataset.shadowCheck] = res;
    playSfx(res.ok ? 'success' : 'warn');
    save(); render(); toast(res.message, !res.ok);
    return;
  }

  // Click-to-walk on the isometric data center floor or any live campus space
  if (view === 'overview' && event.target.closest('.walkable-map') && !event.target.closest('[data-rack], [data-station], [data-space-station]')) {
    const svg = $('.walkable-map');
    const pt = svg.createSVGPoint();
    pt.x = event.clientX; pt.y = event.clientY;
    const mapped = pt.matrixTransform(svg.getScreenCTM().inverse());
    player.tx = Math.max(70, Math.min(780, mapped.x));
    player.ty = Math.max(90, Math.min(410, mapped.y));
    playSfx('step');
    return;
  }

  const target = event.target.closest('[data-action]');
  if (!target) return;
  const { action, value } = target.dataset;
  if (action === 'close-modal') { $('#modal').close(); return; }
  if (action === 'open-interview') { playSfx('click'); showInterviewInvite(); return; }
  if (action === 'interview-ack') { playSfx('click'); showInterviewQuestions(); return; }
  if (action === 'toggle-drawer') { drawerOpen = !drawerOpen; render(); return; }
  if (action === 'set-floor-mode') {
    floorMode = value === 'campus' ? 'campus' : 'hall';
    view = 'overview';
    playSfx('click');
    render();
    return;
  }
  if (action === 'open-campus') {
    floorMode = 'campus';
    view = 'overview';
    playSfx('click');
    render();
    return;
  }
  if (action === 'toggle-investigation') { investigationOpen = !investigationOpen; playSfx('click'); render(); return; }
  if (action === 'sound') { toggleMute(); render(); return; }
  if (action === 'toggle-speed') {
    speedMode = speedMode === 1 ? 10 : 1;
    realSecCounter = 0;
    playSfx('click');
    render();
    toast(speedMode === 1 ? 'Real-Time pace: 10 real min = 1 sim hour (40-minute shift).' : 'Fast Drill pace (10x): 1 real sec = 1 sim minute (4-minute shift).');
    return;
  }
  if (action === 'toggle-beginner') {
    beginnerMode = !beginnerMode;
    playSfx('click');
    render();
    toast(beginnerMode ? 'Plain-English Guide enabled: log decoders & analogies shown.' : 'Plain-English Guide hidden for pro view.');
    return;
  }
  if (action === 'fullscreen') { toggleFullscreen(); return; }
  if (action === 'assistant-toggle') {
    assistantState.open = !assistantState.open;
    playSfx('click');
    render();
    if (assistantState.open) $('#assistant-input')?.focus();
    return;
  }
  if (action === 'ob-start') { onboarding = { active: true, step: 0 }; syncOnboardingProgress(); playSfx('click'); render(); return; }
  if (action === 'ob-prev') { onboarding.step = Math.max(0, onboarding.step - 1); playSfx('click'); render(); return; }
  if (action === 'ob-next') { onboarding.step = Math.min(ONBOARDING_STEPS.length - 1, onboarding.step + 1); playSfx('click'); render(); return; }
  if (action === 'ob-skip') { onboarding.active = false; render(); return; }
  if (action === 'ob-finish') { onboarding.active = false; act('onboarding-complete'); return; }
  if (action === 'shadow-toggle-play') { toggleShadowPlay(); return; }
  if (action === 'shadow-prev') { stopShadowPlay(); shadowState.stepIndex = Math.max(0, shadowState.stepIndex - 1); playSfx('click'); render(); return; }
  if (action === 'shadow-next') {
    stopShadowPlay();
    const lvl = SHADOW_LEVELS.find(l => l.id === shadowState.levelId) || SHADOW_LEVELS[0];
    shadowState.stepIndex = Math.min(lvl.steps.length - 1, shadowState.stepIndex + 1);
    playSfx('click'); render(); return;
  }
  if (action === 'coach-hint') {
    const hint = getHint(game, selectedItem()?.id);
    dialog('SRE Coach Hint', `<p class="debrief-text">${escape(hint)}</p><div class="callout">${icon('bulb')} Hints are free and teach the methodology step by step.</div>`);
    return;
  }
  if (action.startsWith('go-')) { playSfx('click'); navigate(action.slice(3)); return; }
  if (action === 'briefing') {
    dialog('Your watch starts now.', `<p class="debrief-text">Welcome to the hyperscale data hall, engineer. Take your time reading real-world Jira tickets, inspecting telemetry, and resolving incidents before SLAs expire.</p><div class="briefing-list"><p>${icon('clock')} <span><strong>Real-Time Shift (10 min = 1 sim hour).</strong> A 4-hour shift (9:00 AM – 1:00 PM) lasts <strong>40 real minutes</strong> so you can think like a real SRE. Toggle 10x anytime for fast drills.</span></p><p>${icon('bolt')} <span><strong>Walk or quick-jump.</strong> Use WASD/Arrows or click racks &amp; stations on the floor, or keys 1–8.</span></p><p>${icon('terminal')} <span><strong>Real interactive CLI.</strong> Type commands like <code>journalctl</code>, <code>dmesg</code>, <code>redfish</code>, <code>netbox</code>, <code>kubectl get pods</code>, or click quick buttons.</span></p><p>${icon('book')} <span><strong>Learn &amp; level up.</strong> Close tickets, ace Severity Lab rounds, explore DC Architecture, and pass Shadow Mode checks!</span></p></div>`, button("Let's take the watch " + icon('arrow'), 'start', 'btn primary'));
    return;
  }
  if (action === 'how-to') {
    dialog('How to play Triage ARENA', `<div class="briefing-list"><p>${icon('play')} <span><strong>Walk the Floor:</strong> Use WASD/Arrows or click anywhere on the data hall. Press <strong>E</strong> near any glowing rack or station to inspect.</span></p><p>${icon('terminal')} <span><strong>Diagnose with Evidence:</strong> Collect 2 independent logs via CLI or buttons, then commit to Code, Config, or Hardware.</span></p><p>${icon('server')} <span><strong>Fix &amp; Verify:</strong> Use CRR (Clean → Reseat → Replace) on the 12U rack cutaway, repair ECMP/DORA in Network Lab, then Retest &amp; Close.</span></p><p>${icon('book')} <span><strong>SRE Academy:</strong> Study lessons, take +15 XP certification quizzes, and search the 24-term glossary anytime!</span></p></div><div class="callout">${icon('help')} Shortcuts: 1–7 switch stations · Space pause · Esc return to floor · F fullscreen.</div>`);
    return;
  }
  if (action === 'rubric') { dialog('Severity measures impact. Priority measures urgency.', `<p class="debrief-text">${escape(GUIDE[2][1])}</p>`); return; }
  if (action === 'journal') {
    dialog('The postmortem journal.', game.debriefs.length ? `<div class="journal-entries">${game.debriefs.map(entry => `<article><span class="eyebrow">${escape(entry.incident)} / ${time(entry.tick)}</span><h3>${escape(entry.title)}</h3><p>${escape(entry.explanation)}</p></article>`).join('')}</div>` : '<div class="empty-state"><h3>No pages written. Yet.</h3><p>Your decisions and incident resolutions become learning notes here.</p></div>');
    return;
  }
  if (action === 'summary') { showSummary(); return; }
  if (action === 'end-confirm') { dialog('Hand over the shift early?', `<p class="debrief-text">Unresolved arrived reports count against SLA compliance. You keep all earned career XP.</p>`, button('Keep working', 'close-modal', 'btn secondary') + button('End shift', 'end', 'btn primary')); return; }
  if (action === 'reset') { dialog('Start a fresh career?', '<p class="debrief-text">This clears the saved shift, XP, academy progress, and journal in this browser. This cannot be undone.</p>', button('Keep my career', 'close-modal', 'btn secondary') + button('Reset career', 'reset-confirm', 'btn danger-btn')); return; }
  if (action === 'reset-confirm') {
    try { localStorage.removeItem(STORAGE); } catch (error) { toast('Cannot clear storage: ' + error.message, true); return; }
    game = newGame(); selected = 'INC-1001'; bootError = ''; saveError = ''; view = 'overview'; cliHistory = [];
    academyState = { tab: 'runbook', archLayer: 'facilities', studyTrack: 'All', studyQuery: '', cmdQuery: '', moduleFilter: 'All', moduleFeedback: {}, openLessonId: '', glossaryQuery: '', glossaryCategory: 'All', quizFeedback: {}, lessonFeedback: {} };
    $('#modal').close(); save(); render(); toast('A fresh career. Same steady hands.');
    return;
  }
  if (action === 'inspect') {
    const result = command(game, selectedItem()?.id, action, value);
    output = result.output || '';
    feedback(result);
    if (view === 'board' && result.output) toast(result.output);
    return;
  }
  if (action === 'toggle-rack-door') {
    rackUi.doorOpen = !rackUi.doorOpen;
    playSfx('click');
    render();
    return;
  }
  if (action === 'hardware') {
    const comp = $('#component').value;
    const targetItem = selectedItem();
    const res = command(game, targetItem?.id, action, { step: value, component: comp });
    if (targetItem && targetItem.diagnosis) {
      dispatchTechnician(caseFor(targetItem).rack, `${value.toUpperCase()} ${comp.toUpperCase()}`, value, res.ok);
    }
    syncOnboardingProgress();
    feedback(res);
    return;
  }
  if (action === 'feed') {
    const targetItem = selectedItem();
    const res = command(game, targetItem?.id, action, value);
    if (targetItem && targetItem.diagnosis && value === 'restore-a') {
      dispatchTechnician(caseFor(targetItem).rack, 'Restore PSU Feed A', 'power', res.ok);
    }
    syncOnboardingProgress();
    feedback(res);
    return;
  }
  if (action === 'duplicate') { act('dispose', { type: 'duplicate', canonical: $('#canonical')?.value }); return; }
  if (action === 'reject') { act('dispose', { type: 'reject' }); return; }
  if (['start', 'next', 'end'].includes(action)) $('#modal').close();
  if (action === 'next') { selected = 'INC-1001'; view = 'overview'; output = ''; cliHistory = []; }
  act(action, value);
});

document.addEventListener('input', event => {
  if (event.target.id === 'glossary-search') {
    academyState.glossaryQuery = event.target.value;
    render();
    const input = $('#glossary-search');
    if (input) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
  } else if (event.target.id === 'study-search') {
    academyState.studyQuery = event.target.value;
    render();
    const input = $('#study-search');
    if (input) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
  } else if (event.target.id === 'cmd-search') {
    academyState.cmdQuery = event.target.value;
    render();
    const input = $('#cmd-search');
    if (input) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
  }
});

document.addEventListener('change', event => {
  if (event.target.id === 'incident-picker') selectIncident(event.target.value, false);
  if (event.target.id === 'component') { component = event.target.value; render(); }
  if (event.target.dataset?.moduleTask) {
    const res = command(game, null, 'module-task', { moduleId: event.target.dataset.moduleTask, taskIdx: Number(event.target.dataset.taskIdx) });
    playSfx('click');
    save(); render(); toast(res.message);
  }
});

document.addEventListener('submit', event => {
  if (event.target.id === 'rating-form') {
    event.preventDefault();
    const data = new FormData(event.target);
    act('matrix-answer', { severity: Number(data.get('severity')), priority: Number(data.get('priority')) });
  } else if (event.target.id === 'cli-form') {
    event.preventDefault();
    const input = $('#cli-input');
    const cmd = input?.value.trim();
    if (cmd) { input.value = ''; handleCliCommand(cmd); }
  } else if (event.target.id === 'assistant-form') {
    event.preventDefault();
    const input = $('#assistant-input');
    const q = input?.value.trim();
    if (q) { input.value = ''; handleAssistantQuestion(q); }
  } else if (event.target.id === 'interview-form') {
    event.preventDefault();
    const form = new FormData(event.target);
    const answers = [Number(form.get('iq0')), Number(form.get('iq1')), Number(form.get('iq2'))];
    const res = command(game, null, 'interview-submit', { acknowledged: true, answers });
    save();
    render();
    playSfx(res.ok ? 'levelup' : 'warn');
    const breakdown = (res.details || []).map((d, i) => `<div class="panel-review ${d.correct ? 'ok' : 'bad'}"><strong>Q${i + 1}: ${d.correct ? 'Passed ✓' : 'Missed ✗'}</strong><p>${escape(d.why)}</p></div>`).join('');
    if (res.ok && res.promoted) {
      dialog(`Promoted to L${res.promoted.level} ${res.promoted.name}!`, `<p class="modal-meta">INTERVIEW SCORE: ${res.score}/${res.total} · HALL ${res.promoted.hall} UNLOCKED</p><p class="debrief-text">The promotion panel unanimously approved your promotion! ${escape(res.promoted.unlock)}.</p>${breakdown}`, button('Continue as ' + res.promoted.name + ' ' + icon('arrow'), 'close-modal', 'btn primary'));
    } else {
      dialog('Interview Panel Feedback', `<p class="modal-meta">SCORE: ${res.score}/${res.total} (NEED 2/3 TO PASS)</p><p class="debrief-text">Not promoted this round — review the panel notes below and retry whenever you are ready.</p>${breakdown}`, button('Review Field Guide', 'close-modal', 'btn secondary') + button('Retry Interview', 'interview-ack', 'btn primary'));
    }
  }
});

document.addEventListener('dragstart', event => {
  const ticket = event.target.closest('[data-ticket]');
  if (ticket) { event.dataTransfer.setData('text/plain', ticket.dataset.ticket); event.dataTransfer.effectAllowed = 'move'; }
});
document.addEventListener('dragover', event => {
  if (event.target.closest('[data-stage]')) { event.preventDefault(); event.dataTransfer.dropEffect = 'move'; }
});
document.addEventListener('drop', event => {
  const column = event.target.closest('[data-stage]');
  if (!column) return;
  event.preventDefault();
  const id = event.dataTransfer.getData('text/plain');
  if (!game.incidents.some(item => item.id === id)) return;
  selected = id;
  act('move', column.dataset.stage);
});

document.addEventListener('keydown', event => {
  const inInput = ['INPUT', 'SELECT', 'TEXTAREA'].includes(event.target.tagName);
  if (inInput || $('#modal').open) return;
  const k = event.key.toLowerCase();
  if (view === 'overview' && ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
    event.preventDefault();
    keys.add(k);
    return;
  }
  if (k === 'e' && view === 'overview') {
    if (floorMode === 'space') {
      const nearSt = nearestSpaceStation(spaceState.spaceId, player);
      if (nearSt) {
        playSfx('click');
        spaceState.stationId = nearSt.id;
        render();
        toast(`${nearSt.label}: ${nearSt.telemetry}`);
      }
      return;
    }
    const near = nearestInteractable(game, player);
    if (near) {
      playSfx('click');
      if (near.type === 'station') navigate(near.id);
      else {
        const item = game.incidents.find(entry => caseFor(entry).rack === near.id && !finished(entry));
        if (item) { selected = item.id; component = caseFor(item).component || 'optic'; navigate('hall'); }
        else toast(`Rack ${near.id}: all telemetry nominal.`);
      }
    }
    return;
  }
  if (event.key === 'Escape' && investigationOpen) { investigationOpen = false; render(); return; }
  if (event.key === 'Escape' && assistantState.open) { assistantState.open = false; render(); return; }
  if (event.key === 'Escape' && view !== 'overview') { navigate('overview'); return; }
  if (k === 'f' && !event.ctrlKey && !event.metaKey) { toggleFullscreen(); return; }
  if (['BUTTON', 'SUMMARY'].includes(event.target.tagName)) return;
  const rack = event.target.closest('[data-rack], [data-station], [data-pick-comp]');
  if (rack && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); rack.dispatchEvent(new MouseEvent('click', { bubbles: true })); return; }
  if (event.key >= '1' && event.key <= '8') navigate(navs[Number(event.key) - 1][0]);
  if (event.code === 'Space') { event.preventDefault(); act('pause'); }
});

document.addEventListener('keyup', event => { keys.delete(event.key.toLowerCase()); });

document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.phase === 'running' && !game.paused) { game.paused = true; save(); render(); }
});
window.addEventListener('beforeunload', save);

function movementLoop() {
  if (view === 'overview' && !$('#modal').open) {
    let dx = 0, dy = 0;
    if (keys.has('w') || keys.has('arrowup')) dy -= 4;
    if (keys.has('s') || keys.has('arrowdown')) dy += 4;
    if (keys.has('a') || keys.has('arrowleft')) dx -= 4;
    if (keys.has('d') || keys.has('arrowright')) dx += 4;
    if (dx || dy) {
      player.x = Math.max(70, Math.min(780, player.x + dx));
      player.y = Math.max(90, Math.min(410, player.y + dy));
      player.tx = player.x; player.ty = player.y;
      syncAvatar(true);
    } else if (Math.hypot(player.tx - player.x, player.ty - player.y) > 2) {
      player.x += (player.tx - player.x) * 0.14;
      player.y += (player.ty - player.y) * 0.14;
      syncAvatar(true);
    } else {
      syncAvatar(false);
    }
  }
  if (tech.active && Math.hypot(tech.tx - tech.x, tech.ty - tech.y) > 2) {
    tech.x += (tech.tx - tech.x) * 0.12;
    tech.y += (tech.ty - tech.y) * 0.12;
    const techEl = $('#tech-avatar');
    if (techEl) techEl.setAttribute('transform', `translate(${tech.x.toFixed(1)} ${tech.y.toFixed(1)})`);
    const routeEl = $('#tech-route');
    if (routeEl) { routeEl.setAttribute('x1', tech.x.toFixed(1)); routeEl.setAttribute('y1', tech.y.toFixed(1)); }
  }
  requestAnimationFrame(movementLoop);
}

function syncAvatar(moving = false) {
  const avatar = $('#player-avatar');
  if (avatar) {
    avatar.setAttribute('transform', `translate(${player.x.toFixed(1)} ${player.y.toFixed(1)})`);
    avatar.classList.toggle('walking', moving);
  }
}
requestAnimationFrame(movementLoop);

function updateClock() {
  const clock = $('[data-clock]');
  if (!clock) return;
  clock.textContent = time(game.tick);
  if ($('[data-shift-left]')) $('[data-shift-left]').textContent = `${Math.max(0, Math.ceil((SHIFT_LENGTH - game.tick) * (speedMode === 1 ? 10 : 1) / 60))}m real`;
  const data = { ...metrics(game), avoided: money(game.avoided) };
  document.querySelectorAll('[data-stat]').forEach(element => { element.textContent = data[element.dataset.stat] || (element.dataset.stat === 'mttr' ? '--' : '0'); });
  document.querySelectorAll('[data-sla]').forEach(element => {
    const item = game.incidents.find(entry => entry.id === element.dataset.sla);
    if (!item) return;
    const left = Math.max(0, caseFor(item).sla - (game.tick - item.at));
    element.textContent = item.breached ? 'BREACHED' : left + (view === 'overview' ? 'm' : ' min');
    element.classList.toggle('overdue', item.breached);
  });
  if ($('[data-matrix-time]')) $('[data-matrix-time]').textContent = game.matrix.remaining;
}

setInterval(() => {
  if (game.phase !== 'running' || game.paused || $('#modal').open) return;
  const count = game.incidents.length;
  const breaches = game.incidents.filter(item => item.breached).length;
  const matrixExpired = tickMatrix(game);
  realSecCounter++;
  const stepThreshold = speedMode === 1 ? 10 : 1; // 10 real sec = 1 sim min => 10 real min = 1 sim hr (40m shift)
  if (realSecCounter >= stepThreshold) {
    realSecCounter = 0;
    advance(game, 1, { tickMatrixTimer: false });
  }
  save();
  if (game.phase === 'ended') { playSfx('levelup'); render(); showSummary(); }
  else if (matrixExpired) { playSfx('warn'); render(); const entry = game.debriefs[0]; dialog(entry.title, `<p class="debrief-text">${escape(entry.explanation)}</p>`); }
  else if (count !== game.incidents.length || breaches !== game.incidents.filter(item => item.breached).length) {
    if (view !== 'matrix' || !game.matrix.active) render();
    else updateClock();
    if (count !== game.incidents.length) { playSfx('alert'); toast('New real-time ticket arrived in your queue.'); }
  } else updateClock();
}, 1000);

const initialView = location.hash.slice(1);
if (navs.some(n => n[0] === initialView)) view = initialView;
render();
if (bootError) toast('Saved career needs attention. See the warning above.', true);
