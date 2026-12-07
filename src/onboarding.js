const escape = text => String(text).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

export const ONBOARDING_STEPS = [
  {
    id: 'welcome',
    title: 'Welcome to Triage ARENA',
    station: 'overview',
    badge: 'Step 1 of 5 · Orientation',
    body: 'You are the on-call Triage & Site Reliability Engineer. Walk the isometric floor with WASD/Arrows or click racks and stations, or use keys 1–7. Start your shift to begin.',
    goal: 'Click "Start shift" in the top HUD (or press Next to preview).',
    ctaLabel: 'Open Shift Briefing',
    ctaAction: 'briefing',
  },
  {
    id: 'ownership',
    title: 'Own the Incident (DRV Lifecycle)',
    station: 'diagnostics',
    badge: 'Step 2 of 5 · Ownership',
    body: 'Every incident follows New → Assigned → Open → Fixed → Retest → Closed. Never jump straight to fixes without taking ownership first.',
    goal: 'Select INC-1001, click "Take ownership", then "Begin investigation".',
    ctaLabel: 'Jump to Diagnostics (4)',
    ctaView: 'diagnostics',
  },
  {
    id: 'evidence',
    title: 'Follow the Evidence (Interactive CLI)',
    station: 'diagnostics',
    badge: 'Step 3 of 5 · Isolation',
    body: 'Correlate at least two independent sources (e.g., `journalctl` + `show optics` or `ipmitool sel`) before committing to Code, Configuration, or Physical Hardware.',
    goal: 'Run 2 diagnostics in the terminal and select "Physical hardware".',
    ctaLabel: 'Open Diagnostics CLI',
    ctaView: 'diagnostics',
  },
  {
    id: 'crr',
    title: 'Smallest Effective Fix (12U Cutaway & CRR)',
    station: 'hall',
    badge: 'Step 4 of 5 · CRR Maintenance',
    body: 'Follow Clean → Reseat → Replace. Clicking the Optic module in the 12U cutaway and running "Clean / inspect" fixes dirty fiber for $0 instead of wasting $2,400 on a motherboard.',
    goal: 'Open Data Center (5), pick Optic, and run "01 Clean / inspect".',
    ctaLabel: 'Jump to Data Center (5)',
    ctaView: 'hall',
  },
  {
    id: 'verify',
    title: 'Verify, Close & Shadow Senior Engineers',
    station: 'hall',
    badge: 'Step 5 of 5 · Verification',
    body: 'Move the fixed ticket to Retest, run Verification, and Close it to earn XP and MTTR credit. Want to watch experts work at all 3 levels? Open Shadow Mode anytime!',
    goal: 'Retest, verify, and close INC-1001 — or graduate onboarding now.',
    ctaLabel: 'Open Shadow Mode',
    ctaView: 'shadow',
  },
];

