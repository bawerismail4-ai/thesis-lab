/**
 * The entrance hall in a real browser: run `npm run build`, then
 * `npx vite preview --port 4173` and `node scripts/hall-test.mjs`.
 *
 * The hall is the sign-in screen, so it is the one picture in this app that
 * everybody sees every single time. Six square pictures are laid out as the
 * inside of a cube with CSS transforms, which is cheap and fast and has one
 * sharp edge: get a transform wrong and the room still "works", it is just
 * inside out. Left and right were mirrored and up and down were swapped the
 * first time this was built, and both looked perfectly normal in a
 * screenshot of a dark room.
 *
 * So this walks the room: ahead, right, behind, left, up, down, checking the
 * eye really turns, that all six pictures load, that touching a door says
 * who you are, that unlocking lands you in the hall - and that there is
 * nobody standing in any of it.
 */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');

const URL0 = process.env.APP_URL ?? 'http://localhost:4173/';
const OUT = process.argv[2] ?? 'hall-out';
const PASS = 'violet kettle maple otter';
mkdirSync(OUT, { recursive: true });
let failed = 0;
const check = (ok, what) => {
  console.log(`${ok ? '✓' : '✗ FAILED:'} ${what}`);
  if (!ok) failed++;
};

const browser = await chromium.launch({ args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 1100, height: 760 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
const offDevice = [];
const problems = [];
page.on('pageerror', (e) => problems.push(String(e)));
page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
page.on('request', (r) => {
  const u = r.url();
  if (!u.startsWith(URL0) && !u.startsWith('data:') && !u.startsWith('blob:')) offDevice.push(u);
});

/** Where the eye is pointing, read back off the cube's own matrix. */
const facing = () =>
  page.evaluate(() => {
    const el = document.querySelector('.hall-cube');
    if (!el) return null;
    const m = new DOMMatrix(getComputedStyle(el).transform);
    return { yaw: (Math.atan2(m.m31, m.m33) * 180) / Math.PI, pitch: (Math.asin(-m.m32) * 180) / Math.PI };
  });

/** Drag across the room, the way a thumb does. */
const look = async (dx, dy) => {
  await page.mouse.move(550, 380);
  await page.mouse.down();
  await page.mouse.move(550 + dx, 380 + dy, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(140);
};

/**
 * Open the app and walk in.
 *
 * The app opens OUTSIDE, on the campus, the way you arrive at a building;
 * the entrance hall is the next step, not the first one. Waiting on the
 * room, not on the cube inside it: the cube sits exactly at the plane of
 * the eye, which is how a CSS panorama is built, and that makes its own
 * box a line with no width - which a browser calls hidden.
 */
const walkIn = async (pg, load = true) => {
  if (load) await pg.goto(URL0);
  // In a tab that has already come in, a refresh leaves you where you
  // were: you did not go back out to the lawn, so the app does not put
  // you there. Both ways end in the hall, which is what this waits for.
  if ((await pg.locator('.campus-stage.fill .campus-shot').count()) > 0) {
    await pg.getByRole('button', { name: 'Go in' }).click({ timeout: 40000 });
  }
  await pg.locator('.hall').waitFor({ timeout: 40000 });
};

await page.goto(URL0);
await page.locator('.campus-stage.fill .campus-shot').waitFor({ timeout: 40000 });
// Wait for the picture itself, not just its box: over a real connection
// half a megabyte takes a moment, and the element is on the page before
// any of it has arrived.
await page.waitForFunction(
  () => {
    const i = document.querySelector('.campus-stage.fill .campus-shot');
    return !!i && i.complete && i.naturalWidth > 0;
  },
  null,
  { timeout: 60000 },
);
const outside = await page.evaluate(() => {
  const i = document.querySelector('.campus-stage.fill .campus-shot');
  const r = i.getBoundingClientRect();
  return { w: r.width, h: r.height, vw: innerWidth, vh: innerHeight, loaded: i.complete && i.naturalWidth > 0 };
});
check(outside.loaded, 'the app opens outside, on the campus');
check(
  outside.w >= outside.vw - 1 && outside.h >= outside.vh - 1,
  `and the campus fills the whole screen (${Math.round(outside.w)}x${Math.round(outside.h)} of ${outside.vw}x${outside.vh})`,
);
check((await page.locator('.hall').count()) === 0, 'you are not in the entrance yet');

/*
  The campus you arrive at MOVES.

  It did not. For weeks the first thing the app ever showed was a single
  photograph nailed to the screen, with nothing on it to say otherwise,
  and the gradient laid over it to darken the foot took every touch before
  it could reach the picture. On an iPad that is indistinguishable from an
  app that has frozen - which is exactly how it was reported.

  So the three ways in are all checked here: the buttons, which are the
  part that announces itself; the drag; and that the overlay is a tint and
  not a lid.
*/
const plate = () =>
  page.locator('.campus-stage.fill .campus-plate').evaluate((e) => {
    const m = new DOMMatrix(getComputedStyle(e).transform);
    return { z: +m.a.toFixed(3), x: Math.round(m.e), y: Math.round(m.f) };
  });
const atRest = await plate();
check(atRest.z === 1, `the campus starts filling the screen (${atRest.z})`);

await page.getByRole('button', { name: 'Zoom in' }).click();
await page.waitForTimeout(250);
const zoomed = await plate();
check(zoomed.z > 1.3, `the + button zooms the campus in (${zoomed.z})`);

const stage = await page.locator('.campus-stage.fill').boundingBox();
await page.mouse.move(stage.x + stage.width * 0.6, stage.y + stage.height * 0.4);
await page.mouse.down();
await page.mouse.move(stage.x + stage.width * 0.3, stage.y + stage.height * 0.25, { steps: 10 });
await page.mouse.up();
await page.waitForTimeout(250);
const moved = await plate();
check(
  Math.abs(moved.x - zoomed.x) > 20 || Math.abs(moved.y - zoomed.y) > 20,
  `and dragging moves it (${zoomed.x},${zoomed.y} to ${moved.x},${moved.y})`,
);

await page.getByRole('button', { name: 'Fit' }).click();
await page.waitForTimeout(250);
const fitted = await plate();
check(fitted.z <= 1.001, `"Fit" shows the whole campus again (${fitted.z})`);

// Naming the wings, from the doorstep, before anything is unlocked.
await page.getByRole('button', { name: 'Name the wings' }).click();
await page.waitForTimeout(300);
const named = await page.locator('.campus-wing').count();
check(named >= 4, `the wings can be named before you go in (${named})`);
check(
  (await page.locator('.campus-wing').first().innerText()).length > 3,
  'and each name says which arm of the molecule it is',
);
await page.getByRole('button', { name: 'Hide the names' }).click();
await page.waitForTimeout(200);
check((await page.locator('.campus-wing').count()) === 0, 'and they can be put away again');

await page.getByRole('button', { name: 'Go in' }).click();
await page.locator('.hall').waitFor({ timeout: 40000 });
check(true, 'going in puts you in the entrance hall');

const faces = await page.waitForFunction(
  () => {
    const i = [...document.querySelectorAll('.hall-face')];
    return i.length === 6 && i.every((x) => x.complete && x.naturalWidth > 0) ? i.length : false;
  },
  null,
  { timeout: 40000 },
).then((h) => h.jsonValue()).catch(() => 0);
check(faces === 6, `all six walls of the room load (${faces} of 6)`);

const px = await page.$$eval('.hall-face', (i) => i.map((x) => x.naturalWidth));
check(px.every((w) => w >= 1024), `and each one is a real render, not a stand-in (${Math.min(...px)} px)`);

// A device with no passcode yet is set up standing in the hall, and is not
// offered a door, because there is nobody to be yet.
check(await page.getByText('Create passcode').first().isVisible(), 'a brand-new device is set up in the hall');
check((await page.locator('.hall-spot').count()) === 0, 'with no door to touch until there is a passcode');
await page.getByLabel('New passcode').fill(PASS);
await page.getByLabel('Type it again').fill(PASS);
await page.getByText('I understand that if I forget').click();
await page.getByRole('button', { name: 'Create passcode' }).click();

const landed = await page
  .waitForFunction(() => location.hash === '#/hall', null, { timeout: 150000 })
  .then(() => true)
  .catch(() => false);
check(landed, 'and unlocking walks you into the hall');
await page.locator('.hall-foot').waitFor({ timeout: 15000 })
  .then(() => check(true, 'where the doors are now the way on'))
  .catch(() => check(false, 'where the doors are now the way on'));
await page.screenshot({ path: `${OUT}/arrived.png` });

// Turning, from the middle of the room where a thumb actually lands. Each
// drag is from the same point, so the angles accumulate as you go.
const start = await facing();
check(start !== null, 'you can see the room you are standing in');
await look(-500, 0);
const right = await facing();
check(start !== null && right.yaw - start.yaw > 40, 'dragging left turns you to the right');
await look(500, 0);
await look(500, 0);
const left = await facing();
check(start !== null && left.yaw < start.yaw - 40, 'and dragging right turns you back past where you began');
await look(-500, 0);

await look(0, 240);
check(((await facing()) ?? { pitch: 0 }).pitch > 20, 'dragging down looks up at the ceiling');
await page.screenshot({ path: `${OUT}/up.png` });
await look(0, -480);
check(((await facing()) ?? { pitch: 0 }).pitch < -20, 'and dragging up looks down at the floor');
await page.screenshot({ path: `${OUT}/down.png` });
await look(0, 240);

// It must not be possible to roll over backwards. Real drags, not
// dispatched events: a synthetic pointerdown takes the pointer capture and
// the browser never releases it, after which every click in the room is
// delivered to the room instead of to what was clicked.
for (let i = 0; i < 5; i++) await look(0, 400);
const pitch = ((await facing()) ?? { pitch: 99 }).pitch;
check(Math.abs(pitch) <= 45, `looking up stops at the ceiling instead of rolling over (${pitch.toFixed(0)} deg)`);

// Back to the horizon: the doors are at eye level, and a view left pointing
// at the ceiling puts them off the bottom of the screen.
await look(0, -Math.round(((await facing()) ?? { pitch: 0 }).pitch / 0.18));
check(Math.abs(((await facing()) ?? { pitch: 9 }).pitch) < 3, 'and comes back level');

const onward = await page.locator('.hall-spot').allInnerTexts();
check(onward.length === 2, `both doors are a way on (${onward.length})`);
await page.locator('.hall-spot', { hasText: 'Into the lab' }).click();
const went = await page.waitForFunction(() => location.hash !== '#/hall', null, { timeout: 15000 })
  .then(() => true).catch(() => false);
check(went, 'and your own door opens onto the campus');

// Locked again: outside once more, because a reload is a fresh arrival,
// and then the doors say who you are.
await page.reload();
await walkIn(page, false);
check((await page.locator('.campus-stage.fill .campus-shot').count()) === 0, 'a refresh does not put you back outside');
await page.locator('.hall-spot').first().waitFor({ timeout: 40000 });
const names = await page.locator('.hall-spot').allInnerTexts();
check(names.length === 2, 'locked, there are two doors to sign in by');
check(names.join(' ').includes('Researcher'), 'one of them is yours');
check(!/huner|bawar/i.test(names.join(' ')), 'and neither is labelled with a real person');
await page.locator('.hall-spot', { hasText: 'Researcher' }).click();
await page.getByLabel('Passcode').waitFor({ timeout: 10000 })
  .then(() => check(true, 'touching your door asks for your passcode'))
  .catch(() => check(false, 'touching your door asks for your passcode'));
await page.screenshot({ path: `${OUT}/signin.png` });

// An upright phone is the narrow case: the doors stand 25 degrees either
// side of straight ahead, and a lens chosen for a laptop puts them off both
// edges of a portrait screen, leaving a room with nothing to touch in it.
// Same device, so the passcode set above is already here: a second page in
// a fresh context would be a brand-new phone with no doors on it yet.
const p3 = await ctx.newPage();
await p3.setViewportSize({ width: 390, height: 844 });
await walkIn(p3);
await p3.locator('.hall-spot').first().waitFor({ timeout: 40000 });
const onPhone = await p3.evaluate(() =>
  [...document.querySelectorAll('.hall-spot')].map((s) => {
    const r = s.getBoundingClientRect();
    return r.left >= 0 && r.right <= window.innerWidth && r.top >= 0 && r.bottom <= window.innerHeight;
  }),
);
check(onPhone.length === 2 && onPhone.every(Boolean), `both doors are on screen on a phone (${onPhone.filter(Boolean).length} of 2)`);
await p3.screenshot({ path: `${OUT}/phone.png` });

// ---- the pictures above the doors -----------------------------------
//
// A picture hangs INSIDE the cube, so it turns with the wall. That also
// means it is laid out by a stack of 3D transforms, and a wrong sign in any
// of them puts it on the ceiling or behind you while still looking like a
// picture on a wall in a screenshot. So: hang one, then read back where it
// actually ended up, and turn to the door to see it move the right way.
const p4 = await ctx.newPage();
await walkIn(p4);

const hung = await p4.evaluate(async () => {
  // A picture the test makes itself: four coloured quarters, so a flip
  // would be visible, drawn to the shape of the frame.
  const c = document.createElement('canvas');
  c.width = 230;
  c.height = 305;
  const x = c.getContext('2d');
  x.fillStyle = '#c0392b'; x.fillRect(0, 0, 115, 152);
  x.fillStyle = '#27ae60'; x.fillRect(115, 0, 115, 152);
  x.fillStyle = '#2980b9'; x.fillRect(0, 152, 115, 153);
  x.fillStyle = '#f1c40f'; x.fillRect(115, 152, 115, 153);
  const blob = await new Promise((r) => c.toBlob(r, 'image/webp'));

  const db = await new Promise((res, rej) => {
    const q = indexedDB.open('thesis-lab');
    q.onsuccess = () => res(q.result);
    q.onerror = () => rej(q.error);
  });
  if (!db.objectStoreNames.contains('portraits')) return 'no portraits table';
  await new Promise((res, rej) => {
    const t = db.transaction('portraits', 'readwrite');
    t.objectStore('portraits').put({ id: 'researcher', image: blob, name: 'test.webp', addedAt: Date.now() });
    t.oncomplete = res;
    t.onerror = () => rej(t.error);
  });
  return 'hung';
});
check(hung === 'hung', `a picture can be hung on this device (${hung})`);

await walkIn(p4);
await p4.locator('.hall-art').first().waitFor({ timeout: 40000 });
const art = await p4.evaluate(() => {
  const a = document.querySelector('.hall-art');
  const h = document.querySelector('.hall');
  const r = a.getBoundingClientRect();
  const hr = h.getBoundingClientRect();
  return {
    w: r.width,
    h: r.height,
    // The picture's own size, before the room turns it: this is the shape
    // it was cut to, and the box above is only where it lands on screen.
    ow: a.offsetWidth,
    oh: a.offsetHeight,
    cx: r.left + r.width / 2 - (hr.left + hr.width / 2),
    cy: r.top + r.height / 2 - (hr.top + hr.height / 2),
  };
});
check(art.w > 20 && art.h > 20, `the picture is actually on the wall (${Math.round(art.w)} by ${Math.round(art.h)})`);
// Cut to the shape of the frame: 4.6 m across by 6.1 m up. This is the
// picture's own size, not the box it covers on screen - a picture away at
// the edge of the view is stretched, and at this one's corner of the hall
// that stretch makes a near square of it.
check(
  Math.abs(art.ow / art.oh - 4.6 / 6.1) < 0.02,
  `it is cut to the shape of the frame (${(art.ow / art.oh).toFixed(3)}, frame is ${(4.6 / 6.1).toFixed(3)})`,
);
check(art.cx < -20, `it is on the left, over your own door (${Math.round(art.cx)} px)`);
check(art.cy < 0, `and high up the wall, above the door (${Math.round(art.cy)} px)`);

// Turn toward that door: the picture must come toward the middle and get
// bigger, which is what a picture on a wall does and a sticker on the glass
// does not.
// Starting well away from the middle: the passcode card is sitting there,
// and it takes the drag rather than the room - which is right, you must be
// able to type in it, and is exactly why this is grabbed near the edge.
const mid = await p4.locator('.hall').boundingBox();
const gy = mid.y + mid.height * 0.28;
await p4.mouse.move(mid.x + 40, gy);
await p4.mouse.down();
await p4.mouse.move(mid.x + 260, gy, { steps: 12 });
await p4.mouse.up();
await p4.waitForTimeout(220);
const art2 = await p4.evaluate(() => {
  const a = document.querySelector('.hall-art');
  const h = document.querySelector('.hall');
  const r = a.getBoundingClientRect();
  const hr = h.getBoundingClientRect();
  return { w: r.width, h: r.height, cx: r.left + r.width / 2 - (hr.left + hr.width / 2) };
});
check(
  Math.abs(art2.cx) < Math.abs(art.cx),
  `turning toward the door brings it to the middle (${Math.round(art.cx)} to ${Math.round(art2.cx)})`,
);
// And it changes SHAPE on the way, toward the true shape of the frame.
// Away at the edge of the view it is stretched, the way anything at the
// edge of a wide picture is; square in front of you that stretch is gone.
// A picture stuck on the glass would keep one shape all the way round, so
// this is the check that it is really hanging on the wall.
const TRUE = 4.6 / 6.1;
const was = Math.abs(art.w / art.h - TRUE);
const now = Math.abs(art2.w / art2.h - TRUE);
check(
  now < was,
  `and squares up to the shape of the frame as it comes (${(art.w / art.h).toFixed(2)} to ${(art2.w / art2.h).toFixed(2)}, frame is ${TRUE.toFixed(2)})`,
);
await p4.screenshot({ path: `${OUT}/picture.png` });

check(offDevice.length === 0, `nothing is fetched off the device (${offDevice.length} tried)`);
check(problems.length === 0, `no errors on the page (${problems.length})`);
if (problems.length) console.log(problems.slice(0, 4).join('\n'));

await browser.close();
console.log(failed ? `\n${failed} HALL CHECK(S) FAILED` : '\nALL HALL CHECKS PASSED');
process.exit(failed ? 1 : 0);
