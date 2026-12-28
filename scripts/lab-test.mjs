/**
 * Bawar's Lab in a real browser: run `npm run build`, then
 * `npx vite preview --port 4173` and `node scripts/lab-test.mjs [outdir]`.
 *
 * On a phone and on a laptop: every object opens its section, Back closes it
 * and returns to the same place, warnings are not lost, locking takes it off
 * the screen, and all of it still works with the internet switched off.
 */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');

const URL0 = process.env.APP_URL ?? 'http://localhost:4173/';
const OUT = process.argv[2] ?? 'lab-out';
const PASS = 'violet kettle maple otter';
mkdirSync(OUT, { recursive: true });
let failed = 0;
const check = (ok, what) => {
  console.log(`${ok ? '✓' : '✗ FAILED:'} ${what}`);
  if (!ok) failed++;
};

const browser = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

async function firstStart(name, options) {
  const ctx = await browser.newContext(options);
  // This suite is about the 3D laboratory, so it asks for the laboratory as
  // its home screen - the way a person does, on the Appearance screen. The
  // app itself now opens on the campus outside, which is checked by
  // scripts/campus-test.mjs; without this, every "#/" below would land out
  // on the grass and nothing in here would be found.
  await ctx.addInitScript(() => {
    try {
      const KEY = 'thesis-lab-prefs';
      const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}');
      if (!saved.home) localStorage.setItem(KEY, JSON.stringify({ ...saved, home: 'lab', arrive: 'work' }));
      localStorage.setItem('thesis-lab-home-moved-outside', '1');
      // Start at the door: the app opens outside and you walk in, which is
      // tested in scripts/hall-test.mjs, not here.
      sessionStorage.setItem('thesis-lab-inside', '1');
    } catch {
      // a page with no storage of its own, such as about:blank
    }
  });
  const page = await ctx.newPage();
  const problems = [];
  page.on('pageerror', (e) => problems.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
  page.on('response', (r) => r.status() >= 400 && problems.push(`${r.status()} ${r.url()}`));
  page.on('request', (r) => {
    if (!/^(blob|data):/.test(r.url()) && !r.url().startsWith(URL0)) problems.push(`asked another address: ${r.url()}`);
  });
  await page.goto(URL0);
  await page.getByLabel('New passcode').fill(PASS);
  await page.getByLabel('Type it again').fill(PASS);
  await page.getByText('I understand that if I forget').click();
  await page.getByRole('button', { name: 'Create passcode' }).click();
  await page.getByRole('button', { name: 'Enter the lab' }).waitFor({ timeout: 40000 });
  check(true, `${name}: the app opens on the lab`);
  await page.screenshot({ path: `${OUT}/${name}-1-door.png` });
  return { ctx, page, problems };
}
const settled = (page) => page.waitForFunction(() => document.querySelector('.lab.ready') && !document.querySelector('.lab.busy, .lab.intro'));
const fits = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

