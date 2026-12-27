"""Four ways in. The picture behind the passcode, before anything is unlocked.

This is the one screen both of you see every single time, so it has to carry
the project without saying anything a passer-by could read. No name, no title,
no institution - only the work.

Portrait, because that is how a phone is held.
"""
import json
import math
import os
import random

import bpy

import kit
import lib
import room

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MOL = json.load(open(os.path.join(HERE, 'molecule.json')))

# Element colours, the convention every chemist already reads without a key.
ELEM = {
    'C': ((0.09, 0.09, 0.10), 0.42),
    'N': ((0.10, 0.22, 0.52), 0.35),
    'O': ((0.55, 0.09, 0.07), 0.35),
    'S': ((0.66, 0.52, 0.07), 0.38),
}


def _mol_materials():
    out = {}
    for e, (c, r) in ELEM.items():
        out[e] = lib.matte(f'el-{e}', c, r)
    out['bond'] = lib.metal('bond', (0.72, 0.60, 0.36), 0.22)
    return out


def _molecule(scale=1.0, z=0.0, drug_only=False):
    """The structural formula as a physical object: ball and stick, laid out
    exactly as a chemist draws it, then given thickness and weight.

    Built standing up, in the x-z plane. A structural formula is drawn flat,
    and the obvious thing is to lay it flat - at which point a camera at eye
    height photographs its edge and the picture is a line. It hangs like a
    wall chart instead.
    """
    m = _mol_materials()
    atoms, bonds = MOL['atoms'], MOL['bonds']
    # Both ions are shown, and the gap between them is the point: the
    # succinate is not bonded to anything. The amine takes a proton, the
    # succinate carries the matching charge, and the two drift apart. A
    # picture of this salt that joins them up would be wrong.
    keep = {k: a for k, a in atoms.items()
            if not (drug_only and k.startswith('Sc'))}
    # Centre it. The formula is drawn around no particular origin - the drug
    # alone spans 7.0 by 8.5 bond lengths about (0.88, -3.25) - so a camera
    # aimed at (0, 0) frames mostly empty air and crops the molecule.
    cx = (min(a['p'][0] for a in keep.values()) + max(a['p'][0] for a in keep.values())) / 2
    cy = (min(a['p'][1] for a in keep.values()) + max(a['p'][1] for a in keep.values())) / 2
    keep = {k: {**a, 'p': [a['p'][0] - cx, a['p'][1] - cy]} for k, a in keep.items()}
    for k, a in keep.items():
        x, zz = a['p'][0] * scale, z + a['p'][1] * scale
        r = 0.115 * scale * (1.25 if a['e'] == 'S' else 1.0)
        lib.ball(f'at-{k}', r, (x, 0.0, zz), m.get(a['e'], m['C']), 3)
    for b in bonds:
        a0, a1 = b[0], b[1]
        if a0 not in keep or a1 not in keep:
            continue
        order = b[2] if len(b) > 2 else 1
        x0, z0 = keep[a0]['p'][0] * scale, z + keep[a0]['p'][1] * scale
        x1, z1 = keep[a1]['p'][0] * scale, z + keep[a1]['p'][1] * scale
        dx, dz = x1 - x0, z1 - z0
        ln = math.hypot(dx, dz)
        offs = (0.0,) if order == 1 else (-0.055 * scale, 0.055 * scale)
        for o in offs:
            ox, oz = -dz / ln * o, dx / ln * o
            ob = lib.cyl(f'bd-{a0}{a1}{o}', 0.034 * scale, ln,
                         (x0 + dx / 2 + ox, 0.0, z0 + dz / 2 + oz), m['bond'], 16)
            ob.rotation_euler = (0, math.atan2(dx, dz), 0)


# ------------------------------------------------------------------ option 1

def sculpture():
    """The molecule itself, hung in the dark and lit like an exhibit.

    The structural formula is the one image that is unambiguously this thesis
    and nobody else's, and it needs no caption to a pharmacist.
    """
    lib.night(0.010)
    p = kit.palette()
    lib.box('plinth', 0, 0, -0.06, 20, 20, 0.12,
            lib.matte('plinth', (0.055, 0.058, 0.065), 0.26))
    _molecule(scale=0.50, z=1.95)
    # A cold wash from behind and above, a warm key from the front left, a
    # rim from the right. Nothing lights the far wall, so it falls away.
    # Above the top of frame: at 8.2 m with a 40 mm lens the frame reaches
    # z = 5.65, and a 4.3 m fitting sat across the picture as a white bar.
    lib.trough('back', (-3.2, 2.2), (3.2, 2.2), 0.8, 6.9, 30.0, (0.72, 0.82, 1.0))
    lib.trough('key', (-3.2, -3.0), (-1.8, -3.0), 0.55, 0.9, 26.0, (1.0, 0.87, 0.64))
    lib.trough('rim', (2.9, -2.2), (2.9, 0.6), 0.36, 2.6, 18.0, (0.84, 0.91, 1.0))
    # 3.5 x 4.25 m of molecule. In portrait the horizontal field is the tight
    # one: at 40 mm its half-angle is 14.2 degrees, so it needs about 7 m.
    # 8.2 m leaves air around it, slightly off-axis so it keeps its depth.
    lib.camera((1.30, -8.20, 2.25), (0.0, 0.0, 1.95), lens=40.0)


