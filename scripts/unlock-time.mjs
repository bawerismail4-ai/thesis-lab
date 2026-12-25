// How long does unlocking really take at two million rounds?
//
// Measured end to end through the real app, on a phone-sized context, with the
// processor slowed down to stand in for a mid-range phone. The key derivation
// itself is native code and the CPU throttle does not touch it (measured and
// reported separately below), so the figures are given as two parts: the key
// work, and everything else.
import { createRequire } from 'node:module';
import { startOnDashboard } from './home.mjs';
const { chromium, devices } = createRequire(import.meta.url)('playwright');

const URL0 = process.env.APP_URL ?? 'http://localhost:4173/';
const PASS = 'violet kettle maple otter';
const ENTRIES = Number(process.env.ENTRIES ?? 60);
const SLOW = Number(process.env.SLOW ?? 6);

const browser = startOnDashboard(await chromium.launch());
const phone = { ...devices['iPhone 13'], deviceScaleFactor: 1 };
delete phone.defaultBrowserType;
const ctx = await browser.newContext(phone);
const page = await ctx.newPage();
const real = page.goto.bind(page);
page.goto = async (u, o) => (page.url() === u ? undefined : real(u, o));

await real(URL0);
await page.getByText('Create passcode').waitFor();
await page.getByLabel('New passcode').fill(PASS);
await page.getByLabel('Type it again').fill(PASS);
await page.getByText('I understand that if I forget').click();
await page.getByRole('button', { name: 'Create passcode' }).click();
await page.getByText('Thesis progress').waitFor({ timeout: 60_000 });

// Give it something to open.
for (let i = 0; i < ENTRIES; i++) {
  await page.goto(URL0 + '#/s/notebook/new');
  await page.getByLabel('Title', { exact: true }).fill(`Run ${i + 1}`);
  await page.getByRole('button', { name: 'Save' }).click();
  await page.getByRole('heading', { name: `Run ${i + 1}` }).waitFor({ timeout: 20_000 });
}

const rounds = await page.evaluate(
  () =>
    new Promise((done) => {
      const open = indexedDB.open('thesis-lab');
      open.onsuccess = () => {
        const tx = open.result.transaction('meta');
        const get = tx.objectStore('meta').get('kdf');
        get.onsuccess = () => done(get.result?.value?.iterations ?? null);
        get.onerror = () => done(null);
      };
      open.onerror = () => done(null);
    }),
);

const cdp = await ctx.newCDPSession(page);

async function timeUnlock(rate) {
  await cdp.send('Emulation.setCPUThrottlingRate', { rate });
  await page.goto(URL0 + '#/settings');
  await page.getByRole('button', { name: 'Lock', exact: true }).click();
  await page.getByLabel('Passcode', { exact: true }).waitFor({ timeout: 30_000 });
  await page.getByLabel('Passcode', { exact: true }).fill(PASS);
  const t0 = Date.now();
  await page.getByRole('button', { name: 'Unlock' }).click();
  await page.getByRole('button', { name: 'Lock', exact: true }).waitFor({ timeout: 120_000 });
  const ms = Date.now() - t0;
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  return ms;
}

async function timeKdf(rate, iterations) {
  await cdp.send('Emulation.setCPUThrottlingRate', { rate });
  const ms = await page.evaluate(async (it) => {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode('violet kettle maple otter'), 'PBKDF2', false, ['deriveBits']);
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const t = performance.now();
    await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: it, hash: 'SHA-256' }, base, 256);
    return performance.now() - t;
  }, iterations);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  return ms;
}

const out = [];
const med = (xs) => xs.slice().sort((a, b) => a - b)[Math.floor(xs.length / 2)];

out.push(`entries in the notebook: ${ENTRIES}`);
out.push(`rounds stored on this device: ${Number(rounds).toLocaleString('en-GB')}`);

const full1 = [];
for (let i = 0; i < 3; i++) full1.push(await timeUnlock(1));
out.push(`unlock, processor at full speed: ${med(full1)} ms (${full1.join(', ')})`);

const slowN = [];
for (let i = 0; i < 3; i++) slowN.push(await timeUnlock(SLOW));
out.push(`unlock, processor ${SLOW}x slower: ${med(slowN)} ms (${slowN.join(', ')})`);

const k1 = [];
for (let i = 0; i < 3; i++) k1.push(await timeKdf(1, 2_000_000));
out.push(`the key work alone, 2,000,000 rounds, full speed: ${med(k1).toFixed(0)} ms`);
const kS = [];
for (let i = 0; i < 3; i++) kS.push(await timeKdf(SLOW, 2_000_000));
out.push(`the key work alone, 2,000,000 rounds, ${SLOW}x slower: ${med(kS).toFixed(0)} ms (native code; the throttle does not reach it)`);
const kOld = [];
for (let i = 0; i < 3; i++) kOld.push(await timeKdf(1, 600_000));
out.push(`the key work alone, 600,000 rounds (the old figure): ${med(kOld).toFixed(0)} ms`);

// Does the "working out the key" message appear when it is slow?
await cdp.send('Emulation.setCPUThrottlingRate', { rate: SLOW });
await page.goto(URL0 + '#/settings');
await page.getByRole('button', { name: 'Lock', exact: true }).click();
await page.getByLabel('Passcode', { exact: true }).fill(PASS);
await page.getByRole('button', { name: 'Unlock' }).click();
let sawBar = false;
try {
  await page.getByText(/Working out the key/).waitFor({ timeout: 3000 });
  sawBar = true;
} catch {}
await page.getByRole('button', { name: 'Lock', exact: true }).waitFor({ timeout: 120_000 });
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
out.push(`the "working out the key" message shows while it waits: ${sawBar ? 'yes' : 'no (it finished first)'}`);

console.log('\n' + out.join('\n') + '\n');
await browser.close();
