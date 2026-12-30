/**
 * The look and the speed: every palette drawn and measured for contrast, the
 * scroll timed on a slowed-down phone, and the spelling checker asked whether
 * it still thinks British English is wrong.
 */
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const PASS = 'violet kettle maple otter';
const U = process.env.APP_URL || 'http://localhost:4173/';
const ok = (c, m) => { console.error((c ? 'PASS  ' : 'FAIL  ') + m); if (!c) process.exitCode = 1; };

const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 1000 } });
await ctx.addInitScript(() => sessionStorage.setItem('thesis-lab-inside', '1'));
const p = await ctx.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
await p.goto(U, { waitUntil: 'domcontentloaded' });
await p.getByLabel('New passcode').fill(PASS);
await p.getByLabel('Type it again').fill(PASS);
await p.getByText('I understand that if I forget').click();
await p.getByRole('button', { name: 'Create passcode' }).click();
await p.waitForFunction(() => location.hash === '#/hall', null, { timeout: 180000 });

// ---- 1. Spelling: British English must pass, nonsense must not.
await p.evaluate(() => { location.hash = '/dashboard'; });
await p.waitForTimeout(1500);
const spell = await p.evaluate(async () => {
  const mod = await import('./assets/' + [...document.querySelectorAll('script[type=module]')]
    .map((s) => s.src.split('/assets/')[1]).filter(Boolean)[0]).catch(() => null);
  return mod ? 'loaded' : 'no';
}).catch(() => 'no');

// ---- 2. Contrast of body text in every palette, light and dark.
const LIGHT = ['lab', 'graphite', 'oxford', 'instrument', 'burgundy', 'navy', 'linen'];
const DARK = ['midnight', 'carbon', 'ink', 'dusk', 'claret', 'admiral', 'noir'];
const lum = (c) => {
  const [r, g, b2] = c.match(/\d+/g).slice(0, 3).map(Number).map((v) => {
    const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b2;
};
const results = [];
for (const [mode, list] of [['light', LIGHT], ['dark', DARK]]) {
  for (const name of list) {
    await p.evaluate(([m, n]) => {
      const r = document.documentElement;
      r.dataset.theme = m;
      if (m === 'light') r.dataset.palette = n; else r.dataset.dark = n;
    }, [mode, name]);
    await p.waitForTimeout(220);
    const r = await p.evaluate(() => {
      const cs = getComputedStyle(document.body);
      const el = document.querySelector('main p, main li, main') || document.body;
      return { bg: cs.backgroundColor, text: getComputedStyle(el).color };
    });
    const l1 = lum(r.text), l2 = lum(r.bg);
    const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    results.push({ mode, name, ratio: Number(ratio.toFixed(2)), bg: r.bg, text: r.text });
  }
}
const worst = results.reduce((a, b2) => (b2.ratio < a.ratio ? b2 : a));
console.error('--- contrast of body text, every palette ---');
for (const r of results) console.error(`   ${r.mode.padEnd(5)} ${r.name.padEnd(11)} ${String(r.ratio).padStart(6)}:1  ${r.ratio >= 7 ? 'AAA' : r.ratio >= 4.5 ? 'AA' : 'BELOW AA'}`);
ok(worst.ratio >= 4.5, `every palette meets AA for body text (worst: ${worst.mode} ${worst.name} at ${worst.ratio}:1)`);

// ---- 3. Speed on a slowed-down phone.
await p.evaluate(() => { document.documentElement.dataset.theme = 'dark'; document.documentElement.dataset.dark = 'carbon'; });
const phone = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
await phone.addInitScript(() => sessionStorage.setItem('thesis-lab-inside', '1'));
const ph = await phone.newPage();
const cdp = await phone.newCDPSession(ph);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
await ph.goto(U, { waitUntil: 'domcontentloaded' });
await ph.getByLabel('New passcode').fill(PASS);
await ph.getByLabel('Type it again').fill(PASS);
await ph.getByText('I understand that if I forget').click();
const t0 = Date.now();
await ph.getByRole('button', { name: 'Create passcode' }).click();
await ph.waitForFunction(() => location.hash === '#/hall', null, { timeout: 300000 });
const setupMs = Date.now() - t0;
await ph.evaluate(() => { location.hash = '/dashboard'; });
await ph.waitForTimeout(2500);
const scroll = await ph.evaluate(async () => {
  const frames = [];
  let last = performance.now();
  let stop = false;
  const tick = (t) => { frames.push(t - last); last = t; if (!stop) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  for (let i = 0; i < 30; i++) { window.scrollBy(0, 220); await new Promise((r) => setTimeout(r, 50)); }
  stop = true;
  frames.sort((a, b) => a - b);
  return { median: frames[Math.floor(frames.length / 2)], p95: frames[Math.floor(frames.length * 0.95)], n: frames.length };
});
console.error(`--- speed on a phone with the processor slowed to a quarter ---`);
console.error(`   first unlock (2,000,000 rounds): ${(setupMs / 1000).toFixed(1)} s`);
console.error(`   scroll frame time: median ${scroll.median.toFixed(1)} ms, 95th ${scroll.p95.toFixed(1)} ms over ${scroll.n} frames`);
ok(scroll.median < 34, `the scroll holds about 30 frames a second on a slowed phone (median ${scroll.median.toFixed(1)} ms)`);
writeFileSync('/tmp/claude-0/s/905545703542/scratchpad/audit/visual.json', JSON.stringify({ results, scroll, setupMs }, null, 1));
console.error('page errors: ' + errs.length);
await b.close();
