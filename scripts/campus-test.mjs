/**
 * The outside campus in a real browser: run `npm run build`, then
 * `npx vite preview --port 4173` and `node scripts/campus-test.mjs`.
 *
 * The campus outside is a Cycles render with the buildings pinned onto it,
 * not a live scene. That means three things can silently break and still
 * look fine in a screenshot: a picture that does not load, a pin that has
 * drifted off its building, and a pin that cannot be pressed once you have
 * zoomed in. The last one is not hypothetical - capturing the pointer for
 * a pan swallowed every pin's click the first time this was built.
 *
 * It also checks nothing leaves the device, because the pictures are the
 * first thing in the app that is fetched by URL rather than bundled.
 */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');

const URL0 = process.env.APP_URL ?? 'http://localhost:4173/';
const OUT = process.argv[2] ?? 'campus-out';
const PASS = 'violet kettle maple otter';
mkdirSync(OUT, { recursive: true });
let failed = 0;
const check = (ok, what) => {
  console.log(`${ok ? '✓' : '✗ FAILED:'} ${what}`);
  if (!ok) failed++;
};

const browser = await chromium.launch({ args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 2 });
// Unlocking leaves you standing in the entrance hall, which is a screen of
// its own with its own suite in scripts/hall-test.mjs. This one is about
// what is outside, so it asks to go straight on afterwards - the way a
// person would, with the setting on the Appearance screen.
await ctx.addInitScript(() => {
  try {
    const saved = JSON.parse(localStorage.getItem('thesis-lab-prefs') ?? '{}');
    localStorage.setItem('thesis-lab-prefs', JSON.stringify({ ...saved, arrive: 'work' }));
    // And start at the door rather than outside it: the walk in from the
    // campus is tested in scripts/hall-test.mjs.
    sessionStorage.setItem('thesis-lab-inside', '1');
  } catch {
    // a page with no storage of its own
  }
});
const page = await ctx.newPage();
const offDevice = [];
const problems = [];
page.on('pageerror', (e) => problems.push(String(e)));
page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
page.on('request', (r) => {
  const u = r.url();
  if (!u.startsWith(URL0) && !u.startsWith('data:') && !u.startsWith('blob:')) offDevice.push(u);
});

await page.goto(URL0);
await page.getByText('Create passcode').first().waitFor({ timeout: 60000 });
await page.getByLabel('New passcode').fill(PASS);
await page.getByLabel('Type it again').fill(PASS);
await page.getByText('I understand that if I forget').click();
await page.getByRole('button', { name: 'Create passcode' }).click();
await page.getByText('Outside: the molecule').first().waitFor({ timeout: 180000 });

// The front door. A new app must ARRIVE here, with nothing typed and nothing
// chosen from a menu: the campus is the way into the laboratory, not a screen
// filed inside it. This suite deliberately does not use scripts/home.mjs,
// which is what every other suite uses to start on the dashboard instead.
await page.waitForTimeout(2500);
check((page.url().split('#')[1] ?? '') === '', `a new app opens on "#/", the home screen (got "${page.url().split('#')[1] ?? ''}")`);
check(await page.locator('.campus-shot').isVisible(), 'and the home screen is the campus itself');
const heading = await page.locator('header').first().innerText().catch(() => '');
check(/Outside: the molecule/.test(heading), `and it is titled as the campus (${heading.split('\n')[0]})`);

// An app installed before the campus existed is moved across once - otherwise
// the new front door would reach nobody who already had the app.
const old = await ctx.newPage();
await old.goto(URL0);
await old.evaluate(() => {
  localStorage.setItem('thesis-lab-prefs', JSON.stringify({ home: 'dashboard', font: 'serif' }));
  localStorage.removeItem('thesis-lab-home-moved-outside');
});
await old.goto(URL0);
await old.waitForTimeout(2500);
check(
  await old.evaluate(() => JSON.parse(localStorage.getItem('thesis-lab-prefs') ?? '{}').home === 'outside'),
  'an app that opened on the dashboard before the campus existed is moved to it, once',
);
// ...and a choice made AFTER the move is never overridden.
await old.evaluate(() => {
  const p = JSON.parse(localStorage.getItem('thesis-lab-prefs') ?? '{}');
  localStorage.setItem('thesis-lab-prefs', JSON.stringify({ ...p, home: 'dashboard' }));
});
await old.goto(URL0);
await old.waitForTimeout(2000);
check(
  await old.evaluate(() => JSON.parse(localStorage.getItem('thesis-lab-prefs') ?? '{}').home === 'dashboard'),
  'and choosing the dashboard afterwards is respected, not moved back',
);
await old.close();

await page.goto(URL0 + '#/outside');
await page.locator('.campus-shot').waitFor({ timeout: 30000 });

for (const sky of ['day', 'dusk', 'night']) {
  await page.getByRole('button', { name: sky[0].toUpperCase() + sky.slice(1), exact: true }).click();
  const ok = await page
    .waitForFunction(
      (s) => {
        const i = document.querySelector('.campus-shot');
        return !!i && i.complete && i.naturalWidth > 1000 && i.currentSrc.includes(s);
      },
      sky,
      { timeout: 30000 },
    )
    .then(() => true)
    .catch(() => false);
  const size = await page.locator('.campus-shot').evaluate((i) => i.naturalWidth);
  check(ok, `${sky} loads, ${size} px wide`);
  check(size >= 1920, `${sky} is big enough to zoom into (${size} px)`);
  await page.locator('.campus-stage').screenshot({ path: `${OUT}/campus-${sky}.png` });
}

const pins = await page.locator('.campus-pin').count();
check(pins === 28, `all 28 buildings carry a pin (found ${pins})`);

