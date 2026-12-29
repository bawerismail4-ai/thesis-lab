/**
 * The rooms of the wings, in a real browser: `npm run build`, then
 * `npx vite preview --port 4173` and `node scripts/room-test.mjs`.
 *
 * A room is the same six-picture cube as the entrance hall, so the ways it
 * can go wrong are the same ones - mirrored, upside down, pictures that
 * never load - and all of them look fine in a screenshot. What is new here
 * is that the things you can touch are not two doors in fixed places: they
 * are worked out from positions in metres that have to agree with the
 * Blender module. An angle a degree out is invisible; an angle with the
 * sign wrong puts the balance behind you.
 *
 * So this walks each room, checks the six walls arrive, checks that what
 * you can touch is really there when you turn to face it, and checks that
 * touching it opens the part of the notebook that records that work.
 */
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');

const URL0 = process.env.APP_URL ?? 'http://localhost:4173/';
const OUT = process.argv[2] ?? 'room-out';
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

// Straight past the arrival stage: scripts/hall-test.mjs is the suite that
// covers the walk in, and repeating it here would only make this slower.
await page.addInitScript(() => {
  try {
    sessionStorage.setItem('thesis-lab-inside', '1');
  } catch {}
});

/** Where the eye is pointing, read back off the cube's own matrix. */
const facing = () =>
  page.evaluate(() => {
    const el = document.querySelector('.hall-cube');
    if (!el) return null;
    const m = new DOMMatrix(getComputedStyle(el).transform);
    return { yaw: (Math.atan2(m.m31, m.m33) * 180) / Math.PI, pitch: (Math.asin(-m.m32) * 180) / Math.PI };
  });

const look = async (dx, dy) => {
  await page.mouse.move(80, 200);
  await page.mouse.down();
  await page.mouse.move(80 + dx, 200 + dy, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(140);
};

/** How much of a view is the page behind the room, showing through. */
const hole = (shot) =>
  page.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    const back = getComputedStyle(document.querySelector('.hall')).backgroundColor;
    const m = back.match(/\d+/g) || ['0', '0', '0'];
    const [br, bg, bb] = m.map(Number);
    // The bottom fifth is the foot bar and its shadow, which is meant to
    // be dark, so the count stops above it.
    const h = Math.floor(c.height * 0.8);
    const d = g.getImageData(0, 0, c.width, h).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i] === br && d[i + 1] === bg && d[i + 2] === bb) n++;
    }
    return n / (c.width * h);
  }, shot.toString('base64'));

// ---- get in ---------------------------------------------------------------
await page.goto(URL0);
await page.locator('.hall').waitFor({ timeout: 60000 });
await page.getByLabel('New passcode').fill(PASS);
await page.getByLabel('Type it again').fill(PASS);
await page.getByText('I understand that if I forget').click();
await page.getByRole('button', { name: 'Create passcode' }).click();
// Making the passcode takes as long as the machine needs, and only then does
// the app walk you into the hall. Moving on after a fixed pause meant the app
// sometimes pulled this suite back out of the first room it had just entered.
await page.waitForFunction(() => location.hash === '#/hall', null, { timeout: 60000 });
check(true, 'the device is set up');

// ---- the campus offers the rooms it has -----------------------------------
await page.goto(`${URL0}#/outside`);
await page.waitForTimeout(600);
const walkIns = await page.evaluate(() =>
  [...document.querySelectorAll('button')].filter((b) => b.textContent.trim() === 'Walk in').length,
);
check(walkIns === 0, 'the campus shows no way in until you choose a building');

