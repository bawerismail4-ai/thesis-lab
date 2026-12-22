// Characterisation: what you measured, against what is known.
//
// WHY THIS IS NOT A TABLE OF NUMBERS
//
// The obvious way to build this is to put the published value for each
// technique into the app and mark a measurement right or wrong against it.
// That would be wrong, and the search that preceded this file is the reason.
//
// Look at what the literature actually says about sumatriptan succinate:
//
//   The ultraviolet maximum is 282 nm - in WATER. In 0.1 M hydrochloric acid
//   the same compound peaks at about 226 nm, and in acetonitrile at about
//   228 nm. A "lambda max" with no solvent beside it is not a fact, it is
//   half of one, and judging your reading against the wrong half would make
//   a correct measurement look like a failure.
//
//   The melting endotherm is reported at 165.6, at 168.8 and at 172 degrees
//   by three different groups. None of them is wrong. Differential scanning
//   calorimetry depends on heating rate, pan type, sample mass and how the
//   peak is read, and a six-degree spread between laboratories is ordinary.
//
//   In the infrared, the sources agree closely on two bands - the N-H stretch
//   near 3371 and the S=O stretch near 1080 to 1084 - and disagree about
//   others: one group assigns 1341 and 1169 to the sulfone, while others put
//   the sulfone at 1080 and give 1299 to C-N.
//
// So this module stores, for every expected value: a RANGE rather than a
// point, the CONDITIONS it only holds under, EVERY source that reported it,
// and an honest note of whether the sources agree. A measurement is reported
// as consistent or not consistent with the published range - never as right
// or wrong.
//
// AND THE THING THE LITERATURE CANNOT DO FOR YOU
//
// Identity is not established against a number in a paper. It is established
// against a REFERENCE STANDARD of the same material, run on YOUR instrument,
// on the same day, with the same settings. The published values here tell you
// whether you are in the right part of the world; your own standard tells you
// whether the bottle contains what the label says. Every pack in this file
// says so, and the app asks for your own standard beside the published range.

export type Technique =
  | 'uv'
  | 'hplc'
  | 'ftir'
  | 'dsc'
  | 'xrd'
  | 'laser'
  | 'zeta'
  | 'tga'
  | 'nmr'
  | 'sem'
  | 'other';

export const TECHNIQUES: { id: Technique; name: string; short: string; what: string }[] = [
  { id: 'uv', name: 'Ultraviolet spectrophotometry', short: 'UV', what: 'Identity by absorption maximum, and assay by a calibration line.' },
  { id: 'hplc', name: 'High performance liquid chromatography', short: 'HPLC', what: 'Assay, purity and degradation products, separated before they are measured.' },
  { id: 'ftir', name: 'Infrared spectroscopy', short: 'FTIR', what: 'Which functional groups are present, and whether the drug and the excipients have reacted.' },
  { id: 'dsc', name: 'Differential scanning calorimetry', short: 'DSC', what: 'Melting, crystal form, and whether the drug is still crystalline in the formulation.' },
  { id: 'xrd', name: 'X-ray powder diffraction', short: 'XRD', what: 'Crystalline or amorphous, and which polymorph.' },
  { id: 'laser', name: 'Laser diffraction', short: 'Laser diffraction', what: 'Droplet or particle size distribution: D10, D50, D90 and the span.' },
  { id: 'zeta', name: 'Dynamic light scattering and zeta potential', short: 'DLS / zeta', what: 'Size in suspension, polydispersity, and surface charge.' },
  { id: 'tga', name: 'Thermogravimetric analysis', short: 'TGA', what: 'Water and solvent content, and where decomposition begins.' },
  { id: 'nmr', name: 'Nuclear magnetic resonance', short: 'NMR', what: 'Structure confirmation, where it is available to you.' },
  { id: 'sem', name: 'Scanning electron microscopy', short: 'SEM', what: 'What the surface and the particles actually look like.' },
  { id: 'other', name: 'Another technique', short: 'Other', what: 'Anything else your laboratory runs.' },
];

/** How well the published sources agree about a value. */
export type Agreement =
  /** Several independent reports, close together. */
  | 'consistent'
  /** Several reports that do not agree. The spread is shown and explained. */
  | 'disputed'
  /** One report only. Treat with care. */
  | 'single'
  /** Nothing was found. The student is told exactly what to go and get. */
  | 'missing';