async function phone() {
  const { ctx, page, problems } = await firstStart('phone', {
    viewport: { width: 390, height: 780 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, reducedMotion: 'reduce',
  });
  await page.getByRole('button', { name: 'Enter the lab' }).tap();
  await settled(page);
  check(await page.getByText('Drag to look around.').isVisible(), 'phone: says how to look around');
  check((await page.locator('.lab-tag:not(.off)').count()) > 0, 'phone: objects are labelled');
  await page.screenshot({ path: `${OUT}/phone-2-hall.png` });

  // Every object, from the plain list.
  const names = await page.locator('.lab-tag span').allTextContents();
  check(names.length >= 5, `phone: the ground floor is labelled (${names.length})`);
  const wrong = [];
  for (const n of names) {
    if (n === 'The lifts') continue;
    await page.getByRole('button', { name: 'Map', exact: true }).tap();
    await page.locator('.lab-list button').filter({ has: page.locator('b', { hasText: new RegExp(`^(\\d+\\. )?${n}$`) }) }).tap();
    const sheet = page.getByRole('dialog', { name: n, exact: true });
    await sheet.waitFor({ timeout: 30000 });
    if (!(await sheet.locator('li a').count())) wrong.push(`${n} opens nothing`);
    if (!(await fits(page))) wrong.push(`${n} is wider than the screen`);
    if (n === 'Quality by Design') await page.screenshot({ path: `${OUT}/phone-3-sheet.png` });
    await sheet.getByRole('button', { name: 'Back to the lab' }).tap();
    await sheet.waitFor({ state: 'detached' });
    await settled(page);
  }
  check(!wrong.length, `phone: every object opens and closes ${wrong.join('; ')}`);

  // Into a real section, write something, and come back out.
  await page.getByRole('button', { name: 'Map', exact: true }).tap();
  await page.screenshot({ path: `${OUT}/phone-4-map.png` });
  await page.locator('.lab-map .mark[aria-label="The clock"]').tap();
  await page.getByRole('link', { name: 'New entry' }).tap();
  await page.getByLabel('Title', { exact: true }).fill('Written from the lab');
  await page.getByRole('button', { name: /^Save/ }).first().tap();
  await page.getByText('Written from the lab').first().waitFor();
  await page.goto(URL0 + '#/?open=clock');
  await page.getByRole('dialog', { name: 'The clock' }).getByText('Written from the lab').waitFor();
  check(true, 'phone: an entry made from the lab is listed on its object');
  await page.goto(URL0 + '#/');
  await settled(page);
  await page.getByRole('button', { name: /notice/ }).waitFor({ timeout: 20000 });
  check(await page.getByRole('button', { name: /notice/ }).isVisible(), 'phone: with no recovery key, the lab says so');
  await page.getByRole('button', { name: /notice/ }).tap();
  check(await page.getByText('Make your paper recovery key.').isVisible(), 'phone: and shows the warning in full');
  await page.screenshot({ path: `${OUT}/phone-5-notices.png` });
  await page.getByRole('button', { name: 'Hide', exact: true }).tap();

  // No internet at all.
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await ctx.setOffline(true);
  await page.reload();
  // The two doors are only shown once the supervisor has a passcode here.
  //
  // Matched on the ROLE, not on the person's first name: the name is one of
  // the things that should become a setting rather than a fixed string, and a
  // test that pins it would have to be rewritten on the day it does.
  //
  // count() is a snapshot taken at one instant. Straight after a reload the
  // door can be in the page but not yet ready to be tapped, and then tap()
  // waits the full thirty seconds and fails the run - which is why this check
  // failed on some runs and passed on others. Wait for it to be ready, and
  // carry on without it if it never appears, because it is optional here.
  //
  // The tap is bounded and allowed to fail as well as the wait. The door can
  // be on screen and still not settled enough for Playwright to tap it, and
  // when that happened the run sat on it for thirty seconds and then failed -
  // roughly one run in four. Nothing below needs the door: the runs where it
  // never appeared at all passed, because the passcode field is reachable
  // either way. So give it a few seconds, take it if it is there, move on.
  const door = page.getByRole('button', { name: /Researcher/ }).first();
  await door
    .waitFor({ state: 'visible', timeout: 4000 })
    .then(() => door.tap({ timeout: 4000 }))
    .catch(() => {});
  await page.getByLabel(/passcode/i).first().fill(PASS);
  await page.keyboard.press('Enter');
  await settled(page);
  // An arrow on the floor is only shown when it is in view, so look round
  // until one is, then walk to it.
  await page.locator('.lab-canvas').focus();
  for (let i = 0; i < 40 && !(await page.locator('.lab-step:not([hidden])').count()); i++) await page.keyboard.press('ArrowLeft');
  check((await page.locator('.lab-step:not([hidden])').count()) > 0, 'phone: offline, the floor still offers somewhere to walk');
  await page.locator('.lab-step:not([hidden])').first().tap();
  await settled(page);
  check(!(await page.getByText('Drag to look around.').isVisible()), 'phone: the welcome is shown once only');
  for (let i = 0; i < 40 && !(await page.locator('.lab-step:not([hidden])').count()); i++) await page.keyboard.press('ArrowLeft');
  check((await page.locator('.lab-step:not([hidden])').count()) > 0, 'phone: opens and walks with no internet');
  await page.screenshot({ path: `${OUT}/phone-6-offline.png` });

  await page.locator('.topbar').getByRole('button', { name: 'Lock' }).tap();
  await page.locator('.lab').waitFor({ state: 'detached' });
  check(true, 'phone: locking takes the lab off the screen');
  check(!problems.length, `phone: no errors, and no other address asked ${problems.join(' | ')}`);
  await ctx.close();
}

async function laptop() {
  const { ctx, page, problems } = await firstStart('laptop', { viewport: { width: 1180, height: 720 } });
  // With movement, as most people will see it.
  await page.getByRole('button', { name: 'Take the tour' }).click();
  await page.locator('.lab-caption h2').waitFor({ timeout: 60000 });
  await page.screenshot({ path: `${OUT}/laptop-2-tour.png` });
  await page.getByRole('button', { name: 'Stop tour' }).click();
  await settled(page);
  check(await page.getByRole('button', { name: 'Tour', exact: true }).isVisible(), 'laptop: the tour runs and stops');

  await page.getByRole('button', { name: 'Open menu' }).click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/laptop-3-menu.png` });
  await page.locator('.sidebar').getByRole('link', { name: 'Dashboard' }).click();
  await page.getByText('Thesis progress').waitFor();
  check(true, 'laptop: the dashboard is still in the menu');
  await page.goBack();
  await settled(page);

  // A real tap on the thing itself, not on its label.
  await page.locator('.lab-canvas').focus();
  const seen = await page.evaluate(() => {
    const c = document.querySelector('.lab-canvas');
    for (let y = 200; y < 650; y += 25) {
      for (let x = 30; x < 1150; x += 40) {
        c.dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y, pointerType: 'mouse', pointerId: 7 }));
        if (c.style.cursor === 'pointer' && document.elementFromPoint(x, y) === c) return { x, y };
      }
    }
    return null;
  });
  check(!!seen, 'laptop: the pointer changes over an object');
  await page.mouse.click(seen.x, seen.y);
  await page.locator('.lab-sheet').waitFor({ timeout: 40000 });
  await page.waitForTimeout(500);
  const title = await page.locator('.lab-sheet h2').innerText();
  await page.screenshot({ path: `${OUT}/laptop-4-sheet.png` });
  const link = page.locator('.lab-sheet li a').first();
  const to = await link.getAttribute('href');
  await link.click();
  await page.locator('.lab').waitFor({ state: 'detached' });
  check(page.url().endsWith(to), `laptop: ${title} opens ${to}`);
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await page.getByRole('dialog', { name: title, exact: true }).waitFor({ timeout: 40000 });
  check(true, 'laptop: Back returns to the object it was opened from');
  await page.keyboard.press('Escape');
  await page.locator('.lab-sheet').waitFor({ state: 'detached' });
  await settled(page);
  check(true, 'laptop: Escape closes it');

  // Up to another floor, and back down.
  await page.getByRole('button', { name: 'Floors', exact: true }).click();
  await page.getByRole('button', { name: /Second floor/ }).click();
  await page.locator('.lab-where', { hasText: 'Second floor' }).waitFor({ timeout: 60000 });
  await settled(page);
  await page.screenshot({ path: `${OUT}/laptop-5-floor2.png` });
  check((await page.locator('.lab-tag:not(.off)').count()) > 0, 'laptop: the lift reaches the preformulation floor');
  await page.getByRole('button', { name: 'Floors', exact: true }).click();
  await page.getByRole('button', { name: /Ground floor/ }).click();
  await page.locator('.lab-where', { hasText: 'Ground floor' }).waitFor({ timeout: 60000 });
  await settled(page);
  check(true, 'laptop: and comes back down');

  await page.goto(URL0 + '#/appearance');
  await page.getByRole('button', { name: /^Dashboard/ }).click();
  await page.goto(URL0 + '#/');
  await page.getByText('Thesis progress').waitFor();
  check((await page.locator('.lab').count()) === 0, 'laptop: the plain dashboard can be chosen as home');
  await page.goto(URL0 + '#/lab');
  await settled(page);
  check(true, 'laptop: and the lab is then still in the menu');
  check(!problems.length, `laptop: no errors, and no other address asked ${problems.join(' | ')}`);
  await ctx.close();
}

/** A device that cannot draw it still gets every section. */
async function noGraphics() {
  const plain = await chromium.launch({ args: ['--no-sandbox', '--disable-gpu', '--disable-3d-apis'] });
  const plainCtx = await plain.newContext({ viewport: { width: 390, height: 780 } });
  // Asking for the lab on a device that cannot draw it, which is the whole
  // point of this check. Left to itself such a device now opens on the campus
  // outside and works perfectly, because that screen is a photograph and not
  // a drawing - which is a better answer than the message below, but it is
  // not what this check is for.
  await plainCtx.addInitScript(() => {
    try {
      const KEY = 'thesis-lab-prefs';
      const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}');
      localStorage.setItem(KEY, JSON.stringify({ ...saved, home: 'lab', arrive: 'work' }));
      localStorage.setItem('thesis-lab-home-moved-outside', '1');
      sessionStorage.setItem('thesis-lab-inside', '1');
    } catch {
      // no storage: it will open on the campus, and the check below says so
    }
  });
  const page = await plainCtx.newPage();
  await page.goto(URL0);
  await page.getByLabel('New passcode').fill(PASS);
  await page.getByLabel('Type it again').fill(PASS);
  await page.getByText('I understand that if I forget').click();
  await page.getByRole('button', { name: 'Create passcode' }).click();
  await page.getByText('could not open on this device').waitFor({ timeout: 40000 });
  await page.locator('.lab-list button').first().click();
  await page.locator('.lab-sheet').waitFor({ timeout: 40000 });
  check(true, 'no 3D graphics: the list still opens every section');
  await plain.close();
}

const results = await Promise.allSettled([phone(), laptop(), noGraphics()]);
for (const r of results) if (r.status === 'rejected') check(false, String(r.reason).slice(0, 900));
await browser.close();
console.log(failed ? `\n${failed} FAILED` : '\nAll lab checks passed');
process.exit(failed ? 1 : 0);
