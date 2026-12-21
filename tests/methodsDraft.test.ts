import { describe, expect, it } from 'vitest';
import {
  draftMethods,
  instrumentsIn,
  isPlural,
  listWords,
  materialsOf,
  participle,
  pastTense,
  samplesMeasured,
  wasRewritten,
} from '../src/core/methodsDraft';
import type { Step, StepsValue } from '../src/calc/steps';

describe('past participles', () => {
  it('adds -ed to a plain verb', () => {
    expect(participle('mix')).toBe('mixed');
    expect(participle('weigh')).toBe('weighed');
  });
  it('adds only -d after an e', () => {
    expect(participle('disperse')).toBe('dispersed');
    expect(participle('filtrate')).toBe('filtrated');
  });
  it('doubles a final consonant after a short vowel', () => {
    expect(participle('stir')).toBe('stirred');
    expect(participle('fit')).toBe('fitted');
    expect(participle('filter')).toBe('filtered');
    expect(participle('transfer')).toBe('transferred');
    expect(participle('plot')).toBe('plotted');
  });
  it('does not double after two vowels or a long word ending', () => {
    expect(participle('cool')).toBe('cooled');
    expect(participle('heat')).toBe('heated');
  });
  it('turns a final y into ied', () => {
    expect(participle('dry')).toBe('dried');
    expect(participle('apply')).toBe('applied');
  });
  it('knows the irregular ones a lab uses', () => {
    expect(participle('leave')).toBe('left');
    expect(participle('set')).toBe('set');
    expect(participle('shake')).toBe('shaken');
    expect(participle('withdraw')).toBe('withdrawn');
    expect(participle('spin')).toBe('spun');
  });
});

describe('was or were', () => {
  it('sees a plural', () => {
    expect(isPlural('the samples')).toBe(true);
    expect(isPlural('three tubes of buffer')).toBe(true);
  });
  it('sees a singular', () => {
    expect(isPlural('the gellan gum')).toBe(false);
    expect(isPlural('the solution')).toBe(false);
  });
  it('is not fooled by a word that ends in s', () => {
    expect(isPlural('the glass')).toBe(false);
    expect(isPlural('the apparatus')).toBe(false);
  });
});

describe('turning an instruction into a sentence', () => {
  it('writes the usual case the way a thesis does', () => {
    expect(pastTense('Disperse the gellan gum in water at 90 °C')).toBe(
      'The gellan gum was dispersed in water at 90 °C.',
    );
  });
  it('adds the article when the student left it out', () => {
    expect(pastTense('Weigh sumatriptan succinate into a beaker')).toBe(
      'The sumatriptan succinate was weighed into a beaker.',
    );
  });
  it('uses were for more than one thing', () => {
    expect(pastTense('Filter the samples through a 0.45 µm membrane')).toBe(
      'The samples were filtered through a 0.45 µm membrane.',
    );
  });
  it('copes with an instruction that has no object', () => {
    expect(pastTense('Stir for 15 min')).toBe('Stirred for 15 min.');
  });
  it('leaves a sentence that is already written out alone', () => {
    expect(pastTense('The gel was left overnight.')).toBe('The gel was left overnight.');
    expect(pastTense('If the gel does not form, repeat step 3')).toBe('If the gel does not form, repeat step 3.');
  });
  it('leaves a line it is not sure of exactly as it was written', () => {
    expect(pastTense('Set the bench up')).toBe('Set the bench up.');
    expect(pastTense('Rinse all the glassware three times with distilled water')).toBe(
      'Rinse all the glassware three times with distilled water.',
    );
    expect(pastTense('Pour 40 mL of water into the beaker, then set it on the hot plate')).toBe(
      'Pour 40 mL of water into the beaker, then set it on the hot plate.',
    );
    expect(pastTense('Label the two product vials now: code, batch, date')).toBe(
      'Label the two product vials now: code, batch, date.',
    );
  });
  it('turns both halves of a two-part instruction around', () => {
    expect(pastTense('Cool the dispersion to 40 °C and add the sumatriptan succinate')).toBe(
      'The dispersion was cooled to 40 °C and the sumatriptan succinate was added.',
    );
    // Only when it is sure of both halves.
    expect(pastTense('Set the bench up and weigh everything out')).toBe('Set the bench up and weigh everything out.');
  });
  it('says which lines it could turn around and which it could not', () => {
    expect(wasRewritten('Disperse the gellan gum in water')).toBe(true);
    expect(wasRewritten('Rinse all the glassware three times with distilled water')).toBe(false);
    expect(wasRewritten('')).toBe(false);
  });
  it('leaves a whole clause alone rather than mangling it', () => {
    expect(pastTense('Decide 100 mL is the right size for development')).toBe(
      'Decide 100 mL is the right size for development.',
    );
    expect(pastTense('Check that the gel has set')).toBe('Check that the gel has set.');
  });
  it('gives nothing back for nothing', () => {
    expect(pastTense('   ')).toBe('');
  });
});