export interface Expected {
  id: string;
  /** "Absorption maximum", "N-H stretch", "Melting endotherm". */
  what: string;
  /** The published range. Null when nothing was found. */
  low: number | null;
  high: number | null;
  unit: string;
  /**
   * The conditions the range only holds under. REQUIRED in spirit: a value
   * without them is not usable, and the app says so when it is empty.
   */
  conditions: string;
  sources: string[];
  agreement: Agreement;
  /** What the student must do if this is missing, or must watch if it is not. */
  note?: string;
  /** How far outside the range still counts as consistent, in the same unit. */
  tolerance?: number;
}

export interface Pack {
  technique: Technique;
  /** What this pack is for: "Sumatriptan succinate, as received". */
  subject: string;
  expected: Expected[];
  /** What to bring, when the pack has gaps. */
  bring: string[];
  /** The standing caveats for this technique. */
  caveats: string[];
}

const S = {
  uvWater:
    'Shrivastava, A. and Gupta, V.B. (2013), Development and validation of UV-spectrophotometric methods for sumatriptan succinate, and its degradation behaviour under stress',
  uvAcid: 'The same stability study, measuring in 0.1 M hydrochloric acid rather than water',
  uvMeCN: 'The same stability study, measuring in acetonitrile',
  dscA: 'A sublingual tablet study reporting a sharp endotherm at 168.75 °C',
  dscB: 'A formulation study reporting a sharp endotherm at 171.97 °C',
  dscC: 'A matrix study reporting the drug melting at 165.55 °C',
  ir1: 'A sublingual tablet study: N-H stretch 3371.34, S=O stretch 1083.92 cm⁻¹',
  ir2: 'A buccoadhesive tablet study: N-H stretch 3371.21, S=O stretch 1082.33 cm⁻¹',
  ir3: 'A floating pulsatile study: S=O stretch 1081 cm⁻¹',
  irDisputed: 'A fourth study assigning 1341, 1169 and 1082 cm⁻¹ all to the sulfone group',
};

const OWN_STANDARD =
  'The published range tells you whether you are in the right part of the world. It does not establish identity. For that you run a REFERENCE STANDARD of the same material on the same instrument, on the same day, with the same settings, and compare the two directly. Record the standard\u2019s result beside yours.';

/**
 * What is known about sumatriptan succinate, honestly reported.
 *
 * Everything here came from the published literature and carries its source.
 * Where the sources disagree, the range spans them and the disagreement is
 * stated rather than averaged away. Where nothing reliable was found, the
 * value is left empty and the student is told what to fetch and from where.
 */
