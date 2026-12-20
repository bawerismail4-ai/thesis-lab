// End-to-end check in a real (headless) browser: run `npm run build`, then
// `npx vite preview --port 4173` and `node scripts/smoke-test.mjs [outdir]`.
// It clicks through the app like a user and saves screenshots.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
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

// Fake microphone so the voice-note check can run unattended.
const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
const phone = { ...devices['iPhone 13'], deviceScaleFactor: 2 };
delete phone.defaultBrowserType;

async function newPage(ctx) {
  const page = await ctx.newPage();
  page.on('console', (m) => m.type() === 'error' && (errors.push(m.text()), process.env.APP_DEBUG && console.log('CONSOLE:', m.text())));
  page.on('pageerror', (e) => (errors.push(String(e)), process.env.APP_DEBUG && console.log('PAGEERROR:', String(e))));
  return page;
}

// A tiny photo made on the fly.
const ctx = await browser.newContext({ ...phone, acceptDownloads: true, permissions: ['microphone'], userAgent: 'Mozilla/5.0 (X11; Linux x86_64) Chrome/130 TestPhoneSize' });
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

step = 'add ready-made evaluation sections';
await page.goto(URL0 + '#/sections');
await page.getByRole('button', { name: '+ Add a ready-made section' }).click();
await page.getByRole('heading', { name: 'Evaluation' }).waitFor();
await page.locator('.modal div', { has: page.getByRole('heading', { name: 'Evaluation', exact: true }) })
  .getByRole('button', { name: /Add all/ })
  .first()
  .click();
await page.getByText(/sections added/).waitFor();
await page.locator('.modal').getByRole('button', { name: 'Close' }).click();
await page.goto(URL0 + '#/s/eval-release');
await page.getByRole('heading', { name: /In vitro release/ }).waitFor();
check(true, 'evaluation sections added to an app that already had data');

step = 'release profile with mean and SD';
await page.goto(URL0 + '#/s/eval-release/new');
await page.getByLabel('Sample', { exact: true }).fill('F3 – release run 1');
const times = ['0', '0.5', '1', '2', '4', '6'];
const vals = [
  ['0', '0', '0'],
  ['15.2', '14.8', '15.6'],
  ['22.4', '21.8', '23.1'],
  ['38.9', '40.2', '39.4'],
  ['61.3', '60.1', '62.5'],
  ['75.2', '74.1', '76.0'],
];
for (let i = 0; i < times.length; i++) {
  await page.getByLabel(`Time (h) row ${i + 1}`).fill(times[i]);
  for (let j = 0; j < 3; j++) await page.getByLabel(`Row ${i + 1} value ${j + 1}`).fill(vals[i][j]);
}
check(await page.getByText('22.43 ± 0.651').isVisible(), 'row mean ± SD computed (22.43 ± 0.651)');
check(await page.locator('.series-chart').first().isVisible(), 'release chart drawn while typing');
await page.getByRole('button', { name: 'Save' }).click();
await page.getByRole('heading', { name: 'F3 – release run 1' }).waitFor();
check(await page.locator('.series-chart').first().isVisible(), 'saved entry shows the profile chart');
await shot(page, '09-release');

step = 'calculators';
await page.goto(URL0 + '#/calculators');
await page.getByLabel('C1 – stock concentration').fill('10');
await page.getByLabel('V1 – volume of stock').fill('5');
await page.getByLabel('C2 – final concentration').fill('2');
await page.getByText('Final volume (V2) =').waitFor();
check(await page.getByText('25', { exact: true }).first().isVisible(), 'dilution answer 25');
await page.getByLabel('Strength wanted (%)').fill('18');
await page.getByLabel('Batch size (g or mL)').first().fill('50');
check(await page.getByText(/9 g/).first().isVisible(), '18 % of 50 g = 9 g');
await page.getByLabel('Buffer').selectOption('snf');
await page.getByLabel('Volume to prepare (mL)').fill('500');
check(await page.getByText('4.385 g').isVisible(), 'simulated nasal fluid scaled to 500 mL');
await shot(page, '10-calculators');

step = 'nasal calculators';
await page.getByRole('button', { name: /Nasal in situ gel/ }).click();
await page.getByLabel('Ingredient 1').fill('Ephedrine sulfate');
await page.getByLabel('Percent 1').fill('1');
await page.getByLabel('E value 1').fill('0.23');
await page.getByLabel('Batch volume (mL)').fill('30');
const tonic = await page.locator('.calc-answer').first().innerText();
check(/0\.201 g/.test(tonic), `isotonicity: ${tonic.split('\n')[0].slice(0, 80)}`);
await page.getByLabel('Grams per litre 1').fill('9');
const osm = await page.locator('.calc-answer', { hasText: 'mOsm/L' }).innerText();
check(/308/.test(osm), `osmolarity of normal saline: ${osm.slice(0, 50)}`);

await page.getByLabel('Drug concentration (mg/mL)').fill('10');
await page.getByLabel('Volume per actuation (µL)').selectOption('100');
await page.getByLabel('Dose wanted (mg)').fill('2');
await page.getByLabel('Fill volume of the bottle (mL)').fill('5');
const spray = await page.locator('.calc-answer', { hasText: 'One spray delivers' }).innerText();
check(/1 mg/.test(spray) && /23/.test(spray), `spray dose: ${spray.replace(/\s+/g, ' ').slice(0, 90)}`);

await page.getByLabel('Detachment weight (g)').fill('5.2');
await page.getByLabel('Contact area (cm²)').fill('2');
const muco = await page.locator('.calc-answer', { hasText: 'Force =' }).innerText();
check(/0\.05099/.test(muco) && /0\.2549/.test(muco), `mucoadhesive force: ${muco.replace(/\s+/g, ' ').slice(0, 80)}`);

await page.getByLabel('Drug weighed in (total) (mg)').fill('50');
await page.getByLabel('Free drug in the supernatant (mg)').fill('8.5');
await page.getByLabel('Polymer / lipid used (mg)').fill('200');
const ee = await page.locator('.calc-answer', { hasText: 'EE =' }).innerText();
check(/83 %/.test(ee) && /17\.18/.test(ee), `entrapment: ${ee.replace(/\s+/g, ' ').slice(0, 70)}`);
await shot(page, '23-nasal-calculators');

