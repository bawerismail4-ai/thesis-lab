import { describe, expect, it } from 'vitest';
import { listItems, listRows, listText, stripLabel } from '../src/calc/lists';

describe('stripLabel', () => {
  it('removes numbering the user typed', () => {
    expect(stripLabel('Fig 3.1 – Gelation temperature')).toBe('Gelation temperature');
    expect(stripLabel('Figure 12: Release profile')).toBe('Release profile');
    expect(stripLabel('Table 2.3 - Composition of F1-F9')).toBe('Composition of F1-F9');
    expect(stripLabel('- Viscosity at 25 C')).toBe('Viscosity at 25 C');
    expect(stripLabel('  3.2) Mucoadhesive strength ')).toBe('Mucoadhesive strength');
  });
  it('keeps plain captions untouched', () => {
    expect(stripLabel('Ex vivo permeation across sheep nasal mucosa')).toBe('Ex vivo permeation across sheep nasal mucosa');
  });
});

describe('listItems', () => {
  const chapters = [
    { number: 4, title: 'Results', figures: 'Release profile of F1-F9\nViscosity vs temperature', tables: 'Evaluation summary' },
    { number: 3, title: 'Methods', figures: 'Fig 3.1 - Experimental design', tables: 'Materials used\nDesign runs' },
  ];
  it('numbers by chapter and keeps chapter order', () => {
    const figs = listItems(chapters, 'figure');
    expect(figs.map((f) => f.label)).toEqual(['Figure 3.1', 'Figure 4.1', 'Figure 4.2']);
    expect(figs[0].text).toBe('Experimental design');
    expect(figs[1].chapter).toBe('Results');
  });
  it('lists tables separately', () => {
    expect(listItems(chapters, 'table').map((t) => t.label)).toEqual(['Table 3.1', 'Table 3.2', 'Table 4.1']);
  });
  it('falls back to running numbers without chapter numbers', () => {
    const items = listItems([{ title: 'Draft', figures: 'A\nB' }], 'figure');
    expect(items.map((i) => i.label)).toEqual(['Figure 1', 'Figure 2']);
  });
  it('skips blank lines', () => {
    expect(listItems([{ number: 1, title: 'X', figures: 'A\n\n   \nB' }], 'figure')).toHaveLength(2);
  });
  it('makes pasteable text and table rows', () => {
    const items = listItems(chapters, 'figure');
    expect(listText(items).split('\n')[0]).toBe('Figure 3.1. Experimental design');
    expect(listRows(items)[0]).toEqual(['Figure 3.1', 'Experimental design', 'Methods']);
  });
});
