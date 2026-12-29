"""Laboratory furniture that follows a curve.

kit.py builds a straight bench, because the working labs are rectangles. The
campus wings are drums, so the bench has to bend round the wall and the
instruments have to face the middle. Everything here is in polar coordinates
for that reason: an angle and a radius, not an x and a y.
"""
import math
import random

import kit
import lib
import style as ST

BH = 0.90      # worktop height
BD = 0.72      # bench depth


def at(r, a, inset=0.0):
    """A point on the drum: angle a, that far in from the wall."""
    rr = r - inset
    return rr * math.cos(a), rr * math.sin(a)


def facing_in(a):
    """The rotation that turns a thing on the wall to face the middle."""
    return a + math.pi / 2


def run(p, r, a0, a1, h=BH, depth=BD, cupboards=True, inset=0.0):
    """A curved bench against the drum wall."""
    rr = r - inset
    ST.arc('bench-case', rr - depth, a0, a1, 0.12, h - 0.045, p['case'],
           thick=depth - 0.06, bevel=0.006)
    ST.arc('bench-plinth', rr - depth, a0, a1, 0.0, 0.12, p['dark'],
           thick=depth - 0.16, bevel=0.0)
    ST.arc('bench-top', rr - depth, a0, a1, h - 0.045, h, p['top'],
           thick=depth, bevel=0.008)
    if cupboards:
        span = a1 - a0
        n = max(2, int(abs(span) / math.tau * 26))
        for i in range(1, n):
            a = a0 + span * i / n
            x, y = at(rr - depth / 2, a)
            lib.box('bench-joint', x, y, (h - 0.045) / 2 + 0.06, depth - 0.08, 0.012,
                    h - 0.20, p['dark'], rz=a, bevel=0.0)
            lib.cyl('handle', 0.008, 0.16, (x + (depth / 2 - 0.02) * math.cos(a),
                                            y + (depth / 2 - 0.02) * math.sin(a), h - 0.24),
                    p['steel'], verts_n=8)


def overhead(p, r, a0, a1, z=1.52, h=0.68, depth=0.34, inset=0.0):
    """Wall cupboards above the bench, with a light under them."""
    rr = r - inset
    ST.arc('oh', rr - depth, a0, a1, z, z + h, p['case'], thick=depth, bevel=0.006)
    ST.arc('oh-light', rr - depth * 0.5, a0, a1, z - 0.035, z - 0.012,
           lib.glow('underlight', (0.98, 0.99, 1.0), 6.5), thick=0.09, bevel=0.0)


def island(p, cx, cy, rad=1.45, h=BH, spine=True, seed=5):
    """A round island bench, for a drum that wants a middle.

    The first version was a solid cylinder with a pale top, and at any size
    over about a metre it stopped reading as furniture and started reading
    as a reception desk. What makes an island an island is that you can see
    under it and there is something standing ON it.
    """
    rng = random.Random(seed)
    lib.cyl('isl-plinth', rad - 0.30, 0.10, (cx, cy, 0.05), p['dark'], verts_n=40)
    lib.cyl('isl-under', rad - 0.22, 0.035, (cx, cy, 0.34), p['case'], verts_n=44)
    lib.cyl('isl-case', rad - 0.10, h - 0.52, (cx, cy, 0.42 + (h - 0.52) / 2),
            p['case'], verts_n=48)
    lib.cyl('isl-top', rad, 0.048, (cx, cy, h - 0.024), p['top'], verts_n=64)
    lib.ring('isl-edge', 64, rad - 0.014, rad + 0.006, h - 0.048, h, p['steel'])

    # drawer lines, so the carcass is not one blank sweep
    for i in range(8):
        a = math.tau * i / 8
        lib.box('isl-seam', cx + (rad - 0.10) * math.cos(a), cy + (rad - 0.10) * math.sin(a),
                0.42 + (h - 0.52) / 2, 0.016, 0.014, h - 0.56, p['dark'], rz=a, bevel=0.0)
    for z in (0.56, 0.72):
        lib.ring('isl-line', 48, rad - 0.115, rad - 0.095, z, z + 0.012, p['dark'])

    # things stored under it
    for i in range(7):
        a = math.tau * i / 7 + 0.4
        x, y = cx + (rad - 0.62) * math.cos(a), cy + (rad - 0.62) * math.sin(a)
        hgt = rng.uniform(0.14, 0.22)
        lib.cyl('isl-store', rng.uniform(0.055, 0.085), hgt, (x, y, 0.375 + hgt / 2),
                p['amber'] if rng.random() < 0.5 else p['glass'], verts_n=14)

    if spine:
        # A raised rack down the middle: shelf, bottles, a service rail. This
        # is what stops a big top from being a blank table.
        sh = h + 0.42
        for t in (-1, 1):
            lib.box('isl-post', cx + t * (rad - 0.52), cy, (h + sh) / 2 - 0.02,
                    0.055, 0.055, sh - h + 0.30, p['steel'], bevel=0.004)
        lib.box('isl-shelf', cx, cy, sh, 0.34, 2 * (rad - 0.50), 0.035, p['accent'], bevel=0.006)
        lib.box('isl-rail', cx, cy, sh + 0.30, 0.040, 2 * (rad - 0.50), 0.040, p['steel'], bevel=0.004)
        lib.box('isl-strip', cx, cy, sh - 0.055, 0.12, 2 * (rad - 0.62), 0.022,
                lib.glow('isl-lit', (1.0, 0.95, 0.88), 3.2), bevel=0.0)
        n = int((rad - 0.50) * 2 / 0.17)
        for i in range(n):
            ox = -(rad - 0.56) + (i + 0.5) * 2 * (rad - 0.56) / n
            if rng.random() < 0.25:
                continue
            hgt = rng.uniform(0.13, 0.23)
            lib.cyl('isl-bottle', rng.uniform(0.034, 0.050), hgt,
                    (cx + ox, cy + rng.uniform(-0.06, 0.06), sh + 0.035 + hgt / 2),
                    p['amber'] if rng.random() < 0.5 else p['glass'], verts_n=14)


