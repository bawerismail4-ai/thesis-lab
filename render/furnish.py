"""The things in a room that are not laboratory equipment.

The reference images are not impressive because of their architecture. They
are impressive because somebody put a sofa, a tree, a bookcase with objects on
it and two glowing charts in the room, and then lit all of it. A beautiful
empty room photographs as a rendering; a room with a coffee cup on the table
photographs as a place.
"""
import json
import math
import os
import random

from mathutils import Matrix, Vector

import lib

HERE = os.path.dirname(os.path.abspath(__file__))


def rod(name, p0, p1, thick, mat, bevel=0.005):
    """A bar from one point to another, at any angle in space.

    lib.box BAKES its centre and its rz into the mesh and leaves the object
    sitting at the world origin. Setting rotation_euler on what comes back
    therefore pivots the whole bar about the middle of the ROOM, not about
    itself - which is why the first molecule came out as a pile of sticks
    thrown across the floor. Build it at the origin, rotate it, then move it.
    """
    x0, y0, z0 = p0
    x1, y1, z1 = p1
    dx, dy, dz = x1 - x0, y1 - y0, z1 - z0
    ln = math.sqrt(dx * dx + dy * dy + dz * dz)
    if ln < 1e-5:
        return None
    ob = lib.box(name, 0, 0, 0, ln, thick, thick, mat, bevel=bevel)
    ob.rotation_euler = (0, -math.asin(max(-1.0, min(1.0, dz / ln))), math.atan2(dy, dx))
    ob.location = ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
    return ob


def rug(p, x, y, w, d, round_=False):
    if round_:
        lib.cyl('rug', w / 2, 0.016, (x, y, 0.008), p['rug'], verts_n=64)
    else:
        lib.box('rug', x, y, 0.008, w, d, 0.016, p['rug'], bevel=0.004)


def sofa(p, x, y, w=2.60, rz=0.0, back=True):
    """A long low seat. Deep bevels, because the references are all curves."""
    d = 0.95
    lib.box('sofa-plinth', x, y, 0.10, w - 0.10, d - 0.10, 0.20, p['dark'], rz=rz, bevel=0.02)
    lib.box('sofa-seat', x, y, 0.33, w, d, 0.28, p['uph'], rz=rz, bevel=0.11)
    n = max(2, int(w / 0.85))
    for i in range(n):
        t = -w / 2 + w * (i + 0.5) / n
        lib.box('cushion', x + t * math.cos(rz), y + t * math.sin(rz), 0.50,
                w / n - 0.05, d - 0.12, 0.17, p['uph'], rz=rz, bevel=0.07)
    if back:
        bx = x - (d / 2 - 0.13) * math.sin(rz)
        by = y + (d / 2 - 0.13) * math.cos(rz)
        lib.box('sofa-back', bx, by, 0.60, w, 0.26, 0.54, p['uph'], rz=rz, bevel=0.10)


def facing(x, y, tx, ty):
    """The rotation that turns a chair at (x, y) to look at (tx, ty).

    A chair's rotation says where its BACK is, not where it looks, and that
    is the whole trap: writing the angle of the table puts the backrest
    between the person and the table. A room of six chairs went out with
    their backs to the table that way, and the same slip had every chair
    beside a wall desk sitting sideways to it.

    So no room writes a chair's angle by hand any more. It says what the
    chair looks at, and this works out the rest.
    """
    return math.atan2(tx - x, -(ty - y))


def lounge(p, x, y, rz=0.0, swivel=True):
    """A swivel tub chair on a disc foot, as in every one of the references."""
    lib.cyl('chair-foot', 0.26, 0.035, (x, y, 0.018), p['accent'], verts_n=36)
    lib.cyl('chair-stem', 0.055, 0.36, (x, y, 0.21), p['accent'], verts_n=16)
    lib.box('chair-seat', x, y, 0.45, 0.62, 0.58, 0.17, p['seat'], rz=rz, bevel=0.075)
    bx = x - 0.235 * math.sin(rz)
    by = y + 0.235 * math.cos(rz)
    lib.box('chair-back', bx, by, 0.70, 0.62, 0.17, 0.44, p['seat'], rz=rz, bevel=0.080)
    for sx in (-1, 1):
        ax = x + sx * 0.265 * math.cos(rz) - 0.06 * math.sin(rz)
        ay = y + sx * 0.265 * math.sin(rz) + 0.06 * math.cos(rz)
        lib.box('chair-arm', ax, ay, 0.60, 0.11, 0.42, 0.14, p['seat'], rz=rz, bevel=0.055)
    if not swivel:
        return


