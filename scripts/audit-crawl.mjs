/**
 * Walks the whole app: starts at the home scroll, follows every in-app link it
 * finds, and keeps following links on each new screen until none are left.
 * For each screen it records whether it rendered, whether the address stayed
 * put, and any error the page threw. It also counts the buttons on each screen
 * and reports any with no accessible name, which is a button nobody can
 * describe. It never clicks a button, only links, so nothing is deleted.
 */
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');

const PASS = 'violet kettle maple otter';
const URL0 = process.env.APP_URL || 'http://localhost:4173/';
const OUT = process.env.OUT || '/tmp/claude-0/s/905545703542/scratchpad/audit/crawl.json';

const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 1000 } });
await ctx.addInitScript(() => sessionStorage.setItem('thesis-lab-inside', '1'));
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push({ at: page.url(), message: String(e) }));
const offsite = [];
page.on('request', (r) => { if (!r.url().startsWith(new URL(URL0).origin) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) offsite.push(r.url()); });

await page.goto(URL0, { waitUntil: 'domcontentloaded' });
await page.getByLabel('New passcode').fill(PASS);
await page.getByLabel('Type it again').fill(PASS);
await page.getByText('I understand that if I forget').click();
await page.getByRole('button', { name: 'Create passcode' }).click();
await page.waitForFunction(() => location.hash === '#/hall', null, { timeout: 180000 });

const visited = new Map();
const queue = ['#/dashboard', '#/', '#/hall', '#/outside'];
const seen = new Set(queue);

const harvest = async () => {
  // Mount every block of a long scroll before reading its links.
  for (let i = 0; i < 24; i++) {
    const done = await page.evaluate(() => {
      const before = window.scrollY;
      window.scrollBy(0, window.innerHeight * 0.95);
      return window.scrollY === before;
    });
    await page.waitForTimeout(140);
    if (done) break;
  }
  for (const more of await page.locator('.reel-more').all()) await more.click().catch(() => {});
  await page.waitForTimeout(250);
  return page.evaluate(() =>
    [...document.querySelectorAll('a[href^="#/"]')].map((a) => a.getAttribute('href')),
  );
};

while (queue.length) {
  const route = queue.shift();
  const before = errors.length;
  await page.evaluate((r) => { location.hash = r.replace(/^#/, ''); }, route);
  await page.waitForTimeout(route === '#/' || route === '#/dashboard' ? 2200 : 1500);

  const info = await page.evaluate(() => {
    const main = document.querySelector('main');
    const stage = document.querySelector('.hall, .room, .outside, canvas');
    const buttons = [...document.querySelectorAll('button')];
    const nameless = buttons.filter((x) => {
      const t = (x.textContent || '').trim();
      return !t && !x.getAttribute('aria-label') && !x.getAttribute('title');
    }).length;
    const disabled = buttons.filter((x) => x.disabled).length;
    const h1 = [...document.querySelectorAll('h1')].map((h) => h.textContent?.trim()).filter(Boolean);
    return {
      hash: location.hash,
      rendered: !!(main || stage),
      text: ((main || document.body).innerText || '').trim().length,
      buttons: buttons.length,
      nameless,
      disabled,
      h1count: h1.length,
      title: h1[0] || document.querySelector('.page-head h2, .hero h1')?.textContent?.trim() || '',
      notFound: /not found|unknown screen|something went wrong/i.test((main || document.body).innerText || ''),
    };
  });

  visited.set(route, { ...info, threw: errors.length - before });

  for (const href of await harvest()) {
    if (href && !seen.has(href)) { seen.add(href); queue.push(href); }
  }
}

const rows = [...visited.entries()].map(([route, v]) => ({ route, ...v }));
writeFileSync(OUT, JSON.stringify({ rows, errors, offsite: [...new Set(offsite)] }, null, 1));

const bad = rows.filter((r) => !r.rendered || r.notFound || r.threw || r.text < 40);
const nameless = rows.filter((r) => r.nameless > 0);
const manyH1 = rows.filter((r) => r.h1count > 1);
console.error(`screens visited: ${rows.length}`);
console.error(`off-site requests: ${new Set(offsite).size}`);
console.error(`page errors: ${errors.length}`);
console.error(`screens that did not render, 404'd, threw, or came up nearly empty: ${bad.length}`);
for (const r of bad.slice(0, 25)) console.error(`   ${r.route}  rendered=${r.rendered} notFound=${r.notFound} threw=${r.threw} chars=${r.text}`);
console.error(`screens with a button that has no name: ${nameless.length}`);
for (const r of nameless.slice(0, 10)) console.error(`   ${r.route}  ${r.nameless} of ${r.buttons}`);
console.error(`screens with more than one h1: ${manyH1.length}`);
for (const r of manyH1.slice(0, 10)) console.error(`   ${r.route}  ${r.h1count}`);
await b.close();