export function sumatriptanPacks(): Pack[] {
  return [
    {
      technique: 'uv',
      subject: 'Sumatriptan succinate',
      expected: [
        {
          id: 'uv-water',
          what: 'Absorption maximum',
          low: 281,
          high: 283,
          unit: 'nm',
          conditions: 'in water',
          sources: [S.uvWater],
          agreement: 'single',
          tolerance: 2,
          note: 'This value belongs to WATER and to nothing else. Measure in a different solvent and you should expect a different maximum - see the rows below.',
        },
        {
          id: 'uv-acid',
          what: 'Absorption maximum',
          low: 225,
          high: 227,
          unit: 'nm',
          conditions: 'in 0.1 M hydrochloric acid',
          sources: [S.uvAcid],
          agreement: 'single',
          tolerance: 2,
          note: 'The same compound, 56 nm away from its value in water. This is why a maximum quoted without its solvent is not a fact.',
        },
        {
          id: 'uv-acn',
          what: 'Absorption maximum',
          low: 227,
          high: 229,
          unit: 'nm',
          conditions: 'in acetonitrile',
          sources: [S.uvMeCN],
          agreement: 'single',
          tolerance: 2,
        },
        {
          id: 'uv-snf',
          what: 'Absorption maximum',
          low: null,
          high: null,
          unit: 'nm',
          conditions: 'in simulated nasal fluid, or in whatever medium your release study uses',
          sources: [],
          agreement: 'missing',
          note: 'Nothing published was found for your release medium, and there may be nothing to find. Measure it: scan your own standard in the medium you will actually assay in, and record the maximum here with the date. That is the number your assay should use, not the one from water.',
        },
      ],
      bring: [
        'A scan of your own reference standard, in the solvent you will assay in. Ten minutes on the instrument, and it replaces every borrowed number on this screen.',
        'The certificate of analysis from whoever supplied your drug. It states the assay, the water content and often the identity tests, for YOUR batch rather than somebody else\u2019s.',
        'The pharmacopoeial monograph for sumatriptan succinate, if your laboratory holds one. It is the only source here that carries legal weight.',
      ],
      caveats: [
        OWN_STANDARD,
        'A single-wavelength ultraviolet method cannot tell sumatriptan from its degradation products: they absorb too. A result that does not move during a stability study proves nothing unless the method has been shown to be stability indicating, which in practice means chromatography.',
        'Gellan and mannitol must be shown not to absorb at your wavelength. Scan a placebo at the same concentration and record it; if it absorbs, the assay is measuring the formulation, not the drug.',
      ],
    },
    {
      technique: 'ftir',
      subject: 'Sumatriptan succinate',
      expected: [
        {
          id: 'ir-nh',
          what: 'N-H stretch',
          low: 3360,
          high: 3380,
          unit: 'cm⁻¹',
          conditions: 'solid state',
          sources: [S.ir1, S.ir2],
          agreement: 'consistent',
          tolerance: 15,
          note: 'Two independent studies within 0.2 cm⁻¹ of each other. Note that this band is the indole and sulfonamide N-H together; the sources do not separate them, and neither should your thesis.',
        },
        {
          id: 'ir-so',
          what: 'S=O stretch of the sulfonamide',
          low: 1078,
          high: 1086,
          unit: 'cm⁻¹',
          conditions: 'solid state',
          sources: [S.ir1, S.ir2, S.ir3],
          agreement: 'consistent',
          tolerance: 10,
          note: 'Three studies between 1081 and 1084. This is the most reliable identifying band for this molecule in the published work.',
        },
        {
          id: 'ir-sulfone-disputed',
          what: 'Further sulfone bands',
          low: 1169,
          high: 1341,
          unit: 'cm⁻¹',
          conditions: 'solid state; ASSIGNMENT DISPUTED',
          sources: [S.irDisputed, S.ir1],
          agreement: 'disputed',
          note: 'The sources genuinely disagree here. One group assigns 1341 and 1169 to the sulfone; others put the sulfone at about 1082 and assign a band near 1299 to C-N instead. Do not present either assignment as settled. If you need these bands in your argument, say which assignment you followed and whose.',
        },
      ],
      bring: [
        'Your own spectrum of the drug as received. The comparison that matters in a compatibility study is your drug against your physical mixture, both on your instrument, not either against a paper.',
        'Spectra of gellan and of mannitol, run alone. A compatibility conclusion needs all three.',
      ],
      caveats: [
        OWN_STANDARD,
        'Infrared compatibility is a weak test and is often over-claimed. Bands shifting by a few wavenumbers between a drug and a physical mixture is normal and is not evidence of a reaction; bands disappearing, or new ones appearing, is. Say which you saw.',
        'A physical mixture is not the formulation. Showing drug and polymer are compatible when ground together does not show they are compatible in a hydrated gel at 25 °C for six months. That is what the stability study is for.',
      ],
    },
    {
      technique: 'dsc',
      subject: 'Sumatriptan succinate',
      expected: [
        {
          id: 'dsc-melt',
          what: 'Melting endotherm',
          low: 165,
          high: 173,
          unit: '°C',
          conditions: 'heating rate and pan type NOT stated consistently across the sources',
          sources: [S.dscA, S.dscB, S.dscC],
          agreement: 'disputed',
          tolerance: 3,
          note: 'Three groups report 165.6, 168.8 and 172.0 °C. None is wrong. The peak depends on heating rate, pan type, sample mass and whether the onset or the peak is reported, and a spread of this size between laboratories is ordinary. Report YOUR value with YOUR heating rate beside it, and compare it with your own reference standard rather than with this range.',
        },
        {
          id: 'dsc-mannitol',
          what: 'Mannitol melting endotherm',
          low: null,
          high: null,
          unit: '°C',
          conditions: 'depends on which polymorph you have',
          sources: [],
          agreement: 'missing',
          note: 'Mannitol exists in more than one crystal form and they melt at different temperatures, so a single figure would mislead you. Get this from your supplier\u2019s certificate of analysis, which states the grade, or run your own mannitol as received. If your thesis argues about the drug being amorphous in the formulation, you will need to know which mannitol peak is which.',
        },
      ],
      bring: [
        'Your heating rate, pan type and purge gas, written down before the first run. The published values are not comparable with yours unless you state them.',
        'A run of the drug as received, a run of each excipient alone, and a run of the physical mixture. Without all of them the thermogram of the formulation cannot be read.',
        'The supplier certificate for your mannitol grade, which names the polymorph.',
      ],
      caveats: [
        OWN_STANDARD,
        'A melting peak disappearing in the formulation is the usual evidence offered for the drug being amorphous or dissolved. It is reasonable, but it is not proof on its own: the drug may simply be too dilute to see. Confirm with X-ray diffraction if the argument matters.',
        'Gellan is a polysaccharide and has no sharp melting point. A broad endotherm below 150 °C in a gellan-containing sample is almost always water leaving, not a transition. Thermogravimetry run alongside tells you which.',
      ],
    },
    {
      technique: 'laser',
      subject: 'The spray, from the device',
      expected: [
        {
          id: 'laser-d50',
          what: 'Median droplet size (D50)',
          low: null,
          high: null,
          unit: 'µm',
          conditions: 'your device, your actuation, your distance from the laser',
          sources: [],
          agreement: 'missing',
          note: 'There is no published target to copy: droplet size belongs to the DEVICE at least as much as to the formulation, and a figure from a paper using a different pump is of no use to you. What is firmly established is the lower bound - see the caveats - and that is the one that matters for safety.',
        },
        {
          id: 'laser-under10',
          what: 'Fraction of droplets below 10 µm',
          low: null,
          high: null,
          unit: '%',
          conditions: 'the fraction small enough to reach the lung rather than the nose',
          sources: [],
          agreement: 'missing',
          note: 'Regulators look at this fraction specifically, because droplets below about 10 µm can bypass the nose and reach the lower airway, which is not where the product is meant to act. Your laboratory or your regulatory guidance will set the limit; record it here with its source, and the app will judge against it.',
        },
      ],
      bring: [
        'The limit your laboratory or guidance sets on the fine fraction, with the document it comes from.',
        'The full device description: manufacturer, model, shot volume, orifice, and the actuation protocol. A droplet size reported without the device cannot be reproduced by anybody.',
        'A verification run on your own instrument with certified reference particles, on the day you measure. For sizing there is no chemical reference standard to compare with, and this is what takes its place: it shows the instrument was reading correctly, which is the only thing that makes your numbers defensible.',
      ],
      caveats: [
        'For droplet sizing, the equivalent of a reference standard is a verification run with certified particles of known size on your own instrument, the same day. Nothing in the published literature can stand in for it, because the measurement belongs to your instrument and your device rather than to the formulation.',
        'Droplet size depends on the pump, the actuation force and speed, the distance from the measuring zone and the formulation viscosity - roughly in that order. A result from a different pump is not a comparison, it is a coincidence.',
        'Measure at the distance from the actuator that your method fixes, and keep it the same. Moving the laser changes the answer.',
        'A gelling formulation changes viscosity as it leaves the nozzle. Report the measurement time after actuation, because it matters here in a way it does not for a simple solution.',
      ],
    },
    {
      technique: 'hplc',
      subject: 'Sumatriptan succinate in the formulation',
      expected: [
        {
          id: 'hplc-assay',
          what: 'Assay against label claim',
          low: null,
          high: null,
          unit: '%',
          conditions: 'the limits in the monograph your laboratory follows',
          sources: [],
          agreement: 'missing',
          note: 'Assay limits are compendial and belong to the monograph for the product, not to a textbook. The usual convention in formulation work is 90 to 110 per cent of label, and a marketed product monograph is often tighter. Copy the limits from the monograph you are following, record which one, and the app will judge against it.',
        },
        {
          id: 'hplc-rt',
          what: 'Retention time',
          low: null,
          high: null,
          unit: 'min',
          conditions: 'your column, your mobile phase, your flow rate',
          sources: [],
          agreement: 'missing',
          note: 'A retention time is a property of your chromatographic system, not of the molecule. There is no value to look up. Run your standard, record the time here, and use it as your own reference from then on.',
        },
      ],
      bring: [
        'The monograph your laboratory follows, for the assay limits and the impurity limits.',
        'Your own standard chromatogram, which fixes the retention time and the system suitability values.',
      ],
      caveats: [
        'The method has to be shown to be stability indicating before any stability result from it means anything. Forced degradation first; see the assay procedure.',
        'Validate the method before you use it to judge batches, not after. The Method validation field does the arithmetic.',
      ],
    },
    {
      technique: 'xrd',
      subject: 'The drug, and the drug in the formulation',
      expected: [
        {
          id: 'xrd-peaks',
          what: 'Characteristic diffraction peaks',
          low: null,
          high: null,
          unit: '°2θ',
          conditions: 'copper radiation unless your instrument says otherwise',
          sources: [],
          agreement: 'missing',
          note: 'No reliable peak list for sumatriptan succinate was found in open sources while this was written, and a wrong peak list is worse than none. Run your own drug as received: that pattern is your reference, and it is the correct one, because it is the polymorph you actually have. If your laboratory has access to a crystallographic database, take the pattern from there and record which.',
        },
      ],
      bring: [
        'A diffractogram of your drug as received. This is the reference your formulation is compared with.',
        'A diffractogram of the freeze-dried or air-dried formulation, if you are arguing the drug became amorphous.',
      ],
      caveats: [
        'In diffraction the reference standard is your own drug as received, run on your own instrument. A published peak list belongs to whichever polymorph that laboratory happened to have; the pattern of the powder in your bottle is the only one your formulation can honestly be compared with.',
        'An amorphous halo in the formulation is not proof the drug is amorphous if the drug is only a few per cent of the sample: there may simply be too little to see. Say what the detection limit of your method is, or say you do not know it.',
      ],
    },
  ];
}

