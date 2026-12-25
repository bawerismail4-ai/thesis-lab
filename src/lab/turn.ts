// The small sums the 3D hall is steered with, kept apart so they can be tested
// without a screen.

export type Face = 'f' | 'l' | 'r' | 'b' | 'u' | 'd';

export const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Starts gently, ends gently. */
export const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
/** 0 before a, 1 after b, and a soft curve between. */
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** The shorter way round to the same direction, between half a turn left and half a turn right. */
export function nearestTurn(angle: number): number {
  const full = 2 * Math.PI;
  const a = angle % full;
  return a > Math.PI ? a - full : a < -Math.PI ? a + full : a;
}

/** Which face of the cube a direction hits, and where on it (0 to 1, from the top left). */
export function faceOf(x: number, y: number, z: number): { face: Face; u: number; v: number } {
  const [ax, ay, az] = [Math.abs(x), Math.abs(y), Math.abs(z)];
  const m = Math.max(ax, ay, az);
  const on = (face: Face, u: number, w: number) => ({ face, u: (u / m + 1) / 2, v: (1 - w / m) / 2 });
  if (m === az) return z < 0 ? on('f', x, y) : on('b', -x, y);
  if (m === ax) return x > 0 ? on('r', z, y) : on('l', -z, y);
  return y > 0 ? on('u', x, z) : on('d', x, -z);
}
