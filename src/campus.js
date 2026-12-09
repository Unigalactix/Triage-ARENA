import { metrics } from './engine.js';

const escape = text => String(text).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

export const CAMPUS_ZONES = [
  {
    id: 'substation',
    stop: 1,
    name: 'High-Voltage Utility Substation',
    tag: 'POWER INTAKE · 230 kV -> 13.8 kV',
    color: '#f59e0b',
    telemetry: 'Dual Grid Feeds: A & B ONLINE · 36 MW Capacity · 60 Hz',
    summary: 'Massive step-down transformers take high-voltage electricity from two independent utility transmission lines and step it down safely for the data center campus.',
    analogy: 'Like the main city water pressure regulator outside a skyscraper — stepping dangerous high-voltage power down into clean, usable electricity.',
    details: [
      'Two separate utility substations feed the campus so a downed transmission line never causes a blackout.',
      'Feeds directly into the campus electrical yard, UPS rooms, and independent A/B distribution paths.',
    ],
    triageLink: 'Upstream grid events trigger automatic UPS/generator transfer; individual rack Feed A alarms (FAC-1104) start downstream at the PDU breaker.',
    archLayer: 'facilities',
  },
  {
    id: 'power-yard',
    stop: 2,
    name: 'Generators, UPS & A/B Switchgear',
    tag: 'ZERO-BLINK REDUNDANCY',
    color: '#fbbf24',
    telemetry: 'UPS Charge: 100% · 12 Diesel Generators: STANDBY · A/B PDUs Active',
    summary: 'Instant-response battery UPS banks bridge the 10-second gap while giant backup diesel generators spin up, feeding completely independent A and B Power Distribution Units (PDUs).',
    analogy: 'Like dual jet engines plus an instant battery pack — if Utility Feed A drops, UPS batteries hold zero-millisecond power while generators take over.',
    details: [
      'Every server rack gets two separate power cords: Feed A (left PDU) and Feed B (right PDU).',
      'Safety Interlock Rule: Never disconnect the last surviving healthy feed (Feed B) while Facilities repairs Feed A!',
    ],
    triageLink: 'Watch for `SEL: AC lost on PSU_A` in BMC logs — dispatch qualified Facilities staff while preserving Feed B.',
    archLayer: 'facilities',
  },
  {
    id: 'cooling-plant',
    stop: 3,
    name: 'Cooling Towers & Chiller Plant',
    tag: 'THERMAL LOOP · PUE 1.10',
    color: '#38bdf8',
    telemetry: 'Cold Supply (Blue): 55°F · Warm Return (Red): 88°F · 4 Cooling Towers Active',
    summary: 'Iconic color-coded pipes circulate chilled water (blue) into the server hall heat exchangers and pump hot water (red) back out to evaporative cooling towers where heat vents harmlessly as steam.',
    analogy: 'Just like a car radiator at city scale — blue pipes deliver cold air/water to server intakes, and red pipes carry waste heat outside.',
    details: [
      'Google-style color coding: Blue pipes = cold supply water, Red pipes = warm return water, Green = condenser/plant water.',
      'Inside the hall, Cold Aisle Containment keeps cool intake air completely separate from hot exhaust air.',
    ],
    triageLink: 'Thermal or fan spikes in `ipmitool sensor list` point to blocked cold-aisle airflow, failed server fans, or CRAH cooling faults.',
    archLayer: 'facilities',
  },
  {
    id: 'security-gate',
    stop: 4,
    name: 'Perimeter Security & Biometric Lobby',
    tag: '6-LAYER PHYSICAL SECURITY',
    color: '#94a3b8',
    telemetry: 'Perimeter Fence: SECURE · Mantrap Biometrics: ARMED · Visitor Escort Required',
    summary: 'Hyperscale sites use concentric physical security rings: vehicle barriers, badge gates, 24/7 guards, biometric iris/badge mantraps, and strict laser-monitored floor access.',
    analogy: 'Like an airport vault layered inside a bank — only authorized Data Center Technicians with active work orders can enter the server floor.',
    details: [
      'Fewer than 1% of cloud employees ever step onto a live data center floor.',
      'Every rack door is lockable and tracked; remote SREs never guess physical locations — they pass exact NetBox Rack & RU coordinates.',
    ],
    triageLink: 'Remote SREs work through zero-trust Teleport bastions (`tsh ssh`) and dispatch badged on-site technicians for physical touch.',
    archLayer: 'physical',
  },
  {
    id: 'server-hall',
    stop: 5,
    name: 'Main Server Hall (Cold & Hot Aisles)',
    tag: 'HYPERSCALE COMPUTE & AI PODS',
    color: '#10b981',
    telemetry: 'Rows A & B Active · Cold/Hot Containment · Dual A/B Power · 100G/400G ToR',
    summary: 'Football-field-sized halls packed with 42U server cabinets arranged face-to-face (Cold Aisles) and back-to-back (Hot Aisles), housing compute trays, ECC RAM, GPU/TPU accelerators, and Top-of-Rack switches.',
    analogy: 'Rows of high-density apartment buildings for computers — cold air blows down the front hallways, and hot exhaust vents out the back alleys.',
    details: [
      'Each rack has a Top-of-Rack (ToR) Leaf switch connected up to redundant Spine switches.',
      'Click "Step Inside Server Hall" below to walk the live floor, open a 12U rack door, and dispatch your DC Technician!',
    ],
    triageLink: 'Hardware alerts here (dirty LC optics, uncorrectable DIMM ECC, unseated PCIe GPUs) are solved via CRR: Clean -> Reseat -> Replace.',
    archLayer: 'physical',
  },
  {
    id: 'meet-me-room',
    stop: 6,
    name: 'Meet-Me Room & Optical Core (Spine / OCS)',
    tag: 'DARK FIBER & LEAF-SPINE FABRIC',
    color: '#a78bfa',
    telemetry: 'Dual Diverse Fiber Entries · Spine A & B ECMP · Optical Circuit Switches (OCS)',
    summary: 'Diverse underground fiber conduits enter from opposite sides of the building so a single stray backhoe cannot cut connectivity. Inside, Core Spine routers and Optical Circuit Switches link every rack at light speed.',
    analogy: 'The central grand train station where hundreds of high-speed fiber tracks meet and automatically reroute around any closed track.',
    details: [
      'ECMP (Equal-Cost Multi-Path) spreads traffic evenly across Spine A and Spine B.',
      'AI/TPU superpods add Optical Circuit Switches (OCS) and Inter-Chip Interconnects (ICI) for ultra-low-latency training traffic.',
    ],
    triageLink: 'If Spine B goes down while still advertised in BGP, withdraw it first in Network Lab to stop packet black-holing!',
    archLayer: 'network',
  },
  {
    id: 'tech-bay',
    stop: 7,
    name: 'DC Tech Bay, Spares & Drive Shredder',
    tag: 'SMART HANDS & DATA DESTRUCTION',
    color: '#f97316',
    telemetry: 'DC TECH: Ready · ESD Kits & Fiber Cleaners Stocked · Drive Crusher/Shredder Online',
    summary: 'The physical home base for Data Center Technicians: stocked with replacement optics, ECC DIMMs, PCIe trays, fiber-cleaning pens, ESD grounding kits, and an industrial drive shredder that destroys failed disks on-site.',
    analogy: 'Part Formula-1 pit garage (fast, precise hardware swaps) and part secure paper shredder (failed drives are crushed into metal confetti before leaving).',
    details: [
      'Technicians execute clear NetBox DCIM work orders: Clean, Reseat, Cable Dance, Replace, or Physical Tray Power Cycle.',
      'Strict zero-data-egress: failed SSDs/HDDs are wiped, crushed, and shredded inside the secure perimeter.',
    ],
    triageLink: 'Better remote triage by SREs saves thousands of dollars in unnecessary spares and keeps technicians focused on real physical faults.',
    archLayer: 'physical',
  },
  {
    id: 'noc-bridge',
    stop: 8,
    name: '24/7 Operations Center (NOC / SRE Bridge)',
    tag: 'FOLLOW-THE-SUN TRIAGE COMMAND',
    color: '#2dd4bf',
    telemetry: 'Global Shift Active · Temporal Turnup · Grafana/ClickHouse · Jira Triage Queues',
    summary: 'The nerve center where On-Call SRE Triage Engineers monitor fleet-wide SLAs, run Teleport/kubectl/Redfish diagnostics, orchestrate bare-metal turnup to CoC, and hand off shifts globally every 8.5 hours.',
    analogy: 'Air-traffic control for the cloud — watching every radar blip, guiding fixes remotely, and coordinating ground crews on the floor.',
    details: [
      'Monitors shared control-plane services (Kea DHCP, CoreDNS, NTP, PKI/mTLS, iPXE/Subiquity) alongside physical rack health.',
      'Follows strict operational hygiene: 2-clue fault isolation, DRV verification, 15-minute escalation rule, and blameless postmortems.',
    ],
    triageLink: 'You sit right here on shift — use Diagnostics CLI, DRV Board, Network Lab, and DC Tech Dispatch to keep the entire campus green!',
    archLayer: 'apps',
  },
];

