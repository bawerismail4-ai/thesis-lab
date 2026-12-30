/**
 * Photographs, end to end: added, saved, kept through a restart, and looked
 * at properly.
 *
 * WHY THIS SUITE EXISTS SEPARATELY
 * The audit could prove a photograph was stored and listed, but not that one
 * actually appears on screen - the test picture was eight pixels square, and
 * eight pixels prove nothing about a 1200-pixel gel. This drives the real
 * thing: a 1200x900 picture, added through the file chooser, saved, the app
 * restarted, then opened in the lightbox and zoomed.
 *
 *   APP_URL=http://localhost:4173/ node scripts/photo-test.mjs
 *   ENGINE=webkit node scripts/photo-test.mjs      (Safari's own engine)
 */

import { createRequire } from 'node:module';
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

const require = createRequire(import.meta.url);
const { chromium, webkit, firefox } = require('playwright');
const ENGINES = { chromium, webkit, firefox };
const engine = ENGINES[process.env.ENGINE ?? 'chromium'] ?? chromium;
const URL0 = process.env.APP_URL ?? 'http://localhost:4173/';

/**
 * Two stand-ins for gelation photographs, written here rather than kept in
 * the repository.
 *
 * They have to be REAL pictures of a real size. The audit's test picture was
 * eight pixels square, which proved the file was stored and proved nothing
 * about whether a photograph appears on screen. These are 1200x900 and
 * 900x1200 - different shapes, so a swipe between them is visible - with a
 * lit blob and a ruler, which is roughly what a gel in a vial looks like.
 */
function drawPhoto(path, w, h, warm) {
  const rows = [];
  for (let y = 0; y < h; y++) {
    const row = Buffer.alloc(1 + w * 3);
    for (let x = 0; x < w; x++) {
      const d = Math.hypot(x - w / 2, y - h / 2) / Math.hypot(w / 2, h / 2);
      let r = Math.round(22 + 18 * (1 - d));
      let g = Math.round(28 + 22 * (1 - d));
      let b = Math.round(36 + 26 * (1 - d));
      const gd = Math.hypot(x - w * 0.45, y - h * 0.5);
      const rad = Math.min(w, h) * 0.3;
      if (gd < rad) {
        const k = 1 - (gd / rad) ** 2;
        r += Math.round((warm ? 190 : 150) * k);
        g += Math.round((warm ? 120 : 205) * k);
        b += Math.round((warm ? 90 : 190) * k);
      }
      // A ruler along one edge, 24 pixels to a mark.
      if (y > h - 90 && y < h - 50 && x % 24 < 2) r = g = b = 235;
      const i = 1 + x * 3;
      row[i] = Math.min(255, r);
      row[i + 1] = Math.min(255, g);
      row[i + 2] = Math.min(255, b);
    }
    rows.push(row);
  }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE(crc32(body) >>> 0);
    return Buffer.concat([len, body, crcBuf]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // truecolour
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(Buffer.concat(rows))),
    chunk('IEND', Buffer.alloc(0)),
  ]);
  writeFileSync(path, png);
  return path;
}

const CRC = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();
function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return c ^ -1;
}

const scratch = mkdtempSync(join(tmpdir(), 'thesis-photos-'));
const PHOTO = process.env.PHOTO ?? drawPhoto(join(scratch, 'gel-a.png'), 1200, 900, false);
const PHOTO2 = process.env.PHOTO2 ?? drawPhoto(join(scratch, 'gel-b.png'), 900, 1200, true);
const PASS = 'violet kettle maple otter';

let failures = 0;
let step = 'starting';
function check(ok, what) {
  console.log(`  ${ok ? '\u2713' : '\u2717'} ${what}`);
  if (!ok) failures++;
}

for (const f of [PHOTO, PHOTO2]) {
  if (!existsSync(f)) {
    console.error(`No test photograph at ${f}.`);
    process.exit(2);
  }
}

const browser = await engine.launch();
const ctx = await browser.newContext({ viewport: { width: 1180, height: 900 } });
// Skip the arrival stage: this suite is about photographs, not the campus.
await ctx.addInitScript(() => sessionStorage.setItem('thesis-lab-inside', '1'));
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));