def desk(p, x, y, w=2.60, d=1.00, rz=0.0, curved=True):
    """A working desk with a solid front, so it reads as a piece not a plank."""
    lib.box('desk-top', x, y, 0.745, w, d, 0.065, p['accent'] if not curved else p['ceil'],
            rz=rz, bevel=0.018)
    for sx in (-1, 1):
        lx = x + sx * (w / 2 - 0.22) * math.cos(rz)
        ly = y + sx * (w / 2 - 0.22) * math.sin(rz)
        lib.box('desk-leg', lx, ly, 0.36, 0.09, d - 0.16, 0.72, p['accent'], rz=rz, bevel=0.012)
    fx = x + (d / 2 - 0.04) * math.sin(rz)
    fy = y - (d / 2 - 0.04) * math.cos(rz)
    lib.box('desk-front', fx, fy, 0.40, w - 0.12, 0.05, 0.62, p['dark'], rz=rz, bevel=0.012)


def table(p, x, y, r=0.46, h=0.38):
    lib.cyl('ct-top', r, 0.05, (x, y, h), p['accent'], verts_n=40)
    lib.cyl('ct-stem', 0.10, h - 0.05, (x, y, (h - 0.05) / 2), p['dark'], verts_n=20)
    lib.cyl('ct-foot', r * 0.55, 0.025, (x, y, 0.013), p['dark'], verts_n=36)


def monitors(p, x, y, z=0.78, rz=0.0, n=2, w=0.60, h=0.35):
    """Screens on the desk, dark and glowing faintly, never bright white."""
    glow = lib.glow('monitor', (0.26, 0.37, 0.50), 1.1)
    for i in range(n):
        t = (i - (n - 1) / 2) * (w + 0.03)
        mx = x + t * math.cos(rz)
        my = y + t * math.sin(rz)
        lib.box('mon-back', mx, my, z + h / 2 + 0.10, w, 0.025, h, p['dark'], rz=rz, bevel=0.01)
        lib.box('mon-face', mx - 0.016 * math.sin(rz), my + 0.016 * math.cos(rz),
                z + h / 2 + 0.10, w - 0.03, 0.006, h - 0.03, glow, rz=rz, bevel=0.0)
    lib.cyl('mon-stem', 0.035, 0.11, (x, y, z + 0.055), p['dark'], verts_n=14)
    lib.box('mon-foot', x, y, z + 0.008, 0.34, 0.18, 0.016, p['dark'], rz=rz, bevel=0.006)


def data_panel(p, x, y, z, rz=0.0, w=1.90, h=1.05, kind='bars', legs=True):
    """A free-standing dark glass chart, as in all four reference images.

    In the app these are not decoration: this is where the dashboard goes, so
    the room shows the state of the real work rather than a stock graph.
    """
    face = lib.glazing('paneldark', (0.10, 0.12, 0.15), 0.03)
    ink = lib.glow('panelink', (1.0, 0.99, 0.97), 3.2)
    lib.box('panel', x, y, z + h / 2, w, 0.022, h, face, rz=rz, bevel=0.012)
    # Four bars, not a box. A frame drawn as a slightly larger solid box
    # encloses the thing it frames, and every chart rendered as a blank
    # bronze slab until this was four bars.
    for u, v, du, dv in ((0, h, w + 0.04, 0.035), (0, 0, w + 0.04, 0.035),
                         (-w / 2, h / 2, 0.035, h), (w / 2, h / 2, 0.035, h)):
        lib.box('panel-edge', x + u * math.cos(rz), y + u * math.sin(rz), z + v,
                du, 0.030, dv, p['accent'], rz=rz, bevel=0.008)
    fy = 0.020

    def at(u, v, du, dv):
        px = x + u * math.cos(rz) - fy * math.sin(rz)
        py = y + u * math.sin(rz) + fy * math.cos(rz)
        lib.box('ink', px, py, z + v, du, 0.006, dv, ink, rz=rz, bevel=0.0)

    if kind == 'bars':
        n = 13
        rng = random.Random(3)
        for i in range(n):
            u = -w / 2 + 0.17 + (w - 0.40) * i / (n - 1)
            bh = 0.10 + 0.40 * (i / (n - 1)) ** 0.85 + rng.uniform(-0.03, 0.03)
            at(u, 0.16 + bh / 2, 0.055, bh)
        # The trend line above the bars.
        for i in range(n - 1):
            u0 = -w / 2 + 0.17 + (w - 0.40) * i / (n - 1)
            u1 = -w / 2 + 0.17 + (w - 0.40) * (i + 1) / (n - 1)
            v0 = 0.30 + 0.42 * (i / (n - 1)) ** 0.8
            v1 = 0.30 + 0.42 * ((i + 1) / (n - 1)) ** 0.8
            seg = math.hypot(u1 - u0, v1 - v0)
            mid_u, mid_v = (u0 + u1) / 2, (v0 + v1) / 2
            px = x + mid_u * math.cos(rz) - fy * math.sin(rz)
            py = y + mid_u * math.sin(rz) + fy * math.cos(rz)
            ob = lib.box('trend', 0, 0, 0, seg, 0.006, 0.012, ink, bevel=0.0)
            ob.rotation_euler = (0, -math.atan2(v1 - v0, u1 - u0), rz)
            ob.location = (px, py, z + mid_v)
    elif kind == 'rows':
        for i, frac in enumerate((0.92, 0.22, 0.34)):
            v = h - 0.30 - i * 0.22
            at(-w / 2 + 0.14 + (w - 0.34) * frac / 2, v, (w - 0.34) * frac, 0.014)
            at(-w / 2 + 0.07, v + 0.055, 0.10, 0.012)
    elif kind == 'curve':
        n = 22
        for i in range(n - 1):
            u0 = -w / 2 + 0.16 + (w - 0.36) * i / (n - 1)
            u1 = -w / 2 + 0.16 + (w - 0.36) * (i + 1) / (n - 1)
            f0, f1 = i / (n - 1), (i + 1) / (n - 1)
            v0 = 0.14 + (h - 0.45) * (1 - math.exp(-3.1 * f0))
            v1 = 0.14 + (h - 0.45) * (1 - math.exp(-3.1 * f1))
            seg = math.hypot(u1 - u0, v1 - v0)
            mid_u, mid_v = (u0 + u1) / 2, (v0 + v1) / 2
            px = x + mid_u * math.cos(rz) - fy * math.sin(rz)
            py = y + mid_u * math.sin(rz) + fy * math.cos(rz)
            ob = lib.box('curve', 0, 0, 0, seg, 0.006, 0.013, ink, bevel=0.0)
            ob.rotation_euler = (0, -math.atan2(v1 - v0, u1 - u0), rz)
            ob.location = (px, py, z + mid_v)
    # The title rule, top left, which is what makes it read as a report.
    at(-w / 2 + 0.26, h - 0.11, 0.34, 0.016)

    if legs:
        for sx in (-1, 1):
            lx = x + sx * (w / 2 - 0.10) * math.cos(rz)
            ly = y + sx * (w / 2 - 0.10) * math.sin(rz)
            lib.cyl('panel-leg', 0.012, z, (lx, ly, z / 2), p['accent'], verts_n=8)


