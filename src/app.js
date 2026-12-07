import { CASES, GUIDE, MATRIX_CARDS, RANKS, STAGES } from './content.js';
import { advance, caseFor, command, finished, metrics, newGame, rankFor, restoreGame, SHIFT_LENGTH } from './engine.js';

const STORAGE = 'triage-arena.career.v1';
const $ = selector => document.querySelector(selector);
const escape = text => String(text).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const money = amount => '$' + amount.toLocaleString('en-US');
const time = tick => `${String(9 + Math.floor(tick / 60)).padStart(2, '0')}:${String(tick % 60).padStart(2, '0')}`;
let game = newGame();
let view = 'overview';
let selected = 'INC-1001';
let output = '';
let component = 'optic';
let saveError = '';
let toastTimer;
let bootError = '';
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
  shield: '<path d="m12 2 9 4v6c0 5-9 10-9 10S3 17 3 12V6z"/><path d="m8 12 3 3 5-6"/>',
  activity: '<path d="M2 12h5l3-8 4 16 3-8h5"/>',
  globe: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  play: '<path d="m8 4 12 8-12 8z"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-1 .5-1 1-1 2M12 17h.01"/>',
  coin: '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 4 16 4 16 0V6M4 12v6c0 4 16 4 16 0"/>',
  flag: '<path d="M5 22V3m0 1c5-5 9 5 15 0v10c-6 5-10-5-15 0"/>',
  person: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
};
const icon = (name, cls = '') => `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.grid}</svg>`;
const navs = [
  ['overview', 'grid', 'Mission control', '01'],
  ['board', 'board', 'Defect lifecycle', '02'],
  ['matrix', 'matrix', 'Severity lab', '03'],
  ['diagnostics', 'terminal', 'Diagnostics', '04'],
  ['hall', 'server', 'Data center', '05'],
  ['network', 'network', 'Network lab', '06'],
  ['guide', 'book', 'Field guide', '07'],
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
    dialog(result.debrief.title, `<p class="modal-meta">${escape(result.debrief.incident)} / POSTMORTEM DEBRIEF</p><p class="debrief-text">${escape(result.debrief.explanation)}</p><div class="callout">${icon('book')} The best fix is the smallest one supported by evidence.</div>`);
  } else if (result.summary) showSummary();
  else toast(result.message, !result.ok);
}

function act(action, value) {
  feedback(command(game, selectedItem()?.id, action, value));
}

function metricsMarkup() {
  const data = metrics(game);
  return `<div class="metrics">
    <article class="metric"><span class="metric-icon teal">${icon('clock')}</span><div><span class="metric-label">MEAN TIME TO RESOLVE</span><strong><span data-stat="mttr">${data.mttr || '--'}</span><small> min</small></strong><span class="metric-note">Less firefighting. Faster recovery.</span></div></article>
    <article class="metric"><span class="metric-icon blue">${icon('shield')}</span><div><span class="metric-label">SLA COMPLIANCE</span><strong><span data-stat="sla">${data.sla}</span><small>%</small></strong><span class="metric-note"><i class="tiny-dot"></i> Resolve before the deadline</span></div></article>
    <article class="metric"><span class="metric-icon amber">${icon('coin')}</span><div><span class="metric-label">REPLACEMENT COST AVOIDED</span><strong data-stat="avoided">${money(game.avoided)}</strong><span class="metric-note">Evidence over expensive guesses</span></div></article>
    <article class="metric"><span class="metric-icon violet">${icon('activity')}</span><div><span class="metric-label">SIMULATED SERVICE UPTIME</span><strong><span data-stat="uptime">${data.uptime}</span><small>%</small></strong><span class="metric-note">Across this on-call shift</span></div></article>
  </div>`;
}

