import { RANKS } from './content.js';
import { caseFor, currentRank, finished } from './engine.js';

const escape = text => String(text).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

export const FLOOR_STATIONS = [
  { id: 'diagnostics', label: 'Ops Terminal', sub: 'CLI & Logs', x: 145, y: 125, color: '#26d0b1' },
  { id: 'board', label: 'DRV Board', sub: 'Kanban Triage', x: 675, y: 115, color: '#64a6ff' },
  { id: 'matrix', label: 'War Room', sub: 'Sev / Pri Lab', x: 105, y: 385, color: '#f5b056' },
  { id: 'network', label: 'Spine-Leaf Cage', sub: 'ECMP & DORA', x: 725, y: 385, color: '#a78bfa' },
  { id: 'guide', label: 'SRE Academy', sub: 'Lessons & Quiz', x: 415, y: 410, color: '#38bdf8' },
];

export function rackPositions(game) {
  const level = currentRank(game).hallLevel;
  const columns = 4 + level * 2;
  const rackIds = ['A', 'B'].flatMap(row => Array.from({ length: columns }, (_, i) => `${row}-${String(i + 1).padStart(2, '0')}`));
  const project = (c, r) => [392 + (c - r) * 35, 60 + (c + r) * 16];
  return rackIds.map((id, i) => {
    const [x, y] = project(2 + (i % columns) * 2.1, i < columns ? 2 : 7);
    return { id, x, y };
  });
}

export function nearestInteractable(game, player) {
  let best = null;
  for (const st of FLOOR_STATIONS) {
    const dist = Math.hypot(player.x - st.x, player.y - st.y);
    if (dist < 78 && (!best || dist < best.dist)) best = { type: 'station', id: st.id, label: st.label, dist };
  }
  for (const rack of rackPositions(game)) {
    const dist = Math.hypot(player.x - rack.x, player.y - rack.y);
    if (dist < 72 && (!best || dist < best.dist)) best = { type: 'rack', id: rack.id, label: `Rack ${rack.id}`, dist };
  }
  return best;
}

function humanAvatarSvg(id, x, y, role, stateClass, label, bubble = '') {
  const isTech = role === 'tech';
  const jacket = isTech ? '#f59e0b' : '#12b89a';
  const accent = isTech ? '#fde68a' : '#99f6e4';
  const badgeBg = isTech ? '#3a270d' : '#0b2430';
  const badgeStroke = isTech ? '#f5ad58' : '#2ee2c0';
  const badgeText = isTech ? '#ffe2a8' : '#aef7e8';
  return `<g id="${id}" class="human-avatar ${stateClass}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">
    <ellipse cy="13" rx="14" ry="5.5" fill="#04131d" opacity=".78"/>
    <circle cy="10" r="16" fill="none" stroke="${badgeStroke}" stroke-width="1.2" opacity="${stateClass ? '.8' : '.35'}"/>
    <g class="human-body">
      <g class="leg-l"><path d="M-3.5 1 L-4.5 11" stroke="#2c4959" stroke-width="4" stroke-linecap="round"/><ellipse cx="-4.5" cy="12" rx="2.8" ry="1.6" fill="#102029"/></g>
      <g class="leg-r"><path d="M3.5 1 L4.5 11" stroke="#3c6073" stroke-width="4" stroke-linecap="round"/><ellipse cx="4.5" cy="12" rx="2.8" ry="1.6" fill="#102029"/></g>
      <rect x="-7" y="-12" width="14" height="14" rx="4.5" fill="${jacket}" stroke="#0a1f2b" stroke-width=".8"/>
      <path d="M-5 -10 v10 M5 -10 v10" stroke="${accent}" stroke-width="1.6" opacity=".85"/>
      <g class="arm-l"><path d="M-7 -9 L-11 -1" stroke="${jacket}" stroke-width="3.2" stroke-linecap="round"/><circle cx="-11" cy="0" r="2" fill="#f1d5b0"/></g>
      <g class="arm-r"><path d="M7 -9 L11 -1" stroke="${jacket}" stroke-width="3.2" stroke-linecap="round"/><circle cx="11" cy="0" r="2" fill="#f1d5b0"/>${isTech ? '<path d="M11 0 L15 -4" stroke="#93e7ff" stroke-width="1.8" stroke-linecap="round"/>' : ''}</g>
      <circle cy="-19" r="6" fill="#f1d5b0"/>
      <circle cx="-2" cy="-19.5" r=".8" fill="#172c38"/><circle cx="2" cy="-19.5" r=".8" fill="#172c38"/>
      ${isTech
        ? '<path d="M-7.5 -21 Q0 -30 7.5 -21 Z" fill="#f59e0b" stroke="#784208" stroke-width=".9"/><rect x="-8.5" y="-21.5" width="17" height="2" rx="1" fill="#fbbf24"/>'
        : '<path d="M-6.5 -21 Q0 -29 6.5 -21 Q3 -23 -6.5 -21 Z" fill="#1b3a4b"/>'}
      ${stateClass === 'fixing' ? '<g class="fix-sparks"><circle cx="15" cy="-6" r="2" fill="#7cf7dc"/><circle cx="19" cy="-2" r="1.4" fill="#fde047"/><circle cx="14" cy="2" r="1.6" fill="#38bdf8"/></g>' : ''}
    </g>
    <rect x="-24" y="-42" width="48" height="14" rx="4" fill="${badgeBg}" stroke="${badgeStroke}" stroke-width=".9"/>
    <text y="-32" text-anchor="middle" fill="${badgeText}" font-size="7.5" font-weight="700" font-family="Consolas,monospace">${label}</text>
    ${bubble ? `<g transform="translate(0 -58)"><rect x="-88" y="-12" width="176" height="20" rx="10" fill="#2c1f0c" stroke="#f5ad58"/><text y="2" text-anchor="middle" fill="#ffdf9e" font-size="8.5" font-weight="700">${escape(bubble)}</text></g>` : ''}
  </g>`;
}

