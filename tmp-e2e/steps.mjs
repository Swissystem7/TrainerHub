export default async ({ base, phone, check }) => {
  const page = await phone({ viewport: { width: 360, height: 780 } });
  // The network is not needed: everything outside the site is dropped, as in a park.
  await page.goto(`${base}/`); await page.waitForTimeout(2500);
  await page.shot('home');
  await page.goto(`${base}/group.html`); await page.waitForTimeout(800);
  await page.shot('group-empty');
  for (const n of ['דני', 'נועה', 'יובל', 'מאיה 0501234567', 'רון']) { await page.fill('#nickname', n); await page.click('#addForm button'); }
  check((await page.locator('.person').count()) === 5, 'five members');
  check(!/050/.test(await page.textContent('#people')), 'a phone number is not kept');
  const day = (n) => { const d = new Date(Date.now() - n * 864e5); return new Date(d.getTime() + 2 * 36e5).toISOString().slice(0, 10); };
  for (const [n, who] of [[20, ['דני', 'נועה', 'רון']], [10, ['דני', 'נועה', 'יובל']]]) {
    await page.fill('#sessionDate', day(n)); await page.dispatchEvent('#sessionDate', 'change');
    for (const w of who) await page.click(`.person:has-text("${w}")`);
  }
  await page.fill('#sessionDate', day(0)); await page.dispatchEvent('#sessionDate', 'change');
  for (const w of ['דני', 'יובל', 'מאיה']) await page.click(`.person:has-text("${w}")`);
  check(/3 הגיעו מתוך 5/.test(await page.textContent('#presentCount')), await page.textContent('#presentCount'));
  check(/רון/.test(await page.textContent('#away')) && !/נועה/.test(await page.textContent('#away')), await page.textContent('#away'));
  await page.shot('group-today');
  await page.selectOption('#challengePick', 'push-week'); await page.click('#challengeForm button'); await page.waitForTimeout(300);
  await page.fill('#amount', '110'); await page.click('#progressForm button'); await page.waitForTimeout(600);
  check(/110 מתוך 180/.test(await page.textContent('#challengeStatus')), await page.textContent('#challengeStatus'));
  await page.locator('#challengeTitle').scrollIntoViewIfNeeded();
  await page.shot('group-challenge');
  await page.reload(); await page.waitForTimeout(800);
  check(/110 מתוך 180/.test(await page.textContent('#challengeStatus')), 'kept after a reload');
  console.log('summary:', await page.textContent('#summary'));
  check(!/דני|נועה|רון/.test(await page.textContent('#summary')), 'no nickname in the summary');
  await page.shot('group-full', true);
  await page.evaluate(() => localStorage.setItem('trainerhub_active_workout', JSON.stringify({ title: 'אימון בפארק', phases: [{ name: 'Main', exercises: [{ name: 'סקוואט', id: 'squat', sets: 2, reps: 12, rest_seconds: 30 }, { name: 'פלאנק', sets: 1, duration_seconds: 40 }] }] })));
  await page.goto(`${base}/frontend/workout-mode.html`); await page.waitForTimeout(2500);
  check(await page.locator('.levels').count() === 1, 'the levels card shows');
  await page.locator('.levels summary').scrollIntoViewIfNeeded(); await page.shot('levels-closed');
  await page.click('.levels summary'); await page.waitForTimeout(200);
  check(/סקוואט לספסל/.test(await page.textContent('.levels')) && /קפיצה/.test(await page.textContent('.levels')), 'three versions');
  await page.locator('.levels').scrollIntoViewIfNeeded(); await page.shot('levels-open');
  await page.check('#lowImpact'); await page.waitForTimeout(200);
  check(!/סקוואט קפיצה/.test(await page.textContent('.levels')), 'without jumps the jump squat is replaced');
  await page.waitForTimeout(1500);
  check(await page.isVisible('#btnOffline'), 'the prepare button shows');
  await page.click('#btnOffline'); await page.waitForTimeout(3000);
  console.log('prepared:', await page.textContent('#offlineSaved'));
  await page.locator('#offlinePanel').scrollIntoViewIfNeeded(); await page.shot('offline-panel');
  console.log('badge:', await page.textContent('#offlineReady'));
  const wide = await phone({ viewport: { width: 1280, height: 850 }, isMobile: false, hasTouch: false });
  await wide.goto(`${base}/group.html`); await wide.waitForTimeout(700); await wide.shot('group-wide');
};