def services(p, r, a0, a1, z=1.30, inset=0.0):
    """The reagent shelf and the service spine every bench run has."""
    rr = r - inset
    ST.arc('shelf', rr - 0.30, a0, a1, z, z + 0.03, p['steel'], thick=0.28, bevel=0.004)
    ST.arc('spine', rr - 0.06, a0, a1, z + 0.30, z + 0.40, p['steel'], thick=0.10, bevel=0.01)
    span = a1 - a0
    for i in range(max(2, int(abs(span) / math.tau * 16))):
        a = a0 + span * (i + 0.5) / max(2, int(abs(span) / math.tau * 16))
        x, y = at(rr - 0.08, a)
        lib.cyl('tap', 0.012, 0.22, (x, y, z + 0.52), p['steel'], verts_n=10)


def chamber_bank(p, r, a0, a1, n=4, w=0.95, h=2.00, depth=0.78, lit=(0.35, 0.85, 0.45)):
    """A run of upright chambers or cold stores, doors facing the middle.

    One is a cabinet. Four in a row, each with its own glowing set-point and
    a glass door, is what a stability suite actually looks like, and it is
    the single most recognisable thing in this building.
    """
    span = a1 - a0
    glassdoor = lib.glazing('chamber-glass', (0.70, 0.78, 0.80), 0.04)
    # Tone mapping washes a bright colour towards white, so start deeper.
    deep = tuple(c ** 2.2 for c in lit)
    for i in range(n):
        a = a0 + span * (i + 0.5) / n
        # Built as an open carcass, so the shelves show through the door.
        mid = r - depth / 2 - 0.08
        x, y = at(mid, a)
        bx, by = at(r - 0.10, a)
        lib.box('chamber', bx, by, h / 2, 0.04, w, h, p['inst'], rz=a, bevel=0.0)
        for s in (-1, 1):
            t = s * (w / 2 - 0.02)
            lib.box('chamber', x - t * math.sin(a), y + t * math.cos(a), h / 2,
                    depth, 0.04, h, p['inst'], rz=a, bevel=0.006)
        lib.box('chamber', x, y, 0.09, depth, w, 0.18, p['inst'], rz=a, bevel=0.006)
        lib.box('chamber', x, y, h - 0.14, depth, w, 0.28, p['inst'], rz=a, bevel=0.006)
        # The front is the side nearest the middle of the room.
        front = r - 0.08 - depth
        dx, dy = at(front - 0.005, a)
        lo, hi = 0.18, h - 0.28
        lib.box('chamber-door', dx, dy, (lo + hi) / 2, 0.012, w - 0.12, hi - lo,
                glassdoor, rz=a, bevel=0.0)
        for s in (-1, 1):
            t = s * (w / 2 - 0.045)
            lib.box('chamber-frame', dx - t * math.sin(a), dy + t * math.cos(a),
                    (lo + hi) / 2, 0.04, 0.05, hi - lo, p['steel'], rz=a, bevel=0.004)
        lib.box('chamber-panel', dx, dy, h - 0.14, 0.03, w - 0.26, 0.20,
                p['dark'], rz=a, bevel=0.006)
        sx, sy = at(front - 0.025, a)
        lib.box('chamber-set', sx, sy, h - 0.14, 0.015, w - 0.42, 0.075,
                lib.glow('setpoint', deep, 1.5), rz=a, bevel=0.0)
        # A strip in the roof of the cabinet, so the samples are lit in the
        # colour of the condition they are standing in.
        lx, ly = at(front + 0.10, a)
        lib.box('chamber-lamp', lx, ly, hi - 0.015, 0.05, w - 0.16, 0.02,
                lib.glow('chamberlamp', deep, 7.0), rz=a, bevel=0.0)
        # Shelves of samples behind the glass.
        for k in range(4):
            sx, sy = at(r - depth / 2 - 0.10, a)
            lib.box('shelf', sx, sy, 0.45 + k * 0.38, depth - 0.22, w - 0.18, 0.02,
                    p['steel'], rz=a, bevel=0.0)
            for j in range(5):
                t = -(w - 0.30) / 2 + (w - 0.30) * (j + 0.5) / 5
                vx = sx - t * math.sin(a) + 0.06 * math.cos(a)
                vy = sy + t * math.cos(a) + 0.06 * math.sin(a)
                lib.cyl('vial', 0.021, 0.085, (vx, vy, 0.50 + k * 0.38),
                        p['amber'] if (i + j) % 3 else p['glass'], verts_n=12)


