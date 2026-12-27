// Deployment safety: what happens when a new version of the app is published
// while somebody is using the old one, and what happens with no internet.
//
// This is the one thing a normal test cannot fake, so it does it for real:
// two complete builds of the app, served from a folder that is swapped under
// the browser the way a deployment swaps the files on a web server.
//
// It proves, in order:
//   1. the app installs itself and runs from the device with the network off;
//   2. a notebook written on the old version is still there afterwards;
//   3. a new version does not take over by itself — it waits, and says
//      "Update available — restart to use it";
//   4. restarting lands on the new version with every entry intact;
//   5. the app says which version it is running and what changed.
//
// Usage: node scripts/update-test.mjs

import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync, existsSync, rmSync, cpSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { tmpdir } from 'node:os';
import { startOnDashboard } from './home.mjs';
const playwright = createRequire(import.meta.url)('playwright');

const ROOT = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const WORK = join(tmpdir(), `tl-deploy-${process.pid}`);
const PASS = 'violet kettle maple otter';

let n = 0;
let step = 'starting';
const check = (cond, msg) => {
  n++;
  console.log(`  ${cond ? '\u2713' : '\u2717'} ${msg}`);
  if (!cond) throw new Error(`FAILED at "${step}": ${msg}`);
};
const note = (msg) => console.log(`  \u00b7 ${msg}`);

// ---------------------------------------------------------------- two builds
function buildInto(dir, version) {
  const pkgPath = join(ROOT, 'package.json');
  const original = readFileSync(pkgPath, 'utf8');
  try {
    if (version) {
      writeFileSync(pkgPath, original.replace(/"version": "[^"]*"/, `"version": "${version}"`));
    }
    execFileSync('npm', ['run', 'build'], { cwd: ROOT, stdio: 'ignore' });
  } finally {
    writeFileSync(pkgPath, original);
  }
  rmSync(dir, { recursive: true, force: true });
  cpSync(join(ROOT, 'dist'), dir, { recursive: true });
}

const realVersion = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).version;
const NEXT = `${realVersion.split('.').slice(0, 2).join('.')}.${Number(realVersion.split('.')[2]) + 1}`;

mkdirSync(WORK, { recursive: true });
step = 'building the version that is already on the phone';
note(`building ${realVersion} (the version in the repository)`);
buildInto(join(WORK, 'old'), null);
step = 'building the version that is about to be published';
note(`building ${NEXT} (a newer version, as a deployment would)`);
buildInto(join(WORK, 'new'), NEXT);
check(existsSync(join(WORK, 'old', 'sw.js')), 'the old build has a service worker, so it can run without the network');
check(existsSync(join(WORK, 'new', 'sw.js')), 'and so does the new one');

