import { metrics } from './engine.js';

const escape = text => String(text).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

export const LIVE_SPACES = {
  substation: {
    id: 'substation',
    name: '1. High-Voltage Utility Substation',
    subtitle: 'Walk the fenced 230 kV electrical yard and inspect dual utility transformers & breakers.',
    accent: '#f59e0b',
    floorA: '#192630',
    floorB: '#22313b',
    banner: 'HIGH VOLTAGE · 230 kV UTILITY YARD · DUAL INDEPENDENT GRID FEEDS',
    stations: [
      { id: 'pylon-a', label: '230 kV Line A', sub: 'Grid Feed A · 18.2 MW', x: 185, y: 150, color: '#f59e0b', telemetry: '230.4 kV · 60.00 Hz · Phase Balanced · Active', lesson: 'Independent transmission line A enters from the North utility corridor so a single storm or pole strike cannot black out the campus.' },
      { id: 'xfmr-a', label: 'Transformer A', sub: '230 kV -> 13.8 kV', x: 375, y: 175, color: '#fbbf24', telemetry: 'Oil Temp: 54°C · Cooling Fans: Stage 1 · Load 48%', lesson: 'Giant oil-cooled step-down transformers lower utility transmission voltage down to medium-voltage 13.8 kV campus distribution.' },
      { id: 'xfmr-b', label: 'Transformer B', sub: 'Redundant Path B', x: 585, y: 175, color: '#fbbf24', telemetry: 'Oil Temp: 52°C · Load 46% · N+1 Ready', lesson: 'Sized so that if Transformer A drops offline, Transformer B can carry 100% of the data center campus load without shedding servers.' },
      { id: 'hv-breaker', label: 'SF6 Breaker House', sub: 'Protection & Metering', x: 430, y: 340, color: '#38bdf8', telemetry: 'Relays: ARMED · Zero Ground Faults · Utility Meter Sync', lesson: 'High-voltage circuit breakers isolate grid faults in milliseconds and signal the Power Yard UPS & generators automatically.' },
    ],
    pipes: [
      { d: 'M 185 150 L 375 175 L 430 340', color: '#f59e0b' },
      { d: 'M 585 175 L 430 340', color: '#fbbf24' },
    ],
  },
  'power-yard': {
    id: 'power-yard',
    name: '2. Generators, UPS & A/B Switchgear',
    subtitle: 'Walk past standby diesel generators, zero-blink UPS batteries, and A/B PDU switchgear.',
    accent: '#fbbf24',
    floorA: '#1c2420',
    floorB: '#233028',
    banner: 'ELECTRICAL PLANT · N+1 DIESEL GENERATORS · ZERO-BLINK BATTERY UPS',
    stations: [
      { id: 'gen-bank', label: 'Diesel Generators 1–4', sub: '3.0 MW Standby Units', x: 200, y: 155, color: '#fbbf24', telemetry: 'Fuel Tanks: 98% (72h runtime) · Block Heaters Warm · Auto-Start Ready', lesson: 'Diesel generators spin up in ~10 seconds during a utility outage and can keep the entire campus online for days with refuel contracts.' },
      { id: 'ups-a', label: 'UPS Battery Room A', sub: 'Zero-Millisecond Bridge', x: 420, y: 150, color: '#34d399', telemetry: 'State of Charge: 100% · Double-Conversion Online · Clean Sine Wave', lesson: 'Uninterruptible Power Supplies bridge the critical 10-second window between a grid blink and generator sync so servers never reboot.' },
      { id: 'ats-panel', label: 'ATS Switchgear', sub: 'Auto Transfer Switch', x: 645, y: 175, color: '#f59e0b', telemetry: 'Source: Utility Normal · Transfer Test Passed · Feed A/B Isolated', lesson: 'Automatically switches the facility cleanly between utility power and backup generators while keeping Feed A and Feed B physically isolated.' },
      { id: 'pdu-ab', label: 'Overhead Busways & PDUs', sub: 'Tap Boxes · Feed A/B', x: 430, y: 340, color: '#f97316', telemetry: 'Busway A: 51% · Busway B: 49% · 36 MW Overhead Tap Boxes Active', lesson: 'Overhead power busways run above the racks with modular tap boxes feeding independent Rack PDU A and PDU B — zero raised-floor cable clutter. Never disconnect Feed B when Feed A trips (FAC-1104)!', jumpView: 'hall', jumpLabel: 'Open Rack Power Panel' },
    ],
    pipes: [
      { d: 'M 200 155 L 420 150 L 645 175 L 430 340', color: '#fbbf24' },
      { d: 'M 420 150 L 430 340', color: '#34d399' },
    ],
  },
  'cooling-plant': {
    id: 'cooling-plant',
    name: '3. Cooling Towers & Chiller Plant',
    subtitle: 'Walk the color-coded blue & red water gallery — see how 36 MW of server heat is removed.',
    accent: '#38bdf8',
    floorA: '#0e2533',
    floorB: '#123142',
    banner: 'THERMAL PLANT · BLUE COLD SUPPLY (55°F) · RED WARM RETURN (88°F) · PUE 1.10',
    stations: [
      { id: 'towers', label: 'Evaporative Towers', sub: 'Heat Rejection Yard', x: 200, y: 150, color: '#38bdf8', telemetry: '4/4 Basins Active · Fan Speed 62% · Plume: Clean Water Vapor', lesson: 'Warm return water cascades over cooling fill while giant fans evaporate a tiny fraction, rejecting megawatts of server heat into the sky.' },
      { id: 'chillers', label: 'Heat Exchangers', sub: 'Water-Side Economizer', x: 445, y: 150, color: '#60a5fa', telemetry: 'Free Cooling Mode ACTIVE · Delta-T: 33°F · PUE 1.10', lesson: 'Modern hyperscale sites use free-cooling heat exchangers whenever outside weather is cool, drastically cutting compressor electricity.' },
      { id: 'blue-pumps', label: 'Blue Supply Pumps', sub: '55°F Chilled Water', x: 655, y: 205, color: '#0ea5e9', telemetry: 'Flow: 6,400 GPM · Supply Temp: 55.2°F · Pressure: 62 PSI', lesson: 'Color-coded BLUE pipes pump chilled water into the server hall CRAH units and direct-to-chip AI liquid cooling manifolds.' },
      { id: 'red-return', label: 'Hot-Aisle Chimneys & Red Loop', sub: '88°F Return Plenum', x: 380, y: 345, color: '#f87171', telemetry: 'Return Temp: 88.1°F · Sealed Hot Chimney · Back to Dry/Evap Coolers', lesson: 'Color-coded RED pipes and sealed hot-aisle containment chimneys pull hot exhaust off server backs straight into overhead plenums and back to the cooling towers — zero mixing with cold intake air!' },
    ],
    pipes: [
      { d: 'M 200 150 L 445 150 L 655 205', color: '#38bdf8' },
      { d: 'M 655 205 L 380 345 L 200 150', color: '#f87171' },
    ],
  },
  'security-gate': {
    id: 'security-gate',
    name: '4. Perimeter Security & Biometric Lobby',
    subtitle: 'Walk through the 6 layers of physical security that protect customer cloud hardware.',
    accent: '#94a3b8',
    floorA: '#13222e',
    floorB: '#1a2d3b',
    banner: 'PHYSICAL SECURITY · 6-LAYER ACCESS CONTROL · BADGE + BIOMETRIC MANTRAP',
    stations: [
      { id: 'perimeter', label: 'Layer 1–2 Perimeter', sub: 'Bollards & Guard Gate', x: 185, y: 160, color: '#94a3b8', telemetry: 'Anti-Ram Bollards: UP · Thermal Cameras: 100% Online · Badge Gate Active', lesson: 'Concentric rings start far outside the building with fencing, crash-rated barriers, and 24/7 vehicle inspection gates.' },
      { id: 'guard-desk', label: 'Layer 3 Guard Desk', sub: '24/7 Operations Security', x: 420, y: 155, color: '#38bdf8', telemetry: 'On-Site Officers: 4 · Active Work Orders Verified · Zero Tailgating', lesson: 'Every technician and rare visitor must have an approved ticket/work order and government ID verified before entering the lobby.' },
      { id: 'mantrap', label: 'Layer 4–5 Mantrap', sub: 'Biometric Iris / Badge', x: 645, y: 205, color: '#2dd4bf', telemetry: 'Single-Person Weight Scale · Iris & Badge Match Required · Door Interlock', lesson: 'One person enters at a time: the outer door locks before biometrics unlock the inner door, making tailgating physically impossible.' },
      { id: 'floor-airlock', label: 'Layer 6 Floor Airlock', sub: 'Clean Floor Entry', x: 410, y: 345, color: '#10b981', telemetry: 'Laser Intrusion Guard · ESD Booties & Strap Check · Rack Keys Logged', lesson: 'Only authorized Data Center Technicians step onto the live server floor; remote SREs connect solely via audited Teleport (`tsh`) sessions.' },
    ],
    pipes: [
      { d: 'M 185 160 L 420 155 L 645 205 L 410 345', color: '#64748b' },
    ],
  },
  'meet-me-room': {
    id: 'meet-me-room',
    name: '6. Meet-Me Room & Optical Core (Spine / OCS)',
    subtitle: 'Walk inside the high-speed fiber vault connecting diverse external carriers to Spine & OCS switches.',
    accent: '#a78bfa',
    floorA: '#151830',
    floorB: '#1d2142',
    banner: 'OPTICAL CORE · DIVERSE DARK FIBER · 400G ECMP SPINES · OPTICAL CIRCUIT SWITCHES',
    stations: [
      { id: 'conduit-n', label: 'Diverse Fiber Entry', sub: 'North & South Conduits', x: 185, y: 155, color: '#c4b5fd', telemetry: 'North Path: UP (-3.1 dBm) · South Path: UP (-2.9 dBm) · Zero Cuts', lesson: 'Two physically separate underground fiber paths enter opposite ends of the campus so a single street excavation cannot isolate the site.' },
      { id: 'spine-a', label: 'Core Spine A & B', sub: 'ECMP BGP Routers', x: 430, y: 150, color: '#a78bfa', telemetry: 'BGP TCP 179 · Equal-Cost Multi-Path · 400G Uplinks to Every Leaf', lesson: 'Every Top-of-Rack Leaf switch uplinks to both Spine A and Spine B. Always withdraw a broken spine in BGP before repairing its fiber!', jumpView: 'network', jumpLabel: 'Open Network Lab' },
      { id: 'ocs-core', label: 'OCS Optical Switches', sub: 'MEMS Mirror Matrix', x: 655, y: 195, color: '#38bdf8', telemetry: 'Optical Circuit Switches: 3D Mirrors Aligned · AI/TPU ICI Fabric Active', lesson: 'Optical Circuit Switches use microscopic mirrors to steer laser beams directly between AI/TPU superpod racks with near-zero latency.' },
      { id: 'patch-bay', label: 'Yellow/Aqua Fiber Raceways', sub: 'SMF/OM4 & Cable Dance', x: 420, y: 345, color: '#2ee2c0', telemetry: 'Yellow (Single-Mode) & Aqua (OM4) Overhead Trays · Rx: -1 to -6 dBm', lesson: 'Dedicated overhead fiber trays (yellow single-mode, aqua multi-mode) keep fragile glass fibers physically separated from high-voltage copper busways. Clean dirty LC ends or run a Cable Dance!' },
    ],
    pipes: [
      { d: 'M 185 155 L 430 150 L 655 195', color: '#a78bfa' },
      { d: 'M 430 150 L 420 345 L 655 195', color: '#38bdf8' },
    ],
  },
  'tech-bay': {
    id: 'tech-bay',
    name: '7. DC Tech Bay, Spares & Drive Shredder',
    subtitle: 'Walk the Smart Hands staging workshop — ESD benches, spare optics/DIMMs, and the drive crusher.',
    accent: '#f97316',
    floorA: '#221c15',
    floorB: '#2d241b',
    banner: 'SMART HANDS WORKSHOP · ESD BENCH · SPARES CAGE · ZERO-DATA-EGRESS DRIVE SHREDDER',
    stations: [
      { id: 'esd-bench', label: 'ESD Repair Bench', sub: 'Grounded Staging Mat', x: 195, y: 155, color: '#38bdf8', telemetry: 'Ground Strap Verified (1 MΩ) · Crash Cart & Serial Console Ready', lesson: 'Static electricity you cannot even feel can fry a $1,200 GPU or ECC DIMM — technicians ground themselves before opening any chassis.' },
      { id: 'spares-cage', label: 'Hardware Spares Cage', sub: 'Optics, DIMMs & PCIe', x: 435, y: 150, color: '#f59e0b', telemetry: 'LC Optics: 48 · ECC DIMMs: 24 · PCIe Accelerators: 8 · NetBox Tracked', lesson: 'Clean -> Reseat -> Replace keeps spare inventory healthy! Accurate remote triage saves thousands in unnecessary hardware swaps.', jumpView: 'hall', jumpLabel: 'Open 12U Cabinet & CRR' },
      { id: 'fiber-scope', label: 'Fiber Cleaning Kit', sub: 'One-Click LC Cleaners', x: 650, y: 205, color: '#2ee2c0', telemetry: 'Digital Fiber Microscope: 400x · Clean Pass Rate: 99.4%', lesson: 'A single dust speck blocks laser light on single-mode fiber. Inspecting and clicking a cleaner pen takes 10 seconds and costs $0.' },
      { id: 'shredder', label: 'Industrial Disk Shredder', sub: 'On-Site Destruction', x: 410, y: 345, color: '#f87171', telemetry: 'Wipe -> Crush -> Shred · 100% Serial-Number Audited · Zero Data Leaves', lesson: 'Failed hard drives and SSDs NEVER leave the building intact: they are cryptographically wiped, bent by a hydraulic crusher, and shredded into metal confetti!' },
    ],
    pipes: [
      { d: 'M 195 155 L 435 150 L 650 205', color: '#f59e0b' },
      { d: 'M 435 150 L 410 345', color: '#f87171' },
    ],
  },
  'noc-bridge': {
    id: 'noc-bridge',
    name: '8. 24/7 SRE Operations Center (NOC Bridge)',
    subtitle: 'Walk the Follow-the-Sun command bridge where SRE Triage Engineers run shifts around the globe.',
    accent: '#2dd4bf',
    floorA: '#0d232e',
    floorB: '#122f3d',
    banner: '24/7 SRE NOC BRIDGE · FOLLOW-THE-SUN HANDOVER · TELEPORT · TEMPORAL · GRAFANA',
    stations: [
      { id: 'telemetry-wall', label: 'Grafana Telemetry Wall', sub: 'Fleet SLAs & ClickHouse', x: 200, y: 150, color: '#2dd4bf', telemetry: 'Live Fleet Dashboards · Alertmanager · Real-Time Shift Clock Active', lesson: 'Central observability spots scope instantly: 1 server = single host; 1 rack = ToR/PDU; many racks = shared spine, Kea DHCP, or CoreDNS.', jumpView: 'board', jumpLabel: 'Open DRV Triage Board' },
      { id: 'bastion-desk', label: 'Teleport Bastion Desk', sub: 'tsh · kubectl · Redfish', x: 435, y: 150, color: '#38bdf8', telemetry: 'Zero-Trust SSH/Kube Audited · 4-Pillar CLI Ready', lesson: 'On-call engineers live in the terminal — correlating Service logs, Kernel/EDAC, BMC SEL, and Optical DOM before dispatching Smart Hands.', jumpView: 'diagnostics', jumpLabel: 'Open Diagnostics CLI' },
      { id: 'temporal-desk', label: 'Temporal Turnup Console', sub: 'Bare-Metal CoC Pipeline', x: 655, y: 205, color: '#a78bfa', telemetry: 'Kea DHCP · iPXE/Subiquity · mTLS/NTP · Driving Racks to CoC', lesson: 'Tracks every automated server turnup phase and highlights `RunAutoinstall` or `ActivityTaskTimedOut` workflow blockers.' },
      { id: 'rl-console', label: 'Rotation Lead (RL) Desk', sub: '15-Min Escalation & Sync', x: 420, y: 345, color: '#fbbf24', telemetry: 'Follow-the-Sun US / EMEA / APAC · 15-Min Runbook Escalation Ready', lesson: 'Document every CLI command in Jira, escalate undocumented failures at 15 minutes, and run blameless shift handovers.', jumpView: 'shadow', jumpLabel: 'Watch Shadow Mode' },
    ],
    pipes: [
      { d: 'M 200 150 L 435 150 L 655 205 L 420 345 L 200 150', color: '#2dd4bf' },
    ],
  },
};

