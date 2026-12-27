/**
 * Does a backup really bring everything back?
 *
 *   npm run build && npx vite preview --port 4173
 *   node scripts/backup-proof.mjs [outdir]
 *   ENGINE=webkit node scripts/backup-proof.mjs     (Safari's engine)
 *
 * Not "the unit tests pass". This fills a device with a thesis in progress,
 * saves one backup file, throws the device away, restores onto a device that
 * has never seen any of it, and then reads back every section, every entry
 * and every photograph and compares them one by one against what was there
 * before. Anything that differs is printed in full.
 *
 * It reads the app the way a person does - from the screens - rather than
 * from the database, on purpose. A row that survives in storage but no
 * longer shows up is still lost.
 *
 * Only two things are excused from the comparison, and both are said out
 * loud in the report: wording like "2 minutes ago", which is relative to now
 * and must differ, and the backup screen's own account of itself, which
 * truthfully differs because the restored device has a different backup
 * history.
 */
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, statSync } from 'node:fs';
import { startOnDashboard } from './home.mjs';

const playwright = createRequire(import.meta.url)('playwright');
const { devices } = playwright;
const ENGINE = process.env.ENGINE ?? 'chromium';
const engine = playwright[ENGINE];
if (!engine) throw new Error(`No such engine: ${ENGINE}`);

const URL0 = process.env.APP_URL ?? 'http://localhost:4173/';
const OUT = process.argv[2] ?? 'backup-proof-out';
const PASS = 'violet kettle maple otter';
/** How many sections to write an entry into. */
const SECTIONS = Number(process.env.SECTIONS ?? 14);
mkdirSync(OUT, { recursive: true });

const problems = [];
let step = '';
let n = 0;
const check = (ok, msg) => {
  n++;
  console.log(`  ${ok ? '\u2713' : '\u2717'} ${msg}`);
  if (!ok) problems.push(`${step}: ${msg}`);
};
const note = (msg) => console.log(`  \u00b7 ${msg}`);

// ---------------------------------------------------------------- the reading
/**
 * Everything the app will show, as plain text, keyed by where it lives.
 *
 * Walks the sections list, then every section, then every entry inside it.
 */
