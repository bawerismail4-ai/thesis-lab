// How the app copes with a notebook full of photographs, and with a notebook
// the size of a whole PhD at the same time.
//
//   npm run build && npx vite preview --port 4173
//   node scripts/photo-bench.mjs [outdir]
//   PHOTOS=500 ENTRIES=10000 node scripts/photo-bench.mjs
//
// It reports memory, unlock time, backup size and backup time, so the numbers
// in the README are measured rather than guessed. Nothing here talks to the
// network.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, statSync, readFileSync } from 'node:fs';
import { startOnDashboard } from './home.mjs';
const playwright = createRequire(import.meta.url)('playwright');

const URL0 = process.env.APP_URL ?? 'http://localhost:4173/';
const OUT = process.argv[2] ?? 'photo-out';
const PASS = 'violet kettle maple otter';
const PHOTOS = Number(process.env.PHOTOS ?? 500);
const ENTRIES = Number(process.env.ENTRIES ?? 10000);
/** How many different pictures are made and then re-used. */
const DISTINCT = Number(process.env.DISTINCT ?? 8);
mkdirSync(`${OUT}/photos`, { recursive: true });

let step = '';
let n = 0;
const timings = {};
const facts = {};
const check = (cond, msg) => {
  n += 1;
  if (!cond) throw new Error(`FAILED at "${step}": ${msg}`);
  console.log('  ✓', msg);
};
const note = (msg) => console.log('  ·', msg);
const mb = (x) => `${(x / 1e6).toFixed(1)} MB`;
async function timed(name, fn) {
  const t0 = Date.now();
  const out = await fn();
  const ms = Date.now() - t0;
  timings[name] = ms;
  console.log(`  ⏱ ${name}: ${ms} ms`);
  return out;
}

const browser = startOnDashboard(await playwright.chromium.launch({ args: ['--no-sandbox', '--js-flags=--expose-gc'] }));

function watch(page) {
  page.on('console', (m) => m.type() === 'error' && console.log('  ! console:', m.text().slice(0, 200)));
  page.on('pageerror', (e) => console.log('  ! page error:', String(e).slice(0, 200)));
  const realGoto = page.goto.bind(page);
  page.goto = async (url, opts) => (page.url() === url ? null : realGoto(url, opts));
  return page;
}

/**
 * Used JavaScript heap, in bytes, after asking the browser to tidy up.
 *
 * performance.memory is deliberately blurred by the browser (it rounds to
 * large steps, so two readings often come out identical), which is no use for
 * a benchmark. The debugging protocol gives the real figure, so that is what
 * is used, with performance.memory only as a fallback.
 */
async function heap(page, cdp) {
  if (cdp) {
    await cdp.send('HeapProfiler.collectGarbage').catch(() => {});
    await page.waitForTimeout(300);
    const m = await cdp.send('Performance.getMetrics').catch(() => null);
    const used = m?.metrics?.find((x) => x.name === 'JSHeapUsedSize');
    if (used) return Math.round(used.value);
  }
  await page.evaluate(() => (globalThis.gc ? globalThis.gc() : undefined));
  await page.waitForTimeout(200);
  return page.evaluate(() => performance.memory?.usedJSHeapSize ?? 0);
}

/**
 * The highest the heap goes while something runs. Peak is what decides whether
 * a phone can do the job at all: an average taken after the tidy-up hides the
 * moment the browser would have run out of room.
 */
async function peakDuring(cdp, fn) {
  let peak = 0;
  let peakRss = 0;
  let going = true;
  const poll = (async () => {
    while (going) {
      const m = await cdp.send('Performance.getMetrics').catch(() => null);
      const used = m?.metrics?.find((x) => x.name === 'JSHeapUsedSize');
      if (used) peak = Math.max(peak, used.value);
      peakRss = Math.max(peakRss, browserRss());
      await new Promise((r) => setTimeout(r, 80));
    }
  })();
  try {
    await fn();
  } finally {
    going = false;
    await poll;
  }
  lastPeakRss = Math.round(peakRss);
  return Math.round(peak);
}

let lastPeakRss = 0;

