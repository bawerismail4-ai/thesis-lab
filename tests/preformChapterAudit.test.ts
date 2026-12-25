/**
 * The preformulation chapter, audited against the rest of the app.
 *
 * Every assertion here comes from a question asked while reading the chapter
 * on screen: is this the same as that? why is this here? The answers are
 * pinned so that the next person to add a section has to think about them
 * too.
 */
import { describe, expect, it } from 'vitest';
import { DEFAULT_PREFORM_IDS, inPreform } from '../src/core/preform-hub';
import { inDoe } from '../src/core/doe-hub';
import { inLibrary } from '../src/core/library';
import { RETIRED } from '../src/core/retired';
import { templateLibrary } from '../src/templates/library';
import type { SectionSchema } from '../src/core/types';

const LIB = templateLibrary();
const by = (id: string): SectionSchema | undefined => LIB.find((s) => s.id === id);
const preform = LIB.filter(inPreform);
const labels = (id: string) => (by(id)?.fields ?? []).map((f) => f.label.toLowerCase());

describe('how many sections the chapter has, and which', () => {
  it('has fourteen stages, each a real test rather than a place for notes', () => {
    expect(preform).toHaveLength(14);
  });

  it('no longer carries a free-form section of its own', () => {
    // There were fifteen in the list. The extra one was the free-form
    // section the app started with - Study, Sample, Conditions,
    // Measurements, Result - from before the chapter had any structure. It
    // sat among the real stages with the word "Preformulation" on it, which
    // read as a fifteenth stage nobody could name.
    //
    // It was not deleted: it still does a job no stage does, which is one
    // measurement and its replicates belonging to no stage. It was renamed
    // and moved out of the chapter instead.
    const spot = LIB.find((s) => s.id === 'preformulation')!;
    expect(spot).toBeTruthy();
    expect(spot.name).toBe('Spot measurements');
    expect(inPreform(spot)).toBe(false);
    expect(spot.fields.some((f) => f.type === 'replicates')).toBe(true);
    // And nothing in the chapter is claiming to be it.
    expect(preform.some((s) => /^preformulation/i.test(s.name))).toBe(false);
  });

  it('runs in the order the work is actually done', () => {
    // Materials as received was sitting fifth, after the gellan ladder and
    // the pH work: you characterise what arrived before you make anything
    // out of it, not after.
    const order = [...preform].sort((a, b) => a.order - b.order).map((s) => s.id);
    expect(order).toEqual([
      'pre-materials',
      'pre-components',
      'pre-gellan',
      'pre-drug',
      'pre-ph',
      'pre-binding',
      'pre-matrix',
      'pre-compatibility',
      'pre-container',
      'pre-micro',
      'pre-irritation',
      'pre-stress',
      'pre-handover',
      'pre-gate',
    ]);
  });

  it('ends on the decision gate, which is the point of the whole chapter', () => {
    const last = [...preform].sort((a, b) => a.order - b.order).pop()!;
    expect(last.id).toBe('pre-gate');
  });

  it('keeps every stage in one chapter and one chapter only', () => {
    for (const s of preform) {
      expect(inDoe(s), `${s.id} is in DoE as well`).toBe(false);
      expect(inLibrary(s), `${s.id} is in the Library as well`).toBe(false);
    }
  });

  it('offers an old notebook no stage the app has since dropped', () => {
    const retired = new Set(RETIRED.map((r) => r.id));
    for (const id of DEFAULT_PREFORM_IDS) {
      if (retired.has(id)) continue;
      expect(by(id), `${id} is claimed by the hub but is not a template`).toBeTruthy();
    }
  });
});