// ---------------------------------------------------------------------------
// Judging a measurement against what is expected.

export type Fit = 'consistent' | 'outside' | 'nothing-to-judge-against' | 'not-measured';

export interface Reading {
  expectedId: string;
  value: number | null;
  /** The conditions the student actually measured under. */
  conditions?: string;
}

export interface Interpretation {
  expected: Expected;
  fit: Fit;
  line: string;
  /** True when the conditions typed do not look like the ones the range needs. */
  conditionsMismatch: boolean;
}

const near = (n: number) => Number(n.toFixed(4));

/**
 * Compare one reading with what is published.
 *
 * Deliberately NOT called "pass" or "fail". Identity is not a pass/fail
 * against a paper, and framing it that way teaches the wrong habit.
 */
export function interpret(e: Expected, r: Reading | undefined): Interpretation {
  const value = r?.value ?? null;
  if (value == null) {
    return {
      expected: e,
      fit: 'not-measured',
      line: `${e.what}: not measured yet.`,
      conditionsMismatch: false,
    };
  }
  if (e.low == null || e.high == null) {
    return {
      expected: e,
      fit: 'nothing-to-judge-against',
      line: `${e.what}: you measured ${near(value)} ${e.unit}. There is nothing published here to compare it with — ${e.note ?? 'you need to supply the expected value yourself.'}`,
      conditionsMismatch: false,
    };
  }
  const tol = e.tolerance ?? 0;
  const inside = value >= e.low - tol && value <= e.high + tol;
  // A conditions mismatch is only guessed at, never asserted: all the app can
  // see is whether the words overlap at all.
  const want = e.conditions.toLowerCase();
  const got = (r?.conditions ?? '').toLowerCase().trim();
  const mismatch =
    got.length > 2 &&
    !want.includes('not stated') &&
    !want.split(/[\s,;]+/).some((w) => w.length > 3 && got.includes(w));
  return {
    expected: e,
    fit: inside ? 'consistent' : 'outside',
    conditionsMismatch: mismatch,
    line: inside
      ? `${e.what}: ${near(value)} ${e.unit}, consistent with the published ${e.low === e.high ? String(e.low) : `${e.low} to ${e.high}`} ${e.unit} ${e.conditions}.`
      : `${e.what}: ${near(value)} ${e.unit}, OUTSIDE the published ${e.low} to ${e.high} ${e.unit} ${e.conditions}. Before concluding anything about your material, check that you measured under those same conditions, and compare against your own reference standard.`,
  };
}