function render() {
  const focused = document.activeElement;
  const preserveFocus = focused?.closest('#app');
  const focusId = preserveFocus ? focused.id : '';
  const focusAction = preserveFocus ? focused.dataset.action : null;
  const focusValue = preserveFocus ? focused.dataset.value : null;
  const rank = rankFor(game.xp);
  const next = RANKS[RANKS.indexOf(rank) + 1];
  const pct = next ? Math.min(100, Math.round((game.xp - rank.xp) / (next.xp - rank.xp) * 100)) : 100;
  $('#app').innerHTML = `
    <aside class="sidebar">
      <a class="brand" href="#overview" data-view="overview" aria-label="Triage ARENA mission control"><span class="brand-mark">T<span>›</span></span><span>triage<span class="brand-arena">ARENA<span class="brand-dot">.</span></span></span></a>
      <div class="workspace-label"><span class="tiny-dot"></span> OPERATIONS WORKSPACE <span class="workspace-badge">v1.0</span></div>
      <nav aria-label="Main navigation">${navs.map(([id, glyph, label, number]) => `<button data-view="${id}" class="nav-item ${view === id ? 'active' : ''}" ${view === id ? 'aria-current="page"' : ''}>${icon(glyph)}<span>${label}</span><span class="nav-number">${id === 'board' && metrics(game).open ? metrics(game).open : number}</span></button>`).join('')}</nav>
      <div class="sidebar-bottom">
        <div class="career-card"><div class="career-top">${icon('flag')} YOUR CAREER <span>${game.xp} XP</span></div><strong>${rank.name}</strong><div class="progress"><span style="width:${pct}%"></span></div><small>${next ? `${next.xp - game.xp} XP to ${next.name}` : 'Top rank. You own the watch.'}</small><div class="hall-unlocks">${RANKS.map(r => `<span class="${game.xp >= r.xp ? 'unlocked' : ''}">HALL ${r.hall}</span>`).join('')}</div></div>
        <button class="sidebar-help" data-action="how-to">${icon('help')} First time on call? <span>↗</span></button>
        <div class="operator"><span class="avatar">UN</span><div><strong>Unigalactix</strong><small>On-call engineer</small></div><span class="online-dot" title="Local simulation"></span></div>
      </div>
    </aside>
    <div class="workspace">
      <header class="topbar"><div class="breadcrumb">Workspace <span>/</span> <strong>${navs.find(n => n[0] === view)[2]}</strong></div><div class="topbar-right"><span class="local-status"><i class="tiny-dot"></i> LOCAL SIMULATION</span><button class="icon-btn" data-action="how-to" aria-label="How to play">${icon('help')}</button><span class="top-avatar">U</span></div></header>
      <main id="main" tabindex="-1">
        ${saveError ? `<div class="save-error" role="alert">${escape(saveError)} ${button('Reset career', 'reset', 'text-btn')}</div>` : ''}
        <section class="page-heading"><div><div class="eyebrow"><span class="tiny-dot"></span> ON-CALL SIMULATOR <span class="eyebrow-divider">/</span> SHIFT ${String(game.shift).padStart(2, '0')}</div><h1>${({ overview: 'Keep the lights on.', board: 'Every defect has a journey.', matrix: 'Impact is not urgency.', diagnostics: 'Follow the evidence.', hall: 'Where cloud meets metal.', network: 'Find the path forward.', guide: 'Your on-call field guide.' })[view]}</h1><p>${({ overview: 'Triage the noise. Find the signal. Build a more reliable world.', board: 'Take ownership, isolate the fault, and verify your way to Closed.', matrix: 'One incident. Two decisions. Learn to tell severity from priority.', diagnostics: 'Good engineers have hypotheses. Great engineers test them.', hall: 'Trace the fault. Protect the redundancy. Send the right repair.', network: 'Healthy routes, complete handshakes, and no packets left behind.', guide: 'Real engineering concepts. A safe place to make mistakes.' })[view]}</p></div>
          <div class="shift-controls"><div class="shift-clock">${icon('clock')} <strong data-clock>${time(game.tick)}</strong><span>/ 13:00</span></div>${game.phase === 'ready' ? button(icon('play') + ' Start shift', 'briefing', 'btn primary') : game.phase === 'ended' ? button('Shift report ' + icon('arrow'), 'summary', 'btn primary') : `${button(icon(game.paused ? 'play' : 'pause') + (game.paused ? ' Resume' : ' Pause'), 'pause', 'btn secondary')}${button('End shift', 'end-confirm', 'text-btn')}`}</div>
        </section>
        ${game.phase === 'running' && game.paused ? `<div class="pause-banner">${icon('pause')} Shift paused. Your clock, SLAs, and rating timer are frozen. ${button('Resume shift', 'pause', 'text-btn')}</div>` : ''}
        ${metricsMarkup()}
        <div id="view-content">${({ overview: overview, board, matrix, diagnostics, hall, network, guide })[view]()}</div>
        <footer class="page-footer"><span><span class="tiny-dot"></span> Built for the engineers who keep everything running.</span><span>TRIAGE ARENA <span class="footer-divider">/</span> <a href="https://github.com/Unigalactix/Triage-ARENA" target="_blank" rel="noopener noreferrer">by Unigalactix ↗</a></span></footer>
      </main>
    </div>`;
  if (focusId) document.getElementById(focusId)?.focus({ preventScroll: true });
  else if (focusAction) {
    const same = [...document.querySelectorAll('#app [data-action]')].find(element => element.dataset.action === focusAction && element.dataset.value === focusValue && !element.disabled);
    const next = same || (focusAction === 'move' ? $('.context-actions button:not(:disabled)') : null);
    next?.focus({ preventScroll: true });
  }
}

function overview() {
  const data = metrics(game);
  const rank = rankFor(game.xp);
  return `
    <div class="overview-grid">
      <section class="hall-preview panel"><div class="panel-top dark-top"><div><span class="eyebrow">INFRASTRUCTURE OVERVIEW</span><h2>Your corner of the cloud<span class="live-pill"><i></i> ${game.phase === 'running' && !game.paused ? 'LIVE' : 'STANDBY'}</span></h2></div><button class="map-expand" data-view="hall" aria-label="Open data center">${icon('arrow')}</button></div>
        ${mapMarkup(false)}
        <div class="map-bottom"><span><i class="legend-dot green"></i> Healthy <i class="legend-dot orange"></i> Needs attention <i class="legend-dot dim"></i> Standby</span><span>${icon('globe')} US EAST <b>/</b> HALL ${rank.hall}</span></div>
      </section>
      <section class="shift-card panel"><div class="section-kicker">${icon('flag')} THE MISSION</div><div class="shift-label">SHIFT ${String(game.shift).padStart(2, '0')} <span>FOUNDATIONS${game.xp >= 1000 ? ' / CASCADE' : game.xp >= 400 ? ' / SCALE' : ''}</span></div><h2>A calm mind.<br>A reliable system.</h2><p>You are the first line of defense between a noisy alert and a real outage. Make every investigation count.</p>
        <div class="mission-item"><span class="mission-num">01</span><div><strong>Own the incoming queue</strong><small>Assign, investigate, and resolve.</small></div></div>
        <div class="mission-item"><span class="mission-num">02</span><div><strong>Diagnose before replacing</strong><small>Evidence saves time and hardware.</small></div></div>
        <div class="mission-item"><span class="mission-num">03</span><div><strong>Leave it better than you found it</strong><small>Retest the fix. Close the loop.</small></div></div>
        <div class="shift-progress"><span>SHIFT PROGRESS <b data-shift-progress>${Math.round(game.tick / SHIFT_LENGTH * 100)}%</b></span><div class="progress"><span data-timebar style="width:${game.tick / SHIFT_LENGTH * 100}%"></span></div><small><b data-stat="resolved">${data.resolved}</b> resolved <span>·</span> <b>${data.open}</b> awaiting your expertise</small></div>
      </section>
    </div>
    <div class="bottom-grid"><section class="panel queue-panel"><div class="panel-top"><div><h2>Incoming queue <span class="count-badge">${data.open}</span></h2><p>A little urgency. A lot of opportunity.</p></div><button class="text-btn" data-view="board">Open board ${icon('arrow')}</button></div>${queueMarkup()}<div class="queue-footer">${icon('bolt')} New incidents arrive throughout the shift. Protect your investigation energy.</div></section>
      <section class="panel activity-panel"><div class="panel-top"><div><h2>On the radar</h2><p>Your shift, one signal at a time.</p></div><span class="radar-dot"></span></div><div class="activity-feed">${game.events.slice(0, 4).map(entry => `<div class="activity-entry"><span class="activity-marker ${entry.tone}"></span><div><p>${escape(entry.text)}</p><small>${time(entry.tick)} <span>/</span> OPERATIONS</small></div></div>`).join('')}</div><button class="activity-link text-btn" data-action="journal">View postmortem journal ${icon('arrow')}</button></section>
    </div>
    <div class="learning-strip"><span class="learning-icon">${icon('book')}</span><div><strong>Not every red light needs a new motherboard.</strong><span>Learn real triage skills by making decisions, not memorizing definitions.</span></div><button data-view="guide" class="text-btn">Explore the field guide ${icon('arrow')}</button></div>`;
}

