// Working out whether text can actually be read against its background.
//
// The rule used here is the one in the Web Content Accessibility Guidelines
// (WCAG 2.1): a contrast ratio between 1 (invisible) and 21 (black on white).
// Ordinary text needs 4.5, large or bold text 3, and so does the edge of a
// control you have to see to use. The app's colours are checked against this
// in a test, so a change that makes something hard to read is caught before it
// ever reaches a screen.

/** A colour written as #rgb or #rrggbb. */
export function parseHex(hex: string): [number, number, number] {
  const h = hex.trim().replace('#', '');
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) throw new Error(`Not a colour: ${hex}`);
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as [number, number, number];
}

/** How bright a colour looks, 0 (black) to 1 (white), the way the guidelines define it. */
export function luminance(hex: string): number {
  const [r, g, b] = parseHex(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Between 1 and 21. Bigger is easier to read. */
export function contrast(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Rounded to one decimal, the way the figure is usually quoted. */
export function contrastText(a: string, b: string): string {
  return `${Math.round(contrast(a, b) * 10) / 10}:1`;
}

export type TextSize = 'normal' | 'large' | 'ui';

/** What the guidelines ask for: 4.5 for ordinary text, 3 for large text and for the edges of controls. */
export const NEEDED: Record<TextSize, number> = { normal: 4.5, large: 3, ui: 3 };

export function passes(a: string, b: string, size: TextSize = 'normal'): boolean {
  return contrast(a, b) >= NEEDED[size];
}

/** Pulls `--name: #value;` pairs out of a block of CSS. */
export function readTokens(css: string, selector: string): Record<string, string> {
  const at = css.indexOf(selector);
  if (at < 0) throw new Error(`No such block: ${selector}`);
  const open = css.indexOf('{', at);
  const close = css.indexOf('}', open);
  const out: Record<string, string> = {};
  for (const line of css.slice(open + 1, close).split('\n')) {
    const m = /^\s*(--[a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{3,8})\s*;/.exec(line);
    if (m) out[m[1]] = m[2];
  }
  return out;
}
