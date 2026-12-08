# Triage ARENA

**Your shift. Your infrastructure. Keep the lights on.**

An original, static simulation and puzzle-strategy game about software triage and hyperscale infrastructure reliability. Play an on-call engineer managing application defects, a hybrid cloud, and a physical data hall.

**Play:** https://unigalactix.github.io/Triage-ARENA/

**Reference Notebook:** [Google NotebookLM Study Reference](https://notebook.google.com/notebook/fe2a5b53-3c8c-4d94-8e61-73dffdadfaa9)

Inspired by the learn-by-doing career-simulator idea of [SDE-ARENA](https://github.com/Unigalactix/SDE-ARENA). All implementation, interface artwork, scenarios, and assets here are original; no source or assets were copied.

## The game

- **Whole Data Center Campus (360° Tour) & Walkable Server Hall:** Toggle between the **Whole Data Center Campus** (an 8-zone interactive facility map with High-Voltage Substation, Backup Generators & A/B UPS, Cooling Towers with Blue Cold / Red Warm pipes, 6-Layer Biometric Security Lobby, Main Server Hall, Meet-Me Room OCS/Spines, DC Tech Bay & Drive Shredder, and 24/7 SRE NOC — plus live animated Power/Cooling/Fiber flow toggles) and the walkable isometric **Server Hall Floor** (`WASD` / Arrows / Click + `E`).
- **Defect lifecycle:** Drag tickets through New -> Assigned -> Open -> Fixed -> Retest -> Closed, or use equivalent accessible buttons. Link duplicates to a matching canonical report; reject invalid reports only after collecting evidence. Reopen failed retests.
- **Severity lab:** Timed scenarios teach technical impact versus business urgency. Includes the Black Friday typo and the internal export crash. The field guide defines the game's S1-S4 / P1-P3 rubric.
- **Interactive Diagnostic CLI:** Type real simulated commands (`journalctl`, `dmesg`, `ipmitool sel`, `redfish`, `show optics`, `netbox`, `kubectl get pods`, `tsh ssh`, `diagnose`, `hint`, `explain <term>`, `help`) or click quick diagnostic buttons. Correlate at least two sources before isolating code, configuration, or hardware.
- **Physical Data Center, Opening 12U Cabinet & Animated DC Tech:** Click any alerted rack on the floor to open its 3D perforated mesh cabinet door, inspect **NetBox DCIM** coordinates (`Rack`, `RU`, `Machine`, `Port`), and dispatch an animated, ESD-grounded **Data Center Technician (`DC TECH`)** to walk across the floor and execute CRR (Clean -> Reseat -> Replace) or restore A/B power redundancy.
- **Animated Network Lab:** Watch live packets drop into a Spine B ECMP black hole until you withdraw, repair, and re-advertise the path. Repair DHCP relay VLAN 120, complete DORA in order, and validate PXE and DNS.
- **Plain-English Beginner Mode (`Plain English: ON`):** Designed for complete newcomers with zero IT or data center experience. Adds a visual 5-step progress tracker on every ticket, a **Plain-English Log Decoder** under every raw Linux/BMC command output, everyday analogies for CRR/ECMP/DORA/Power, hover tooltips on KPIs, a **"Explain in plain English"** assistant prompt, and a 60-second **"New to Tech? Start Here"** primer in SRE Academy.
- **Interactive Data Center Architecture Blueprint & Guided SRE Assistant:** Explore a clickable 5-layer hyperscale architecture stack (**L1 Power & Cooling → L2 Physical Racks & Compute → L3 Leaf-Spine ECMP Fabric → L4 Provisioning Control Plane → L5 Cloud Applications**) with everyday analogies, failure modes, and detection guides. Ask the **Live SRE Assistant** any question and click its direct links to jump straight to the matching Architecture Layer, Interactive Lesson, Glossary entry, or live Lab.
- **Onboarding Tutorial & Multi-Level Shadow Mode (`8`):** Launch the 5-step interactive **Onboarding Tour** (+25 XP) that tracks your real actions across your first incident, or enter **Shadow Mode** to watch a **Junior Triage Analyst**, **SRE Triage Engineer**, or **Lead Systems Architect** handle live incidents step-by-step (with Auto-Play, simulated CLI playback, mentor thought bubbles, common mistakes to avoid, and +20 XP Shadow Checks).
- **SRE Academy, Guidance Links & Study Library:** Every incident offers free progressive **Coach Hints** and concept-tagged postmortems. The 5-tab Academy features the **5-Layer DC Architecture Explorer**, a **Guidance & Study Library** (33 curated YouTube video guides across 9 tracks, Scope/Turnup/Command cheat sheets, and speak-out-loud interview Q&As), 10 interactive lessons with `+15 XP` checks, a 12-question Certification Quiz Arena (`+15 XP` each), and a searchable 38-term SRE & Data Center glossary.
- **Realistic 6-Level Career Ladder & Promotion Interviews:** Climb from **L1 Junior Triage Analyst** → **L2 Associate Triage Engineer** (`250 XP · 1 shift`) → **L3 SRE Triage Engineer** (`600 XP · 2 shifts · Hall 02`) → **L4 Senior SRE Triage Engineer** (`1,400 XP · 5 shifts` — extended mid-level tenure!) → **L5 Staff Reliability Engineer** (`2,200 XP · 7 shifts · Hall 03`) → **L6 Lead Systems Architect** (`3,200 XP · 9 shifts`). Promotions never happen automatically: once you meet both XP and completed-shift thresholds, you become eligible for a **Promotion Interview**, explicitly acknowledge the panel invitation, and must pass a 3-question role-appropriate interview (2/3+) to earn the title and unlock larger data halls.
- **Learning feedback:** Evidence-led postmortems explain mistakes and successful fixes. A persistent journal and ten field-guide entries connect each action to the underlying concept.

### Play a shift

1. Select **Start shift**. In Real-Time mode (`1x`), **10 real minutes equal 1 simulated hour** (10 real seconds = 1 simulated minute), making each 4-hour shift (`9:00 AM – 1:00 PM`) last **40 real minutes** so you have realistic time to read Jira tickets and diagnose thoughtfully. Toggle `10x · 4m` anytime for rapid drills.
2. Select an incident, **Take ownership**, then **Begin investigation**.
3. Use **Diagnostics** to inspect two sources and isolate the fault domain.
4. Apply an appropriate workbench, physical, or network mitigation.
5. Move the ticket to **Retest**, **Run verification**, then **Close incident**.
6. Watch the queue and SLAs; practice the Severity lab between repairs. End the shift to see the handover report.

Each incident has **12 investigation energy**. Inspections and diagnosis cost 1, most repairs cost 2, and network operations cost 1. Re-reading collected evidence is free. At 4 energy or less, escalation restores 4 energy but advances every deadline by 10 simulated minutes. More reports arrive during a shift.

Use **Pause** freely. Dialogs, a hidden tab, and a restored session freeze time; background tabs do not accumulate missed time. A restored active shift requires explicit resume.

**Keyboard:** `1`-`7` switches workspaces; `Space` pauses/resumes outside form controls. Racks support `Tab` + `Enter`/`Space`. All drag-and-drop actions have button alternatives. Reduced-motion preferences are respected.

### Metrics and progression

- **MTTR:** Mean simulated minutes from report arrival to successful closure or evidence-led disposition.
- **SLA compliance:** On-time resolved reports divided by reports already resolved or breached; at handover, all arrived unresolved reports count as misses. The SLA boundary is inclusive.
- **Replacement cost avoided:** A training estimate credited for verified resolutions (not audited financial savings). The hardware budget separately records actual simulated replacement spending.
- **Service uptime:** The share of elapsed shift minutes without an unmitigated S1 application outage. This is a simplified service-level training indicator, not a production infrastructure availability SLI.
- Verified closures grant **70 XP**, plus **15 XP** inside SLA. Valid duplicate/invalid dispositions grant **45 XP**. Each new correctly rated scenario grants **20 XP once per career**, so repeating the lab cannot farm promotions.

Ten base incident patterns cover dirty optics, a checkout regression, an identity config mismatch, uncorrectable ECC, a degraded ECMP path, DHCP/PXE/DNS, a lost power feed, an unseated PCIe card, duplicates, and invalid reports. Lead shifts add a simultaneous three-incident cascade.

## Run locally

The site uses native browser ES modules, CSS, and original inline SVG. No backend, account, API key, external font, CDN, or production dependency is required.

```powershell
npm ci
npm start
```

Open http://127.0.0.1:4173. Node.js 22+ is required for the local tooling. GitHub Pages serves the static files directly; no build step or runtime Node.js is needed.

### Verify

```powershell
npm test
npm run test:browser
```

Engine tests use Node's built-in runner. Browser tests use Playwright with the **locally installed Microsoft Edge** (`channel: msedge`), covering the complete optics lifecycle, drag routing, rating timers, RAM CRR, network provisioning, mobile layouts, persistence, and handovers. Install Edge if it is not already available; no Playwright browser download is needed. The test runner starts and stops its own local server.

## GitHub Pages

The [Pages workflow](.github/workflows/pages.yml) runs engine tests and deploys only the static game files after pushes to `main`.

Repository settings: **Settings -> Pages -> Source: GitHub Actions**. The workflow needs `pages: write` and `id-token: write` (declared in the workflow). No secrets are used. Relative asset paths support hosting under `/Triage-ARENA/`.

## Persistence and privacy

Career XP, the active shift, the rating history, and the postmortem journal autosave to this origin's `localStorage` key `triage-arena.career.v1`. No analytics or network calls are made by the game. Saves are local to the browser and device, not synced to GitHub. Corrupt or incompatible saves produce a visible warning and are preserved until the player explicitly resets. Storage failures are surfaced visibly.

## Training, not an operational runbook

All commands, tickets, sites, and hardware actions are fictional simulations. The game never executes shell commands or connects to infrastructure. Real work requires organization-approved runbooks, change control, qualified staff, workload draining, ESD controls, and safe isolation. In particular, never infer electrical or live-hardware maintenance instructions from a game.

## Project layout

- `src/engine.js`: DOM-independent shift simulation, lifecycle guards, repairs, scoring, and save validation.
- `src/content.js`: Incident evidence, lessons, rating scenarios, and progression.
- `src/app.js`: Accessible game interface, original SVG data hall, local saves, and timer orchestration.
- `styles.css`: Responsive command-center UI, including reduced-motion support.
- `tests/`: Engine and Edge gameplay regression tests.

MIT licensed. Created for Unigalactix.
