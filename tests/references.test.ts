import { describe, expect, it } from 'vitest';
import {
  decodeEntities,
  dedupeKey,
  describeMerge,
  detectFormat,
  mergeReference,
  normaliseDoi,
  oddCharacters,
  parseBibtex,
  parseFormatted,
  parseMedline,
  parseRis,
  readReferences,
  shortenAuthor,
} from '../src/calc/references';

// ---------------- small pieces ----------------

describe('tidying what comes out of an export', () => {
  it('decodes the entities a browser would', () => {
    expect(decodeEntities('Allergy, Asthma &amp; Immunology Research')).toBe('Allergy, Asthma & Immunology Research');
    expect(decodeEntities('10&nbsp;mg')).toBe('10 mg');
    expect(decodeEntities('&#233;clair &#x00e9;clair')).toBe('éclair éclair');
    expect(decodeEntities('1&ndash;2')).toBe('1\u20132');
    expect(decodeEntities('nothing to do')).toBe('nothing to do');
  });

  it('strips a DOI down to the DOI', () => {
    expect(normaliseDoi('https://doi.org/10.3390/polym16233422')).toBe('10.3390/polym16233422');
    expect(normaliseDoi('http://dx.doi.org/10.1016/j.ijpharm.2015.04.011')).toBe('10.1016/j.ijpharm.2015.04.011');
    expect(normaliseDoi('doi: 10.1208/pt060472')).toBe('10.1208/pt060472');
    // a citation style can leave punctuation hanging off the end
    expect(normaliseDoi("10.1016/j.carres.2014.02.018’].")).toBe('10.1016/j.carres.2014.02.018');
    expect(normaliseDoi('10.1002/14651858.CD009108.pub2.')).toBe('10.1002/14651858.CD009108.pub2');
    expect(normaliseDoi('https://www.ema.europa.eu/en/something')).toBeUndefined();
    expect(normaliseDoi(undefined)).toBeUndefined();
  });

  it('writes an author the way the app stores them', () => {
    expect(shortenAuthor('Smith, John A.')).toBe('Smith JA');
    expect(shortenAuthor('Bassi da Silva, J.')).toBe('Bassi da Silva J');
    expect(shortenAuthor('John A. Smith')).toBe('Smith JA');
    expect(shortenAuthor('Özkan, Burcu')).toBe('Özkan B');
    expect(shortenAuthor('')).toBe('');
  });

  it('spots a letter the export mangled', () => {
    expect(oddCharacters('Hus\u2298y, A.K.')).toBe('\u2298');
    expect(oddCharacters('Husøy, A.K.')).toBeUndefined();
    expect(oddCharacters('Perkušić, M. and Özkan, B.')).toBeUndefined();
  });

  it('knows which format it was handed', () => {
    expect(detectFormat('TY  - JOUR\nTI  - Something\nER  - \n')).toBe('ris');
    expect(detectFormat('@article{key2024,\n  title = {Something},\n}')).toBe('bibtex');
    expect(detectFormat('PMID- 12345678\nTI  - Something\n')).toBe('medline');
    expect(detectFormat('Smith, J. (2024) “Something,” Journal, 1(2), pp. 3-4.')).toBe('formatted');
  });
});

// ---------------- RIS ----------------

const RIS = `TY  - JOUR
TI  - In Situ Thermosensitive Mucoadhesive Nasal Gel Containing Sumatriptan
AU  - Alshraim, Amal
AU  - Alqahtani, Mohammed S.
AU  - Bin Jardan, Yousef A.
PY  - 2024
JO  - Polymers
VL  - 16
IS  - 23
SP  - 3422
DO  - 10.3390/polym16233422
KW  - in situ gel; sumatriptan
AB  - A thermosensitive gel was prepared
  and evaluated ex vivo.
N1  - Read twice
ER  - 

TY  - RPRT
TI  - ICH Q2(R2) Validation of analytical procedures
PY  - 2023
PB  - European Medicines Agency
UR  - https://www.ema.europa.eu/en/ich-q2r2
ER  - 
`;