def tree(p, x, y, h=2.0, seed=1):
    """One real plant.

    The first version was nine large spheres stacked up, which reads as a
    lollipop. A canopy is many small clumps at many radii with gaps between
    them: it is the gaps that make it a tree, because they are what let the
    light through and give it an inside.
    """
    rng = random.Random(seed)
    lib.cyl('pot', 0.30, 0.44, (x, y, 0.22), p['accent'], verts_n=32)
    lib.cyl('pot-lip', 0.325, 0.035, (x, y, 0.428), p['accent'], verts_n=32)
    lib.cyl('soil', 0.27, 0.03, (x, y, 0.432), p['soil'], verts_n=24)
    trunk_h = h * 0.46
    lib.cyl('trunk', 0.048, trunk_h, (x, y, 0.44 + trunk_h / 2), p['bark'], verts_n=12)
    cz = 0.44 + trunk_h
    # A few branches, so the canopy has somewhere to sit.
    for _ in range(4):
        a = rng.uniform(0, math.tau)
        rr = rng.uniform(0.18, 0.40)
        rod('branch', (x, y, cz - 0.05),
            (x + rr * math.cos(a), y + rr * math.sin(a), cz + rng.uniform(0.15, 0.45)),
            0.022, p['bark'])
    leaf_a = p['leaf']
    leaf_b = lib.matte('leaf-b', (0.14, 0.26, 0.11), 0.70)
    leaf_c = lib.matte('leaf-c', (0.075, 0.155, 0.075), 0.72)
    span = h * 0.46
    for _ in range(46):
        a = rng.uniform(0, math.tau)
        rr = abs(rng.gauss(0, 1)) * 0.22
        rr = min(rr, 0.46)
        zz = cz + rng.uniform(-0.05, span)
        # Thin out towards the top, so it has a shape rather than a limit.
        if rng.random() > 1.05 - 0.75 * ((span - (zz - cz)) / span):
            continue
        lib.ball('leaf', rng.uniform(0.075, 0.155),
                 (x + rr * math.cos(a), y + rr * math.sin(a), zz),
                 rng.choice([leaf_a, leaf_b, leaf_c]), subdiv=1,
                 squash=rng.uniform(0.6, 0.95))