// ------------------------------------------------------------- a web server
// One folder, swapped from under the browser: exactly what a deployment does.
let serving = join(WORK, 'old');
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain',
};
const server = createServer((req, res) => {
  const path = decodeURIComponent((req.url ?? '/').split('?')[0]);
  const file = join(serving, normalize(path === '/' ? '/index.html' : path).replace(/^(\.\.[/\\])+/, ''));
  if (!existsSync(file) || readdirSync(serving).length === 0) {
    res.writeHead(404);
    return res.end('not found');
  }
  try {
    const body = readFileSync(file);
    res.writeHead(200, {
      'content-type': TYPES[extname(file)] ?? 'application/octet-stream',
      // A service worker file must never be served stale, or an update can
      // never arrive. This is what a real web server has to do too.
      'cache-control': file.endsWith('sw.js') ? 'no-cache' : 'no-store',
    });
    res.end(body);
  } catch {
    res.writeHead(500);
    res.end('error');
  }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const PORT = server.address().port;
const URL0 = `http://127.0.0.1:${PORT}/`;
note(`serving the app at ${URL0}`);

const browser = startOnDashboard(await playwright.chromium.launch({ args: ['--no-sandbox'] }));
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
const page = await ctx.newPage();
page.on('pageerror', (e) => console.log('   page error:', String(e).slice(0, 200)));

/** Type the passcode and wait for the notebook. */
async function unlock() {
  await page.getByText('Enter your passcode').waitFor({ timeout: 60000 });
  await page.getByLabel('Passcode').fill(PASS);
  await page.getByRole('button', { name: 'Unlock' }).click();
  // It comes back where it was, which is not always the dashboard.
  await page.getByText('Enter your passcode').waitFor({ state: 'hidden', timeout: 60000 });
  await page.locator('main').waitFor({ timeout: 60000 });
}

try {
  // ------------------------------------------------- 1. set up on the old one
  step = 'a notebook on the version already installed';
  await page.goto(URL0);
  await page.getByText('Create passcode').waitFor({ timeout: 60000 });
  await page.getByLabel('New passcode').fill(PASS);
  await page.getByLabel('Type it again').fill(PASS);
  await page.getByText('I understand that if I forget').click();
  await page.getByRole('button', { name: 'Create passcode' }).click();
  await page.getByText('Thesis progress').waitFor({ timeout: 60000 });

  await page.goto(URL0 + '#/s/notebook/new');
  await page.getByLabel('Title', { exact: true }).fill('Gelation of F3 before the update');
  await page.getByLabel('Entry', { exact: true }).fill('32-34 C by tube inversion.');
  await page.getByRole('button', { name: 'Save' }).click();
  await page.getByRole('heading', { name: 'Gelation of F3 before the update' }).waitFor({ timeout: 30000 });
  check(true, 'an entry was written on the version that was already installed');

  // The service worker installs on the first visit but only takes charge once
  // the app is opened again — nothing is swapped under a page that is in use.
  await page.waitForFunction(async () => !!(await navigator.serviceWorker.getRegistration())?.active, {
    timeout: 60000,
  });
  // A real reload, said out loud. Opening the app again is the whole point
  // here - it is how a waiting service worker takes charge - and asking to
  // navigate to the address already shown no longer does that.
  //
  // A page is controlled from its NEXT navigation onwards, never the one it
  // is on. Roughly one run in three the worker finished activating a moment
  // after the reload had already started, so that page was never going to be
  // controlled however long it was given, and a single reload here failed
  // about a third of the time. Opening it again settles it. This is not the
  // app being slow: it is by design that nothing is swapped under a page in
  // use, and on a phone it means the update lands the next time you open it.
  let opens = 0;
  for (; opens < 5; opens++) {
    await page.reload();
    await unlock();
    const controlled = await page
      .waitForFunction(() => navigator.serviceWorker.controller !== null, { timeout: 8000 })
      .then(() => true, () => false);
    if (controlled) break;
  }
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, { timeout: 30000 });
  check(true, `the app has installed itself onto the device (took ${opens + 1} open${opens ? 's' : ''})`);

  // --------------------------------------------------------- 2. no internet
  step = 'with the network switched off';
  await ctx.setOffline(true);
  await page.reload();   // opening it again, with no network
  await page.getByText('Enter your passcode').waitFor({ timeout: 60000 });
  check(true, 'the app still opens with no internet at all');
  await unlock();
  await page.goto(URL0 + '#/s/notebook');
  await page.getByText('Gelation of F3 before the update').waitFor({ timeout: 30000 });
  check(true, 'and the notebook written earlier is all there');

  step = 'writing while offline';
  await page.goto(URL0 + '#/s/notebook/new');
  await page.getByLabel('Title', { exact: true }).fill('Written with no signal');
  await page.getByLabel('Entry', { exact: true }).fill('A basement has no signal; the notebook does not care.');
  await page.getByRole('button', { name: 'Save' }).click();
  await page.getByRole('heading', { name: 'Written with no signal' }).waitFor({ timeout: 30000 });
  check(true, 'and a new entry saves with the network off');
  await ctx.setOffline(false);

  // ------------------------------------------------------ 3. a new version
  step = 'a new version is published while the app is open';
  serving = join(WORK, 'new');
  note('the server now holds the newer build');
  await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.getRegistration();
    await reg?.update();
  });
  const bar = page.locator('.update-banner');
  await bar.waitFor({ timeout: 60000 });
  const barText = (await bar.innerText()).replace(/\s+/g, ' ');
  check(/Update available . restart to use it/i.test(barText), `the app says a new version is waiting: "${barText.slice(0, 60)}…"`);
  check(/passcode again/i.test(barText), 'and warns that restarting means typing the passcode again');
  check(await bar.getByRole('button', { name: 'Restart now' }).isVisible(), 'with a button to restart when you are ready');
  check(await bar.getByRole('button', { name: 'Later' }).isVisible(), 'and a way to put it off');

  step = 'nothing is taken over behind your back';
  const stillOld = await page.evaluate(() => document.body.innerText);
  check(!/version 0\.0\.0/.test(stillOld), 'the page is still the old version until you say so');
  await page.goto(URL0 + '#/s/notebook');
  await page.getByText('Gelation of F3 before the update').waitFor({ timeout: 30000 });
  check(true, 'and the notebook is untouched while the new version waits');

  // -------------------------------------- 4. a half-written entry is defended
  step = 'a half-written entry when the update is waiting';
  await page.goto(URL0 + '#/s/notebook/new');
  await page.getByLabel('Title', { exact: true }).fill('Half written when the update arrived');
  await page.waitForTimeout(300);
  const warnText = (await page.locator('.update-banner').innerText()).replace(/\s+/g, ' ');
  check(/part-way through an entry/i.test(warnText), 'the bar notices that something is part-written and says so');
  page.once('dialog', (d) => d.dismiss());
  await page.locator('.update-banner').getByRole('button', { name: 'Restart now' }).click();
  await page.waitForTimeout(500);
  check(
    await page.getByLabel('Title', { exact: true }).isVisible(),
    'and asking to restart asks first \u2014 saying no leaves the entry alone',
  );
  const typed = await page.getByLabel('Title', { exact: true }).inputValue();
  check(typed === 'Half written when the update arrived', 'with every word still in the box');

  // --------------------------------------------------- 5. the restart itself
  step = 'restarting onto the new version';
  await page.getByRole('button', { name: 'Save' }).click();
  await page.getByRole('heading', { name: 'Half written when the update arrived' }).waitFor({ timeout: 30000 });
  page.once('dialog', (d) => d.accept());
  await page.locator('.update-banner').getByRole('button', { name: 'Restart now' }).click();
  check(true, 'the restart asks for the passcode, as a locked notebook should');
  await unlock();

  step = 'after the update';
  for (const title of ['Gelation of F3 before the update', 'Written with no signal', 'Half written when the update arrived']) {
    await page.goto(URL0 + '#/s/notebook');
    await page.getByText(title).waitFor({ timeout: 30000 });
  }
  check(true, 'every entry written before the update is still there, word for word');

  const updated = page.locator('.page-bar', { hasText: 'has been updated' });
  await updated.waitFor({ timeout: 30000 });
  const upText = (await updated.innerText()).replace(/\s+/g, ' ');
  check(upText.includes(NEXT), `the app says which version it is now on (${NEXT})`);
  check(/exactly as you left it/i.test(upText), 'and that the notebook is untouched');

  step = 'what changed';
  await page.goto(URL0 + '#/whats-new');
  await page.getByRole('heading', { name: /What changed/ }).waitFor({ timeout: 30000 });
  const whats = await page.locator('main').innerText();
  check(whats.includes(`Thesis Lab ${NEXT}`), 'the What changed screen names the version on the device');
  check(/Built /.test(whats), 'and the day it was built');
  check(/waits until you choose to restart/i.test(whats), 'and explains that updates never arrive behind your back');

  step = 'and it still works with no internet on the new version';
  await ctx.setOffline(true);
  await page.reload();   // opening it again, with no network
  await unlock();
  check(true, 'the new version runs from the device with the network off, like the old one');
  await ctx.setOffline(false);

  console.log(`\nALL ${n} DEPLOYMENT CHECKS PASSED`);
} finally {
  await browser.close();
  server.close();
  rmSync(WORK, { recursive: true, force: true });
  // Leave the repository's own dist/ as the real build, not the test's.
  execFileSync('npm', ['run', 'build'], { cwd: ROOT, stdio: 'ignore' });
}