describe('RIS', () => {
  const refs = parseRis(RIS);

  it('reads every entry and every author', () => {
    expect(refs.length).toBe(2);
    expect(refs[0].authors).toBe('Alshraim A, Alqahtani MS, Bin Jardan YA');
    expect(refs[0].authorsTruncated).toBeUndefined();
  });

  it('puts each field where the app keeps it', () => {
    const r = refs[0];
    expect(r.title).toBe('In Situ Thermosensitive Mucoadhesive Nasal Gel Containing Sumatriptan');
    expect(r.year).toBe('2024');
    expect(r.journal).toBe('Polymers');
    expect(r.volume).toBe('16(23)');
    expect(r.pages).toBe('3422');
    expect(r.doi).toBe('10.3390/polym16233422');
    expect(r.kind).toBe('Research article');
    expect(r.tags).toEqual(['in situ gel', 'sumatriptan']);
    expect(r.notes).toBe('Read twice');
  });

  it('joins a wrapped line back together', () => {
    expect(refs[0].findings).toBe('A thermosensitive gel was prepared and evaluated ex vivo.');
  });

  it('calls a report a guideline and keeps its link', () => {
    expect(refs[1].kind).toBe('Guideline / pharmacopoeia');
    expect(refs[1].journal).toBe('European Medicines Agency');
    expect(refs[1].url).toBe('https://www.ema.europa.eu/en/ich-q2r2');
    expect(refs[1].year).toBe('2023');
  });

  it('takes a page range only when there are two different pages', () => {
    const one = parseRis('TY  - JOUR\nTI  - A\nSP  - 12\nEP  - 12\nER  -\n')[0];
    expect(one.pages).toBe('12');
    const range = parseRis('TY  - JOUR\nTI  - A\nSP  - 12\nEP  - 19\nER  -\n')[0];
    expect(range.pages).toBe('12-19');
  });

  it('finds a DOI hiding in the link field', () => {
    const r = parseRis('TY  - JOUR\nTI  - A\nUR  - https://doi.org/10.1000/abc123\nER  -\n')[0];
    expect(r.doi).toBe('10.1000/abc123');
  });
});

// ---------------- BibTeX ----------------

const BIBTEX = `@article{alshraim_2024,
  title = {In Situ Thermosensitive Mucoadhesive Nasal Gel Containing Sumatriptan},
  author = {Alshraim, Amal and Alqahtani, Mohammed S. and Bin Jardan, Yousef A.},
  journal = {Polymers},
  volume = {16},
  number = {23},
  pages = {3422},
  year = {2024},
  doi = {10.3390/polym16233422},
  keywords = {in situ gel, sumatriptan},
}

@phdthesis{someone_2020,
  title = {Nasal delivery of {Sumatriptan}},
  author = {Perku{\\v{s}}i{\\'c}, Mirna},
  year = {2020},
  school = {University},
}
`;

describe('BibTeX', () => {
  const refs = parseBibtex(BIBTEX);

  it('reads the entries, braces and all', () => {
    expect(refs.length).toBe(2);
    expect(refs[0].title).toBe('In Situ Thermosensitive Mucoadhesive Nasal Gel Containing Sumatriptan');
    expect(refs[0].authors).toBe('Alshraim A, Alqahtani MS, Bin Jardan YA');
    expect(refs[0].volume).toBe('16(23)');
    expect(refs[0].doi).toBe('10.3390/polym16233422');
    expect(refs[0].tags).toEqual(['in situ gel', 'sumatriptan']);
  });

  it('strips the braces a title uses to protect capitals', () => {
    expect(refs[1].title).toBe('Nasal delivery of Sumatriptan');
    expect(refs[1].kind).toBe('Thesis');
  });

  it('turns a page range into one with a single dash', () => {
    const r = parseBibtex('@article{a, title={A}, pages={12--19}}')[0];
    expect(r.pages).toBe('12-19');
  });

  it('ignores @comment and @string', () => {
    expect(parseBibtex('@comment{anything}\n@string{x = "y"}\n@article{a, title={A}}').length).toBe(1);
  });
});