step = 'release and permeation calculators';
await page.getByRole('button', { name: /Release and permeation/ }).click();
await page.getByLabel('Release time points').fill('1, 2, 4');
await page.getByLabel('Absorbance readings').fill('0.5, 0.9, 1.2');
await page.getByLabel('Calibration slope').fill('0.05');
await page.getByLabel('Volume in the vessel (mL)').fill('50');
await page.getByLabel('Volume taken each time (mL)').fill('5');
await page.getByLabel('Dose in the formulation (mg)').fill('10');
const rel = await page.locator('table.data', { hasText: 'Cumulative' }).innerText();
check(/13\.4/.test(rel), 'cumulative release corrected for the samples taken');

await page.getByLabel('Permeation times').fill('1, 2, 3, 4, 5, 6');
await page.getByLabel('Cumulative amount permeated').fill('20, 60, 100, 140, 180, 220');
await page.getByLabel('Bore diameter (cm)').fill('2');
const perm = await page.locator('.calc-answer', { hasText: 'Flux =' }).innerText();
check(/12\.73/.test(perm) && /0\.5 h/.test(perm), `flux and lag time: ${perm.replace(/\s+/g, ' ').slice(0, 80)}`);
await shot(page, '24-permeation');

step = 'dilution planner and units';
await page.getByRole('button', { name: /Making up solutions/ }).click();
await page.getByLabel('Stock concentration (µg/mL)').fill('100');
await page.getByLabel('Concentrations wanted').fill('50, 25, 10, 5');
const plan = await page.locator('table.data', { hasText: 'Add diluent' }).innerText();
check(/5 mL/.test(plan), 'dilution plan worked out');
await page.getByLabel('Molecular weight (g/mol)').last().fill('194.19');
await page.getByLabel('Concentration (µg/mL)', { exact: true }).fill('100');
check((await page.getByLabel('Same thing in (µM)').inputValue()).startsWith('514.9'), 'µg/mL converted to µM');

step = 'batch composition with % w/w';
await page.goto(URL0 + '#/sections/batches');
const addReady = page.getByRole('button', { name: /Add \d+ ready-made field/ });
if (await addReady.count()) {
  await addReady.click();
  await page.getByRole('button', { name: 'Save changes' }).click();
  await page.getByText('Section saved').waitFor();
}
await page.goto(URL0 + '#/s/batches/new');
await page.getByLabel('Batch code').fill('F3');
await page.getByLabel('Batch size', { exact: true }).first().fill('50');
const ing = [
  ['Poloxamer 407', 'Gelling agent', '9'],
  ['HPMC K4M', 'Mucoadhesive', '0.25'],
  ['Sumatriptan succinate', 'API', '0.5'],
];
for (let i = 0; i < ing.length; i++) {
  if (i > 0) await page.getByRole('button', { name: '+ Ingredient' }).click();
  await page.getByRole('textbox', { name: `Ingredient ${i + 1}`, exact: true }).fill(ing[i][0]);
  await page.getByRole('textbox', { name: `Function ${i + 1}`, exact: true }).fill(ing[i][1]);
  await page.getByRole('textbox', { name: `Amount ${i + 1}`, exact: true }).fill(ing[i][2]);
}
check(await page.getByText('18 %', { exact: true }).isVisible(), '9 g in a 50 g batch shows as 18 %');
check(await page.getByText('40.25 g').isVisible(), 'vehicle to make up is 40.25 g');
await page.getByRole('button', { name: 'Save' }).click();
await page.getByRole('heading', { name: 'F3', exact: true }).waitFor();
check(await page.getByText('0.5 %').first().isVisible(), 'saved batch shows % w/w of each ingredient');
await shot(page, '11-composition');

step = 'Box-Behnken design';
await page.goto(URL0 + '#/sections');
await page.getByRole('button', { name: '+ Add a ready-made section' }).click();
const designRow = page.locator('.field-row', { hasText: 'Experimental design' });
if (await designRow.count()) await designRow.getByRole('button', { name: 'Add' }).click();
await page.locator('.modal').getByRole('button', { name: 'Close' }).click();
await page.goto(URL0 + '#/s/design/new');
await page.getByLabel('Design name').fill('BBD for poloxamer gel');
const factors = [
  ['Poloxamer 407', '%', '16', '20'],
  ['HPMC K4M', '%', '0.2', '0.6'],
  ['Drug', 'mg/mL', '5', '15'],
];
for (let i = 0; i < factors.length; i++) {
  await page.getByRole('button', { name: '+ Factor' }).click();
  await page.getByRole('textbox', { name: `Factor ${i + 1} name`, exact: true }).fill(factors[i][0]);
  await page.getByRole('textbox', { name: `Factor ${i + 1} unit`, exact: true }).fill(factors[i][1]);
  await page.getByRole('textbox', { name: `Factor ${i + 1} low`, exact: true }).fill(factors[i][2]);
  await page.getByRole('textbox', { name: `Factor ${i + 1} high`, exact: true }).fill(factors[i][3]);
}
await page.getByRole('button', { name: '+ Response' }).click();
await page.getByLabel('Response 1 name').fill('Gelation temperature');
await page.getByLabel('Response 1 unit').fill('°C');
await page.getByRole('button', { name: 'Generate run table' }).click();
await page.getByText(/Box-Behnken design · 3 factors · 15 runs/).waitFor();
check(true, 'Box-Behnken: 15 runs generated for 3 factors');
const firstRun = page.locator('.series-view table.data tbody tr').first();
check((await firstRun.innerText()).includes('16'), 'run 1 shows the real amount (16 %) for the low level');
await page.getByLabel('Run 1 Gelation temperature').fill('33.5');
await page.getByLabel('Run 2 Gelation temperature').fill('31.2');
await page.getByRole('button', { name: '🎲 Randomise order' }).click();
await page.getByRole('button', { name: 'Save' }).click();
await page.getByRole('heading', { name: 'BBD for poloxamer gel' }).waitFor();
check(await page.getByText(/2 of 15 runs have results/).isVisible(), 'saved design keeps the results typed in');
await shot(page, '12-design');

