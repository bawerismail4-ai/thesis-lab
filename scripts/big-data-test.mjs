// How the app behaves with a notebook the size of a whole PhD, and how long
// the passcode takes on a slow phone.
//
//   npm run build && npx vite preview --port 4173
//   node scripts/big-data-test.mjs [outdir]
//   COUNT=5000 SLOW=6 node scripts/big-data-test.mjs
//
// SLOW is how many times slower than this computer the pretend phone is. A
// mid-range Android in 2026 is roughly 4x slower than a laptop, so 6x is a
// fair stand-in for a tired, cheap phone.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, statSync } from 'node:fs';
import { startOnDashboard } from './home.mjs';
const playwright = createRequire(import.meta.url)('playwright');

const URL0 = process.env.APP_URL ?? 'http://localhost:4173/';
const OUT = process.argv[2] ?? 'big-out';
const PASS = 'violet kettle maple otter';
const COUNT = Number(process.env.COUNT ?? 3000);
/** How many rounds of PBKDF2 the app itself uses (src/core/crypto.ts). */
const ROUNDS = Number(process.env.ROUNDS ?? 2_000_000);
const SLOW = Number(process.env.SLOW ?? 6);
mkdirSync(OUT, { recursive: true });

const errors = [];
let step = '';
let n = 0;
const timings = {};
const check = (cond, msg) => {
  n += 1;
  if (!cond) throw new Error(`FAILED at "${step}": ${msg}`);
  console.log('  ✓', msg);
};
const note = (msg) => console.log('  ·', msg);
/** Run something and say how long it took, in whole milliseconds. */
async function timed(name, fn) {
  const t0 = Date.now();
  const out = await fn();
  const ms = Date.now() - t0;
  timings[name] = ms;
  console.log(`  ⏱ ${name}: ${ms} ms`);
  return out;
}

const browser = startOnDashboard(await playwright.chromium.launch({ args: ['--no-sandbox'] }));

function watch(page) {
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  const realGoto = page.goto.bind(page);
  page.goto = async (url, opts) => (page.url() === url ? null : realGoto(url, opts));
  return page;
}

// ------------------------------------------------- a small backup to grow from
step = 'make a backup to grow';
const ctx1 = await browser.newContext({ viewport: { width: 1100, height: 900 } });
const p1 = watch(await ctx1.newPage());
await p1.goto(URL0);
await p1.getByText('Create passcode').waitFor({ timeout: 30000 });
await p1.getByLabel('New passcode').fill(PASS);
await p1.getByLabel('Type it again').fill(PASS);
await p1.getByText('I understand').click();
await p1.getByRole('button', { name: 'Create passcode' }).click();
await p1.getByText('Thesis progress').waitFor({ timeout: 30000 });
await p1.goto(URL0 + '#/backup');
await p1.getByRole('button', { name: '1. Prepare backup' }).click();
const dl = p1.waitForEvent('download');
await p1.getByRole('button', { name: '2. Save backup file' }).click();
const small = `${OUT}/small.tlbackup`;
await (await dl).saveAs(small);
check(statSync(small).size > 0, 'a starting backup was saved');
await ctx1.close();

step = `grow it to ${COUNT} entries`;
const big = `${OUT}/big.tlbackup`;
const grown = execFileSync('npx', ['vite-node', 'scripts/big-backup.ts', small, PASS, String(COUNT), big], {
  encoding: 'utf8',
  cwd: new URL('..', import.meta.url).pathname,
});
note(grown.trim());
check(statSync(big).size > statSync(small).size, `the big file is ${(statSync(big).size / 1e6).toFixed(1)} MB`);

// ------------------------------------------------------- living with that much
step = 'restore the big notebook';
const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p2 = watch(await ctx2.newPage());
await p2.goto(URL0);
await p2.getByText('Create passcode').waitFor({ timeout: 30000 });
const fc = p2.waitForEvent('filechooser');
await p2.getByRole('button', { name: /Restore from backup file/ }).click();
await (await fc).setFiles(big);
await p2.getByLabel('Backup passcode').fill(PASS);
await timed('restore', async () => {
  await p2.getByRole('button', { name: 'Restore' }).click();
  await p2.getByText('Thesis progress').waitFor({ timeout: 300000 });
});
check(true, `${COUNT} entries restored from one file`);