export interface CharacterisationValue {
  type: 'characterisation';
  technique: Technique;
  subject?: string;
  /** Readings keyed by the expected value's id. */
  readings: Record<string, Reading>;
  /** What the student's own reference standard gave, which outranks all of it. */
  ownStandard?: { value: number | null; what: string; at?: string };
  /** Anything the student adds that this app did not supply. */
  extra: Expected[];
  notes?: string;
}

export function emptyCharacterisation(technique: Technique = 'uv'): CharacterisationValue {
  return { type: 'characterisation', technique, subject: '', readings: {}, extra: [] };
}

export function isCharacterisation(v: unknown): v is CharacterisationValue {
  return !!v && typeof v === 'object' && (v as CharacterisationValue).type === 'characterisation';
}

export function characterisationIsEmpty(v: CharacterisationValue): boolean {
  if (Object.values(v.readings).some((r) => r && r.value != null)) return false;
  if (v.ownStandard?.value != null) return false;
  if (v.extra.length) return false;
  return !v.notes?.trim();
}

export function packFor(technique: Technique): Pack | undefined {
  return sumatriptanPacks().find((p) => p.technique === technique);
}

/** Everything expected for a value: the app's pack plus whatever was added. */
export function expectedFor(v: CharacterisationValue): Expected[] {
  return [...(packFor(v.technique)?.expected ?? []), ...v.extra];
}