export function floorMapMarkup(game, selectedItem, player, interactiveFloor, tech = null) {
  const level = currentRank(game).hallLevel;
  const columns = 4 + level * 2;
  const floorColumns = 4 + columns * 2;
  const width = 840 + level * 140;
  const height = 450 + level * 64;
  const project = (c, r) => [392 + (c - r) * 35, 60 + (c + r) * 16];
  const polygon = points => points.map(p => p.join(',')).join(' ');
  let tiles = '';
  for (let r = 0; r < 11; r++) for (let c = 0; c < floorColumns; c++) {
    const corners = [project(c, r), project(c + 1, r), project(c + 1, r + 1), project(c, r + 1)];
    tiles += `<polygon points="${polygon(corners)}" fill="${r === 4 || r === 5 ? '#123b47' : '#0f2936'}" stroke="#1d404e" stroke-width=".6"/>`;
  }
  const positions = rackPositions(game);
  const racks = positions.map(({ id, x, y }) => {
    const active = game.incidents.find(item => caseFor(item).rack === id && !finished(item));
    const warn = !!active;
    const critical = warn && caseFor(active).severity === 1;
    const color = critical ? '#ff6b72' : warn ? '#f5ad58' : '#3ee0be';
    const slots = Array.from({ length: 6 }, (_, j) => `<path d="m${x - 26} ${y - 77 + j * 9} 29 13" stroke="#36626f" stroke-width="4"/><path d="m${x - 24} ${y - 78 + j * 9} 23 10" stroke="#132c38" stroke-width="3"/><circle cx="${x - 22}" cy="${y - 77 + j * 9}" r="1.5" fill="${j === 2 ? color : '#38b89f'}" class="${warn ? 'blink-light' : ''}"/>`).join('');
    return `<g class="rack ${selectedItem && caseFor(selectedItem).rack === id ? 'selected-rack' : ''}" role="button" tabindex="0" aria-label="Rack ${id}${warn ? ', alert: ' + escape(caseFor(active).title) : ', healthy'}" data-rack="${id}">
      <polygon points="${x - 38},${y + 3} ${x + 5},${y + 24} ${x + 45},${y + 5} ${x + 5},${y - 13}" fill="#061722" opacity=".7"/>
      <path d="m${x - 30} ${y - 84} 35 16v79l-35-16Z" fill="#1e4450" stroke="#4d7380" stroke-width=".9"/>
      <path d="m${x + 5} ${y - 68} 29-14v79L${x + 5} ${y + 11}Z" fill="#0e2734" stroke="#2d5563" stroke-width=".9"/>
      <path d="m${x - 30} ${y - 84} 29-14 35 16-29 14Z" fill="#325662" stroke="#6f949e" stroke-width=".9"/>
      <path d="m${x - 22} ${y - 85} 21-10 21 10-21 10Z" fill="#254752"/>
      ${slots}<path d="m${x + 12} ${y - 55} 14-7m-14 13 14-7m-14 13 14-7m-14 13 14-7m-14 13 14-7" stroke="#254b58" stroke-width="2"/>
      <path class="rack-indicator" d="m${x - 26} ${y - 20} 26 12" stroke="${color}" stroke-width="3"/>
      <text x="${x}" y="${y + 35}" text-anchor="middle" fill="${warn ? '#ffd499' : '#8cb9c2'}" font-size="10.5" font-family="Consolas,monospace" font-weight="600" letter-spacing="1">${id}</text>
      ${warn ? `<g class="alert-beacon"><circle cx="${x + 2}" cy="${y - 110}" r="11" fill="${critical ? '#4c1d24' : '#4a3a22'}" stroke="${color}" stroke-width="1.8"/><text x="${x + 2}" y="${y - 106}" text-anchor="middle" fill="${color}" font-size="13" font-weight="bold">!</text></g>` : ''}
    </g>`;
  }).join('');

  const stationsMarkup = interactiveFloor ? FLOOR_STATIONS.map(st => {
    const sx = st.x + (st.x > 450 ? level * 110 : 0);
    const sy = st.y + (st.y > 300 ? level * 42 : 0);
    return `<g class="floor-station" role="button" tabindex="0" data-station="${st.id}" aria-label="Open ${st.label}: ${st.sub}">
      <ellipse cx="${sx}" cy="${sy + 14}" rx="42" ry="18" fill="${st.color}" opacity=".14" stroke="${st.color}" stroke-width="1.2" stroke-dasharray="4 3"/>
      <rect x="${sx - 44}" y="${sy - 18}" width="88" height="30" rx="8" fill="#102b38" stroke="${st.color}" stroke-width="1.4"/>
      <text x="${sx}" y="${sy - 4}" text-anchor="middle" fill="#ecf8f6" font-size="10" font-weight="700">${st.label}</text>
      <text x="${sx}" y="${sy + 7}" text-anchor="middle" fill="${st.color}" font-size="7.5" letter-spacing=".5">${st.sub}</text>
    </g>`;
  }).join('') : '';

  const px = player ? player.x : 405;
  const py = player ? player.y : 272;
  const near = interactiveFloor && player ? nearestInteractable(game, player) : null;
  const techState = tech?.anim || '';
  const techMarkup = tech ? `
    <g class="tech-bay-pad" transform="translate(118 255)">
      <ellipse cy="12" rx="34" ry="15" fill="#f59e0b" opacity=".13" stroke="#f5ad58" stroke-width="1.2" stroke-dasharray="4 3"/>
      <text y="34" text-anchor="middle" fill="#f5c97a" font-size="8" font-weight="700" font-family="Consolas,monospace" letter-spacing="1.2">TECH BAY</text>
    </g>
    ${tech.active ? `<line id="tech-route" x1="${tech.x.toFixed(1)}" y1="${tech.y.toFixed(1)}" x2="${tech.tx.toFixed(1)}" y2="${tech.ty.toFixed(1)}" stroke="#f5ad58" stroke-width="2.2" stroke-dasharray="5 5" class="flow-line"/>` : ''}
    ${humanAvatarSvg('tech-avatar', tech.x, tech.y, 'tech', techState, 'DC TECH', tech.status)}` : '';
  const playerState = player && Math.hypot(player.tx - player.x, player.ty - player.y) > 3 ? 'walking' : '';

  return `<svg class="datacenter-map ${interactiveFloor ? 'walkable-map' : ''}" viewBox="0 0 ${width} ${height}" aria-label="Interactive isometric data center with ${positions.length} server racks" role="img">
    <defs>
      <radialGradient id="floor-glow"><stop stop-color="#19525e" stop-opacity=".7"/><stop offset="1" stop-color="#091d29" stop-opacity="0"/></radialGradient>
    </defs>
    <ellipse cx="${width / 2}" cy="${height / 2}" rx="${width / 2 - 20}" ry="${height / 2 - 20}" fill="url(#floor-glow)"/>
    ${tiles}
    <path d="m240 218 240 112" stroke="#38d4be" stroke-width="2" stroke-dasharray="6 6" opacity=".55" class="flow-line"/>
    <path d="m275 182 240 112" stroke="#53b3ff" stroke-width="1.5" stroke-dasharray="4 7" opacity=".4" class="flow-line"/>
    ${racks}
    ${stationsMarkup}
    ${techMarkup}
    ${player ? humanAvatarSvg('player-avatar', px, py, 'sre', playerState, 'YOU') : ''}
    <text x="198" y="346" fill="#5295a6" font-size="9.5" font-weight="700" letter-spacing="3" transform="rotate(25 198 346)">COLD AISLE</text>
    <text x="${width - 255}" y="${height - 115}" fill="#c47e5c" font-size="9.5" font-weight="700" letter-spacing="3" transform="rotate(-25 ${width - 255} ${height - 115})">HOT AISLE</text>
    ${near ? `<g class="interact-prompt" transform="translate(${px} ${py - 56})"><rect x="-78" y="-13" width="156" height="22" rx="11" fill="#079c83" stroke="#9cf5e3"/><text y="2" text-anchor="middle" fill="#ffffff" font-size="9.5" font-weight="700">[E] Inspect ${escape(near.label)}</text></g>` : ''}
  </svg>`;
}

