import { RANKS } from './content.js';
import { caseFor, finished, rankFor } from './engine.js';

const escape = text => String(text).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

export const FLOOR_STATIONS = [
  { id: 'diagnostics', label: 'Ops Terminal', sub: 'CLI & Logs', x: 145, y: 125, color: '#26d0b1' },
  { id: 'board', label: 'DRV Board', sub: 'Kanban Triage', x: 675, y: 115, color: '#64a6ff' },
  { id: 'matrix', label: 'War Room', sub: 'Sev / Pri Lab', x: 105, y: 385, color: '#f5b056' },
  { id: 'network', label: 'Spine-Leaf Cage', sub: 'ECMP & DORA', x: 725, y: 385, color: '#a78bfa' },
  { id: 'guide', label: 'SRE Academy', sub: 'Lessons & Quiz', x: 415, y: 410, color: '#38bdf8' },
];

export function rackPositions(game) {
  const level = RANKS.indexOf(rankFor(game.xp));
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

export function floorMapMarkup(game, selectedItem, player, interactiveFloor, tech = null) {
  const level = RANKS.indexOf(rankFor(game.xp));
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
  const techMarkup = tech ? `
    ${tech.active ? `<line id="tech-route" x1="${tech.x.toFixed(1)}" y1="${tech.y.toFixed(1)}" x2="${tech.tx.toFixed(1)}" y2="${tech.ty.toFixed(1)}" stroke="#f5ad58" stroke-width="2.2" stroke-dasharray="5 5" class="flow-line"/>` : ''}
    <g id="tech-avatar" transform="translate(${tech.x.toFixed(1)} ${tech.y.toFixed(1)})">
      <ellipse cy="11" rx="13" ry="5.5" fill="#04131d" opacity=".8"/>
      <circle cy="9" r="15" fill="none" stroke="#f5ad58" stroke-width="1.3" opacity="${tech.active ? '.85' : '.35'}"/>
      <path d="M-5 0v9m9-8v10" stroke="#7899a8" stroke-width="4" stroke-linecap="round"/>
      <path d="M-7-11 6-9 8 3-8-1Z" fill="#f59e0b"/>
      <circle cy="-18" r="6" fill="#f1d5b0"/>
      <path d="M-7-20q7-9 14 0Z" fill="#f5ad58" stroke="#7a4c08" stroke-width=".7"/>
      <rect x="-24" y="-40" width="48" height="14" rx="4" fill="#3a270d" stroke="#f5ad58" stroke-width=".9"/>
      <text y="-30" text-anchor="middle" fill="#ffe2a8" font-size="7.5" font-weight="700" font-family="Consolas,monospace">DC TECH</text>
      ${tech.status ? `<g transform="translate(0 -56)"><rect x="-86" y="-12" width="172" height="20" rx="10" fill="#2c1f0c" stroke="#f5ad58"/><text y="2" text-anchor="middle" fill="#ffdf9e" font-size="8.5" font-weight="700">${escape(tech.status)}</text></g>` : ''}
    </g>` : '';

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
    ${player ? `<g id="player-avatar" transform="translate(${px} ${py})">
      <ellipse cy="11" rx="14" ry="6" fill="#04131d" opacity=".8"/>
      <circle cy="9" r="16" fill="none" stroke="#2ee2c0" stroke-width="1.2" opacity=".45"/>
      <path d="M-5 0v9m9-8v10" stroke="#96d6ce" stroke-width="4.2" stroke-linecap="round"/>
      <path d="M-7-11 6-9 8 3-8-1Z" fill="#16c7a8"/>
      <circle cy="-18" r="6.5" fill="#f1d5b0"/>
      <path d="M-6.5-20q6.5-10 13 2" fill="#143242"/>
      <rect x="-18" y="-39" width="36" height="14" rx="4" fill="#0b2430" stroke="#2ee2c0" stroke-width=".8"/>
      <text y="-29" text-anchor="middle" fill="#aef7e8" font-size="7.5" font-weight="700" font-family="Consolas,monospace">YOU</text>
    </g>` : ''}
    <text x="198" y="346" fill="#5295a6" font-size="9.5" font-weight="700" letter-spacing="3" transform="rotate(25 198 346)">COLD AISLE</text>
    <text x="${width - 255}" y="${height - 115}" fill="#c47e5c" font-size="9.5" font-weight="700" letter-spacing="3" transform="rotate(-25 ${width - 255} ${height - 115})">HOT AISLE</text>
    ${near ? `<g class="interact-prompt" transform="translate(${px} ${py - 56})"><rect x="-78" y="-13" width="156" height="22" rx="11" fill="#079c83" stroke="#9cf5e3"/><text y="2" text-anchor="middle" fill="#ffffff" font-size="9.5" font-weight="700">[E] Inspect ${escape(near.label)}</text></g>` : ''}
  </svg>`;
}

export function rackCutawayMarkup(item, selectedComponent) {
  const info = item ? caseFor(item) : null;
  const faultComp = info?.component;
  const activeFault = item && !item.repaired && !finished(item);
  const compStatus = key => {
    if (key === 'psuA') return item?.feedA ? 'ok' : 'fault';
    if (key === 'psuB') return item?.feedB ? 'ok' : 'fault';
    return activeFault && faultComp === key ? 'fault' : 'ok';
  };
  const moduleCls = key => `rack-mod ${selectedComponent === key ? 'active' : ''} ${compStatus(key)}`;

  return `<div class="cutaway-wrap">
    <div class="cutaway-head"><span>12U CHASSIS CUTAWAY · RACK ${escape(info?.rack || 'A-01')}</span><small>Click a module to target CRR maintenance</small></div>
    <svg class="rack-cutaway" viewBox="0 0 360 220" role="img" aria-label="Interactive server rack cutaway with clickable optics, RAM, PCIe, motherboard, and power modules">
      <rect x="8" y="8" width="344" height="204" rx="10" fill="#0b1f2b" stroke="#284c5c" stroke-width="2"/>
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
        <text x="52" y="143" fill="#82b0bd" font-size="8.5">Out-of-band IPMI · $2,400 swap (avoid unnecessary swaps!)</text>
      </g>
      <g class="rack-psu ${compStatus('psuA')}">
        <rect x="22" y="158" width="154" height="40" rx="6" fill="${compStatus('psuA') === 'fault' ? '#3f2818' : '#103630'}" stroke="${compStatus('psuA') === 'fault' ? '#f5ad58' : '#2ea889'}"/>
        <text x="36" y="176" fill="#e6f5f4" font-size="10" font-weight="700">PSU FEED A</text>
        <text x="36" y="190" fill="${compStatus('psuA') === 'fault' ? '#ffd08f' : '#7ae8cd'}" font-size="8.5">${item?.feedA ? 'AC ONLINE · NOMINAL' : 'AC LOST · BREAKER TRIP'}</text>
      </g>
      <g class="rack-psu ${compStatus('psuB')}">
        <rect x="184" y="158" width="154" height="40" rx="6" fill="#103630" stroke="#2ea889"/>
        <text x="198" y="176" fill="#e6f5f4" font-size="10" font-weight="700">PSU FEED B</text>
        <text x="198" y="190" fill="#7ae8cd" font-size="8.5">${item?.feedB ? 'AC ONLINE · REDUNDANT' : 'OFFLINE'}</text>
      </g>
    </svg>
  </div>`;
}