// every pin is inside the picture, and none sits on top of another
const spots = await page.locator('.campus-pin').evaluateAll((els) =>
  els.map((e) => {
    const b = e.getBoundingClientRect();
    return { x: b.x + b.width / 2, y: b.y + b.height / 2, name: e.getAttribute('aria-label') };
  }),
);
const stage = await page.locator('.campus-stage').boundingBox();
const outside = spots.filter(
  (s) => s.x < stage.x || s.x > stage.x + stage.width || s.y < stage.y || s.y > stage.y + stage.height,
);
check(outside.length === 0, `no pin falls outside the picture (${outside.map((s) => s.name).join(', ') || 'none'})`);

// a pin opens its building
await page.locator('.campus-pin').first().click();
const name = await page.locator('.outside-room h3').innerText().catch(() => '');
check(!!name, `pressing a building opens it (${name || 'nothing opened'})`);
await page.getByRole('button', { name: 'Close' }).click();

// zoom in, and check a pin can STILL be pressed
//
// The picture has to be ON SCREEN before the wheel is turned over it: the
// page below it grows as rooms are added to the campus, and a wheel turned
// at coordinates that are past the bottom of the window scrolls the page
// instead of zooming the picture, which reads as "zoom is broken".
await page.locator('.campus-stage').scrollIntoViewIfNeeded();
await page.waitForTimeout(200);
const box = await page.locator('.campus-stage').boundingBox();
for (let i = 0; i < 7; i++) {
  await page.mouse.move(box.x + box.width * 0.55, box.y + box.height * 0.35);
  await page.mouse.wheel(0, -200);
  await page.waitForTimeout(80);
}
const z = await page.locator('.campus-plate').evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).a);
check(z > 2.5, `the wheel zooms in (${z.toFixed(2)} times)`);
await page.locator('.campus-stage').screenshot({ path: `${OUT}/campus-zoomed.png` });

await page.locator('.campus-pin').nth(3).click();
const zoomedName = await page.locator('.outside-room h3').innerText().catch(() => '');
check(!!zoomedName, `a building still opens once zoomed in (${zoomedName || 'nothing opened'})`);
await page.getByRole('button', { name: 'Close' }).click();

await page.getByRole('button', { name: 'Fit' }).click();
const z2 = await page.locator('.campus-plate').evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).a);
check(Math.abs(z2 - 1) < 0.01, `"Fit" puts it back (${z2.toFixed(2)})`);

// The buttons that say the picture moves at all.
//
// Pinching worked long before this check existed, and the person whose app
// this is still reported that the campus could not be zoomed - because
// nothing on the screen said it was anything but a photograph. So the
// buttons are part of the feature, and they are tested like one.
// "Fit" switches itself off once the picture is already fitted, so it is
// only pressed when there is something to undo.
const refit = async () => {
  const b = page.getByRole('button', { name: 'Fit' });
  if (await b.isEnabled()) await b.click();
  await page.waitForTimeout(200);
};
await page.getByRole('button', { name: 'Zoom in' }).click();
await page.waitForTimeout(250);
const zIn = await page.locator('.campus-plate').evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).a);
check(zIn > 1.3, `the + button zooms in (${zIn.toFixed(2)} times)`);
check((await page.locator('.campus-z').innerText()).includes('%'), 'and it says how far in you are');
await page.getByRole('button', { name: 'Zoom out' }).click();
await page.waitForTimeout(250);
const zOut = await page.locator('.campus-plate').evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).a);
check(zOut < zIn - 0.1, `the - button zooms back out (${zOut.toFixed(2)} times)`);
await refit();

// Dragging moves the picture, and does not scroll the page under it.
await page.locator('.campus-stage').scrollIntoViewIfNeeded();
const b2 = await page.locator('.campus-stage').boundingBox();
for (let i = 0; i < 5; i++) {
  await page.mouse.move(b2.x + b2.width * 0.5, b2.y + b2.height * 0.5);
  await page.mouse.wheel(0, -200);
  await page.waitForTimeout(60);
}
const before = await page.locator('.campus-plate').evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).f);
await page.mouse.move(b2.x + b2.width * 0.6, b2.y + b2.height * 0.6);
await page.mouse.down();
await page.mouse.move(b2.x + b2.width * 0.3, b2.y + b2.height * 0.35, { steps: 10 });
await page.mouse.up();
await page.waitForTimeout(250);
const after = await page.locator('.campus-plate').evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).f);
check(Math.abs(after - before) > 20, `dragging moves the picture (${Math.round(before)} to ${Math.round(after)})`);
await refit();

// the names, and the plan in words
await page.getByRole('button', { name: 'Name the wings' }).click();
const wings = await page.locator('.campus-wing').count();
check(wings >= 4, `naming the wings writes ${wings} names, not twenty-eight`);
check(
  (await page.locator('.campus-wing').first().innerText()).includes('built'),
  'and each name says how much of that wing you can walk into',
);
// A wing name is a way in, not a caption.
await page.locator('.campus-wing').first().click();
await page.waitForTimeout(300);
check(
  await page.locator('.outside-room h3').isVisible(),
  'touching a wing name opens what is in that wing',
);
await page.getByRole('button', { name: 'Close' }).first().click();
await page.getByRole('button', { name: 'The plan in words' }).click();
check(await page.getByText('The campus, wing by wing').isVisible(), 'the plan in words still opens');

check(offDevice.length === 0, `nothing was fetched off this device (${offDevice.slice(0, 3).join(', ') || 'none'})`);
check(problems.length === 0, `no errors on the page (${problems.slice(0, 2).join(' | ') || 'none'})`);

await browser.close();
console.log(failed ? `\n${failed} check(s) failed` : '\nall campus checks passed');
process.exit(failed ? 1 : 0);
