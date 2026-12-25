import { describe, expect, it } from 'vitest';
import { PREFORM_SECTIONS } from '../src/templates/preform-sections';
import { templateLibrary } from '../src/templates/library';
import { DEFAULT_SECTIONS } from '../src/templates/defaults';

describe('the preformulation sections', () => {
  it('runs in the order the work is done, with one section per question', () => {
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
      // The polymer ladder: made, and looked at. Hydration trials were a
      // second subsection running its own version of the same 0.1 to 1.0 %
      // ladder and are gone.
      'pre-gellan',
      // What happens when nasal fluid reaches it, and whether it comes out
      // of a pump. Separate subsections because neither test is about
      // gellan: both run on the combination matrices and on the design
      // batches, and the sample is chosen on each record.
      'pre-snf',
      'pre-spray-perf',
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

  it('keeps every test that was asked for, across the three sections', () => {
    // The gellan work is three sections, not one, because two of its three
    // jobs are not about gellan: gelation in nasal fluid and spray
    // performance are run on the combination matrices and the design
    // batches too. Nothing was dropped in the split, and this is the list
    // that proves it.
    const ids = (id: string) => PREFORM_SECTIONS.find((s) => s.id === id)!.fields.map((f) => f.id);

    // 1. The gellan solution itself: made, and looked at.
    const solution = ids('pre-gellan');
    for (const f of ['pc', 'batchVolume', 'weighed', 'gumLot', 'water', 'hydrationTemp', 'hydrationMin', 'madeUpCold', 'restHours']) {
      expect(solution, `preparation: ${f}`).toContain(f);
    }
    for (const f of ['clarity', 'ph', 'osmolality', 'solViscosity', 'criticalCa']) {
      expect(solution, `the solution: ${f}`).toContain(f);
    }

    // 2. What it does when nasal fluid reaches it.
    const snf = ids('pre-snf');
    for (const f of ['snf', 'snfTemp', 'ratio', 'grades', 'gelGrade', 'gelTime', 'gelStrength', 'mucoadhesion', 'drainage', 'syneresis']) {
      expect(snf, `nasal fluid: ${f}`).toContain(f);
    }

    // 3. Whether it comes out of a pump, every test asked for by name.
    const spray = ids('pre-spray-perf');
    for (const f of ['pump', 'primeCurve', 'primeCount', 'repriming', 'shotWeight', 'shotRsd', 'shotVerdict', 'patternArea', 'ovality', 'plumeAngle', 'droplet', 'tailOff', 'actuations']) {
      expect(spray, `sprayability: ${f}`).toContain(f);
    }

    // And nothing is in two places, which would be two answers to one
    // question and no way to tell which was right.
    const seen = new Set<string>();
    for (const id of ['pre-gellan', 'pre-snf', 'pre-spray-perf']) {
      for (const f of ids(id)) {
        if (['photos', 'notes', 'reference', 'verdict', 'date', 'sample'].includes(f)) continue;
        expect(seen.has(f), `${f} is in more than one of the three`).toBe(false);
        seen.add(f);
      }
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
      // Not the gellan section: a rung is one record, and the grid that
      // decides which rungs survive is about what nasal fluid does to them,
      // so it sits in the nasal-fluid section with the rest of that test.
      // The time-against-dilution grid: one table per sample rather than a
      // form repeated at every time point out to an hour.
      'pre-snf',
      // What the pump did at each concentration.
      'pre-spray-perf',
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

    // Retention on a tilt is a screening stand-in for residence time and says so.
    const snf = PREFORM_SECTIONS.find((s) => s.id === 'pre-snf')!;
    expect(snf.fields.find((f) => f.id === 'drainage')?.help).toMatch(/stand-in for residence time, not a measurement/i);
    // So is the warm wet surface, which is the cheapest retention test there is.
    expect(snf.fields.find((f) => f.id === 'holdTime')?.help).toMatch(/screening stand-in, not a residence time/i);

    const spray = PREFORM_SECTIONS.find((s) => s.id === 'pre-spray-perf')!;
    // The plume photograph is a screening observation, not an instrumented test.
    expect(spray.fields.find((f) => f.id === 'plumeAngle')?.help).toMatch(/screening observation unless you have a rig/i);
    // Droplet size has no stand-in at all, and the field says so rather than
    // letting the dye imprint quietly fill in for it.
    expect(spray.fields.find((f) => f.id === 'droplet')?.help).toMatch(/do not estimate it/i);
  });

  it('says where the numbers in its help text came from, rather than asserting them', () => {
    const snf = PREFORM_SECTIONS.find((s) => s.id === 'pre-snf')!;
    expect(snf.fields.find((f) => f.id === 'snf')?.help).toMatch(/8.77 mg\/mL NaCl/);

    const spray = PREFORM_SECTIONS.find((s) => s.id === 'pre-spray-perf')!;
    expect(spray.fields.find((f) => f.id === 'ovality')?.help).toMatch(/1.00.1.30/);
    expect(spray.fields.find((f) => f.id === 'shotVerdict')?.help).toMatch(/.15 % of target/);
    // The prime count is the student's own result, never a copied number.
    expect(spray.fields.find((f) => f.id === 'primeCount')?.help).toMatch(/do not copy one/i);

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
    const spray = PREFORM_SECTIONS.find((s) => s.id === 'pre-spray-perf')!;
    expect(spray.fields.some((f) => f.id === 'pump')).toBe(true);
    expect(spray.fields.find((f) => f.id === 'shotWeight')?.unit).toBe('mg');
    const g = PREFORM_SECTIONS.find((s) => s.id === 'pre-gellan')!;
    expect(g.fields.find((f) => f.id === 'gumLot')?.help).toMatch(/trace cations/i);
  });

  it('keys the dashboard off the few numbers that actually decide things', () => {
    const onDash = PREFORM_SECTIONS.flatMap((s) =>
      s.fields.filter((f) => f.dashboard).map((f) => `${s.id}.${f.id}`),
    );
    expect(onDash).toContain('pre-snf.gelTime');
    expect(onDash).toContain('pre-snf.gelGrade');
    expect(onDash).toContain('pre-spray-perf.shotVerdict');
    // And each of the two says which sample it is about, which is the first
    // thing you need to read a dashboard line.
    expect(onDash).toContain('pre-snf.sample');
    expect(onDash).toContain('pre-spray-perf.sample');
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