function queueMarkup() {
  const active = game.incidents.filter(item => !finished(item));
  if (!active.length) return `<div class="empty-state">${icon('check')}<h3>A quiet queue. Nicely done.</h3><p>${game.schedule.length ? 'Keep an eye on the radar. More reports will arrive.' : 'All reports resolved. End the shift to review your results.'}</p></div>`;
  return `<div class="queue-table"><div class="queue-table-head"><span>INCIDENT / SERVICE</span><span>IMPACT</span><span>SLA REMAINING</span><span></span></div>${active.slice(0, 4).map(item => `<button class="queue-row" data-incident="${item.id}"><span class="queue-title"><span class="incident-symbol ${caseFor(item).kind}">${icon(caseFor(item).mode === 'hall' ? 'server' : caseFor(item).mode === 'network' ? 'network' : 'terminal')}</span><span><strong>${escape(caseFor(item).title)}</strong><small>${item.id} <b>·</b> ${escape(caseFor(item).service)}</small></span></span><span>${badge(item)} <span class="priority-label">P${caseFor(item).priority}</span></span><span class="sla-cell ${item.breached ? 'overdue' : ''}" data-sla="${item.id}">${Math.max(0, caseFor(item).sla - (game.tick - item.at))} min</span><span class="row-arrow">${icon('arrow')}</span></button>`).join('')}</div>`;
}

function mapMarkup(full) {
  const level = RANKS.indexOf(rankFor(game.xp));
  const columns = 4 + level * 2;
  const floorColumns = 4 + columns * 2;
  const rackIds = ['A', 'B'].flatMap(row => Array.from({ length: columns }, (_, i) => `${row}-${String(i + 1).padStart(2, '0')}`));
  const width = 830 + level * 140;
  const height = 430 + level * 64;
  const project = (c, r) => [392 + (c - r) * 35, 60 + (c + r) * 16];
  const polygon = points => points.map(p => p.join(',')).join(' ');
  let tiles = '';
  for (let r = 0; r < 11; r++) for (let c = 0; c < floorColumns; c++) {
    const corners = [project(c, r), project(c + 1, r), project(c + 1, r + 1), project(c, r + 1)];
    tiles += `<polygon points="${polygon(corners)}" fill="${r === 4 || r === 5 ? '#143943' : '#122c38'}" stroke="#21404b" stroke-width=".6"/>`;
  }
  const racks = rackIds.map((id, i) => {
    const [x, y] = project(2 + (i % columns) * 2.1, i < columns ? 2 : 7);
    const active = game.incidents.find(item => caseFor(item).rack === id && !finished(item));
    const warn = !!active;
    const color = warn ? '#f5ad58' : '#55d6ba';
    const slots = Array.from({ length: 6 }, (_, j) => `<path d="m${x - 26} ${y - 77 + j * 9} 29 13" stroke="#3a6570" stroke-width="4"/><path d="m${x - 24} ${y - 78 + j * 9} 23 10" stroke="#152d39" stroke-width="3"/><circle cx="${x - 22}" cy="${y - 77 + j * 9}" r="1.4" fill="${j === 2 ? color : '#47b69f'}" class="${warn ? 'blink-light' : ''}"/>`).join('');
    return `<g class="rack ${full && selectedItem() && caseFor(selectedItem()).rack === id ? 'selected-rack' : ''}" role="button" tabindex="0" aria-label="Rack ${id}${warn ? ', alert: ' + escape(caseFor(active).title) : ', healthy'}" data-rack="${id}">
      <polygon points="${x - 38},${y + 3} ${x + 5},${y + 24} ${x + 45},${y + 5} ${x + 5},${y - 13}" fill="#071b26" opacity=".65"/>
      <path d="m${x - 30} ${y - 84} 35 16v79l-35-16Z" fill="#204650" stroke="#51727b" stroke-width=".8"/>
      <path d="m${x + 5} ${y - 68} 29-14v79L${x + 5} ${y + 11}Z" fill="#102936" stroke="#325763" stroke-width=".8"/>
      <path d="m${x - 30} ${y - 84} 29-14 35 16-29 14Z" fill="#355761" stroke="#729197" stroke-width=".8"/>
      <path d="m${x - 22} ${y - 85} 21-10 21 10-21 10Z" fill="#294a54"/>
      ${slots}<path d="m${x + 12} ${y - 55} 14-7m-14 13 14-7m-14 13 14-7m-14 13 14-7m-14 13 14-7" stroke="#284b58" stroke-width="2"/>
      <path class="rack-indicator" d="m${x - 26} ${y - 20} 26 12" stroke="${color}" stroke-width="2.5"/>
      <text x="${x}" y="${y + 35}" text-anchor="middle" fill="${warn ? '#ffcb8c' : '#8db7bf'}" font-size="10" font-family="monospace" letter-spacing="1">${id}</text>
      ${warn ? `<circle cx="${x + 2}" cy="${y - 110}" r="9" fill="#473f2f" stroke="#f3b35f"/><text x="${x + 2}" y="${y - 106}" text-anchor="middle" fill="#ffce87" font-size="12" font-weight="bold">!</text>` : ''}
    </g>`;
  }).join('');
  return `<div class="map-scene ${full ? 'full-map' : ''}"><div class="map-overlay"><span><i class="tiny-dot"></i> ${game.phase === 'running' ? 'TELEMETRY CONNECTED' : 'AWAITING YOUR SHIFT'}</span><small>${rackIds.length} RACKS <span>·</span> ${level === 2 ? 'MULTI-TENANT CLUSTER' : 'A/B REDUNDANCY'}</small></div><svg class="datacenter-map" viewBox="0 0 ${width} ${height}" aria-label="Interactive isometric data center with ${rackIds.length} server racks" role="img"><defs><radialGradient id="floor-glow"><stop stop-color="#1b4e56" stop-opacity=".65"/><stop offset="1" stop-color="#0b202d" stop-opacity="0"/></radialGradient></defs><ellipse cx="${width / 2}" cy="${height / 2}" rx="${width / 2 - 35}" ry="${height / 2 - 25}" fill="url(#floor-glow)"/>${tiles}<path d="m250 217 219 101" stroke="#4bc5ba" stroke-width="1.5" stroke-dasharray="5 6" opacity=".6" class="flow-line"/>${racks}<g transform="translate(397 272)"><ellipse cy="10" rx="11" ry="5" fill="#061a26"/><path d="M-5 0v8m9-7v10" stroke="#86c8c0" stroke-width="4"/><path d="M-6-10 5-8 7 3-7-1Z" fill="#19b79d"/><circle cy="-16" r="6" fill="#edd3ae"/><path d="M-6-18q6-10 12 2" fill="#183444"/></g><text x="138" y="331" fill="#5b8c98" font-size="9" letter-spacing="3" transform="rotate(25 138 331)">COLD AISLE</text><text x="${width - 186}" y="${height - 87}" fill="#5b8c98" font-size="9" letter-spacing="3" transform="rotate(-25 ${width - 186} ${height - 87})">HOT AISLE</text></svg><div class="map-coordinates">39° 02' N <span>/</span> 77° 29' W <span class="sim-label">SIMULATED SITE</span></div></div>`;
}

