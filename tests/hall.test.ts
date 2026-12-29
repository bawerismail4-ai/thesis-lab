import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { HALL_DOORS, HALL_EYE, HALL_DOOR_AT, HALL_FRAME, aim, onWall } from '../src/lab/hall';

// Paths are relative to the project root, which is where vitest runs.
const ENTRANCE = readFileSync('render/rooms/entrance.py', 'utf8');

/** Every Python file under a folder, however deep. */
const py = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e: { name: string; isDirectory(): boolean }) =>
    e.isDirectory() ? py(`${dir}/${e.name}`) : e.name.endsWith('.py') ? [`${dir}/${e.name}`] : [],
  );

/**
 * Pull a number out of the room's own source, so the test reads the room.
 *
 * core() sets several at once - `W, D, HH = 15.0, 36.0, 24.0` - so a plain
 * `name = value` match finds nothing and the test would wrongly pass or
 * wrongly explode. Both shapes are read here.
 */
function num(name: string): number {
  const one = ENTRANCE.match(new RegExp(`^\\s*${name}\\s*=\\s*(-?[0-9.]+)`, 'm'));
  if (one) return parseFloat(one[1]);
  // A tuple assignment, with or without a comment after it:
  //   W, D, HH = 15.0, 36.0, 24.0
  //   PW, PH = 6.40, 1.70               # the plate over each door
  const many = ENTRANCE.match(
    new RegExp(`^\\s*([A-Z_, ]*\\b${name}\\b[A-Z_, ]*)=\\s*([-0-9., ]+?)\\s*(?:#.*)?$`, 'm'),
  );
  if (many) {
    const names = many[1].split(',').map((t) => t.trim());
    const vals = many[2].split(',').map((t) => parseFloat(t));
    const i = names.indexOf(name);
    if (i >= 0 && Number.isFinite(vals[i])) return vals[i];
  }
  throw new Error(`${name} is not in entrance.py any more`);
}

describe('the entrance hall', () => {
  it('puts the doors where the room actually puts them', () => {
    // core() builds the hall: D deep, doors DH high centred on SX either
    // side, the leaf a little in front of the end wall.
    const D = num('D');
    const SX = num('SX');
    const DH = num('DH');
    expect(HALL_DOOR_AT.x).toBeCloseTo(SX, 2);
    expect(HALL_DOOR_AT.y).toBeCloseTo(D / 2 - 0.46, 2);
    // Aimed at the middle of the leaf, give or take a few centimetres.
    expect(HALL_DOOR_AT.z).toBeCloseTo(DH / 2, 1);
  });

  it('stands you in the room, not against a wall', () => {
    const D = num('D');
    expect(HALL_EYE.y).toBeGreaterThan(-D / 2 + 3);
    expect(HALL_EYE.y).toBeLessThan(D / 2 - 3);
    expect(HALL_EYE.z).toBeGreaterThan(1.4);
    expect(HALL_EYE.z).toBeLessThan(1.9);
  });

  it('has one door either side of straight ahead, both well inside the view', () => {
    expect(HALL_DOORS.researcher.yaw).toBeLessThan(0);
    expect(HALL_DOORS.supervisor.yaw).toBeGreaterThan(0);
    expect(HALL_DOORS.researcher.yaw).toBeCloseTo(-HALL_DOORS.supervisor.yaw, 6);
    // Past about 50 degrees a door would be off the side of the picture the
    // moment you looked straight ahead, which is where you start.
    expect(Math.abs(HALL_DOORS.supervisor.yaw)).toBeLessThan(50);
    expect(HALL_DOORS.supervisor.pitch).toBeGreaterThan(0);
    expect(HALL_DOORS.supervisor.pitch).toBeLessThan(25);
  });

  it('aims straight ahead at zero', () => {
    const a = aim(0, 10, HALL_EYE.z);
    expect(a.yaw).toBeCloseTo(0, 6);
    expect(a.pitch).toBeCloseTo(0, 6);
  });
});