// ---------------- PubMed ----------------

const MEDLINE = `PMID- 39599507
TI  - In Situ Thermosensitive Mucoadhesive Nasal Gel Containing Sumatriptan: In Vitro
      and Ex Vivo Evaluations
FAU - Alshraim, Amal
FAU - Alqahtani, Mohammed S
DP  - 2024 Dec 5
TA  - Polymers
JT  - Polymers
VI  - 16
IP  - 23
PG  - 3422
LID - 10.3390/polym16233422 [doi]
PT  - Journal Article
MH  - *Sumatriptan
AB  - A gel was made.

PMID- 11111111
TI  - A review of nasal delivery
FAU - Someone, A
DP  - 2021
JT  - Pharmaceutics
PT  - Review
`;

describe('PubMed', () => {
  const refs = parseMedline(MEDLINE);

  it('reads both records', () => {
    expect(refs.length).toBe(2);
  });

  it('joins the wrapped title and reads the DOI out of LID', () => {
    expect(refs[0].title).toBe(
      'In Situ Thermosensitive Mucoadhesive Nasal Gel Containing Sumatriptan: In Vitro and Ex Vivo Evaluations',
    );
    expect(refs[0].doi).toBe('10.3390/polym16233422');
    expect(refs[0].volume).toBe('16(23)');
    expect(refs[0].year).toBe('2024');
    expect(refs[0].tags).toEqual(['Sumatriptan']);
  });

  it('marks a review as a review', () => {
    expect(refs[1].kind).toBe('Review');
    expect(refs[0].kind).toBe('Research article');
  });
});

// ---------------- a finished bibliography ----------------

const HTML = `<div class="csl-bib-body">
  <div class="csl-entry">Alshraim, A. <i>et al.</i> (2024) &ldquo;In Situ Thermosensitive Mucoadhesive Nasal Gel Containing Sumatriptan: In Vitro and Ex Vivo Evaluations,&rdquo; <i>Polymers</i>, 16(23), p. 3422. Available at: https://doi.org/10.3390/polym16233422.</div>
  <div class="csl-entry">Derry, C.J., Derry, S. and Moore, R.A. (2012) &ldquo;Sumatriptan (intranasal route of administration) for acute migraine attacks in adults,&rdquo; <i>The Cochrane Database of Systematic Reviews</i>, 2012(2), p. CD009663. Available at: https://doi.org/10.1002/14651858.CD009663.</div>
  <div class="csl-entry"><i>ICH Q2(R2) Validation of analytical procedures - Scientific guideline | European Medicines Agency (EMA)</i> (1994). Available at: https://www.ema.europa.eu/en/ich-q2r2 (Accessed: August 28, 2026).</div>
  <div class="csl-entry">&ldquo;Sumatriptan Nasal Spray&rdquo; (no date). Available at: https://doi.org/10.31003/USPNF_M80107_07_01.</div>
  <div class="csl-entry">Tavagnacco, L. <i>et al.</i> (2023) &ldquo;Molecular origin of the two-step mechanism of gellan aggregation,&rdquo; <i>Science Advances</i>, 9(10), p. eadg4392. Available at: https://doi.org/10.1126/sciadv.adg4392.</div>
  <div class="csl-entry">Robinson, T.E., Moakes, R.J.A. and Grover, L.M. (2021) &ldquo;Low Acyl Gellan as an Excipient,&rdquo; <i>Frontiers in Medical Technology</i>, 3. Available at: https://doi.org/10.3389/fmedt.2021.687681.</div>
  <div class="csl-entry">Jiao, J. and Zhang, L. (2019) &ldquo;Influence of Intranasal Drugs on Mucociliary Clearance,&rdquo; <i>Allergy, Asthma &amp; Immunology Research</i>, 11(3), pp. 306&ndash;319. Available at: https://doi.org/10.4168/aair.2019.11.3.306.</div>
  <div class="csl-entry">Hus&#8856;y, A.K. <i>et al.</i> (2025) &ldquo;Global burden of headache disorders,&rdquo; <i>The Lancet Neurology</i>, 24(12), pp. 1005&ndash;1015. Available at: https://doi.org/10.1016/S1474-4422(25)00402-8.</div>
</div>`;

