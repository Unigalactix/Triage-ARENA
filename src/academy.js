import { DC_ARCHITECTURE, GLOSSARY, LESSONS, QUIZZES, RANKS } from './content.js';
import { currentRank, promotionEligibility } from './engine.js';
import { CURRICULUM_MODULES, moduleLearningMarkup } from './modules.js';
import { DIAGNOSTIC_RUNBOOK, HOME_LAB_TIP, INTERVIEW_QA, LINUX_COMMAND_GROUPS, LINUX_LEARNING_ORDER, STUDY_SHEETS, VIDEO_TRACKS } from './study.js';

const escape = text => String(text).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

export function academyMarkup(game, state, icon, button) {
  const { tab, archLayer = 'facilities', studyTrack = 'All', studyQuery = '', cmdQuery = '', glossaryQuery, glossaryCategory, quizFeedback, lessonFeedback } = state;
  const activeLayer = DC_ARCHITECTURE.find(l => l.id === archLayer) || DC_ARCHITECTURE[0];
  const masteredLessons = game.academy?.lessons || [];
  const masteredQuizzes = game.academy?.quizzes || [];
  const categories = ['All', ...new Set(GLOSSARY.map(item => item.category))];
  const filteredGlossary = GLOSSARY.filter(item => {
    const catOk = glossaryCategory === 'All' || item.category === glossaryCategory;
    const q = glossaryQuery.trim().toLowerCase();
    const textOk = !q || item.term.toLowerCase().includes(q) || item.short.toLowerCase().includes(q) || item.detail.toLowerCase().includes(q);
    return catOk && textOk;
  });
  const totalVideos = VIDEO_TRACKS.reduce((sum, t) => sum + t.links.length, 0);
  const filteredTracks = VIDEO_TRACKS
    .filter(t => studyTrack === 'All' || t.id === studyTrack)
    .map(t => ({
      ...t,
      links: t.links.filter(l => {
        const q = studyQuery.trim().toLowerCase();
        return !q || l.title.toLowerCase().includes(q) || l.source.toLowerCase().includes(q) || t.category.toLowerCase().includes(q);
      }),
    }))
    .filter(t => t.links.length > 0);

  const filteredCommandGroups = LINUX_COMMAND_GROUPS
    .map(group => ({
      ...group,
      items: group.items.filter(([cmd, desc]) => {
        const q = cmdQuery.trim().toLowerCase();
        return !q || cmd.toLowerCase().includes(q) || desc.toLowerCase().includes(q) || group.title.toLowerCase().includes(q);
      }),
    }))
    .filter(group => group.items.length > 0);
  const totalCommands = LINUX_COMMAND_GROUPS.reduce((sum, g) => sum + g.items.length, 0);

  const completedModules = CURRICULUM_MODULES.filter(m => game.academy?.modules?.[m.id]?.completed).length;

  return `<div class="academy-shell">
    <div class="academy-header">
      <div class="academy-tabs" role="tablist" aria-label="SRE Academy sections">
        <button role="tab" aria-selected="${tab === 'runbook'}" class="academy-tab ${tab === 'runbook' ? 'active' : ''}" data-academy-tab="runbook">${icon('shield')} Triage Runbook <span class="tab-pill">4 Pillars</span></button>
        <button role="tab" aria-selected="${tab === 'modules'}" class="academy-tab ${tab === 'modules' ? 'active' : ''}" data-academy-tab="modules">${icon('flag')} Module Learning <span class="tab-pill">${completedModules}/${CURRICULUM_MODULES.length}</span></button>
        <button role="tab" aria-selected="${tab === 'commands'}" class="academy-tab ${tab === 'commands' ? 'active' : ''}" data-academy-tab="commands">${icon('terminal')} Linux Commands <span class="tab-pill">${totalCommands}</span></button>
        <button role="tab" aria-selected="${tab === 'architecture'}" class="academy-tab ${tab === 'architecture' ? 'active' : ''}" data-academy-tab="architecture">${icon('server')} DC Architecture <span class="tab-pill">${DC_ARCHITECTURE.length}</span></button>
        <button role="tab" aria-selected="${tab === 'study'}" class="academy-tab ${tab === 'study' ? 'active' : ''}" data-academy-tab="study">${icon('play')} Guidance &amp; Study <span class="tab-pill">${totalVideos}</span></button>
        <button role="tab" aria-selected="${tab === 'lessons'}" class="academy-tab ${tab === 'lessons' ? 'active' : ''}" data-academy-tab="lessons">${icon('book')} Interactive Lessons <span class="tab-pill">${masteredLessons.length}/${LESSONS.length}</span></button>
        <button role="tab" aria-selected="${tab === 'quiz'}" class="academy-tab ${tab === 'quiz' ? 'active' : ''}" data-academy-tab="quiz">${icon('flag')} Certification Quiz <span class="tab-pill">${masteredQuizzes.length}/${QUIZZES.length}</span></button>
        <button role="tab" aria-selected="${tab === 'glossary'}" class="academy-tab ${tab === 'glossary' ? 'active' : ''}" data-academy-tab="glossary">${icon('book')} SRE Glossary <span class="tab-pill">${GLOSSARY.length}</span></button>
      </div>
      <div class="academy-actions">
        <a class="btn secondary" href="https://notebook.google.com/notebook/fe2a5b53-3c8c-4d94-8e61-73dffdadfaa9" target="_blank" rel="noopener noreferrer">${icon('book')} Reference Notebook ↗</a>
        ${button('Postmortem journal ' + icon('arrow'), 'journal', 'btn secondary')}
        ${button('Reset career', 'reset', 'text-btn danger')}
      </div>
    </div>

    ${tab === 'runbook' ? `<div class="academy-body runbook-shell">
      <section class="panel runbook-hero">
        <span class="eyebrow">OFFICIAL DIAGNOSTIC RUNBOOK · WHY ONLY THESE 4 SOURCES?</span>
        <h2>The 4-Pillar Fault Isolation Guide</h2>
        <p>${escape(DIAGNOSTIC_RUNBOOK.whyFour)}</p>
        <div class="callout">${icon('bulb')} <span><strong>Golden Rule (2 Independent Clues):</strong> One log shows a <em>symptom</em>; correlating <strong>2 independent pillars</strong> proves the true fault domain (Code, Configuration, or Physical Hardware) and stops expensive guesswork.</span></div>
      </section>

      <div class="pillars-grid">
        ${DIAGNOSTIC_RUNBOOK.pillars.map(p => `<article class="panel pillar-card" style="border-top: 4px solid ${p.color}">
          <div class="pillar-head">
            <h3>${escape(p.name)}</h3>
            <code>${escape(p.tools)}</code>
          </div>
          <span class="lesson-cat">${escape(p.layer)}</span>
          <p class="pillar-why">${escape(p.why)}</p>
          <div class="pillar-detail"><span>KEY SIGNALS TO LOOK FOR</span><p>${escape(p.clues)}</p></div>
          <div class="pillar-detail use-box"><span>USE FOR THESE TICKETS</span><p>${escape(p.tickets)}</p></div>
        </article>`).join('')}
      </div>

      <section class="panel runbook-matrix-panel">
        <div class="qa-head">
          <div>
            <span class="eyebrow">QUICK-REFERENCE DECISION MATRIX</span>
            <h3>Which Sources to Use for Every Ticket Type</h3>
          </div>
          <button class="btn primary" data-view="diagnostics">${icon('terminal')} Practice in Diagnostics CLI</button>
        </div>
        <div class="runbook-table-wrap">
          <table class="runbook-table">
            <thead>
              <tr>
                <th>Ticket Type</th>
                <th>Best Sources to Check</th>
                <th>Decisive Clue</th>
                <th>Fault Domain</th>
                <th>Runbook Fix</th>
              </tr>
            </thead>
            <tbody>
              ${DIAGNOSTIC_RUNBOOK.matrix.map(row => `<tr>
                <td><strong>${escape(row.ticket)}</strong></td>
                <td><div class="pill-pair">${row.check.map(c => `<span class="src-pill">${escape(c)}</span>`).join('')}</div></td>
                <td>${escape(row.clue)}</td>
                <td><span class="domain-pill">${escape(row.domain)}</span></td>
                <td>${escape(row.action)}</td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </section>
    </div>` : ''}

    ${tab === 'modules' ? moduleLearningMarkup(game, state, icon) : ''}

    ${tab === 'commands' ? `<div class="academy-body cmd-ref-shell">
      <section class="panel runbook-hero">
        <div class="video-controls-top">
          <div>
            <span class="eyebrow">BARE-METAL TURNUP · FAULT ISOLATION · HARDWARE VS. SOFTWARE</span>
            <h2>Linux Commands for the SRE Triage Engineer Role</h2>
            <p>Grouped by what you actually do on shift. Start with groups 01 and 02 — they are used constantly.</p>
          </div>
          <a class="btn secondary" href="./assets/Linux_Commands_SRE_Triage_Role-2_261207_164624.pdf" target="_blank" rel="noopener noreferrer">${icon('book')} Open Printable PDF ↗</a>
        </div>
        <div class="cmd-search-row">
          <label class="sr-only" for="cmd-search">Search Linux SRE commands</label>
          <input id="cmd-search" type="search" placeholder="Search commands (journalctl, tcpdump, ss -tulpn, lldpctl, ethtool, dmidecode, ipmitool, kubectl, jq...)" value="${escape(cmdQuery)}">
        </div>
      </section>

      <div class="cmd-groups-grid">
        ${filteredCommandGroups.length ? filteredCommandGroups.map(group => `<article class="panel cmd-group-card">
          <div class="cmd-group-head">
            <span class="layer-pill">${escape(group.num)}</span>
            <h3>${escape(group.title)}</h3>
            <span class="domain-pill">${escape(group.badge)}</span>
          </div>
          ${group.note ? `<div class="cmd-example"><code>${escape(group.note)}</code></div>` : ''}
          <div class="cmd-list">
            ${group.items.map(([cmd, desc]) => `<div class="cmd-row"><code>${escape(cmd)}</code><span>${escape(desc)}</span></div>`).join('')}
          </div>
        </article>`).join('') : '<div class="panel empty-state"><h3>No matching Linux commands found.</h3><p>Try searching for grep, journalctl, tcpdump, ipmitool, kubectl, openssl, or jq.</p></div>'}
      </div>

      <div class="two-col">
        <section class="panel tool-panel">
          <span class="eyebrow">SUGGESTED LEARNING ORDER</span>
          <h2>Build terminal muscle step by step.</h2>
          <div class="learning-order-list">${LINUX_LEARNING_ORDER.map(step => `<div class="order-step">${escape(step)}</div>`).join('')}</div>
        </section>
        <section class="panel tool-panel">
          <span class="eyebrow">FREE HOME-LAB PRACTICE TIP</span>
          <h2>Practice on real Linux, K8s &amp; OpenBMC.</h2>
          <p>${escape(HOME_LAB_TIP)}</p>
          <div class="button-row">
            <button class="btn primary" data-view="diagnostics">${icon('terminal')} Practice in Triage CLI</button>
            <button class="btn secondary" data-academy-tab="study">${icon('play')} Watch Video Tutorials</button>
          </div>
        </section>
      </div>
    </div>` : ''}

    ${tab === 'architecture' ? `<div class="academy-body arch-grid">
      <section class="panel arch-stack-panel">
        <span class="eyebrow">HYPERSCALE DATA CENTER BLUEPRINT</span>
        <h2>Click any layer to explore how the cloud runs.</h2>
        <p>Every customer click travels from top (Layer 5 Apps) down to physical racks, fiber switches, and utility power (Layer 1). Triage means pinpointing <em>which layer</em> failed!</p>
        <div class="arch-stack" role="list">
          ${[...DC_ARCHITECTURE].reverse().map(layer => `<button class="arch-layer-btn ${layer.id === activeLayer.id ? 'active' : ''}" data-arch-layer="${layer.id}" style="--layer-color:${layer.color}">
            <span class="layer-pill">${escape(layer.layer)}</span>
            <div><strong>${escape(layer.title)}</strong><small>${escape(layer.summary)}</small></div>
            ${icon('arrow')}
          </button>`).join('')}
        </div>
      </section>

      <section class="panel arch-detail-panel">
        <div class="arch-detail-head" style="border-left: 4px solid ${activeLayer.color}">
          <span class="eyebrow">${escape(activeLayer.layer)} · ARCHITECTURE DEEP DIVE</span>
          <h2>${escape(activeLayer.title)}</h2>
          <p>${escape(activeLayer.summary)}</p>
        </div>

        <div class="thought-box">
          <span>EVERYDAY ANALOGY</span>
          <p>${escape(activeLayer.analogy)}</p>
        </div>

        <div class="arch-info-grid">
          <div class="arch-box">
            <span>KEY BUILDING BLOCKS</span>
            <ul>${activeLayer.components.map(c => `<li>${escape(c)}</li>`).join('')}</ul>
          </div>
          <div class="arch-box warn-box">
            <span>WHAT BREAKS AT THIS LAYER</span>
            <p>${escape(activeLayer.breaks)}</p>
            <span class="sub-kicker">HOW TRIAGE DETECTS IT</span>
            <p>${escape(activeLayer.detect)}</p>
          </div>
        </div>

        <div class="button-row">
          <button class="btn primary" data-view="${activeLayer.practiceView}">${icon('play')} ${escape(activeLayer.practiceLabel)}</button>
          <button class="btn secondary" data-open-lesson="${activeLayer.lessonId}">${icon('book')} Open Matching Lesson (+15 XP)</button>
          <button class="btn secondary" data-view="shadow">${icon('flag')} Watch in Shadow Mode</button>
        </div>
      </section>
    </div>` : ''}

    ${tab === 'study' ? `<div class="academy-body study-shell">
      <section class="panel study-hero">
        <div>
          <span class="eyebrow">CURATED GUIDANCE LINKS &amp; INTERVIEW STUDY MATERIAL</span>
          <h2>Video Library, Command Cheat Sheets &amp; Interview Prep</h2>
          <p>Curated video explainers across 9 core tracks plus distilled SRE Triage cheat sheets, speak-out-loud interview scenarios, and downloadable PDF study guides.</p>
          <div class="button-row">
            <a class="btn secondary" href="./assets/Datacenter.pdf" target="_blank" rel="noopener noreferrer">${icon('book')} 10-Module Datacenter Study Guide PDF ↗</a>
            <a class="btn secondary" href="./assets/Data.pdf" target="_blank" rel="noopener noreferrer">${icon('book')} Data Center Architecture PDF ↗</a>
            <a class="btn secondary" href="./assets/SRE%20(1).pdf" target="_blank" rel="noopener noreferrer">${icon('terminal')} SRE Command Cheat Sheet PDF ↗</a>
            <a class="btn secondary" href="./assets/Interview.pdf" target="_blank" rel="noopener noreferrer">${icon('flag')} Interview Prep Guide PDF ↗</a>
            <a class="btn secondary" href="./assets/Linux_Commands_SRE_Triage_Role-2_261207_164624.pdf" target="_blank" rel="noopener noreferrer">${icon('terminal')} Linux Commands for SRE PDF ↗</a>
            <a class="btn secondary" href="./assets/SRE.pdf" target="_blank" rel="noopener noreferrer">${icon('shield')} SRE Triage Role Brief PDF ↗</a>
          </div>
        </div>
      </section>

      <div class="study-sheets-grid">
        ${STUDY_SHEETS.map(sheet => `<article class="panel study-sheet">
          <span class="lesson-cat">${escape(sheet.tag)}</span>
          <h3>${escape(sheet.title)}</h3>
          <ul>${sheet.points.map(p => `<li>${escape(p).replace(/`(.+?)`/g, '<code>$1</code>')}</li>`).join('')}</ul>
        </article>`).join('')}
      </div>

      <section class="panel interview-qa-panel">
        <div class="qa-head">
          <div><span class="eyebrow">PRACTICE SCENARIOS · SPEAK OUT LOUD FIRST</span><h3>SRE Triage &amp; Turnup Interview Q&amp;A</h3></div>
          <small class="muted">Answer out loud before expanding the structured triage walk-through.</small>
        </div>
        <div class="qa-list">
          ${INTERVIEW_QA.map((item, idx) => `<details class="qa-card" ${idx === 0 ? 'open' : ''}>
            <summary><span>Q${idx + 1}</span> <strong>${escape(item.q)}</strong></summary>
            <p>${escape(item.a).replace(/`(.+?)`/g, '<code>$1</code>')}</p>
          </details>`).join('')}
        </div>
      </section>

      <section class="panel video-controls">
        <div class="video-controls-top">
          <div><span class="eyebrow">32 CURATED VIDEO GUIDANCE LINKS</span><h3>Watch by Topic</h3></div>
          <label class="sr-only" for="study-search">Filter guidance videos</label>
          <input id="study-search" type="search" placeholder="Search videos (OSI, Subnetting, VLAN, ARP, BGP, DORA, PXE, Redfish, Kubernetes...)" value="${escape(studyQuery)}">
        </div>
        <div class="glossary-filters">
          <button class="filter-pill ${studyTrack === 'All' ? 'active' : ''}" data-study-track="All">All (${totalVideos})</button>
          ${VIDEO_TRACKS.map(t => `<button class="filter-pill ${studyTrack === t.id ? 'active' : ''}" data-study-track="${t.id}">${escape(t.category)} (${t.links.length})</button>`).join('')}
        </div>
      </section>

      <div class="video-tracks-grid">
        ${filteredTracks.length ? filteredTracks.map(track => `<section class="panel video-track-card">
          <div class="video-track-head"><h3>${escape(track.category)}</h3><span class="count-badge">${track.links.length}</span></div>
          <div class="video-links">
            ${track.links.map(v => `<a class="video-link-row" href="${escape(v.url)}" target="_blank" rel="noopener noreferrer">
              <span class="video-play">${icon('play')}</span>
              <div><strong>${escape(v.title)}</strong><small>${escape(v.source)}</small></div>
              <span class="ext-arrow">↗</span>
            </a>`).join('')}
          </div>
        </section>`).join('') : '<div class="panel empty-state"><h3>No matching videos found.</h3><p>Try clearing the search box or switching back to All topics.</p></div>'}
      </div>
    </div>` : ''}

    ${tab === 'lessons' ? `<div class="academy-body">
      <section class="panel beginner-primer">
        <span class="eyebrow">NEW TO TECH OR DATA CENTERS? START HERE (60-SECOND GUIDE)</span>
        <h2>What does a Triage Engineer actually do?</h2>
        <div class="primer-grid">
          <div class="primer-card"><strong>1. The Data Center (The Building)</strong><p>Imagine a giant library of thousands of stacked computers ("racks") that run websites and apps 24/7. Cold air cools the front; hot air blows out the back.</p></div>
          <div class="primer-card"><strong>2. You: On-Call Triage Engineer (ER Doctor)</strong><p>Like a hospital triage nurse/doctor, when alerts ring you decide which emergency comes first, check clues ("logs") to find the cause, and pick the safest fix.</p></div>
          <div class="primer-card"><strong>3. Software vs. Hardware (Brain vs. Body)</strong><p>Bugs in code or settings are fixed remotely on your computer. Broken cables, RAM sticks, or power cords require dispatching a physical <strong>Data Center Technician</strong> to walk to the rack!</p></div>
          <div class="primer-card"><strong>4. Verify Before Closing (Check the Pulse)</strong><p>You never assume a fix worked — you always retest it before closing the ticket so customers stay happy and the team learns from every incident.</p></div>
        </div>
      </section>
      <div class="lessons-grid">
      <aside class="panel academy-sidebar">
        <span class="eyebrow">LEARNING TRACK</span>
        <h2>Learn by doing.<br>Master the craft.</h2>
        <p>Each interactive lesson includes a real-world command pattern, a common on-call pitfall, and a comprehension check worth <strong>+15 XP</strong>.</p>
        <div class="rank-list">
          ${RANKS.map((rank, index) => {
            const earned = (game.rankIndex || 0) >= index;
            const isNext = (game.rankIndex || 0) + 1 === index;
            const elig = promotionEligibility(game);
            return `<div class="rank-row ${earned ? 'earned' : ''}"><span>${earned ? icon('check') : 'L' + rank.level}</span><div><strong>${rank.name}${isNext && elig.eligible ? ' · INTERVIEW READY' : ''}</strong><small>${rank.xp.toLocaleString()} XP · ${rank.minShifts} shift${rank.minShifts === 1 ? '' : 's'} · ${rank.unlock}</small></div></div>`;
          }).join('')}
        </div>
        ${promotionEligibility(game).eligible ? button(icon('flag') + ` Take L${promotionEligibility(game).next.level} Promotion Interview`, 'open-interview', 'btn primary full-w') : ''}
        <div class="callout">${icon('book')} Companion study material: <a class="ref-link" href="https://notebook.google.com/notebook/fe2a5b53-3c8c-4d94-8e61-73dffdadfaa9" target="_blank" rel="noopener noreferrer">Open Google Notebook Reference ↗</a></div>
        <div class="callout">${icon('shield')} Simulated training environment. Real operations require site SOPs, change control, and qualified personnel.</div>
      </aside>
      <section class="lessons-list">
        ${LESSONS.map((lesson, idx) => {
          const done = masteredLessons.includes(lesson.id);
          const fb = lessonFeedback[lesson.id];
          return `<details id="${lesson.id}" class="panel lesson-card" ${(state.openLessonId ? state.openLessonId === lesson.id : idx === 0) ? 'open' : ''}>
            <summary>
              <span class="lesson-num ${done ? 'done' : ''}">${done ? icon('check') : String(idx + 1).padStart(2, '0')}</span>
              <div><span class="lesson-cat">${escape(lesson.category)}</span><h3>${escape(lesson.title)}</h3></div>
              <span class="lesson-xp">${done ? 'MASTERED' : '+15 XP'}</span>
            </summary>
            <div class="lesson-content">
              <p>${escape(lesson.body)}</p>
              <div class="lesson-meta-grid">
                <div class="lesson-box cmd-box"><span>REAL-WORLD PATTERN</span><code>${escape(lesson.command)}</code></div>
                <div class="lesson-box pitfall-box"><span>COMMON PITFALL</span><p>${escape(lesson.pitfall)}</p></div>
              </div>
              <div class="lesson-check">
                <strong>Check your understanding:</strong>
                <p>${escape(lesson.check.question)}</p>
                <div class="check-options">
                  ${lesson.check.options.map((opt, optIdx) => `<button class="check-opt" data-lesson-check="${lesson.id}" data-choice="${optIdx}">${escape(opt)}</button>`).join('')}
                </div>
                ${fb ? `<div class="quiz-feedback ${fb.ok ? 'ok' : 'bad'}"><strong>${escape(fb.message)}</strong><p>${escape(fb.explanation)}</p></div>` : ''}
              </div>
            </div>
          </details>`;
        }).join('')}
      </section>
      </div>
    </div>` : ''}

    ${tab === 'quiz' ? `<div class="academy-body quiz-grid">
      <div class="quiz-banner panel">
        <div><span class="eyebrow">INTERACTIVE CERTIFICATION ARENA</span><h2>Test your triage instincts.</h2><p>Answer realistic incident questions to earn <strong>+15 XP</strong> per mastered topic and prepare for Lead Systems Architect cascade shifts.</p></div>
        <div class="quiz-score-pill"><strong>${masteredQuizzes.length} / ${QUIZZES.length}</strong><span>MASTERED</span></div>
      </div>
      <div class="quiz-cards">
        ${QUIZZES.map((quiz, idx) => {
          const done = masteredQuizzes.includes(quiz.id);
          const fb = quizFeedback[quiz.id];
          return `<article class="panel quiz-card ${done ? 'mastered' : ''}">
            <div class="quiz-head"><span class="lesson-cat">${escape(quiz.category)}</span><span class="lesson-xp">${done ? '✓ MASTERED' : `Q${idx + 1} · +15 XP`}</span></div>
            <h3>${escape(quiz.question)}</h3>
            <div class="check-options">
              ${quiz.options.map((opt, optIdx) => `<button class="check-opt" data-quiz-answer="${quiz.id}" data-choice="${optIdx}">${escape(opt)}</button>`).join('')}
            </div>
            ${fb ? `<div class="quiz-feedback ${fb.ok ? 'ok' : 'bad'}"><strong>${escape(fb.message)}</strong><p>${escape(fb.explanation)}</p></div>` : ''}
          </article>`;
        }).join('')}
      </div>
    </div>` : ''}

    ${tab === 'glossary' ? `<div class="academy-body glossary-shell">
      <div class="glossary-controls panel">
        <label class="sr-only" for="glossary-search">Search glossary terms</label>
        <input id="glossary-search" type="search" placeholder="Search 24 SRE & data center terms (e.g., MCE, ECMP, DORA, CRR, SLA)..." value="${escape(glossaryQuery)}">
        <div class="glossary-filters">
          ${categories.map(cat => `<button class="filter-pill ${glossaryCategory === cat ? 'active' : ''}" data-glossary-cat="${escape(cat)}">${escape(cat)}</button>`).join('')}
        </div>
      </div>
      <div class="glossary-grid">
        ${filteredGlossary.length ? filteredGlossary.map(item => `<article class="panel glossary-card">
          <div class="glossary-head"><h3>${escape(item.term)}</h3><span class="lesson-cat">${escape(item.category)}</span></div>
          <strong>${escape(item.short)}</strong>
          <p>${escape(item.detail)}</p>
        </article>`).join('') : '<div class="panel empty-state"><h3>No matching terms found.</h3><p>Try searching for MCE, ECMP, DORA, CRR, or switch to All categories.</p></div>'}
      </div>
    </div>` : ''}
  </div>`;
}
