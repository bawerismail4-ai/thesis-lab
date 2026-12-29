import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { LAB_ROOMS, aimAt, labRoom, wingOf } from '../src/lab/rooms';

/**
 * The rooms you can stand in.
 *
 * Two files describe each room: the Blender module that built it and the
 * registry the app reads. If they disagree about where you are standing,
 * every hotspot in the room is wrong by the same amount and the pictures
 * still look perfectly fine - which is exactly the kind of fault that gets
 * shipped. So the first test here reads the Python and compares.
 */

const py = (f: string) => readFileSync(`render/wings/${f}.py`, 'utf8');

/** A `(x, y, z)` tuple out of the Python, by the name in front of it. */
function tuple(src: string, key: string): number[] {
  const m = src.match(new RegExp(`'${key}':\\s*\\(([^)]*)\\)`));
  if (!m) throw new Error(`no ${key} in that module`);
  return m[1].split(',').map((n: string) => Number(n.trim()));
}

describe('a room and the module that built it', () => {
  it('stands you where the camera stood', () => {
    // Preformulation's two rooms each have one camera.
    const bench = labRoom('preform-bench')!;
    const cam = tuple(py('preform'), 'loc');
    expect(bench.eye[0]).toBeCloseTo(cam[0], 2);
    expect(bench.eye[1]).toBeCloseTo(cam[1], 2);

    const inst = labRoom('preform-instruments')!;
    const cam2 = tuple(py('preform_b'), 'loc');
    expect(inst.eye[0]).toBeCloseTo(cam2[0], 2);
    expect(inst.eye[1]).toBeCloseTo(cam2[1], 2);
  });

  it('stands you at the pavilion eye points, which are named in the Python', () => {
    const src = py('pavilion');
    for (const [room, key] of [
      ['pavilion-library', 'library'],
      ['pavilion-supervision', 'supervision'],
    ] as const) {
      const m = src.match(new RegExp(`'${key}':\\s*\\(([^)]*)\\)`));
      expect(m, `${key} is not an eye point in pavilion.py any more`).toBeTruthy();
      const at = m![1].split(',').map((n: string) => Number(n.trim()));
      const r = labRoom(room)!;
      expect(r.eye[0]).toBeCloseTo(at[0], 2);
      expect(r.eye[1]).toBeCloseTo(at[1], 2);
      expect(r.eye[2]).toBeCloseTo(at[2], 2);
    }
  });

  it('stands you at every other wing\'s eye points too', () => {
    // One table, so a wing that is still being rendered cannot quietly
    // drift from the room the app already describes.
    const eyes: Record<string, [string, string]> = {
      'materials-store': ['materials', 'store'],
      'qbd-table': ['qbd', 'table'],
      'uv-bench': ['uv', 'bench'],
      'stability-chambers': ['stability', 'chambers'],
      'doe-batching': ['doe', 'batching'],
      'doe-evaluation': ['doe', 'evaluation'],
      'analysis-hplc': ['analysis', 'hplc'],
      'analysis-desk': ['analysis', 'desk'],
    };
    for (const [id, [mod, key]] of Object.entries(eyes)) {
      const at = tuple(py(mod), key);
      const r = labRoom(id)!;
      expect(r, `${id} is not in the registry`).toBeTruthy();
      expect(r.eye[0], `${id} x`).toBeCloseTo(at[0], 2);
      expect(r.eye[1], `${id} y`).toBeCloseTo(at[1], 2);
      expect(r.eye[2], `${id} z`).toBeCloseTo(at[2], 2);
    }
  });

  it('uses the same drum radius as the module', () => {
    const radii: Record<string, string> = {
      'preform-bench': 'preform',
      'preform-instruments': 'preform_b',
      'materials-store': 'materials',
      'qbd-table': 'qbd',
      'uv-bench': 'uv',
      'stability-chambers': 'stability',
      'doe-batching': 'doe',
      'doe-evaluation': 'doe',
      'analysis-hplc': 'analysis',
      'analysis-desk': 'analysis',
    };
    for (const [id, mod] of Object.entries(radii)) {
      const m = py(mod).match(/^R = ([0-9.]+)/m);
      const r = Number(m![1]);
      // Every hotspot on the wall must be inside the drum, not beyond it.
      for (const s of labRoom(id)!.spots) {
        expect(Math.hypot(s.at[0], s.at[1])).toBeLessThanOrEqual(r + 0.01);
      }
    }
  });
});