describe('a bibliography that has already been laid out', () => {
  const refs = parseFormatted(HTML);

  it('finds every entry', () => {
    expect(refs.length).toBe(8);
  });

  it('splits the author, title and journal apart', () => {
    const r = refs[0];
    expect(r.authors).toBe('Alshraim, A.');
    expect(r.authorsTruncated).toBe(true);
    expect(r.title).toBe('In Situ Thermosensitive Mucoadhesive Nasal Gel Containing Sumatriptan: In Vitro and Ex Vivo Evaluations');
    expect(r.journal).toBe('Polymers');
    expect(r.volume).toBe('16(23)');
    expect(r.pages).toBe('3422');
    expect(r.doi).toBe('10.3390/polym16233422');
    expect(r.year).toBe('2024');
  });

  it('keeps a full author list when the style printed one', () => {
    expect(refs[1].authors).toBe('Derry, C.J., Derry, S., Moore, R.A.');
    expect(refs[1].authorsTruncated).toBe(false);
    expect(refs[1].pages).toBe('CD009663');
  });

  it('handles a guideline, where the title comes first and there is no author', () => {
    const r = refs[2];
    expect(r.title).toMatch(/^ICH Q2\(R2\) Validation of analytical procedures/);
    expect(r.authors).toBeUndefined();
    expect(r.kind).toBe('Guideline / pharmacopoeia');
    expect(r.url).toBe('https://www.ema.europa.eu/en/ich-q2r2');
    expect(r.doi).toBeUndefined();
  });

  it('handles a monograph with a quoted title and no year', () => {
    const r = refs[3];
    expect(r.title).toBe('Sumatriptan Nasal Spray');
    expect(r.year).toBeUndefined();
    expect(r.doi).toBe('10.31003/USPNF_M80107_07_01');
    expect(r.warnings).toContain('no year in the entry');
  });

  it('reads an article number as the page', () => {
    expect(refs[4].pages).toBe('eadg4392');
  });

  it('reads a volume with no page after it', () => {
    expect(refs[5].volume).toBe('3');
    expect(refs[5].journal).toBe('Frontiers in Medical Technology');
  });

  it('keeps a journal name that has a comma and an ampersand in it', () => {
    expect(refs[6].journal).toBe('Allergy, Asthma & Immunology Research');
    expect(refs[6].pages).toBe('306-319');
  });

  it('flags a letter the export mangled instead of guessing at it', () => {
    expect(refs[7].authors).toBe('Hus\u2298y, A.K.');
    expect(refs[7].warnings?.join(' ')).toMatch(/mangled a letter/);
  });

  it('reads the same thing from plain text copied off the screen', () => {
    const plain = [
      'Alshraim, A. et al. (2024) “In Situ Thermosensitive Mucoadhesive Nasal Gel Containing Sumatriptan: In Vitro and Ex Vivo Evaluations,” Polymers, 16(23), p. 3422. Available at: https://doi.org/10.3390/polym16233422.',
      'Derry, C.J., Derry, S. and Moore, R.A. (2012) “Sumatriptan for acute migraine attacks in adults,” The Cochrane Database of Systematic Reviews, 2012(2), p. CD009663. Available at: https://doi.org/10.1002/14651858.CD009663.',
    ].join('\n\n');
    const out = parseFormatted(plain);
    expect(out.length).toBe(2);
    expect(out[0].doi).toBe('10.3390/polym16233422');
    expect(out[0].journal).toBe('Polymers');
    expect(out[1].authors).toBe('Derry, C.J., Derry, S., Moore, R.A.');
  });

  it('reads a numbered list, where each reference is one line', () => {
    const numbered = [
      '1. Alshraim A, et al. (2024) “Nasal gel containing sumatriptan,” Polymers, 16(23), p. 3422. https://doi.org/10.3390/polym16233422',
      '2. Derry CJ, Derry S and Moore RA (2012) “Sumatriptan for migraine,” Cochrane Database, 2012(2), p. CD009663. https://doi.org/10.1002/14651858.CD009663',
    ].join('\n');
    const out = parseFormatted(numbered);
    expect(out.length).toBe(2);
    expect(out[1].doi).toBe('10.1002/14651858.CD009663');
  });
});

