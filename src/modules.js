const escape = text => String(text).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

export const CURRICULUM_MODULES = [
  {
    id: 'm1', num: 1, title: 'Datacenter and Networking Foundations',
    topics: 'Topics 0–7', duration: '~2 hrs', category: 'Foundations',
    goal: 'Explain how data gets from one machine to another, and debug a connectivity problem one layer at a time.',
    summary: 'Covers datacenter power (A/B feeds) & hot/cold cooling, bottom-up OSI vs. TCP/IP debugging, IPv4 CIDR subnet math, VLANs/ARP (`ip neigh`, `arping`), routing tables, TCP handshake flags (`[S]`, `[S.]`, `[R]`), and MTU mismatches.',
    tasks: [
      'Trace A/B power feeds & cold/hot aisle thermal flow in the Whole Campus 360° Tour.',
      'Practice IPv4 subnet sizes (`/24 = 256`, `/26 = 64`, `/28 = 16`, `/30 = 4`) and private ranges.',
      'Distinguish TCP timeout (dropped/down) vs. instant connection refused (`[R]` reset).',
    ],
    assignment: {
      prompt: 'Assignment 1: In `tcpdump`, a client sends `[S]` (SYN) to port 443 and immediately receives `[R]` (RST). What does this prove?',
      options: [
        'The server is reachable at Layer 1–3 and answered, but nothing is listening on port 443',
        'A firewall silently dropped the packet at Layer 2',
        'The server lost both Feed A and Feed B power',
      ],
      answer: 0,
      explanation: 'An instant TCP Reset (`[R]`) proves network reachability to the host; a silent timeout points to a firewall drop or dead host.',
      labView: 'overview', labLabel: 'Explore Whole Campus & OSI Flow',
    },
  },
  {
    id: 'm2', num: 2, title: 'Datacenter Networks and DHCP',
    topics: 'Topics 8–15', duration: '~2 hrs', category: 'Networking',
    goal: 'Picture how a datacenter network is wired, and trace how a new machine gets its address.',
    summary: 'Covers Top-of-Rack switches, Leaf-Spine oversubscription, BGP (TCP 179 & hold timers), independent Data vs. Management networks, Yellow SMF vs. Aqua MMF fiber, DHCP DORA & `giaddr` relay, lease renewal (T1/T2), and `tcpdump port 67 or 68`.',
    tasks: [
      'Explain why a live BMC + dead data IP isolates the fault to the data NIC, cable, ToR port, VLAN, or OS.',
      'Trace the full DHCP round-trip including switch relay stamping `giaddr` so Kea picks the right subnet.',
      'Match single-mode (yellow) vs. multimode (aqua) fiber to the right transceiver optics.',
    ],
    assignment: {
      prompt: 'Assignment 2: A whole new rack gets `PXE-E51: no DHCP offers`. You check Kea logs and see ZERO packets from any MAC in that rack. Where is the fault?',
      options: [
        'Path/network side: check ToR switch port, VLAN tagging, or DHCP relay (`ip helper-address`)',
        'The server hard drives are full',
        'A single DIMM failed ECC on one server',
      ],
      answer: 0,
      explanation: 'Splitting DHCP in half: MAC never seen at Kea = path/VLAN/relay issue; MAC seen with no offer = Kea pool/subnet/reservation config.',
      labView: 'network', labLabel: 'Practice in Network Lab',
    },
  },
  {
    id: 'm3', num: 3, title: 'Names, Time and Trust',
    topics: 'Topics 16–18', duration: '~1.5 hrs', category: 'Core Services',
    goal: 'Diagnose the three quiet dependencies behind many outages: name resolution, clocks, and certificates.',
    summary: 'Covers CoreDNS/BIND lookup order, `dig` vs. `getent hosts` (`/etc/hosts`), A/PTR/CNAME records, NTP strata (0–3) & clock skew, PKI CA chains, PEM/DER/PFX formats, mTLS two-way handshake, and `openssl s_client` / `x509`.',
    tasks: [
      'Compare `dig node1` (queries DNS directly) vs. `getent hosts node1` (what applications actually see including `/etc/hosts`).',
      'Check NTP strata and explain why clock skew immediately breaks Kerberos and mTLS certificates.',
      'Run `openssl x509 -noout -text` and `openssl s_client -showcerts` to inspect certificate chains & expiry.',
    ],
    assignment: {
      prompt: 'Assignment 3: `dig app.internal` returns the new IP `10.10.2.50`, yet the local app still tries to connect to old IP `10.10.2.10`. Which command shows what the app actually resolves?',
      options: [
        'getent hosts app.internal (checks /etc/hosts and nsswitch.conf, which dig ignores)',
        'ipmitool chassis status',
        'lsblk -f',
      ],
      answer: 0,
      explanation: '`dig` queries DNS servers directly and bypasses `/etc/hosts`; `getent hosts` uses the OS resolver just like real applications.',
      labView: 'diagnostics', labLabel: 'Inspect CoreDNS & Config in CLI',
    },
  },
  {
    id: 'm4', num: 4, title: 'Building Servers (Bare-Metal Imaging)',
    topics: 'Topics 19–23', duration: '~2 hrs', category: 'Turnup',
    goal: 'Walk a new server from first power-on to ready for work, and say which step failed from the evidence.',
    summary: 'Covers the end-to-end provisioning sequence, BIOS vs. UEFI boot modes, iPXE chainloading (TFTP → HTTP), Ubuntu Subiquity `#cloud-config` autoinstall YAML, bootstrapping the first seed racks in a brand-new site, and diagnosing workflow timeouts.',
    tasks: [
      'Name the last step that passed and first step that failed across Power -> UEFI -> iPXE -> Autoinstall -> First Boot.',
      'Explain why iPXE chainloading makes two DHCP requests and how the DHCP server distinguishes them.',
      'Trace a Temporal `RunAutoinstall` timeout back to the server serial console and `/var/log/installer/`.',
    ],
    assignment: {
      prompt: 'Assignment 4: An automated build workflow reports "RunAutoinstall timed out". What does that message tell you?',
      options: [
        'Which provisioning stage stalled — you still must check the server console or installer logs to learn WHY',
        'That the server motherboard must be replaced immediately',
        'That BGP port 179 is blocked on Spine A',
      ],
      answer: 0,
      explanation: 'A workflow timeout pins down the failing stage; root cause always lives in the machine console, installer logs, or waited-on service.',
      labView: 'network', labLabel: 'Walk PXE & Boot Chain Puzzle',
    },
  },
  {
    id: 'm5', num: 5, title: 'Hardware and Out-of-Band Management',
    topics: 'Topics 24–27', duration: '~2 hrs', category: 'Hardware',
    goal: 'Tell a hardware fault from a software one, and hand off a repair with the evidence someone else needs.',
    summary: 'Covers front-to-back server airflow, comparing with a healthy neighbor, `ethtool` speed/duplex degradation (1 Gb on a 25 Gb NIC!), `nvme`/`mdadm`, transit reseating, `ipmitool -I lanplus`, BMC clock/full SEL gotchas, Redfish, and unambiguous Smart Hands tickets.',
    tasks: [
      'Practice comparing a sick host against a healthy neighbor rackmate to prove hardware defects cleanly.',
      'Inspect `ipmitool sel` / Redfish and remember to verify BMC clock & SEL capacity.',
      'Author a 100% actionable dispatch ticket: Site, Hall, Rack, RU, Server/Serial, exact Slot/Port, evidence & CRR action.',
    ],
    assignment: {
      prompt: 'Assignment 5: A 25 GbE NIC negotiates at only 1 Gb/s in `ethtool eth0` right after shipping & rack build. What is the most common physical cause and first action?',
      options: [
        'Loose/dirty cable or transceiver from transit — inspect/clean and reseat the optic/cable (CRR) before replacing the NIC',
        'Rewrite the application in Python',
        'Flush the CoreDNS cache',
      ],
      answer: 0,
      explanation: 'Shipping vibration frequently loosens cables, optics, DIMMs, and cards; Clean & Reseat resolves a high percentage of new-build faults.',
      labView: 'hall', labLabel: 'Open 12U Cabinet & DC Tech Dispatch',
    },
  },
  {
    id: 'm6', num: 6, title: 'Linux Troubleshooting',
    topics: 'Topics 28–29', duration: '~1.5 hrs', category: 'Linux',
    goal: 'Find out why a host or service is unhealthy from the command line.',
    summary: 'Covers the six questions to ask a sick machine (CPU, memory, disk, network, processes, logs), interpreting `uptime` load averages against `nproc`, log pipelines (`grep -E`, `awk`, `sort | uniq -c`), systemd unit dependencies, and previous-boot forensics (`journalctl -b -1`).',
    tasks: [
      'Compare `uptime` 1/5/15-min load averages against `nproc` (CPU core count) to judge saturation.',
      'Use `journalctl -b -1` and `journalctl -k -b -1 -p err` to inspect logs from right before an unexpected crash/reboot.',
      'Practice `df -h` (100% full `/` or `/var`) and `systemctl list-units --failed`.',
    ],
    assignment: {
      prompt: 'Assignment 6: A compute node unexpectedly rebooted 5 minutes ago and is now back online. Which command shows kernel errors from the PREVIOUS boot that caused the crash?',
      options: [
        'journalctl -k -b -1 -p err',
        'systemctl start reboot.service',
        'ping -c 4 localhost',
      ],
      answer: 0,
      explanation: '`-b -1` reads the previous boot from the persistent journal, `-k` filters kernel messages, and `-p err` focuses on errors.',
      labView: 'diagnostics', labLabel: 'Practice in Diagnostics CLI',
    },
  },
  {
    id: 'm7', num: 7, title: 'Platforms and Automation',
    topics: 'Topics 30–33', duration: '~2 hrs', category: 'Platforms',
    goal: 'Understand systems that keep things in a desired state, and debug them when they cannot.',
    summary: 'Covers Kubernetes control plane (API server, etcd, scheduler, controllers), checking context & namespace first (`kubectl -n`), pod events (`CrashLoopBackOff`, `Pending`, `ImagePullBackOff`), Temporal workflow states (Failed / Timed Out / Stuck in Running), safe Bash (`set -uo pipefail`, `$?`), and `jq`.',
    tasks: [
      'Always verify your Kubernetes context and `-n <namespace>` before running `kubectl` diagnostics.',
      'Explain why a Temporal workflow stuck in `Running` often means no worker is polling that task queue.',
      'Use `set -uo pipefail`, `$?`, `&&`, and `jq` to safely parse JSON from Redfish or cluster APIs.',
    ],
    assignment: {
      prompt: 'Assignment 7: A Temporal turnup workflow has been stuck in "Running" with zero progress for 20 minutes, and no activity error was thrown. What is a common cause?',
      options: [
        'No Temporal worker pod is healthy/polling that task queue — inspect worker pods with `kubectl get pods -n <ns>`',
        'The server\'s hard drive was shredded',
        'The cooling tower water is too cold',
      ],
      answer: 0,
      explanation: 'When tasks sit unpicked in `Running`, check worker pod health (`CrashLoopBackOff` / scaled to 0) before re-triggering.',
      labView: 'guide', labLabel: 'Open Linux & K8s Command Kit',
    },
  },
  {
    id: 'm8', num: 8, title: 'Operations and the Debugging Method',
    topics: 'Topics 34, 36, 37', duration: '~2 hrs', category: 'Operations',
    goal: 'Run a structured investigation from alert to fix, and communicate it clearly.',
    summary: 'Covers the USE method (Utilization, Saturation, Errors), Four Golden Signals (Latency, Traffic, Errors, Saturation), SLIs/SLOs/Error Budgets, structured Scope → Phase → Layer triage, citing runbooks in Jira, and clean 15–30 minute escalations.',
    tasks: [
      'Apply the USE method (Utilization, Saturation, Errors) to CPU, memory, disk, and network bottlenecks.',
      'Distinguish SLIs (measured experience), SLOs (internal target), and SLAs (external commitment).',
      'Write a clean escalation handoff: what you checked, what you ruled out, what you suspect, plus logs & serials.',
    ],
    assignment: {
      prompt: 'Assignment 8: You are past the 15-minute escalation window on an undocumented outage. What makes your escalation to the Rotation Lead or vendor high quality?',
      options: [
        'Include scope, exact commands & logs checked, what you already ruled out, current hypothesis, and ticket/serial links',
        'Just message "help, it is broken" with no logs',
        'Keep trying unverified destructive commands for another hour',
      ],
      answer: 0,
      explanation: 'Structured escalations eliminate duplicate investigation and save hours when handing off to L3 or hardware vendors.',
      labView: 'board', labLabel: 'Practice DRV Workflow on Board',
    },
  },
  {
    id: 'm9', num: 9, title: 'Specialized AI Infrastructure (Optional)',
    topics: 'Topic 35', duration: '~1 hr', category: 'AI / TPU Pods', optional: true,
    goal: 'See how the fundamentals apply to large accelerator (GPU / TPU) clusters and superpods.',
    summary: 'Covers AI racks with dual networks (front-end data/imaging + back-end ICI/OCS or NVLink/InfiniBand/RoCE), why collective `all-reduce` training makes one slow link bottleneck the whole pod, liquid cooling alerts, and GPU diagnostics (`nvidia-smi`, `dcgmi`, `dmesg | grep -i xid` Xid 79, `ibstat`).',
    tasks: [
      'Explain why "mostly working" is not enough in AI pods: `all-reduce` waits on the slowest chip or optical link.',
      'Distinguish front-end network (DHCP/DNS/imaging/monitoring) from back-end accelerator fabric (ICI/OCS or InfiniBand/NVLink).',
      'Recognize GPU diagnostic tools: `nvidia-smi`, `dcgmi diag`, `ibstat`, and kernel `Xid 79` ("GPU fallen off the bus").',
    ],
    assignment: {
      prompt: 'Assignment 9: Why can a single degraded optical link in an AI superpod slow down an entire multi-rack training job?',
      options: [
        'Distributed training relies on synchronized collective ops (like all-reduce) where every accelerator waits for the slowest link',
        'Because GPUs cannot run Linux',
        'Because AI racks do not use Top-of-Rack switches',
      ],
      answer: 0,
      explanation: 'Collective synchronization turns a single flaky optic or slow chip into a pod-wide bottleneck, which is why qualification tests every link.',
      labView: 'overview', labLabel: 'Inspect OCS & AI Pod in Campus Tour',
    },
  },
  {
    id: 'm10', num: 10, title: 'Practice, Mock Scenarios & Interview Stories',
    topics: 'Scenarios + Q&A + Stories', duration: '2+ sessions', category: 'Interview Prep',
    goal: 'Apply everything under realistic questions and time pressure, and sharpen your 2-minute career stories.',
    summary: 'Covers timed pair-triage scenarios (rack no IP, `PXE-E51`, hot server with 0 RPM fan vs. row inlet temp), naming the decisive first check out loud, structuring 4 career stories, handling skill gaps honestly, and the interview-day checklist.',
    tasks: [
      'Walk through "Hot server": distinguish single-server fan at 0 RPM (hardware) vs. whole-row high inlet temp (facilities cooling).',
      'Prepare 4 two-minute stories (symptom -> layer -> command that proved it -> fix -> prevention).',
      'Practice Shadow Mode across all 3 levels and pass at least one Promotion Interview Panel!',
    ],
    assignment: {
      prompt: 'Assignment 10: Several servers in the SAME row suddenly report high inlet temperatures at once, while their internal fans are spinning at 100%. What is your diagnosis?',
      options: [
        'Facilities cooling / cold-aisle problem (scope = entire row) — escalate to Facilities immediately',
        'Every server in the row had a simultaneous code bug',
        'Replace the RAM in server 1',
      ],
      answer: 0,
      explanation: 'Row-wide inlet temperature spikes point to shared cold-aisle cooling / CRAH plant, not individual server hardware.',
      labView: 'shadow', labLabel: 'Run All-Level Shadow Mode',
    },
  },
];