def shelf_wall(p, cx, cy, w, h, rz=0.0, z0=0.35, lit=True, seed=5):
    """A library wall with light in it and objects on it.

    Empty shelves look like a shop fitting. A few bowls, books and boxes at
    different heights is the difference, and it costs nine primitives.
    """
    rng = random.Random(seed)
    rows = max(3, int(h / 0.46))
    lib.box('shelf-back', cx, cy, z0 + h / 2, w, 0.06, h, p['dark'], rz=rz, bevel=0.0)
    strip = lib.glow('shelf-led', (1.0, 0.84, 0.60), 5.0)
    for i in range(rows + 1):
        z = z0 + h * i / rows
        lib.box('shelf', cx - 0.11 * math.sin(rz), cy + 0.11 * math.cos(rz), z,
                w, 0.30, 0.035, p['accent'], rz=rz, bevel=0.008)
        if lit and i < rows:
            lib.box('shelf-led', cx - 0.015 * math.sin(rz), cy + 0.015 * math.cos(rz),
                    z + 0.045, w - 0.10, 0.012, 0.012, strip, rz=rz, bevel=0.0)
    for i in range(rows):
        z = z0 + h * (i + 0.5) / rows - h / (2 * rows) + 0.02
        for _ in range(rng.randint(2, 4)):
            u = rng.uniform(-w / 2 + 0.2, w / 2 - 0.2)
            ox = cx + u * math.cos(rz) - 0.12 * math.sin(rz)
            oy = cy + u * math.sin(rz) + 0.12 * math.cos(rz)
            kind = rng.random()
            mat = rng.choice([p['cream'], p['paper'], p['accent'], p['dark'], p['amber']])
            if kind < 0.45:
                bw = rng.uniform(0.06, 0.13)
                bh = rng.uniform(0.17, 0.27)
                lib.box('book', ox, oy, z + bh / 2, bw, 0.17, bh, mat, rz=rz, bevel=0.006)
            elif kind < 0.75:
                r = rng.uniform(0.06, 0.11)
                lib.ball('bowl', r, (ox, oy, z + r * 0.75), mat, subdiv=2, squash=0.72)
            else:
                lib.box('objet', ox, oy, z + 0.07, 0.15, 0.13, 0.14, mat, rz=rz, bevel=0.03)


def molecule_wall(p, cx, cy, z, rz=0.0, span=3.2):
    """The campus plan as a wall sculpture: sumatriptan succinate in brass.

    The same coordinates the campus is laid out on, hung on the wall of the
    pavilion. It is the one ornament in the building that means something.
    """
    data = json.load(open(os.path.join(HERE, 'molecule.json')))
    atoms = data['atoms']
    xs = [a['p'][0] for a in atoms.values()]
    ys = [a['p'][1] for a in atoms.values()]
    w = max(max(xs) - min(xs), max(ys) - min(ys)) or 1.0
    k = span / w
    mx = (max(xs) + min(xs)) / 2
    my = (max(ys) + min(ys)) / 2
    lit = lib.glow('atom-lit', (1.0, 0.90, 0.72), 14.0)

    def place(u, v):
        return (cx + u * math.cos(rz), cy + u * math.sin(rz), v)

    pos = {}
    for key, a in atoms.items():
        u = (a['p'][0] - mx) * k
        v = (a['p'][1] - my) * k + z
        pos[key] = (u, v)
    for a, b, order in data['bonds']:
        if a not in pos or b not in pos:
            continue
        (u0, v0), (u1, v1) = pos[a], pos[b]
        ln = math.hypot(u1 - u0, v1 - v0)
        if ln < 1e-4:
            continue
        offs = (0.0,) if order < 2 else (-0.028, 0.028)
        ang = math.atan2(v1 - v0, u1 - u0)
        for o in offs:
            ou = u0 + (u1 - u0) / 2 - o * math.sin(ang)
            ov = v0 + (v1 - v0) / 2 + o * math.cos(ang)
            bx, by, bz = place(ou, ov)
            ob = lib.box('bond', bx, by, bz, ln, 0.022, 0.022, p['brass'], rz=rz, bevel=0.006)
            ob.rotation_euler = (0, -ang, rz)
    for key, (u, v) in pos.items():
        bx, by, bz = place(u, v)
        e = atoms[key].get('e', 'C')
        r = 0.055 if e == 'C' else 0.075
        lib.ball('atom', r, (bx, by, bz), lit if e != 'C' else p['brass'], subdiv=2)


def clutter(p, x, y, z, rz=0.0, seed=2):
    """What is actually on a desk: a cup, a pad, a pen, a small plant."""
    rng = random.Random(seed)
    lib.cyl('cup', 0.042, 0.095, (x - 0.42, y - 0.12, z + 0.048), p['cream'], verts_n=20)
    lib.box('pad', x + 0.30, y - 0.16, z + 0.006, 0.26, 0.19, 0.012, p['paper'], rz=rz + 0.2,
            bevel=0.003)
    lib.box('pen', x + 0.30, y - 0.22, z + 0.018, 0.13, 0.009, 0.009, p['dark'], rz=rz + 0.5)
    lib.cyl('pot-s', 0.055, 0.075, (x + 0.72, y + 0.04, z + 0.038), p['dark'], verts_n=16)
    for _ in range(4):
        lib.ball('sprig', rng.uniform(0.045, 0.065),
                 (x + 0.72 + rng.uniform(-0.03, 0.03), y + 0.04 + rng.uniform(-0.03, 0.03),
                  z + 0.11 + rng.uniform(0, 0.04)), p['leaf'], subdiv=2, squash=0.8)


# --------------------------------------------------------------------------
# furniture that follows a curve, because every room in this campus is round
# --------------------------------------------------------------------------