// ---- each room ------------------------------------------------------------
// The rooms are read out of the registry, not listed here. Six wings are
// being rendered at once by six people, and if each of them also had to add
// a line to this file, this file would be the one thing they all fought
// over. A wing's session changes `built: false` to `built: true` in
// src/lab/rooms.ts and this suite picks the room up on the next run.
//
// For each room it takes the first thing you can touch that is not the way
// back outside, and checks that touching it opens what the registry says it
// opens - so a room is tested against its own description.
const ROOMS = readFileSync('src/lab/rooms.ts', 'utf8')
  .split(/\n  \{\n/)
  .slice(1)
  .map((block) => {
    const one = (k) => (block.match(new RegExp(`\\b${k}: '([^']*)'`)) || [])[1];
    const spots = [...block.matchAll(/label: '([^']*)', to: '([^']*)'/g)]
      .map(([, label, to]) => ({ label: label.replace(/\\u([0-9a-f]{4})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))), to }))
      .filter((x) => x.to !== '#/outside');
    const id = one('id');
    const name = one('name');
    if (!id || !name || !spots.length) return null;
    return { id, name, spot: spots[0].label, to: spots[0].to, built: /built: true/.test(block) };
  })
  .filter(Boolean);

check(ROOMS.length === 12, `the registry describes every room (${ROOMS.length})`);
console.log(`  ${ROOMS.filter((r) => r.built).length} of ${ROOMS.length} rooms are rendered`);

for (const room of ROOMS) {
  await page.goto(`${URL0}#/room/${room.id}`);
  await page.waitForTimeout(500);
  // A wing arrives one room at a time, and a room whose pictures are still
  // in the renderer says so rather than showing an empty black cube. That
  // is a pass: what would not be is a room that claims to be finished and
  // then has nothing in it.
  if ((await page.locator('.hall').count()) === 0) {
    check(
      await page.getByText('still being built').isVisible(),
      `${room.name}: not rendered yet, and the app says so`,
    );
    continue;
  }

  const faces = await page
    .waitForFunction(
      () => {
        const i = [...document.querySelectorAll('.hall-face')];
        return i.length === 6 && i.every((x) => x.complete && x.naturalWidth > 0) ? i.length : false;
      },
      null,
      { timeout: 60000 },
    )
    .then((h) => h.jsonValue())
    .catch(() => 0);
  check(faces === 6, `${room.name}: all six walls load`);

  const px = await page.$$eval('.hall-face', (i) => i.map((x) => x.naturalWidth));
  check(px.every((w) => w >= 1024), `${room.name}: each wall is a real render (${Math.min(...px)} px)`);

  check(
    await page.getByText(room.name, { exact: false }).first().isVisible(),
    `${room.name}: the room says what it is`,
  );

  // Only what you are facing is on screen - anything behind you is hidden,
  // which is the whole point of a room you turn round in. So the count that
  // matters is how many you meet over a full turn, not how many are up at
  // the moment you arrive.
  const seen = new Set();
  let gap = 0;
  for (let turn = 0; turn < 9; turn++) {
    for (const t of await page.locator('.hall-spot').allTextContents()) seen.add(t.trim());
    gap = Math.max(gap, await hole(await page.screenshot()));
    await look(-150, 0);
  }
  check(gap < 0.025, `${room.name}: no wall goes missing as you turn round (worst ${(gap * 100).toFixed(1)}%)`);
  check(seen.size >= 5, `${room.name}: a full turn meets everything in it (${seen.size})`);
  check(seen.has(room.spot), `${room.name}: "${room.spot}" is one of them`);

  // Turning really turns, and the room is not nailed down.
  const before = await facing();
  await look(260, 0);
  const after = await facing();
  check(
    Math.abs(after.yaw - before.yaw) > 6,
    `${room.name}: dragging turns the view (${before.yaw.toFixed(1)} to ${after.yaw.toFixed(1)})`,
  );

  // Touching a thing opens the part of the notebook that records it.
  await page.goto(`${URL0}#/room/${room.id}`);
  await page.locator('.hall').waitFor({ timeout: 40000 });
  const btn = page.locator('.hall-spot', { hasText: room.spot }).first();
  // Turn until it is in front of you, the way you would.
  for (let turn = 0; turn < 9 && (await btn.count()) === 0; turn++) await look(-150, 0);
  if ((await btn.count()) === 0) {
    check(false, `${room.name}: "${room.spot}" is somewhere you can touch`);
  } else {
    // Touch it where a finger would land, not at its exact centre.
    //
    // Two things two metres apart on a curved wall can overlap on screen,
    // and a click forced at the centre of the one underneath is delivered
    // to the one on top - which is not what a person does. They put their
    // finger on the words they can read. So this finds a point inside the
    // label that really belongs to it, and presses there. If no such point
    // exists the label is completely buried, and that is a fault worth
    // failing for.
    const spot = await btn.evaluate((el) => {
      const r = el.getBoundingClientRect();
      for (const fy of [0.5, 0.3, 0.7]) {
        for (const fx of [0.5, 0.2, 0.8, 0.08, 0.92]) {
          const x = r.left + r.width * fx;
          const y = r.top + r.height * fy;
          const top = document.elementFromPoint(x, y);
          if (top && (top === el || el.contains(top))) return { x, y };
        }
      }
      return null;
    });
    check(!!spot, `${room.name}: "${room.spot}" is not buried under something else`);
    if (spot) await page.mouse.click(spot.x, spot.y);
    else await btn.click({ timeout: 10000, force: true });
    await page.waitForTimeout(900);
    const where = await page.evaluate(() => location.hash);
    check(where.startsWith(room.to), `${room.name}: "${room.spot}" opens ${room.to} (went to ${where})`);
  }

  await page.goto(`${URL0}#/room/${room.id}`);
  await page.locator('.hall').waitFor({ timeout: 40000 });
  await page.waitForTimeout(700);
  const shot = await page.screenshot({ path: `${OUT}/${room.id}.png` });

  // No hole in the view you arrive at.
  //
  // Six flat pictures are stood up as the six walls of a box with you in
  // the middle. At most angles the browser draws all of them; at a few it
  // quietly drops the one you are only catching the edge of, and that
  // leaves a band of pure black down the side of the screen. In the
  // entrance hall nobody could see it, because the wall behind it is black
  // anyway. In a lit room it is glaring, and the only cure is to arrive
  // facing an angle where it does not happen - so every room is checked
  // for it here, and the arrival angle moved until the check passes.
  //
  // The test is the colour of the page behind the room: a rendered picture
  // of a lit room almost never repeats one exact colour, so a screen with
  // more than a little of the backdrop in it is showing a hole. A good
  // arrival measures under one per cent; the fault measures six to fifty.
  const black = await hole(shot);
  check(black < 0.025, `${room.name}: no hole in the view you arrive at (${(black * 100).toFixed(1)}%)`);
}

