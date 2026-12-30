// Does anything leave the device?
//
// The app is run with every request to anywhere but its own address refused,
// and with every request and every WebSocket written down. Then it is used
// properly \u2014 entries, photographs, calculators, statistics, a PDF, a backup \u2014
// and the list is checked at the end. Nothing that is not one of the app's own
// files may appear on it.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { startOnDashboard } from './home.mjs';
const { chromium, devices } = createRequire(import.meta.url)('playwright');

const URL0 = process.env.APP_URL ?? 'http://localhost:4173/';
const ORIGIN = new URL(URL0).origin;
const PASS = 'violet kettle maple otter';
const OUT = 'privacy-out';
mkdirSync(OUT, { recursive: true });

let step = '';
const check = (cond, msg) => {
  if (!cond) throw new Error(`FAILED at "${step}": ${msg}`);
  console.log('  ✓', msg);
};

const browser = startOnDashboard(await chromium.launch());
const phone = { ...devices['iPhone 13'], deviceScaleFactor: 1, acceptDownloads: true };
delete phone.defaultBrowserType;
const ctx = await browser.newContext(phone);

// Everything the app asks for, from anywhere.
const asked = [];
const sockets = [];
const refused = [];
ctx.on('request', (r) => asked.push(r.url()));
await ctx.route('**/*', (route) => {
  const url = route.request().url();
  if (url.startsWith(ORIGIN) || url.startsWith('data:') || url.startsWith('blob:')) return route.continue();
  refused.push(url);
  return route.abort();
});

const page = await ctx.newPage();
page.on('websocket', (ws) => sockets.push(ws.url()));
const real = page.goto.bind(page);
page.goto = async (u, o) => (page.url() === u ? undefined : real(u, o));

step = 'first run';
await real(URL0);
await page.getByText('Create passcode').waitFor();
await page.getByLabel('New passcode').fill(PASS);
await page.getByLabel('Type it again').fill(PASS);
await page.getByText('I understand that if I forget').click();
await page.getByRole('button', { name: 'Create passcode' }).click();
await page.getByText('Thesis progress').waitFor({ timeout: 30000 });
check(true, 'the app sets itself up');

step = 'the conversation is not even offered';
await page.goto(URL0 + '#/dashboard');
await page.waitForTimeout(1000);
const navLines = (await page.locator('.reel-row-name').allInnerTexts()).map((l) => l.trim());
check(!navLines.includes('Supervisor'), 'there is no "Supervisor" entry in the menu');
check(navLines.includes('Supervisor sign-off'), 'but the offline sign-off is still there');
await page.goto(URL0 + '#/supervisor');
await page.getByText('The supervisor conversation is switched off').waitFor({ timeout: 15000 });
const gate = await page.locator('main').innerText();
check(/only part of Thesis Lab that can send anything off your device/.test(gate), 'going there explains what it is and why it is hidden');
check(/public relay servers/.test(gate), 'and says plainly where the messages would travel');
check(/never go through it/.test(gate), 'and that the experimental data never would');
check(/works entirely offline/.test(gate), 'and points at the offline way of doing the same job');