def banquette(p, r, a0, a1, seat_h=0.44, back_h=0.52, depth=0.70):
    """Perimeter seating that follows the drum wall.

    A straight sofa against a curved wall leaves a wedge of nothing behind
    it at both ends, and that wedge is the thing that makes a round room
    look like a rectangular room with the corners filed off.
    """
    span = a1 - a0
    seg = max(6, int(abs(span) / math.tau * 60))
    step = span / seg
    for i in range(seg):
        a = a0 + step * (i + 0.5)
        chord = 2 * (r - depth / 2) * math.sin(abs(step) / 2) * 1.05
        cr = r - depth / 2 - 0.10
        lib.box('bq-plinth', cr * math.cos(a), cr * math.sin(a), 0.11,
                depth - 0.14, chord, 0.22, p['dark'], rz=a, bevel=0.01)
        lib.box('bq-seat', cr * math.cos(a), cr * math.sin(a), seat_h - 0.08,
                depth, chord, 0.20, p['uph'], rz=a, bevel=0.07)
        br = r - 0.16
        lib.box('bq-back', br * math.cos(a), br * math.sin(a), seat_h + back_h / 2,
                0.22, chord, back_h, p['uph'], rz=a, bevel=0.07)


def curved_shelves(p, r, a0, a1, h=2.10, z0=0.40, rows=5, lit=True, seed=5):
    """A library that wraps the wall."""
    rng = random.Random(seed)
    span = a1 - a0
    seg = max(8, int(abs(span) / math.tau * 64))
    step = span / seg
    strip = lib.glow('shelf-led', (1.0, 0.84, 0.60), 5.0)
    for i in range(rows + 1):
        z = z0 + h * i / rows
        for j in range(seg):
            a = a0 + step * (j + 0.5)
            chord = 2 * (r - 0.18) * math.sin(abs(step) / 2) * 1.06
            cr = r - 0.19
            lib.box('shelf', cr * math.cos(a), cr * math.sin(a), z,
                    0.32, chord, 0.035, p['accent'], rz=a, bevel=0.006)
            if lit and i < rows:
                lib.box('shelf-led', (r - 0.06) * math.cos(a), (r - 0.06) * math.sin(a),
                        z + 0.048, 0.015, chord * 0.94, 0.013, strip, rz=a, bevel=0.0)
    # Fill the shelves with books, spine by spine.
    #
    # The first version scattered `span * 2.6` objects along each row -
    # about three - and over eight metres of shelving that is not a library,
    # it is three ornaments on a bare wall. A shelf is read by its RUN: a
    # block of spines of slightly different heights and thicknesses, then a
    # gap, then another block. So this walks the arc placing one book at a
    # time, in runs, with the gaps that make the runs visible.
    for i in range(rows):
        z = z0 + h * i / rows
        a = a0 + 0.05
        cr = r - 0.26
        end = a1 - 0.05
        while a < end:
            if rng.random() < 0.13:
                # A gap: a few centimetres of nothing, or something that is
                # not a book standing where the books stop.
                gap = rng.uniform(0.07, 0.22)
                if rng.random() < 0.45:
                    ox, oy = cr * math.cos(a + gap / (2 * cr)), cr * math.sin(a + gap / (2 * cr))
                    mat = rng.choice([p['accent'], p['dark'], p['cream']])
                    if rng.random() < 0.5:
                        rr = rng.uniform(0.05, 0.085)
                        lib.ball('bowl', rr, (ox, oy, z + rr * 0.75 + 0.02), mat,
                                 subdiv=2, squash=0.72)
                    else:
                        lib.box('objet', ox, oy, z + 0.08, 0.13, 0.11, 0.13, mat,
                                rz=a, bevel=0.03)
                a += gap / cr
                continue
            t = rng.uniform(0.028, 0.062)          # how thick this one is
            bh = rng.uniform(0.17, 0.27)           # and how tall
            ox, oy = cr * math.cos(a), cr * math.sin(a)
            mat = rng.choice([p['cream'], p['paper'], p['accent'], p['dark'],
                              p['amber'], p['cream'], p['paper']])
            ob = lib.box('book', ox, oy, z + bh / 2 + 0.02, rng.uniform(0.15, 0.19), t, bh,
                         mat, rz=a, bevel=0.004)
            # One in twenty leans, which is what stops a shelf looking
            # machined. It leans along the shelf, not out of it.
            if ob is not None and rng.random() < 0.05:
                # lib.box puts the corners at their place in the room and leaves
                # the object's origin at the middle of the floor, so setting a
                # rotation here swings the book across the room. Turn it about
                # its own centre instead.
                lean = rng.uniform(0.13, 0.22) * rng.choice((-1, 1))
                c = Vector((ox, oy, z + bh / 2 + 0.02))
                ob.matrix_world = (Matrix.Translation(c)
                                   @ Matrix.Rotation(lean, 4, Vector((math.cos(a), math.sin(a), 0.0)))
                                   @ Matrix.Translation(-c))
            a += (t + 0.004) / cr