function incidentPicker(mode) {
  const item = selectedItem();
  return `<div class="tool-toolbar"><div>${icon(({ diagnostics: 'terminal', hall: 'server', network: 'network', board: 'board' })[mode])}<span>ACTIVE INVESTIGATION</span></div><label class="sr-only" for="incident-picker">Select incident</label><select id="incident-picker">${game.incidents.map(entry => `<option value="${entry.id}" ${entry.id === item?.id ? 'selected' : ''}>${entry.id} · ${escape(caseFor(entry).title)}${finished(entry) ? ' [resolved]' : ''}</option>`).join('')}</select></div>`;
}

function incidentContext() {
  const item = selectedItem();
  if (!item) return '';
  const info = caseFor(item);
  const next = STAGES[STAGES.indexOf(item.stage) + 1];
  return `<section class="incident-context panel"><div class="context-head"><div class="tag-row">${badge(item)}<span class="priority-label">PRIORITY ${info.priority}</span><span class="status-tag">${item.stage}</span><span class="mono muted">${item.id}</span>${game.xp >= 1000 ? `<span class="tenant-label">${escape(info.tenant)} / ${escape(info.rack)}</span>` : ''}</div><span class="energy">${icon('bolt')} ${item.energy}/12 energy</span></div><h2>${escape(info.title)}</h2><p>${escape(info.description)}</p><div class="context-actions">
    ${['New', 'Assigned'].includes(item.stage) ? button(item.stage === 'New' ? 'Take ownership' : 'Begin investigation', 'move', 'btn primary', `data-value="${next}"`) : ''}
    ${item.stage === 'Fixed' ? button('Move to Retest', 'move', 'btn primary', 'data-value="Retest"') : ''}
    ${item.stage === 'Retest' ? `${button(item.verified ? icon('check') + ' Verification passed' : 'Run verification', 'verify', 'btn secondary', item.verified ? 'disabled' : '')}${button('Close incident', 'move', 'btn primary', `data-value="Closed" ${!item.verified ? 'disabled' : ''}`)}${button('Reopen', 'move', 'text-btn', 'data-value="Open"')}` : ''}
    ${item.stage === 'Open' ? `<span class="muted small">${icon('shield')} ${item.diagnosis ? `Isolated: ${item.diagnosis}` : 'Isolate the fault domain before applying a fix.'}</span>` : ''}
    ${finished(item) ? `<span class="success-text">${icon('check')} Resolved at ${time(item.resolvedAt)}${item.canonical ? ' / linked to ' + escape(item.canonical) : ''}</span>` : ''}
    ${!finished(item) && item.energy <= 4 ? button('Escalate (+4 energy / 10 min)', 'escalate', 'btn secondary') : ''}
    ${!finished(item) ? `<span class="context-sla">SLA <strong data-sla="${item.id}">${Math.max(0, info.sla - (game.tick - item.at))} min</strong></span>` : ''}
  </div></section>`;
}

