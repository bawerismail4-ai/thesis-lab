import { describe, expect, it } from 'vitest';
import { monogram } from '../src/ui/Icon';

describe('standing for a section with its initials', () => {
  it('takes the first and last word that carries meaning', () => {
    expect(monogram('Drug content')).toBe('DC');
    expect(monogram('Gelation temperature')).toBe('GT');
    expect(monogram('Formulation batches')).toBe('FB');
  });

  it('skips the little words, which say nothing', () => {
    expect(monogram('Quality by Design')).toBe('QD');
    expect(monogram('In vitro release')).toBe('VR');
    expect(monogram('Ex vivo permeation')).toBe('EP');
  });

  it('keeps two names apart when they begin the same way', () => {
    // The real pair that made this rule: taking the first two useful words
    // makes both of these CA, and two squares reading CA in the same menu
    // tell you nothing.
    expect(monogram('Checked against the source')).not.toBe(monogram('Checked in another program'));
    expect(monogram('Checked against the source')).toBe('CS');
    expect(monogram('Checked in another program')).toBe('CP');
  });

  it('gives a single word its first two letters', () => {
    expect(monogram('Rheology')).toBe('RH');
    expect(monogram('Preformulation')).toBe('PR');
  });

  it('copes with punctuation, symbols and emoji in the name', () => {
    expect(monogram('Methods & protocols')).toBe('MP');
    expect(monogram('In-silico modelling')).toBe('SM');
    expect(monogram('🧪 Batches')).toBe('BA');
  });

  it('never comes back empty, whatever it is given', () => {
    expect(monogram('')).toBe('·');
    expect(monogram('   ')).toBe('·');
    expect(monogram('!!!')).toBe('·');
    expect(monogram('🧪')).toBe('·');
  });

  it('keeps a number, because sections are often numbered', () => {
    expect(monogram('Stage 3 gelation')).toBe('SG');
    expect(monogram('3 day stability')).toBe('3S');
  });
});

import { lineIconFor } from '../src/ui/lineIcons';

describe('choosing a drawn icon for a section', () => {
  it('reads the emoji the section already carries', () => {
    // These were chosen to mean something, so they are the best signal there
    // is - including on a section the student made themselves.
    expect(lineIconFor('\u{1F321}\u{FE0F}', 'Something unrelated')).toBe('thermometer');
    expect(lineIconFor('\u{1F9EA}', 'Something unrelated')).toBe('flask');
    expect(lineIconFor('\u{1F4DA}', 'Something unrelated')).toBe('book');
    expect(lineIconFor('\u{1F443}', 'Something unrelated')).toBe('nose');
  });

  it('strips the modifiers an emoji may carry before looking it up', () => {
    expect(lineIconFor('\u{1F321}\u{FE0F}', 'x')).toBe(lineIconFor('\u{1F321}', 'x'));
  });

  it('falls back to words in the name when the emoji says nothing', () => {
    expect(lineIconFor('\u{1F7E6}', 'Gelation temperature')).toBe('thermometer');
    expect(lineIconFor(undefined, 'Nasal cast deposition')).toBe('nose');
    expect(lineIconFor(undefined, 'Rheology and viscosity')).toBe('wave');
    expect(lineIconFor(undefined, 'Microbiological limits')).toBe('dish');
    expect(lineIconFor(undefined, 'In vitro release')).toBe('chartLine');
    expect(lineIconFor(undefined, 'References')).toBe('book');
    expect(lineIconFor(undefined, 'Risk assessment')).toBe('shield');
  });

  it('gives a section it cannot place a plain document mark', () => {
    // Better to say "a section" than to guess wrongly at what it holds.
    expect(lineIconFor(undefined, 'Zzz qqq')).toBe('document');
    expect(lineIconFor(undefined, '')).toBe('document');
  });

  it('names an icon that really exists, for every section the app ships with', async () => {
    const { templateLibrary } = await import('../src/templates/library');
    const { LINE_ICONS } = await import('../src/ui/lineIcons');
    for (const s of templateLibrary()) {
      const name = lineIconFor(s.icon, s.name);
      expect(LINE_ICONS[name], `${s.name} -> ${name}`).toBeTruthy();
    }
  });

  it('does not give every section the same icon', () => {
    // The failure that would slip past the test above: everything falling
    // through to the document mark and the menu saying nothing.
    const names = ['Formulation batches', 'Gelation temperature', 'In vitro release',
      'Rheology', 'Nasal cast deposition', 'References', 'Risk assessment',
      'Quality by Design', 'Lab notebook', 'Materials and inventory'];
    const picked = new Set(names.map((n) => lineIconFor(undefined, n)));
    expect(picked.size).toBeGreaterThanOrEqual(7);
    expect(picked.has('document')).toBe(false);
  });
});

describe('a short word inside a longer one', () => {
  // How this went wrong the first time: "temperature" contains "rat", so
  // every gelation temperature section was given a paw print.
  it('does not match', () => {
    expect(lineIconFor(undefined, 'Gelation temperature')).toBe('thermometer');
    expect(lineIconFor(undefined, 'Template for a batch')).not.toBe('dish');
    expect(lineIconFor(undefined, 'Calibration graph')).not.toBe('droplet');
    expect(lineIconFor(undefined, 'What it does')).not.toBe('chartBar');
    expect(lineIconFor(undefined, 'Semi-solid consistency')).not.toBe('image');
    expect(lineIconFor(undefined, 'Massive overage')).not.toBe('balance');
  });

  it('still matches when it is the whole word', () => {
    expect(lineIconFor(undefined, 'Rat plasma levels')).toBe('paw');
    expect(lineIconFor(undefined, 'Agar plates')).toBe('dish');
    expect(lineIconFor(undefined, 'pH of the gel')).toBe('droplet');
    expect(lineIconFor(undefined, 'DoE runs')).toBe('chartBar');
    expect(lineIconFor(undefined, 'SEM pictures')).toBe('image');
  });
});

describe('the mistakes the first drawn set made on screen', () => {
  // Each of these was visibly wrong in the menu before it was a test.
  it('does not call a progress bar a pipeline', () => {
    expect(lineIconFor(undefined, 'Thesis progress')).toBe('gauge');
  });

  it('does not call a verification an instrument', () => {
    expect(lineIconFor(undefined, 'Checked against the source')).toBe('checklist');
    expect(lineIconFor(undefined, 'Checked in another program')).toBe('checklist');
  });

  it('gives search a magnifier rather than a blank page', () => {
    expect(lineIconFor(undefined, 'Search')).toBe('lens');
  });

  it('still knows a real pipeline when it sees one', () => {
    expect(lineIconFor(undefined, 'Batch flow')).toBe('flow');
  });
});
