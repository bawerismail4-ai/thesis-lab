import { describe, expect, it } from 'vitest';
import { PREFORM_SECTIONS } from '../src/templates/preform-sections';
import { templateLibrary } from '../src/templates/library';
import { DEFAULT_SECTIONS } from '../src/templates/defaults';

describe('the preformulation sections', () => {
  it('runs in the order the work is done, with one gellan section only', () => {
    // Hydration trials, gelation screening and spray feasibility were three
    // subsections each running its own version of the same 0.1 to 1.0 %
    // ladder. They are one subsection now, and it comes first, because the
    // polymer alone has to be understood before anything is mixed with it.
    const ids = PREFORM_SECTIONS.map((s) => s.id);
    expect(ids).toEqual([
      // What came out of the box, before anything is made with it.
      'pre-materials',
      // Each of the others on its own in solution: the DDM micelle
      // concentration, the osmolality, the foaming.
      'pre-components',
      // The polymer ladder. Hydration trials, gelation screening and spray
      // feasibility were three subsections each running its own version of
      // the same 0.1 to 1.0 % ladder; they are one subsection now.
      'pre-gellan',
      // What the drug dissolves to, which decides whether the dose is
      // possible at all.
      'pre-drug',
      // The two pH curves, which choose the formulation pH.
      'pre-ph',
      // A cationic drug against an anionic polymer, measured AT that pH.
      'pre-binding',
      'pre-matrix',
      'pre-compatibility',
      'pre-container',
      // Ph. Eur. 0676 requires the need for a preservative AND its
      // effectiveness to be shown during development.
      'pre-micro',
      'pre-irritation',
      'pre-stress',
      // The ranges the design starts from, dated before the first design
      // batch is made.
      'pre-handover',
      // And last of all, the gate that says which candidates go through -
      // decided by the app from the quality attributes, never typed in.
      'pre-gate',
    ]);
    for (const gone of ['pre-hydration', 'pre-gelation', 'pre-spray']) {
      expect(ids, `${gone} was merged into pre-gellan`).not.toContain(gone);
    }
    // "Solubility and the calibration" held both the solubility work and a
    // second copy of the UV calibration. The calibration has its own section
    // now, and the solubility work is pre-drug, so neither is in two places.
    expect(ids, 'pre-solubility was split into pre-drug and the UV section').not.toContain('pre-solubility');
  });

  it('gives the gellan section the whole job, preparation through sprayability', () => {
    const g = PREFORM_SECTIONS.find((s) => s.id === 'pre-gellan')!;
    const ids = g.fields.map((f) => f.id);
    // Preparation, in enough detail that the rung can be remade.
    for (const f of ['pc', 'batchVolume', 'weighed', 'gumLot', 'water', 'hydrationTemp', 'hydrationMin', 'madeUpCold', 'restHours']) {
      expect(ids, `preparation: ${f}`).toContain(f);
    }
    // What it looks like, and what it does in nasal fluid.
    for (const f of ['clarity', 'ph', 'osmolality', 'solViscosity', 'snf', 'gelGrade', 'gelTime', 'criticalCa', 'gelStrength', 'mucoadhesion']) {
      expect(ids, `evaluation: ${f}`).toContain(f);
    }
    // Sprayability, every test the user asked for by name.
    for (const f of ['primeCurve', 'primeCount', 'repriming', 'shotWeight', 'shotRsd', 'shotVerdict', 'patternArea', 'ovality', 'plumeAngle', 'droplet', 'tailOff', 'actuations']) {
      expect(ids, `sprayability: ${f}`).toContain(f);
    }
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
    // In the order the chapter runs, which is now the order of the list.
    expect(screening.map((s) => s.id)).toEqual([
      'pre-components',
      'pre-gellan',
      // The 0, 24 and 72 hour hold, as one grid rather than a form repeated
      // at each time point.
      'pre-drug',
      'pre-matrix',
      'pre-compatibility',
      // The container pulls, as a grid of time point against assay.
      'pre-container',
      // The 28 day preservative challenge: five organisms, four time points,
      // one table.
      'pre-micro',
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
    const components = PREFORM_SECTIONS.find((s) => s.id === 'pre-components')!;
    expect(components.fields.find((f) => f.id === 'osmolality')).toBeTruthy();
    expect(components.fields.find((f) => f.id === 'osmPredicted')?.help).toMatch(/prediction, not a measurement/i);

    const g = PREFORM_SECTIONS.find((s) => s.id === 'pre-gellan')!;
    // Retention on a tilt is a screening stand-in for residence time and says so.
    expect(g.fields.find((f) => f.id === 'drainage')?.help).toMatch(/stand-in for residence time, not a measurement/i);
    // The plume photograph is a screening observation, not an instrumented test.
    expect(g.fields.find((f) => f.id === 'plumeAngle')?.help).toMatch(/screening observation unless you have a rig/i);
    // Droplet size has no stand-in at all, and the field says so rather than
    // letting the dye imprint quietly fill in for it.
    expect(g.fields.find((f) => f.id === 'droplet')?.help).toMatch(/do not estimate it/i);
  });

  it('says where the numbers in its help text came from, rather than asserting them', () => {
    const g = PREFORM_SECTIONS.find((s) => s.id === 'pre-gellan')!;
    expect(g.fields.find((f) => f.id === 'snf')?.help).toMatch(/8.77 mg\/mL NaCl/);
    expect(g.fields.find((f) => f.id === 'ovality')?.help).toMatch(/1.00.1.30/);
    expect(g.fields.find((f) => f.id === 'shotVerdict')?.help).toMatch(/.15 % of target/);
    // The prime count is the student's own result, never a copied number.
    expect(g.fields.find((f) => f.id === 'primeCount')?.help).toMatch(/do not copy one/i);

    const compat = PREFORM_SECTIONS.find((s) => s.id === 'pre-compatibility')!;
    expect(compat.description).toMatch(/DSC alone over-flags/i);

    const irritation = PREFORM_SECTIONS.find((s) => s.id === 'pre-irritation')!;
    expect(irritation.description).toMatch(/cannot replace a mammalian irritation test/i);
  });

  it('records the lot number on every material, because two lots are not the same gum', () => {
    const materials = PREFORM_SECTIONS.find((s) => s.id === 'pre-materials')!;
    expect(materials.fields.find((f) => f.id === 'lot')?.help).toMatch(/do not behave the same/i);
  });

  it('asks which pump it was sprayed through, since the pump is half the result', () => {
    const g = PREFORM_SECTIONS.find((s) => s.id === 'pre-gellan')!;
    expect(g.fields.some((f) => f.id === 'pump')).toBe(true);
    expect(g.fields.find((f) => f.id === 'shotWeight')?.unit).toBe('mg');
    expect(g.fields.find((f) => f.id === 'gumLot')?.help).toMatch(/trace cations/i);
  });

  it('keys the dashboard off the few numbers that actually decide things', () => {
    const onDash = PREFORM_SECTIONS.flatMap((s) =>
      s.fields.filter((f) => f.dashboard).map((f) => `${s.id}.${f.id}`),
    );
    expect(onDash).toContain('pre-gellan.gelTime');
    expect(onDash).toContain('pre-gellan.gelGrade');
    expect(onDash).toContain('pre-gellan.shotVerdict');
    expect(onDash).toContain('pre-components.cmc');
    // Folding three subsections into one must not fold three dashboards into
    // one either. A dashboard with everything on it shows nothing.
    //
    // This used to be a flat "fewer than 15", written when the chapter had
    // eight subsections. It now has thirteen, and a flat total would have to
    // be edited every time one is added - which is how a guard quietly stops
    // guarding. What the rule is really about is DENSITY: one or two numbers
    // per subsection, never a whole form.
    for (const s of PREFORM_SECTIONS) {
      const n = s.fields.filter((f) => f.dashboard).length;
      expect(n, `${s.id} puts ${n} fields on the dashboard`).toBeLessThanOrEqual(5);
    }
    expect(onDash.length).toBeLessThan(PREFORM_SECTIONS.length * 2);
  });
});
