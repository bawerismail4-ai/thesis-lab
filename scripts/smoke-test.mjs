// End-to-end check in a real (headless) browser: run `npm run build`, then
// `npx vite preview --port 4173` and `node scripts/smoke-test.mjs [outdir]`.
// It clicks through the app like a user and saves screenshots.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
const { chromium, devices } = createRequire(import.meta.url)('playwright');

const URL0 = process.env.APP_URL ?? 'http://localhost:4173/';
const OUT = process.argv[2] ?? 'smoke-out';
const PASS = 'gel-2026!';
mkdirSync(OUT, { recursive: true });
const shot = (page, name) => page.screenshot({ path: `${OUT}/${name}.png`, fullPage: false });
const errors = [];
let step = '';
const check = (cond, msg) => {
  if (!cond) throw new Error(`FAILED at "${step}": ${msg}`);
  console.log('  ✓', msg);
};

const browser = await chromium.launch();
const phone = { ...devices['iPhone 13'], deviceScaleFactor: 2 };
delete phone.defaultBrowserType;

async function newPage(ctx) {
  const page = await ctx.newPage();
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  return page;
}

// A tiny photo made on the fly.
const ctx = await browser.newContext({ ...phone, acceptDownloads: true, userAgent: 'Mozilla/5.0 (X11; Linux x86_64) Chrome/130 TestPhoneSize' });
const page = await newPage(ctx);

step = 'first start';
await page.goto(URL0);
await page.getByText('Create passcode').waitFor();
await shot(page, '01-setup');
await page.getByLabel('New passcode').fill(PASS);
await page.getByLabel('Type it again').fill(PASS);
await page.getByText('I understand').click();
await page.getByRole('button', { name: 'Create passcode' }).click();
await page.getByText('Thesis progress').waitFor({ timeout: 20000 });
check(true, 'passcode created, dashboard shown');
const sw = await page.evaluate(async () => !!(await Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(() => r(null), 8000))])));
check(sw, 'offline service worker is active');
await shot(page, '02-dashboard');

step = 'new experiment with photo';
await page.getByRole('link', { name: /New experiment/ }).click();
await page.getByLabel('Title', { exact: true }).fill('Gelation temperature of F3');
await page.getByLabel('Entry', { exact: true }).fill('Tube inversion method, 2 °C/min. Gel at 32–34 °C.');
const photoPng = await page.evaluate(async () => {
  const c = document.createElement('canvas');
  c.width = 400; c.height = 300;
  const g = c.getContext('2d');
  g.fillStyle = '#9cc3f5'; g.fillRect(0, 0, 400, 300);
  g.fillStyle = '#2a62b8'; g.fillRect(150, 60, 100, 200);
  return c.toDataURL('image/png').split(',')[1];
});
const fc = page.waitForEvent('filechooser');
await page.getByRole('button', { name: /Add photos/ }).click();
await (await fc).setFiles({ name: 'gel-F3.png', mimeType: 'image/png', buffer: Buffer.from(photoPng, 'base64') });
await page.locator('.photos img').first().waitFor();
check(true, 'photo added and shown (decrypted)');
await page.getByRole('button', { name: 'Save' }).click();
await page.getByRole('heading', { name: 'Gelation temperature of F3' }).waitFor();
check(await page.getByText('In progress').first().isVisible(), 'status preset to In progress');
await shot(page, '03-entry');

step = 'replicates mean and SD';
await page.goto(URL0 + '#/s/preformulation/new');
await page.getByLabel('Study').selectOption('Melting point');
await page.getByLabel('Value 1').fill('120.5');
await page.getByLabel('Value 2').fill('121.0');
await page.getByLabel('Value 3').fill('121.5');
check(await page.getByText('Mean ± SD: 121 ± 0.5 (n = 3)').isVisible(), 'mean ± SD computed live (121 ± 0.5)');
await page.getByRole('button', { name: 'Save' }).click();
await page.getByRole('heading', { name: 'Melting point' }).waitFor();
await page.goto(URL0 + '#/s/preformulation/new');
await page.getByLabel('Study').selectOption('Solubility');
await page.getByLabel('Value 1').fill('101');
await page.getByLabel('Value 2').fill('103');
await page.getByRole('button', { name: 'Save' }).click();
await page.getByRole('heading', { name: 'Solubility' }).waitFor();

step = 'edit template: add field and show on dashboard';
await page.goto(URL0 + '#/sections/preformulation');
await page.locator('.field-row', { hasText: 'Measurements' }).getByRole('button', { name: 'Edit' }).click();
await page.getByLabel('Unit', { exact: true }).fill('°C');
await page.getByText('Show on dashboard').click();
await page.getByRole('button', { name: 'OK' }).click();
await page.getByRole('button', { name: '+ Add field' }).click();
await page.getByLabel('Field name').fill('Analyst');
await page.getByRole('button', { name: 'Add', exact: true }).click();
await page.getByRole('button', { name: 'Save changes' }).click();
await page.getByText('Section saved').waitFor();
await page.goto(URL0 + '#/s/preformulation/new');
check(await page.getByLabel('Analyst').isVisible(), 'new field "Analyst" appears in the form');
await page.goto(URL0 + '#/');
await page.getByText('Measurements · Preformulation').waitFor();
check(true, 'key result with mini chart on dashboard');
await shot(page, '04-dashboard-results');

step = 'undo';
await page.goto(URL0 + '#/history');
await page.getByRole('button', { name: /Undo last change/ }).click();
await page.getByText(/Undone/).waitFor();
await page.goto(URL0 + '#/s/preformulation/new');
check(!(await page.getByLabel('Analyst').isVisible()), 'undo removed the template change');