describe('what the procedure names', () => {
  const steps: Step[] = [
    { text: 'Weigh the gellan gum', needs: ['Low-acyl gellan gum, 0.4 g', 'Beaker, 100 mL'] },
    { text: 'Measure the viscosity on the rheometer', needs: ['beaker, 100 mL'], detail: 'Cone and plate, 25 mm' },
  ];
  it('gathers the things needed, each said once', () => {
    expect(materialsOf(steps)).toEqual(['Low-acyl gellan gum, 0.4 g', 'Beaker, 100 mL']);
  });
  it('names the equipment it recognises', () => {
    expect(instrumentsIn('Measured on the rheometer, then read on a UV-Vis spectrophotometer')).toEqual([
      'rheometer or viscometer',
      'UV–visible spectrophotometer',
    ]);
  });
  it('counts the samples that readings were written for', () => {
    expect(
      samplesMeasured([
        { text: 'a', readings: [{ sample: 'F3', values: {} }, { sample: 'F1', values: {} }] },
        { text: 'b', readings: [{ sample: 'F3', values: {} }] },
      ]),
    ).toEqual(['F1', 'F3']);
  });
  it('writes a list the way a person says it', () => {
    expect(listWords(['a', 'b', 'c'])).toBe('a, b and c');
    expect(listWords(['only this'])).toBe('only this');
    expect(listWords([])).toBe('');
  });
});

const steps: StepsValue = {
  type: 'steps',
  rows: [
    {
      text: 'Disperse the low-acyl gellan gum in water at 90 °C',
      detail: '0.4 % w/v, stirred for 20 min',
      needs: ['Low-acyl gellan gum', 'Purified water, 100 mL'],
      how: ['Add the powder slowly to the vortex'],
      done: true,
      deviations: [
        { id: 'd1', text: 'The bath reached 92 °C', why: 'the thermostat overshot', at: 1, impact: 'none' },
      ],
    },
    {
      text: 'Cool the dispersion to 40 °C and add the sumatriptan succinate',
      done: true,
      readings: [
        { sample: 'F3', values: {} },
        { sample: 'F5', values: {} },
      ],
      deviations: [{ id: 'd2', text: 'A new lot of drug was used', at: 2, impact: 'yes' }],
    },
    { text: 'Measure the viscosity on the rheometer', done: false },
    { text: '' },
  ],
};