function board() {
  return `${incidentPicker('board')}<div class="board-help"><span>${icon('board')} Drag tickets to the next stage, or select a ticket and use the controls below.</span><span>FIX WITH EVIDENCE. CLOSE WITH CONFIDENCE.</span></div>
    <div class="kanban">${STAGES.map(stage => `<section class="kanban-column" data-stage="${stage}" aria-label="${stage} tickets"><div class="column-title"><span class="stage-dot stage-${stage.toLowerCase()}"></span><h2>${stage}</h2><span>${game.incidents.filter(item => item.stage === stage).length}</span></div><div class="column-cards">${game.incidents.filter(item => item.stage === stage).map(item => `<button draggable="true" data-ticket="${item.id}" class="ticket ${item.id === selected ? 'selected' : ''}" aria-label="Select ${item.id}: ${escape(caseFor(item).title)}"><div><span class="mono">${item.id}</span>${badge(item)}</div><h3>${escape(caseFor(item).title)}</h3><p>${escape(caseFor(item).service)}</p><footer><span>P${caseFor(item).priority}</span><span>${item.energy} ${icon('bolt')}</span></footer></button>`).join('') || '<div class="column-empty">Clear for now</div>'}</div></section>`).join('')}</div>
    ${incidentContext()}<div class="two-col"><section class="panel tool-panel"><span class="eyebrow">NEXT BEST ACTION</span><h2>A ticket is more than a status.</h2><p>Open the correct workspace to collect evidence and apply a mitigation. The board records the journey, not just the destination.</p><div class="button-row">${button(icon('terminal') + ' Diagnostic workbench', 'go-diagnostics', 'btn primary')}${button(icon('server') + ' Data center', 'go-hall', 'btn secondary')}${button(icon('network') + ' Network lab', 'go-network', 'btn secondary')}</div></section><section class="panel tool-panel"><span class="eyebrow">REPORT VALIDATION</span><h2>Duplicate or not a defect?</h2><p>Inspect service logs first. Link matching reports to a canonical defect; reject only when evidence confirms expected behavior.</p><label for="canonical">Canonical incident</label><select id="canonical">${game.incidents.filter(item => item.id !== selected).map(item => `<option value="${item.id}">${item.id} · ${escape(caseFor(item).title)}</option>`).join('')}</select><div class="button-row">${button('Link duplicate', 'duplicate', 'btn secondary')}${button('Reject invalid report', 'reject', 'btn secondary')}${button('Inspect service logs (1 energy)', 'inspect', 'text-btn', 'data-value="journal"')}</div></section></div>
    ${output ? `<pre class="inline-output">${escape(output)}</pre>` : ''}<section class="dispositions"><h3>Resolved dispositions</h3>${game.incidents.filter(item => ['Duplicate', 'Rejected'].includes(item.stage)).map(item => `<span class="status-tag">${item.id} / ${item.stage}${item.canonical ? ' → ' + escape(item.canonical) : ''}</span>`).join('') || '<span class="muted small">No duplicate or invalid reports dispositioned yet.</span>'}</section>`;
}

function diagnostics() {
  const item = selectedItem();
  return `${incidentPicker('diagnostics')}${incidentContext()}<div class="diagnostic-grid">
    <section class="terminal-panel panel"><div class="terminal-title"><span class="terminal-dots"><i></i><i></i><i></i></span><span>ops@triage-arena:~ / simulated shell</span>${icon('terminal')}</div><div class="terminal-output"><div class="terminal-welcome">TRIAGE OS <span>v1.0</span><br><span class="terminal-muted">Read-only diagnostics. No commands run on your computer.</span></div>${item?.evidence.length ? item.evidence.map(key => `<div class="terminal-block"><p><b>oncall@${escape(caseFor(item).rack.toLowerCase())}</b><span>:~$</span> ${escape(({ journal: 'journalctl -u service --since shift-start', kernel: 'dmesg | grep -E "MCE|EDAC|AER"', bmc: 'ipmitool sel elist', optics: 'show interfaces transceiver detail' })[key])}</p><pre>${escape(caseFor(item).logs[key])}</pre></div>`).join('') : '<p class="terminal-muted">Select a diagnostic source below to collect your first evidence.</p>'}<p class="terminal-prompt">oncall@arena:~$ <span class="cursor">▍</span></p></div><div class="terminal-controls">${[['journal', 'Service logs', 'systemctl / journalctl'], ['kernel', 'Kernel & memory', 'MCE / EDAC / PCIe'], ['bmc', 'BMC event log', 'IPMI / SEL'], ['optics', 'Link telemetry', 'DOM / CRC counters']].map(([key, title, sub]) => `<button class="${item?.evidence.includes(key) ? 'collected' : ''}" data-action="inspect" data-value="${key}"><span>${item?.evidence.includes(key) ? icon('check') : icon('terminal')} ${title}</span><small>${sub} <b>${item?.evidence.includes(key) ? 'collected' : '1 energy'}</b></small></button>`).join('')}</div></section>
    <section class="panel tool-panel hypothesis-panel"><span class="eyebrow">FAULT ISOLATION</span><h2>What does the evidence say?</h2><p>Correlate at least two sources, then commit to a fault domain. A guess is not a diagnosis.</p><div class="domain-options">${[['code', 'terminal', 'Code regression', 'A deployment or application defect.'], ['config', 'network', 'Configuration', 'A setting, route, or environment mismatch.'], ['hardware', 'server', 'Physical hardware', 'A component, connection, or power fault.']].map(([key, glyph, title, sub]) => `<button data-action="diagnose" data-value="${key}" class="domain-card ${item?.diagnosis === key ? 'chosen' : ''}">${icon(glyph)}<span><strong>${title}</strong><small>${sub}</small></span>${item?.diagnosis === key ? icon('check') : '<span class="radio-ring"></span>'}</button>`).join('')}</div><div class="callout">${icon('bolt')} Diagnosing costs 1 energy. Let the evidence narrow your search.</div><h3>Apply a mitigation <small>2 energy</small></h3><div class="button-stack">${button('Roll back release + stage null-guard fix', 'remedy', 'btn secondary', 'data-value="rollback"')}${button('Restore approved configuration', 'remedy', 'btn secondary', 'data-value="config"')}${button('Dispatch physical technician ' + icon('arrow'), 'go-hall', 'text-btn')}${button('Investigate network path ' + icon('arrow'), 'go-network', 'text-btn')}</div></section>
    </div>`;
}

