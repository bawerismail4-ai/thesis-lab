// The writing desk, driven the way the student will drive it.
//
// The claim this feature makes is narrow and testable: finish a piece of
// work and the paragraphs appear; where the records do not say enough, a
// question appears instead of a guess; answer it and the sentence closes.
// This drives exactly that, in a real browser, against a real vault.

import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const URL = process.env.APP_URL || 'http://localhost:4173/';
const PASS = 'violet kettle maple otter';
let failures = 0;

function check(name, ok, detail = '') {
  if (ok) console.log(`  ok   ${name}`);
  else {
    failures++;
    console.log(`  FAIL ${name}${detail ? ` - ${detail}` : ''}`);
  }
}

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1200, height: 900 } });
await ctx.addInitScript(() => sessionStorage.setItem('thesis-lab-inside', '1'));
const page = await ctx.newPage();
page.on('dialog', (d) => d.accept());

// Every request the page makes, so "nothing leaves the device" is checked
// rather than asserted. The writing desk is the one screen that handles
// both the records and the reference library, so it is worth watching.
const offSite = [];
page.on('request', (r) => {
  const u = r.url();
  if (!u.startsWith(URL) && !u.startsWith('data:') && !u.startsWith('blob:')) offSite.push(u);
});

try {
  console.log('\nFirst run and unlock');
  await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await page.getByLabel('New passcode').fill(PASS);
  await page.getByLabel('Type it again').fill(PASS);
  await page.getByText('I understand that if I forget').click();
  await page.getByRole('button', { name: 'Create passcode' }).click();
  await page.waitForFunction(() => location.hash === '#/hall', null, { timeout: 240_000 });
  check('the vault is open', true);

  console.log('\nThe desk with an empty notebook');
  await page.goto(`${URL}#/write`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('h1', { timeout: 60_000 });
  const empty = await page.textContent('body');
  check('it says plainly that nothing is written yet', /Nothing is written yet/i.test(empty));
  // Scoped to the chapter headings themselves: the page explains the HMU
  // numbering in a sentence, which is not the same as having written one.
  check(
    'it does not invent a chapter out of an empty notebook',
    (await page.locator('.wr-chtitle').count()) === 0,
  );
  check('and no passage is on the page', (await page.locator('.wr-passage').count()) === 0);
  check('it names the guideline it follows', /Hawler Medical University/i.test(empty));

  console.log('\nRecord two batches, through the screens the student uses');
  // No shortcut into the vault from the page: typing the entries is both
  // more honest and the only way in, since the vault is deliberately not
  // reachable from any script on the page.
  async function addBatch(code, size, got) {
    await page.goto(`${URL}#/s/batches/new`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('text=Batch code', { timeout: 60_000 });
    await page.locator('#f-code').fill(code);
    await page.locator('#f-batchSize').fill(String(size));
    await page.locator('#f-yield').fill(String(got));
    await page.getByRole('button', { name: 'Save' }).first().click();
    await page.waitForTimeout(1200);
  }
  await addBatch('F1', 50, 47.2);
  await addBatch('F2', 50, 48.6);
  await page.goto(`${URL}#/s/batches`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(700);
  const listed = await page.textContent('body');
  check('both batches were saved', /F1/.test(listed) && /F2/.test(listed));

  console.log('\nThe desk after the work');
  await page.goto(`${URL}#/write`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1200);
  const body = await page.textContent('body');
  // Scoped to the passages and chapter headings themselves, so the page's
  // own explanation of the HMU numbering cannot pass these for free.
  const passages = await page.locator('.wr-passage').allTextContents();
  const chapters = await page.locator('.wr-chtitle').allTextContents();
  check(
    'the section was written up on its own',
    passages.some((t) => /Formulation batches/.test(t)),
    `${passages.length} passages`,
  );
  check('methods landed in Chapter Two', chapters.some((t) => /CHAPTER TWO/.test(t)), chapters.join(' | '));
  check('results landed in Chapter Three', chapters.some((t) => /CHAPTER THREE/.test(t)));
  check(
    'each passage carries its guideline number',
    (await page.locator('.wr-num').allTextContents()).every((n) => /^\d+\.\d+$/.test(n.trim())),
  );
  check('the table is numbered by chapter', /Table 3\.1/.test(body));
  // 47.2 and 48.6 average to 47.9, and nothing on the page should say so
  // unless it was counted from the two entries just typed.
  check('the recorded mean appears in the prose', /47\.9/.test(body), 'mean of 47.2 and 48.6');
  check('the unit travelled with the number', /g or mL/.test(body));

  console.log('\nA question rather than a guess');
  const hole = await page.locator('.wr-hole').first();
  check('a sentence carries a visible gap', (await page.locator('.wr-hole').count()) > 0);
  const holeText = (await page.locator('.wr-hole').count()) ? await hole.textContent() : '';
  check('the gap is marked, not filled in silently', /^\[\?/.test(holeText || ''), holeText || '');
  const qCount = await page.locator('.wr-q').count();
  const holesBefore = await page.locator('.wr-hole').count();
  check('at least one question is being asked', qCount > 0);

  console.log('\nAnswering closes the sentence');
  const input = page.locator('.wr-q input').first();
  const label = await page.locator('.wr-qtext').first().textContent();
  await input.fill('a texture analyser fitted with a 10 mm probe');
  await page.locator('.wr-q button[type=submit]').first().click();
  await page.waitForTimeout(1500);
  const after = await page.textContent('body');
  check(
    'the answer is now part of the prose',
    /texture analyser fitted with a 10 mm probe/.test(after),
    label || '',
  );
  const holesAfter = await page.locator('.wr-hole').count();
  check(
    'that gap is gone from the prose',
    holesAfter === holesBefore - 1,
    `${holesBefore} before, ${holesAfter} after`,
  );
  check(
    'and its question is no longer being asked',
    (await page.locator('.wr-q').count()) === qCount - 1,
  );

  console.log('\nThe answer survives a lock and unlock');
  await page.goto(`${URL}#/settings`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(500);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1000);
  const locked = await page.textContent('body');
  if (/passcode/i.test(locked) && !/writing desk/i.test(locked)) {
    await page.getByLabel(/passcode/i).first().fill(PASS);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(90_000 / 30);
  }
  await page.goto(`${URL}#/write`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2000);
  const kept = await page.textContent('body');
  check('the answer is still there after reloading', /texture analyser/.test(kept));

  console.log('\nNothing left the device');
  check(
    'no request went anywhere but this origin',
    offSite.length === 0,
    offSite.slice(0, 3).join(', '),
  );
  console.log(`  (${offSite.length} off-site requests seen)`);
} catch (e) {
  failures++;
  console.log(`\nCRASH ${e && e.message ? e.message : e}`);
} finally {
  await browser.close();
}

console.log(
  failures === 0 ? '\nALL WRITING DESK CHECKS PASSED' : `\n${failures} WRITING DESK CHECK(S) FAILED`,
);
process.exit(failures === 0 ? 1 - 1 : 1);