// ---- finding the rooms without hunting for a dot --------------------------
//
// Every finished room has to be reachable from the campus page by its name.
// It was not: you had to touch the right building among two dozen on an
// aerial photograph, which on a tablet is a game of find-the-dot, and the
// app looked as though nothing had been built.
await page.goto(`${URL0}#/outside`);
await page.getByText('Rooms you can walk into').waitFor({ timeout: 40000 });
for (const room of ROOMS.filter((r) => r.built)) {
  const by = page.locator('.outside-walk button', { hasText: room.name }).first();
  if ((await by.count()) === 0) {
    check(false, `${room.name}: named on the campus page`);
    continue;
  }
  await by.click();
  await page.waitForTimeout(800);
  const where = await page.evaluate(() => location.hash);
  check(where === `#/room/${room.id}`, `${room.name}: named on the campus page, and opens it`);
  await page.goto(`${URL0}#/outside`);
  await page.getByText('Rooms you can walk into').waitFor({ timeout: 40000 });
}

// ---- looking closer -------------------------------------------------------
//
// A room is six flat pictures on the inside of a cube, so "closer" can only
// mean a narrower lens. The labels are placed through the same number, so if
// zoom works at all they stay on the things they name - and if it is wired
// up wrongly they drift off, which is why one is measured here rather than
// just reading the lens.
//
// The buttons are tested, not only the pinch. The campus taught that lesson:
// a gesture nobody has been told about is the same as no gesture at all, and
// on a laptop there is no second finger to pinch with.
await page.goto(`${URL0}#/room/qbd-table`);
await page.locator('.hall').waitFor({ timeout: 40000 });
await page.locator('.hall-wait').waitFor({ state: 'detached', timeout: 60000 });
await page.waitForTimeout(400);
const lens = () => page.locator('.hall').evaluate((e) => parseFloat(getComputedStyle(e).perspective));
const firstLabel = async () => {
  const l = page.locator('.hall-spot').first();
  return (await l.count()) ? l.boundingBox() : null;
};
const lensWide = await lens();
const labelWide = await firstLabel();
await page.getByRole('button', { name: 'Look closer' }).click();
await page.waitForTimeout(250);
await page.getByRole('button', { name: 'Look closer' }).click();
await page.waitForTimeout(350);
const lensClose = await lens();
const labelClose = await firstLabel();
check(lensClose > lensWide * 1.4, `"Look closer" looks closer (${Math.round(lensWide)} to ${Math.round(lensClose)} px)`);
check(
  !!labelWide && !!labelClose && Math.abs(labelClose.x - labelWide.x) > 20,
  'and the labels move with the things they name, instead of sitting still',
);
await page.getByRole('button', { name: 'Look wider' }).click();
await page.getByRole('button', { name: 'Look wider' }).click();
await page.waitForTimeout(350);
check(Math.abs((await lens()) - lensWide) < 1, 'and "Look wider" puts the room back as it was');
// A label is still a way through, zoomed or not.
await page.locator('.hall-spot').first().click();
await page.waitForTimeout(900);
check(
  (await page.evaluate(() => location.hash)) !== '#/room/qbd-table',
  'and touching one still opens its screen',
);