// ---------------- matching up what is already there ----------------

describe('matching and merging', () => {
  it('matches on the DOI first, then on title and year', () => {
    expect(dedupeKey({ doi: '10.3390/Polym16233422', title: 'A' })).toBe('doi:10.3390/polym16233422');
    expect(dedupeKey({ title: 'A nasal gel!', year: '2024' })).toBe('title:a nasal gel|2024');
    expect(dedupeKey({ title: 'A nasal gel', year: '2024' })).toBe(dedupeKey({ title: 'A  NASAL   gel', year: '2024' }));
  });

  it('fills the gaps without overwriting what you typed', () => {
    const mine = { title: 'My own wording', authors: 'Alshraim, A.', authorsTruncated: true, notes: 'Read it twice' };
    const better = {
      title: 'The real title',
      authors: 'Alshraim A, Alqahtani MS, Bin Jardan YA',
      journal: 'Polymers',
      findings: 'An abstract',
      notes: 'Something else',
    };
    const merged = mergeReference(mine, better);
    expect(merged.title).toBe('My own wording'); // what you wrote stays
    expect(merged.notes).toBe('Read it twice');
    expect(merged.journal).toBe('Polymers'); // a blank field is filled
    expect(merged.findings).toBe('An abstract');
    expect(merged.authors).toBe('Alshraim A, Alqahtani MS, Bin Jardan YA'); // a full list beats "et al."
    expect(merged.authorsTruncated).toBeUndefined();
  });

  it('does not replace a full author list with a shortened one', () => {
    const full = { authors: 'Alshraim A, Alqahtani MS', title: 'A' };
    const short = { authors: 'Alshraim, A.', authorsTruncated: true, title: 'A' };
    expect(mergeReference(full, short).authors).toBe('Alshraim A, Alqahtani MS');
  });

  it('gathers the tags from both', () => {
    const merged = mergeReference({ tags: ['gel'] }, { tags: ['nasal', 'gel'] });
    expect(new Set(merged.tags)).toEqual(new Set(['gel', 'nasal']));
  });

  it('says in words what a merge would change', () => {
    const changed = describeMerge({ title: 'A' }, { title: 'B', journal: 'Polymers', year: '2024' });
    expect(changed).toEqual(['year', 'journal']);
    expect(describeMerge({ title: 'A', journal: 'P' }, { title: 'A', journal: 'P' })).toEqual([]);
  });
});

describe('reading a whole file', () => {
  it('reports what it found and warns about a printed bibliography', () => {
    const out = readReferences(HTML);
    expect(out.format).toBe('formatted');
    expect(out.references.length).toBe(8);
    expect(out.note).toMatch(/already been shortened/);
    expect(out.note).toMatch(/et al/);
  });

  it('says nothing about shortening when the export is a proper one', () => {
    const out = readReferences(RIS);
    expect(out.format).toBe('ris');
    expect(out.note).not.toMatch(/shortened/);
  });

  it('points out an entry that appears twice in the same file', () => {
    const twice = `TY  - JOUR
TI  - First title
DO  - 10.1208/s12249-025-03171-y
ER  - 
TY  - JOUR
TI  - A different title, same DOI
DO  - 10.1208/s12249-025-03171-y
ER  - 
`;
    const out = readReferences(twice);
    expect(out.duplicatesInFile.length).toBe(1);
    expect(out.duplicatesInFile[0].titles.length).toBe(2);
    expect(out.note).toMatch(/more than once in the file/);
  });
});
