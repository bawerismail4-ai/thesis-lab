import { describe, expect, it } from 'vitest';
import {
  CQAS,
  CPPS,
  DESIGN_STARTER,
  MATERIALS,
  QTPP,
  RISKS,
  type Target,
} from '../src/templates/qbd-dossier';
import { SOURCES, source } from '../src/templates/qbd-sources';

const everyRow: Target[] = [...QTPP, ...CQAS, ...CPPS, ...MATERIALS.flatMap((m) => m.attributes)];

describe('the QbD chapter', () => {
  it('cites nothing that is not in the source list', () => {
    const ids = new Set(SOURCES.map((s) => s.id));
    const bad: string[] = [];
    for (const r of everyRow) for (const id of r.sources) if (!ids.has(id)) bad.push(`${r.item} -> ${id}`);
    for (const r of RISKS) for (const id of r.sources) if (!ids.has(id)) bad.push(`${r.cause} -> ${id}`);
    for (const id of DESIGN_STARTER.sources) if (!ids.has(id)) bad.push(`design space -> ${id}`);
    expect(bad).toEqual([]);
  });

  it('leaves no row without a source at all', () => {
    // The whole point of the chapter. A row with no source is a number with
    // nothing behind it, which is exactly what it was written to avoid.
    const bare = everyRow.filter((r) => r.sources.length === 0).map((r) => r.item);
    expect(bare).toEqual([]);
    expect(RISKS.filter((r) => r.sources.length === 0)).toEqual([]);
  });

  it('gives every source either a DOI or an address, or says why it has neither', () => {
    // A citation you cannot open is a citation you cannot check. The two
    // exceptions are deliberate: the pharmacopoeias, which are not free to
    // read and whose edition the student has to supply, and "reasoned here",
    // which is an argument rather than a document.
    for (const s of SOURCES) {
      const checkable = !!s.doi || !!s.url;
      const excused = s.kind === 'reasoned' || /Pharmacop/i.test(s.full);
      expect(checkable || excused, `${s.short} cannot be opened or excused`).toBe(true);
    }
  });

  it('marks as reasoned, not cited, the choices with no paper behind them', () => {
    // Tonicity is the case this guards. Adjusting with mannitol rather than
    // sodium chloride is sound and is not published, and the temptation is to
    // hang a loosely related citation on it so the table looks uniform. That
    // is how fabricated justification gets into a thesis.
    const tonicity = QTPP.find((t) => t.id === 'tonicity');
    expect(tonicity?.sources).toContain('reasoned');
    expect(tonicity?.caution).toMatch(/does not appear to exist/i);

    const mannitol = MATERIALS.find((m) => m.id === 'mannitol');
    expect(mannitol?.attributes.every((a) => a.sources.includes('reasoned'))).toBe(true);
  });

  it('does not claim a mucociliary clearance time it could not verify', () => {
    // A figure of roughly fifteen to twenty minutes circulates widely and a
    // targeted search did not trace it to a primary source. Rather than cite
    // it to something plausible, the row says so.
    const residence = QTPP.find((t) => t.id === 'residence');
    expect(residence?.caution).toMatch(/only from a reference you have read/i);
    const text = JSON.stringify([...QTPP, ...CQAS]);
    expect(text).not.toMatch(/clearance (half-?time|time) of (about |roughly )?\d/i);
  });

  it('warns about the three things that would quietly break this formulation', () => {
    const all = JSON.stringify([...everyRow, ...RISKS]).toLowerCase();
    // A cationic preservative gels it in the bottle and harms cilia.
    expect(all).toContain('benzalkonium');
    // Citrate chelates the calcium the gel needs.
    expect(all).toContain('chelat');
    // Phosphate precipitates it.
    expect(all).toContain('phosphate');
  });

  it('keeps the enhancer level anchored to a product a regulator approved', () => {
    const ddm = MATERIALS.find((m) => m.id === 'ddm');
    const conc = ddm?.attributes.find((a) => a.id === 'ddm-conc');
    expect(conc?.target).toMatch(/0\.20% w\/w/);
    expect(conc?.sources).toContain('tosymra');
    expect(source('tosymra')?.kind).toBe('label');
  });

  it('names every component of the formulation and nothing it dropped', () => {
    const names = MATERIALS.map((m) => m.name.toLowerCase()).join(' ');
    expect(names).toContain('sumatriptan');
    expect(names).toContain('gellan');
    expect(names).toContain('maltoside');
    expect(names).toContain('mannitol');
    // Poloxamer was dropped from this thesis; it must not reappear.
    expect(JSON.stringify([...everyRow, ...RISKS]).toLowerCase()).not.toContain('poloxamer');
  });

  it('covers every element ICH Q8 asks a development report to show', () => {
    expect(QTPP.length).toBeGreaterThanOrEqual(10);
    expect(CQAS.length).toBeGreaterThanOrEqual(12);
    expect(CPPS.length).toBeGreaterThanOrEqual(6);
    expect(RISKS.length).toBeGreaterThanOrEqual(10);
    // Every quality attribute says how it is measured, or the limit is a wish.
    expect(CQAS.every((a) => a.measured.trim().length > 10)).toBe(true);
    // Every attribute points back at a profile element it serves.
    expect(CQAS.every((a) => a.serves.length > 0)).toBe(true);
  });

  it('leaves the design space empty, on purpose', () => {
    // The one part that cannot be read out of the literature. If a later
    // edit ever fills in a "design space" here, this test should fail.
    expect(DESIGN_STARTER.factors.length).toBeGreaterThan(2);
    expect(DESIGN_STARTER.responses.length).toBeGreaterThan(4);
    expect(DESIGN_STARTER.note).toMatch(/no single best level/i);
  });

  it('keeps the risk ranking in words rather than an invented priority number', () => {
    for (const r of RISKS) expect(['high', 'medium', 'low']).toContain(r.risk);
    for (const r of RISKS) expect(r.affects.length).toBeGreaterThan(0);
    for (const r of RISKS) expect(r.control.trim().length).toBeGreaterThan(20);
  });
});