def plinth(p, cx, cy, r=1.55, h=0.30, lit=True):
    """A low lit dais. What stands on it is the point of the room."""
    lib.cyl('plinth', r, h, (cx, cy, h / 2), p['dark'], verts_n=64)
    lib.cyl('plinth-top', r - 0.06, 0.04, (cx, cy, h + 0.02), p['wall'], verts_n=64)
    lib.ring('plinth-edge', 72, r - 0.075, r - 0.045, h, h + 0.045, p['accent'])
    if lit:
        lib.ring('plinth-glow', 72, r - 0.02, r + 0.03, 0.03, 0.09,
                 lib.glow('plinth-lit', (1.0, 0.88, 0.68), 7.0))


def molecule_sculpture(p, cx, cy, z, span=3.0, lift=0.55, seed=7, base_z=0.32):
    """Sumatriptan succinate as a model you can walk round.

    The same coordinates the campus itself is laid out on, so the thing in
    the middle of the pavilion is a scale model of the building you are
    standing in. Atoms are lifted off the plane by a fixed hash of their own
    name, which gives it depth from every angle and is identical every time
    it is built.
    """
    data = json.load(open(os.path.join(HERE, 'molecule.json')))
    atoms = data['atoms']
    xs = [a['p'][0] for a in atoms.values()]
    ys = [a['p'][1] for a in atoms.values()]
    w = max(max(xs) - min(xs), max(ys) - min(ys)) or 1.0
    k = span / w
    mx = (max(xs) + min(xs)) / 2
    my = (max(ys) + min(ys)) / 2
    lit = lib.glow('atom-lit', (1.0, 0.72, 0.38), 0.85)
    cool = lib.glow('atom-cool', (0.36, 0.66, 1.0), 0.75)

    pos = {}
    for key, a in atoms.items():
        rng = random.Random(f'{seed}:{key}')
        pos[key] = ((a['p'][0] - mx) * k + cx,
                    (a['p'][1] - my) * k + cy,
                    z + rng.uniform(-lift, lift))
    for a, b, order in data['bonds']:
        if a not in pos or b not in pos:
            continue
        rod('bond', pos[a], pos[b], 0.034, p['brass'])
        if order > 1:
            (x0, y0, z0), (x1, y1, z1) = pos[a], pos[b]
            rod('bond2', (x0, y0, z0 + 0.075), (x1, y1, z1 + 0.075), 0.024, p['brass'])
    for key, (x, y, zz) in pos.items():
        e = atoms[key].get('e', 'C')
        if e == 'C':
            lib.ball('atom', 0.082, (x, y, zz), p['brass'], subdiv=3)
        elif e in ('N', 'S'):
            lib.ball('atom', 0.118, (x, y, zz), cool, subdiv=3)
        else:
            lib.ball('atom', 0.104, (x, y, zz), lit, subdiv=3)
    # It has to stand on something. A model floating free of its plinth is
    # the first thing that says "this was assembled in software".
    low = min(v[2] for v in pos.values())
    lib.cyl('sculpt-stem', 0.030, low - base_z, (cx, cy, (low + base_z) / 2),
            p['brass'], verts_n=12)
    lib.cyl('sculpt-boss', 0.115, 0.045, (cx, cy, base_z + 0.022), p['brass'], verts_n=28)


def worktable(p, cx, cy, rz=0.0, w=2.40, d=0.95, h=0.75):
    """A plain heavy table. Reading, writing, spreading papers out."""
    lib.box('wt-top', cx, cy, h, w, d, 0.07, p['accent'], rz=rz, bevel=0.016)
    for sx in (-1, 1):
        lib.box('wt-leg', cx + sx * (w / 2 - 0.16) * math.cos(rz),
                cy + sx * (w / 2 - 0.16) * math.sin(rz), h / 2 - 0.035,
                0.08, d - 0.18, h - 0.07, p['dark'], rz=rz, bevel=0.01)


# --------------------------------------------------------------------------
# the pieces that fill the rest of the circle
# --------------------------------------------------------------------------
#
# These exist because of what the cube map showed: a layout composed for one
# camera puts everything in one arc, and the moment you turn round there is a
# third of a room with nothing in it. None of these are decoration for its own
# sake - a door, a console, a board, a lamp - but they are what a real room
# has in the parts of it nobody photographs.


def _pt(r, a, inset=0.0):
    rr = r - inset
    return rr * math.cos(a), rr * math.sin(a)


