import { describe, expect, it } from 'vitest';
import {
  GELATION_SCALE,
  GELLAN_LADDER,
  agreement,
  buildConditions,
  buildLadder,
  buildMatrix,
  columnSummary,
  combinations,
  emptyScreening,
  findings,
  isScreening,
  judgeAll,
  judgeRow,
  ladderLevels,
  levelOf,
  meaningOf,
  scaleById,
  scaleMax,
  screeningText,
  type ObsColumn,
  type ScreenRow,
  type ScreeningValue,
} from '../src/calc/preform';

const gradeCol: ObsColumn = { id: 'gel', label: 'Gelation', kind: 'grade', scaleId: 'gelation' };
const sprayCol: ObsColumn = { id: 'spr', label: 'Spray', kind: 'grade', scaleId: 'spray' };
const numCol: ObsColumn = { id: 'visc', label: 'Viscosity', kind: 'number', unit: 'mPa s' };

describe('the grading scales', () => {
  it('offers a five-point gelation scale, because no published one was found', () => {
    expect(GELATION_SCALE.levels).toHaveLength(5);
    expect(scaleMax(GELATION_SCALE)).toBe(4);
    expect(GELATION_SCALE.provenance).toMatch(/no published grading scale/i);
  });

  it('anchors grade 3 to the criterion published protocols use', () => {
    expect(meaningOf(GELATION_SCALE, 3)).toMatch(/30 seconds/);
    expect(meaningOf(GELATION_SCALE, 3)).toMatch(/90 degrees/);
  });

  it('finds a scale by its name and gives nothing for one that does not exist', () => {
    expect(scaleById('gelation')?.name).toMatch(/Gelation/);
    expect(scaleById('spray')?.levels).toHaveLength(4);
    expect(scaleById('nonsense')).toBeNull();
  });

  it('lets a scale of your own sit beside the built-in ones', () => {
    const mine = { id: 'mine', name: 'Mine', provenance: 'my own', levels: [{ value: 1, meaning: 'ok' }] };
    expect(scaleById('mine', [mine])?.name).toBe('Mine');
    expect(scaleById('gelation', [mine])?.id).toBe('gelation');
  });
});

describe('building a ladder', () => {
  it('counts steps rather than adding them up, so ten steps of 0.1 end at exactly 1', () => {
    const levels = ladderLevels(0.1, 1.0, 0.1);
    expect(levels).toHaveLength(10);
    expect(levels[0]).toBe(0.1);
    expect(levels[9]).toBe(1);
    expect(levels.some((v) => String(v).length > 5)).toBe(false);
  });

  it('pre-loads the gellan ladder the user asked for', () => {
    const levels = ladderLevels(GELLAN_LADDER.from, GELLAN_LADDER.to, GELLAN_LADDER.step);
    expect(levels).toEqual([0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1]);
    expect(GELLAN_LADDER.unit).toBe('% w/v');
  });

  it('refuses a step of zero or a ladder with thousands of rungs', () => {
    expect(ladderLevels(0, 1, 0)).toEqual([]);
    expect(ladderLevels(0, 1, -0.1)).toEqual([]);
    expect(ladderLevels(0, 1000, 0.001)).toEqual([]);
    expect(ladderLevels(Number.NaN, 1, 0.1)).toEqual([]);
  });

  it('labels each rung with its level and unit', () => {
    const v = buildLadder('Gellan gum', [0.4, 0.5], [gradeCol], '% w/v');
    expect(v.shape).toBe('ladder');
    expect(v.rows.map((r) => r.label)).toEqual(['0.4 % w/v', '0.5 % w/v']);
    expect(v.rows[0].obs).toEqual({});
  });
});

