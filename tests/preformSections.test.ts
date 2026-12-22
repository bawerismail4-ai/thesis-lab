import { describe, expect, it } from 'vitest';
import { PREFORM_SECTIONS } from '../src/templates/preform-sections';
import { templateLibrary } from '../src/templates/library';
import { DEFAULT_SECTIONS } from '../src/templates/defaults';

describe('the preformulation sections', () => {
  it('covers the ten stages the panel asked for', () => {
    expect(PREFORM_SECTIONS).toHaveLength(10);
    const ids = PREFORM_SECTIONS.map((s) => s.id);
    expect(ids).toEqual([
      'pre-materials',
      'pre-solubility',
      'pre-hydration',
      'pre-components',
      'pre-matrix',
      'pre-gelation',
      'pre-spray',
      'pre-compatibility',
      'pre-irritation',
      'pre-stress',
    ]);
  });

  it('keeps them in one group of their own, apart from the formulation batches', () => {
    for (const s of PREFORM_SECTIONS) expect(s.group).toBe('Preformulation');
    const batches = DEFAULT_SECTIONS.find((s) => s.id === 'batches');
    expect(batches?.group).not.toBe('Preformulation');
  });

  it('orders them the way the work is done', () => {
    const orders = PREFORM_SECTIONS.map((s) => s.order);
    expect([...orders].sort((a, b) => a - b)).toEqual(orders);
    // and before the evaluation panels, which start at 69
    expect(Math.max(...orders)).toBeLessThan(69);
  });

  it('does not collide with a section the app already has', () => {
    const others = templateLibrary().filter((t) => !t.id.startsWith('pre-'));
    for (const s of PREFORM_SECTIONS) expect(others.some((o) => o.id === s.id)).toBe(false);
  });

  it('is offered in the ready-made library', () => {
    const lib = templateLibrary().map((t) => t.id);
    for (const s of PREFORM_SECTIONS) expect(lib).toContain(s.id);
  });

  it('gives every section a title field that exists', () => {
    for (const s of PREFORM_SECTIONS) {
      expect(s.fields.some((f) => f.id === s.titleField), `${s.id} titleField`).toBe(true);
      if (s.dateField) expect(s.fields.some((f) => f.id === s.dateField), `${s.id} dateField`).toBe(true);
    }
  });

  it('never repeats a field id inside a section', () => {
    for (const s of PREFORM_SECTIONS) {
      const ids = s.fields.map((f) => f.id);
      expect(new Set(ids).size, `${s.id} has a repeated field id`).toBe(ids.length);
    }
  });

  it('puts a screening table in every stage that screens something', () => {
    const screening = PREFORM_SECTIONS.filter((s) => s.fields.some((f) => f.type === 'screening'));
    expect(screening.map((s) => s.id)).toEqual([
      'pre-hydration',
      'pre-components',
      'pre-matrix',
      'pre-gelation',
      'pre-spray',
      'pre-compatibility',
      'pre-irritation',
      'pre-stress',
    ]);
  });

  it('lets every stage carry photographs, notes and the reference it came from', () => {
    for (const s of PREFORM_SECTIONS) {
      expect(s.fields.some((f) => f.type === 'photos'), `${s.id} photos`).toBe(true);
      expect(s.fields.some((f) => f.id === 'notes'), `${s.id} notes`).toBe(true);
      const ref = s.fields.find((f) => f.id === 'reference');
      expect(ref?.linkTo, `${s.id} reference`).toBe('library');
    }
  });

  it('offers an instrument reading and a marked stand-in wherever an instrument may be missing', () => {
    const hydration = PREFORM_SECTIONS.find((s) => s.id === 'pre-hydration')!;
    const flow = hydration.fields.find((f) => f.id === 'visSurrogate');
    expect(flow?.help).toMatch(/stand-in, not a viscosity/i);

    const components = PREFORM_SECTIONS.find((s) => s.id === 'pre-components')!;
    expect(components.fields.find((f) => f.id === 'osmolality')).toBeTruthy();
    expect(components.fields.find((f) => f.id === 'osmPredicted')?.help).toMatch(/prediction, not a measurement/i);

    const gelation = PREFORM_SECTIONS.find((s) => s.id === 'pre-gelation')!;
    expect(gelation.fields.find((f) => f.id === 'strength')?.unit).toBe('s');
    expect(gelation.fields.find((f) => f.id === 'strengthInstrument')?.unit).toBe('g');

    const spray = PREFORM_SECTIONS.find((s) => s.id === 'pre-spray')!;
    expect(spray.fields.find((f) => f.id === 'imprint')?.help).toMatch(/stand-in/i);
    expect(spray.fields.find((f) => f.id === 'droplet')?.help).toMatch(/do not let the imprint stand in for it/i);
  });

  it('says where the numbers in its help text came from, rather than asserting them', () => {
    const gelation = PREFORM_SECTIONS.find((s) => s.id === 'pre-gelation')!;
    expect(gelation.fields.find((f) => f.id === 'snf')?.help).toMatch(/8.77 mg\/mL NaCl/);
    expect(gelation.fields.find((f) => f.id === 'criticalCa')?.help).toMatch(/2 to 5 mM/);
    expect(gelation.description).toMatch(/no published grading scale was found/i);

    const hydration = PREFORM_SECTIONS.find((s) => s.id === 'pre-hydration')!;
    expect(hydration.description).toMatch(/sources disagree/i);

    const compat = PREFORM_SECTIONS.find((s) => s.id === 'pre-compatibility')!;
    expect(compat.description).toMatch(/DSC alone over-flags/i);

    const irritation = PREFORM_SECTIONS.find((s) => s.id === 'pre-irritation')!;
    expect(irritation.description).toMatch(/cannot replace a mammalian irritation test/i);
  });

  it('records the lot number on every material, because two lots are not the same gum', () => {
    const materials = PREFORM_SECTIONS.find((s) => s.id === 'pre-materials')!;
    expect(materials.fields.find((f) => f.id === 'lot')?.help).toMatch(/do not behave the same/i);
  });

  it('asks the spray stage for the pump it was sprayed through', () => {
    const spray = PREFORM_SECTIONS.find((s) => s.id === 'pre-spray')!;
    expect(spray.fields.some((f) => f.id === 'pump')).toBe(true);
    expect(spray.fields.find((f) => f.id === 'shotWeight')?.unit).toBe('mg');
  });

  it('keys the dashboard off the few numbers that actually decide things', () => {
    const onDash = PREFORM_SECTIONS.flatMap((s) =>
      s.fields.filter((f) => f.dashboard).map((f) => `${s.id}.${f.id}`),
    );
    expect(onDash).toContain('pre-gelation.gelTime');
    expect(onDash).toContain('pre-gelation.criticalCa');
    expect(onDash).toContain('pre-spray.shotWeight');
    expect(onDash).toContain('pre-components.cmc');
    expect(onDash.length).toBeLessThan(15);
  });
});