step = 'release kinetics';
await page.goto(URL0 + '#/analysis');
await page.getByText(/Best fit:/).waitFor();
const bestText = await page.locator('.card', { hasText: 'Best fit:' }).first().innerText();
check(/R² = 0\.9\d+/.test(bestText), `kinetics fitted: ${bestText.split('\n')[0]}`);
check((await page.locator('table.data tbody tr').count()) >= 4, 'all kinetic models listed');
await page.locator('table.data tbody tr', { hasText: 'Korsmeyer-Peppas' }).click();
await page.getByText(/log\(% released\) against log\(time\)/).first().waitFor();
check(true, 'Korsmeyer-Peppas plot shown with its release exponent');
await shot(page, '13-kinetics');

step = 'response surface';
await page.goto(URL0 + '#/s/design');
await page.getByText('BBD for poloxamer gel').click();
await page.getByRole('link', { name: /Edit/ }).click();
// fill every run so a quadratic model can be fitted (the run table is the one
// with a Run column; the other table on the page only lists the factor levels)
const runTable = page.locator('table.data').filter({ has: page.locator('th', { hasText: 'Run' }) }).first();
const runRows = runTable.locator('tbody tr');
const runCount = await runRows.count();
for (let i = 0; i < runCount; i++) {
  await runRows.nth(i).locator('input').first().fill(String(28 + ((i * 7) % 11) * 0.5));
}
const filled = await runRows.evaluateAll(
  (rows) => rows.filter((r) => (r.querySelector('input')?.value ?? '').trim() !== '').length,
);
check(filled === runCount && runCount === 15, `all ${runCount} runs have a result typed in (${filled})`);
await page.getByRole('button', { name: 'Save' }).click();
await page.getByRole('heading', { name: 'BBD for poloxamer gel' }).waitFor();
await page.goto(URL0 + '#/analysis?tab=surface');
await page.getByRole('button', { name: /Response surface/ }).click();
try {
  await page.getByText(/adjusted R²/).waitFor({ timeout: 8000 });
} catch (e) {
  if (process.env.APP_DEBUG) {
    console.log('PAGE TEXT:', (await page.locator('main').innerText()).slice(0, 1200));
  }
  throw e;
}
check(await page.getByText(/Gelation temperature = /).isVisible(), 'model equation shown for the response');
check(await page.getByText(/Which terms matter most/).isVisible(), 'effect ranking shown');
check(await page.getByRole('heading', { name: 'Analysis of variance' }).isVisible(), 'ANOVA table shown');
const anovaRows = await page.locator('table.data tbody tr', { hasText: 'Model' }).first().innerText();
check(/\d/.test(anovaRows), `ANOVA model row has numbers: ${anovaRows.replace(/\s+/g, ' ').slice(0, 70)}`);
check(await page.getByText(/Predicted R²/).isVisible(), 'predicted R² shown');
check(await page.getByRole('rowheader', { name: 'Adequate precision' }).isVisible(), 'adequate precision shown');
check(await page.getByRole('heading', { name: 'Lack of fit' }).isVisible(), 'lack-of-fit test shown');
check((await page.locator('svg.surface-plot').count()) >= 1, 'contour map drawn');
await page.getByRole('heading', { name: 'Analysis of variance' }).scrollIntoViewIfNeeded();
await shot(page, '14a-anova');
await page.getByRole('heading', { name: 'Response surface' }).last().scrollIntoViewIfNeeded();
await shot(page, '14b-contour');
check((await page.locator('svg.surface-plot.diag').count()) === 3, 'three diagnostic plots drawn');
await page.getByRole('heading', { name: 'Diagnostic plots' }).scrollIntoViewIfNeeded();
await shot(page, '14d-diagnostics');
await page.getByRole('button', { name: '3D surface' }).first().click();
check((await page.locator('svg.surface-plot polygon').count()) > 100, '3D surface drawn');
await shot(page, '14c-surface3d');
await page.getByRole('button', { name: 'Contour map' }).first().click();
await page.getByText(/Drop the terms that do not matter/).click();
await page.getByText(/Analysis of variance/).first().waitFor();
check(await page.getByText(/R² =/).first().isVisible(), 'reduced model still fits');
await page.getByText(/Drop the terms that do not matter/).click();
await page.getByLabel('Goal for Gelation temperature').selectOption('target');
await page.getByLabel('Target for Gelation temperature').fill('32');
await page.getByText('Suggested formulation').waitFor();
const suggestion = await page.locator('.banner', { hasText: 'Suggested formulation' }).innerText();
check(/Poloxamer 407: [\d.]+ %/.test(suggestion), `optimum suggested: ${suggestion.split('\n').slice(1, 4).join(' | ')}`);
await shot(page, '14-surface');

step = 'statistics bench';
await page.goto(URL0 + '#/analysis?tab=stats');
await page.getByRole('button', { name: /Compare two/ }).click();
await page.getByLabel('Group 1', { exact: true }).fill('32.1, 31.8, 32.4, 32.0, 31.9, 32.3');
await page.getByLabel('Group 2', { exact: true }).fill('30.2, 30.5, 29.8, 30.1, 30.6, 30.0');
await page.getByText(/Welch/).first().waitFor();
const tTest = await page.locator('.banner', { hasText: 'Two-sample' }).innerText();
check(/t = 12\.09/.test(tTest), `Welch t-test computed: ${tTest.split('\n')[1]}`);
check(/p < 0\.0001/.test(tTest), 'p-value written the way a thesis does');
check((await page.getByText(/Spread check/).isVisible()), 'the spread check is offered too');
check((await page.getByText(/Normality:/).isVisible()), 'normality of each group is checked');
await shot(page, '22a-compare');

await page.getByRole('button', { name: /Compare several/ }).click();
await page.getByLabel('Readings 1', { exact: true }).fill('88.2 89.1 87.6');
await page.getByLabel('Readings 2', { exact: true }).fill('92.4 93.1 91.8');
await page.getByLabel('Readings 3', { exact: true }).fill('85.0 84.2 85.9');
const anovaBox = await page.locator('.banner', { hasText: 'One-way ANOVA' }).innerText();
check(/F\(2, 6\) = 72\.1/.test(anovaBox), `one-way ANOVA computed: ${anovaBox.split('\n')[1]}`);
const tukey = await page.locator('table.data', { hasText: 'vs' }).last().innerText();
check(/Formulation A vs Formulation B/.test(tukey) && /differ/.test(tukey), "Tukey's pairwise table shown");
await page.getByRole('heading', { name: /honestly significant/ }).scrollIntoViewIfNeeded();
await shot(page, '22b-tukey');

