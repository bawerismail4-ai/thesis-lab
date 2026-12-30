import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
const req = createRequire(import.meta.url);
const nspell = req('nspell');
const aff = readFileSync('public/dict/en.aff', 'utf8');
const dic = readFileSync('public/dict/en.dic', 'utf8');
const sp = nspell(aff, dic);

const screens = JSON.parse(readFileSync('/tmp/claude-0/s/905545703542/scratchpad/audit/screens.json', 'utf8'));
// Words a pharmaceutics thesis uses that a general dictionary will not have.
const DOMAIN = new Set(`sumatriptan succinate gellan deacetylated acyl poloxamer mannitol dodecyl maltoside
mucoadhesive mucoadhesion mucosa mucosal mucociliary nasal intranasal rheology rheological rheometer viscosity
viscoelastic thixotropic thixotropy pseudoplastic shear sonication sonicate aliquot aliquots aliquoted
calibration calibrant absorbance spectrophotometer spectrophotometric nm uv hplc chromatogram chromatography
ftir dsc dta tga endotherm endothermic osmolality osmolarity isotonic hypotonic hypertonic
excipient excipients formulation formulations preformulation reformulation
doe anova rsm lof msres qbd ctq cqa cqas cpp cpps cma cmas ich fda usp ep bp
ivivc pbpk nca auc aumc cmax tmax mrt lambdaz halflife bioavailability bioequivalence
korsmeyer peppas higuchi hixson crowell zero-order
snf simulated gelation gelling gelation's gelled
sprayability actuation actuations actuator plume droplet droplets
tryptamine indole sulfonamide dimethylaminoethyl
microbiological microbiology cfu preservative preservatives benzalkonium edta
centrifuge centrifuged centrifugation supernatant lyophilised lyophilized
reproducibility repeatability robustness linearity specificity selectivity
lod loq rsd sd sem ci df ss ms eta
app pwa ipad iphone offline online passcode passcodes
nostr relay relays indexeddb aes gcm pbkdf
thesis-lab claude dexie vite
tonicity isotonicity mucin ciliary cilia
rung rungs ladder ladders
dossier dossiers
micro ug ml mg kg mm cm pa mpa mpas cp rpm
versus et al ibid
workbench benchtop
tiered
coded uncoded
deionised deionized
parafilm
homogeniser homogenizer homogenised
syringe syringes
cannula
turbidity turbidimetric
zeta
polydispersity
drug-polymer
vitro vivo situ
'`.toUpperCase().split(/\s+/).filter(Boolean).map((w) => w.toLowerCase()));

const bad = new Map();
for (const [route, text] of Object.entries(screens)) {
  for (const raw of text.split(/[^A-Za-z''-]+/)) {
    const w = raw.replace(/^[''-]+|[''-]+$/g, '');
    if (w.length < 3) continue;
    const low = w.toLowerCase();
    if (DOMAIN.has(low)) continue;
    if (/^[A-Z0-9]+$/.test(w)) continue;              // acronyms
    if (/\d/.test(w)) continue;
    if (sp.correct(w) || sp.correct(low) || sp.correct(w[0].toUpperCase() + low.slice(1))) continue;
    if (!bad.has(low)) bad.set(low, { word: w, where: route, n: 0 });
    bad.get(low).n++;
  }
}
const rows = [...bad.values()].sort((a, b) => b.n - a.n);
writeFileSync('/tmp/claude-0/s/905545703542/scratchpad/audit/spelling.json', JSON.stringify(rows, null, 1));
console.error(`distinct words the dictionary does not know: ${rows.length}`);
for (const r of rows.slice(0, 45)) console.error(`  ${String(r.n).padStart(4)}x  ${r.word}   (first seen on ${r.where})`);
