import { test, expect } from '@playwright/test';

async function start(page) {
  await page.getByRole('button', { name: 'Start shift', exact: true }).click();
  await page.getByRole('button', { name: "Let's take the watch" }).click();
}
async function own(page) {
  await page.getByRole('button', { name: 'Take ownership', exact: true }).click();
  await page.getByRole('button', { name: 'Begin investigation', exact: true }).click();
}
async function isolate(page, kind) {
  await page.getByRole('button', { name: /Service logs systemctl/ }).click();
  await page.getByRole('button', { name: /BMC event log/ }).click();
  await page.getByRole('button', { name: kind, exact: false }).click();
}

test.beforeEach(async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
});

test('mission control renders without errors and all seven workspaces work', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await expect(page.getByRole('heading', { name: 'Keep the lights on.' })).toBeVisible();
  await expect(page.locator('.queue-row')).toHaveCount(3);
  await page.screenshot({ path: 'test-results/mission-control-desktop.png', fullPage: true });
  for (const name of ['Defect lifecycle', 'Severity lab', 'Diagnostics', 'Data center', 'Network lab', 'Field guide', 'Mission control']) {
    await page.getByRole('button', { name, exact: false }).first().click();
    await expect(page.locator('h1')).toBeVisible();
    if (['Defect lifecycle', 'Diagnostics', 'Data center', 'Network lab'].includes(name)) {
      await page.screenshot({ path: `test-results/${name.replaceAll(' ', '-').toLowerCase()}.png`, fullPage: true });
    }
  }
  expect(errors).toEqual([]);
});