await page.getByRole('button', { name: /Calibration/ }).click();
await page.getByRole('textbox', { name: 'Concentrations of the standards' }).fill('0, 2, 4, 6, 8, 10');
await page.getByRole('textbox', { name: /Readings \(absorbance/ }).fill('0.012, 0.145, 0.281, 0.420, 0.551, 0.698');
const calTable = await page.locator('table.data').first().innerText();
check(/0\.1937/.test(calTable), `LOD computed: ${calTable.split('\n').find((l) => /LOD/.test(l))}`);
check(/0\.5868/.test(calTable), 'LOQ computed');
await page.getByRole('textbox', { name: 'Read a concentration back from a measurement' }).fill('0.350');
check(/4\.98/.test(await page.locator('.calc-answer').innerText()), 'a reading is turned back into a concentration');

await page.getByRole('button', { name: /Release profiles/ }).click();
await page.getByRole('textbox', { name: 'Reference profile (% released)' }).fill('20, 45, 65, 80, 88');
await page.getByRole('textbox', { name: 'Test profile (% released)' }).fill('18, 42, 62, 78, 85');
const f2 = await page.locator('.banner', { hasText: 'f2 =' }).innerText();
check(/f2 = 77\.42/.test(f2) && /are similar/.test(f2), `f1 and f2 computed: ${f2.split('\n')[0]}`);

await page.getByRole('button', { name: /Outliers/ }).click();
await page.getByRole('textbox', { name: 'The readings to check' }).fill('12.1 12.3 12.0 12.4 12.2 15.9');
const grubbsBox = await page.locator('.banner', { hasText: 'Grubbs' }).innerText();
check(/is an outlier/.test(grubbsBox), `Grubbs' test flags the odd reading: ${grubbsBox.split('\n')[1].slice(0, 60)}`);

await page.getByRole('button', { name: /Stability/ }).click();
await page.getByRole('textbox', { name: 'Time points (months)' }).fill('0, 3, 6, 9, 12');
await page.getByRole('textbox', { name: 'Assay or content at each time' }).fill('100.2, 99.1, 98.3, 97.2, 96.4');
const shelf = await page.locator('.banner', { hasText: 'Shelf life' }).innerText();
check(/15\.46/.test(shelf), `shelf life from the ICH band: ${shelf.split('\n')[0]}`);
check((await page.locator('svg.surface-plot').count()) >= 1, 'stability chart drawn');
await page.getByRole('textbox', { name: 'Temperatures (°C)' }).fill('25, 40, 60');
await page.getByRole('textbox', { name: 'Rate constant at each temperature' }).fill('0.0012, 0.0048, 0.0251');
const arrB = await page.locator('.banner', { hasText: 'Activation energy' }).innerText();
check(/71\.7/.test(arrB), `Arrhenius activation energy: ${arrB.split('\n')[0]}`);
await shot(page, '22-statistics');

step = 'in-silico modelling';
await page.goto(URL0 + '#/modelling');
await page.getByRole('heading', { name: 'In-silico modelling' }).waitFor();
const ncaTable = await page.locator('table.data').first().innerText();
check(/78/.test(ncaTable), `Cmax read off the curve: ${ncaTable.split('\n')[0]}`);
check(/3\.492/.test(ncaTable), 'half life from the terminal slope');
check(/451\.56/.test(ncaTable), 'AUC to infinity');
check(/5\.285/.test(ncaTable), 'mean residence time');
await page.getByLabel('Brain AUC, nasal').fill('480');
await page.getByLabel('Plasma AUC, nasal').fill('400');
await page.getByLabel('Brain AUC, intravenous').fill('150');
await page.getByLabel('Plasma AUC, intravenous').fill('500');
const dte = await page.locator('.banner', { hasText: 'Drug targeting efficiency' }).innerText();
check(/400/.test(dte), `nose-to-brain targeting worked out: ${dte.split('\n')[1]?.slice(0, 70)}`);
await shot(page, '25-nca');

await page.getByRole('button', { name: /Model fitting/ }).click();
await page.getByRole('row', { name: /One compartment, first-order absorption/ }).waitFor();
const fitTable = await page.locator('table.data').first().innerText();
check(/-54\.3/.test(fitTable), `models ranked by AIC: ${fitTable.split('\n')[1]?.slice(0, 70)}`);
check(/-26\.227/.test(fitTable), 'the simpler model is scored too');
const twoComp = await page.locator('.banner', { hasText: 'Two compartments' }).innerText();
check(/e\^/.test(twoComp), 'the fitted equation is written out');
check((await page.locator('svg.surface-plot').count()) >= 2, 'fitted curve and residuals both drawn');
await shot(page, '26-model-fit');

await page.getByRole('button', { name: /In vitro \/ in vivo/ }).click();
const levelA = await page.locator('.banner', { hasText: 'Level A correlation' }).innerText();
check(/1\.010/.test(levelA), `Level A correlation found: ${levelA.split('\n')[1]?.slice(0, 80)}`);
const laRows = await page.locator('table.data', { hasText: 'Pairs used' }).innerText();
check(/1\.0099/.test(laRows), `slope and R² of the correlation reported: ${laRows.replace(/\s+/g, ' ').slice(0, 70)}`);
await page.getByLabel('Predicted Cmax').fill('50');
await page.getByLabel('Predicted AUC').fill('440');
const pe = await page.locator('.banner', { hasText: 'prediction error' }).innerText();
check(/predicts this formulation/.test(pe), `prediction error inside the limits: ${pe.split('\n')[0]?.slice(0, 80)}`);
await shot(page, '27-ivivc');

await page.getByRole('button', { name: /Whole-body model/ }).click();
await page.getByRole('rowheader', { name: 'Brain' }).first().waitFor();
const organTable = await page.locator('table.data', { hasText: 'Blood flow' }).innerText();
check(/Cardiac|Brain/.test(organTable), 'every organ listed with its volume and blood flow');
const pbpkRows = await page.locator('table.data').nth(1).innerText();
check(/Brain-to-plasma/.test(pbpkRows), `whole-body model ran: ${pbpkRows.split('\n').find((l) => /Plasma Cmax/.test(l))}`);
const drift = pbpkRows.split('\n').find((l) => /drift/.test(l)) ?? '';
check(/e-1[0-9]/.test(drift), `the amounts stay accounted for: ${drift}`);
const sens = await page.locator('table.data', { hasText: '20 % higher' }).innerText();
check(/Brain partition coefficient/.test(sens), 'sensitivity analysis ranks the parameters');
// the worked example is a base, so the app should pick Rodgers and Rowland
const method = await page.getByLabel('Partition coefficient method').inputValue();
check(method === 'auto', 'the partition method is chosen from the chemistry by default');
check(
  /worked back from a blood-to-plasma ratio/.test(await page.locator('body').innerText()),
  'Rodgers and Rowland used for the basic drug, with the binding taken from the blood',
);
const organs = page.locator('table.data', { hasText: 'Blood flow' });
const beforeKidney = (await organs.getByRole('row', { name: /^Kidney/ }).innerText()).split('\t').pop();
await page.getByLabel('Partition coefficient method').selectOption('poulin');
const afterKidney = (await organs.getByRole('row', { name: /^Kidney/ }).innerText()).split('\t').pop();
check(Number(beforeKidney) > Number(afterKidney), `the base partitions further by Rodgers (${beforeKidney}) than by Poulin (${afterKidney})`);
await page.getByLabel('Partition coefficient method').selectOption('auto');
await shot(page, '28-pbpk');

await page.getByRole('button', { name: /Keep this run in the notebook/ }).click();
await page.getByText('Physiologically based model (perfusion limited)').waitFor({ timeout: 20000 });
const kept = await page.locator('body').innerText();
check(/Physiologically based model/.test(kept), 'the run is kept in the notebook as an entry');
check(/Brain AUC/.test(kept), 'the numbers that came out are kept with it');

step = 'library and citation export';
await page.goto(URL0 + '#/s/library/new');
await page.getByLabel('Title', { exact: true }).fill('Thermoresponsive polymers for nasal drug delivery');
await page.getByLabel('Authors').fill('Smith J, Patel R, Chen L');
await page.getByLabel('Year').fill('2021');
await page.getByLabel('Journal / publisher').fill('Int J Pharm');
await page.getByLabel('Volume (issue)').fill('602(1)');
await page.getByLabel('Pages').fill('120-131');
await page.getByLabel('DOI').fill('10.1016/j.ijpharm.2021.120131');
await page.getByRole('button', { name: 'Save' }).click();
await page.getByRole('heading', { name: /Thermoresponsive polymers/ }).waitFor();
await page.goto(URL0 + '#/s/library');
await page.locator('main').getByRole('link', { name: /Citations/ }).click();
await page.getByRole('heading', { name: 'Citations', exact: true }).waitFor();
const vanc = await page.getByLabel('Reference list').inputValue();
check(/^1\. Smith J, Patel R, Chen L\. Thermoresponsive polymers for nasal drug delivery\. Int J Pharm\. 2021;602\(1\):120-131\. doi:10\.1016/.test(vanc), `Vancouver reference built: ${vanc.slice(0, 70)}…`);
await page.getByLabel('Style').selectOption('apa');
const apa = await page.getByLabel('Reference list').inputValue();
check(apa.includes('Smith, J., Patel, R., & Chen, L.') && apa.includes('https://doi.org/10.1016'), 'APA style formats the same entry');
await shot(page, '15-citations');

step = 'importing references';
// Three entries: one that repeats the one typed above (so it should be filled
// in, not duplicated), and two new ones.
const ris = [
  'TY  - JOUR',
  'TI  - Thermoresponsive polymers for nasal drug delivery',
  'AU  - Smith, Jane A.',
  'AU  - Patel, Rajesh',
  'AU  - Chen, Li',
  'PY  - 2021',
  'JO  - International Journal of Pharmaceutics',
  'VL  - 602',
  'IS  - 1',
  'SP  - 120',
  'EP  - 131',
  'DO  - 10.1016/j.ijpharm.2021.120131',
  'UR  - https://example.org/thermoresponsive',
  'AB  - Poloxamer 407 blends gelled between 30 and 34 degrees Celsius.',
  'KW  - in situ gel',
  'ER  - ',
  '',
  'TY  - JOUR',
  'TI  - Mucoadhesive gellan gum gels for sumatriptan',
  'AU  - Okafor, N.',
  'PY  - 2023',
  'JO  - European Journal of Pharmaceutical Sciences',
  'VL  - 180',
  'SP  - 106331',
  'DO  - 10.1016/j.ejps.2023.106331',
  'ER  - ',
  '',
  'TY  - RPRT',
  'TI  - Guideline on the pharmaceutical quality of inhalation and nasal products',
  'PY  - 2006',
  'PB  - European Medicines Agency',
  'ER  - ',
  '',
].join('\n');
await page.goto(URL0 + '#/import-references');
await page.getByRole('heading', { name: 'Import references', exact: true }).waitFor();
await page.setInputFiles('input[type=file]', { name: 'library.ris', mimeType: 'application/x-research-info-systems', buffer: Buffer.from(ris, 'utf8') });
await page.getByText(/Read 3 references from an RIS export/).waitFor({ timeout: 15000 });
check(true, 'RIS file read on the device, 3 entries found');
const previewRows = page.locator('table.data tbody tr');
check((await previewRows.count()) === 3, 'preview lists all three entries');
check(
  (await previewRows.filter({ hasText: 'Mucoadhesive gellan gum' }).innerText()).includes('Added'),
  'a reference that is not in the library yet is marked as new',
);
const repeat = await previewRows.filter({ hasText: 'Thermoresponsive polymers' }).innerText();
check(/Fills in/.test(repeat) && !/Added/.test(repeat), 'the entry already in the library will be filled in, not added again');
check(
  (await previewRows.filter({ hasText: 'inhalation and nasal products' }).innerText()).includes('European Medicines Agency'),
  'a report entry keeps its publisher',
);
await shot(page, '15b-import-preview');
await page.getByRole('button', { name: /Import 3 references/ }).click();
await page.getByRole('heading', { name: /Library/ }).waitFor({ timeout: 15000 });
const libText = await page.locator('main').innerText();
check(libText.includes('Mucoadhesive gellan gum gels for sumatriptan'), 'the imported reference is in the Library');
check(libText.includes('Guideline on the pharmaceutical quality'), 'the imported guideline is in the Library too');
await page.goto(URL0 + '#/s/library');
const typedRow = page.locator('main').getByRole('link', { name: /Thermoresponsive polymers/ }).first();
await typedRow.click();
await page.getByRole('heading', { name: /Thermoresponsive polymers/ }).waitFor();
const detail = await page.locator('main').innerText();
check(detail.includes('Poloxamer 407 blends gelled between 30 and 34'), 'the empty key-findings field was filled in from the file');
check(detail.includes('Int J Pharm'), 'the journal typed by hand was kept, not replaced by the one in the file');
check(detail.includes('Smith J, Patel R, Chen L'), 'the author list typed by hand was kept too');
await page.goto(URL0 + '#/history');
check((await page.locator('main').innerText()).includes('Imported 2 references and filled in 1'), 'the whole import is one undo step');

step = 'importing the same file twice changes nothing';
await page.goto(URL0 + '#/import-references');
await page.setInputFiles('input[type=file]', { name: 'library.ris', mimeType: 'application/x-research-info-systems', buffer: Buffer.from(ris, 'utf8') });
await page.getByText(/already here with nothing to add/).waitFor({ timeout: 15000 });
check(
  (await page.locator('main').innerText()).includes('3 already here with nothing to add'),
  'a second import of the same file finds nothing left to do',
);
check(await page.getByRole('button', { name: /Import \d+ reference/ }).isDisabled(), 'the Import button is switched off when there is nothing to take');

step = 'a pasted bibliography is read too';
await page.getByLabel('Paste references').fill(
  'Mehta, R. et al. (2019) \u2018Nasal in situ gel of zolmitriptan\u2019, Drug Delivery, 26(1), pp. 334\u2013342. doi: 10.1080/10717544.2019.1573862.',
);
await page.getByRole('button', { name: /See what is in it/ }).click();
await page.getByText(/Read 1 reference from a finished bibliography/).waitFor({ timeout: 15000 });
check(
  (await page.locator('table.data tbody tr').first().innerText()).includes('et al.'),
  'a pasted bibliography is read, and the shortened author list is pointed out',
);
await page.getByRole('button', { name: /Import 1 reference/ }).click();
await page.getByRole('heading', { name: /Library/ }).waitFor({ timeout: 15000 });
check((await page.locator('main').innerText()).includes('Nasal in situ gel of zolmitriptan'), 'the pasted reference is saved');

step = 'ready-made experimental procedures';
await page.goto(URL0 + '#/procedures');
await page.getByRole('heading', { name: 'Ready-made procedures', exact: true }).waitFor();
const procRows = page.locator('ul.list > li');
check((await procRows.count()) >= 18, `${await procRows.count()} written procedures offered`);
check(
  (await page.locator('.banner.warn').first().innerText()).includes('not validated for your drug'),
  'the page says plainly that these are drafts to be checked against the references',
);
await page.getByRole('button', { name: 'Read it' }).first().click();
const firstFull = await page.locator('table.data').first().innerText();
check(firstFull.includes('critical'), 'a procedure marks its critical steps');
const detailText = await page.locator('.card').filter({ hasText: 'When it goes wrong' }).first().innerText();
check(detailText.includes('When it goes wrong'), 'every procedure says what to do when it goes wrong');
check(detailText.includes('References this follows'), 'and names the references it follows');
await shot(page, '15c-procedures');
await page.getByRole('button', { name: 'Tick all', exact: true }).click();
const addBtn = page.getByRole('button', { name: /Add \d+ to Experimental steps/ });
check(/Add 18 to Experimental steps/.test(await addBtn.innerText()), 'all of them can be added at once');
await addBtn.click();
await page.getByRole('heading', { name: /Experimental steps/ }).waitFor({ timeout: 20000 });
const procSection = await page.locator('main').innerText();
check(procSection.includes('Stability study under ICH conditions'), 'the stability procedure is in the section');
check(procSection.includes('Ex vivo permeation across excised nasal mucosa'), 'and the ex vivo permeation one');
check((await page.locator('main').innerText()).includes('Draft'), 'they arrive marked as drafts');
await page.goto(URL0 + '#/history');
check(
  (await page.locator('main').innerText()).includes('Added 18 ready-made procedures'),
  'adding them all is one undo step',
);
await page.goto(URL0 + '#/s/procedures');
await page.locator('main').getByRole('link', { name: /Ion-activated in situ gel/ }).first().click();
await page.getByRole('heading', { name: /Ion-activated in situ gel/ }).waitFor();
const oneProc = await page.locator('main').innerText();
check(oneProc.includes('Disperse the gellan gum'), 'the steps came across into the record');
check(oneProc.includes('Fish-eyes'), 'so did the troubleshooting');
check(oneProc.includes('Check every amount, time and temperature'), 'and the warning to check it against the references');
await shot(page, '15d-procedure-record');

step = 'expiry alerts';
const iso = (d) => new Date(Date.now() + d * 86400000).toISOString().slice(0, 10);
await page.goto(URL0 + '#/s/materials/new');
await page.getByLabel('Material').fill('Poloxamer 407');
await page.getByLabel('Expiry date').fill(iso(-5));
await page.getByRole('button', { name: 'Save' }).click();
await page.getByRole('heading', { name: 'Poloxamer 407' }).waitFor();
await page.goto(URL0 + '#/s/materials/new');
await page.getByLabel('Material').fill('Benzalkonium chloride');
await page.getByLabel('Expiry date').fill(iso(12));
await page.getByRole('button', { name: 'Save' }).click();
await page.getByRole('heading', { name: 'Benzalkonium chloride' }).waitFor();
await page.goto(URL0 + '#/');
const expiryCard = page.locator('.card', { hasText: 'Expiring materials' });
await expiryCard.waitFor();
await expiryCard.scrollIntoViewIfNeeded();
check(await expiryCard.getByText(/Expired/).first().isVisible(), 'expired material flagged on the dashboard');
check(await expiryCard.getByText(/12 days left/).isVisible(), 'material expiring in 12 days flagged');
await shot(page, '16-expiry');

step = 'figure and table lists';
await page.goto(URL0 + '#/s/writing/new');
await page.getByLabel('Chapter number').fill('3');
await page.getByLabel('Chapter title').fill('Materials and methods');
await page.getByLabel('Figures').fill('Fig 3.1 - Experimental design layout\nTube inversion set-up');
await page.getByLabel('Tables').fill('Composition of F1-F9');
await page.getByRole('button', { name: 'Save' }).click();
await page.getByRole('heading', { name: 'Materials and methods' }).waitFor();
await page.goto(URL0 + '#/s/writing/new');
await page.getByLabel('Chapter number').fill('4');
await page.getByLabel('Chapter title').fill('Results and discussion');
await page.getByLabel('Figures').fill('Release profile of F1-F9');
await page.getByRole('button', { name: 'Save' }).click();
await page.getByRole('heading', { name: 'Results and discussion' }).waitFor();
await page.goto(URL0 + '#/figures');
await page.getByRole('heading', { name: /List of figures/ }).waitFor();
const figRows = await page.locator('table.data tbody tr').allInnerTexts();
check(figRows[0].includes('Figure 3.1') && figRows[0].includes('Experimental design layout'), 'figures numbered by chapter, own numbering ignored');
check(figRows.some((r) => r.includes('Figure 4.1') && r.includes('Release profile')), 'figures from chapter 4 continue the numbering');
await page.getByRole('button', { name: 'Tables' }).click();
await page.getByRole('heading', { name: /List of tables/ }).waitFor();
check((await page.locator('table.data tbody tr').first().innerText()).includes('Table 3.1'), 'tables numbered separately');
await shot(page, '17-figures');

step = 'procedures with decision gates';
await page.goto(URL0 + '#/sections');
await page.getByRole('button', { name: '+ Add a ready-made section' }).click();
// Experimental steps is already there: the ready-made procedures added it.
await page.locator('.field-row', { hasText: 'Quality by Design' }).getByRole('button', { name: 'Add' }).click();
await page.locator('.modal').getByRole('button', { name: 'Close' }).click();
await page.goto(URL0 + '#/s/procedures/new');
await page.locator('#f-name').fill('Preparation of the poloxamer in situ gel (cold method)');
await page.getByLabel('Stage').selectOption('Formulation');
await page.getByRole('button', { name: '📋 Paste a list' }).click();
await page.getByLabel('One step per line').fill('1. Disperse poloxamer 407 in cold purified water\n2) Keep at 4 °C overnight\n- Add HPMC K4M slowly\n- Add the drug solution and make up to weight');
await page.getByRole('button', { name: 'Add these steps' }).click();
await page.waitForTimeout(300);
check((await page.locator('.step-row').count()) === 4, '4 steps imported from a pasted list');
await page.locator('.step-row').nth(0).getByText('Critical step').click();
await page.locator('.step-row').nth(1).getByLabel(/Decision gate/).fill('Solution must be clear; if hazy, keep at 4 °C and check again');
await page.getByRole('button', { name: 'Save' }).click();
await page.getByRole('heading', { name: /Preparation of the poloxamer/ }).waitFor();
const procedure = await page.locator('.steps-view').innerText();
check(/1 decision gate/.test(procedure) && /critical/.test(procedure), 'procedure shows its decision gate and critical step');
await page.locator('.steps input[type=checkbox]').first().click();
await page.waitForTimeout(1200);
check((await page.locator('.steps-view').innerText()).includes('1 of 4 steps done'), 'ticking a step saves straight away');
await shot(page, '18-procedure');

step = 'quality by design pass/fail';
for (const [batch, temp] of [['F1', '26.2'], ['F2', '32.4']]) {
  await page.goto(URL0 + '#/s/eval-gel-temp/new');
  await page.locator('#f-batchLabel').fill(batch);
  await page.getByLabel('Value 1').fill(temp);
  await page.getByRole('button', { name: 'Save' }).click();
  await page.getByRole('heading', { name: batch }).waitFor();
}
await page.goto(URL0 + '#/s/qbd/new');
await page.locator('#f-name').fill('Target product profile');
await page.getByLabel('Element').selectOption('Critical quality attributes');
await page.getByRole('button', { name: '+ Add target' }).click();
await page.locator('.step-row').first().locator('input[type=text]').first().fill('Gelation temperature');
await page.getByLabel('Section for target 1').selectOption('eval-gel-temp');
await page.getByLabel('Field for target 1').selectOption('values');
await page.getByLabel('Lower limit for target 1').fill('28');
await page.getByLabel('Upper limit for target 1').fill('34');
await page.getByLabel('Unit for target 1').fill('°C');
check((await page.locator('.step-row').first().innerText()).includes('28 to 34 °C'), 'target reads back in plain words');
await page.getByRole('button', { name: 'Save' }).click();
await page.getByRole('heading', { name: 'Target product profile' }).waitFor();
await page.goto(URL0 + '#/qbd');
await page.getByRole('heading', { name: 'Quality check' }).waitFor();
const quality = await page.locator('.card').first().innerText();
check(/0 of 1 met/.test(quality) && /✗ fail/.test(quality), 'results tested against the target: F1 fails the 28–34 °C range');
await page.locator('table.data tbody tr').first().click();
await page.waitForTimeout(200);
const perBatch = await page.locator('.card').first().innerText();
check(/pass.+F2/s.test(perBatch) && /fail.+F1/s.test(perBatch), 'each batch judged separately');
await shot(page, '19-quality');

step = 'automatic correction';
await page.goto(URL0 + '#/s/notebook/new');
await page.locator('#f-title').fill('viscocity of F3');
await page.locator('#f-entry').fill('the gell showed low viscocity at 25 °C .it was mesurement number 2');
await page.locator('#f-title').click();
await page.waitForTimeout(300);
check((await page.locator('#f-title').inputValue()) === 'Viscosity of F3', 'typing mistakes corrected when you leave the box');
check(
  (await page.locator('#f-entry').inputValue()) === 'The gell showed low viscosity at 25 °C. It was measurement number 2',
  'spacing and sentence capitals tidied as well',
);
await page.getByRole('button', { name: /Check spelling/ }).click();
await page.getByRole('heading', { name: 'Spelling' }).waitFor({ timeout: 30000 });
const spelling = await page.locator('.modal').innerText();
check(/gell/.test(spelling) && /\bgel\b/.test(spelling), 'dictionary check suggests “gel” for “gell”');
await shot(page, '20-spelling');
await page.locator('.modal').getByRole('button', { name: 'Close' }).click();

step = 'supervisor conversation';
await page.goto(URL0 + '#/sections');
await page.getByRole('button', { name: '+ Add a ready-made section' }).click();
await page.locator('.field-row', { hasText: 'Supervisor' }).getByRole('button', { name: 'Add' }).click();
await page.locator('.modal').getByRole('button', { name: 'Close' }).click();
await page.goto(URL0 + '#/supervisor');
await page.getByPlaceholder(/Write your note/).fill('Can I use sheep nasal mucosa for the permeation study?');
const chatPhoto = page.waitForEvent('filechooser');
await page.getByRole('button', { name: /📷 Picture/ }).click();
await (await chatPhoto).setFiles({ name: 'setup.png', mimeType: 'image/png', buffer: Buffer.from(photoPng, 'base64') });
await page.locator('.attach .photos img').first().waitFor();
await page.getByRole('button', { name: /Edit picture/ }).first().click();
await page.getByRole('heading', { name: 'Edit picture' }).waitFor();
await page.waitForTimeout(400);
await page.getByRole('button', { name: '↻ Rotate' }).click();
const canvasBox = await page.locator('canvas.img-edit').boundingBox();
await page.mouse.move(canvasBox.x + 25, canvasBox.y + 25);
await page.mouse.down();
await page.mouse.move(canvasBox.x + 110, canvasBox.y + 80, { steps: 8 });
await page.mouse.up();
await page.getByRole('button', { name: /Save as a new picture/ }).click();
await page.waitForTimeout(800);
check(!(await page.getByRole('heading', { name: 'Edit picture' }).isVisible().catch(() => false)), 'picture rotated, drawn on and saved as a copy');
await page.getByRole('button', { name: /Voice note/ }).click();
await page.waitForTimeout(1500);
await page.getByRole('button', { name: /Stop/ }).click();
await page.waitForTimeout(800);
check(await page.locator('.attach audio').first().isVisible(), 'voice note recorded on the device');
await page.getByRole('button', { name: /Add to the conversation/ }).click();
await page.waitForTimeout(600);
check(/sheep nasal mucosa/.test(await page.locator('.bubble').first().innerText()), 'message added to the thread');
check((await page.locator('.bubble audio').count()) === 1, 'voice note plays back from the thread');
await page.getByRole('button', { name: /Supervisor/ }).first().click();
await page.getByPlaceholder(/what your supervisor said/).fill('yes, but keep the mucosa in buffer and use it within 2 h');
await page.getByRole('button', { name: /Add to the conversation/ }).click();
await page.waitForTimeout(600);
const reply = await page.locator('.bubble').nth(1).innerText();
check(/needs a reply/.test(reply) && /Yes, but keep/.test(reply), 'their reply is flagged and corrected as it is typed');
await page.locator('.bubble').nth(1).getByRole('button', { name: /Make a task/ }).click();
await page.waitForTimeout(600);
await page.goto(URL0 + '#/s/meetings');
check(/keep the mucosa in buffer/i.test(await page.locator('main').innerText()), 'a task was made from the message');
await page.goto(URL0 + '#/supervisor');
await shot(page, '21-supervisor');

step = 'work is not lost when the app locks';
await page.goto(URL0 + '#/s/notebook/new');
await page.locator('#f-title').fill('Half-written entry');
await page.locator('#f-entry').fill('Tube inversion at 2 C per minute, gel formed at');
await page.getByRole('button', { name: 'Lock' }).click();
await page.getByText('Enter your passcode').waitFor();
await page.getByLabel('Passcode').fill(PASS);
await page.getByRole('button', { name: 'Unlock' }).click();
await page.waitForTimeout(600);
await page.goto(URL0 + '#/s/notebook/new');
check(/Unsaved changes from earlier/.test(await page.locator('main').innerText()), 'unsaved work is offered back after the app locks');
check((await page.locator('#f-entry').inputValue()).includes('gel formed at'), 'the half-written entry is still there');
page.once('dialog', (d) => d.accept());
await page.getByRole('button', { name: 'Cancel' }).click();
await page.waitForTimeout(400);
await page.goto(URL0 + '#/s/notebook/new');
check((await page.locator('#f-entry').inputValue()) === '', 'and it is gone once thrown away');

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
check(await page.getByLabel('Reference list at the end').isVisible(), 'whole-thesis PDF offers a reference list');
await page.getByRole('button', { name: '1. Create PDF' }).click();
await page.getByText('PDF ready').waitFor({ timeout: 30000 });
const dl2 = page.waitForEvent('download');
await page.getByRole('button', { name: /Save \/ share PDF/ }).click();
const pdf = await dl2;
await pdf.saveAs(`${OUT}/report.pdf`);
check(true, `PDF saved: ${pdf.suggestedFilename()}`);
const pdfBytes = readFileSync(`${OUT}/report.pdf`, 'latin1');
check(pdfBytes.includes('List of figures') && pdfBytes.includes('Figure 3.1'), 'whole-thesis PDF contains the numbered list of figures');
check(pdfBytes.includes('References') && pdfBytes.includes('Smith J'), 'whole-thesis PDF ends with the reference list');
check(
  pdfBytes.includes('Analysis of variance') && pdfBytes.includes('Adequate precision'),
  'whole-thesis PDF contains the ANOVA table for the design',
);
check(pdfBytes.includes('Contour map of'), 'whole-thesis PDF contains the contour map');
check(
  pdfBytes.includes('In-silico runs') && pdfBytes.includes('Physiologically based model'),
  'whole-thesis PDF contains the in-silico run that was kept',
);
check(pdfBytes.includes('Brain-to-plasma exposure ratio'), 'the modelling results are written out in the PDF');
check(
  pdfBytes.includes('Experimental steps') && pdfBytes.includes('Ion-activated in situ gel'),
  'whole-thesis PDF contains the experimental procedures',
);
check(pdfBytes.includes('Disperse the gellan gum'), 'with each procedure printed step by step');
await page.goto(URL0 + '#/export?section=eval-release');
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