export function campusViewMarkup(game, state, icon) {
  const activeId = state.zoneId || 'server-hall';
  const zone = CAMPUS_ZONES.find(z => z.id === activeId) || CAMPUS_ZONES[4];
  const idx = CAMPUS_ZONES.indexOf(zone);
  const m = metrics(game);
  const showPower = state.flows.power;
  const showCool = state.flows.cooling;
  const showFiber = state.flows.fiber;

  const zoneCls = id => `campus-zone ${id === zone.id ? 'selected' : ''}`;

  return `<div class="campus-world">
    <div class="campus-stage">
      <div class="campus-topbar">
        <div class="campus-mode-pills">
          <button class="mode-pill" data-action="set-floor-mode" data-value="hall">${icon('server')} Server Hall Floor</button>
          <button class="mode-pill active" data-action="set-floor-mode" data-value="campus">${icon('grid')} Whole Data Center Campus (360° Tour)</button>
        </div>
        <div class="campus-flow-toggles">
          <button class="flow-chip power ${showPower ? 'on' : ''}" data-campus-flow="power">⚡ Power Grid</button>
          <button class="flow-chip cool ${showCool ? 'on' : ''}" data-campus-flow="cooling">💧 Cooling Pipes</button>
          <button class="flow-chip fiber ${showFiber ? 'on' : ''}" data-campus-flow="fiber">🌐 Fiber Fabric</button>
        </div>
      </div>

      <svg class="campus-svg" viewBox="0 0 1060 590" role="img" aria-label="Interactive Whole Hyperscale Data Center Campus with Substation, Generators, Cooling Towers, Security Gate, Main Server Hall, Meet-Me Room, Tech Bay, and NOC">
        <defs>
          <radialGradient id="campus-glow" cx="50%" cy="48%" r="55%">
            <stop offset="0%" stop-color="#154759" stop-opacity=".72"/>
            <stop offset="100%" stop-color="#071620" stop-opacity="0"/>
          </radialGradient>
          <pattern id="campus-grid" width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#163646" stroke-width=".7"/>
          </pattern>
        </defs>
        <rect width="1060" height="590" fill="#071822"/>
        <rect width="1060" height="590" fill="url(#campus-grid)" opacity=".55"/>
        <ellipse cx="530" cy="295" rx="480" ry="265" fill="url(#campus-glow)"/>

        <!-- Campus Security Perimeter Fence -->
        <rect x="28" y="24" width="1004" height="542" rx="22" fill="none" stroke="#2c596b" stroke-width="2" stroke-dasharray="8 6"/>
        <text x="50" y="45" fill="#5d90a3" font-size="9.5" font-weight="700" letter-spacing="2.4">HYPERSCALE DATA CENTER CAMPUS · SECURE PERIMETER · 36 MW DUAL-FEED FACILITY</text>

        <!-- POWER LINES (Substation -> Generators/UPS -> Server Hall & Cooling Plant) -->
        ${showPower ? `<g class="campus-flow-layer" fill="none">
          <path d="M 195 148 L 305 148" stroke="#f59e0b" stroke-width="4" stroke-dasharray="8 6" class="flow-line"/>
          <path d="M 415 190 L 415 245 L 470 245" stroke="#f59e0b" stroke-width="3.5" stroke-dasharray="7 6" class="flow-line"/>
          <path d="M 435 190 L 435 262 L 470 262" stroke="#fbbf24" stroke-width="3.5" stroke-dasharray="7 6" class="flow-line"/>
          <path d="M 495 148 L 625 148" stroke="#f59e0b" stroke-width="2.5" stroke-dasharray="6 6" class="flow-line" opacity=".8"/>
          <text x="415" y="236" fill="#ffd27d" font-size="8.5" font-weight="700">FEED A / B</text>
        </g>` : ''}

        <!-- COOLING WATER PIPES (Blue Cold Supply & Red Warm Return: Cooling Towers <-> Server Hall) -->
        ${showCool ? `<g class="campus-flow-layer" fill="none">
          <path d="M 730 198 L 730 248 L 675 248" stroke="#38bdf8" stroke-width="4.5" stroke-dasharray="8 5" class="flow-line"/>
          <path d="M 675 270 L 752 270 L 752 198" stroke="#f87171" stroke-width="4.5" stroke-dasharray="8 5" class="flow-line"/>
          <text x="762" y="238" fill="#7dd3fc" font-size="8.5" font-weight="700">BLUE: COLD 55°F</text>
          <text x="762" y="252" fill="#fca5a5" font-size="8.5" font-weight="700">RED: WARM 88°F</text>
        </g>` : ''}

        <!-- FIBER TRUNKS (Meet-Me Room <-> Server Hall <-> NOC) -->
        ${showFiber ? `<g class="campus-flow-layer" fill="none">
          <path d="M 835 395 L 675 350" stroke="#a78bfa" stroke-width="3.8" stroke-dasharray="6 5" class="flow-line"/>
          <path d="M 835 415 L 675 370" stroke="#c4b5fd" stroke-width="2.8" stroke-dasharray="6 5" class="flow-line"/>
          <path d="M 555 415 L 555 462" stroke="#2dd4bf" stroke-width="3" stroke-dasharray="6 5" class="flow-line"/>
          <path d="M 675 495 L 835 450" stroke="#a78bfa" stroke-width="2.2" stroke-dasharray="5 5" class="flow-line" opacity=".8"/>
          <text x="716" y="346" fill="#d8b4fe" font-size="8.5" font-weight="700">400G SPINE / OCS FIBER</text>
        </g>` : ''}

        <!-- 1. HIGH-VOLTAGE SUBSTATION -->
        <g class="${zoneCls('substation')}" role="button" tabindex="0" data-campus-zone="substation" aria-label="Inspect High-Voltage Utility Substation">
          <rect x="52" y="76" width="165" height="122" rx="12" fill="#182733" stroke="#f59e0b" stroke-width="1.8"/>
          <path d="M84 134 L98 94 L112 134 M88 122 L108 122 M92 108 L104 108" fill="none" stroke="#fbbf24" stroke-width="2"/>
          <rect x="130" y="102" width="32" height="32" rx="4" fill="#2c3e4d" stroke="#f59e0b" stroke-width="1.5"/>
          <rect x="168" y="102" width="32" height="32" rx="4" fill="#2c3e4d" stroke="#f59e0b" stroke-width="1.5"/>
          <path d="M138 102 V92 M154 102 V92 M176 102 V92 M192 102 V92" stroke="#fde68a" stroke-width="2"/>
          <text x="66" y="160" fill="#fff" font-size="11.5" font-weight="750">1. UTILITY SUBSTATION</text>
          <text x="66" y="176" fill="#fcd34d" font-size="9">230 kV Transformers · Dual Grid</text>
          <circle cx="201" cy="92" r="5" fill="#2ee2c0"/>
        </g>

        <!-- 2. BACKUP GENERATORS & UPS -->
        <g class="${zoneCls('power-yard')}" role="button" tabindex="0" data-campus-zone="power-yard" aria-label="Inspect Generators, UPS and A/B Switchgear">
          <rect x="290" y="76" width="215" height="122" rx="12" fill="#182733" stroke="#fbbf24" stroke-width="1.8"/>
          <rect x="308" y="96" width="52" height="22" rx="4" fill="#2d3b2c" stroke="#fbbf24"/>
          <rect x="308" y="124" width="52" height="22" rx="4" fill="#2d3b2c" stroke="#fbbf24"/>
          <rect x="374" y="96" width="52" height="22" rx="4" fill="#2d3b2c" stroke="#fbbf24"/>
          <rect x="374" y="124" width="52" height="22" rx="4" fill="#2d3b2c" stroke="#fbbf24"/>
          <rect x="440" y="96" width="50" height="50" rx="5" fill="#2b2d42" stroke="#fcd34d"/>
          <text x="465" y="124" text-anchor="middle" fill="#fde68a" font-size="9" font-weight="700">UPS</text>
          <text x="306" y="166" fill="#fff" font-size="11.5" font-weight="750">2. GENERATORS &amp; A/B UPS</text>
          <text x="306" y="182" fill="#fde68a" font-size="9">Diesel Standby · Independent A/B PDUs</text>
        </g>

        <!-- 3. COOLING TOWERS & CHILLER PLANT -->
        <g class="${zoneCls('cooling-plant')}" role="button" tabindex="0" data-campus-zone="cooling-plant" aria-label="Inspect Cooling Towers and Chiller Plant">
          <rect x="615" y="72" width="388" height="130" rx="12" fill="#122b3b" stroke="#38bdf8" stroke-width="1.8"/>
          <!-- 4 Cooling Towers with subtle rising mist -->
          ${[650, 718, 786, 854].map(cx => `
            <g>
              <ellipse cx="${cx}" cy="92" rx="18" ry="7" fill="#bae6fd" opacity=".24" class="steam-puff"/>
              <path d="M${cx - 22} 142 L${cx - 17} 104 L${cx + 17} 104 L${cx + 22} 142 Z" fill="#1f4c63" stroke="#7dd3fc" stroke-width="1.5"/>
              <ellipse cx="${cx}" cy="104" rx="17" ry="5" fill="#0d2938" stroke="#38bdf8"/>
            </g>`).join('')}
          <rect x="900" y="100" width="84" height="44" rx="6" fill="#0d2838" stroke="#38bdf8"/>
          <path d="M908 114 H976" stroke="#38bdf8" stroke-width="3.5"/>
          <path d="M908 130 H976" stroke="#f87171" stroke-width="3.5"/>
          <text x="632" y="168" fill="#fff" font-size="11.5" font-weight="750">3. COOLING TOWERS &amp; CHILLER PLANT</text>
          <text x="632" y="184" fill="#7dd3fc" font-size="9">Evaporative Towers · Blue Cold Supply / Red Warm Return Pipes</text>
        </g>

        <!-- 4. SECURITY GATE & BIOMETRIC LOBBY -->
        <g class="${zoneCls('security-gate')}" role="button" tabindex="0" data-campus-zone="security-gate" aria-label="Inspect Perimeter Security and Biometric Lobby">
          <rect x="52" y="255" width="180" height="118" rx="12" fill="#162733" stroke="#94a3b8" stroke-width="1.8"/>
          <rect x="70" y="276" width="44" height="40" rx="6" fill="#0e1e29" stroke="#64748b"/>
          <path d="M84 294 L92 302 L104 288" fill="none" stroke="#38bdf8" stroke-width="2.5"/>
          <rect x="128" y="276" width="86" height="40" rx="6" fill="#0e1e29" stroke="#94a3b8"/>
          <text x="171" y="300" text-anchor="middle" fill="#cbd5e1" font-size="9.5" font-weight="700">MANTRAP</text>
          <text x="68" y="338" fill="#fff" font-size="11.5" font-weight="750">4. SECURITY LOBBY</text>
          <text x="68" y="354" fill="#cbd5e1" font-size="9">6-Layer Badge &amp; Biometrics</text>
        </g>

        <!-- 5. MAIN SERVER HALL (CENTERPIECE!) -->
        <g class="${zoneCls('server-hall')}" role="button" tabindex="0" data-campus-zone="server-hall" aria-label="Inspect Main Server Hall">
          <rect x="330" y="230" width="348" height="186" rx="14" fill="#0e2f3d" stroke="#10b981" stroke-width="2.4"/>
          <rect x="348" y="252" width="312" height="106" rx="8" fill="#09212c" stroke="#1f5363"/>
          <!-- Mini server rack rows inside the hall with blue cold aisle & red hot aisle glow -->
          <rect x="358" y="295" width="292" height="18" rx="4" fill="#38bdf8" opacity=".18"/>
          <text x="504" y="307" text-anchor="middle" fill="#7dd3fc" font-size="8" font-weight="700" letter-spacing="2">COLD AISLE CONTAINMENT</text>
          ${[366, 404, 442, 480, 518, 556, 594, 632].map((rx, i) => `
            <rect x="${rx}" y="262" width="24" height="28" rx="3" fill="#184354" stroke="#34d399" stroke-width="1"/>
            <circle cx="${rx + 12}" cy="272" r="2.2" fill="${i === 0 || i === 2 ? '#f5ad58' : '#34d399'}" class="${i === 0 || i === 2 ? 'blink-light' : ''}"/>
            <rect x="${rx}" y="320" width="24" height="28" rx="3" fill="#184354" stroke="#34d399" stroke-width="1"/>
            <circle cx="${rx + 12}" cy="330" r="2.2" fill="${i === 1 ? '#f5ad58' : '#34d399'}" class="${i === 1 ? 'blink-light' : ''}"/>
          `).join('')}
          <text x="348" y="382" fill="#fff" font-size="12.5" font-weight="800">5. MAIN SERVER HALL</text>
          <text x="348" y="399" fill="#7ef2d6" font-size="9.5">42U Racks · AI/TPU Pods · ${m.open} Alerts</text>
          <g data-action="set-floor-mode" data-value="hall" role="button" tabindex="0">
            <rect x="556" y="372" width="106" height="26" rx="13" fill="#079c83" stroke="#9cf5e3"/>
            <text x="609" y="389" text-anchor="middle" fill="#fff" font-size="9.5" font-weight="700">LIVE FLOOR →</text>
          </g>
        </g>

        <!-- 6. MEET-ME ROOM & OPTICAL CORE -->
        <g class="${zoneCls('meet-me-room')}" role="button" tabindex="0" data-campus-zone="meet-me-room" aria-label="Inspect Meet-Me Room and Optical Core">
          <rect x="832" y="308" width="174" height="162" rx="12" fill="#1b1c36" stroke="#a78bfa" stroke-width="1.8"/>
          <circle cx="885" cy="356" r="18" fill="#2d2654" stroke="#c4b5fd" stroke-width="1.6"/>
          <text x="885" y="360" text-anchor="middle" fill="#e9d5ff" font-size="9" font-weight="700">OCS</text>
          <circle cx="952" cy="356" r="18" fill="#2d2654" stroke="#c4b5fd" stroke-width="1.6"/>
          <text x="952" y="360" text-anchor="middle" fill="#e9d5ff" font-size="9" font-weight="700">SPINE</text>
          <path d="M903 356 H934" stroke="#d8b4fe" stroke-width="2.5"/>
          <path d="M852 396 H984" stroke="#a78bfa" stroke-width="2" stroke-dasharray="4 3"/>
          <text x="846" y="424" fill="#fff" font-size="11.5" font-weight="750">6. MEET-ME ROOM</text>
          <text x="846" y="440" fill="#d8b4fe" font-size="9">Dark Fiber · ECMP Spines</text>
          <text x="846" y="454" fill="#c4b5fd" font-size="8.5">&amp; Optical Circuit Switches</text>
        </g>

        <!-- 7. DC TECH BAY & DRIVE SHREDDER -->
        <g class="${zoneCls('tech-bay')}" role="button" tabindex="0" data-campus-zone="tech-bay" aria-label="Inspect DC Tech Bay, Spares and Drive Shredder">
          <rect x="52" y="428" width="235" height="114" rx="12" fill="#261f16" stroke="#f97316" stroke-width="1.8"/>
          <rect x="70" y="448" width="58" height="34" rx="6" fill="#3a2815" stroke="#fb923c"/>
          <text x="99" y="469" text-anchor="middle" fill="#fed7aa" font-size="8.5" font-weight="700">SPARES</text>
          <rect x="140" y="448" width="128" height="34" rx="6" fill="#381d1d" stroke="#f87171"/>
          <text x="204" y="469" text-anchor="middle" fill="#fecaca" font-size="8.5" font-weight="700">DISK SHREDDER</text>
          <text x="70" y="504" fill="#fff" font-size="11.5" font-weight="750">7. DC TECH BAY &amp; SHREDDER</text>
          <text x="70" y="520" fill="#fdba74" font-size="9">Smart Hands · ESD · On-Site Destruction</text>
        </g>

        <!-- 8. 24/7 OPERATIONS CENTER (NOC) -->
        <g class="${zoneCls('noc-bridge')}" role="button" tabindex="0" data-campus-zone="noc-bridge" aria-label="Inspect 24/7 Network Operations Center">
          <rect x="360" y="458" width="318" height="86" rx="12" fill="#102c38" stroke="#2dd4bf" stroke-width="1.8"/>
          <rect x="378" y="472" width="76" height="24" rx="4" fill="#091d27" stroke="#2dd4bf"/>
          <path d="M386 488 L398 480 L410 486 L425 476 L444 484" fill="none" stroke="#5eead4" stroke-width="2"/>
          <text x="468" y="489" fill="#fff" font-size="12" font-weight="800">8. 24/7 SRE NOC BRIDGE</text>
          <text x="378" y="522" fill="#99f6e4" font-size="9.2">Follow-the-Sun Shift · Teleport / kubectl / Temporal · SLA ${m.sla}%</text>
        </g>
      </svg>

      <div class="campus-tour-bar">
        <span><strong>Guided 360° Campus Tour:</strong> Stop ${zone.stop} of ${CAMPUS_ZONES.length} — ${escape(zone.name)}</span>
        <div class="campus-tour-btns">
          <button class="btn secondary" data-campus-step="${(idx - 1 + CAMPUS_ZONES.length) % CAMPUS_ZONES.length}">← Prev Stop</button>
          <button class="btn primary" data-campus-step="${(idx + 1) % CAMPUS_ZONES.length}">Next Stop →</button>
        </div>
      </div>
    </div>

    <aside class="campus-inspector">
      <div class="campus-insp-head" style="border-left: 4px solid ${zone.color}">
        <span class="eyebrow">STOP ${zone.stop} OF ${CAMPUS_ZONES.length} · ${escape(zone.tag)}</span>
        <h2>${escape(zone.name)}</h2>
        <div class="campus-telemetry">${escape(zone.telemetry)}</div>
      </div>

      <p class="campus-summary">${escape(zone.summary)}</p>

      <div class="campus-card analogy">
        <span>IN EVERYDAY TERMS</span>
        <p>${escape(zone.analogy)}</p>
      </div>

      <div class="campus-card">
        <span>HOW THIS ZONE WORKS</span>
        <ul>${zone.details.map(d => `<li>${escape(d)}</li>`).join('')}</ul>
      </div>

      <div class="campus-card triage-note">
        <span>HOW SRE TRIAGE CONNECTS HERE</span>
        <p>${escape(zone.triageLink)}</p>
      </div>

      <div class="campus-actions">
        <button class="btn primary full-w" data-enter-space="${zone.id}">${icon('play')} Step Inside ${escape(zone.name)} (Live Floor)</button>
        <button class="btn secondary full-w" data-material='${escape(JSON.stringify({ tab: 'architecture', archLayer: zone.archLayer }))}'>${icon('book')} Open Matching Architecture Layer</button>
        <div class="campus-video-row">
          <a class="btn secondary" href="https://www.youtube.com/watch?v=zDAYZU4A3w0" target="_blank" rel="noopener noreferrer">${icon('play')} Google 360° ↗</a>
          <a class="btn secondary" href="https://www.youtube.com/watch?v=gsN_CJJDy_o" target="_blank" rel="noopener noreferrer">${icon('play')} 36 MW Tour ↗</a>
        </div>
      </div>
    </aside>
  </div>`;
}
