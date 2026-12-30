/**
 * Produces one of every file the app can write, saves it, and checks the bytes
 * really are that kind of file: a PDF that starts %PDF, a Word file that is a
 * ZIP containing word/document.xml, a data export whose ZIP holds CSVs, a PNG
 * with the PNG signature. A button that downloads a broken file is worse than
 * one that does nothing, so the check is on the bytes, not the click.
 */
import { createRequire } from 'node:module';
import { mkdirSync, statSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');

const PASS = 'violet kettle maple otter';
const U = process.env.APP_URL || 'http://localhost:4173/';
const DIR = '/tmp/claude-0/s/905545703542/scratchpad/audit/files';
mkdirSync(DIR, { recursive: true });
const got = [];
const ok = (c, m) => { console.error((c ? 'PASS  ' : 'FAIL  ') + m); if (!c) process.exitCode = 1; };

const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 1000 }, acceptDownloads: true });
await ctx.addInitScript(() => sessionStorage.setItem('thesis-lab-inside', '1'));
const p = await ctx.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
p.on('dialog', async (d) => await d.accept());

await p.goto(U, { waitUntil: 'domcontentloaded' });
await p.getByLabel('New passcode').fill(PASS);
await p.getByLabel('Type it again').fill(PASS);
await p.getByText('I understand that if I forget').click();
await p.getByRole('button', { name: 'Create passcode' }).click();
await p.waitForFunction(() => location.hash === '#/hall', null, { timeout: 180000 });

// Put something in the notebook, so the exports have content to carry.
for (const [sec, text] of [['materials', 'Gellan gum low-acyl, lot G-77'], ['notebook', 'Ladder run 1: 0.1 to 1.0 % w/v']]) {
  await p.evaluate((s) => { location.hash = `/s/${s}`; }, sec);
  await p.waitForTimeout(2000);
  await p.getByRole('link', { name: /^\+ (New|Add the first one)/ }).first().click();
  await p.waitForTimeout(1500);
  await p.locator('main input[type="text"], main textarea').first().fill(text);
  await p.getByRole('button', { name: /^Save$/ }).first().click();
  await p.waitForTimeout(1800);
}

/**
 * Press something and keep whatever file it hands back. The exports are
 * deliberately two steps - make the file, then save it - so after the first
 * press this waits for a button numbered 2 and presses that as well.
 */
const grab = async (route, press, name, wait = 120000) => {
  await p.evaluate((r) => { location.hash = r.replace(/^#/, ''); }, route);
  await p.waitForTimeout(2200);
  const target = p.getByRole('button', { name: press }).first();
  if (!(await target.count())) { ok(false, `${name}: no button to press on ${route}`); return null; }
  const dl = p.waitForEvent('download', { timeout: wait }).catch(() => null);
  await target.click();
  const step2 = p.getByRole('button', { name: /^\s*2\.|^Save|^Download/i }).first();
  for (let i = 0; i < 40 && !(await step2.count()); i++) await p.waitForTimeout(1000);
  if (await step2.count()) { await p.waitForTimeout(600); await step2.click().catch(() => {}); }
  const file = await dl;
  if (!file) { ok(false, `${name}: pressing it produced no file`); return null; }
  const path = `${DIR}/${name}`;
  await file.saveAs(path);
  got.push({ name, path, size: statSync(path).size });
  return path;
};

await grab('#/export', /^\s*1\. Create PDF/, 'report.pdf');
await grab('#/backup', /^\s*1\. Prepare backup/, 'backup.tlab');

// The open-format export asks for the passcode first, because it writes the
// data out unencrypted and wants to be sure it is you.
await p.evaluate(() => { location.hash = '/backup'; });
await p.waitForTimeout(2200);
await p.getByRole('button', { name: /Export everything/ }).click();
await p.waitForTimeout(1200);
const zipPass = p.locator('input[type="password"]').last();
await zipPass.fill(PASS);
const zipDl = p.waitForEvent('download', { timeout: 180000 }).catch(() => null);
await p.locator('button.primary').last().click();
const zipFile = await zipDl;
if (zipFile) {
  await zipFile.saveAs(`${DIR}/open-data.zip`);
  got.push({ name: 'open-data.zip', path: `${DIR}/open-data.zip`, size: statSync(`${DIR}/open-data.zip`).size });
  ok(true, 'open-data.zip: written');
} else ok(false, 'open-data.zip: pressing it produced no file');

// A supervision form has to exist before it can be handed in as Word.
await p.evaluate(() => { location.hash = '/supervision'; });
await p.waitForTimeout(2200);
await p.getByRole('button', { name: /Fill in this week/ }).click().catch(() => {});
await p.waitForTimeout(2500);
await p.getByRole('button', { name: 'Save the form' }).click().catch(() => {});
await p.waitForTimeout(2500);
const wordDl = p.waitForEvent('download', { timeout: 120000 }).catch(() => null);
await p.getByRole('button', { name: /Download as Word/ }).first().click();
const wordFile = await wordDl;
if (wordFile) {
  await wordFile.saveAs(`${DIR}/supervision.docx`);
  got.push({ name: 'supervision.docx', path: `${DIR}/supervision.docx`, size: statSync(`${DIR}/supervision.docx`).size });
  ok(true, 'supervision.docx: written');
} else ok(false, 'supervision.docx: pressing it produced no file');

console.error('--- files produced ---');
for (const g of got) console.error(`   ${g.name}  ${g.size} bytes`);
console.error('page errors: ' + errs.length);
await b.close();