describe('there is nobody in this app', () => {

  it('has no helper anywhere that draws a person', () => {
    // These two built a standing figure out of boxes. They are gone, and
    // this is what keeps them gone: with no helper, putting somebody in a
    // room means writing a body from nothing, which nobody does by accident.
    const lib = readFileSync('render/lib.py', 'utf8');
    expect(lib).not.toMatch(/^def (person|figure)\(/m);
  });

  it('has no room that calls one', () => {
    const guilty = py('render').filter((f) =>
      /\blib\.(person|figure)\s*\(/.test(readFileSync(f, 'utf8')),
    );
    expect(guilty).toEqual([]);
  });

  it('cannot load a photograph into a render, anywhere', () => {
    // The hall used to hang two portraits, textured from an image handed in
    // on the command line. The repository is public, and one of those two
    // faces was not the author's to publish.
    expect(ENTRANCE).not.toMatch(/_portrait|who_path/);
    expect(readFileSync('render/entshot.py', 'utf8')).not.toMatch(/--me|--sup/);

    // Across the whole render stack there is exactly one place that opens an
    // image file: tonemap, which reads back the linear EXR it just rendered
    // so it can be written out as a picture. Any other one would be a
    // texture coming in from outside, which is how a face got in before.
    const loaders = py('render').filter((f) => /bpy\.data\.images\.load/.test(readFileSync(f, 'utf8')));
    expect(loaders).toEqual(['render/lib.py']);
    const lib = readFileSync('render/lib.py', 'utf8');
    const after = lib.slice(lib.indexOf('def tonemap('));
    expect(after).toMatch(/bpy\.data\.images\.load\(exr\)/);
  });

  it('ships six real pictures of the hall, not stand-ins', () => {
    // The viewer was built against six labelled dummy faces so its geometry
    // could be checked before the room finished rendering. A dummy is about
    // three kilobytes of flat colour; the real walls are 17 to 82, because a
    // dark room compresses well - the whole 360 degrees is under 300 KB.
    // What this catches is a stand-in left behind, not a dim face.
    for (const d of ['f', 'r', 'b', 'l', 'u', 'd']) {
      const f = `public/hall/hall-${d}.webp`;
      expect(existsSync(f), `${f} is missing`).toBe(true);
      expect(readFileSync(f, 'utf8').length, `${f} is too small to be a render`).toBeGreaterThan(10000);
    }
  });

  it('ships no picture of a person, and no model of one', () => {
    /*
      The two drawn faces and the two walking figures were retired, and the
      whole folder they lived in has gone with the old five-floor building.
      This is the guard that stops any of it coming back: the repository is
      public and served on the open web, so a committed picture of a person
      is a permanent public URL - and one of those two faces belonged to
      somebody who never agreed to that.

      Checking the old filenames alone would miss a new one, so the whole
      of public/ is swept for anything shaped like a person instead.
    */
    const walk = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`],
      );
    const people = walk('public').filter((f) =>
      /face|portrait|person|people|bawar|huner|\.glb$/i.test(f),
    );
    expect(people, `public/ carries ${people.join(', ')}`).toEqual([]);
  });

  it('names the two doors by their job, not by anybody', () => {
    // A real person's name baked into a committed picture is the same
    // problem as a face: a permanent public URL carrying it.
    const plates = ENTRANCE.match(/'(RESEARCHER|SUPERVISOR)'/g) ?? [];
    expect(plates.length).toBe(2);
    expect(ENTRANCE).not.toMatch(/Huner/i);
  });
});

describe('the pictures above the doors', () => {
  /**
   * The frames are rendered empty and the pictures are laid into them by
   * the app, from a copy held on the device. These are the numbers that
   * have to agree for a picture to land inside its frame rather than beside
   * it, and they live in two files in two languages, so a test reads one
   * and checks the other.
   */
  it('hang where the room puts the frames', () => {
    // _frame(..., zc + PH / 2 + FH / 2 + 0.95, FW, FH, ..., D / 2 - 0.44)
    const dh = num('DH');
    const ph = num('PH');
    const fw = num('FW');
    const fh = num('FH');
    const d = num('D');
    const z = dh + 1.25 + ph / 2 + fh / 2 + 0.95;

    expect(HALL_FRAME.w).toBeCloseTo(fw, 2);
    expect(HALL_FRAME.h).toBeCloseTo(fh, 2);
    expect(HALL_FRAME.z).toBeCloseTo(z, 1);
    expect(HALL_FRAME.y).toBeCloseTo(d / 2 - 0.44, 2);

    // And above the door rather than across it.
    expect(HALL_FRAME.z - HALL_FRAME.h / 2).toBeGreaterThan(dh);
    // With the ceiling clear of it.
    expect(HALL_FRAME.z + HALL_FRAME.h / 2).toBeLessThan(num('HH'));
  });

  it('are hung on the wall, not pasted over the glass', () => {
    // onWall projects a point in the room onto the cube's front face, which
    // is what makes a picture turn and foreshorten with the wall it is on.
    // Dead ahead it lands in the middle; to the left it lands left.
    const half = 500;
    const mid = onWall(0, HALL_EYE.z, half);
    expect(mid.x).toBeCloseTo(0, 6);
    expect(mid.y).toBeCloseTo(0, 6);

    const left = onWall(-9.2, HALL_FRAME.z, half);
    const right = onWall(9.2, HALL_FRAME.z, half);
    expect(left.x).toBeLessThan(0);
    expect(right.x).toBeGreaterThan(0);
    expect(left.x).toBeCloseTo(-right.x, 6);
    // Above the horizon is up the screen, which is negative in CSS.
    expect(left.y).toBeLessThan(0);
    // Both the same size, and a sane fraction of the face they sit on.
    expect(left.w).toBeCloseTo(right.w, 6);
    expect(left.w).toBeGreaterThan(half * 0.1);
    expect(left.w).toBeLessThan(half * 0.9);
  });

  it('are not in this repository, and cannot get into it', () => {
    // The whole point: the frames are empty in the render, and the only
    // copy of a picture is on the device of whoever chose it. This site is
    // published, so a face rendered into those six pictures would be a
    // permanent public address carrying it.
    const store = readFileSync('src/core/portraits.ts', 'utf8');
    expect(store).toMatch(/db\.portraits/);
    // Not in a backup either: the backup names every table it takes.
    const backup = readFileSync('src/core/backup.ts', 'utf8');
    expect(backup).not.toMatch(/portraits/);
  });
});