# ------------------------------------------------------------------ option 2

def threshold():
    """The lab seen from the dark, through its own door.

    You are outside it, it is lit and waiting, and unlocking is walking in.
    Uses the real preformulation room, so the door leads somewhere true.
    """
    import rooms.preformulation as pre
    lib.night(0.006)
    p = kit.palette()
    pre.build(p)
    # A dark lobby in front of the south wall, and a gap where the door was.
    d = pre.D / 2
    lib.box('lobby-f', 0, -d - 4.2, 1.5, 12, 0.2, 3.0, p['wall'])
    lib.box('lobby-l', -5.0, -d - 2.1, 1.5, 0.2, 4.2, 3.0, p['wall'])
    lib.box('lobby-r', 5.0, -d - 2.1, 1.5, 0.2, 4.2, 3.0, p['wall'])
    lib.box('lobby-c', 0, -d - 2.1, 3.05, 12, 4.4, 0.2, p['ceil'])
    lib.box('lobby-fl', 0, -d - 2.1, -0.06, 12, 4.4, 0.12, p['floor'])
    lib.trough('lobby-lx', (-1.0, -d - 3.4), (1.0, -d - 3.4), 0.22, 2.95, 1.6)
    lib.camera((-2.60, -d - 3.30, 1.60), (-2.60, 1.2, 1.35), lens=30.0)


# ------------------------------------------------------------------ option 3

def campus():
    """The campus from above at night, where the formula can actually be read.

    Tried first from the ground, three times. It never worked, and the reason
    is not framing: a plan shaped like a structural formula is a plan, and
    from eye level you see a few towers and no molecule at all. Far enough
    back for all 183 by 221 m to fit, every window is one pixel and the whole
    thing goes black. The shape only exists from above.

    So: looking down, lit from within, the indole ring and both arms legible
    as light. The succinate sits apart across the water, unbonded, which is
    the one thing about this salt a pharmacist would want the picture to say.
    """
    lib.night(0.020)
    stone = lib.matte('stone', (0.30, 0.305, 0.315), 0.52)
    roof = lib.matte('roof', (0.20, 0.205, 0.215), 0.60)
    # Bright, because at this distance a window is a pixel or two and has to
    # carry on its own. 2.4 was a window seen from inside the room.
    warm = lib.glow('win', (1.0, 0.88, 0.70), 34.0)
    cool = lib.glow('winc', (0.78, 0.87, 1.0), 28.0)
    path = lib.glow('path', (0.92, 0.95, 1.0), 5.0)
    lib.box('ground', 22.9, -84.5, -0.3, 900, 900, 0.6,
            lib.matte('ground', (0.040, 0.044, 0.050), 0.40))
    random.seed(11)
    atoms = MOL['atoms']
    for k, a in atoms.items():
        if k.startswith('H'):
            continue
        x, y = a['p'][0] * 26.0, a['p'][1] * 26.0
        f, r, s_ = a.get('f', 5), a.get('r', 9.0), a.get('s', 6)
        s_ = s_ or 32
        h = f * lib.FLOOR
        ob = lib.ring(f'm-{k}', s_, 0, r, 0, h, stone, math.pi / s_, 0.05)
        ob.location = (x, y, 0)
        cap = lib.ring(f'rf-{k}', s_, 0, r + 0.5, h, h + 0.5, roof, math.pi / s_, 0.05)
        cap.location = (x, y, 0)
        inr = r * math.cos(math.pi / s_)
        face = 2 * r * math.sin(math.pi / s_)
        for lv in range(f):
            z = lv * lib.FLOOR + lib.FLOOR * 0.55
            for i in range(s_ if s_ < 33 else 12):
                if random.random() < 0.22:
                    continue
                n = s_ if s_ < 33 else 12
                ang = math.pi / n + 2 * math.pi * (i + 0.5) / n
                lib.box(f'w-{k}{lv}{i}', x + (inr - 0.07) * math.cos(ang),
                        y + (inr - 0.07) * math.sin(ang), z,
                        face * 0.66 if s_ < 33 else r * 0.5, 0.12, lib.FLOOR * 0.42,
                        warm if random.random() < 0.62 else cool, ang + math.pi / 2)
        # A lit roof edge, which is what actually draws the shape from here.
        lib.ring(f'rl-{k}', s_, r - 0.9, r - 0.3, h + 0.5, h + 0.62, path,
                 math.pi / s_, 0.02).location = (x, y, 0)
    # The bonds, as lit links on the ground: the lines of the formula.
    for b in MOL['bonds']:
        a0, a1 = atoms.get(b[0]), atoms.get(b[1])
        if not a0 or not a1:
            continue
        x0, y0 = a0['p'][0] * 26.0, a0['p'][1] * 26.0
        x1, y1 = a1['p'][0] * 26.0, a1['p'][1] * 26.0
        dx, dy = x1 - x0, y1 - y0
        ln = math.hypot(dx, dy)
        lib.box(f'ln-{b[0]}{b[1]}', x0 + dx / 2, y0 + dy / 2, 0.35,
                ln * 0.74, 2.2, 0.12, path, math.atan2(dy, dx))
    # Straight down and a little south, so the plan reads as a plan but the
    # towers still have a side to them.
    lib.camera((22.9, -214.0, 395.0), (22.9, -84.5, 12.0), lens=34.0)