describe('the pairs that read as duplicates, and whether they are', () => {
  it('keeps identity testing out of the stock list, and says which is which', () => {
    // "Materials as received" and "Materials & inventory" look like the same
    // section. They are not: one is what you HAVE, the other is what each lot
    // IS. The overlap that DID exist - an expiry date and a place to file the
    // certificate - has gone from the testing section, because both belong to
    // the inventory record.
    const asReceived = labels('pre-materials');
    expect(asReceived).toContain('dsc: onset of the melting endotherm');
    expect(asReceived.some((l) => /expiry|retest/.test(l))).toBe(false);
    expect(asReceived.some((l) => /certificate/.test(l))).toBe(false);
    const inventory = labels('materials');
    expect(inventory.some((l) => /expiry/.test(l))).toBe(true);
    expect(inventory.some((l) => /certificate/.test(l))).toBe(true);
  });

  it('names the material by its inventory record, so a lot is written down once', () => {
    const material = by('pre-materials')!.fields.find((f) => f.id === 'material')!;
    expect(material.type).toBe('link');
    expect(material.linkTo).toBe('materials');
  });

  it('tells binding apart from chemical compatibility, in both directions', () => {
    // One asks whether the drug sticks to the polymer (physical, minutes).
    // The other asks whether an excipient destroys it (chemical, weeks). The
    // old names - "Drug and polymer interaction" and "Drug and excipient
    // compatibility" - gave no way to tell, so each now says what it is and
    // points at the other.
    const bind = by('pre-binding')!;
    const chem = by('pre-compatibility')!;
    expect(bind.name).not.toBe(chem.name);
    expect(bind.description).toMatch(/stick/i);
    expect(bind.description).toMatch(/8-week stress study/);
    expect(chem.description).toMatch(/destroy/i);
    expect(chem.description).toMatch(/binding and release/);
  });

  it('tells the design ranges apart from the decision gate', () => {
    // "What carries into the design" sounded exactly like what a decision
    // gate does. It is not: the gate answers WHICH formulations, this one
    // answers WITH WHAT RANGES.
    const handover = by('pre-handover')!;
    expect(handover.name).toBe('Design factors and ranges');
    expect(handover.description).toMatch(/NOT THE DECISION GATE/);
    expect(handover.description).toMatch(/answers WHICH/);
    expect(handover.description).toMatch(/answers WITH WHAT/);
    // One is per design, the other per candidate formulation.
    expect(by('pre-gate')).toBeTruthy();
  });

  it('tells the pH curves apart from the concentration work', () => {
    expect(by('pre-ph')!.description).toMatch(/Sumatriptan concentration answers a different question/);
    expect(by('pre-drug')!.description).toMatch(/pH profile section/);
  });

  it('sends the calibration to one place only', () => {
    // "Solubility and the calibration" used to do both; the calibration is a
    // chapter of its own now and the solubility belongs to the drug section.
    expect(by('pre-solubility')).toBeUndefined();
    expect(RETIRED.find((r) => r.id === 'pre-solubility')).toBeTruthy();
    expect(by('pre-drug')!.description).toMatch(/UV and calibration/);
  });

  it('has one gellan section, doing the two jobs in one record per rung', () => {
    // The chapter used to have four: the ladder, the hydration trials, the
    // gelation screen and the spray feasibility. Typing one rung into four
    // sections is how a rung ends up with four different concentrations.
    // By id, not by name: "Drug-gellan binding and release" names the
    // polymer too, and it is a different test on a different question.
    const gellan = preform.filter((s) => /gellan/i.test(s.id));
    expect(gellan.map((s) => s.id)).toEqual(['pre-gellan']);
    for (const gone of ['pre-hydration', 'pre-gelation', 'pre-spray']) {
      expect(by(gone), gone).toBeUndefined();
      expect(RETIRED.find((r) => r.id === gone), gone).toBeTruthy();
    }
    // And it really does hold both jobs.
    const l = labels('pre-gellan');
    expect(l.some((x) => /hydration temperature/.test(x))).toBe(true);
    expect(l.some((x) => /gelation in nasal fluid/.test(x))).toBe(true);
  });

  it('does not screen the polymer twice: the component screen is for the others', () => {
    const component = by('pre-components')!.fields.find((f) => f.id === 'component')!;
    expect(component.options).toBeTruthy();
    expect(component.options!.some((o) => /gellan/i.test(o))).toBe(false);
  });
});

describe('no two stages in the chapter are the same section twice', () => {
  it('gives every stage a name of its own', () => {
    const names = preform.map((s) => s.name.toLowerCase());
    expect(new Set(names).size).toBe(names.length);
  });

  it('gives every stage its own place in the order', () => {
    const orders = preform.map((s) => s.order);
    expect(new Set(orders).size).toBe(orders.length);
  });

  it('never repeats a whole field list, which would be the same test twice', () => {
    const seen = new Map<string, string>();
    for (const s of preform) {
      const key = s.fields.map((f) => f.id).sort().join(',');
      const other = seen.get(key);
      expect(other, `${s.id} asks for exactly the same things as ${other}`).toBeUndefined();
      seen.set(key, s.id);
    }
  });
});