export function rackCutawayMarkup(item, selectedComponent, rackState = {}) {
  const info = item ? caseFor(item) : null;
  const faultComp = info?.component;
  const activeFault = item && !item.repaired && !finished(item);
  const doorOpen = rackState.doorOpen !== false;
  const anim = rackState.anim || 'idle';
  const stepType = rackState.stepType || '';
  const compStatus = key => {
    if (key === 'psuA') return item?.feedA ? 'ok' : 'fault';
    if (key === 'psuB') return item?.feedB ? 'ok' : 'fault';
    return activeFault && faultComp === key ? 'fault' : 'ok';
  };
  const isFixingComp = key => anim === 'fixing' && selectedComponent === key;
  const moduleCls = key => `rack-mod ${selectedComponent === key ? 'active' : ''} ${compStatus(key)} ${isFixingComp(key) ? `anim-${stepType || 'clean'}` : ''}`;
  const techY = ({ optic: 46, ram: 92, pcie: 92, mainboard: 132, power: 175 })[selectedComponent] || 92;

  return `<div class="cutaway-wrap">
    <div class="cutaway-head">
      <span>12U CABINET INSPECTION · RACK ${escape(info?.rack || 'A-01')} ${doorOpen ? '· DOOR OPEN' : '· DOOR CLOSED'}</span>
      <div class="cutaway-controls">
        <small>${anim === 'fixing' ? `DC Tech actively performing ${escape(stepType.toUpperCase())}...` : 'Click a hardware bay to target CRR'}</small>
        <button class="door-btn" data-action="toggle-rack-door">${doorOpen ? 'Close Rack Door' : 'Open Rack Door'}</button>
      </div>
    </div>
    <div class="cabinet-stage ${doorOpen ? 'door-open' : 'door-closed'}">
      <div class="cabinet-chassis">
        <svg class="rack-cutaway" viewBox="0 0 360 220" role="img" aria-label="Interactive server rack cutaway with opening door and clickable optics, RAM, PCIe, motherboard, and power modules">
          <rect x="8" y="8" width="344" height="204" rx="10" fill="#081822" stroke="#284c5c" stroke-width="2"/>
          <g class="${moduleCls('optic')}" role="button" tabindex="0" data-pick-comp="optic">
            <rect x="22" y="20" width="316" height="34" rx="6" fill="#133344" stroke="#3c7388"/>
            <circle cx="38" cy="37" r="4.5" fill="${compStatus('optic') === 'fault' ? '#ff9f43' : '#2ee2c0'}" class="${compStatus('optic') === 'fault' ? 'blink-light' : ''}"/>
            <text x="52" y="35" fill="#e6f5f4" font-size="10.5" font-weight="700">1U · TOP-OF-RACK SWITCH &amp; LC OPTICS</text>
            <text x="52" y="47" fill="#82b0bd" font-size="8.5">eth1/17 DOM Telemetry · $300 swap</text>
          </g>
          <g class="${moduleCls('ram')}" role="button" tabindex="0" data-pick-comp="ram">
            <rect x="22" y="62" width="154" height="46" rx="6" fill="#133344" stroke="#3c7388"/>
            <circle cx="38" cy="80" r="4.5" fill="${compStatus('ram') === 'fault' ? '#ff9f43' : '#2ee2c0'}" class="${compStatus('ram') === 'fault' ? 'blink-light' : ''}"/>
            <text x="50" y="79" fill="#e6f5f4" font-size="10" font-weight="700">DIMM_B1 ECC RAM</text>
            <text x="50" y="94" fill="#82b0bd" font-size="8.5">EDAC / MCE · $450 swap</text>
          </g>
          <g class="${moduleCls('pcie')}" role="button" tabindex="0" data-pick-comp="pcie">
            <rect x="184" y="62" width="154" height="46" rx="6" fill="#133344" stroke="#3c7388"/>
            <circle cx="200" cy="80" r="4.5" fill="${compStatus('pcie') === 'fault' ? '#ff9f43' : '#2ee2c0'}" class="${compStatus('pcie') === 'fault' ? 'blink-light' : ''}"/>
            <text x="212" y="79" fill="#e6f5f4" font-size="10" font-weight="700">PCIe SLOT 4 GPU</text>
            <text x="212" y="94" fill="#82b0bd" font-size="8.5">PCIe AER · $1,200 swap</text>
          </g>
          <g class="${moduleCls('mainboard')}" role="button" tabindex="0" data-pick-comp="mainboard">
            <rect x="22" y="116" width="316" height="34" rx="6" fill="#133344" stroke="#3c7388"/>
            <circle cx="38" cy="133" r="4.5" fill="#2ee2c0"/>
            <text x="52" y="131" fill="#e6f5f4" font-size="10.5" font-weight="700">SYSTEM MAINBOARD &amp; BMC CONTROLLER</text>
            <text x="52" y="143" fill="#82b0bd" font-size="8.5">Out-of-band IPMI · $2,400 swap</text>
          </g>
          <g class="rack-psu ${compStatus('psuA')} ${anim === 'fixing' && stepType === 'power' ? 'anim-clean' : ''}">
            <rect x="22" y="158" width="154" height="40" rx="6" fill="${compStatus('psuA') === 'fault' ? '#3f2818' : '#103630'}" stroke="${compStatus('psuA') === 'fault' ? '#f5ad58' : '#2ea889'}"/>
            <text x="36" y="176" fill="#e6f5f4" font-size="10" font-weight="700">PSU FEED A</text>
            <text x="36" y="190" fill="${compStatus('psuA') === 'fault' ? '#ffd08f' : '#7ae8cd'}" font-size="8.5">${item?.feedA ? 'AC ONLINE · NOMINAL' : 'AC LOST · BREAKER TRIP'}</text>
          </g>
          <g class="rack-psu ${compStatus('psuB')}">
            <rect x="184" y="158" width="154" height="40" rx="6" fill="#103630" stroke="#2ea889"/>
            <text x="198" y="176" fill="#e6f5f4" font-size="10" font-weight="700">PSU FEED B</text>
            <text x="198" y="190" fill="#7ae8cd" font-size="8.5">${item?.feedB ? 'AC ONLINE · REDUNDANT' : 'OFFLINE'}</text>
          </g>
          ${anim === 'fixing' ? `<g class="repair-fx" transform="translate(295 ${techY})"><circle r="12" fill="#2ee2c0" opacity=".25"/><path d="M-8 0 L8 0 M0 -8 L0 8" stroke="#7cf7dc" stroke-width="2.5" stroke-linecap="round"/></g>` : ''}
        </svg>
        <div class="rack-door" aria-hidden="true">
          <div class="door-mesh"></div>
          <div class="door-label">RACK ${escape(info?.rack || 'A-01')} · LOCKABLE MESH DOOR</div>
          <div class="door-handle"></div>
        </div>
      </div>

      <div class="closeup-tech ${anim}">
        <svg viewBox="0 0 130 220" role="img" aria-label="On-site Data Center Technician inspecting and repairing the open server rack">
          <ellipse cx="68" cy="204" rx="34" ry="8" fill="#04111a" opacity=".75"/>
          <path d="M8 145 Q28 158 46 134" fill="none" stroke="#38bdf8" stroke-width="2" stroke-dasharray="3 2"/>
          <text x="20" y="162" fill="#7dd3fc" font-size="7" font-weight="700">ESD STRAP</text>
          <g class="closeup-person">
            <g class="cu-leg-l"><rect x="49" y="142" width="14" height="54" rx="6" fill="#284354"/><rect x="44" y="190" width="21" height="10" rx="4" fill="#111f29"/></g>
            <g class="cu-leg-r"><rect x="69" y="142" width="14" height="54" rx="6" fill="#35586d"/><rect x="67" y="190" width="21" height="10" rx="4" fill="#111f29"/></g>
            <rect x="42" y="76" width="48" height="70" rx="14" fill="#1e3a4c"/>
            <path d="M44 78 L88 78 L90 138 L42 138 Z" fill="#f59e0b" opacity=".95"/>
            <rect x="44" y="96" width="44" height="7" fill="#fef08a" opacity=".88"/>
            <rect x="44" y="118" width="44" height="7" fill="#fef08a" opacity=".88"/>
            <g class="cu-arm-work" style="transform-origin: 48px 90px;">
              <path d="M48 90 L14 ${Math.max(58, Math.min(148, techY))}" stroke="#f59e0b" stroke-width="11" stroke-linecap="round"/>
              <circle cx="13" cy="${Math.max(58, Math.min(148, techY))}" r="6.5" fill="#f1d5b0"/>
              <path d="M10 ${Math.max(58, Math.min(148, techY))} L2 ${Math.max(54, Math.min(144, techY - 4))}" stroke="#7cf7dc" stroke-width="3.5" stroke-linecap="round"/>
            </g>
            <g class="cu-arm-hold" style="transform-origin: 84px 92px;">
              <path d="M84 92 L98 124" stroke="#d97706" stroke-width="10" stroke-linecap="round"/>
              <circle cx="99" cy="126" r="6" fill="#f1d5b0"/>
              <rect x="86" y="114" width="22" height="28" rx="3" fill="#0d2635" stroke="#38bdf8" stroke-width="1.4"/>
            </g>
            <circle cx="66" cy="50" r="19" fill="#f1d5b0"/>
            <circle cx="59" cy="49" r="2.2" fill="#152b38"/><circle cx="71" cy="49" r="2.2" fill="#152b38"/>
            <path d="M58 58 Q65 63 72 58" fill="none" stroke="#8b5a3c" stroke-width="2" stroke-linecap="round"/>
            <path d="M44 44 Q66 16 88 44 Z" fill="#f59e0b" stroke="#92400e" stroke-width="1.5"/>
            <rect x="40" y="42" width="52" height="5" rx="2.5" fill="#fbbf24"/>
          </g>
        </svg>
        <div class="closeup-caption">
          <strong>${anim === 'walking' ? 'Walking to rack...' : anim === 'opening' ? 'Unlocking & opening door...' : anim === 'fixing' ? `Fixing: ${escape(stepType.toUpperCase())}` : anim === 'done' ? 'Verified & Fixed ✓' : 'Tech Ready (ESD Grounded)'}</strong>
        </div>
      </div>
    </div>
  </div>`;
}