export const SHADOW_LEVELS = [
  {
    id: 'level1',
    rank: 'Level 1 · Junior Triage Analyst',
    mentor: 'Maya Lin',
    role: 'Junior Triage Analyst · Hall 01',
    scenario: 'INC-1001: Packet loss on rack A-03',
    focus: 'DRV Ownership, Optical DOM Telemetry & CRR Step 1',
    steps: [
      {
        station: 'Mission Control · Data Hall 01',
        stage: 'New',
        action: 'Spots blinking amber beacon on Rack A-03 & S2/P1 alert (85m SLA)',
        cmd: 'status INC-1001',
        output: 'INC-1001 | Packet loss on rack A-03 | S2 / P1 | SLA: 85 min | Energy: 12/12',
        thought: 'Redundant path is carrying checkout traffic, so it is S2 (major partial degradation), not S1—but customer latency is climbing, making it P1 (act now).',
        mistake: 'Beginners often panic and reboot the whole server or swap the motherboard before reading telemetry.',
        metrics: { energy: '12/12', budget: '$0 spent', saved: '$0' },
      },
      {
        station: 'DRV Defect Lifecycle Board',
        stage: 'Open',
        action: 'Moves INC-1001: New → Assigned → Open',
        cmd: 'drv move INC-1001 Open',
        output: 'INC-1001 assigned to Maya Lin. Investigation state: Open.',
        thought: 'Taking explicit ownership prevents two engineers from colliding on the same rack and starts a clean audit trail.',
        mistake: 'Leaving tickets in "New" while debugging causes duplicate dispatches and messy handovers.',
        metrics: { energy: '12/12', budget: '$0 spent', saved: '$0' },
      },
      {
        station: 'Diagnostics Workbench (CLI)',
        stage: 'Open',
        action: 'Runs journalctl & optical DOM telemetry to correlate two sources',
        cmd: 'journalctl && show optics',
        output: 'leaf-03: eth1/17 link flaps; CRC errors 14,208.\neth1/17 Rx -18.4 dBm (low). Inspection: contaminated LC connector.',
        thought: 'Two independent facts agree: massive CRC frame errors + -18.4 dBm optical attenuation. Kernel MCE/EDAC is clean. Fault domain = Physical Hardware.',
        mistake: 'Guessing "Code regression" after reading only one log wastes investigation energy and delays recovery.',
        metrics: { energy: '9/12', budget: '$0 spent', saved: '$0' },
      },
      {
        station: 'Data Center · 12U Rack Cutaway',
        stage: 'Fixed',
        action: 'Selects 1U LC Optics and runs CRR Step 01: Clean / inspect',
        cmd: 'crr --rack A-03 --component optic --step clean',
        output: 'LC connector cleaned. Rx light restored to -2.0 dBm. CRC error rate: 0.',
        thought: 'Always follow Clean → Reseat → Replace. Dirty fiber is the #1 cause of optical attenuation and costs $0 to fix.',
        mistake: 'Skipping straight to Replace ($300 optic or $2,400 motherboard) burns budget and risks extra downtime.',
        metrics: { energy: '7/12', budget: '$0 spent', saved: '$1,800' },
      },
      {
        station: 'DRV Lifecycle · Retest & Close',
        stage: 'Closed',
        action: 'Moves to Retest, runs health verification, and closes inside SLA',
        cmd: 'verify INC-1001 && drv close INC-1001',
        output: 'Regression & link-stability probe PASSED. INC-1001 Closed (+85 XP).',
        thought: 'A fix is only complete after independent verification confirms zero packet drops.',
        mistake: 'Closing a ticket without retesting lets silent regressions reopen during the next shift.',
        metrics: { energy: '6/12', budget: '$0 spent', saved: '$1,800' },
      },
    ],
    check: {
      question: 'Why did Maya clean the LC optic before considering a hardware replacement?',
      options: [
        'Because CRR (Clean -> Reseat -> Replace) tests the least invasive, $0 fix first after DOM telemetry confirmed contamination',
        'Because motherboards cannot be replaced in Hall 01',
        'Because cleaning skips the need for Retest verification',
      ],
      answer: 0,
      explanation: 'Evidence-led CRR solves optical contamination at zero hardware cost while preserving uptime.',
    },
  },
  {
    id: 'level2',
    rank: 'Level 2 · SRE Triage Engineer',
    mentor: 'Devon Patel',
    role: 'SRE Triage Engineer · Hall 02',
    scenario: 'INC-1005: ECMP fabric degraded & INC-1004: DIMM_B1 ECC',
    focus: 'BGP Black-Hole Prevention, Cross-Layer Correlation & Staged CRR',
    steps: [
      {
        station: 'Diagnostics Workbench (CLI)',
        stage: 'Open',
        action: 'Correlates BGP state and Spine B optical signal on Leaf-02',
        cmd: 'journalctl && show optics',
        output: 'leaf-02: BGP spine-b established, carrier DOWN. ECMP next-hop B still advertised.\nSpine B uplink: loss of signal.',
        thought: 'Classic routing black hole: ECMP is hashing half of all flows to Spine B even though its physical link is dead. Domain = Configuration.',
        mistake: 'Repairing a live link while BGP still advertises it causes continuous packet drops during maintenance.',
        metrics: { energy: '9/12', budget: '$0 spent', saved: '$0' },
      },
      {
        station: 'Network Lab · Leaf-Spine Fabric',
        stage: 'Open',
        action: 'Step 1: Withdraws Spine B from BGP/ECMP before touching the link',
        cmd: 'bgp withdraw spine-b',
        output: 'Spine B withdrawn. 100% of flows now hash cleanly across healthy Spine A.',
        thought: 'Draining traffic off the broken next-hop immediately stops customer packet loss before physical repair begins.',
        mistake: 'Trying to repair or re-advertise an untested path leaves customers hitting a black hole.',
        metrics: { energy: '8/12', budget: '$0 spent', saved: '$0' },
      },
      {
        station: 'Network Lab · Leaf-Spine Fabric',
        stage: 'Fixed',
        action: 'Step 2 & 3: Repairs/tests Spine B uplink, re-advertises, and probes ECMP',
        cmd: 'link repair spine-b && bgp advertise spine-b && ecmp probe',
        output: 'Spine B carrier UP. Both Spine A & Spine B carrying balanced ECMP flows.',
        thought: 'Only advertise a next-hop after link tests pass. Dual-spine ECMP redundancy is now fully restored.',
        mistake: 'Stopping after Withdraw leaves the fabric running on a single spine with zero redundancy.',
        metrics: { energy: '5/12', budget: '$0 spent', saved: '$900' },
      },
      {
        station: 'Diagnostics + Data Center · Rack B-02',
        stage: 'Fixed',
        action: 'Correlates EDAC/MCE + BMC SEL on DIMM_B1, executes full CRR',
        cmd: 'dmesg && ipmitool sel && crr --component ram clean -> reseat -> replace',
        output: 'EDAC MC0: UE DIMM_B1 | BMC SEL: Uncorrectable ECC DIMM_B1.\nClean & Reseat persisted UE -> Replaced DIMM_B1 ($450).',
        thought: 'When both OS kernel (EDAC/MCE) and out-of-band BMC confirm persistent uncorrectable ECC after Clean and Reseat, replacement is justified.',
        mistake: 'Jumping straight to Replace violates CRR, while refusing to replace a proven dead DIMM leaves compute capacity degraded.',
        metrics: { energy: '2/12', budget: '$450 spent', saved: '$1,200' },
      },
      {
        station: 'DRV Lifecycle · Retest & Close',
        stage: 'Closed',
        action: 'Independently verifies both ECMP probe and node-b02 memory stress test',
        cmd: 'verify INC-1005 && verify INC-1004',
        output: 'All checks green. Both incidents closed within Hall 02 accelerated SLAs.',
        thought: 'An SRE Triage Engineer bridges software routing tables and physical metal with disciplined verification.',
        mistake: 'Forgetting to verify after a multi-step repair can leave a node cordoned/drained indefinitely.',
        metrics: { energy: '1/12', budget: '$450 spent', saved: '$1,200' },
      },
    ],
    check: {
      question: 'In a leaf-spine ECMP outage, what MUST an SRE do before repairing Spine B\'s failed uplink?',
      options: [
        'Withdraw Spine B from BGP/ECMP so live traffic drains onto healthy Spine A',
        'Disconnect Spine A to balance the load',
        'Replace the DHCP relay on VLAN 120',
      ],
      answer: 0,
      explanation: 'Withdrawing the failed path eliminates the black hole immediately so repair and testing happen safely.',
    },
  },
  {
    id: 'level3',
    rank: 'Level 3 · Lead Systems Architect',
    mentor: 'Elena Vance',
    role: 'Lead Systems Architect · Hall 03 (16 Racks)',
    scenario: 'Multi-Tenant Cascade: Checkout S1 + Rack B-08 Power + Stratus ECMP',
    focus: 'Cascade Triage, S1 Uptime Protection, Power Interlocks & Energy Economy',
    steps: [
      {
        station: 'Mission Control · Hall 03 (16 Racks)',
        stage: 'New',
        action: '3 simultaneous alerts hit across Mercury, Atlas & Stratus tenants!',
        cmd: 'triage --sort severity,sla',
        output: '1. INC-1011 (Mercury S1/P1 Checkout 500s) | 2. INC-1012 (Atlas S2/P1 Power A) | 3. INC-1013 (Stratus S2/P2 ECMP)',
        thought: 'During a cascade, stop the bleeding first! INC-1011 is an active S1 outage burning Service Uptime every minute. Rack B-08 still has Feed B online.',
        mistake: 'Fixing the easiest S3 or P2 ticket first while an S1 checkout outage destroys uptime and revenue.',
        metrics: { energy: '12/12', budget: '$0 spent', saved: '$0' },
      },
      {
        station: 'Diagnostics Workbench (CLI)',
        stage: 'Fixed',
        action: 'Rapidly correlates v2.8 TypeError in journalctl + clean kernel, rolls back',
        cmd: 'journalctl && dmesg && diagnose code && remedy rollback',
        output: 'v2.8 rolled back to v2.7. Checkout 500 error rate dropped from 100% to 0%. Uptime clock protected!',
        thought: 'Mitigation stops customer impact immediately; deep root-cause code fixes happen after service is restored.',
        mistake: 'Trying to hot-patch code in production while the site is completely down.',
        metrics: { energy: '7/12', budget: '$0 spent', saved: '$900' },
      },
      {
        station: 'Data Center · Rack B-08 (Atlas Compute)',
        stage: 'Fixed',
        action: 'Protects surviving Feed B and dispatches facilities to restore Feed A',
        cmd: 'ipmitool sel && feed restore-a --preserve-b',
        output: 'PSU_B preserved at 61% load. Facilities restored PDU-A breaker. A/B redundancy online.',
        thought: 'Feed B is the only thing keeping Atlas Compute alive. A Lead Architect enforces safety interlocks and never disconnects the last healthy feed.',
        mistake: 'Testing Feed B by disconnecting it causes an instant, self-inflicted rack-wide blackout.',
        metrics: { energy: '7/12', budget: '$0 spent', saved: '$2,700' },
      },
      {
        station: 'DRV Board · Duplicate & Energy Management',
        stage: 'Closed',
        action: 'Links duplicate checkout report to canonical INC-1002 & escalates only if energy <= 4',
        cmd: 'journalctl && drv link-duplicate INC-1009 -> INC-1002',
        output: 'Duplicate linked with evidence (+45 XP). Zero wasted engineering cycles.',
        thought: 'Good Incident Commanders eliminate noise by deduplicating alerts and protecting team investigation energy.',
        mistake: 'Rejecting a valid duplicate as "Invalid" loses reporter context and hides customer impact.',
        metrics: { energy: '10/12', budget: '$0 spent', saved: '$2,700' },
      },
      {
        station: 'Postmortem Journal · Shift Handover',
        stage: 'Closed',
        action: 'Closes all 3 cascade incidents after Retest and logs blameless postmortems',
        cmd: 'shift handover --postmortem',
        output: 'Cascade resolved! SLA 100%, Uptime 99.6%, +255 XP. Next shift inherits a resilient Hall 03.',
        thought: 'Lead Systems Architects measure success not just by closing tickets, but by leaving the system and team stronger.',
        mistake: 'Treating outages as individual blame instead of capturing systemic lessons in the postmortem journal.',
        metrics: { energy: '6/12', budget: '$0 spent', saved: '$3,600' },
      },
    ],
    check: {
      question: 'When 3 multi-tenant cascade alerts arrive at once (S1 Checkout outage, S2 Power Feed A loss with Feed B healthy, S2 ECMP), which should a Lead Architect mitigate first?',
      options: [
        'The S1 Checkout outage — it is causing active total service loss and degrading uptime every minute',
        'Disconnect Feed B on Rack B-08 to test failover',
        'Work on whichever ticket has the longest SLA',
      ],
      answer: 0,
      explanation: 'Mitigate active S1 customer-facing outages first while redundant paths (like Feed B and Spine A) hold the secondary faults.',
    },
  },
];

