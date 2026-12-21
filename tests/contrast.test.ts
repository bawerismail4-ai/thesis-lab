import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { contrast, contrastText, luminance, parseHex, passes, readTokens, NEEDED } from '../src/ui/contrast';

const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');

const light = readTokens(css, ':root {');
const dark = readTokens(css, ":root[data-theme='dark']");

/** The pairs the app really puts on top of each other, and what each one needs. */
type Pair = [front: string, back: string, size: 'normal' | 'large' | 'ui', what: string];
const PAIRS: Pair[] = [
  ['--text', '--bg', 'normal', 'ordinary writing on the page'],
  ['--text', '--surface', 'normal', 'ordinary writing on a card'],
  ['--text', '--surface-2', 'normal', 'ordinary writing on a tinted strip'],
  ['--text', '--primary-soft', 'normal', 'writing on a blue tint'],
  ['--muted', '--bg', 'normal', 'the quieter grey writing'],
  ['--muted', '--surface', 'normal', 'the quieter grey writing on a card'],
  ['--muted', '--surface-2', 'normal', 'the quieter grey writing on a chip'],
  ['--primary', '--bg', 'normal', 'a blue link on the page'],
  ['--primary', '--surface', 'normal', 'a blue link on a card'],
  ['--primary', '--primary-soft', 'normal', 'blue writing on a blue tint'],
  ['--primary-strong', '--surface', 'normal', 'a heading link'],
  ['--primary-strong', '--primary-soft', 'normal', 'the blue chip'],
  ['--on-primary', '--primary', 'normal', 'the writing on a blue button'],
  ['--ok', '--surface', 'normal', 'the green "all well" writing'],
  ['--ok', '--ok-soft', 'normal', 'the green chip'],
  ['--warn', '--surface', 'normal', 'the amber warning writing'],
  ['--warn', '--warn-soft', 'normal', 'the amber chip'],
  ['--danger', '--surface', 'normal', 'the red warning writing'],
  ['--danger', '--danger-soft', 'normal', 'the red chip'],
  ['--line-strong', '--surface', 'ui', 'the edge of a box you type in'],
  ['--line-strong', '--bg', 'ui', 'the edge of a button on the page'],
  ['--line-strong', '--surface-2', 'ui', 'the edge of a button that is hovered'],
  ['--primary', '--surface', 'ui', 'the ring round whatever you are typing in'],
  ['--primary', '--bg', 'ui', 'the ring round a focused button'],
];

describe('the colours can be read', () => {
  for (const [name, tokens] of [['the light theme', light], ['the dark theme', dark]] as const) {
    describe(name, () => {
      for (const [front, back, size, what] of PAIRS) {
        it(`${what} (${front} on ${back}) reaches ${NEEDED[size]}:1`, () => {
          const a = tokens[front];
          const b = tokens[back];
          expect(a, `${front} is missing from ${name}`).toBeTruthy();
          expect(b, `${back} is missing from ${name}`).toBeTruthy();
          const got = contrast(a, b);
          expect(
            got,
            `${what}: ${a} on ${b} is only ${contrastText(a, b)}, it needs ${NEEDED[size]}:1`,
          ).toBeGreaterThanOrEqual(NEEDED[size]);
        });
      }
    });
  }

  it('reads the two themes out of the stylesheet', () => {
    expect(Object.keys(light).length).toBeGreaterThan(10);
    expect(Object.keys(dark).length).toBeGreaterThan(10);
    expect(light['--bg']).not.toBe(dark['--bg']);
  });

  it('keeps the hover colour of a blue button at least as readable', () => {
    for (const t of [light, dark]) {
      expect(contrast(t['--on-primary'], t['--primary-strong'])).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('the contrast sums themselves', () => {
  it('knows black on white is 21 and a colour on itself is 1', () => {
    expect(Math.round(contrast('#000000', '#ffffff'))).toBe(21);
    expect(contrast('#3d7bd9', '#3d7bd9')).toBeCloseTo(1, 10);
  });

  it('does not care which colour is named first', () => {
    expect(contrast('#123456', '#fedcba')).toBeCloseTo(contrast('#fedcba', '#123456'), 12);
  });

  it('reads both short and long colour codes', () => {
    expect(parseHex('#fff')).toEqual([255, 255, 255]);
    expect(parseHex('004080')).toEqual([0, 64, 128]);
    expect(() => parseHex('#xyz')).toThrow();
  });

  it('puts brightness between nothing and everything', () => {
    expect(luminance('#000000')).toBe(0);
    expect(luminance('#ffffff')).toBeCloseTo(1, 10);
    expect(luminance('#808080')).toBeGreaterThan(0.2);
  });

  it('writes the figure the way it is usually quoted', () => {
    expect(contrastText('#000000', '#ffffff')).toBe('21:1');
  });

  it('asks less of large writing and of the edges of controls', () => {
    const grey = '#949494';
    expect(passes(grey, '#ffffff', 'normal')).toBe(false);
    expect(passes(grey, '#ffffff', 'large')).toBe(true);
    expect(passes(grey, '#ffffff', 'ui')).toBe(true);
  });

  it('complains about a block of CSS that is not there', () => {
    expect(() => readTokens(css, ':root[data-theme="purple"]')).toThrow(/No such block/);
  });
});