step = 'opening a section with thousands of entries';
await timed('open the section', async () => {
  await p2.goto(URL0 + '#/s/notebook');
  await p2.locator('ul.list li').first().waitFor({ timeout: 60000 });
});
const drawn = await p2.locator('ul.list li').count();
check(drawn <= 100, `only ${drawn} entries are drawn at once, not all ${COUNT}`);
const foot = await p2.locator('main p.small.muted').last().innerText();
check(/in all/.test(foot) || /of /.test(foot), `the page says what it is showing: "${foot.trim()}"`);
await p2.screenshot({ path: `${OUT}/big-list.png` });

step = 'filtering thousands of entries';
await timed('filter', async () => {
  await p2.getByRole('searchbox', { name: /^Filter / }).fill('gellan');
  await p2.waitForFunction(() => !!document.querySelector('ul.list li, .empty'), null, { timeout: 60000 });
});
const hits = await p2.locator('ul.list li').count();
check(hits > 0, `filtering thousands of entries still finds matches (${hits} drawn)`);
await timed('filter again', async () => {
  await p2.getByRole('searchbox', { name: /^Filter / }).fill('viscosity');
  await p2.waitForTimeout(50);
  await p2.waitForFunction(() => !!document.querySelector('ul.list li, .empty'), null, { timeout: 60000 });
});
await p2.getByRole('searchbox', { name: /^Filter / }).fill('');

step = 'show more, and sorting';
await timed('show 100 more', async () => {
  await p2.getByRole('button', { name: /Show 100 more/ }).click();
  await p2.waitForFunction(() => document.querySelectorAll('ul.list li').length > 100, null, { timeout: 60000 });
});
check((await p2.locator('ul.list li').count()) === 200, 'the next hundred appear when asked for');
await timed('sort by date', async () => {
  await p2.getByLabel('Sort by').selectOption({ index: 1 });
  await p2.waitForTimeout(100);
});

step = 'opening one entry out of thousands';
await timed('open one entry', async () => {
  await p2.locator('ul.list li a').first().click();
  await p2.locator('main h1').waitFor({ timeout: 60000 });
});
check(true, 'one entry opens straight away');

step = 'searching everything';
await timed('search everything', async () => {
  await p2.goto(URL0 + '#/search');
  await p2.getByLabel('Search everything').fill('mannitol');
  await p2.waitForFunction(() => !!document.querySelector('ul.list li, .empty'), null, { timeout: 60000 });
});
check(true, `searching the whole notebook of ${COUNT} entries answers`);

step = 'the dashboard and the change log';
await timed('dashboard', async () => {
  await p2.goto(URL0 + '#/');
  await p2.getByText('Thesis progress').waitFor({ timeout: 60000 });
});
await timed('change log', async () => {
  await p2.goto(URL0 + '#/history');
  await p2.getByRole('heading', { name: /Changes/ }).waitFor({ timeout: 60000 });
});

// ------------------------------------------------ the passcode on a slow phone
// Two honest words of warning about this part:
//   * The passcode step (600,000 rounds of PBKDF2) runs in the browser's own
//     compiled code, not in JavaScript, so pretending the processor is slower
//     does NOT slow it down. The script proves that below rather than quietly
//     reporting a figure that means nothing.
//   * What a slow phone really changes is the JavaScript either side of it:
//     loading the records, drawing the screen. That part IS slowed here.
step = 'the passcode step itself';
const cdp = await ctx2.newCDPSession(p2);
const kdf = async (howMany) =>
  p2.evaluate(async (rounds) => {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode('violet kettle maple otter'), 'PBKDF2', false, ['deriveBits']);
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const once = async () => {
      const t = performance.now();
      await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: rounds, hash: 'SHA-256' }, base, 256);
      return performance.now() - t;
    };
    await once();
    return Math.round([await once(), await once(), await once()].sort((a, b) => a - b)[1]);
  }, howMany);
