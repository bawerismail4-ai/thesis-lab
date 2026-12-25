// Does the conversation survive losing the internet and coming back?
// Run `npm run build`, then `npx vite preview --port 4173` and
// `node scripts/reconnect-test.mjs`.
import { createRequire } from 'node:module';
import { startOnDashboard } from './home.mjs';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const URL0 = process.env.APP_URL ?? 'http://localhost:4173/';
const browser = startOnDashboard(await chromium.launch());
const check = (c, m) => { if (!c) { console.log('FAILED:', m); process.exit(1); } console.log('  ✓', m); };
async function device(name, opts = {}) {
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('  !', name, String(e).slice(0, 150)));
  await page.goto(URL0);
  await page.getByText('Create passcode').waitFor();
  await page.getByLabel('New passcode').fill('pass-' + name);
  await page.getByLabel('Type it again').fill('pass-' + name);
  await page.getByText('I understand').click();
  await page.getByRole('button', { name: 'Create passcode' }).click();
  await page.getByText('Thesis progress').waitFor({ timeout: 20000 });
  await page.goto(URL0 + '#/settings?advanced=1');
  await page.getByRole('button', { name: /Show advanced settings/ }).click().catch(() => {});
  await page.getByRole('button', { name: 'Switch it on' }).click();
  await page.waitForTimeout(500);
  await page.goto(URL0 + '#/sections');
  await page.getByRole('button', { name: '+ Add a ready-made section' }).click();
  await page.locator('.field-row', { hasText: 'Supervisor' }).getByRole('button', { name: 'Add' }).click();
  await page.locator('.modal').getByRole('button', { name: 'Close' }).click();
  await page.goto(URL0 + '#/supervisor');
  return { ctx, page };
}
async function until(page, test, what, ms = 90000) {
  const end = Date.now() + ms;
  while (Date.now() < end) { if (await test()) return true; await page.waitForTimeout(1500); }
  console.log('FAILED: timed out waiting for', what); process.exit(1);
}
const a = await device('a', { ...devices['iPhone 13'], deviceScaleFactor: 1 });
delete a.phone;
const b = await device('b', { viewport: { width: 1100, height: 800 } });
await a.page.getByRole('button', { name: /Create a link/ }).click();
const invite = await a.page.locator('#f-invite').inputValue();
await b.page.goto(URL0 + '#/supervisor?join=' + invite.split('join=')[1]);
await b.page.getByRole('button', { name: 'Connect', exact: true }).click();
await until(b.page, async () => (await b.page.locator('.link-panel .chip').innerText()).includes('live'), 'b online');
check(true, 'both connected');

// The phone loses the internet and writes anyway.
await a.ctx.setOffline(true);
await a.page.waitForTimeout(1500);
await a.page.getByPlaceholder(/Write your note/).fill('written while the internet was off');
await a.page.getByRole('button', { name: '➤ Send' }).click();
await a.page.waitForTimeout(1000);
check(/waiting/.test(await a.page.locator('.bubble.mine').first().innerText()), 'it is marked as waiting while offline');

// The internet comes back.
await a.ctx.setOffline(false);
await a.page.evaluate(() => window.dispatchEvent(new Event('online')));
await until(b.page, async () => (await b.page.locator('.chat').innerText()).includes('internet was off'), 'the message to arrive after reconnecting', 120000);
check(true, 'the waiting message was sent by itself once the internet returned');
await until(a.page, async () => (await a.page.locator('.bubble.mine').first().innerText()).includes('sent'), 'the sent tick');
check(true, 'and it is now ticked as sent');
console.log('\nAll reconnection checks passed.');
await browser.close();