describe('building the combination matrix', () => {
  it('gives fifteen rows for four components: four alone, six pairs, four triples, one quad', () => {
    const groups = combinations(['Gellan', 'Sumatriptan', 'DDM', 'Mannitol']);
    expect(groups).toHaveLength(15);
    expect(groups.filter((g) => g.length === 1)).toHaveLength(4);
    expect(groups.filter((g) => g.length === 2)).toHaveLength(6);
    expect(groups.filter((g) => g.length === 3)).toHaveLength(4);
    expect(groups.filter((g) => g.length === 4)).toHaveLength(1);
  });

  it('puts the singles first, the way you work at the bench', () => {
    const groups = combinations(['A', 'B', 'C']);
    expect(groups[0]).toEqual(['A']);
    expect(groups[1]).toEqual(['B']);
    expect(groups[2]).toEqual(['C']);
    expect(groups[groups.length - 1]).toEqual(['A', 'B', 'C']);
  });

  it('reads "alone" for a single and joins the rest with a plus', () => {
    const v = buildMatrix(['Gellan', 'DDM'], [gradeCol]);
    expect(v.rows.map((r) => r.label)).toEqual(['Gellan alone', 'DDM alone', 'Gellan + DDM']);
  });

  it('ignores blank component names and refuses an unworkable number of them', () => {
    expect(combinations(['A', '  ', 'B'])).toHaveLength(3);
    expect(combinations([])).toEqual([]);
    expect(combinations(Array.from({ length: 13 }, (_, i) => `C${i}`))).toEqual([]);
  });
});

describe('conditions, such as the hydration matrix', () => {
  it('makes one row per condition', () => {
    const v = buildConditions('Hydration', ['75 C, 10 min', '85 C, 20 min'], [numCol]);
    expect(v.shape).toBe('conditions');
    expect(v.varying).toBe('Hydration');
    expect(v.rows).toHaveLength(2);
  });
});

describe('the go/no-go rule', () => {
  const base = (): ScreeningValue => ({
    ...buildLadder('Gellan gum', [0.3, 0.4, 0.5, 0.6], [gradeCol, sprayCol], '% w/v'),
    rule: {
      wording: 'Goes forward only if it sprays and reaches grade 3 at 1:4 nasal fluid.',
      setAt: Date.UTC(2026, 0, 2),
      clauses: [
        { columnId: 'gel', test: 'atLeast', against: 3 },
        { columnId: 'spr', test: 'atLeast', against: 3 },
      ],
    },
  });

  it('marks a row that meets every clause as a pass', () => {
    const v = base();
    v.rows[0].obs = { gel: 3, spr: 3 };
    expect(judgeRow(v.rows[0], v).verdict).toBe('pass');
  });

  it('needs every clause, not just one', () => {
    const v = base();
    v.rows[0].obs = { gel: 4, spr: 1 };
    const judged = judgeRow(v.rows[0], v);
    expect(judged.verdict).toBe('fail');
    expect(judged.failed).toEqual(['Spray at least 3']);
  });

  it('says a row is unfinished rather than failing it for a blank', () => {
    const v = base();
    v.rows[0].obs = { gel: 4 };
    const judged = judgeRow(v.rows[0], v);
    expect(judged.verdict).toBe('incomplete');
    expect(judged.missing).toEqual(['Spray']);
    expect(judged.failed).toEqual([]);
  });

  it('marks nothing at all when no rule has been written down', () => {
    const v = buildLadder('Gellan gum', [0.4], [gradeCol], '% w/v');
    v.rows[0].obs = { gel: 0 };
    expect(judgeRow(v.rows[0], v).verdict).toBe('norule');
    expect(findings(v).line).toMatch(/No go\/no-go rule is written down yet/);
  });

  it('keeps a failing row in the table instead of hiding it', () => {
    const v = base();
    v.rows[0].obs = { gel: 0, spr: 0 };
    v.rows[1].obs = { gel: 3, spr: 3 };
    expect(judgeAll(v)).toHaveLength(4);
    expect(judgeAll(v)[0].verdict).toBe('fail');
  });

  it('handles at-most and exactly and not-empty clauses', () => {
    const v: ScreeningValue = {
      ...buildLadder('pH', [1], [{ id: 'p', label: 'pH', kind: 'number' }, { id: 'n', label: 'Note', kind: 'text' }], ''),
      rule: {
        wording: 'pH at most 6.5 and a note written.',
        clauses: [
          { columnId: 'p', test: 'atMost', against: 6.5 },
          { columnId: 'n', test: 'notEmpty' },
        ],
      },
    };
    v.rows[0].obs = { p: 6.4, n: 'clear' };
    expect(judgeRow(v.rows[0], v).verdict).toBe('pass');
    v.rows[0].obs = { p: 6.9, n: 'clear' };
    expect(judgeRow(v.rows[0], v).verdict).toBe('fail');
    v.rows[0].obs = { p: 6.4, n: '' };
    expect(judgeRow(v.rows[0], v).verdict).toBe('incomplete');
  });

  it('records when the rule was fixed, which is what makes it a rule and not a story', () => {
    const v = base();
    expect(v.rule?.setAt).toBe(Date.UTC(2026, 0, 2));
    expect(screeningText(v)).toMatch(/Rule fixed on 2026-01-02/);
  });

  it('says so plainly when a rule has no date on it', () => {
    const v = base();
    delete v.rule!.setAt;
    expect(screeningText(v)).toMatch(/not recorded/);
  });
});

