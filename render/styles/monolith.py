"""Monolith: board-formed concrete, blackened steel, one long skylight slot.

The plainest language here, and the most expensive to build in real life.
Concrete poured against rough-sawn boards keeps the grain of the timber in
its face, so a wall that is nominally one material is never flat. Nothing
is applied: no cladding, no cover strips, no trim. What you see is the
structure, lit so that its texture does the decorating.
"""
import math

import lib
import style as ST

HEIGHT = 4.40
TITLE = 'Monolith'
EXPOSURE = 0.55
AMBIENT = 0.014


def palette(p):
    p['floor'] = lib.stone('conc-floor', (0.235, 0.235, 0.230), 0.44, bump=0.22)
    p['rug'] = lib.matte('rug-grey', (0.165, 0.168, 0.170), 0.93)
    # The board marks: a strong directional bump is the whole character.
    p['wall'] = lib.stone('conc-wall', (0.300, 0.300, 0.293), 0.62, bump=1.5)
    p['ceil'] = lib.stone('conc-ceil', (0.255, 0.255, 0.250), 0.66, bump=1.1)
    p['accent'] = lib.metal('steel-black', (0.115, 0.118, 0.125), 0.38)
    p['uph'] = lib.matte('uph-stone', (0.30, 0.295, 0.28), 0.90)
    p['seat'] = lib.matte('seat-ink', (0.095, 0.095, 0.100), 0.82)
    return p


def envelope(p, r, h):
    ST.arc('wall', r + 0.09, 0.0, math.tau, 0.0, h, p['wall'], thick=0.22, seg=150)

    # The board courses: a shallow recess every 200 mm right round, which is
    # what a board-formed wall actually looks like close up.
    # Boards are 300 mm here rather than 200. Twenty full arcs at 120
    # segments took seventeen seconds to build, against three tenths of a
    # second for every other language on the campus, and no one can count
    # courses in a photograph anyway.
    for i in range(int((h - 0.3) / 0.30)):
        z = 0.20 + i * 0.30
        ST.arc('course', r - 0.012, 0.0, math.tau, z, z + 0.014, p['ceil'],
               thick=0.030, seg=72)

    # Tie holes, in a grid, because a poured wall has them and leaving them
    # visible is the point of the finish.
    for i in range(18):
        a = math.tau * i / 18
        for z in (1.05, 2.35, 3.55):
            lib.cyl('tie', 0.021, 0.03,
                    ((r - 0.015) * math.cos(a), (r - 0.015) * math.sin(a), z),
                    p['accent'], verts_n=10).rotation_euler = (0, math.pi / 2, a)

    ST.ceiling_disc(p, r, h)
    # One slot straight across the ceiling, open to the night.
    lib.box('oculus-slot', 0, 0, h - 0.04, 2 * r * 0.80, 0.62, 0.05,
            lib.glow('slot-sky', (0.42, 0.52, 0.70), 1.1), bevel=0.0)
    for t in (-0.36, 0.36):
        lib.box('slot-edge', 0, t, h - 0.14, 2 * r * 0.80, 0.09, 0.22,
                p['accent'], bevel=0.008)


def hero(p, r, h):
    # A blackened steel table of light: one plane, four legs, no detail at
    # all. In a room with this much texture, the fitting has to be mute.
    z = h - 1.30
    lib.box('plate', 0, 0, z, 3.30, 0.90, 0.10, p['accent'], bevel=0.010)
    lib.box('plate-lit', 0, 0, z - 0.062, 3.10, 0.72, 0.030,
            lib.glow('plate-glow', (1.0, 0.95, 0.86), 6.0), bevel=0.0)
    for x in (-1.45, 1.45):
        lib.cyl('hanger', 0.010, h - z, (x, 0, z + (h - z) / 2), p['accent'], verts_n=8)


def fill(p, r, h):
    # Grazing the wall from above, which is the only way board marks read.
    ST.light_ring(r - 0.30, h - 0.26, lib.glow('mono-graze', (1.0, 0.96, 0.90), 3.0), 0.20)
    ST.light_ring(r * 0.44, h - 0.55, lib.glow('mono-fill', (1.0, 0.96, 0.90), 1.1), 0.32)