export function moduleLearningMarkup(game, state, icon) {
  const progress = game.academy?.modules || {};
  const filter = state.moduleFilter || 'All';
  const feedbackMap = state.moduleFeedback || {};
  const completedCount = CURRICULUM_MODULES.filter(m => progress[m.id]?.completed).length;
  const totalTasks = CURRICULUM_MODULES.reduce((sum, m) => sum + m.tasks.length, 0);
  const doneTasks = CURRICULUM_MODULES.reduce((sum, m) => sum + (progress[m.id]?.tasks?.length || 0), 0);
  const passedAssignments = CURRICULUM_MODULES.filter(m => progress[m.id]?.assignmentPassed).length;
  const pct = Math.round((completedCount / CURRICULUM_MODULES.length) * 100);

  const visible = CURRICULUM_MODULES.filter(m => {
    const done = !!progress[m.id]?.completed;
    if (filter === 'Completed') return done;
    if (filter === 'In Progress') return !done;
    return true;
  });

  return `<div class="academy-body modules-shell">
    <section class="panel modules-hero">
      <div class="modules-hero-top">
        <div>
          <span class="eyebrow">10-MODULE STRUCTURED CURRICULUM · DATACENTER INFRASTRUCTURE FUNDAMENTALS</span>
          <h2>Module Learning &amp; Assignments Tracker</h2>
          <p>Work through all 10 modules from the 89-page Datacenter Study Guide. Check off study tasks, pass each module's graded assignment, and earn <strong>+25 XP</strong> per completed module!</p>
        </div>
        <a class="btn secondary" href="./assets/Datacenter.pdf" target="_blank" rel="noopener noreferrer">${icon('book')} Open Full 89-Page Study PDF ↗</a>
      </div>

      <div class="modules-stats-bar">
        <div class="mod-stat"><span>MODULES COMPLETED</span><strong>${completedCount} / ${CURRICULUM_MODULES.length}</strong></div>
        <div class="mod-stat"><span>STUDY TASKS CHECKED</span><strong>${doneTasks} / ${totalTasks}</strong></div>
        <div class="mod-stat"><span>ASSIGNMENTS PASSED</span><strong>${passedAssignments} / ${CURRICULUM_MODULES.length}</strong></div>
        <div class="mod-progress-wrap">
          <div class="mod-progress-head"><span>OVERALL MASTERY</span><strong>${pct}%</strong></div>
          <div class="progress"><span style="width:${pct}%"></span></div>
        </div>
      </div>

      <div class="glossary-filters">
        ${['All', 'In Progress', 'Completed'].map(f => `<button class="filter-pill ${filter === f ? 'active' : ''}" data-module-filter="${f}">${f}</button>`).join('')}
      </div>
    </section>

    <div class="modules-list">
      ${visible.length ? visible.map(mod => {
        const mp = progress[mod.id] || { tasks: [], assignmentPassed: false, completed: false };
        const fb = feedbackMap[mod.id];
        const taskDone = mp.tasks?.length || 0;
        const allTasksDone = taskDone >= mod.tasks.length;
        return `<details class="panel module-card ${mp.completed ? 'completed' : ''}" ${mod.num === 1 && filter === 'All' ? 'open' : ''}>
          <summary>
            <span class="lesson-num ${mp.completed ? 'done' : ''}">${mp.completed ? icon('check') : 'M' + mod.num}</span>
            <div class="mod-sum-main">
              <span class="lesson-cat">${escape(mod.category)} · ${escape(mod.topics)} · ${escape(mod.duration)}${mod.optional ? ' · OPTIONAL' : ''}</span>
              <h3>Module ${mod.num}: ${escape(mod.title)}</h3>
            </div>
            <div class="mod-sum-badges">
              <span class="tab-pill">${taskDone}/${mod.tasks.length} tasks</span>
              <span class="lesson-xp">${mp.completed ? '✓ COMPLETED' : mp.assignmentPassed ? 'ASSIGNMENT ✓' : '+25 XP'}</span>
            </div>
          </summary>

          <div class="module-body">
            <div class="mod-goal-box"><strong>Module Goal:</strong> ${escape(mod.goal)}</div>
            <p class="mod-summary">${escape(mod.summary).replace(/`(.+?)`/g, '<code>$1</code>')}</p>

            <div class="mod-two-col">
              <div class="mod-tasks-box">
                <span class="eyebrow">STUDY CHECKLIST (${taskDone}/${mod.tasks.length})</span>
                <div class="mod-checklist">
                  ${mod.tasks.map((task, idx) => {
                    const checked = mp.tasks?.includes(idx);
                    return `<label class="mod-task-row ${checked ? 'checked' : ''}">
                      <input type="checkbox" data-module-task="${mod.id}" data-task-idx="${idx}" ${checked ? 'checked' : ''}>
                      <span>${escape(task).replace(/`(.+?)`/g, '<code>$1</code>')}</span>
                    </label>`;
                  }).join('')}
                </div>
                <div class="button-row">
                  <button class="btn secondary" data-view="${mod.assignment.labView}">${icon('play')} ${escape(mod.assignment.labLabel)}</button>
                </div>
              </div>

              <div class="mod-assign-box">
                <div class="quiz-head">
                  <span class="eyebrow">GRADED MODULE ASSIGNMENT</span>
                  <span class="lesson-xp">${mp.assignmentPassed ? '✓ PASSED' : 'REQUIRED'}</span>
                </div>
                <p class="assign-prompt">${escape(mod.assignment.prompt).replace(/`(.+?)`/g, '<code>$1</code>')}</p>
                <div class="check-options">
                  ${mod.assignment.options.map((opt, oi) => `<button class="check-opt" data-module-assign="${mod.id}" data-choice="${oi}">${escape(opt)}</button>`).join('')}
                </div>
                ${fb ? `<div class="quiz-feedback ${fb.ok ? 'ok' : 'bad'}"><strong>${escape(fb.message)}</strong><p>${escape(fb.explanation)}</p></div>` : ''}
                <div class="mod-complete-bar">
                  ${mp.completed
                    ? `<span class="success-text">${icon('check')} Module ${mod.num} Completed (+25 XP awarded)</span>`
                    : `<button class="btn primary" data-module-complete="${mod.id}" ${!mp.assignmentPassed ? 'disabled' : ''}>${mp.assignmentPassed ? (allTasksDone ? 'Complete Module (+25 XP)' : 'Complete Module (+25 XP)') : 'Pass Assignment Above to Complete'}</button>`}
                </div>
              </div>
            </div>
          </div>
        </details>`;
      }).join('') : '<div class="panel empty-state"><h3>No modules in this filter yet.</h3><p>Switch back to All to continue working through the 10-module curriculum.</p></div>'}
    </div>
  </div>`;
}
