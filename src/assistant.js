import { DC_ARCHITECTURE, GLOSSARY, LESSONS, RANKS } from './content.js';
import { caseFor, currentRank, finished, getHint, metrics, promotionEligibility } from './engine.js';

const escape = text => String(text).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

export const QUICK_QUESTIONS = [
  'Data center architecture?',
  'Explain in plain English',
  'What is my next step?',
  'Which incident first?',
  'Which logs should I check?',
];

export function askAssistant(game, selectedId, currentView, rawQuestion) {
  const q = String(rawQuestion || '').trim();
  const lower = q.toLowerCase();
  const item = game.incidents.find(entry => entry.id === selectedId) || game.incidents.find(entry => !finished(entry));
  const info = item ? caseFor(item) : null;
  const open = game.incidents.filter(entry => !finished(entry));

  // 1. Pre-shift / paused / ended states
  if (game.phase === 'ready' && (!lower || /next|start|begin|do|help|stuck/.test(lower))) {
    return {
      answer: 'Your shift has not started yet! Click **Start shift** in the top HUD to begin your 4-hour watch, or launch the **Onboarding Tour** / **Shadow Mode** first if you want a guided walkthrough.',
      actions: [{ label: 'Start Shift Briefing', action: 'briefing' }, { label: 'Open Shadow Mode', view: 'shadow' }],
    };
  }
  if (game.phase === 'ended' && /next|start|shift|do|help/.test(lower)) {
    return {
      answer: `Shift ${game.shift} is complete! Review your **Shift Report** for MTTR, SLA%, and XP earned, then click **Prepare next shift** to continue climbing the career ladder.`,
      actions: [{ label: 'View Shift Report', action: 'summary' }],
    };
  }

  // 1b. Explain in plain English (zero-jargon beginner explanation!)
  if (/plain english|simple|eli5|beginner|no experience|don't understand|jargon/.test(lower) && item && info) {
    const clueSummary = item.evidence.length
      ? item.evidence.map(key => info.plainLogs?.[key] || info.logs[key]).join(' ')
      : 'You haven\'t checked any clues yet — open Diagnostics and click 2 log buttons to see their plain-English translations!';
    return {
      answer: `**In plain English (${item.id}):** ${info.analogy} **What your clues say so far:** ${clueSummary} **Next easy step:** ${getHint(game, item.id)}`,
      actions: [{ label: 'Open Diagnostics', view: 'diagnostics' }, { label: 'Open 60-Sec Beginner Guide', view: 'guide' }],
    };
  }

  // 1b1. Why only these 4 diagnostic logs / Triage Runbook guide!
  if (/why.*4|four.*log|which.*source|which.*ticket|runbook|guide ?book|4 pillars|service logs.*kernel|bmc.*optics/.test(lower)) {
    return {
      answer: 'We use **4 orthogonal diagnostic sources** so every outage can be split cleanly across boundaries: **1. Service logs (`journalctl`)** = software/config/daemons, **2. Kernel (`dmesg` MCE/EDAC/PCIe)** = OS-to-silicon faults, **3. BMC SEL (`ipmitool`/Redfish)** = independent out-of-band power & hardware truth, and **4. Link telemetry (`DOM/CRC`)** = physical fiber optics. Correlating any **2 independent sources** proves the root cause!',
      actions: [
        { label: 'Open 4-Pillar Triage Runbook', material: { tab: 'runbook' } },
        { label: 'Practice in Diagnostics CLI', view: 'diagnostics' },
      ],
    };
  }

  // 1b1b. Linux commands reference lookup!
  if (/linux command|command cheat|tcpdump|ss -tulpn|lldpctl|chronyc|timedatectl|ethtool|dmidecode|lspci|smartctl|nvme|tmux|screen|lsof|vmstat|iostat|jq|yq|home lab|openbmc/.test(lower)) {
    return {
      answer: 'Open the **Linux Commands** tab in Field Guide for all **10 shift-grouped command kits** (`grep`, `journalctl`, `dmesg -T`, `tsh`, `tcpdump`, `ss -tulpn`, `lldpctl`, `ethtool -m`, `openssl`, `ipmitool`, `Redfish`, `dmidecode`, `kubectl`, `kea-leases4.csv`, `jq/yq`), plus the 6-step learning order and free home-lab tips!',
      actions: [
        { label: 'Open Linux Commands Reference', material: { tab: 'commands' } },
        { label: 'Practice in Diagnostics CLI', view: 'diagnostics' },
      ],
    };
  }

  // 1b1c. Whole Data Center Campus 360° Tour!
  if (/campus|360|tour|substation|cooling tower|chiller|generator|shredder|meet-me|mantrap|whole data center|inside a data center/.test(lower)) {
    return {
      answer: 'Explore the **Whole Data Center Campus (360° Tour)** right inside Triage ARENA! Inspect all **8 real-world hyperscale facility zones** — High-Voltage Substation, Backup Generators & A/B UPS, Cooling Towers (Blue Cold / Red Warm pipes), 6-Layer Security Lobby, Main Server Hall, Meet-Me Room (OCS/Spines), DC Tech Bay & Drive Shredder, and the 24/7 SRE NOC Bridge.',
      actions: [
        { label: 'Open Whole Data Center Campus', action: 'open-campus' },
        { label: 'Open 5-Layer DC Architecture', material: { tab: 'architecture', archLayer: 'facilities' } },
      ],
    };
  }

  // 1b1d. 10-Module Learning Curriculum & Assignments!
  if (/module|assignment|curriculum|study plan|track completion|use method|golden signals|all-reduce|xid 79|getent|nvidia-smi/.test(lower)) {
    return {
      answer: 'Open **Module Learning** in Field Guide to track all **10 structured modules** from the 89-page Datacenter Study Guide — complete with 30 interactive study checklist tasks, 10 graded practical assignments, +25 XP per completed module, and a direct link to the full PDF!',
      actions: [
        { label: 'Open 10-Module Curriculum', material: { tab: 'modules' } },
        { label: 'Open Whole Campus 360° Tour', action: 'open-campus' },
      ],
    };
  }

  // 1b2. Video guidance, interview prep, cheat sheets & networking/Linux/K8s fundamentals!
  if (/video|youtube|watch|study|cheat sheet|interview|osi|subnet|cidr|arp|tcp|mtu|cloud-init|crashloop|oomkilled|imagepull|giaddr|df -h|disk full/.test(lower)) {
    const track =
      /osi|subnet|cidr|arp|tcp|mtu|vlan|bgp/.test(lower) ? 'net-foundations'
        : /dhcp|dora|giaddr|relay/.test(lower) ? 'dhcp'
          : /dns|ntp|cert|mtls|openssl/.test(lower) ? 'dns-ntp-certs'
            : /pxe|ipxe|uefi|bios|cloud-init|subiquity/.test(lower) ? 'netboot'
              : /ipmi|oob|bmc|redfish|ecc|memory|ram/.test(lower) ? 'hw-oob'
                : /linux|systemctl|journalctl|df -h|disk/.test(lower) ? 'linux'
                  : /k8s|kube|pod|crashloop|oomkilled|imagepull/.test(lower) ? 'kubernetes'
                    : /sre|sli|slo|sla|postmortem|devops|incident/.test(lower) ? 'sre-ops'
                      : /architect|data center|cool|power|spine|leaf/.test(lower) ? 'dc-arch'
                        : 'All';
    const quickFact =
      /osi/.test(lower) ? 'Use the OSI model bottom-up: L1 cable/optic -> L2 VLAN/ARP -> L3 subnet/gateway/BGP -> L4 TCP timeout (blocked/down) vs refused (port closed) -> L5–7 DNS/mTLS/app.'
        : /subnet|cidr/.test(lower) ? 'Quick IPv4 CIDR sizes: `/24 = 256` (254 hosts), `/25 = 128`, `/26 = 64`, `/27 = 32`, `/28 = 16`, `/30 = 4`. Private ranges: `10/8`, `172.16/12`, `192.168/16`.'
          : /crashloop|oomkilled|imagepull/.test(lower) ? 'K8s pod states (`kubectl -n <ns>`): `CrashLoopBackOff` (starts & crashes), `Pending` (scheduling/resources), `ImagePullBackOff` (image/auth), `OOMKilled` (memory limit exceeded).'
            : /mtu/.test(lower) ? 'An MTU mismatch causes small requests (like pings/handshakes) to succeed while large data transfers hang or stall.'
              : /giaddr/.test(lower) ? 'The ToR switch DHCP relay stamps its own gateway IP (`giaddr`) onto the forwarded Discover packet so Kea knows which rack subnet/scope to assign an IP from.'
                : 'Open **Guidance & Study** for 32 curated YouTube video explainers across 9 tracks, distilled SRE command cheat sheets, and speak-out-loud interview practice Q&As!';
    return {
      answer: `${quickFact}`,
      actions: [
        { label: track === 'All' ? 'Open Guidance & Study Library' : 'Watch Matching Video Track', material: { tab: 'study', studyTrack: track } },
        { label: 'Explore 5-Layer DC Architecture', material: { tab: 'architecture', archLayer: 'facilities' } },
      ],
    };
  }

  // 1c. Data Center Architecture, AI/TPU Superpod Turnup & targeted study-material guidance!
  if (/architect|how does a data center|layers|stack|blueprint|power|cooling|aisle|pdu|psu|leaf|spine|ecmp|bgp|dora|dhcp|kea|pxe|ipxe|subiquity|vlan|dns|coredns|mtls|ntp|cert|rack|optic|ocs|ici|cable dance|dimm|ecc|pcie|bmc|ipmi|redfish|crr|netbox|dcim|foundry|tray|teleport|tsh|kubectl|kubernetes|temporal|coc|certificate of completion|15|escalat|runbook|interview/.test(lower)) {
    const termMatch = GLOSSARY.find(entry => lower.includes(entry.term.toLowerCase().split(' ')[0]) || lower.includes(entry.short.toLowerCase()));
    const pickLayer =
      /power|cool|aisle|pdu|psu|ups|generator|facilit/.test(lower) ? 'facilities'
        : /leaf|spine|ecmp|bgp|black hole|routing|fabric/.test(lower) ? 'network'
          : /dora|dhcp|kea|pxe|ipxe|subiquity|vlan|dns|coredns|mtls|ntp|cert|provision|boot|coc|certificate/.test(lower) ? 'control'
            : /rack|optic|ocs|ici|cable dance|dimm|ram|ecc|pcie|bmc|ipmi|redfish|crr|netbox|dcim|foundry|tray|hardware|server/.test(lower) ? 'physical'
              : /teleport|tsh|kubectl|kubernetes|temporal|15|escalat|runbook|interview|app|cloud|api|rollback|config|auth|drv|ticket/.test(lower) ? 'apps'
                : null;
    if (pickLayer) {
      const layer = DC_ARCHITECTURE.find(l => l.id === pickLayer);
      const lessonOverride = /tsh|teleport|kubectl|kubernetes|temporal|15|escalat|runbook|interview/.test(lower) ? 'lesson-k8s-temporal'
        : /kea|ipxe|subiquity|coredns|mtls|ntp|redfish|coc|certificate/.test(lower) ? 'lesson-turnup'
          : layer.lessonId;
      const termPrefix = termMatch ? `**${termMatch.term} (${termMatch.short}):** ${termMatch.detail} ` : '';
      return {
        answer: `${termPrefix}**Architecture (${layer.layer} — ${layer.title}):** ${layer.summary} **Analogy:** ${layer.analogy}`,
        actions: [
          { label: `Open ${layer.layer} Blueprint`, material: { tab: 'architecture', archLayer: layer.id } },
          { label: 'Study Matching Lesson (+15 XP)', material: { tab: 'lessons', lessonId: lessonOverride } },
          { label: 'Watch Guidance Videos', material: { tab: 'study', studyTrack: layer.id === 'facilities' ? 'dc-arch' : layer.id === 'physical' ? 'hw-oob' : layer.id === 'network' ? 'net-foundations' : layer.id === 'control' ? 'dhcp' : 'sre-ops' } },
          { label: layer.practiceLabel, view: layer.practiceView },
        ],
      };
    }
    return {
      answer: 'A hyperscale data center is built in **5 connected layers**: **L1 Power & Cooling** → **L2 Physical Racks & Compute** → **L3 Leaf-Spine ECMP Network** → **L4 Provisioning Control Plane (DHCP/PXE/DNS)** → **L5 Cloud Applications**. Click below to explore the interactive 5-layer blueprint!',
      actions: [
        { label: 'Open DC Architecture Explorer', material: { tab: 'architecture', archLayer: 'facilities' } },
        { label: '60-Sec Beginner Guide', material: { tab: 'lessons', lessonId: 'lesson-triage' } },
        { label: 'Watch Shadow Mode', view: 'shadow' },
      ],
    };
  }

  // 2. Which incident to prioritize first?
  if (/which (incident|alert|ticket)|first|priorit|order|urgent|sla|queue|most important/.test(lower)) {
    if (!open.length) {
      return {
        answer: 'Your queue is completely clear! Practice in the **Severity Lab**, earn XP in **SRE Academy**, or end your shift for handover.',
        actions: [{ label: 'Severity Lab', view: 'matrix' }, { label: 'SRE Academy', view: 'guide' }],
      };
    }
    const ranked = [...open].sort((a, b) => {
      const ia = caseFor(a), ib = caseFor(b);
      if (ia.severity !== ib.severity) return ia.severity - ib.severity;
      if (ia.priority !== ib.priority) return ia.priority - ib.priority;
      return (ia.sla - (game.tick - a.at)) - (ib.sla - (game.tick - b.at));
    });
    const top = ranked[0];
    const topInfo = caseFor(top);
    const left = Math.max(0, topInfo.sla - (game.tick - top.at));
    return {
      answer: `Prioritize **${top.id} (${topInfo.title})** first — it is **S${topInfo.severity} / P${topInfo.priority}** with **${left} min** left on its SLA.${topInfo.severity === 1 ? ' Because it is an S1 critical outage, every unmitigated minute reduces your simulated Service Uptime!' : ''}`,
      actions: [{ label: `Investigate ${top.id}`, incident: top.id }],
    };
  }

  // 3. Rank progression / XP / Shifts / Promotion Interview
  if (/\b(rank|level|xp|promot|hall|unlock|score|shift)\b/.test(lower)) {
    const rank = currentRank(game);
    const elig = promotionEligibility(game);
    if (!elig.next) {
      return {
        answer: `You have reached the top rank: **${rank.name}** (${game.xp} XP · ${game.completedShifts} shifts) with full **Hall 03** 16-rack cascade access!`,
        actions: [{ label: 'Watch Shadow Mode', view: 'shadow' }],
      };
    }
    if (elig.eligible) {
      return {
        answer: `You are **ELIGIBLE** for the **${elig.next.name} (L${elig.next.level}) Promotion Interview**! Acknowledge the panel invitation and pass 2/3 real-world triage questions to earn your promotion.`,
        actions: [{ label: `Take ${elig.next.name} Interview`, action: 'open-interview' }],
      };
    }
    return {
      answer: `You are **L${rank.level} ${rank.name}** (${game.xp} XP · ${game.completedShifts} completed shifts). To unlock the **${elig.next.name} (L${elig.next.level}) Promotion Interview**, you need **${elig.xpNeeded} more XP** and **${elig.shiftsNeeded} more completed shift(s)** (requires ${elig.next.xp} XP & ${elig.next.minShifts} shifts).`,
      actions: [{ label: 'Shadow Mode (+20 XP)', view: 'shadow' }, { label: 'SRE Academy (+15 XP)', view: 'guide' }],
    };
  }

  // 4. Recent mistake / postmortem explanation
  if (/wrong|fail|mistake|why did|postmortem|debrief|error/.test(lower) && game.debriefs.length) {
    const latest = game.debriefs[0];
    return {
      answer: `Latest debrief (**${latest.incident} — ${latest.title}**): ${latest.explanation}${latest.workflow ? ` Optimal workflow: ${latest.workflow}` : ''}`,
      actions: [{ label: 'Open Postmortem Journal', action: 'journal' }],
    };
  }

  // 5. Explain current concept or any glossary/lesson term
  if (/explain|what is|define|concept|meaning|glossary|learn/.test(lower)) {
    if (/this|current|incident|concept/.test(lower) && info) {
      return {
        answer: `**${info.id || item.id} teaches: ${info.concept}.** ${info.lesson}`,
        actions: [{ label: 'Open SRE Academy', view: 'guide' }, { label: 'Shadow Mode', view: 'shadow' }],
      };
    }
    const termMatch = GLOSSARY.find(entry => lower.includes(entry.term.toLowerCase().split(' ')[0]) || lower.includes(entry.short.toLowerCase()));
    if (termMatch) {
      return {
        answer: `**${termMatch.term} (${termMatch.short})** [${termMatch.category}]: ${termMatch.detail}`,
        actions: [{ label: `View "${termMatch.term}" in Glossary`, material: { tab: 'glossary', glossaryQuery: termMatch.term } }],
      };
    }
    const lessonMatch = LESSONS.find(l => lower.includes(l.category.toLowerCase()) || lower.includes(l.title.toLowerCase().split(' ')[0]));
    if (lessonMatch) {
      return {
        answer: `**${lessonMatch.title}**: ${lessonMatch.body} Real-world pattern: \`${lessonMatch.command}\`.`,
        actions: [{ label: `Open Lesson: ${lessonMatch.title}`, material: { tab: 'lessons', lessonId: lessonMatch.id } }],
      };
    }
  }

  // 6. Logs / CLI commands for current incident
  if (/log|cli|command|terminal|inspect|evidence|check/.test(lower) && item && info) {
    const allLogs = [
      ['journal', '`journalctl` (Service logs)'],
      ['kernel', '`dmesg` (MCE/EDAC/PCIe)'],
      ['bmc', '`ipmitool sel` (BMC hardware log)'],
      ['optics', '`show optics` (DOM dBm / CRC)'],
    ];
    const remaining = allLogs.filter(([k]) => !item.evidence.includes(k)).map(([, label]) => label);
    return {
      answer: item.evidence.length >= 2
        ? `You already collected ${item.evidence.length} logs for **${item.id}** (${item.evidence.join(', ')}). Next, commit to a fault domain (**Code**, **Configuration**, or **Physical hardware**) in Diagnostics!`
        : `For **${item.id}** (${info.title}), you have ${item.evidence.length}/2 required logs. Try running: ${remaining.slice(0, 2).join(' and ')} in the Diagnostics CLI.`,
      actions: [{ label: 'Open Diagnostics CLI', view: 'diagnostics' }, { label: 'Open 4-Pillar Triage Runbook', material: { tab: 'runbook' } }],
    };
  }

  // 7. Energy / escalation help
  if (/energy|escalat|out of energy|tired/.test(lower) && item) {
    return {
      answer: `**${item.id}** has **${item.energy}/12** investigation energy. Inspections and diagnosis cost 1; repairs cost 2. Once energy drops to **4 or less**, click **Escalate** to bring in a specialist (+4 energy at a 10-minute SLA cost).`,
      actions: [],
    };
  }

  // 8. Default: Live state-aware Next Step coaching for the active incident!
  if (item && info) {
    const hint = getHint(game, item.id);
    const actions = [];
    if (item.stage === 'Open' && !item.diagnosis && !['duplicate', 'invalid'].includes(info.kind)) actions.push({ label: 'Open Diagnostics CLI', view: 'diagnostics' });
    else if (item.stage === 'Open' && item.diagnosis && info.mode === 'hall') actions.push({ label: 'Open Data Center & CRR', view: 'hall' });
    else if (item.stage === 'Open' && item.diagnosis && info.mode === 'network') actions.push({ label: 'Open Network Lab', view: 'network' });
    else if (['duplicate', 'invalid'].includes(info.kind)) actions.push({ label: 'Open DRV Board', view: 'board' });
    if (currentView !== 'shadow') actions.push({ label: 'Watch Shadow Mode', view: 'shadow' });
    return {
      answer: `**Live Next Step (${item.id} · ${item.stage} · ${item.energy}/12 energy):** ${hint}`,
      actions,
    };
  }

  const m = metrics(game);
  return {
    answer: `Shift ${game.shift} is at ${m.sla}% SLA compliance and ${m.uptime}% uptime. Ask me **"What is my next step?"**, **"Which incident first?"**, **"Which logs should I check?"**, or **"Explain ECMP / MCE / CRR / DORA"**.`,
    actions: [{ label: 'Open Shadow Mode', view: 'shadow' }, { label: 'Open SRE Academy', view: 'guide' }],
  };
}