export function onboardingBannerMarkup(stepIndex, icon, button) {
  const step = ONBOARDING_STEPS[stepIndex] || ONBOARDING_STEPS[0];
  const pct = Math.round(((stepIndex + 1) / ONBOARDING_STEPS.length) * 100);
  return `<div class="onboarding-banner" role="region" aria-label="Onboarding tutorial">
    <div class="ob-left">
      <span class="ob-badge">${icon('bulb')} ${escape(step.badge)}</span>
      <strong>${escape(step.title)}</strong>
      <p>${escape(step.body)} <span class="ob-goal">Goal: ${escape(step.goal)}</span></p>
      <div class="ob-bar"><span style="width:${pct}%"></span></div>
    </div>
    <div class="ob-actions">
      ${step.ctaAction ? button(escape(step.ctaLabel), step.ctaAction, 'btn primary') : `<button class="btn primary" data-view="${step.ctaView}">${escape(step.ctaLabel)}</button>`}
      ${stepIndex > 0 ? button('Prev', 'ob-prev', 'btn secondary') : ''}
      ${stepIndex < ONBOARDING_STEPS.length - 1 ? button('Next →', 'ob-next', 'btn secondary') : button('Finish (+25 XP)', 'ob-finish', 'btn primary')}
      ${button('Dismiss', 'ob-skip', 'text-btn')}
    </div>
  </div>`;
}

