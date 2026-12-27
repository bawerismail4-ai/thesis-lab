"""Laboratory furniture that follows a curve.

kit.py builds a straight bench, because the working labs are rectangles. The
campus wings are drums, so the bench has to bend round the wall and the
instruments have to face the middle. Everything here is in polar coordinates
for that reason: an angle and a radius, not an x and a y.
"""
import math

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


def island(p, cx, cy, rad=1.45, h=BH):
    """A round island bench, for a drum that wants a middle."""
    lib.cyl('isl-plinth', rad - 0.16, 0.12, (cx, cy, 0.06), p['dark'], verts_n=48)
    lib.cyl('isl-case', rad - 0.06, h - 0.165, (cx, cy, 0.12 + (h - 0.165) / 2),
            p['case'], verts_n=48)
    lib.cyl('isl-top', rad, 0.045, (cx, cy, h - 0.022), p['top'], verts_n=64)
    lib.ring('isl-edge', 64, rad - 0.012, rad + 0.004, h - 0.045, h, p['steel'])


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
    for i in range(n):
        a = a0 + span * (i + 0.5) / n
        x, y = at(r - depth / 2 - 0.08, a)
        lib.box('chamber', x, y, h / 2, depth, w, h, p['inst'], rz=a, bevel=0.012)
        dx, dy = at(r - 0.10, a)
        lib.box('chamber-door', dx, dy, h / 2 + 0.06, 0.05, w - 0.12, h - 0.46,
                glassdoor, rz=a, bevel=0.0)
        lib.box('chamber-frame', dx, dy, h / 2 + 0.06, 0.055, w - 0.09, h - 0.42,
                p['steel'], rz=a, bevel=0.006)
        # The set-point panel: the thing you read from across the room.
        lib.box('chamber-panel', dx, dy, h - 0.14, 0.04, w - 0.26, 0.20,
                p['dark'], rz=a, bevel=0.006)
        lib.box('chamber-set', dx, dy, h - 0.14, 0.015, w - 0.42, 0.075,
                lib.glow('setpoint', lit, 2.4), rz=a, bevel=0.0)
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
