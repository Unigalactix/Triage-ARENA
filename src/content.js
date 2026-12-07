export const STAGES = ['New', 'Assigned', 'Open', 'Fixed', 'Retest', 'Closed'];
export const RANKS = [
  { name: 'Junior Triage Analyst', xp: 0, hall: '01', unlock: 'Single-hall operations' },
  { name: 'SRE Triage Engineer', xp: 400, hall: '02', unlock: 'Dual-hall infrastructure' },
  { name: 'Lead Systems Architect', xp: 1000, hall: '03', unlock: 'Multi-tenant cascade failures' },
];

export const CASES = {
  optic: {
    title: 'Packet loss on rack A-03', service: 'Fabric / physical', mode: 'hall', kind: 'hardware',
    severity: 2, priority: 1, sla: 85, component: 'optic', repair: 'clean', rack: 'A-03',
    description: 'Checkout traffic is dropping across one rack. The redundant path is carrying traffic, but latency is climbing.',
    logs: {
      journal: 'leaf-03: eth1/17 link flaps; CRC errors 14,208; service restarts did not help.',
      kernel: 'MCE: no machine-check events. EDAC: 0 uncorrected errors.',
      bmc: 'System health OK. DIMMs, fans, PSUs nominal. Both A/B feeds available.',
      optics: 'eth1/17 Rx -18.4 dBm (low). Peer Tx nominal. Inspection: contaminated LC connector.',
    },
    root: 'Contamination on an optical connector caused attenuation and CRC errors.',
    lesson: 'Use DOM telemetry and connector inspection to isolate the link. Clean, verify, then reseat or replace only if the fault persists. A motherboard swap would not fix a dirty connector.',
  },
  software: {
    title: 'Checkout API returns 500s', service: 'Commerce / application', mode: 'diagnostics', kind: 'code',
    severity: 1, priority: 1, sla: 75, repair: 'rollback', rack: 'A-01',
    description: 'All checkout requests fail after release v2.8. Revenue is impacted in every region.',
    logs: {
      journal: 'checkout.service active; v2.8 deployed 09:02. TypeError: cannot read property total of undefined. Error rate 100%.',
      kernel: 'MCE: none. EDAC: memory healthy. Network interfaces up.',
      bmc: 'No hardware alarms. Power and inlet temperature within limits.',
      optics: 'All uplinks: Rx -2.1 dBm. CRC counters stable at 0.',
    },
    root: 'A missing null guard in v2.8 breaks the checkout request handler.',
    lesson: 'Correlate the failure with the deployment. Roll back to restore service, then ship and retest a permanent code fix. Healthy hardware is not a replacement candidate.',
  },
  config: {
    title: 'Worker fleet cannot authenticate', service: 'Hybrid cloud / identity', mode: 'diagnostics', kind: 'config',
    severity: 2, priority: 2, sla: 95, repair: 'config', rack: 'B-01',
    description: 'A production worker pool rejects every token after an identity configuration change. Queued work has not been lost.',
    logs: {
      journal: 'worker.service: 401 invalid audience. Expected api://jobs-prod, configured api://jobs-staging. Change CHG-204 at 09:10.',
      kernel: 'No MCE or EDAC events. CPU and memory utilization normal.',
      bmc: 'No SEL events. PSU A and B healthy.',
      optics: 'Leaf-spine links healthy; no packet drops.',
    },
    root: 'A staging token audience was applied to the production worker configuration.',
    lesson: 'Separate configuration failures from code defects. Restore the approved audience and verify token acceptance before closing the incident.',
  },
  ram: {
    title: 'Uncorrectable memory on B-02', service: 'Compute / physical', mode: 'hall', kind: 'hardware',
    severity: 2, priority: 2, sla: 100, component: 'ram', repair: 'replace', rack: 'B-02',
    description: 'One drained compute node repeatedly crashes. Workloads have failed over, but spare capacity is reduced.',
    logs: {
      journal: 'node-b02 fenced and drained. Repeated kernel panic on memory access.',
      kernel: 'EDAC MC0: UE on DIMM_B1. MCE: memory read error, uncorrected. Error repeats after maintenance.',
      bmc: 'SEL: uncorrectable ECC DIMM_B1. Maintenance window approved; node powered off and isolated.',
      optics: 'Rx power nominal; CRC 0. Network is not the fault domain.',
    },
    root: 'DIMM_B1 has a persistent uncorrectable memory fault.',
    lesson: 'Correlate EDAC, MCE, and BMC evidence to the same DIMM. In this simulated, isolated maintenance window, follow the staged inspect/clean, reseat, replace process; verify after each step.',
  },
  network: {
    title: 'ECMP fabric running degraded', service: 'Network / leaf-spine', mode: 'network', kind: 'config',
    severity: 2, priority: 2, sla: 95, repair: 'fabric', rack: 'A-02',
    description: 'A failed spine uplink leaves only one usable equal-cost path. Restore redundancy without routing into a black hole.',
    logs: {
      journal: 'leaf-02: BGP spine-b established, but uplink carrier DOWN. ECMP next-hop B still advertised.',
      kernel: 'NIC healthy. No PCIe AER or memory errors.',
      bmc: 'Chassis health normal. No power failures.',
      optics: 'Spine B uplink: loss of signal. Spine A: healthy.',
    },
    root: 'Spine B remains advertised while its physical uplink is down.',
    lesson: 'Withdraw the failed path before repair. Repair and test the uplink, then reintroduce it into ECMP. Two healthy next hops restore resilience.',
  },
  dhcp: {
    title: 'New nodes stuck at PXE boot', service: 'Provisioning / network', mode: 'network', kind: 'config',
    severity: 3, priority: 2, sla: 110, repair: 'boot', rack: 'B-03',
    description: 'Expansion nodes cannot acquire leases. Existing production traffic is unaffected, but today\'s capacity deadline is close.',
    logs: {
      journal: 'PXE-E51: no DHCP offers. Relay configured on VLAN 110; provisioning is VLAN 120. Boot filename empty; resolver unreachable.',
      kernel: 'NIC link up; firmware self-test passed.',
      bmc: 'Boot target network. Both power feeds nominal.',
      optics: 'Provisioning uplink healthy; no loss of signal.',
    },
    root: 'The provisioning chain has a wrong DHCP relay VLAN, missing boot filename, and unreachable DNS resolver.',
    lesson: 'Fix the relay, complete Discover -> Offer -> Request -> Acknowledge, then validate the PXE boot target and DNS. A DHCP lease alone does not guarantee a successful network boot.',
  },
  power: {
    title: 'Rack A-04 lost power feed A', service: 'Facilities / power', mode: 'hall', kind: 'hardware',
    severity: 2, priority: 1, sla: 80, component: 'power', repair: 'power', rack: 'A-04',
    description: 'Feed B is carrying the rack. A second feed failure would take customer workloads offline.',
    logs: {
      journal: 'All hosts reachable. PSU input A lost; PSU B online, load 61%.',
      kernel: 'No host errors. Services still available.',
      bmc: 'SEL: AC lost on PSU_A. PDU-A upstream breaker alarm. PSU_B: input present.',
      optics: 'Network links healthy.',
    },
    root: 'Upstream feed A is unavailable; redundant feed B is preventing an outage.',
    lesson: 'Preserve the surviving feed. Dispatch qualified facilities staff to restore and verify A. Never disconnect the last healthy feed in a live rack.',
  },
  pcie: {
    title: 'Accelerator disappears from PCIe', service: 'Compute / accelerator', mode: 'hall', kind: 'hardware',
    severity: 3, priority: 2, sla: 105, component: 'pcie', repair: 'reseat', rack: 'B-04',
    description: 'An accelerator worker is drained after repeated bus errors. The last maintenance changed this card.',
    logs: {
      journal: 'gpu-worker drained. Device 0000:81:00.0 not found after recent maintenance.',
      kernel: 'PCIe AER: receiver error on slot 4; link training failed. No ECC events.',
      bmc: 'Slot 4 presence intermittent. Approved maintenance: host isolated and powered off.',
      optics: 'All network optics healthy.',
    },
    root: 'The accelerator card was not fully seated after maintenance.',
    lesson: 'Use PCIe AER and slot presence to isolate the card. In the approved, powered-off maintenance simulation, inspect/clean and reseat before considering replacement.',
  },
  duplicate: {
    title: 'Checkout failure reported again', service: 'Service desk / duplicate', mode: 'board', kind: 'duplicate',
    severity: 1, priority: 1, sla: 80, repair: 'duplicate', rack: 'A-01',
    description: 'Support reports the same checkout exception, deployment version, time window, and customer impact as the original checkout incident.',
    logs: {
      journal: 'Signature: checkout v2.8 / TypeError / total undefined. Matches canonical checkout incident in this shift.',
      kernel: 'No independent host-level failure.',
      bmc: 'No hardware alerts.',
      optics: 'Network normal.',
    },
    root: 'This is another report of the existing checkout regression, not an independent defect.',
    lesson: 'Link to the canonical incident and preserve the reporter context. Do not spend a second repair budget or reject a valid duplicate as invalid.',
  },
  invalid: {
    title: '"Outage" on retired staging URL', service: 'Service desk / validation', mode: 'board', kind: 'invalid',
    severity: 4, priority: 3, sla: 110, repair: 'reject', rack: 'B-01',
    description: 'A report claims the staging portal is unavailable. The URL was formally retired; the supported portal is healthy.',
    logs: {
      journal: 'Reproduction: retired staging URL returns documented 410 Gone. Approved change CHG-188. Supported URL returns 200.',
      kernel: 'No errors on supported environment.',
      bmc: 'No hardware alerts.',
      optics: 'No transport errors.',
    },
    root: 'The reported behavior is expected for a retired endpoint, not a product defect.',
    lesson: 'Validate the environment, expected behavior, and reproduction before rejecting a report. Include evidence and the supported URL in the disposition.',
  },
};