step = 'search';
await page.goto(URL0 + '#/search');
await page.getByPlaceholder(/Search everything/).fill('tube inversion');
await page.getByText('Gelation temperature of F3').waitFor();
check(true, 'search finds text inside entries');

step = 'backup';
await page.goto(URL0 + '#/backup');
await page.getByRole('button', { name: '1. Prepare backup' }).click();
const dl = page.waitForEvent('download');
await page.getByRole('button', { name: '2. Save backup file' }).click();
const download = await dl;
const backupPath = `${OUT}/${download.suggestedFilename()}`;
await download.saveAs(backupPath);
check(download.suggestedFilename().endsWith('.tlbackup'), `backup file saved: ${download.suggestedFilename()}`);
await page.getByText('Last backup:').waitFor();
await shot(page, '05-backup');

step = 'pdf';
await page.goto(URL0 + '#/export');
await page.getByRole('button', { name: '1. Create PDF' }).click();
await page.getByText('PDF ready').waitFor({ timeout: 30000 });
const dl2 = page.waitForEvent('download');
await page.getByRole('button', { name: /Save \/ share PDF/ }).click();
const pdf = await dl2;
await pdf.saveAs(`${OUT}/report.pdf`);
check(true, `PDF saved: ${pdf.suggestedFilename()}`);
await page.goto(URL0 + '#/export?section=preformulation');
await page.getByText('One section').click();
await page.getByRole('button', { name: '1. Create PDF' }).click();
await page.getByText('PDF ready').waitFor({ timeout: 30000 });
const dl3 = page.waitForEvent('download');
await page.getByRole('button', { name: /Save \/ share PDF/ }).click();
await (await dl3).saveAs(`${OUT}/section.pdf`);

step = 'lock and unlock';
await page.getByRole('button', { name: 'Lock', exact: true }).click();
await page.getByRole('button', { name: 'Unlock' }).waitFor();
check(!(await page.getByText('Gelation').count()), 'locked: no data visible');
await page.getByLabel('Passcode', { exact: true }).fill('wrong-one');
await page.getByRole('button', { name: 'Unlock' }).click();
await page.getByText('Wrong passcode.').waitFor();
check(true, 'wrong passcode refused');
await shot(page, '06-locked');
await page.getByLabel('Passcode', { exact: true }).fill(PASS);
await page.getByRole('button', { name: 'Unlock' }).click();
await page.getByRole('button', { name: 'Lock', exact: true }).waitFor({ timeout: 20000 });
check(true, 'right passcode unlocks (back on the same page)');

step = 'storage is encrypted';
const raw = await page.evaluate(
  () =>
    new Promise((res) => {
      const r = indexedDB.open('thesis-lab');
      r.onsuccess = () => {
        const tx = r.result.transaction('records');
        const q = tx.objectStore('records').getAll();
        q.onsuccess = () => res(q.result.map((x) => new TextDecoder().decode(x.ct)).join(''));
      };
    }),
);
check(!raw.includes('Gelation') && !raw.includes('tube'), 'nothing readable in the on-device database');

step = 'offline';
await ctx.setOffline(true);
await page.reload();
await page.getByRole('button', { name: 'Unlock' }).waitFor();
check(true, 'app opens with no internet');
await ctx.setOffline(false);

step = 'dark mode + laptop';
await page.getByLabel('Passcode', { exact: true }).fill(PASS);
await page.getByRole('button', { name: 'Unlock' }).click();
await page.getByRole('button', { name: 'Lock', exact: true }).waitFor({ timeout: 20000 });
await page.goto(URL0 + '#/settings');
await page.getByLabel('Theme').selectOption('dark');
await page.goto(URL0 + '#/');
await page.getByText('Thesis progress').waitFor();
await shot(page, '07-dark');
await page.goto(URL0 + '#/settings');
await page.getByLabel('Theme').selectOption('light');
await page.goto(URL0 + '#/');
await ctx.close();

step = 'restore on a new device';
const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
const p2 = await newPage(ctx2);
await p2.goto(URL0);
await p2.getByText('Create passcode').waitFor();
const fc2 = p2.waitForEvent('filechooser');
await p2.getByRole('button', { name: /Restore from backup file/ }).click();
await (await fc2).setFiles(backupPath);
await p2.getByLabel('Backup passcode').fill('not-it');
await p2.getByRole('button', { name: 'Restore' }).click();
await p2.getByText(/Wrong passcode for this backup/).waitFor();
check(true, 'restore refuses the wrong passcode');
await p2.getByLabel('Backup passcode').fill(PASS);
await p2.getByRole('button', { name: 'Restore' }).click();
await p2.getByText('Thesis progress').waitFor({ timeout: 20000 });
await p2.goto(URL0 + '#/s/notebook');
await p2.getByText('Gelation temperature of F3').click();
await p2.locator('.photos img').first().waitFor();
check(true, 'restored on a second device, photo included');
await p2.goto(URL0 + '#/');
await p2.getByText('Thesis progress').waitFor();
await shot(p2, '08-laptop');
await ctx2.close();
await browser.close();

const real = errors.filter((e) => !/favicon/.test(e));
writeFileSync(`${OUT}/console-errors.txt`, real.join('\n'));
if (real.length) {
  console.log('Console errors:\n' + real.join('\n'));
  process.exit(1);
}
console.log('\nALL SMOKE CHECKS PASSED');