describe('what the screen found', () => {
  const ladder = (): ScreeningValue => ({
    ...buildLadder('Gellan gum', [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1], [gradeCol, sprayCol], '% w/v'),
    rule: {
      wording: 'gels and sprays',
      setAt: 1,
      clauses: [
        { columnId: 'gel', test: 'atLeast', against: 3 },
        { columnId: 'spr', test: 'atLeast', against: 3 },
      ],
    },
  });

  it('names the window that is still open', () => {
    const v = ladder();
    // too thin to gel below 0.4, too thick to spray above 0.7
    v.rows.forEach((r) => {
      const level = levelOf(r.label) ?? 0;
      r.obs = { gel: level >= 0.4 ? 3 : 1, spr: level <= 0.7 ? 3 : 1 };
    });
    const f = findings(v);
    expect(f.lowest).toBeCloseTo(0.4, 5);
    expect(f.highest).toBeCloseTo(0.7, 5);
    expect(f.line).toMatch(/0.4 % w\/v to 0.7 % w\/v passes the rule/);
    expect(f.passing).toHaveLength(4);
  });

  it('says when only one level survives', () => {
    const v = ladder();
    v.rows.forEach((r, i) => {
      r.obs = { gel: i === 3 ? 3 : 0, spr: 3 };
    });
    expect(findings(v).line).toMatch(/Only 0.4 % w\/v passes/);
  });

  it('says plainly when nothing has passed, and how much was looked at', () => {
    const v = ladder();
    v.rows[0].obs = { gel: 0, spr: 0 };
    const f = findings(v);
    expect(f.line).toMatch(/Nothing has passed yet: 1 of 1 filled-in rows failed/);
    expect(f.failing).toBe(1);
    expect(f.incomplete).toBe(9);
  });

  it('says when nothing is filled in at all', () => {
    expect(findings(ladder()).line).toMatch(/Nothing is filled in yet/);
  });

  it('lists the passing rows by name when they are not numbers', () => {
    const v: ScreeningValue = {
      ...buildMatrix(['Gellan', 'DDM'], [gradeCol]),
      rule: { wording: 'clear', setAt: 1, clauses: [{ columnId: 'gel', test: 'atLeast', against: 3 }] },
    };
    v.rows.forEach((r) => (r.obs = { gel: 3 }));
    expect(findings(v).line).toMatch(/3 of 3 passed the rule: Gellan alone, DDM alone, Gellan \+ DDM/);
  });

  it('reads the level out of a label', () => {
    expect(levelOf('0.4 % w/v')).toBe(0.4);
    expect(levelOf('85 C, 20 min')).toBe(85);
    expect(levelOf('Gellan alone')).toBeNull();
  });
});