function hall() {
  const item = selectedItem();
  return `${incidentPicker('hall')}${incidentContext()}<div class="hall-grid"><section class="panel hall-preview"><div class="panel-top dark-top"><div><span class="eyebrow">PHYSICAL INFRASTRUCTURE / HALL ${rankFor(game.xp).hall}</span><h2>Follow the blinking light.</h2></div><span class="live-pill"><i></i> ${metrics(game).open} ALERTS</span></div>${mapMarkup(true)}<div class="map-bottom"><span>${icon('person')} Click an alerted rack to investigate.</span><span>A/B FEEDS <i class="legend-dot green"></i></span></div></section>
    <section class="panel tool-panel maintenance-panel"><span class="eyebrow">TECHNICIAN DISPATCH</span><h2>Smallest effective repair.</h2><p>First isolate hardware at Diagnostics. Each dispatch costs 2 energy. Replacements also spend budget.</p><div class="budget-meter"><span>SHIFT HARDWARE BUDGET</span><strong>${money(game.budget)}</strong><small>${money(game.spent)} spent · ${money(game.avoided)} avoided</small></div>
      <label for="component">Target component</label><select id="component">${[['optic', 'Optic / LC connector ($300 replacement)'], ['ram', 'RAM / DIMM ($450 replacement)'], ['pcie', 'PCIe accelerator ($1,200 replacement)'], ['mainboard', 'Motherboard ($2,400 replacement)']].map(([key, title]) => `<option value="${key}" ${component === key ? 'selected' : ''}>${title}</option>`).join('')}</select>
      <div class="crr-steps">${[['clean', '01', 'Clean / inspect'], ['reseat', '02', 'Reseat'], ['replace', '03', 'Replace']].map(([step, num, text]) => `<button data-action="hardware" data-value="${step}" class="${item?.steps.includes(step) ? 'done' : ''}"><span>${item?.steps.includes(step) ? icon('check') : num}</span><strong>${text}</strong>${icon('arrow')}</button>`).join('')}</div>
      <div class="safety-note">${icon('shield')} Simulated approved maintenance only. Real work requires site SOPs, qualified staff, ESD controls, and safe isolation.</div>
    </section></div>
    <section class="panel power-panel"><div><span class="eyebrow">POWER REDUNDANCY</span><h2>Two feeds. No single point of failure.</h2><p>Preserve the healthy path while qualified facilities staff restores the failed input.</p></div><div class="power-feeds"><div class="feed ${item?.feedA ? 'healthy' : 'failed'}">${icon('bolt')}<span>FEED A<strong>${item?.feedA ? 'Available' : 'Input lost'}</strong></span></div><div class="feed ${item?.feedB ? 'healthy' : 'failed'}">${icon('bolt')}<span>FEED B<strong>${item?.feedB ? 'Available' : 'Input lost'}</strong></span></div></div><div class="button-stack">${button('Dispatch: restore feed A', 'feed', 'btn primary', 'data-value="restore-a"')}${button('Test: disconnect feed B', 'feed', 'text-btn danger', 'data-value="disconnect-b"')}</div></section>`;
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
  return `${incidentPicker('network')}${incidentContext()}<div class="two-col"><section class="panel tool-panel fabric-panel"><span class="eyebrow">PACKET ROUTE PUZZLE</span><h2>Restore the leaf-spine fabric.</h2><p>Withdraw the black hole. Repair the link. Advertise only healthy paths. Each operation costs 1 energy.</p>
    <div class="fabric-diagram"><svg viewBox="0 0 500 210" role="img" aria-label="Two leaves connected to spine A and spine B. Spine B has a failed uplink until repaired."><path d="M125 155 160 55 370 155M125 155 340 55 370 155" fill="none" stroke="#c6d9db" stroke-width="3"/><path d="m125 155 35-100 210 100" fill="none" stroke="#0aab8f" stroke-width="2.5" stroke-dasharray="6 5" class="flow-line"/><path d="m125 155 215-100 30 100" fill="none" stroke="${net?.link ? '#0aab8f' : '#ed9950'}" stroke-width="2.5" stroke-dasharray="${net?.link ? '6 5' : '4 6'}" class="${net?.link ? 'flow-line' : ''}"/><rect x="102" y="25" width="116" height="46" rx="9" fill="#e1f4ef" stroke="#86ccbd"/><rect x="282" y="25" width="116" height="46" rx="9" fill="${net?.link ? '#e1f4ef' : '#fff1df'}" stroke="${net?.link ? '#86ccbd' : '#e5b47c'}"/><rect x="70" y="145" width="110" height="42" rx="8" fill="#edf1f4" stroke="#ccd6df"/><rect x="315" y="145" width="110" height="42" rx="8" fill="#edf1f4" stroke="#ccd6df"/><g text-anchor="middle" fill="#28444e" font-size="12" font-weight="600"><text x="160" y="53">SPINE A ✓</text><text x="340" y="53">SPINE B ${net?.link ? '✓' : '!'}</text><text x="125" y="171">LEAF 01</text><text x="370" y="171">LEAF 02</text></g></svg></div>
    <div class="network-state"><span><i class="tiny-dot"></i> A: ADVERTISED / HEALTHY</span><span class="${net?.pathB && !net?.link ? 'warning-text' : ''}">B: ${net?.pathB ? 'ADVERTISED' : 'WITHDRAWN'} / ${net?.link ? 'HEALTHY' : 'LINK DOWN'}</span></div><div class="button-row">${button('1. Withdraw B', 'network', 'btn secondary', 'data-value="withdraw"')}${button('2. Repair + test uplink', 'network', 'btn secondary', 'data-value="repair-link"')}${button('3. Advertise B', 'network', 'btn secondary', 'data-value="advertise"')}</div>${button('Probe both ECMP paths ' + icon('arrow'), 'network', 'btn primary', 'data-value="test"')}</section>
    <section class="panel tool-panel boot-panel"><span class="eyebrow">PROVISIONING PUZZLE</span><h2>From bare metal to first boot.</h2><p>A working lease is only the first chapter. Resolve the whole boot chain. Each operation costs 1 energy.</p><div class="boot-step"><span class="step-number">01</span><div><h3>Reach the right subnet</h3><p>Provisioning is on VLAN 120.</p>${button(net?.relay ? icon('check') + ' Relay: VLAN 120' : 'Correct DHCP relay (110 → 120)', 'network', 'btn secondary', `data-value="relay" ${net?.relay ? 'disabled' : ''}`)}</div></div>
    <div class="boot-step"><span class="step-number">02</span><div><h3>Complete DORA in order</h3><div class="dora-chain">${['Discover', 'Offer', 'Request', 'Acknowledge'].map(packet => button(`${net?.dora.includes(packet) ? icon('check') : ''}${packet}`, 'network', `dora-packet ${net?.dora.includes(packet) ? 'done' : ''}`, `data-value="${packet}" ${net?.dora.includes(packet) ? 'disabled' : ''}`)).join('')}</div></div></div>
    <div class="boot-step"><span class="step-number">03</span><div><h3>Finish the boot chain</h3><div class="button-row">${button(net?.pxe ? icon('check') + ' PXE ready' : 'Set PXE boot filename', 'network', 'btn secondary', `data-value="pxe" ${net?.pxe ? 'disabled' : ''}`)}${button(net?.dns ? icon('check') + ' DNS ready' : 'Restore DNS resolver', 'network', 'btn secondary', `data-value="dns" ${net?.dns ? 'disabled' : ''}`)}</div></div></div>${button('Run end-to-end boot probe ' + icon('arrow'), 'network', 'btn primary', 'data-value="test"')}</section></div><div class="callout spaced">${icon('terminal')} Start with the workbench to isolate the fault. These are isolated training networks, not live infrastructure.</div>`;
}