export function nearestSpaceStation(spaceId, player) {
  const space = LIVE_SPACES[spaceId];
  if (!space || !player) return null;
  let best = null;
  for (const st of space.stations) {
    const dist = Math.hypot(player.x - st.x, player.y - st.y);
    if (dist < 85 && (!best || dist < best.dist)) best = { ...st, dist };
  }
  return best;
}

export function liveSpaceMarkup(game, spaceId, player, activeStationId, icon) {
  const space = LIVE_SPACES[spaceId];
  if (!space) return '';
  const selectedSt = space.stations.find(s => s.id === activeStationId) || space.stations[0];
  const near = nearestSpaceStation(spaceId, player);
  const moving = Math.hypot(player.tx - player.x, player.ty - player.y) > 3;
  const m = metrics(game);

  const spaceTabs = [
    ['substation', '1. Substation'],
    ['power-yard', '2. Power/UPS'],
    ['cooling-plant', '3. Cooling'],
    ['security-gate', '4. Security'],
    ['server-hall', '5. Server Hall'],
    ['meet-me-room', '6. Meet-Me'],
    ['tech-bay', '7. Tech Bay'],
    ['noc-bridge', '8. SRE NOC'],
  ];

  let tiles = '';
  for (let r = 0; r < 9; r++) for (let c = 0; c < 13; c++) {
    tiles += `<rect x="${56 + c * 56}" y="${58 + r * 40}" width="55" height="39" fill="${(r + c) % 2 === 0 ? space.floorA : space.floorB}" stroke="#224455" stroke-width=".6" opacity=".88"/>`;
  }

  return `<div class="space-world">
    <div class="space-stage">
      <div class="space-topbar">
        <button class="btn secondary space-back-btn" data-action="set-floor-mode" data-value="campus">${icon('back')} Whole Campus</button>
        <div class="space-switcher" role="tablist" aria-label="Switch live data center space">
          ${spaceTabs.map(([id, label]) => `<button class="space-pill ${id === spaceId ? 'active' : ''}" data-enter-space="${id}">${escape(label)}</button>`).join('')}
        </div>
      </div>

      <div class="space-canvas-wrap">
        <svg class="datacenter-map walkable-map space-svg" viewBox="0 0 840 450" role="img" aria-label="Walkable live floor for ${escape(space.name)}">
          <rect width="840" height="450" fill="#071620"/>
          ${tiles}
          <rect x="46" y="48" width="748" height="378" rx="14" fill="none" stroke="${space.accent}" stroke-width="2" opacity=".7"/>
          <text x="64" y="34" fill="${space.accent}" font-size="9.5" font-weight="800" letter-spacing="2">${escape(space.banner)}</text>

          ${space.pipes.map(p => `<path d="${p.d}" fill="none" stroke="${p.color}" stroke-width="4" stroke-dasharray="8 6" opacity=".75" class="flow-line"/>`).join('')}

          ${space.stations.map(st => {
            const isSel = st.id === selectedSt.id;
            return `<g class="space-station ${isSel ? 'selected' : ''}" role="button" tabindex="0" data-space-station="${st.id}" aria-label="Inspect ${escape(st.label)}">
              <ellipse cx="${st.x}" cy="${st.y + 24}" rx="86" ry="22" fill="${st.color}" opacity="${isSel ? '.24' : '.12'}" stroke="${st.color}" stroke-width="${isSel ? '2' : '1'}" stroke-dasharray="5 3"/>
              <rect x="${st.x - 92}" y="${st.y - 26}" width="184" height="48" rx="10" fill="#0d2635" stroke="${st.color}" stroke-width="${isSel ? '2.4' : '1.4'}"/>
              <circle cx="${st.x - 76}" cy="${st.y - 8}" r="4.5" fill="${st.color}" class="blink-light"/>
              <text x="${st.x - 66}" y="${st.y - 4}" fill="#ffffff" font-size="10" font-weight="750">${escape(st.label)}</text>
              <text x="${st.x - 66}" y="${st.y + 11}" fill="${st.color}" font-size="8.5" font-weight="600">${escape(st.sub)}</text>
            </g>`;
          }).join('')}

          <!-- Walkable Human Engineer Avatar -->
          <g id="player-avatar" class="human-avatar ${moving ? 'walking' : ''}" transform="translate(${player.x.toFixed(1)} ${player.y.toFixed(1)})">
            <ellipse cy="13" rx="14" ry="5.5" fill="#04131d" opacity=".8"/>
            <circle cy="10" r="16" fill="none" stroke="#2ee2c0" stroke-width="1.3" opacity=".6"/>
            <g class="human-body">
              <g class="leg-l"><path d="M-3.5 1 L-4.5 11" stroke="#2c4959" stroke-width="4" stroke-linecap="round"/></g>
              <g class="leg-r"><path d="M3.5 1 L4.5 11" stroke="#3c6073" stroke-width="4" stroke-linecap="round"/></g>
              <rect x="-7" y="-12" width="14" height="14" rx="4.5" fill="#12b89a" stroke="#0a1f2b" stroke-width=".8"/>
              <g class="arm-l"><path d="M-7 -9 L-11 -1" stroke="#12b89a" stroke-width="3.2" stroke-linecap="round"/></g>
              <g class="arm-r"><path d="M7 -9 L11 -1" stroke="#12b89a" stroke-width="3.2" stroke-linecap="round"/></g>
              <circle cy="-19" r="6" fill="#f1d5b0"/>
              <path d="M-6.5 -21 Q0 -29 6.5 -21 Q3 -23 -6.5 -21 Z" fill="#1b3a4b"/>
            </g>
            <rect x="-20" y="-42" width="40" height="14" rx="4" fill="#0b2430" stroke="#2ee2c0" stroke-width=".9"/>
            <text y="-32" text-anchor="middle" fill="#aef7e8" font-size="7.5" font-weight="700" font-family="Consolas,monospace">YOU</text>
            ${near ? `<g transform="translate(0 -58)"><rect x="-86" y="-12" width="172" height="20" rx="10" fill="#079c83" stroke="#9cf5e3"/><text y="2" text-anchor="middle" fill="#fff" font-size="8.5" font-weight="700">[E] Inspect ${escape(near.label)}</text></g>` : ''}
          </g>
        </svg>

        <div class="floor-controls-hint">
          <span><kbd>WASD</kbd> / <kbd>Arrows</kbd> or <strong>Click</strong> to walk this facility</span>
          <span><kbd>E</kbd> Inspect Equipment</span>
          <span>Live Shift SLA: <strong>${m.sla}%</strong></span>
        </div>
      </div>
    </div>

    <aside class="campus-inspector">
      <div class="campus-insp-head" style="border-left: 4px solid ${selectedSt.color}">
        <span class="eyebrow">LIVE FLOOR INSPECTOR · ${escape(space.name)}</span>
        <h2>${escape(selectedSt.label)}</h2>
        <div class="campus-telemetry">${escape(selectedSt.telemetry)}</div>
      </div>

      <p class="campus-summary">${escape(space.subtitle)}</p>

      <div class="campus-card analogy">
        <span>WHAT YOU ARE LOOKING AT</span>
        <p>${escape(selectedSt.lesson)}</p>
      </div>

      <div class="campus-card">
        <span>EQUIPMENT IN THIS SPACE (CLICK TO WALK &amp; INSPECT)</span>
        <div class="space-eq-list">
          ${space.stations.map(st => `<button class="space-eq-btn ${st.id === selectedSt.id ? 'active' : ''}" data-space-station="${st.id}"><strong>${escape(st.label)}</strong><small>${escape(st.sub)}</small></button>`).join('')}
        </div>
      </div>

      <div class="campus-actions">
        ${selectedSt.jumpView ? `<button class="btn primary full-w" data-view="${selectedSt.jumpView}">${icon('play')} ${escape(selectedSt.jumpLabel)}</button>` : ''}
        <button class="btn secondary full-w" data-enter-space="server-hall">${icon('server')} Walk Main Server Hall Floor</button>
        <button class="btn secondary full-w" data-action="set-floor-mode" data-value="campus">${icon('grid')} Back to Whole Campus View</button>
        <a class="btn secondary full-w" href="https://www.youtube.com/watch?v=gsN_CJJDy_o" target="_blank" rel="noopener noreferrer">${icon('play')} Watch 36 MW DC Walkthrough ↗</a>
      </div>
    </aside>
  </div>`;
}