const plainJs = () =>
  p2.evaluate(() => {
    const t = performance.now();
    let x = 0;
    for (let i = 0; i < 3e7; i++) x += i % 7;
    return Math.round(performance.now() - t);
  });
const was = await kdf(600_000);
const kdfFast = await kdf(ROUNDS);
const jsFast = await plainJs();
await cdp.send('Emulation.setCPUThrottlingRate', { rate: SLOW });
const kdfSlow = await kdf(ROUNDS);
const jsSlow = await plainJs();
timings['600,000 rounds (what the app used to do)'] = was;
timings[`${ROUNDS.toLocaleString('en-GB')} rounds, full speed`] = kdfFast;
timings[`${ROUNDS.toLocaleString('en-GB')} rounds, pretend slow phone`] = kdfSlow;
timings['plain javascript, full speed'] = jsFast;
timings['plain javascript, pretend slow phone'] = jsSlow;
note(`600,000 rounds, the old figure: ${was} ms`);
note(`${ROUNDS.toLocaleString('en-GB')} rounds: ${kdfFast} ms at full speed, ${kdfSlow} ms with the processor told to be ${SLOW}x slower`);
note(`plain javascript for comparison: ${jsFast} ms then ${jsSlow} ms`);
check(jsSlow > jsFast * 2, `the pretend slow phone really is slower at javascript (${Math.round((jsSlow / jsFast) * 10) / 10}x)`);
check(
  Math.abs(kdfSlow - kdfFast) < kdfFast * 0.6,
  'the passcode step is barely touched by it, because it runs in the browser\u2019s own compiled code: ' +
    'a real phone is the only way to measure it properly',
);
check(kdfFast > was * 2, `the new figure really is ${Math.round((kdfFast / was) * 10) / 10}x the work of the old one (${was} ms \u2192 ${kdfFast} ms)`);
check(kdfFast < 3000, `the ${ROUNDS.toLocaleString('en-GB')}-round passcode step takes ${kdfFast} ms on this computer`);

step = 'unlocking a notebook of thousands of entries';
await p2.goto(URL0 + '#/');
await p2.getByRole('button', { name: 'Lock', exact: true }).click();
await p2.getByLabel('Passcode', { exact: true }).waitFor({ timeout: 30000 });
await p2.getByLabel('Passcode', { exact: true }).fill(PASS);
// Watch for the "working out the key" message from inside the page, so an
// appearance of a fraction of a second cannot be missed.
await p2.evaluate(() => {
  window.__sawWorking = false;
  window.__workingAt = null;
  window.__workStart = performance.now();
  new MutationObserver(() => {
    if (!window.__sawWorking && document.querySelector('.working')) {
      window.__sawWorking = true;
      window.__workingAt = performance.now() - window.__workStart;
    }
  }).observe(document.body, { childList: true, subtree: true });
});
await timed(`unlock with everything ${SLOW}x slower`, async () => {
  await p2.getByRole('button', { name: 'Unlock' }).click();
  await p2.getByText('Thesis progress').waitFor({ timeout: 300000 });
});
const working = await p2.evaluate(() => ({ saw: window.__sawWorking, at: window.__workingAt }));
check(
  working.saw,
  `when the wait is long, the app says what it is doing instead of looking stuck (message after ${Math.round(working.at)} ms)`,
);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
await p2.getByRole('button', { name: 'Lock', exact: true }).click();
await p2.getByLabel('Passcode', { exact: true }).fill(PASS);
await timed('unlock at full speed', async () => {
  await p2.getByRole('button', { name: 'Unlock' }).click();
  await p2.getByText('Thesis progress').waitFor({ timeout: 300000 });
});
check(
  timings[`unlock with everything ${SLOW}x slower`] <= 30000,
  `opening ${COUNT} entries took ${(timings[`unlock with everything ${SLOW}x slower`] / 1000).toFixed(1)} s on the pretend slow phone`,
);
await p2.screenshot({ path: `${OUT}/big-dashboard.png` });