def portal(p, r, a, w=1.95, h=2.40, glow=(1.0, 0.86, 0.62)):
    """The way in: a lit recess that reads as an opening.

    The drum wall is a continuous arc, so there is no hole to cut. The trick
    is to push the dark reveal OUTWARD, so it sits almost entirely beyond the
    wall line and only its mouth is in the room. Built the other way it is
    not a door at all - it is a black box standing on the floor, which is
    exactly how the first version of this came out.
    """
    x, y = _pt(r, a, -0.34)          # the reveal, mostly outside the wall
    lib.box('portal-void', x, y, h / 2, 0.92, w, h,
            lib.matte('portal-dark', (0.055, 0.058, 0.066), 0.88), rz=a, bevel=0.0)
    bx, by = _pt(r, a, -0.78)        # something to see at the end of it
    lib.box('portal-back', bx, by, h / 2, 0.06, w - 0.10, h - 0.10,
            lib.matte('portal-far', (0.16, 0.17, 0.20), 0.80), rz=a, bevel=0.0)

    fx, fy = _pt(r, a, 0.03)         # the frame, standing proud of the wall
    for u, v, du, dv in ((0, h, w + 0.26, 0.12), (-w / 2 - 0.07, h / 2, 0.13, h),
                         (w / 2 + 0.07, h / 2, 0.13, h)):
        lib.box('portal-frame', fx - u * math.sin(a), fy + u * math.cos(a), v,
                0.16, du, dv, p['accent'], rz=a, bevel=0.012)

    gx, gy = _pt(r, a, -0.26)        # light spilling out of the foot of it
    lib.box('portal-sill', gx, gy, 0.035, 0.80, w - 0.14, 0.025,
            lib.glow('portal-lit', glow, 4.0), rz=a, bevel=0.0)
    lib.box('portal-head', gx, gy, h - 0.14, 0.72, w - 0.18, 0.030,
            lib.glow('portal-lit2', glow, 2.2), rz=a, bevel=0.0)


def console(p, r, a, w=2.20, h=0.74, d=0.42, seed=3):
    """A low cabinet against the wall, with things left on it."""
    rng = random.Random(seed)
    x, y = _pt(r, a, d / 2 + 0.06)
    lib.box('console', x, y, h / 2 + 0.06, d, w, h - 0.12, p['accent'], rz=a, bevel=0.014)
    lib.box('console-top', x, y, h, d + 0.05, w + 0.05, 0.045, p['dark'], rz=a, bevel=0.008)
    lib.box('console-shadow', x, y, 0.03, d - 0.10, w - 0.14, 0.06, p['dark'], rz=a, bevel=0.0)
    for i in range(4):
        t = -w / 2 + w * (i + 0.5) / 4
        ox = x - t * math.sin(a)
        oy = y + t * math.cos(a)
        kind = rng.random()
        mat = rng.choice([p['cream'], p['paper'], p['dark'], p['amber']])
        if kind < 0.35:
            rr = rng.uniform(0.07, 0.12)
            lib.ball('vessel', rr, (ox, oy, h + rr * 0.8), mat, subdiv=2, squash=0.78)
        elif kind < 0.7:
            bh = rng.uniform(0.16, 0.28)
            lib.cyl('vase', rng.uniform(0.05, 0.085), bh, (ox, oy, h + bh / 2), mat, verts_n=20)
        else:
            lib.box('stack', ox, oy, h + 0.035, 0.21, 0.26, 0.055, mat, rz=a + 0.2, bevel=0.005)


def wall_art(p, r, a, z=1.62, w=1.55, h=1.05, lit=True):
    """A framed panel. In the app this is where a figure from the work goes."""
    x, y = _pt(r, a, 0.07)
    lib.box('art', x, y, z, 0.05, w, h, p['dark'], rz=a, bevel=0.006)
    lib.box('art-face', x - 0.035 * math.cos(a), y - 0.035 * math.sin(a), z,
            0.015, w - 0.09, h - 0.09, p['paper'], rz=a, bevel=0.0)
    for u, v, du, dv in ((0, h / 2, w, 0.045), (0, -h / 2, w, 0.045),
                         (-w / 2, 0, 0.045, h), (w / 2, 0, 0.045, h)):
        lib.box('art-frame', x - u * math.sin(a), y + u * math.cos(a), z + v,
                0.07, du, dv, p['accent'], rz=a, bevel=0.008)
    if lit:
        lib.box('art-light', *_pt(r, a, 0.34), z + h / 2 + 0.26, 0.10, w * 0.75, 0.035,
                lib.glow('art-lit', (1.0, 0.94, 0.84), 5.0), rz=a, bevel=0.0)


def floor_lamp(p, x, y, h=1.72, arc=False):
    lib.cyl('lamp-foot', 0.17, 0.035, (x, y, 0.018), p['accent'], verts_n=28)
    lib.cyl('lamp-stem', 0.018, h, (x, y, h / 2), p['accent'], verts_n=12)
    lib.cyl('lamp-shade', 0.14, 0.21, (x, y, h + 0.02), p['cream'], verts_n=24)
    lib.ball('lamp-lit', 0.085, (x, y, h - 0.04),
             lib.glow('lamp-glow', (1.0, 0.88, 0.70), 11.0), subdiv=2)


