import { describe, expect, it } from 'vitest';
import { SNF_SECTION, SPRAY_SECTION } from '../src/templates/gellan-section';
import type { SectionSchema } from '../src/core/types';

// A polymer-only screening campaign was run on the bench before any of this
// was in the app: a gelation ladder in simulated nasal fluid at ten gellan
// concentrations, and a nasal-pump device screen at nine of them. Every
// quantity those records hold has to have somewhere to go, or entering the
// work means dropping half of it into a free-text box, where the thesis
// writer, the export and the statistics cannot see it.
//
// This test is the list of what was actually written down. If a field is
// taken off one of these sections, this says which real measurement would no
// longer have a home.

const fieldsOf = (s: SectionSchema): Set<string> => new Set(s.fields.map((f) => f.id));

describe('the sections can hold a polymer-only screening campaign', () => {
  it('holds everything the gelation records measured', () => {
    const f = fieldsOf(SNF_SECTION);
    const needed: Record<string, string> = {
      sample: 'which rung of the ladder was tested',
      date: 'the date of the run',
      snf: 'the nasal fluid recipe',
      snfPh: 'the pH measured on the day (6.2, 6.27 and 6.28 were all recorded)',
      snfTemp: 'the temperature (34 °C)',
      ratio: 'how much fluid met how much sol',
      stockAge: 'the age of the sol (24 h in the first runs, 48 h later)',
      assessMethod: 'tilting to 90° or turning the tube right over',
      assessSeconds: 'how long the tube was held (10 s where it was recorded)',
      initialState: 'how thick the sol looked before any fluid was added',
      grades: 'the grid: every sample against every time point out to an hour',
      gelTime: 'onset in seconds, where it was timed rather than called immediate',
      verdict: 'the decision taken on that concentration',
      notes: 'everything the fields do not have a column for',
    };
    for (const [id, why] of Object.entries(needed)) {
      expect(f.has(id), `nowhere to record ${why}`).toBe(true);
    }
  });

  it('holds everything the device records measured', () => {
    const f = fieldsOf(SPRAY_SECTION);
    const needed: Record<string, string> = {
      // density — the only thing joining a shot weight to a shot volume
      densityRaw: 'the cumulative mass of 1 mL additions',
      density: 'the apparent density of each addition',
      densityUse: 'whether that density was good enough to use (one run was rejected at 12.9 % RSD)',
      pipetteCheck: 'whether the pipette was ever checked against water',
      // priming
      fillVolume: 'the volume put in the bottle',
      firstLiquid: 'the actuation that first produced liquid',
      primeCount: 'the actuation at the priming endpoint',
      primeAppearance: 'whether it came out as a mist or a stream',
      dripping: 'dripping from the nozzle',
      force: 'how hard the pump was to press',
      blocking: 'blockage',
      // shot weight
      shotBottle: 'the bottle weight after each actuation, which is the raw measurement',
      shotWeight: 'the weight of each shot',
      workingDensity: 'the density used to turn those weights into volumes',
      shotVolume: 'the delivered volume',
      shotRsd: 'the relative standard deviation of the ten shots',
      // spray pattern
      patternDye: 'the dye used',
      patternDistance: 'the collection distance (15 cm)',
      patternShape: 'the shape of each of the three stains',
      largeDroplets: 'visible large droplets',
      stainVisibility: 'whether the stain could be read at all',
      dryingTime: 'how long the stain took to dry',
      plumeAngle: 'the plume angle',
      // tail-off
      startVolume: 'the volume the tail-off run started from',
      tailOff: 'the weights as the bottle emptied',
      firstIncomplete: 'the first incomplete spray',
      firstEmpty: 'the first actuation with nothing visible',
      cessation: 'confirmed cessation',
      totalActuations: 'how many actuations the run took',
      residual: 'what was left in the bottle',
      residualHow: 'whether that residual was measured or guessed at',
    };
    for (const [id, why] of Object.entries(needed)) {
      expect(f.has(id), `nowhere to record ${why}`).toBe(true);
    }
  });

  it('keeps a measured density apart from a rejected one', () => {
    const use = SPRAY_SECTION.fields.find((x) => x.id === 'densityUse');
    expect(use?.type).toBe('select');
    // A rejected density must be sayable. Without this the only options are
    // to quote a number nobody trusts or to leave the field blank, and a
    // blank cannot be told from "not done yet".
    expect(use?.options?.some((o) => /reject/i.test(o))).toBe(true);
    const how = SPRAY_SECTION.fields.find((x) => x.id === 'residualHow');
    expect(how?.options?.some((o) => /estimat/i.test(o))).toBe(true);
  });

  it('asks how gelation was judged, because two runs disagreed over it', () => {
    const m = SNF_SECTION.fields.find((x) => x.id === 'assessMethod');
    expect(m?.type).toBe('select');
    const opts = (m?.options ?? []).join(' ');
    expect(opts).toMatch(/tilt/i);
    expect(opts).toMatch(/inversion/i);
  });
});
