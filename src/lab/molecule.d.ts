// What molecule.js promises. It is JavaScript because the campus renderer
// reads it directly and because it is data, not logic; this file is how the
// rest of the app, which is TypeScript, is allowed to read it too.

/** Metres between the centres of two bonded atoms. */
export const BOND: number;
/** Metres, floor to floor. */
export const FLOOR: number;

export interface Atom {
  /** The element: 'C', 'N', 'O', 'S'. */
  e: string;
  /** Where it sits in the drawing, in bond lengths. */
  p: [number, number];
  /** Floors, in the building this atom became. */
  f: number;
  /** Plan radius of that building, in metres. */
  r: number;
  /** Sides of its prism. */
  s: number;
  /** What the volume is, in the finished building. */
  n: string;
}

export const ATOMS: Record<string, Atom>;
/** [from, to, order]; order 2 is a double bond. */
export const BONDS: [string, string, number][];
export const PARTS: { at: string; t: string; d: string }[];