try {
  await page.goto(URL0, { waitUntil: 'domcontentloaded' });

  step = 'making a notebook';
  await page.getByLabel('New passcode').fill(PASS);
  await page.getByLabel('Type it again').fill(PASS);
  await page.getByText('I understand that if I forget').click();
  await page.getByRole('button', { name: 'Create passcode' }).click();
  await page.waitForFunction(() => location.hash === '#/hall', null, { timeout: 240000 });

  step = 'adding a photograph to a notebook entry';
  await page.evaluate(() => {
    location.hash = '/s/notebook/new';
  });
  await page.getByRole('button', { name: 'Save' }).waitFor({ timeout: 30000 });
  await page.getByLabel('Title', { exact: true }).fill('Gelation at 15 minutes');
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Add photos' }).click();
  (await chooser).setFiles(PHOTO);
  await page.locator('.photos .ph img').first().waitFor({ timeout: 30000 });
  check(true, 'the photograph is added and a small copy appears straight away');
  await page.getByRole('button', { name: 'Save' }).click();
  await page.waitForFunction(() => !location.hash.endsWith('/new'), null, { timeout: 30000 });

  step = 'the photograph survives the app being closed';
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.getByLabel('Passcode').fill(PASS);
  await page.getByRole('button', { name: 'Unlock' }).click();
  await page.getByRole('button', { name: 'Unlock' }).waitFor({ state: 'detached', timeout: 240000 });
  await page.evaluate(() => {
    location.hash = '/s/notebook';
  });
  await page.getByText('Gelation at 15 minutes').first().click();
  const thumb = page.locator('.photos .ph-open').first();
  await thumb.waitFor({ timeout: 30000 });
  check(true, 'and is still on the entry after the app is restarted');

  step = 'opening the photograph';
  await thumb.click();
  const lb = page.locator('.lb');
  await lb.waitFor({ timeout: 30000 });
  check(await page.getByRole('dialog', { name: /Photograph:/ }).isVisible(), 'it opens inside the app, not in another tab');

  // The real question the audit could not answer: does the picture itself
  // actually draw? A broken image has a natural width of nought.
  await page.waitForFunction(
    () => {
      const i = document.querySelector('.lb-stage img');
      return i instanceof HTMLImageElement && i.complete && i.naturalWidth > 500;
    },
    null,
    { timeout: 30000 },
  );
  const size = await page.evaluate(() => {
    const i = document.querySelector('.lb-stage img');
    const r = i.getBoundingClientRect();
    return { nat: i.naturalWidth, natH: i.naturalHeight, w: Math.round(r.width), h: Math.round(r.height) };
  });
  check(size.nat >= 1000, `the full picture is there, not the small copy (${size.nat}x${size.natH} pixels)`);
  check(size.w > 300 && size.h > 200, `and it is drawn at a size you can see (${size.w}x${size.h} on screen)`);

  step = 'zooming';
  await page.getByRole('button', { name: 'Zoom in' }).click();
  await page.getByRole('button', { name: 'Zoom in' }).click();
  const mag = await page.locator('.lb-mag').innerText();
  check(/2\.2|2\.3|2\.2\d/.test(mag) || parseFloat(mag) > 1.5, `zooming in says how close you are (${mag.trim()})`);
  const moved = await page.evaluate(() => {
    const t = getComputedStyle(document.querySelector('.lb-stage img')).transform;
    return t && t !== 'none';
  });
  check(moved, 'and the picture really is magnified, not just labelled');

  step = 'the scale bar';
  check(
    /Not calibrated/.test(await page.locator('.lb-foot').innerText()),
    'an uncalibrated photograph says so, instead of showing a bar that would be a lie',
  );

  step = 'swiping between photographs';
  {
    // A fresh entry carrying two photographs, which is what a swipe needs.
    await page.keyboard.press('Escape');
    await lb.waitFor({ state: 'detached', timeout: 15000 });
    await page.evaluate(() => {
      location.hash = '/s/notebook/new';
    });
    await page.getByRole('button', { name: 'Save' }).waitFor({ timeout: 30000 });
    await page.getByLabel('Title', { exact: true }).fill('Gelation, two views');
    const c2 = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'Add photos' }).click();
    // The chooser takes both at once, so they land on one entry.
    (await c2).setFiles([PHOTO, PHOTO2]);
    await page.waitForFunction(() => document.querySelectorAll('.photos .ph img').length >= 2, null, { timeout: 60000 });
    await page.getByRole('button', { name: 'Save' }).click();
    await page.waitForFunction(() => !location.hash.endsWith('/new'), null, { timeout: 30000 });

    await page.locator('.photos .ph-open').first().click();
    await lb.waitFor({ timeout: 30000 });
    const before = (await page.locator('.lb-count').innerText()).trim();
    const box = await page.locator('.lb-stage').boundingBox();
    const y = box.y + box.height / 2;
    await page.mouse.move(box.x + box.width * 0.75, y);
    await page.mouse.down();
    for (let i = 1; i <= 8; i++) await page.mouse.move(box.x + box.width * 0.75 - i * 28, y);
    await page.mouse.up();
    await page.waitForTimeout(600);
    const after = (await page.locator('.lb-count').innerText()).trim();
    check(before !== after, `swiping sideways moves to the next photograph (${before} then ${after})`);

    const names = await page.locator('.lb-name').innerText();
    check(names.length > 0, 'and the new photograph names itself');
  }

  step = 'getting back out';
  // A photograph just swiped to is already fitted, so Fit is correctly
  // disabled: zoom in first, then put it back.
  check(await page.getByRole('button', { name: 'Fit' }).isDisabled(), 'Fit is offered only when there is something to undo');
  await page.getByRole('button', { name: 'Zoom in' }).click();
  await page.getByRole('button', { name: 'Fit' }).click();
  check(!(await page.locator('.lb-mag').count()), 'and Fit puts it back');
  await page.keyboard.press('Escape');
  await lb.waitFor({ state: 'detached', timeout: 15000 });
  check(true, 'and Escape closes it');

  step = 'nothing broke';
  check(errors.length === 0, `no errors on any of it${errors.length ? `: ${errors[0]}` : ''}`);
} catch (err) {
  console.error(`\nFAILED at: ${step}\n${err?.message ?? err}`);
  failures++;
} finally {
  await browser.close();
}

if (failures) {
  console.error(`\n${failures} photograph check${failures === 1 ? '' : 's'} failed.`);
  process.exit(1);
}
console.log('\nALL PHOTOGRAPH CHECKS PASSED');