def instrument_at(fn, p, r, a, inset, **kw):
    """Put a kit instrument on a curved bench, turned to face the middle."""
    x, y = at(r, a, inset)
    return fn(p, x, y, rz=facing_in(a), **kw)


def stools(p, r, a0, a1, n=3, inset=1.30):
    span = a1 - a0
    for i in range(n):
        a = a0 + span * (i + 0.5) / n
        x, y = at(r, a, inset)
        kit.stool(p, x, y, rz=facing_in(a))


def fume_bay(p, r, a, w=1.55, depth=0.85, h=2.25):
    """A fume hood set into the drum wall."""
    x, y = at(r, a, depth / 2 + 0.05)
    lib.box('fh-case', x, y, h / 2, depth, w, h, p['case'], rz=a, bevel=0.01)
    fx, fy = at(r, a, 0.10)
    lib.box('fh-sash', fx, fy, 1.52, 0.05, w - 0.16, 0.86,
            lib.glazing('sash', (0.80, 0.88, 0.90), 0.02), rz=a, bevel=0.0)
    lib.box('fh-top', fx, fy, 1.52, 0.06, w - 0.12, 0.90, p['steel'], rz=a, bevel=0.006)
    lib.box('fh-light', x, y, h - 0.30, depth - 0.16, w - 0.20, 0.03,
            lib.glow('fh-lit', (0.98, 0.99, 1.0), 7.0), rz=a, bevel=0.0)
    lib.box('fh-deck', x, y, 0.90, depth - 0.06, w - 0.06, 0.05, p['top'], rz=a, bevel=0.008)


# --------------------------------------------------------------------------
# density
# --------------------------------------------------------------------------
#
# Coverage says every sector of the drum has something in it. It does not say
# the room looks worked in, and the first full renders proved the difference:
# a bench run thirteen metres long with four instruments on it reads as a
# showroom, and a three-metre blank island reads as a reception desk. These
# two put the rest of a working laboratory back.


def dress(p, r, a0, a1, seed=1, every=0.16):
    """Scatter the things that live on a bench along an arc of it.

    Bottles, racks, beakers, a notebook, a box of tips. Nothing here is an
    instrument; it is the stuff around the instruments, which is most of what
    you actually see when you stand in a laboratory.
    """
    rng = random.Random(seed)
    span = a1 - a0
    n = max(3, int(abs(span) * r / every / 6))
    for i in range(n):
        a = a0 + span * (i + 0.5) / n + rng.uniform(-0.012, 0.012)
        inset = BD + rng.uniform(-0.10, 0.26)
        x, y = at(r, a, inset)
        rz = facing_in(a) + rng.uniform(-0.35, 0.35)
        pick = rng.random()
        if pick < 0.20:
            kit.reagents(p, x, y, rz=rz, n=rng.randint(3, 5), amber=rng.random() < 0.6)
        elif pick < 0.38:
            kit.glassware(p, x, y, rz=rz, n=rng.randint(3, 6))
        elif pick < 0.48:
            kit.pipette_stand(p, x, y, rz=rz)
        elif pick < 0.62:
            _tube_rack(p, x, y, rz, rng)
        elif pick < 0.74:
            _tip_box(p, x, y, rz, rng)
        elif pick < 0.86:
            _notebook(p, x, y, rz, rng)
        else:
            _carboy(p, x, y, rz, rng)


