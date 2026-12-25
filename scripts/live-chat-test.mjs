// Two real browsers, two separate devices, one live conversation.
// Run `npm run build`, then `npx vite preview --port 4173` and
// `node scripts/live-chat-test.mjs [outdir]`.
//
// It checks that a message typed on "the student's phone" shows up on "the
// supervisor's laptop" through the public relays, pictures included, and that
// nothing readable ever goes out over the wire.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { startOnDashboard } from './home.mjs';
const { chromium, devices } = createRequire(import.meta.url)('playwright');

const URL0 = process.env.APP_URL ?? 'http://localhost:4173/';
const OUT = process.argv[2] ?? 'chat-out';
mkdirSync(OUT, { recursive: true });
let step = '';
const check = (cond, msg) => {
  if (!cond) throw new Error(`FAILED at "${step}": ${msg}`);
  console.log('  ✓', msg);
};
const wire = []; // everything the app sends out over the network

const browser = startOnDashboard(await chromium.launch());
const phone = { ...devices['iPhone 13'], deviceScaleFactor: 2 };
delete phone.defaultBrowserType;

async function device(name, opts) {
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log(`  ! ${name}:`, String(e).slice(0, 200)));
  page.on('console', (m) => m.type() === 'error' && console.log(`  ! ${name} console:`, m.text().slice(0, 200)));
  page.on('websocket', (ws) => {
    ws.on('framesent', (f) => wire.push(String(f.payload)));
  });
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
  return page;
}

// Waits for something to turn up, the way a person would: by looking again.
async function until(page, test, what, ms = 90_000) {
  const until0 = Date.now() + ms;
  while (Date.now() < until0) {
    if (await test()) return true;
    await page.waitForTimeout(1500);
  }
  throw new Error(`FAILED at "${step}": timed out waiting for ${what}`);
}

step = 'two devices set up';
const student = await device('student', { ...phone, userAgent: 'Mozilla/5.0 (X11; Linux x86_64) Chrome/130 TestPhoneSize' });
const supervisor = await device('supervisor', { viewport: { width: 1200, height: 800 } });
check(true, 'the student’s phone and the supervisor’s laptop are two separate devices');