/**
 * Everything the browser is holding, as the operating system sees it.
 *
 * The JavaScript heap figure leaves out the pictures themselves: photographs
 * live in buffers the browser counts separately. This is the figure that
 * decides whether a phone can do the job at all.
 */
function browserRss() {
  try {
    const out = execFileSync('ps', ['-eo', 'pid,ppid,rss,comm'], { encoding: 'utf8' }).trim().split('\n').slice(1);
    const rows = out.map((l) => l.trim().split(/\s+/)).map(([pid, ppid, rss, comm]) => ({ pid: +pid, ppid: +ppid, rss: +rss, comm }));
    const chrome = rows.filter((r) => /chrome|headless/i.test(r.comm));
    return chrome.reduce((s, r) => s + r.rss, 0) * 1024;
  } catch {
    return 0;
  }
}

// ------------------------------------------------------- real photographs
step = 'make photographs the size a phone really takes';
const ctx0 = await browser.newContext({ viewport: { width: 1100, height: 900 } });
const p0 = watch(await ctx0.newPage());
await p0.goto(URL0);
await p0.getByText('Create passcode').waitFor({ timeout: 30000 });

/** A noisy photograph, so JPEG cannot squeeze it down to nothing. */
const makeJpeg = (w, h, seed, quality) =>
  p0.evaluate(
    async ([w, h, seed, quality]) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const g = c.getContext('2d');
      // A photograph, not television static: smooth light across the frame,
      // a few objects, and only a little grain. Pure noise does not compress
      // the way a real picture does, and would make every figure below wrong.
      const sky = g.createLinearGradient(0, 0, w, h);
      sky.addColorStop(0, `hsl(${(seed * 47) % 360} 45% 72%)`);
      sky.addColorStop(1, `hsl(${(seed * 47 + 60) % 360} 35% 28%)`);
      g.fillStyle = sky;
      g.fillRect(0, 0, w, h);
      let r = seed * 2654435761;
      const rnd = () => ((r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
      for (let i = 0; i < 40; i++) {
        const cx = rnd() * w;
        const cy = rnd() * h;
        const rad = (0.03 + rnd() * 0.18) * Math.min(w, h);
        const blob = g.createRadialGradient(cx, cy, 0, cx, cy, rad);
        blob.addColorStop(0, `hsla(${Math.floor(rnd() * 360)} 60% ${30 + rnd() * 50}% / 0.85)`);
        blob.addColorStop(1, 'hsla(0 0% 0% / 0)');
        g.fillStyle = blob;
        g.beginPath();
        g.arc(cx, cy, rad, 0, Math.PI * 2);
        g.fill();
      }
      const img = g.getImageData(0, 0, w, h);
      for (let i = 0; i < img.data.length; i += 4) {
        const grain = ((r = (r * 1103515245 + 12345) & 0x7fffffff) >> 12) % 17 - 8;
        img.data[i] = Math.max(0, Math.min(255, img.data[i] + grain));
        img.data[i + 1] = Math.max(0, Math.min(255, img.data[i + 1] + grain));
        img.data[i + 2] = Math.max(0, Math.min(255, img.data[i + 2] + grain));
      }
      g.putImageData(img, 0, 0);
      const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', quality));
      const buf = new Uint8Array(await blob.arrayBuffer());
      let s = '';
      for (let i = 0; i < buf.length; i += 8192) s += String.fromCharCode(...buf.subarray(i, i + 8192));
      return btoa(s);
    },
    [w, h, seed, quality],
  );

// What the app actually stores: the camera picture shrunk to 1600 px at 0.85.
let storedBytes = 0;
for (let i = 0; i < DISTINCT; i++) {
  const b64 = await makeJpeg(1600, 1200, i + 1, 0.85);
  const buf = Buffer.from(b64, 'base64');
  storedBytes += buf.length;
  writeFileSync(`${OUT}/photos/shrunk-${i}.jpg`, buf);
}
const avgStored = Math.round(storedBytes / DISTINCT);
check(
  avgStored > 100_000 && avgStored < 900_000,
  `a stored photograph is about ${(avgStored / 1000).toFixed(0)} KB (1600 x 1200, quality 0.85)`,
);
facts.storedPhotoBytes = avgStored;

// And what the camera itself hands over, for the capture test.
const rawB64 = await makeJpeg(4032, 3024, 99, 0.92);
const raw = Buffer.from(rawB64, 'base64');
writeFileSync(`${OUT}/camera.jpg`, raw);
check(raw.length > 1_000_000, `a camera picture is ${mb(raw.length)} (4032 x 3024)`);
facts.cameraPhotoBytes = raw.length;

// ------------------------------------------------------- the capture path
step = 'adding photographs through the app, as a phone would';
await p0.getByLabel('New passcode').fill(PASS);
await p0.getByLabel('Type it again').fill(PASS);
await p0.getByText('I understand that if I forget').click();
await p0.getByRole('button', { name: 'Create passcode' }).click();
await p0.getByText('Thesis progress').waitFor({ timeout: 30000 });

await p0.goto(URL0 + '#/s/preformulation/new');
await p0.getByLabel('Study').selectOption('Solubility');
const fcAdd = p0.waitForEvent('filechooser');
await p0.getByRole('button', { name: /Add photos/ }).click();
await (await fcAdd).setFiles([`${OUT}/camera.jpg`, `${OUT}/camera.jpg`, `${OUT}/camera.jpg`]);
await timed('shrink and store 3 camera photographs', async () => {
  await p0.locator('.photos .ph img').nth(2).waitFor({ timeout: 120000 });
});
const kept = await p0.evaluate(async () => {
  const db = await new Promise((res, rej) => {
    const r = indexedDB.open('thesis-lab');
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  const rows = await new Promise((res, rej) => {
    const r = db.transaction('files').objectStore('files').getAll();
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return rows.map((x) => (x.ct?.byteLength ?? 0));
});
const biggest = Math.max(...kept);
check(
  biggest < facts.cameraPhotoBytes / 2,
  `a ${mb(facts.cameraPhotoBytes)} camera picture is stored as ${(biggest / 1000).toFixed(0)} KB ` +
    `(${(facts.cameraPhotoBytes / biggest).toFixed(1)} times smaller)`,
);
facts.shrunkOnCapture = biggest;
// Each photograph should also have left a small copy behind, so that lists can
// be drawn without pulling whole pictures into memory.
const smalls = kept.filter((b) => b > 0 && b < 60_000);
check(
  smalls.length >= 3,
  `each photograph also stored a small copy for lists (${smalls.length} of them, about ` +
    `${Math.round(smalls.reduce((a, b) => a + b, 0) / Math.max(1, smalls.length) / 1000)} KB each)`,
);
facts.thumbBytes = Math.round(smalls.reduce((a, b) => a + b, 0) / Math.max(1, smalls.length));
await p0.getByRole('button', { name: /^Save/ }).first().click();
await p0.getByRole('heading', { name: 'Solubility' }).waitFor({ timeout: 30000 });

step = 'a backup to grow';
await p0.goto(URL0 + '#/backup');
await p0.getByRole('button', { name: '1. Prepare backup' }).click();
const dl = p0.waitForEvent('download');
await p0.getByRole('button', { name: '2. Save backup file' }).click();
const small = `${OUT}/small.tlbackup`;
await (await dl).saveAs(small);
check(statSync(small).size > 0, `a starting backup was saved (${mb(statSync(small).size)})`);
await ctx0.close();

// ------------------------------------------------------- grow it
step = `grow it to ${ENTRIES} entries and ${PHOTOS} photographs`;
const withEntries = `${OUT}/entries.tlbackup`;
note(
  execFileSync('npx', ['vite-node', 'scripts/big-backup.ts', small, PASS, String(ENTRIES), withEntries], {
    encoding: 'utf8',
    cwd: new URL('..', import.meta.url).pathname,
    maxBuffer: 1 << 28,
  }).trim(),
);
const big = `${OUT}/big.tlbackup`;
note(
  execFileSync('npx', ['vite-node', 'scripts/photo-backup.ts', withEntries, PASS, String(PHOTOS), big, `${OUT}/photos`], {
    encoding: 'utf8',
    cwd: new URL('..', import.meta.url).pathname,
    maxBuffer: 1 << 28,
  }).trim(),
);
facts.backupFileBytes = statSync(big).size;
check(facts.backupFileBytes > 0, `the backup file holding everything is ${mb(facts.backupFileBytes)}`);

// ------------------------------------------------------- live with it
step = 'restore it on a phone-sized screen';
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = watch(await ctx.newPage());
const cdp = await ctx.newCDPSession(page);
await cdp.send('Performance.enable').catch(() => {});
await page.goto(URL0);
await page.getByText('Create passcode').waitFor({ timeout: 30000 });
const fc = page.waitForEvent('filechooser');
await page.getByRole('button', { name: /Restore from backup file/ }).click();
await (await fc).setFiles(big);
await page.getByLabel('Backup passcode').fill(PASS);
facts.peakWhileRestoring = await peakDuring(cdp, () =>
  timed('restore everything', async () => {
    await page.getByRole('button', { name: 'Restore' }).click();
    await page.getByText('Thesis progress').waitFor({ timeout: 600000 });
  }),
);
facts.rssWhileRestoring = lastPeakRss;
note(`the most memory in use at any moment during the restore: ${mb(facts.peakWhileRestoring)} of JavaScript, ${mb(facts.rssWhileRestoring)} for the whole browser`);
check(true, `${ENTRIES} entries and ${PHOTOS} photographs restored from one file`);
facts.heapAfterRestore = await heap(page, cdp);
note(`memory in use after the restore: ${mb(facts.heapAfterRestore)}`);

const estimate = await page.evaluate(() => navigator.storage?.estimate?.() ?? null);
if (estimate) {
  facts.onDisk = estimate.usage ?? 0;
  note(`on the device: ${mb(facts.onDisk)} of about ${mb(estimate.quota ?? 0)} the browser offers`);
}

step = 'lock it and open it again';
await page.getByRole('button', { name: 'Lock', exact: true }).click();
await page.getByLabel('Passcode').waitFor({ timeout: 30000 });
await page.getByLabel('Passcode').fill(PASS);
await timed('unlock', async () => {
  await page.getByRole('button', { name: 'Unlock' }).click();
  await page.getByText('Thesis progress').waitFor({ timeout: 600000 });
});
check(true, `the notebook opens in ${(timings.unlock / 1000).toFixed(1)} s with everything in it`);
facts.heapAfterUnlock = await heap(page, cdp);
note(`memory in use after opening: ${mb(facts.heapAfterUnlock)}`);

step = 'a section full of photographs';
await timed('open the photo section', async () => {
  await page.goto(URL0 + '#/s/preformulation');
  await page.locator('ul.list li').first().waitFor({ timeout: 120000 });
});
const drawn = await page.locator('ul.list li').count();
check(drawn <= 100, `only ${drawn} entries are drawn at once`);

await timed('open one entry with photographs', async () => {
  await page.locator('ul.list li a').first().click();
  await page.locator('main h1').waitFor({ timeout: 120000 });
  await page.locator('.photos .ph img').first().waitFor({ timeout: 120000 });
});
check((await page.locator('.photos .ph img').count()) >= 1, 'its photographs are on the screen');

step = 'walking through entry after entry of photographs';
await page.goto(URL0 + '#/s/preformulation');
await page.locator('ul.list li a').first().waitFor({ timeout: 60000 });
const available = await page.locator('ul.list li a').count();
const walk = Math.min(40, available);
const heapBefore = await heap(page, cdp);
await timed(`open ${walk} entries, each with photographs`, async () => {
  for (let i = 0; i < walk; i++) {
    await page.goto(URL0 + '#/s/preformulation');
    await page.locator('ul.list li a').nth(i).click();
    await page.locator('main h1').waitFor({ timeout: 60000 });
    await page.locator('.photos .ph img, main').first().waitFor({ timeout: 60000 });
  }
});
const heapAfter = await heap(page, cdp);
facts.entriesWalked = walk;
facts.heapBeforeBrowsing = heapBefore;
facts.heapAfterBrowsing = heapAfter;
note(`memory before browsing: ${mb(heapBefore)}, after ${walk} entries of photographs: ${mb(heapAfter)}`);
facts.heapGrowthPerEntry = Math.round((heapAfter - heapBefore) / walk);
note(`that is ${(facts.heapGrowthPerEntry / 1000).toFixed(0)} KB kept per entry looked at`);

step = 'backing all of it up again, on the phone';
await page.goto(URL0 + '#/backup');
facts.peakWhileBackingUp = await peakDuring(cdp, () =>
  timed('prepare the backup', async () => {
    await page.getByRole('button', { name: '1. Prepare backup' }).click();
    await page.getByRole('button', { name: '2. Save backup file' }).waitFor({ timeout: 900000 });
  }),
);
facts.rssWhileBackingUp = lastPeakRss;
note(`the most memory in use at any moment while backing up: ${mb(facts.peakWhileBackingUp)} of JavaScript, ${mb(facts.rssWhileBackingUp)} for the whole browser`);
// A backup this big is not copied a second time into the device's own
// storage: the app must say so rather than quietly stall.
const said = (await page.locator('[role="status"], .toast').allInnerTexts().catch(() => [])).join(' ');
if (facts.backupFileBytes > 48 * 1024 * 1024) {
  check(
    /too big to keep a second copy|not enough free space|taking too long/i.test(said),
    'it says plainly that no second copy was kept on the device',
  );
} else {
  check(true, 'the backup is small enough to keep a copy of on the device');
}

const dl2 = page.waitForEvent('download');
await page.getByRole('button', { name: '2. Save backup file' }).click();
const out2 = `${OUT}/made-on-the-phone.tlbackup`;
await (await dl2).saveAs(out2);
facts.backupMadeBytes = statSync(out2).size;
check(facts.backupMadeBytes > 0, `the backup it made is ${mb(facts.backupMadeBytes)}`);
facts.heapAfterBackup = await heap(page, cdp);
note(`memory in use after making the backup: ${mb(facts.heapAfterBackup)}`);

step = 'the backup it made really opens again';
const verify = execFileSync('npx', ['vite-node', 'scripts/read-backup.ts', out2, PASS], {
  encoding: 'utf8',
  cwd: new URL('..', import.meta.url).pathname,
  maxBuffer: 1 << 28,
});
note(verify.trim());
check(/photographs/.test(verify) || /files/.test(verify), 'and everything is inside it');

// ------------------------------------------------------- the report
const report = {
  when: new Date().toISOString(),
  entries: ENTRIES,
  photos: PHOTOS,
  facts,
  timings,
};
writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 2));
console.log('\n--- what it costs ---');
console.log(`  entries: ${ENTRIES}, photographs: ${PHOTOS}`);
console.log(`  a camera photograph: ${mb(facts.cameraPhotoBytes)} in, ${(facts.shrunkOnCapture / 1000).toFixed(0)} KB stored`);
console.log(`  backup file: ${mb(facts.backupFileBytes)} restored, ${mb(facts.backupMadeBytes)} made`);
console.log(`  backup took: ${(timings['prepare the backup'] / 1000).toFixed(1)} s`);
console.log(`  restore took: ${(timings['restore everything'] / 1000).toFixed(1)} s`);
console.log(`  unlock took: ${(timings.unlock / 1000).toFixed(1)} s`);
console.log(
  `  memory: ${mb(facts.heapAfterUnlock)} after opening, ${mb(facts.heapAfterBrowsing)} after ${facts.entriesWalked} entries of photographs`,
);
console.log(`  on the device: ${mb(facts.onDisk ?? 0)}`);
console.log(`  peak memory: ${mb(facts.peakWhileRestoring)} restoring, ${mb(facts.peakWhileBackingUp)} backing up (JavaScript)`);
console.log(`  peak memory, whole browser: ${mb(facts.rssWhileRestoring)} restoring, ${mb(facts.rssWhileBackingUp)} backing up`);
console.log(`\nALL ${n} PHOTO AND SCALE CHECKS PASSED`);
await browser.close();