function guide() {
  return `<div class="guide-layout"><section class="panel guide-intro"><span class="eyebrow">THE ENGINEER'S HANDBOOK</span><h2>Learn the why.<br>Practice the how.</h2><p>Every scenario is a small lesson in reducing uncertainty. Read a runbook, test a hypothesis, and carry the learning into the next shift.</p><div class="guide-stats"><span><strong>5</strong> learning systems</span><span><strong>10</strong> incident patterns</span><span><strong>3</strong> career ranks</span></div><h3>Your career ladder</h3>${RANKS.map((rank, index) => `<div class="rank-row ${game.xp >= rank.xp ? 'earned' : ''}"><span>${game.xp >= rank.xp ? icon('check') : '0' + (index + 1)}</span><div><strong>${rank.name}</strong><small>${rank.xp.toLocaleString()} XP / ${rank.unlock}</small></div></div>`).join('')}${button('Read postmortem journal ' + icon('arrow'), 'journal', 'btn secondary')}<hr><p class="small">Data stays in this browser. No sign-in, tracking, paid services, or real shell access.</p>${button('Reset career & local save', 'reset', 'text-btn danger')}</section><section class="guide-lessons">${GUIDE.map(([title, text], index) => `<details class="panel lesson" ${index === 0 ? 'open' : ''}><summary><span>${String(index + 1).padStart(2, '0')}</span><h3>${title}</h3><b>+</b></summary><p>${escape(text)}</p></details>`).join('')}</section></div>`;
}

function showSummary() {
  const data = metrics(game);
  dialog(`Shift ${game.shift} handed over.`, `<p class="debrief-text">The best engineers don't just restore service. They leave the next shift a better system.</p><div class="summary-stats"><div><strong>${data.resolved}/${game.incidents.length}</strong><span>reports resolved</span></div><div><strong>${data.mttr}m</strong><span>mean resolution</span></div><div><strong>${data.sla}%</strong><span>SLA compliance</span></div><div><strong>${data.uptime}%</strong><span>service uptime</span></div><div><strong>${money(game.avoided)}</strong><span>replacement cost avoided</span></div><div><strong>${game.xp}</strong><span>career XP</span></div></div><div class="callout">${icon('flag')} ${rankFor(game.xp).name} / Hall ${rankFor(game.xp).hall} access</div><p class="small muted">${metrics(game).open} unresolved reports and ${game.schedule.length} not-yet-arrived reports are recorded in the handover. SLA scoring includes unresolved arrived reports. This simulation's uptime tracks critical-service outage minutes, not a production availability SLI.</p>`, button('Review the shift', 'close-modal', 'btn secondary') + button('Prepare next shift ' + icon('arrow'), 'next', 'btn primary'));
}