// ------------------------------- a notebook made before the rounds were raised
// The app used to use 600,000 rounds of PBKDF2. A notebook made then has to go
// on opening with the same passcode, and then quietly move up to the figure the
// app uses now. This makes a backup file locked the old way and walks a fresh
// device through it.
step = 'a backup made by the older version';
const oldFile = `${OUT}/old-rounds.tlbackup`;
const madeOld = execFileSync('npx', ['vite-node', 'scripts/big-backup.ts', small, PASS, '20', oldFile, 'notebook', '600000'], {
  encoding: 'utf8',
  cwd: new URL('..', import.meta.url).pathname,
});
note(madeOld.trim());
check(/600000 rounds/.test(madeOld), 'a backup file locked the old way was made');

const ctx3 = await browser.newContext({ viewport: { width: 1100, height: 900 } });
const p3 = watch(await ctx3.newPage());
await p3.goto(URL0);
await p3.getByText('Create passcode').waitFor({ timeout: 30000 });
const fc3 = p3.waitForEvent('filechooser');
await p3.getByRole('button', { name: /Restore from backup file/ }).click();
await (await fc3).setFiles(oldFile);
await p3.getByLabel('Backup passcode').fill(PASS);
await p3.getByRole('button', { name: 'Restore' }).click();
await p3.getByText('Thesis progress').waitFor({ timeout: 120000 });
check(true, 'the old backup opens with the passcode it was made with');

await p3.getByText(/Passcode protection strengthened/).waitFor({ timeout: 120000 });
check(true, 'and the app says it has strengthened the protection');
await p3.goto(URL0 + '#/settings');
await p3.getByText(/rounds of work for every single guess/).waitFor({ timeout: 30000 });
const strength = await p3.locator('main').innerText();
check(/2,000,000 rounds of work/.test(strength), `settings shows the new figure: ${/([\d,]+) rounds of work/.exec(strength)?.[1]}`);
check(!/still on the old figure/.test(strength), 'and no longer says it is on the old figure');

// It has to keep opening, with the same passcode, after the move.
await p3.goto(URL0 + '#/');
await p3.getByRole('button', { name: 'Lock', exact: true }).click();
await p3.getByLabel('Passcode', { exact: true }).fill(PASS);
await timed('unlock after the move to 2,000,000 rounds', async () => {
  await p3.getByRole('button', { name: 'Unlock' }).click();
  await p3.getByText('Thesis progress').waitFor({ timeout: 120000 });
});
await p3.goto(URL0 + '#/s/notebook');
await p3.locator('ul.list li').first().waitFor({ timeout: 30000 });
check((await p3.locator('ul.list li').count()) >= 20, 'and everything that was in the old backup is still there');
await ctx3.close();

// ----------------------------------------------------------------- the budgets
// What a person would put up with. These are generous on purpose: they are
// there to catch something becoming ten times slower, not to shave milliseconds.
step = 'is it fast enough';
const budget = {
  'open the section': 4000,
  filter: 3000,
  'filter again': 2000,
  'show 100 more': 3000,
  'open one entry': 3000,
  'search everything': 6000,
  dashboard: 4000,
  'change log': 6000,
};
for (const [name, limit] of Object.entries(budget)) {
  check(timings[name] <= limit, `${name}: ${timings[name]} ms (allowed ${limit} ms)`);
}
writeFileSync(`${OUT}/timings.json`, JSON.stringify({ count: COUNT, slow: SLOW, timings }, null, 1));

await ctx2.close();
await browser.close();
const real = errors.filter((e) => !/favicon/.test(e));
writeFileSync(`${OUT}/console-errors.txt`, real.join('\n'));
if (real.length) {
  console.log('Console errors:\n' + real.join('\n'));
  process.exit(1);
}
console.log(`\nALL ${n} BIG-DATA CHECKS PASSED with ${COUNT} entries`);