describe('where the angles come from', () => {
  it('puts straight ahead at zero, right at plus, up at plus', () => {
    const eye: [number, number, number] = [0, 0, 1.6];
    expect(aimAt(eye, [0, 5, 1.6]).yaw).toBeCloseTo(0, 6);
    expect(aimAt(eye, [5, 0, 1.6]).yaw).toBeCloseTo(90, 6);
    expect(aimAt(eye, [-5, 0, 1.6]).yaw).toBeCloseTo(-90, 6);
    expect(aimAt(eye, [0, -5, 1.6]).pitch).toBeCloseTo(0, 6);
    expect(aimAt(eye, [0, 5, 6.6]).pitch).toBeCloseTo(45, 6);
    expect(aimAt(eye, [0, 5, -3.4]).pitch).toBeCloseTo(-45, 6);
  });

  it('keeps every hotspot somewhere a person could look', () => {
    for (const room of LAB_ROOMS) {
      for (const s of room.spots) {
        const { yaw, pitch } = aimAt(room.eye, s.at);
        expect(Number.isFinite(yaw), `${room.id}/${s.id}`).toBe(true);
        expect(Math.abs(yaw)).toBeLessThanOrEqual(180);
        // The viewer clamps pitch at 42 degrees either way, so anything
        // steeper than that can never be reached and can never be touched.
        expect(Math.abs(pitch), `${room.id}/${s.id} is too steep to look at`).toBeLessThan(42);
      }
    }
  });

  it('does not stand you on top of anything', () => {
    for (const room of LAB_ROOMS) {
      for (const s of room.spots) {
        const d = Math.hypot(s.at[0] - room.eye[0], s.at[1] - room.eye[1]);
        expect(d, `${room.id}/${s.id} is in your face`).toBeGreaterThan(0.8);
      }
    }
  });
});

describe('the registry itself', () => {
  it('has no two rooms with the same id or the same pictures', () => {
    const ids = LAB_ROOMS.map((r) => r.id);
    const stems = LAB_ROOMS.map((r) => r.stem);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(stems).size).toBe(stems.length);
  });

  it('sends every hotspot somewhere in the app', () => {
    for (const room of LAB_ROOMS) {
      for (const s of room.spots) {
        expect(s.to.startsWith('#/'), `${room.id}/${s.id} -> ${s.to}`).toBe(true);
      }
    }
  });

  it('opens a screen the app actually has', () => {
    // A hotspot that points at a screen which does not exist does not fail
    // loudly: the router falls through to the dashboard, so touching the
    // rheometer quietly opened the home screen for a fortnight. The routes
    // are the `case` labels in App.tsx, so that is what this reads.
    const app = readFileSync('src/App.tsx', 'utf8');
    const routes = new Set([...app.matchAll(/^\s*case '([a-z0-9-]+)':/gm)].map((m) => m[1]));
    expect(routes.size).toBeGreaterThan(20);
    for (const room of LAB_ROOMS) {
      for (const s of room.spots) {
        const head = s.to.replace(/^#\//, '').split('/')[0];
        expect(routes.has(head), `${room.id}/${s.id} -> ${s.to} is not a screen`).toBe(true);
      }
    }
  });

  it('only opens sections that exist', () => {
    // A section is declared in whichever file of core owns it - the
    // preformulation ones in building.ts, materials in library.ts - so the
    // honest check is to read all of them rather than guess the file.
    const building = readdirSync('src/core', { withFileTypes: true })
      .filter((e: { name: string; isFile(): boolean }) => e.isFile() && e.name.endsWith('.ts'))
      .map((e) => readFileSync(`src/core/${e.name}`, 'utf8'))
      .join('\n');
    for (const room of LAB_ROOMS) {
      for (const s of room.spots) {
        const m = s.to.match(/^#\/s\/([a-z0-9-]+)$/);
        if (!m) continue;
        // Some sections are declared as `id: 'x'` and some, the built-in
        // ones, only as a name in a list, so the check is that the id is
        // written in core at all. That still catches the fault worth
        // catching: a hotspot pointing at a section that was renamed.
        expect(building.includes(`'${m[1]}'`), `${s.to} is not a section any more`).toBe(true);
      }
    }
  });

  it('never offers a way into a room that has not been rendered', () => {
    // wingOf is what draws the button through to the next room, so an
    // unfinished room must not appear in it.
    for (const room of LAB_ROOMS) {
      for (const sib of wingOf(room.id)) expect(sib.built).toBe(true);
    }
  });

  it('has a way back outside from every room', () => {
    for (const room of LAB_ROOMS) {
      expect(room.spots.some((s) => s.to === '#/outside')).toBe(true);
    }
  });

  it('is what the campus points at', () => {
    const campus = readFileSync('src/core/campusRooms.ts', 'utf8');
    const named = [...campus.matchAll(/stand: '([a-z-]+)'/g)].map((m) => m[1]);
    expect(named.length).toBeGreaterThan(0);
    for (const id of named) {
      expect(labRoom(id), `the campus walks into ${id}, which is not a room`).toBeTruthy();
    }
  });

  it('has its six pictures on disk, for every room that says it is finished', () => {
    expect(LAB_ROOMS.some((r) => r.built)).toBe(true);
    for (const room of LAB_ROOMS.filter((r) => r.built)) {
      for (const face of ['f', 'r', 'b', 'l', 'u', 'd']) {
        const path = `public/wings/${room.stem}-${face}.webp`;
        expect(existsSync(path), `${path} has not been rendered`).toBe(true);
      }
    }
  });
});