// ---- a room that is still arriving ----------------------------------------
//
// Six walls are 300 to 600 KB each. On a first visit over a real connection
// they come in one at a time, and before this check existed the screen was
// black - or black with one lit strip down the side - for several seconds,
// which is indistinguishable from an app that has crashed. It was reported
// as one.
await page.route(/wings\/.*\.webp/, async (r) => {
  await new Promise((k) => setTimeout(k, 2500));
  await r.continue();
});
await page.goto(`${URL0}#/room/analysis-hplc`);
await page.locator('.hall').waitFor({ timeout: 40000 });
const cover = page.locator('.hall-wait');
const covered = (await cover.count()) > 0;
check(covered, 'a room that is still loading says so, instead of showing black');
if (covered) {
  check(
    /walls/.test(await cover.innerText()),
    `and it counts the walls in (${(await cover.innerText()).replace(/\n/g, ' ')})`,
  );
}
await cover.waitFor({ state: 'detached', timeout: 90000 });
check(true, 'and it gets out of the way once the room is there');
await page.unroute(/wings\/.*\.webp/);

// ---- walking between the rooms of one wing --------------------------------
await page.goto(`${URL0}#/room/preform-bench`);
await page.locator('.hall').waitFor({ timeout: 40000 });
const through = page.getByRole('button', { name: 'The instrument room' });
if ((await through.count()) === 0) {
  // The other room of the wing has not been rendered yet, and the way
  // through to it is deliberately absent until it has. Offering a door
  // into an empty room would be worse than not offering one.
  check(true, 'no way through to a room of this wing that is not built yet');
} else {
  await through.click();
  await page.waitForTimeout(700);
  check(
    (await page.evaluate(() => location.hash)) === '#/room/preform-instruments',
    'you can walk from one room of a wing into the other',
  );
}

// ---- a room that does not exist -------------------------------------------
await page.goto(`${URL0}#/room/not-a-room`);
await page.waitForTimeout(400);
check(
  await page.getByText('not part of the building').isVisible(),
  'a room that was never built says so instead of breaking',
);

// ---- nothing leaves the device --------------------------------------------
check(offDevice.length === 0, `nothing is fetched from anywhere else (${offDevice.length} off-device requests)`);
check(problems.length === 0, `no errors on the way round (${problems.length})`);
if (problems.length) console.log(problems.slice(0, 5).join('\n'));

await browser.close();
console.log(failed ? `\n${failed} CHECK(S) FAILED` : '\nALL ROOM CHECKS PASSED');
process.exit(failed ? 1 : 0);