def _tube_rack(p, x, y, rz, rng):
    cols, rows = rng.randint(5, 8), 2
    w, d = cols * 0.034, rows * 0.034
    lib.box('rack', x, y, BH + 0.022, d + 0.03, w + 0.03, 0.045, p['case'], rz=rz, bevel=0.004)
    for i in range(cols):
        for j in range(rows):
            if rng.random() < 0.22:
                continue
            ox = -w / 2 + 0.017 + i * 0.034
            oy = -d / 2 + 0.017 + j * 0.034
            tx = x - ox * math.sin(rz) + oy * math.cos(rz)
            ty = y + ox * math.cos(rz) + oy * math.sin(rz)
            lib.cyl('tube', 0.0115, 0.072, (tx, ty, BH + 0.072), p['glass'], verts_n=10)
            lib.cyl('tube-fill', 0.0095, 0.030, (tx, ty, BH + 0.058),
                    p['liquid'] if rng.random() < 0.7 else p['amber'], verts_n=10)


def _tip_box(p, x, y, rz, rng):
    lib.box('tipbox', x, y, BH + 0.036, 0.115, 0.095, 0.072,
            p['case'] if rng.random() < 0.5 else p['cobalt'], rz=rz, bevel=0.006)
    lib.box('tipbox-lid', x, y, BH + 0.076, 0.118, 0.098, 0.012, p['dark'], rz=rz, bevel=0.004)


def _notebook(p, x, y, rz, rng):
    lib.box('notebook', x, y, BH + 0.011, 0.21, 0.165, 0.022, p['paper'], rz=rz, bevel=0.003)
    lib.box('notebook-spine', x - 0.085 * math.sin(rz), y + 0.085 * math.cos(rz),
            BH + 0.013, 0.21, 0.016, 0.026, p['dark'], rz=rz, bevel=0.002)
    if rng.random() < 0.5:
        lib.cyl('pen', 0.005, 0.135, (x + 0.05 * math.cos(rz), y + 0.05 * math.sin(rz),
                                      BH + 0.027), p['dark'], verts_n=8)


def _carboy(p, x, y, rz, rng):
    hgt = rng.uniform(0.21, 0.30)
    lib.cyl('carboy', 0.082, hgt, (x, y, BH + hgt / 2), p['glass'], verts_n=22)
    lib.cyl('carboy-fill', 0.074, hgt * rng.uniform(0.35, 0.75),
            (x, y, BH + hgt * rng.uniform(0.18, 0.38)), p['liquid'], verts_n=20)
    lib.cyl('carboy-cap', 0.030, 0.035, (x, y, BH + hgt + 0.016), p['cobalt'], verts_n=14)
    lib.box('carboy-label', x, y - 0.084, BH + hgt * 0.55, 0.070, 0.004, 0.055,
            p['paper'], rz=rz, bevel=0.0)


def shelf_run(p, r, a0, a1, z=1.58, rows=2, gap=0.40, seed=2, d=0.30):
    """Open shelves above a bench, with bottles on them.

    The drums are four metres high and everything in them stood at waist
    level, so the whole upper half of every view was bare wall. Shelving is
    what a laboratory actually puts there.
    """
    rng = random.Random(seed)
    span = a1 - a0
    for row in range(rows):
        zz = z + row * gap
        ring_r = r - d / 2 - 0.05
        lib.ring(f'shelf-{row}', 64, ring_r - d / 2, ring_r + d / 2, zz, zz + 0.030,
                 p['accent'], rot=0.0)
        n = max(4, int(abs(span) * r / 0.30))
        for i in range(n):
            if rng.random() < 0.30:
                continue
            a = a0 + span * (i + 0.5) / n
            x, y = at(r, a, d / 2 + 0.05)
            hgt = rng.uniform(0.14, 0.26)
            mat = p['amber'] if rng.random() < 0.45 else p['glass']
            lib.cyl('shelf-bottle', rng.uniform(0.035, 0.055), hgt,
                    (x, y, zz + 0.030 + hgt / 2), mat, verts_n=14)
            lib.cyl('shelf-cap', 0.022, 0.022, (x, y, zz + 0.030 + hgt + 0.010),
                    p['dark'], verts_n=10)