export const MATRIX_CARDS = [
  { title: 'Homepage typo on Black Friday', detail: 'Cosmetic only; checkout works. Marketing needs the public campaign corrected immediately.', severity: 4, priority: 1, why: 'Low technical impact can still have high business urgency.' },
  { title: 'Internal export crashes', detail: 'One analyst has a CSV workaround. No deadline or customer traffic is affected.', severity: 3, priority: 3, why: 'A limited functional defect with a workaround is not an urgent production outage.' },
  { title: 'Global checkout is down', detail: 'Every purchase fails. No workaround exists, and revenue is being lost now.', severity: 1, priority: 1, why: 'Widespread service loss and immediate business impact make both ratings critical.' },
  { title: 'Disaster-recovery restore is broken', detail: 'The main service is healthy. A required recovery exercise starts in one hour; no restore workaround exists.', severity: 2, priority: 1, why: 'A major resilience failure can demand immediate attention before a user-facing outage.' },
  { title: 'Settings icon is misaligned', detail: 'A two-pixel cosmetic issue on an internal tool. There is no customer impact or deadline.', severity: 4, priority: 3, why: 'A cosmetic defect with no business deadline is low severity and low priority.' },
  { title: 'Search unavailable in one region', detail: 'A large regional customer segment cannot search. Other regions work; no workaround is available.', severity: 2, priority: 1, why: 'Major partial service loss is S2; active customer impact makes it P1.' },
];