export interface CharacterisationReport {
  interpretations: Interpretation[];
  summary: string;
  caveats: string[];
  bring: string[];
}

export function characterisationReport(v: CharacterisationValue): CharacterisationReport {
  const pack = packFor(v.technique);
  const all = expectedFor(v);
  const interpretations = all.map((e) => interpret(e, v.readings[e.id]));
  const measured = interpretations.filter((i) => i.fit !== 'not-measured');
  const outside = interpretations.filter((i) => i.fit === 'outside');
  const unjudgeable = interpretations.filter((i) => i.fit === 'nothing-to-judge-against');

  let summary: string;
  if (!measured.length) {
    summary = 'Nothing has been measured yet.';
  } else if (outside.length) {
    summary = `${outside.length} of ${measured.length} measurements fall outside the published range. That is a reason to check the conditions and your own standard, not yet a conclusion about the material.`;
  } else if (unjudgeable.length === measured.length) {
    summary = `${measured.length} measurements recorded, but nothing published was available to compare them with. What they mean has to come from your own reference standard.`;
  } else {
    summary = `All ${measured.length} measurements are consistent with what is published${unjudgeable.length ? `, and ${unjudgeable.length} had nothing to be compared with` : ''}.`;
  }

  const caveats = [...(pack?.caveats ?? [])];
  if (v.ownStandard?.value == null) {
    caveats.unshift(
      'You have not recorded a result for your own reference standard. Until you do, everything on this screen is a comparison with somebody else\u2019s instrument.',
    );
  }
  if (interpretations.some((i) => i.conditionsMismatch)) {
    caveats.unshift(
      'At least one reading was taken under conditions that do not look like the ones the published range belongs to. Check before you draw any conclusion from it: the expected value may simply be the wrong one to use.',
    );
  }

  return { interpretations, summary, caveats, bring: pack?.bring ?? [] };
}

export function characterisationText(v: CharacterisationValue): string {
  const r = characterisationReport(v);
  const t = TECHNIQUES.find((x) => x.id === v.technique);
  const lines = [`${t?.name ?? v.technique}${v.subject?.trim() ? ` — ${v.subject.trim()}` : ''}`, '', r.summary, ''];
  for (const i of r.interpretations) {
    if (i.fit === 'not-measured') continue;
    lines.push(`  ${i.line}`);
    for (const s of i.expected.sources) lines.push(`    Source: ${s}`);
    if (i.expected.agreement === 'disputed') lines.push('    The sources disagree about this value; see the note.');
    if (i.expected.note) lines.push(`    ${i.expected.note}`);
  }
  if (v.ownStandard?.value != null) {
    lines.push('', `  Own reference standard: ${v.ownStandard.what || 'result'} = ${v.ownStandard.value}${v.ownStandard.at ? ` (${v.ownStandard.at})` : ''}`);
  }
  if (v.notes?.trim()) lines.push('', `  ${v.notes.trim()}`);
  lines.push('');
  for (const c of r.caveats) lines.push(`Important: ${c}`);
  if (r.bring.length) {
    lines.push('', 'Still to bring:');
    for (const b of r.bring) lines.push(`  - ${b}`);
  }
  return lines.join('\n');
}