function formatAnswer(text) {
  return escape(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`(.+?)`/g, '<code>$1</code>');
}

export function assistantMarkup(state, icon) {
  if (!state.open) {
    return `<button class="assistant-fab" data-action="assistant-toggle" aria-label="Open Live SRE Assistant">
      ${icon('bulb')}
      <span>Ask SRE Assistant</span>
      <span class="fab-dot"></span>
    </button>`;
  }
  return `<section class="assistant-panel" role="region" aria-label="Live SRE Triage Assistant">
    <div class="assistant-head">
      <div>
        <span class="eyebrow"><span class="tiny-dot"></span> LIVE TRIAGE ASSISTANT</span>
        <h3>Ask about next steps</h3>
      </div>
      <button class="icon-btn" data-action="assistant-toggle" aria-label="Close Live SRE Assistant">${icon('close')}</button>
    </div>

    <div class="assistant-messages" id="assistant-scroll">
      ${state.messages.map(msg => `<div class="chat-msg ${msg.role}">
        <p>${formatAnswer(msg.text)}</p>
        ${msg.actions?.length ? `<div class="chat-actions">${msg.actions.map(act =>
          act.material ? `<button class="chat-act-btn" data-material='${escape(JSON.stringify(act.material))}'>${escape(act.label)} →</button>`
            : act.view ? `<button class="chat-act-btn" data-view="${act.view}">${escape(act.label)} →</button>`
              : act.incident ? `<button class="chat-act-btn" data-incident="${act.incident}">${escape(act.label)} →</button>`
                : `<button class="chat-act-btn" data-action="${act.action}">${escape(act.label)} →</button>`
        ).join('')}</div>` : ''}
      </div>`).join('')}
    </div>

    <div class="assistant-chips">
      ${QUICK_QUESTIONS.map(q => `<button type="button" class="assistant-chip" data-assistant-q="${escape(q)}">${escape(q)}</button>`).join('')}
    </div>

    <form id="assistant-form" class="assistant-form" autocomplete="off">
      <label class="sr-only" for="assistant-input">Ask the live SRE assistant a question</label>
      <input id="assistant-input" type="text" placeholder="Ask: What is my next step? Explain ECMP?">
      <button type="submit" class="btn primary">Ask</button>
    </form>
  </section>`;
}
