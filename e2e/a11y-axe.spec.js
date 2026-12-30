// axe-core accessibility pass over every page (both projects: desktop and mobile-360).
// Fails only on serious/critical WCAG 2 A/AA violations, so moderate findings stay visible in the report
// without blocking. Builds on the shared offline fixture from CT-014.
'use strict';
const AxeBuilder = require('@axe-core/playwright').default;
const { test, expect } = require('./fixtures');

const PAGES = ['/index.html', '/index.html#moves', '/index.html#build', '/index.html#plan', '/library.html', '/exercises.html', '/weekly.html', '/journal.html',
  '/booklet.html', '/site-scan.html', '/scan.html', '/photo-workout.html', '/manage.html', '/workout-print.html'];

test.describe.configure({ timeout: 90_000 });

for (const path of PAGES) {
  test(`axe: ${path} has no serious or critical violations`, async ({ page }, info) => {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    let axe = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']);
    // The exercise grid renders every catalog card (~4.5k nodes, ~2 min of axe). The cards share one
    // template, so the first 20 stand for the rest.
    if (path === '/exercises.html') axe = axe.exclude('#grid > :nth-child(n+21)');
    // The library renders ~1,400 cards in 7 rails (~15k nodes, ~20s of axe locally and over the 90s limit
    // on a remote BrowserStack browser). The cards share one template, so the first 3 of each rail stand
    // for the rest; the others are dropped from the DOM because excluding them still costs ~10s.
    if (path === '/library.html') {
      await page.evaluate(() => {
        for (const card of document.querySelectorAll('#grid .rail > :nth-child(n+4)')) card.remove();
      });
    }
    const res = await axe.analyze();
    await info.attach('axe.json', { body: JSON.stringify(res.violations, null, 2), contentType: 'application/json' });
    const blocking = res.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
      .map((v) => `${v.id} (${v.impact}) ×${v.nodes.length}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`);
    expect(blocking, blocking.join('\n')).toEqual([]);
  });
}
test.describe.skip(() => {
});
