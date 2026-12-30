import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const req = createRequire(import.meta.url);
const nspell = req('nspell');
const sp = nspell(readFileSync('public/dict/en.aff', 'utf8'), readFileSync('public/dict/en.dic', 'utf8'));
const rows = JSON.parse(readFileSync('/tmp/claude-0/s/905545703542/scratchpad/audit/spelling.json', 'utf8'));

const dist = (a, b) => {
  const m = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) m[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      m[i][j] = Math.min(m[i-1][j]+1, m[i][j-1]+1, m[i-1][j-1] + (a[i-1] === b[j-1] ? 0 : 1));
  return m[a.length][b.length];
};
// British spellings the US dictionary rejects, which are correct here.
const BRITISH = /(our|ise|ised|ising|isation|yse|ysed|re|lling|lled|ller|ogue|aemia|oeid)$|^(colour|behaviour|centre|litre|fibre|metre|grey|whilst|towards|programme)/;

const suspect = [];
for (const r of rows) {
  const w = r.word;
  if (/[-'']/.test(w) || /^[A-Z]/.test(w)) continue;         // compounds and proper nouns
  const sug = sp.suggest(w).slice(0, 3);
  if (!sug.length) continue;
  const d = dist(w.toLowerCase(), sug[0].toLowerCase());
  if (d === 1 && !BRITISH.test(w.toLowerCase())) suspect.push({ ...r, suggest: sug, d });
}
console.error(`words one letter away from a dictionary word (possible typos): ${suspect.length}`);
for (const s of suspect) console.error(`   "${s.word}"  ->  ${s.suggest.join(', ')}   ${s.n}x, first on ${s.where}`);