# ------------------------------------------------------------------ option 4

def ladder():
    """The gellan ladder, backlit: ten vials from 0.1 to 1.0 % w/v.

    This replaced a bench still life that was tried three times and never
    earned its place - from any angle a worktop is a slab and a beaker on it
    is a lid. The ladder is the opposite problem: it is the one image that is
    specifically this thesis and nobody else's, it has a built-in rhythm, and
    gel lit from behind is genuinely beautiful rather than merely tidy.

    Left to right the polymer goes up, so the vials go from water-clear to
    standing gel. Backlighting is what shows it: transmitted light is what
    the eye reads turbidity and body by, which is also why the real test is
    scored against a lit background.
    """
    lib.night(0.004)
    p = kit.palette()
    lib.box('floor', 0, 0, -0.06, 12, 12, 0.12, p['floor'])
    kit.bench(p, 0, 0.62, 3.2, back=False, drawers=False)
    # The lit background the vials are read against.
    lib.box('scrim', 0, 0.90, 1.02, 0.62, 0.02, 0.30,
            lib.glow('scrim', (0.86, 0.92, 1.0), 2.6))
    lib.box('scrim-f', 0, 0.94, 1.04, 0.80, 0.05, 0.46, p['dark'])
    # Pitch 32 mm: the spacing of a real rack, and close enough that the ten
    # read as one series. At 138 mm apart - which is what dividing a 1.24 m
    # bench by ten gives - a 40 mm lens sees two vials and a lot of worktop.
    n, pitch = 10, 0.032
    for i in range(n):
        x = (i - (n - 1) / 2) * pitch
        frac = i / (n - 1)
        # Clear at 0.1 %, dense and slightly straw-coloured at 1.0 %.
        # The whole point of the picture is that the ten are not the same, so
        # the gradient has to be legible at a glance: water-clear and barely
        # tinted at one end, turbid and straw-coloured at the other.
        gel = lib.glazing(f'gel{i}',
                          (0.97 - 0.33 * frac, 0.98 - 0.22 * frac, 0.95 - 0.55 * frac),
                          0.01 + 0.30 * frac)
        lib.cyl(f'v{i}', 0.0135, 0.092, (x, 0.74, kit.BENCH_H + 0.046), p['glass'], 22)
        # The meniscus climbs as the polymer goes in; so does the body.
        lib.cyl(f'g{i}', 0.0122, 0.052 + 0.018 * frac,
                (x, 0.74, kit.BENCH_H + 0.006 + (0.052 + 0.018 * frac) / 2), gel, 22)
        lib.cyl(f'c{i}', 0.0144, 0.012, (x, 0.74, kit.BENCH_H + 0.098),
                p['cobalt'] if i % 2 else p['red'], 20)
    # A low raking light so the glass has an edge, and nothing else.
    lib.trough('rake', (-0.34, 0.50), (0.34, 0.50), 0.07, 1.22, 1.1)
    # 0.29 m of vials; a 40 mm lens in portrait covers 0.43 m at 0.86 m.
    lib.camera((0.0, -0.12, 1.012), (0.0, 0.74, 0.952), lens=40.0)


OPTIONS = {'sculpture': sculpture, 'threshold': threshold,
           'campus': campus, 'ladder': ladder}
