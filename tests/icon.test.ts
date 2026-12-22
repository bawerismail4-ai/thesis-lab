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