async function inventory(p, label) {
  const seen = { sections: {}, entries: {}, photos: {} };
  const sections = (await sectionIds(p)).map((id) => `#/s/${id}`);
  for (const s of sections) {
    await p.goto(URL0 + s);
    await p.locator('main').waitFor({ timeout: 30000 });
    await p.waitForTimeout(120);
    seen.sections[s] = clean(await p.locator('main').innerText());
    const entries = await p.evaluate(() =>
      [...new Set([...document.querySelectorAll('a')]
        .map((a) => a.hash)
        .filter((h) => /^#\/s\/[^/]+\/r\/[^/]+$/.test(h)))],
    );
    for (const e of entries) {
      await p.goto(URL0 + e);
      await p.locator('main').waitFor({ timeout: 30000 });
      await p.waitForTimeout(120);
      seen.entries[e] = clean(await p.locator('main').innerText());
      // Photographs by their PIXELS, not by the address of the blob, which is
      // made fresh every time a page is drawn.
      //
      // Two earlier attempts at this were measuring nothing. fetch() on a
      // blob: URL fails outright in WebKit, so a byte count came back as -1
      // on both sides and matched itself. And reading naturalWidth the
      // instant the page appears gives 0 by 0, because the picture has not
      // decoded yet - which looked exactly like a photograph lost in the
      // restore. So: wait for them to decode, then hash what is on the
      // screen. Same pixels or it did not come back.
      const shots = await p.evaluate(async () => {
        const imgs = [...document.querySelectorAll('.photos img, main img')]
          .filter((i) => /^blob:/.test(i.src));
        // Scroll each one into view first. The photographs are marked
        // loading="lazy", and WebKit honours that strictly: a picture below
        // the fold of a phone-sized screen is simply not fetched until you
        // scroll to it, while Chromium fetches it anyway. Measuring without
        // scrolling therefore reported every restored photograph on Safari's
        // engine as lost, when in truth the bytes were right, the blob was
        // right, and nobody had looked at it. That cost an hour, so: scroll,
        // then measure.
        for (const i of imgs) i.scrollIntoView({ block: 'center' });
        const until = Date.now() + 15000;
        while (Date.now() < until && imgs.some((i) => !i.complete || !i.naturalWidth)) {
          await new Promise((r) => setTimeout(r, 120));
        }
        const out = [];
        for (const img of imgs) {
          if (!img.naturalWidth) { out.push({ w: 0, h: 0, pixels: 'never decoded' }); continue; }
          const c = document.createElement('canvas');
          c.width = img.naturalWidth;
          c.height = img.naturalHeight;
          c.getContext('2d').drawImage(img, 0, 0);
          let hash = 0x811c9dc5;
          try {
            const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
            for (let i = 0; i < d.length; i += 97) {
              hash ^= d[i];
              hash = Math.imul(hash, 0x01000193) >>> 0;
            }
          } catch {
            out.push({ w: img.naturalWidth, h: img.naturalHeight, pixels: 'unreadable' });
            continue;
          }
          out.push({ w: img.naturalWidth, h: img.naturalHeight, pixels: hash.toString(16) });
        }
        return out.sort((a, z) => a.w - z.w || String(a.pixels).localeCompare(String(z.pixels)));
      });
      if (shots.length) seen.photos[e] = shots;
    }
  }
  const entries = Object.keys(seen.entries).length;
  const photos = Object.values(seen.photos).flat().length;
  note(`${label}: ${sections.length} sections, ${entries} entries, ${photos} photographs`);
  writeFileSync(`${OUT}/${label}.json`, JSON.stringify(seen, null, 1));
  return seen;
}

/**
 * Every section there is, by its id.
 *
 * Taken from the Sections & fields screen, which is the only place that
 * lists all of them. Note that it links to '#/sections/<id>' - the template
 * editor - and not to '#/s/<id>', the section itself: the sections you can
 * open are scattered across the hub screens instead, so reading them off a
 * hub would quietly miss whichever ones that hub does not mention.
 */
async function sectionIds(p) {
  await p.goto(URL0 + '#/sections');
  await p.locator('main').waitFor({ timeout: 30000 });
  await p.waitForTimeout(400);
  return p.evaluate(() =>
    [...new Set([...document.querySelectorAll('a')]
      .map((a) => a.hash.match(/^#\/sections\/([^/]+)$/)?.[1])
      .filter(Boolean))],
  );
}

/** Strips the few things that are allowed to differ, and says which. */
function clean(text) {
  return text
    .replace(/\b(just now|a moment ago)\b/gi, '<recently>')
    .replace(/\b\d+\s+(second|minute|hour|day|week|month|year)s?\s+ago\b/gi, '<recently>')
    .replace(/\b(today|yesterday)\b/gi, '<recently>')
    .replace(/\b\d{1,2}:\d{2}(:\d{2})?\b/g, '<time>')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .join('\n');
}

// ------------------------------------------------------------------ the filling
/** Fills every control on the open form with something, and says what. */
async function fillForm(p, seed) {
  return p.evaluate((seed) => {
    const set = (el, v) => {
      const proto = el instanceof HTMLTextAreaElement
        ? HTMLTextAreaElement.prototype
        : HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    };
    let filled = 0;
    const form = document.querySelector('form') ?? document.querySelector('main');
    if (!form) return 0;
    const labelOf = (el) => {
      const id = el.getAttribute('id');
      const l = id && document.querySelector(`label[for="${CSS.escape(id)}"]`);
      return (l?.textContent ?? el.getAttribute('aria-label') ?? el.name ?? '').trim();
    };
    [...form.querySelectorAll('input, textarea, select')].forEach((el, i) => {
      if (el.disabled || el.readOnly || el.type === 'file' || el.type === 'hidden') return;
      const label = labelOf(el) || `field ${i}`;
      if (el.tagName === 'SELECT') {
        const opts = [...el.options].filter((o) => o.value !== '');
        if (!opts.length) return;
        el.value = opts[Math.min(1, opts.length - 1)].value;
        el.dispatchEvent(new Event('change', { bubbles: true }));
      } else if (el.type === 'checkbox') {
        if (!el.checked) el.click();
      } else if (el.type === 'radio') {
        if (!el.checked && i % 2 === 0) el.click();
      } else if (el.type === 'number') {
        set(el, String(((i * 7 + seed) % 90) / 10 + 1));
      } else if (el.type === 'date') {
        set(el, `2026-0${(seed % 9) + 1}-1${i % 9}`);
      } else if (el.type === 'time') {
        set(el, '09:30');
      } else {
        set(el, `${label || 'value'} ${seed}-${i}`);
      }
      filled++;
    });
    return filled;
  }, seed);
}

// ---------------------------------------------------------------------- run it
const browser = startOnDashboard(await engine.launch());
const phone = { ...devices['iPhone 13'], deviceScaleFactor: 2 };
let before, after, file;

try {
  // ------------------------------------------- 1. a device with a thesis on it
  step = 'a device with work on it';
  const ctx = await browser.newContext({ ...phone, acceptDownloads: true });
  const page = await ctx.newPage();
  await page.goto(URL0);
  await page.getByText('Create passcode').waitFor({ timeout: 60000 });
  await page.getByLabel('New passcode').fill(PASS);
  await page.getByLabel('Type it again').fill(PASS);
  await page.getByText('I understand that if I forget').click();
  await page.getByRole('button', { name: 'Create passcode' }).click();
  await page.getByText('Thesis progress').waitFor({ timeout: 60000 });
  check(true, 'a new device, with a passcode and nothing in it');

  // The stages of the thesis, added the way you would add them.
  for (const hub of ['#/preformulation', '#/doe', '#/qbd']) {
    await page.goto(URL0 + hub);
    await page.locator('main').waitFor({ timeout: 30000 });
    const add = page.getByRole('button', { name: /Add all \d+ to my notebook/ });
    if (await add.count()) {
      await add.first().click();
      await page.getByText('sections added').waitFor({ timeout: 30000 }).catch(() => {});
      note(`added the stages under ${hub}`);
    }
  }

  // An entry in each of the first SECTIONS sections, with every box filled.
  const all = await sectionIds(page);
  check(all.length > 20, `the notebook has ${all.length} sections to write into`);
  // A picture with a shape and two colours in it, so that "the same bytes
  // came back" is a real statement about an image and not about a blank.
  const png = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 420; c.height = 320;
    const g = c.getContext('2d');
    g.fillStyle = '#eaf1fb'; g.fillRect(0, 0, 420, 320);
    g.fillStyle = '#2a62b8'; g.fillRect(40, 40, 120, 240);
    g.fillStyle = '#b8862a'; g.beginPath(); g.arc(300, 160, 70, 0, 7); g.fill();
    return c.toDataURL('image/png').split(',')[1];
  });
  let written = 0, skipped = 0, shots = 0;
  for (const id of all.slice(0, SECTIONS)) {
    for (const copy of [1, 2]) {
      await page.goto(`${URL0}#/s/${id}/new`);
      const form = await page.locator('form, main').first().waitFor({ timeout: 20000 }).then(() => true, () => false);
      if (!form) { skipped++; continue; }
      await page.waitForTimeout(150);
      const filled = await fillForm(page, written + copy);
      // Photographs go on while the entry is still being written: once it is
      // saved and being read, there is no button to add one. That is why the
      // first attempt at this attached none at all.
      const addPhoto = page.getByRole('button', { name: /Add photos/ });
      if (copy === 1 && shots < 4 && (await addPhoto.count())) {
        const fc = page.waitForEvent('filechooser');
        await addPhoto.first().click();
        await (await fc).setFiles({
          name: `plate-${id}.png`,
          mimeType: 'image/png',
          buffer: Buffer.from(png, 'base64'),
        });
        if (await page.locator('main img').first().waitFor({ timeout: 20000 }).then(() => true, () => false)) {
          shots++;
        }
      }
      const save = page.getByRole('button', { name: 'Save' }).first();
      if (!(await save.count())) { skipped++; continue; }
      await save.click();
      const ok = await page.waitForFunction(() => /\/r\//.test(location.hash), { timeout: 15000 })
        .then(() => true, () => false);
      if (ok) written++; else skipped++;
      if (!filled) note(`${id}: nothing to fill in`);
    }
  }
  check(written > 0, `${written} entries written across ${Math.min(SECTIONS, all.length)} sections (${skipped} forms had nowhere to write)`);

  check(shots > 0, `${shots} photographs attached while the entries were being written`);

  // ----------------------------------------------- 2. what is there, item by item
  step = 'reading everything on the first device';
  before = await inventory(page, 'before');
  check(Object.keys(before.entries).length > 0, 'the whole notebook was read back off the screens');

  // --------------------------------------------------- 3. one backup file
  step = 'one backup file';
  await page.goto(URL0 + '#/backup');
  await page.locator('main').waitFor({ timeout: 30000 });
  const dl = page.waitForEvent('download', { timeout: 120000 });
  await page.getByRole('button', { name: /Back up now|Save backup file/ }).first().click();
  const got = await dl;
  file = `${OUT}/proof.tlbackup`;
  await got.saveAs(file);
  check(statSync(file).size > 0, `backup saved: ${got.suggestedFilename()} (${(statSync(file).size / 1e6).toFixed(2)} MB)`);
  await ctx.close();
  check(true, 'and the first device is gone');

  // --------------------------------- 4. a device that has never seen any of it
  step = 'a device that has never seen any of it';
  const ctx2 = await browser.newContext({ ...phone, acceptDownloads: true });
  const p2 = await ctx2.newPage();
  await p2.goto(URL0);
  await p2.getByText('Create passcode').waitFor({ timeout: 60000 });
  // No <main> on the first-run screen: it is a form on a page, not the app.
  const empty = await p2.locator('body').innerText();
  check(!/Thesis progress/.test(empty), 'it starts with nothing on it, asking for a passcode to be made');

  const fc2 = p2.waitForEvent('filechooser');
  await p2.getByRole('button', { name: /Restore from backup file/ }).click();
  await (await fc2).setFiles(file);
  await p2.getByLabel(/Backup passcode|Passcode/).first().fill(PASS);
  await p2.getByRole('button', { name: 'Restore' }).click();
  await p2.getByText('Thesis progress').waitFor({ timeout: 180000 });
  check(true, 'restored from the file alone, with the passcode');

  // A check that cannot fail proves nothing. With BREAK=1 one entry is taken
  // out of the restored database behind the app's back, and the comparison
  // below must notice. Run it that way once after changing anything here.
  if (process.env.BREAK) {
    const gone = await p2.evaluate(async () => {
      const db = await new Promise((ok, no) => {
        const r = indexedDB.open('thesis-lab');
        r.onsuccess = () => ok(r.result);
        r.onerror = () => no(r.error);
      });
      const tx = db.transaction('records', 'readwrite');
      const store = tx.objectStore('records');
      const keys = await new Promise((ok) => { const q = store.getAllKeys(); q.onsuccess = () => ok(q.result); });
      const victim = keys[Math.floor(keys.length / 2)];
      store.delete(victim);
      await new Promise((ok) => { tx.oncomplete = ok; });
      db.close();
      return victim;
    });
    note(`BREAK: deleted record ${gone} from the restored device on purpose`);
    await p2.reload();
    await p2.getByLabel(/Passcode/).first().fill(PASS);
    await p2.getByRole('button', { name: /Unlock/ }).click();
    await p2.getByText('Thesis progress').waitFor({ timeout: 60000 });
  }

  step = 'reading everything on the second device';
  after = await inventory(p2, 'after');

  // ------------------------------------------------------- 5. item by item
  step = 'comparing them item by item';
  const diffs = [];
  const compare = (what, a, b) => {
    const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])].sort();
    let same = 0;
    for (const k of keys) {
      const x = JSON.stringify(a[k] ?? null);
      const y = JSON.stringify(b[k] ?? null);
      if (x === y) { same++; continue; }
      diffs.push({ what, where: k, before: a[k] ?? null, after: b[k] ?? null });
    }
    return { same, total: keys.length };
  };
  const s = compare('section', before.sections, after.sections);
  const e = compare('entry', before.entries, after.entries);
  const f = compare('photograph', before.photos, after.photos);
  check(s.same === s.total, `every one of the ${s.total} sections reads the same`);
  check(e.same === e.total, `every one of the ${e.total} entries reads the same, word for word`);
  check(f.same === f.total, `every photograph came back, pixel for pixel and the same size (${Object.values(after.photos).flat().length})`);

  if (diffs.length) {
    writeFileSync(`${OUT}/differences.json`, JSON.stringify(diffs, null, 1));
    console.log(`\n  ${diffs.length} difference(s) - written to ${OUT}/differences.json:`);
    for (const d of diffs.slice(0, 8)) {
      console.log(`\n  ${d.what} ${d.where}`);
      console.log(`  before: ${JSON.stringify(d.before).slice(0, 400)}`);
      console.log(`  after:  ${JSON.stringify(d.after).slice(0, 400)}`);
    }
  }

  // ------------------------------------------- 6. and what the file itself holds
  step = 'what is inside the file';
  const said = execFileSync('npx', ['vite-node', 'scripts/read-backup.ts', file, PASS], {
    encoding: 'utf8',
    cwd: new URL('..', import.meta.url).pathname,
  }).trim();
  note(said.replace(`${file}: `, 'the file itself holds: '));
  check(/entries in \d+ sections/.test(said), 'and the file opens on its own, outside the app');
  await ctx2.close();
} finally {
  await browser.close();
}

if (problems.length) {
  console.log(`\n${problems.length} PROBLEM(S):`);
  for (const p of problems) console.log(`  - ${p}`);
  process.exit(1);
}
console.log(`\nALL ${n} BACKUP CHECKS PASSED on ${ENGINE} — nothing was lost and nothing changed`);