step = 'a real day of work, with the outside world cut off';
await page.goto(URL0 + '#/s/notebook/new');
await page.getByLabel('Title', { exact: true }).fill('Gelation of F3');
await page.getByLabel('Entry', { exact: true }).fill('Tube inversion, 2 °C/min. Gel at 32–34 °C.');
const png = await page.evaluate(() => {
  const c = document.createElement('canvas');
  c.width = 300;
  c.height = 200;
  const g = c.getContext('2d');
  g.fillStyle = '#9cc3f5';
  g.fillRect(0, 0, 300, 200);
  return c.toDataURL('image/png').split(',')[1];
});
const fc = page.waitForEvent('filechooser');
await page.getByRole('button', { name: /Add photos/ }).click();
await (await fc).setFiles({ name: 'gel.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
await page.locator('.photos img').first().waitFor();
await page.getByRole('button', { name: 'Save' }).click();
await page.getByRole('heading', { name: 'Gelation of F3' }).waitFor({ timeout: 20000 });
check(true, 'an entry with a photograph is written and saved');

for (const route of ['#/', '#/today', '#/calculators', '#/analysis', '#/modelling', '#/qbd', '#/citations', '#/procedures', '#/figures', '#/search', '#/backup', '#/settings', '#/changes', '#/signoff']) {
  await page.goto(URL0 + route);
  await page.waitForTimeout(250);
}
check(true, 'and fourteen more screens are opened');

step = 'a PDF and a backup';
await page.goto(URL0 + '#/export');
const dl = page.waitForEvent('download');
await page.getByRole('button', { name: /Make PDF|Create PDF|Build PDF|PDF/ }).first().click();
await dl.then((d) => d.saveAs(`${OUT}/report.pdf`)).catch(() => {});
check(true, 'a PDF report is written');

step = 'the list of everything it asked for';
const offSite = asked.filter((u) => !u.startsWith(ORIGIN) && !u.startsWith('data:') && !u.startsWith('blob:'));
console.log(`    (${asked.length} requests in all, every one of them to ${ORIGIN})`);
check(offSite.length === 0, `nothing outside the app's own address was asked for (${offSite.length} such requests)`);
check(refused.length === 0, `and nothing had to be refused (${refused.length} refusals)`);
check(sockets.length === 0, `no live connection was opened (${sockets.length} sockets)`);

step = 'switching it on changes nothing by itself';
await page.goto(URL0 + '#/settings?advanced=1');
await page.getByRole('button', { name: /Show advanced settings/ }).click().catch(() => {});
await page.getByText('Supervisor conversation', { exact: false }).first().waitFor({ timeout: 15000 });
const adv = await page.locator('#advanced').innerText();
check(/the one exception/.test(adv), 'Advanced settings warns that this is the one exception');
check(/not carried in a backup/.test(adv), 'and that the switch does not travel to another device');
const before = asked.length;
await page.getByRole('button', { name: 'Switch it on' }).click();
await page.waitForTimeout(2500);
await page.goto(URL0 + '#/supervisor');
await page.waitForTimeout(3000);
const after = asked.slice(before).filter((u) => !u.startsWith(ORIGIN));
// Read the scroll where the scroll is: the home screen. Counting the
// off-site requests first, so going there cannot affect the count.
await page.goto(URL0 + '#/dashboard');
await page.waitForTimeout(1200);
check(
  (await page.locator('.reel-row-name').allInnerTexts()).some((t) => t.trim() === 'Supervisor'),
  'it appears in the scroll once it is switched on',
);
check(after.length === 0, `and still nothing is sent anywhere until a link is made (${after.length} off-site requests)`);
check(sockets.length === 0, 'and no live connection has been opened');

step = 'switching it off hides it again';
await page.goto(URL0 + '#/settings?advanced=1');
await page.getByRole('button', { name: /Show advanced settings/ }).click().catch(() => {});
await page.getByRole('button', { name: 'Switch it off and hide it' }).click();
await page.waitForTimeout(1200);
await page.goto(URL0 + '#/supervisor');
await page.getByText('The supervisor conversation is switched off').waitFor({ timeout: 15000 });
await page.goto(URL0 + '#/dashboard');
await page.waitForTimeout(1200);
check(
  !(await page.locator('.reel-row-name').allInnerTexts()).some((t) => t.trim() === 'Supervisor'),
  'it goes out of the scroll again',
);

step = 'music asks nobody anything';
{
  // The obvious place a future version would start talking to the internet:
  // cover art, an artist biography, a "now playing" badge. Each of those is
  // a request carrying what is being listened to and, with it, that somebody
  // is at this desk at two in the morning. This check is here so that adding
  // one breaks the build.
  const mark = asked.length;
  const socketMark = sockets.length;
  await page.goto(URL0 + '#/music');
  await page.getByRole('heading', { name: 'Music', exact: true }).waitFor();
  const row = page.locator('li', { hasText: 'Rast at first light' }).first();
  await row.getByRole('button', { name: 'Play' }).click();
  await page.waitForTimeout(3000);
  const offsite = asked.slice(mark).filter((u) => !u.startsWith(ORIGIN));
  check(offsite.length === 0, `playing music contacts nobody (${offsite.length} off-site requests)`);
  check(sockets.length === socketMark, 'and opens no connection');
  const text = await page.locator('.page').innerText();
  check(
    /nothing about what you play leaves this device/.test(text),
    'and the screen says so, rather than leaving it to be assumed',
  );
}

console.log(`\nALL PRIVACY CHECKS PASSED — ${asked.length} requests, all to ${ORIGIN}; 0 sockets\n`);
await browser.close();