export const GUIDE = [
  ['The triage mindset', 'Observe before changing. Confirm customer impact, establish the timeline, form a hypothesis, and choose the least disruptive test. Severity measures technical impact; priority measures business urgency.'],
  ['The DRV lifecycle', 'New -> Assigned -> Open -> Fixed -> Retest -> Closed. Take ownership, reproduce, investigate, fix, independently verify, then close. Failed retests reopen the defect. Duplicates link to a canonical defect; invalid reports require reproduction evidence.'],
  ['Our rating rubric', 'S1: widespread critical outage. S2: major partial service or resilience failure. S3: limited functional impairment or capacity delay. S4: cosmetic or no product impairment. P1: act now (active impact or imminent business deadline). P2: schedule this shift. P3: planned backlog. Ratings are context-dependent; this game supplies a consistent training rubric.'],
  ['Hardware or software?', 'journalctl and systemctl reveal service and deployment state. MCE and EDAC reveal machine-check and memory evidence. BMC/IPMI SEL provides independent hardware events. Correlate evidence instead of treating any one log as proof. All terminals here are simulated.'],
  ['Clean, reseat, replace', 'Use the least invasive effective step and verify after each step. An optic can recover after cleaning; an unseated card may need reseating; persistent uncorrectable ECC may require replacement. Real maintenance requires site SOPs, ESD controls, qualified staff, workload draining, and approved isolation. Do not treat this game as live repair instructions.'],
  ['Power and cooling', 'Cold aisles face server intakes; hot aisles collect exhaust. Independent A/B feeds tolerate one input loss only when the remaining path has enough capacity. Preserve the surviving feed and engage facilities for electrical work.'],
  ['Leaf-spine and ECMP', 'Each leaf connects to both spines. Equal-cost multipath can spread flows over healthy next hops. Withdraw a failed path, fix and test it, then re-advertise it. A route that is present but unusable creates a black hole.'],
  ['DHCP, PXE, and DNS', 'DORA is Discover -> Offer -> Request -> Acknowledge. A cross-subnet client needs the correct relay/VLAN. PXE also needs reachable boot services and a boot filename. DNS resolves service names after addressing works; test each layer independently.'],
  ['Scoring and promotion', 'Resolve and verify incidents for 70 XP, with 15 more inside SLA. Evidence-led duplicate/invalid dispositions award 45 XP. Each correct matrix card earns 20 XP once per career. At 400 XP unlock Hall 02; at 1,000 XP unlock Hall 03 and cascade shifts. MTTR includes resolved reports; SLA compliance also counts expired and unfinished reports.'],
  ['Shift time and saving', 'One real second equals one simulated minute. A shift lasts 240 minutes; each incident has 12 investigation energy. Inspections cost 1, most repairs cost 2. Escalate an exhausted incident to recover 4 energy at a 10-minute delay. Pausing and backgrounding freeze the simulation. Career and active shift autosave locally; clearing browser storage resets them.'],
];