describe('the whole draft', () => {
  const draft = draftMethods({
    title: 'Preparation of the in situ gel',
    version: 'v1.2',
    purpose: 'To make nine batches of gellan gum gel.',
    steps,
    references: ['Okafor N. Mucoadhesive gellan gum gels for sumatriptan. 2023.'],
  });

  const part = (heading: string) => draft.parts.find((p) => p.heading === heading)?.body ?? '';

  it('leads with what the procedure is for', () => {
    expect(draft.parts[0].body).toBe('To make nine batches of gellan gum gel.');
  });

  it('lists the materials once each', () => {
    expect(part('Materials and equipment')).toBe('- Low-acyl gellan gum\n- Purified water, 100 mL');
  });

  it('names the equipment it found in the words of the steps', () => {
    expect(part('Equipment used')).toContain('rheometer');
  });

  it('writes the steps as one past-tense paragraph', () => {
    const body = part('Procedure');
    expect(body).toContain('The low-acyl gellan gum was dispersed in water at 90 °C.');
    expect(body).toContain('The powder was added slowly to the vortex.');
    expect(body).toContain('Conditions: 0.4 % w/v, stirred for 20 min.');
    expect(body).toContain('The dispersion was cooled to 40 °C and the sumatriptan succinate was added.');
    expect(body.split('\n')).toHaveLength(1);
  });

  it('leaves out the empty step', () => {
    expect(part('Procedure')).not.toContain('..');
  });

  it('says how many samples were measured, and which', () => {
    expect(part('Samples measured')).toBe('Readings were recorded for 2 samples (F3, F5).');
  });

  it('writes what was done differently, with the reason', () => {
    const body = part('Departures from the written procedure');
    expect(body).toContain('At step 1, the bath reached 92 °C, because the thermostat overshot.');
    expect(body).toContain('(Should not affect the result.)');
    expect(body).toContain('At step 2, a new lot of drug was used. (Does affect the result.)');
  });

  it('can be asked to leave the departures out', () => {
    const quiet = draftMethods({ title: 'x', steps, includeDeviations: false });
    expect(quiet.parts.some((p) => p.heading === 'Departures from the written procedure')).toBe(false);
  });

  it('keeps the references the procedure was built on', () => {
    expect(part('Based on')).toContain('Okafor');
  });

  it('warns about what it could not say', () => {
    expect(draft.notes.join(' ')).toContain('2 steps have no amounts, times or settings');
    expect(draft.notes.join(' ')).toContain('1 of the 3 steps are not ticked off');
    expect(draft.notes.join(' ')).toContain('marked as affecting the result');
    expect(draft.notes[draft.notes.length - 1]).toContain('your own writing rearranged');
  });

  it('comes out as text the thesis builder understands', () => {
    expect(draft.text.startsWith('# Preparation of the in situ gel (v1.2)')).toBe(true);
    expect(draft.text).toContain('## Procedure');
  });

  it('says plainly when there is nothing to draft from', () => {
    const empty = draftMethods({ title: 'Nothing yet', steps: { type: 'steps', rows: [] } });
    expect(empty.notes[0]).toContain('no steps written');
    expect(empty.parts.some((p) => p.heading === 'Procedure')).toBe(false);
  });
});

describe('reading a procedure straight out of the app', () => {
  const T0 = 1_700_000_000_000;
  const schema = {
    id: 'methods',
    name: 'Methods & protocols',
    icon: '🧪',
    titleField: 'name',
    order: 1,
    fields: [
      { id: 'name', label: 'Method name', type: 'text' as const },
      { id: 'version', label: 'Version', type: 'text' as const },
      { id: 'purpose', label: 'Purpose', type: 'longtext' as const },
      { id: 'materials', label: 'Materials', type: 'longtext' as const },
      { id: 'equipment', label: 'Equipment', type: 'longtext' as const },
      { id: 'steps', label: 'Steps', type: 'longtext' as const },
      { id: 'basedOn', label: 'Based on these references', type: 'longtext' as const },
    ],
  };

  it('reads a procedure whose steps are just lines of text', async () => {
    const { draftFromRecord } = await import('../src/core/methodsDraft');
    const rec = {
      id: 'm1',
      col: 'methods',
      createdAt: T0,
      updatedAt: T0,
      data: {
        name: 'Gel preparation',
        version: 'v2',
        purpose: 'To make the gel.',
        materials: 'Gellan gum\nMannitol',
        equipment: '- Water bath',
        steps: 'Disperse the gellan gum in water at 90 °C\nCool to 40 °C',
        basedOn: 'Okafor N. 2023.',
      },
    };
    const input = draftFromRecord(rec, schema);
    expect(input.title).toBe('Gel preparation');
    expect(input.version).toBe('v2');
    expect(input.extraMaterials).toEqual(['Gellan gum', 'Mannitol', 'Water bath']);
    expect(input.references).toEqual(['Okafor N. 2023.']);
    const draft = draftMethods(input);
    expect(draft.parts.find((p) => p.heading === 'Materials and equipment')?.body).toContain('- Gellan gum');
    expect(draft.parts.find((p) => p.heading === 'Procedure')?.body).toContain(
      'The gellan gum was dispersed in water at 90 °C.',
    );
    expect(draft.parts.find((p) => p.heading === 'Equipment used')?.body).toContain('water bath');
  });
});