export function shadowModeMarkup(game, state, icon, button) {
  const level = SHADOW_LEVELS.find(l => l.id === state.levelId) || SHADOW_LEVELS[0];
  const step = level.steps[state.stepIndex] || level.steps[0];
  const mastered = game.academy?.shadowed || [];
  const fb = state.feedback[level.id];
  const stageIdx = ['New', 'Assigned', 'Open', 'Fixed', 'Retest', 'Closed'].indexOf(step.stage);

  return `<div class="shadow-shell">
    <div class="shadow-top">
      <div class="shadow-level-tabs" role="tablist" aria-label="Triage engineer levels to shadow">
        ${SHADOW_LEVELS.map(l => `<button role="tab" aria-selected="${l.id === level.id}" class="shadow-tab ${l.id === level.id ? 'active' : ''}" data-shadow-level="${l.id}">
          <span>${escape(l.rank)}</span>
          <small>${escape(l.mentor)} ${mastered.includes(l.id) ? '✓' : '· +20 XP'}</small>
        </button>`).join('')}
      </div>
      <div class="shadow-playback">
        ${button(state.playing ? icon('pause') + ' Pause Auto-Play' : icon('play') + ' Auto-Play Live', 'shadow-toggle-play', 'btn primary')}
        ${button('← Prev', 'shadow-prev', 'btn secondary', state.stepIndex === 0 ? 'disabled' : '')}
        ${button('Next →', 'shadow-next', 'btn secondary', state.stepIndex >= level.steps.length - 1 ? 'disabled' : '')}
      </div>
    </div>

    <div class="shadow-grid">
      <section class="panel shadow-theatre">
        <div class="theatre-head">
          <div>
            <span class="eyebrow">LIVE SHADOW FEED · ${escape(level.role)}</span>
            <h2>${escape(level.scenario)}</h2>
          </div>
          <span class="live-pill"><i></i> STEP ${state.stepIndex + 1} / ${level.steps.length}</span>
        </div>

        <div class="shadow-drv-strip" aria-label="Current ticket lifecycle stage">
          ${['New', 'Assigned', 'Open', 'Fixed', 'Retest', 'Closed'].map((st, idx) => `<span class="drv-node ${idx <= stageIdx ? 'reached' : ''} ${st === step.stage ? 'current' : ''}">${st}</span>`).join('')}
        </div>

        <div class="shadow-station-bar">
          <span>${icon('server')} <strong>Station:</strong> ${escape(step.station)}</span>
          <span>${icon('activity')} <strong>Action:</strong> ${escape(step.action)}</span>
        </div>

        <div class="shadow-terminal">
          <div class="shadow-term-head"><span>${escape(level.mentor.toLowerCase().replace(' ', '.'))}@triage-arena:~</span><span>SIMULATED MENTOR SCREEN</span></div>
          <p class="shadow-cmd"><b>$</b> ${escape(step.cmd)}</p>
          <pre>${escape(step.output)}</pre>
        </div>

        <div class="shadow-metrics-row">
          <div><span>ENERGY</span><strong>${escape(step.metrics.energy)}</strong></div>
          <div><span>BUDGET SPENT</span><strong>${escape(step.metrics.budget)}</strong></div>
          <div><span>COST AVOIDED</span><strong>${escape(step.metrics.saved)}</strong></div>
        </div>

        <div class="shadow-timeline">
          ${level.steps.map((s, idx) => `<button class="timeline-dot ${idx === state.stepIndex ? 'active' : idx < state.stepIndex ? 'done' : ''}" data-shadow-step="${idx}"><span>${idx + 1}</span> ${escape(s.stage)}</button>`).join('')}
        </div>
      </section>

      <aside class="shadow-commentary">
        <section class="panel mentor-card">
          <div class="mentor-head">
            <span class="mentor-avatar">${escape(level.mentor.split(' ').map(w => w[0]).join(''))}</span>
            <div><strong>${escape(level.mentor)}</strong><small>${escape(level.focus)}</small></div>
          </div>
          <div class="thought-box">
            <span>WHY I DID THIS</span>
            <p>“${escape(step.thought)}”</p>
          </div>
          <div class="mistake-box">
            <span>COMMON MISTAKE TO AVOID</span>
            <p>${escape(step.mistake)}</p>
          </div>
        </section>

        <section class="panel shadow-check-card">
          <div class="quiz-head"><span class="eyebrow">SHADOW COMPREHENSION CHECK</span><span class="lesson-xp">${mastered.includes(level.id) ? '✓ MASTERED' : '+20 XP'}</span></div>
          <h3>${escape(level.check.question)}</h3>
          <div class="check-options">
            ${level.check.options.map((opt, optIdx) => `<button class="check-opt" data-shadow-check="${level.id}" data-choice="${optIdx}">${escape(opt)}</button>`).join('')}
          </div>
          ${fb ? `<div class="quiz-feedback ${fb.ok ? 'ok' : 'bad'}"><strong>${escape(fb.message)}</strong><p>${escape(fb.explanation)}</p></div>` : ''}
        </section>
      </aside>
    </div>
  </div>`;
}
