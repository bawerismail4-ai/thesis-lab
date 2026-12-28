/**
 * Where things are in the entrance hall, measured off the room itself.
 *
 * The hall is built in render/rooms/entrance.py and photographed from one
 * standing point, so every angle here follows from that room's numbers. They
 * are written down once, here, because two screens use them - the lock
 * screen, where touching a door says who you are, and the hall you arrive in
 * after unlocking - and two copies would drift apart the first time the room
 * moved. tests/hall.test.ts recomputes them from the Python and fails if the
 * room and these numbers stop agreeing.
 */

/** Where you stand: mid-hall, eye height, in the room's own metres. */
export const HALL_EYE = { x: 0, y: -2.0, z: 1.7 };

/** The middle of a door leaf, in the room's own metres. */
export const HALL_DOOR_AT = { x: 9.2, y: 17.54, z: 5.1 };

const deg = (r: number) => (r * 180) / Math.PI;

/** A direction from the standing point, as the viewer wants it: degrees. */
export function aim(x: number, y: number, z: number) {
  const dx = x - HALL_EYE.x;
  const dy = y - HALL_EYE.y;
  const dz = z - HALL_EYE.z;
  return { yaw: deg(Math.atan2(dx, dy)), pitch: deg(Math.atan2(dz, Math.hypot(dx, dy))) };
}

const d = HALL_DOOR_AT;

/** The two doors, as angles from where you stand. */
export const HALL_DOORS = {
  researcher: aim(-d.x, d.y, d.z),
  supervisor: aim(d.x, d.y, d.z),
} as const;

/**
 * The empty frame above each door, in the room's own metres.
 *
 * The picture that hangs in it is not in this repository and never will be.
 * The hall is rendered with the frame empty; the app lays the owner's own
 * photograph over it, from a copy held on their device. This site is public,
 * and a face rendered into those six pictures would be a permanent public
 * address carrying it - one of the two faces is not ours to publish.
 */
export const HALL_FRAME = {
  /** Centre height of the lit field, and its size. */
  z: 16.3,
  w: 4.6,
  h: 6.1,
  /** How far down the hall the wall is. */
  y: 17.56,
};

/**
 * Where a picture on the end wall goes, as the cube's own CSS needs it.
 *
 * The six faces are laid out as the inside of a box with CSS transforms, so
 * anything hung on a wall can be placed in the same box and will turn with
 * the room by itself - real perspective, not a flat sticker that slides.
 * The front face sits `half` pixels away; a point in the room at (x, y, z)
 * metres lands on that plane scaled by half / y.
 */
export function onWall(xMetres: number, zMetres: number, half: number) {
  const d = HALL_FRAME.y - HALL_EYE.y;
  const k = half / d;
  return {
    x: (xMetres - HALL_EYE.x) * k,
    y: -(zMetres - HALL_EYE.z) * k,
    w: HALL_FRAME.w * k,
    h: HALL_FRAME.h * k,
  };
}

/** The two frames, as the viewer wants them. */
export const HALL_FRAMES: Record<keyof typeof HALL_DOORS, { x: number; z: number }> = {
  researcher: { x: -HALL_DOOR_AT.x, z: HALL_FRAME.z },
  supervisor: { x: HALL_DOOR_AT.x, z: HALL_FRAME.z },
};