step = 'making the link';
await student.getByRole('button', { name: /Create a link for my supervisor/ }).click();
await student.locator('#f-invite').waitFor();
const invite = await student.locator('#f-invite').inputValue();
check(/#\/supervisor\?join=[a-z0-9]{20,}/.test(invite), 'a pairing link was made');
const code = invite.split('join=')[1];
await student.screenshot({ path: `${OUT}/01-link.png` });

step = 'the supervisor opens the link';
await supervisor.goto(URL0 + '#/supervisor?join=' + code);
await supervisor.locator('#f-joinlink').waitFor();
check((await supervisor.locator('#f-joinlink').inputValue()).includes(code), 'the link filled itself in');
await supervisor.getByRole('button', { name: 'Connect', exact: true }).click();
await until(supervisor, async () => (await supervisor.locator('.link-panel .chip').innerText()).includes('live'), 'the supervisor to come online');
check(!supervisor.url().includes('join='), 'the secret code is gone from the address bar');
await until(student, async () => (await student.locator('.link-panel .chip').innerText()).includes('live'), 'the student to come online');
check(true, 'both apps say the chat is live');
await supervisor.screenshot({ path: `${OUT}/02-connected.png` });

step = 'naming the other person';
await supervisor.locator('.link-panel .bar').click();
await supervisor.locator('#f-peername').fill('Baweri');
await supervisor.locator('#f-invite').click();
await supervisor.waitForTimeout(600);
await supervisor.locator('.link-panel .bar').click();
check(/Baweri/.test(await supervisor.locator('.composer').innerText()), 'the supervisor can call the student by name');

step = 'a message travels';
const question = 'Gelation starts at 31.8 °C for F3 — is that inside our target?';
await student.getByPlaceholder(/Write your note/).fill(question);
await student.getByRole('button', { name: /➤ Send/ }).click();
await until(supervisor, async () => (await supervisor.locator('.chat').innerText()).includes('31.8'), 'the message to arrive');
check(/Gelation starts at 31.8/.test(await supervisor.locator('.bubble').first().innerText()), 'the supervisor sees the question');
check((await supervisor.locator('.bubble.theirs').count()) === 1, 'it is shown as the other person’s message');
check(/Baweri/.test(await supervisor.locator('.bubble.theirs').first().innerText()), 'and carries the name they chose');
await until(student, async () => (await student.locator('.bubble').first().innerText()).includes('sent'), 'the sent tick');
check(true, 'the student’s own message is ticked as sent');
await supervisor.screenshot({ path: `${OUT}/03-received.png` });

step = 'correcting a sent message';
await student.locator('.bubble.mine').first().getByRole('button', { name: 'More for this message' }).click();
await student.getByRole('button', { name: /Edit it/ }).click();
await student.locator('.modal textarea').fill('Gelation starts at 32.1 °C for F3 — is that inside our target?');
await student.locator('.modal').getByRole('button', { name: 'Save' }).click();
await until(supervisor, async () => (await supervisor.locator('.chat').innerText()).includes('32.1'), 'the correction to arrive');
check((await supervisor.locator('.bubble.theirs').count()) === 1, 'the correction replaced the message instead of adding a second one');

step = 'a reply with a picture';
const png = await supervisor.evaluate(() => {
  const c = document.createElement('canvas');
  c.width = 500; c.height = 320;
  const g = c.getContext('2d');
  g.fillStyle = '#eaf2ff'; g.fillRect(0, 0, 500, 320);
  g.fillStyle = '#1b4f9c'; g.fillRect(40, 40, 420, 60);
  g.font = '28px serif'; g.fillStyle = '#143d7a'; g.fillText('target 32-34 C', 60, 200);
  return c.toDataURL('image/png').split(',')[1];
});
await supervisor.getByPlaceholder(/Write your note/).fill('A bit low. See the target window I marked.');
const chooser = supervisor.waitForEvent('filechooser');
await supervisor.getByRole('button', { name: /Picture/ }).click();
await (await chooser).setFiles({ name: 'target.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
await supervisor.locator('.attach .photos img').first().waitFor();
await supervisor.getByRole('button', { name: /➤ Send/ }).click();
await until(student, async () => (await student.locator('.chat').innerText()).includes('A bit low'), 'the reply to arrive', 120_000);
check(true, 'the reply came back to the phone');
await until(student, async () => (await student.locator('.bubble.theirs .photos img').count()) > 0, 'the picture to arrive', 120_000);
const shown = await student.locator('.bubble.theirs .photos img').first().evaluate((img) => img.naturalWidth);
check(shown === 500, 'the picture arrived whole and is shown in the thread');
await student.screenshot({ path: `${OUT}/04-picture.png`, fullPage: true });

step = 'nothing readable left the device';
check(wire.length > 0, `the apps did talk to the relays (${wire.length} messages out)`);
const outgoing = wire.join('\n');
check(!outgoing.includes('Gelation starts at 31.8'), 'the question never went out in plain text');
check(!outgoing.includes('A bit low'), 'the reply never went out in plain text');
check(!outgoing.includes('target.png'), 'not even the file name went out in plain text');
check(!/31\.8|32\.1/.test(outgoing), 'no measurement went out in plain text');

step = 'stopping the live chat';
await student.getByRole('button', { name: 'Stop', exact: true }).click();
await student.getByRole('button', { name: 'Stop the live chat' }).click();
await until(student, async () => (await student.locator('.link-panel .chip').innerText()).includes('off'), 'the chat to switch off');
check(/Gelation starts at 32.1/.test(await student.locator('.chat').innerText()), 'the conversation stays on the device after stopping');

console.log('\nAll live-chat checks passed.');
await browser.close();