test('optics incident can be diagnosed, repaired, retested, closed, and restored from save', async ({ page }) => {
  await start(page);
  await page.locator('.queue-row[data-incident="INC-1001"]').click();
  await own(page);
  await isolate(page, 'Physical hardware');
  await expect(page.locator('.domain-card.chosen')).toContainText('Physical hardware');
  await page.getByRole('button', { name: 'Dispatch physical technician' }).click();
  await page.getByRole('button', { name: /Clean \/ inspect/ }).click();
  await page.clock.runFor(1050);
  await expect(page.locator('.tech-dispatch-bar')).toContainText('Rack A-03');
  await expect(page.locator('#tech-avatar')).toBeVisible();
  await expect(page.locator('.cabinet-stage.door-open')).toBeVisible();
  await expect(page.locator('.closeup-tech.fixing')).toBeVisible();
  await page.screenshot({ path: 'test-results/dc-tech-fixing.png', fullPage: true });
  await expect(page.locator('.status-tag').first()).toHaveText('Fixed');
  await page.getByRole('button', { name: 'Move to Retest', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Close incident' })).toBeDisabled();
  await page.getByRole('button', { name: 'Run verification', exact: true }).click();
  await page.getByRole('button', { name: 'Close incident', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('Contamination on an optical connector');
  await page.getByRole('button', { name: 'Back to the shift' }).click();
  await expect(page.locator('.career-top')).toContainText('85 XP');
  await expect(page.locator('[data-stat="avoided"]')).toHaveText('$1,800');
  await page.reload();
  await expect(page.locator('.career-top')).toContainText('85 XP');
  await expect(page.getByText('Shift paused. Your clock', { exact: false })).toBeVisible();
  await expect(page.locator('.status-tag').first()).toHaveText('Closed');
});

test('invalid drag shortcut explains the lifecycle and accessible buttons advance it', async ({ page }) => {
  await start(page);
  await page.getByRole('button', { name: /Defect lifecycle/ }).click();
  const ticket = page.locator('[data-ticket="INC-1001"]');
  await ticket.dragTo(page.locator('[data-stage="Closed"]'));
  await expect(page.getByRole('dialog')).toContainText('Follow the lifecycle');
  await page.getByRole('button', { name: 'Back to the shift' }).click();
  await ticket.dragTo(page.locator('[data-stage="Assigned"]'));
  await expect(page.locator('[data-stage="Assigned"] [data-ticket="INC-1001"]')).toBeVisible();
  await page.getByRole('button', { name: 'Begin investigation', exact: true }).click();
  await expect(page.locator('[data-stage="Open"] [data-ticket="INC-1001"]')).toBeVisible();
});

test('rating form survives arrivals, explains S4/P1, and times out on the next round', async ({ page }) => {
  await start(page);
  await page.getByRole('button', { name: /Severity lab/ }).click();
  await page.getByRole('button', { name: 'Start a round' }).click();
  await page.locator('input[name="severity"][value="4"]').check();
  await page.clock.runFor(20000);
  await expect(page.locator('input[name="severity"][value="4"]')).toBeChecked();
  await page.locator('input[name="priority"][value="1"]').check();
  await page.getByRole('button', { name: 'Lock in ratings' }).click();
  await expect(page.getByRole('dialog')).toContainText('Correct: S4 / P1 +20 XP');
  await page.getByRole('button', { name: 'Back to the shift' }).click();
  await page.getByRole('button', { name: 'Next scenario' }).click();
  await page.clock.runFor(25000);
  await expect(page.getByRole('dialog')).toContainText('Time expired');
  await expect(page.locator('.career-top')).toContainText('20 XP');
});

test('hardware selection persists across multi-step CRR repairs', async ({ page }) => {
  await start(page);
  await page.getByRole('button', { name: '1x · 40m' }).click();
  await page.clock.runFor(20000);
  await page.getByRole('button', { name: /Diagnostics/ }).click();
  await page.locator('#incident-picker').selectOption('INC-1004');
  await own(page);
  await isolate(page, 'Physical hardware');
  await page.getByRole('button', { name: 'Dispatch physical technician' }).click();
  await expect(page.locator('#component')).toHaveValue('ram');
  for (const name of [/Clean \/ inspect/, /^02 Reseat/, /^03 Replace/]) {
    await page.getByRole('button', { name }).click();
    await expect(page.locator('#component')).toHaveValue('ram');
  }
  await expect(page.locator('.status-tag').first()).toHaveText('Fixed');
  await expect(page.locator('.budget-meter')).toContainText('$450 spent');
});

test('network provisioning can be completed through the live UI', async ({ page }) => {
  await start(page);
  await page.getByRole('button', { name: '1x · 40m' }).click();
  await page.clock.runFor(60000);
  await page.getByRole('button', { name: /Diagnostics/ }).click();
  await page.locator('#incident-picker').selectOption('INC-1006');
  await own(page);
  await isolate(page, 'Configuration A setting');
  await page.getByRole('button', { name: 'Investigate network path' }).click();
  for (const name of [/Correct DHCP relay/, /^Discover$/, /^Offer$/, /^Request$/, /^Acknowledge$/, /Set PXE boot filename/, /Restore DNS resolver/, /Run end-to-end boot probe/]) {
    await page.getByRole('button', { name }).click();
  }
  await expect(page.locator('.status-tag').first()).toHaveText('Fixed');
  await page.getByRole('button', { name: 'Move to Retest', exact: true }).click();
  await page.getByRole('button', { name: 'Run verification', exact: true }).click();
  await page.getByRole('button', { name: 'Close incident', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('provisioning chain');
});

test('mobile layouts fit and navigation remains accessible', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: 'test-results/mission-control-mobile.png', fullPage: true });
  for (const view of ['Mission control', 'Defect lifecycle', 'Severity lab', 'Diagnostics', 'Data center', 'Network lab', 'Field guide']) {
    const nav = page.getByRole('button', { name: view, exact: false }).first();
    await nav.scrollIntoViewIfNeeded();
    await nav.click();
    const widths = await page.evaluate(() => ({ content: document.documentElement.scrollWidth, viewport: innerWidth }));
    expect(widths.content, `overflow in ${view}`).toBeLessThanOrEqual(widths.viewport);
  }
});

test('corrupt local saves warn visibly instead of silently overwriting progress', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('triage-arena.career.v1', '{broken'));
  await page.reload();
  await expect(page.getByRole('alert')).toContainText('could not be loaded');
  await page.getByRole('button', { name: 'Start shift', exact: true }).click();
  await page.getByRole('button', { name: "Let's take the watch" }).click();
  expect(await page.evaluate(() => localStorage.getItem('triage-arena.career.v1'))).toBe('{broken');
});

test('ending and preparing a shift is persistent and resets only shift-local metrics', async ({ page }) => {
  await start(page);
  await page.getByRole('button', { name: 'End shift', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'End shift', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('Shift 1 handed over.');
  await page.getByRole('button', { name: 'Prepare next shift' }).click();
  await expect(page.locator('.page-heading')).toContainText('SHIFT 02');
  await page.reload();
  await expect(page.locator('.page-heading')).toContainText('SHIFT 02');
  await expect(page.getByRole('button', { name: 'Start shift', exact: true })).toBeVisible();
});

test('promoted careers render larger halls and isolate simultaneous cross-tenant incidents', async ({ page }) => {
  await page.evaluate(async () => {
    const { newGame, command } = await import('/src/engine.js');
    const promoted = newGame();
    promoted.xp = 2400;
    promoted.rankIndex = 4; // Staff Reliability Engineer (Hall 03)
    promoted.completedShifts = 7;
    command(promoted, null, 'start');
    command(promoted, null, 'end');
    command(promoted, null, 'next');
    localStorage.setItem('test-promoted-save', JSON.stringify(promoted));
  });
  const saved = await page.evaluate(() => localStorage.getItem('test-promoted-save'));
  await page.addInitScript(value => localStorage.setItem('triage-arena.career.v1', value), saved);
  await page.reload();
  await expect(page.locator('[data-rack]')).toHaveCount(16);
  await start(page);
  await page.getByRole('button', { name: '1x · 40m' }).click();
  await page.clock.runFor(125000);
  await page.getByRole('button', { name: /Data center/ }).click();
  await page.locator('#incident-picker').selectOption('INC-1012');
  await expect(page.locator('.tenant-label')).toHaveText('Atlas compute / B-08');
  await page.getByRole('button', { name: /Active Investigation/ }).click();
  await expect(page.locator('.incident-context h2')).toHaveText('Rack B-08 lost power feed A');
  await page.getByRole('button', { name: /Hide Ticket/ }).click();
  await expect(page.locator('.selected-rack')).toHaveAttribute('data-rack', 'B-08');
});

test('full-screen desktop stage fits viewport, CLI runs commands, cutaway selects modules, and Academy awards XP', async ({ page }) => {
  const dims = await page.evaluate(() => ({
    scrollH: document.documentElement.scrollHeight,
    innerH: window.innerHeight,
    scrollW: document.documentElement.scrollWidth,
    innerW: window.innerWidth,
  }));
  expect(dims.scrollH).toBeLessThanOrEqual(dims.innerH);
  expect(dims.scrollW).toBeLessThanOrEqual(dims.innerW);

  await start(page);
  await page.locator('.queue-row[data-incident="INC-1001"]').click();
  await own(page);
  await page.locator('#cli-input').fill('journalctl');
  await page.locator('#cli-input').press('Enter');
  await page.locator('#cli-input').fill('show optics');
  await page.locator('#cli-input').press('Enter');
  await expect(page.locator('.plain-log-box').first()).toContainText('Plain-English Decoder');
  await page.screenshot({ path: 'test-results/beginner-diagnostics.png', fullPage: true });
  await page.locator('#cli-input').fill('diagnose hardware');
  await page.locator('#cli-input').press('Enter');
  await expect(page.locator('.domain-card.chosen')).toContainText('Physical hardware');

  await page.getByRole('button', { name: 'Dispatch physical technician' }).click();
  await page.locator('[data-pick-comp="pcie"]').click();
  await expect(page.locator('#component')).toHaveValue('pcie');
  await page.locator('[data-pick-comp="optic"]').click();
  await expect(page.locator('#component')).toHaveValue('optic');

  await page.getByRole('button', { name: /Field guide/ }).click();
  await page.getByRole('tab', { name: /Certification Quiz/ }).click();
  await page.locator('[data-quiz-answer="q1"][data-choice="1"]').click();
  await expect(page.locator('.career-top')).toContainText('15 XP');
  await page.getByRole('tab', { name: /SRE Glossary/ }).click();
  await page.locator('#glossary-search').fill('ECMP');
  await expect(page.locator('.glossary-card')).toHaveCount(1);
  await page.screenshot({ path: 'test-results/academy-glossary.png', fullPage: true });
});

test('onboarding tutorial guides players and Shadow Mode demonstrates all 3 triage engineer levels', async ({ page }) => {
  await page.getByRole('button', { name: /Onboarding Tour/ }).click();
  await expect(page.locator('.onboarding-banner')).toContainText('Step 1 of 5');
  await page.screenshot({ path: 'test-results/onboarding-banner.png', fullPage: true });
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Next →' }).click();
  await page.getByRole('button', { name: 'Finish (+25 XP)' }).click();
  await expect(page.locator('.career-top')).toContainText('25 XP');

  await page.getByRole('button', { name: /Shadow mode/i }).first().click();
  await expect(page.locator('.shadow-theatre')).toContainText('INC-1001: Packet loss on rack A-03');
  await page.screenshot({ path: 'test-results/shadow-mode.png', fullPage: true });
  await page.getByRole('button', { name: 'Next →' }).click();
  await expect(page.locator('.shadow-theatre')).toContainText('STEP 2 / 5');
  await page.locator('[data-shadow-level="level2"]').click();
  await expect(page.locator('.shadow-theatre')).toContainText('ECMP fabric degraded');
  await page.locator('[data-shadow-level="level3"]').click();
  await expect(page.locator('.shadow-theatre')).toContainText('Multi-Tenant Cascade');
  await page.locator('[data-shadow-check="level3"][data-choice="0"]').click();
  await expect(page.locator('.career-top')).toContainText('45 XP');
});

test('live SRE assistant answers live next-step questions and glossary lookups', async ({ page }) => {
  await start(page);
  await page.getByRole('button', { name: 'Open Live SRE Assistant' }).click();
  await page.locator('[data-assistant-q="Which incident first?"]').click();
  await expect(page.locator('.assistant-messages')).toContainText('INC-1002');
  await page.locator('#assistant-input').fill('Explain DORA');
  await page.locator('#assistant-input').press('Enter');
  await expect(page.locator('.assistant-messages')).toContainText('Discover, Offer, Request, Acknowledge');
  await page.locator('.chat-act-btn', { hasText: 'Open Layer 4 Blueprint' }).click();
  await expect(page.locator('.arch-detail-panel')).toContainText('Provisioning & Control Plane');
  await page.screenshot({ path: 'test-results/dc-architecture.png', fullPage: true });
});

test('real-time pacing runs 10 real minutes per simulated hour (40-minute shift) with real-time Jira tickets', async ({ page }) => {
  await start(page);
  await expect(page.locator('[data-clock]')).toHaveText('9:00 AM');
  await expect(page.locator('[data-shift-left]')).toHaveText('40m real');
  await page.clock.runFor(600000);
  await expect(page.locator('[data-clock]')).toHaveText('10:00 AM');
  await expect(page.locator('[data-shift-left]')).toHaveText('30m real');
  await page.locator('.queue-row[data-incident="INC-1001"]').click();
  await expect(page.locator('.jira-tag')).toHaveText('TURNUP-4101');
  await page.getByRole('button', { name: /Active Investigation/ }).click();
  await expect(page.locator('.ticket-brief')).toContainText('RB-OPT-104');
  await page.screenshot({ path: 'test-results/realtime-ticket-hud.png', fullPage: true });
  await page.getByRole('button', { name: /Hide Ticket/ }).click();
  await page.getByRole('button', { name: /Network lab/ }).click();
  await page.evaluate(() => { const el = document.querySelector('.ws-body'); if (el) el.scrollTop = 120; });
  const beforeScroll = await page.evaluate(() => document.querySelector('.ws-body')?.scrollTop || 0);
  await page.getByRole('button', { name: '1. Withdraw B' }).click();
  const afterScroll = await page.evaluate(() => document.querySelector('.ws-body')?.scrollTop || 0);
  expect(afterScroll).toBe(beforeScroll);
  await page.screenshot({ path: 'test-results/network-lab-pill.png', fullPage: true });
  await page.getByRole('button', { name: /Field guide/ }).click();
  await expect(page.locator('.pillar-card')).toHaveCount(4);
  await expect(page.locator('.runbook-table tbody tr')).toHaveCount(10);
  await page.screenshot({ path: 'test-results/triage-runbook.png', fullPage: true });
  await page.getByRole('tab', { name: /Linux Commands/ }).click();
  await expect(page.locator('.cmd-group-card')).toHaveCount(10);
  await page.screenshot({ path: 'test-results/linux-commands.png', fullPage: true });
  await page.locator('#cmd-search').fill('tcpdump');
  await expect(page.locator('.cmd-row')).toHaveCount(1);
  await page.getByRole('tab', { name: /Guidance & Study/ }).click();
  await expect(page.locator('.video-link-row')).toHaveCount(33);
  await page.locator('#study-search').fill('Redfish');
  await expect(page.locator('.video-link-row')).toHaveCount(1);
  await page.screenshot({ path: 'test-results/guidance-study.png', fullPage: true });
});

test('realistic promotion flow requires eligibility, candidate acknowledgment, and passing the interview panel', async ({ page }) => {
  await page.evaluate(async () => {
    const { newGame } = await import('/src/engine.js');
    const ready = newGame();
    ready.xp = 300;
    ready.completedShifts = 1;
    localStorage.setItem('test-interview-save', JSON.stringify(ready));
  });
  const saved = await page.evaluate(() => localStorage.getItem('test-interview-save'));
  await page.addInitScript(value => localStorage.setItem('triage-arena.career.v1', value), saved);
  await page.reload();
  await expect(page.locator('.career-pill.eligible')).toContainText('INTERVIEW READY!');
  await page.locator('.career-pill.eligible').click();
  await expect(page.getByRole('dialog')).toContainText('Promotion Interview Invitation');
  await page.getByRole('button', { name: /I Acknowledge & Begin Interview/ }).click();
  await expect(page.locator('#interview-form')).toBeVisible();
  await page.screenshot({ path: 'test-results/promotion-interview.png', fullPage: true });
  await page.locator('input[name="iq0"][value="0"]').check();
  await page.locator('input[name="iq1"][value="1"]').check();
  await page.locator('input[name="iq2"][value="1"]').check();
  await page.getByRole('button', { name: /Submit Interview Panel/ }).click();
  await expect(page.getByRole('dialog')).toContainText('Promoted to L2 Associate Triage Engineer!');
  await page.getByRole('button', { name: /Continue as Associate Triage Engineer/ }).click();
  await expect(page.locator('.career-top')).toContainText('L2 Associate Triage Engineer');
});

test('whole data center campus 360 view explores substation, cooling towers, power flows, and steps into server hall', async ({ page }) => {
  await page.getByRole('button', { name: /Whole Data Center/ }).click();
  await expect(page.locator('.campus-svg')).toBeVisible();
  await expect(page.locator('.campus-zone')).toHaveCount(8);
  await page.locator('[data-campus-zone="cooling-plant"]').click();
  await expect(page.locator('.campus-inspector')).toContainText('Cooling Towers & Chiller Plant');
  await page.locator('[data-enter-space="cooling-plant"]').click();
  await expect(page.locator('.space-svg')).toBeVisible();
  await page.locator('.space-eq-btn', { hasText: 'Hot-Aisle Chimneys' }).click();
  await expect(page.locator('.campus-inspector')).toContainText('Sealed Hot Chimney');
  await page.screenshot({ path: 'test-results/live-space-cooling.png', fullPage: true });
  for (const id of ['substation', 'power-yard', 'security-gate', 'meet-me-room', 'tech-bay', 'noc-bridge']) {
    await page.locator(`[data-enter-space="${id}"]`).click();
    await expect(page.locator('.space-svg')).toBeVisible();
  }
  await page.locator('[data-enter-space="server-hall"]').first().click();
  await expect(page.locator('.walkable-map')).toBeVisible();
});

test('module learning tracks study checklists, grades module assignments, awards XP, and persists completion', async ({ page }) => {
  await page.getByRole('button', { name: /Field guide/ }).click();
  await page.getByRole('tab', { name: /Module Learning/ }).click();
  await expect(page.locator('.module-card')).toHaveCount(10);
  await page.locator('[data-module-task="m1"][data-task-idx="0"]').check();
  await expect(page.locator('[data-module-complete="m1"]')).toBeDisabled();
  await page.locator('[data-module-assign="m1"][data-choice="0"]').click();
  await expect(page.locator('[data-module-complete="m1"]')).toBeEnabled();
  await page.locator('[data-module-complete="m1"]').click();
  await expect(page.locator('.career-top')).toContainText('25 XP');
  await expect(page.locator('.modules-stats-bar')).toContainText('1 / 10');
  await page.screenshot({ path: 'test-results/module-learning.png', fullPage: true });
  await page.reload();
  await page.getByRole('button', { name: /Field guide/ }).click();
  await page.getByRole('tab', { name: /Module Learning/ }).click();
  await expect(page.locator('.modules-stats-bar')).toContainText('1 / 10');
});