describe('two observers on the same tubes', () => {
  const rows = (grades: (number | null)[]): ScreenRow[] =>
    grades.map((g, i) => {
      const obs: Record<string, number> = {};
      if (g !== null) obs.gel = g;
      return { id: `r${i}`, label: `${i}`, obs };
    });

  it('counts how often two people gave the same grade', () => {
    const a = agreement(rows([3, 3, 2, 4]), rows([3, 3, 2, 4]), 'gel');
    expect(a.compared).toBe(4);
    expect(a.same).toBe(4);
    expect(a.percent).toBe(100);
    expect(a.worstGap).toBe(0);
  });

  it('reports the worst disagreement, not just the average', () => {
    const a = agreement(rows([3, 3, 0]), rows([3, 4, 4]), 'gel');
    expect(a.same).toBe(1);
    expect(a.percent).toBeCloseTo(33.33, 1);
    expect(a.worstGap).toBe(4);
  });

  it('ignores rows only one person graded, rather than guessing', () => {
    const a = agreement(rows([3, null]), rows([3, 4]), 'gel');
    expect(a.compared).toBe(1);
    expect(a.percent).toBe(100);
  });

  it('gives no percentage when nothing was compared', () => {
    const a = agreement(rows([null]), rows([null]), 'gel');
    expect(a.compared).toBe(0);
    expect(a.percent).toBeNull();
    expect(a.worstGap).toBeNull();
  });
});

describe('putting a screen into words for the thesis', () => {
  it('writes the rule, the table and what it found', () => {
    const v: ScreeningValue = {
      ...buildLadder('Gellan gum', [0.4, 0.5], [gradeCol, numCol], '% w/v'),
      rule: { wording: 'reaches grade 3', setAt: Date.UTC(2026, 2, 3), clauses: [{ columnId: 'gel', test: 'atLeast', against: 3 }] },
    };
    v.rows[0].obs = { gel: 3, visc: 120 };
    v.rows[1].obs = { gel: 1, visc: 260 };
    const text = screeningText(v);
    expect(text).toMatch(/Varying: Gellan gum/);
    expect(text).toMatch(/Rule fixed on 2026-03-03: reaches grade 3/);
    expect(text).toMatch(/Viscosity \(mPa s\)/);
    expect(text).toMatch(/0.4 % w\/v\t3\t120\tpass/);
    expect(text).toMatch(/0.5 % w\/v\t1\t260\tFAIL/);
    expect(text).toMatch(/Only 0.4 % w\/v passes/);
  });

  it('names every visual stand-in, so a report never passes one off as an instrument reading', () => {
    const v = buildLadder(
      'Gellan gum',
      [0.4],
      [{ id: 'd', label: 'Droplet size', kind: 'number', unit: 'um', surrogate: true, surrogateNote: 'dye imprint at 3 cm, not laser diffraction' }],
      '% w/v',
    );
    const text = screeningText(v);
    expect(text).toMatch(/Visual stand-ins, not instrument readings/);
    expect(text).toMatch(/dye imprint at 3 cm, not laser diffraction/);
  });

  it('prints where each grading scale came from', () => {
    const text = screeningText(buildLadder('Gellan gum', [0.4], [gradeCol], '% w/v'));
    expect(text).toMatch(/uses "Gelation by eye \(0-4\)"/);
    expect(text).toMatch(/No published grading scale for gellan gelation was found/);
  });

  it('says when no rule was written, rather than leaving it out', () => {
    expect(screeningText(buildLadder('x', [1], [gradeCol]))).toMatch(/No go\/no-go rule was written down/);
  });

  it('summarises a numeric column with mean, spread and RSD', () => {
    const v = buildLadder('x', [1, 2, 3], [numCol]);
    v.rows[0].obs = { visc: 100 };
    v.rows[1].obs = { visc: 110 };
    v.rows[2].obs = { visc: 120 };
    expect(columnSummary(v, 'visc')).toMatch(/110/);
    expect(columnSummary(v, 'visc')).toMatch(/n = 3/);
    expect(columnSummary(v, 'visc')).toMatch(/RSD/);
    expect(columnSummary(v, 'nothing')).toBe('nothing entered');
  });

  it('does not pretend a single reading has a spread', () => {
    const v = buildLadder('x', [1], [numCol]);
    v.rows[0].obs = { visc: 100 };
    expect(columnSummary(v, 'visc')).toBe('100');
  });
});

describe('the value itself', () => {
  it('knows its own shape and refuses anything else', () => {
    expect(isScreening(emptyScreening())).toBe(true);
    expect(isScreening(null)).toBe(false);
    expect(isScreening({ type: 'risk', rows: [] })).toBe(false);
    expect(isScreening({ type: 'screening', rows: [] })).toBe(false);
    expect(screeningText({ type: 'nope' } as never)).toBe('');
  });
});