function navigate(next) {
  if (!navs.some(n => n[0] === next)) return;
  view = next;
  output = '';
  history.replaceState(null, '', '#' + view);
  render();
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

document.addEventListener('click', event => {
  const nav = event.target.closest('[data-view]');
  if (nav) { event.preventDefault(); navigate(nav.dataset.view); return; }
  const incident = event.target.closest('[data-incident], [data-ticket]');
  if (incident) { selectIncident(incident.dataset.incident || incident.dataset.ticket, !!incident.dataset.incident); return; }
  const rack = event.target.closest('[data-rack]');
  if (rack) {
    const item = game.incidents.find(entry => caseFor(entry).rack === rack.dataset.rack && !finished(entry));
    if (item) { selected = item.id; component = caseFor(item).component || 'optic'; navigate('hall'); }
    else toast(`Rack ${rack.dataset.rack}: no active alerts. Healthy infrastructure is a good thing.`);
    return;
  }
  const target = event.target.closest('[data-action]');
  if (!target) return;
  const { action, value } = target.dataset;
  if (action === 'close-modal') { $('#modal').close(); return; }
  if (action.startsWith('go-')) { navigate(action.slice(3)); return; }
  if (action === 'briefing') {
    dialog('Your watch starts now.', `<p class="debrief-text">Welcome to the hybrid cloud, engineer. You have a four-hour simulated shift and a queue that won't stay quiet.</p><div class="briefing-list"><p>${icon('clock')} <span><strong>1 second = 1 simulated minute.</strong> Pause whenever you need. Background tabs freeze automatically.</span></p><p>${icon('bolt')} <span><strong>12 energy per incident.</strong> Inspect logs, isolate a fault domain, and apply a small, evidence-led fix.</span></p><p>${icon('board')} <span><strong>Own the lifecycle.</strong> New → Assigned → Open → Fixed → Retest → Closed. A fix needs verification.</span></p><p>${icon('flag')} <span><strong>Learn by doing.</strong> Close reports and train in the Severity lab to unlock bigger halls.</span></p></div>`, button("Let's take the watch " + icon('arrow'), 'start', 'btn primary'));
    return;
  }
  if (action === 'how-to') {
    dialog('A quick on-call orientation.', `<div class="briefing-list"><p>${icon('play')} <span><strong>Start a shift</strong> from Mission control. Take ownership of a ticket, then begin investigation.</span></p><p>${icon('terminal')} <span><strong>Collect two evidence sources</strong> in Diagnostics and choose code, configuration, or hardware.</span></p><p>${icon('server')} <span><strong>Apply the right remedy</strong> at the workbench, in the data center, or in the network lab.</span></p><p>${icon('check')} <span><strong>Retest and close</strong> to earn XP. Practice Severity lab rounds while watching the queue.</span></p></div><div class="callout">${icon('help')} Keyboard: 1–7 changes workspace. Space pauses or resumes. All drag actions have button alternatives. The field guide has the full rubric and safety notes.</div>`);
    return;
  }
  if (action === 'rubric') { dialog('Severity measures impact. Priority measures urgency.', `<p class="debrief-text">${escape(GUIDE[2][1])}</p>`); return; }
  if (action === 'journal') {
    dialog('The postmortem journal.', game.debriefs.length ? `<div class="journal-entries">${game.debriefs.map(entry => `<article><span class="eyebrow">${escape(entry.incident)} / ${time(entry.tick)}</span><h3>${escape(entry.title)}</h3><p>${escape(entry.explanation)}</p></article>`).join('')}</div>` : '<div class="empty-state"><h3>No pages written. Yet.</h3><p>Your decisions and incident resolutions become learning notes here.</p></div>');
    return;
  }
  if (action === 'summary') { showSummary(); return; }
  if (action === 'end-confirm') { dialog('Hand over the shift early?', `<p class="debrief-text">Unresolved arrived reports count against SLA compliance. You can still review the shift and keep all earned career XP.</p>`, button('Keep working', 'close-modal', 'btn secondary') + button('End shift', 'end', 'btn primary')); return; }
  if (action === 'reset') { dialog('Start a fresh career?', '<p class="debrief-text">This clears the saved shift, XP, and journal in this browser. This cannot be undone.</p>', button('Keep my career', 'close-modal', 'btn secondary') + button('Reset career', 'reset-confirm', 'btn danger-btn')); return; }
  if (action === 'reset-confirm') {
    try { localStorage.removeItem(STORAGE); } catch (error) { toast('Cannot clear storage: ' + error.message, true); return; }
    game = newGame(); selected = 'INC-1001'; bootError = ''; saveError = ''; view = 'overview';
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
  if (action === 'hardware') { act(action, { step: value, component: $('#component').value }); return; }
  if (action === 'duplicate') { act('dispose', { type: 'duplicate', canonical: $('#canonical')?.value }); return; }
  if (action === 'reject') { act('dispose', { type: 'reject' }); return; }
  if (['start', 'next', 'end'].includes(action)) $('#modal').close();
  if (action === 'next') { selected = 'INC-1001'; view = 'overview'; output = ''; }
  act(action, value);
});

document.addEventListener('change', event => {
  if (event.target.id === 'incident-picker') selectIncident(event.target.value, false);
  if (event.target.id === 'component') component = event.target.value;
});
document.addEventListener('submit', event => {
  if (event.target.id !== 'rating-form') return;
  event.preventDefault();
  const data = new FormData(event.target);
  act('matrix-answer', { severity: Number(data.get('severity')), priority: Number(data.get('priority')) });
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
  if (['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON', 'SUMMARY'].includes(event.target.tagName) || $('#modal').open) return;
  const rack = event.target.closest('[data-rack]');
  if (rack && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); rack.dispatchEvent(new MouseEvent('click', { bubbles: true })); return; }
  if (event.key >= '1' && event.key <= '7') navigate(navs[Number(event.key) - 1][0]);
  if (event.code === 'Space') { event.preventDefault(); act('pause'); }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.phase === 'running' && !game.paused) { game.paused = true; save(); render(); }
});
window.addEventListener('beforeunload', save);

function updateClock() {
  const clock = $('[data-clock]');
  if (!clock) return;
  clock.textContent = time(game.tick);
  const data = { ...metrics(game), avoided: money(game.avoided) };
  document.querySelectorAll('[data-stat]').forEach(element => { element.textContent = data[element.dataset.stat] || (element.dataset.stat === 'mttr' ? '--' : '0'); });
  document.querySelectorAll('[data-sla]').forEach(element => {
    const item = game.incidents.find(entry => entry.id === element.dataset.sla);
    if (!item) return;
    const left = Math.max(0, caseFor(item).sla - (game.tick - item.at));
    element.textContent = item.breached ? 'BREACHED' : left + ' min';
    element.classList.toggle('overdue', item.breached);
  });
  if ($('[data-shift-progress]')) $('[data-shift-progress]').textContent = `${Math.round(game.tick / SHIFT_LENGTH * 100)}%`;
  if ($('[data-timebar]')) $('[data-timebar]').style.width = `${game.tick / SHIFT_LENGTH * 100}%`;
  if ($('[data-matrix-time]')) $('[data-matrix-time]').textContent = game.matrix.remaining;
}

setInterval(() => {
  if (game.phase !== 'running' || game.paused || $('#modal').open) return;
  const count = game.incidents.length;
  const active = game.matrix.active;
  const breaches = game.incidents.filter(item => item.breached).length;
  advance(game);
  save();
  if (game.phase === 'ended') { render(); showSummary(); }
  else if (active && !game.matrix.active) { render(); const entry = game.debriefs[0]; dialog(entry.title, `<p class="debrief-text">${escape(entry.explanation)}</p>`); }
  else if (count !== game.incidents.length || breaches !== game.incidents.filter(item => item.breached).length) {
    // Keep an in-progress rating choice intact when unrelated incidents arrive.
    if (view !== 'matrix' || !game.matrix.active) render();
    else updateClock();
    if (count !== game.incidents.length) toast('New incident in the incoming queue.');
  } else updateClock();
}, 1000);

const initialView = location.hash.slice(1);
if (navs.some(n => n[0] === initialView)) view = initialView;
render();
if (bootError) toast('Saved career needs attention. See the warning above.', true);