def noticeboard(p, r, a, z=1.52, w=1.70, h=1.05, seed=4):
    """A board with paper on it. Every working room has one."""
    rng = random.Random(seed)
    x, y = _pt(r, a, 0.07)
    lib.box('board', x, y, z, 0.045, w, h, p['dark'], rz=a, bevel=0.006)
    lib.box('board-face', x - 0.03 * math.cos(a), y - 0.03 * math.sin(a), z,
            0.015, w - 0.08, h - 0.08, p['case'], rz=a, bevel=0.0)
    for _ in range(7):
        u = rng.uniform(-w / 2 + 0.22, w / 2 - 0.22)
        v = rng.uniform(-h / 2 + 0.16, h / 2 - 0.16)
        lib.box('notice', x - u * math.sin(a) - 0.042 * math.cos(a),
                y + u * math.cos(a) - 0.042 * math.sin(a), z + v,
                0.006, rng.uniform(0.17, 0.25), rng.uniform(0.12, 0.20),
                p['paper'], rz=a + rng.uniform(-0.05, 0.05), bevel=0.0)


def lockers(p, r, a0, a1, h=2.05, d=0.52):
    """Tall storage against the wall: the unglamorous half of any laboratory."""
    span = a1 - a0
    n = max(2, int(abs(span) / math.tau * 22))
    for i in range(n):
        a = a0 + span * (i + 0.5) / n
        x, y = _pt(r, a, d / 2 + 0.06)
        chord = 2 * (r - d / 2) * math.sin(abs(span / n) / 2) * 1.02
        lib.box('locker', x, y, h / 2, d, chord, h, p['case'], rz=a, bevel=0.008)
        # The front is the side nearest the middle of the room, not the wall.
        front = 0.06 + d
        fx, fy = _pt(r, a, front + 0.004)
        lib.box('locker-line', fx, fy, h / 2, 0.02, 0.012, h - 0.12, p['dark'], rz=a, bevel=0.0)
        # A pair of doors, so each side of the line has its handle and label.
        for s in (-1, 1):
            hx, hy = _pt(r, a, front + 0.025)
            cx, cy = _pt(r, a, front + 0.010)
            t = s * 0.06
            lib.cyl('locker-handle', 0.010, 0.22,
                    (hx - t * math.sin(a), hy + t * math.cos(a), 1.12), p['steel'], verts_n=12)
            t = s * chord / 4
            # Cream on cream cannot be seen, so the card sits in a dark holder.
            lib.box('locker-holder', fx - t * math.sin(a), fy + t * math.cos(a), 1.62,
                    0.012, 0.20, 0.13, p['dark'], rz=a, bevel=0.0)
            lib.box('locker-label', cx - t * math.sin(a), cy + t * math.cos(a), 1.62,
                    0.012, 0.16, 0.10, p['paper'], rz=a, bevel=0.0)
        if i:
            # Where one locker stops and the next begins.
            e = a0 + span * i / n
            ex, ey = _pt(r, e, front)
            lib.box('locker-line', ex, ey, h / 2, 0.03, 0.012, h - 0.02, p['dark'], rz=e, bevel=0.0)


def coffee_point(p, r, a, w=1.25):
    """Kettle, cups, a shelf. Two people work here for a year."""
    x, y = _pt(r, a, 0.34)
    lib.box('cp-unit', x, y, 0.45, 0.58, w, 0.90, p['case'], rz=a, bevel=0.012)
    lib.box('cp-top', x, y, 0.92, 0.62, w + 0.04, 0.045, p['top'], rz=a, bevel=0.008)
    lib.cyl('kettle', 0.085, 0.22, (x - 0.30 * math.sin(a), y + 0.30 * math.cos(a), 1.05),
            p['steel'], verts_n=20)
    for i in range(3):
        t = 0.08 + i * 0.13
        lib.cyl('cup', 0.042, 0.085, (x - t * math.sin(a) + 0.08 * math.cos(a),
                                      y + t * math.cos(a) + 0.08 * math.sin(a), 0.985),
                p['cream'], verts_n=16)
    lib.box('cp-shelf', *_pt(r, a, 0.20), 1.52, 0.26, w - 0.10, 0.03, p['accent'], rz=a, bevel=0.006)


def safety_station(p, r, a):
    """Eyewash and a shower pull. Not optional in a room with DDM in it."""
    x, y = _pt(r, a, 0.26)
    lib.box('eyewash', x, y, 1.02, 0.34, 0.46, 0.14, p['green'], rz=a, bevel=0.01)
    lib.cyl('shower-pipe', 0.026, 1.05, (x, y, 1.95), p['steel'], verts_n=12)
    lib.cyl('shower-head', 0.17, 0.05, (x, y, 2.42), p['steel'], verts_n=24)
    lib.cyl('shower-pull', 0.009, 0.70, (x - 0.20 * math.sin(a), y + 0.20 * math.cos(a), 2.05),
            p['steel'], verts_n=8)
    lib.box('safety-sign', *_pt(r, a, 0.06), 1.86, 0.02, 0.34, 0.24, p['green'], rz=a, bevel=0.0)
