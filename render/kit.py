"""The instruments, at the sizes they really are.

Everything here is modelled from the real working dimensions of laboratory
equipment, because that is what makes a room read as a laboratory. A bench is
900 mm high because that is the height you stand and work at; a fume hood sash
is at 1100 mm because that is where your hands go. Get those wrong and the
room looks like a drawing of a lab no matter how well it is lit.

Nothing here is a branded instrument. These are the right KIND of machine -
an HPLC stack is a stack of 440 mm modules because that is what one is - not
any manufacturer's industrial design.

Detail stops at about 25 mm. At the size these render, one pixel is roughly
6 mm at arm's length, so a sash handle reads and a keypad legend does not.
Modelling below that spends time and geometry on something nobody can see.

Placement convention: x, y is the centre of the item on the floor plan, rz is
its rotation, and things that stand on a bench take the bench top as z.
"""
import math
import random

import bpy

import lib

BENCH_H = 0.90          # working height
BENCH_D = 0.75          # depth of a standard run
TOP_T = 0.04            # worktop thickness
PLINTH = 0.10


def palette():
    """One set of materials for the whole building, made once.

    A new material per object is the usual way to blow up both memory and
    render time, and it also stops anything from matching anything else.
    """
    return {
        'top': lib.matte('worktop', (0.085, 0.09, 0.095), 0.60),      # epoxy resin
        'case': lib.matte('casework', (0.78, 0.79, 0.80), 0.55),      # cabinet fronts
        'wall': lib.matte('wall', (0.80, 0.80, 0.79), 0.70),
        'floor': lib.matte('floor', (0.41, 0.43, 0.43), 0.34),        # welded vinyl
        'ceil': lib.matte('ceiling', (0.86, 0.86, 0.86), 0.80),
        'steel': lib.metal('steel', (0.62, 0.63, 0.64), 0.26),
        'inst': lib.matte('instrument', (0.88, 0.875, 0.86), 0.48),   # instrument case
        'dark': lib.matte('dark', (0.13, 0.135, 0.14), 0.45),
        'glass': lib.glazing('kitglass', (0.92, 0.95, 0.94), 0.02),
        'screen': lib.glow('screen', (0.22, 0.30, 0.38), 1.6),
        'led': lib.glow('led', (0.35, 0.85, 0.45), 3.0),
        'liquid': lib.glazing('liquid', (0.90, 0.93, 0.88), 0.03),
        # A real laboratory is not a white room. It is a white room with
        # amber bottles, coloured caps, a blue sharps bin and a red notice on
        # the wall, and those few saturated things are most of what stops a
        # render looking like an architect's drawing of a laboratory.
        'amber': lib.glazing('amber', (0.52, 0.26, 0.05), 0.04),
        'cobalt': lib.matte('cobalt', (0.09, 0.20, 0.42), 0.35),
        'red': lib.matte('red', (0.46, 0.07, 0.07), 0.40),
        'green': lib.matte('green', (0.10, 0.32, 0.18), 0.40),
        'yellow': lib.matte('yellow', (0.62, 0.48, 0.05), 0.42),
        'paper': lib.matte('paper', (0.84, 0.83, 0.80), 0.85),
    }


def reagents(p, x, y, z=BENCH_H, rz=0.0, n=4, amber=True):
    """A row of reagent bottles with coloured caps. Small, cheap, and the
    first thing that makes a white bench look used."""
    c, s = math.cos(rz), math.sin(rz)
    caps = ('cobalt', 'red', 'yellow', 'green', 'cobalt', 'red')
    for i in range(n):
        du = (i - (n - 1) / 2) * 0.10
        bx, by = x + du * c, y + du * s
        hgt = 0.17 + 0.05 * ((i * 7) % 3)
        lib.cyl(f'rg{i}', 0.037, hgt, (bx, by, z + hgt / 2),
                p['amber'] if (amber and i % 2 == 0) else p['glass'], 22)
        lib.cyl(f'rgl{i}', 0.033, hgt * 0.65, (bx, by, z + hgt * 0.33),
                p['liquid'], 22)
        lib.cyl(f'rgc{i}', 0.020, 0.025, (bx, by, z + hgt + 0.012),
                p[caps[i % len(caps)]], 18)
        lib.box(f'rgb{i}', bx, by - 0.038 * c, z + hgt * 0.45, 0.044, 0.004, 0.05,
                p['paper'], rz)


def notice_board(p, x, y, z=1.55, rz=0.0, w=1.10, h=0.75):
    """The wall is the only large surface at eye level with nothing on it."""
    lib.box('nb', x, y, z, w, 0.025, h, p['dark'], rz)
    c, s = math.cos(rz), math.sin(rz)
    cols = ('paper', 'paper', 'yellow', 'paper', 'red', 'paper')
    for i in range(6):
        du = -w / 2 + 0.14 + (i % 3) * 0.34
        dz = z + 0.16 - (i // 3) * 0.30
        lib.box(f'nbp{i}', x + du * c - 0.016 * s, y + du * s + 0.016 * c, dz,
                0.21, 0.004, 0.27, p[cols[i]], rz)


def safety(p, x, y, rz=0.0):
    """Eyewash and a fire blanket: every lab has them, at the door."""
    lib.box('fb', x, y, 1.45, 0.24, 0.10, 0.30, p['red'], rz)
    lib.box('ew-sign', x + 0.40, y, 1.72, 0.22, 0.02, 0.22, p['green'], rz)


def _put(ob, x, y, rz):
    if ob is None:
        return None
    ob.location = (x, y, ob.location[2])
    ob.rotation_euler = (0, 0, rz)
    return ob


# --------------------------------------------------------------- the room kit

def bench(p, x, y, length, rz=0.0, back=True, drawers=True):
    """A run of benching: plinth, carcass, worktop, and an upstand."""
    c, s = math.cos(rz), math.sin(rz)

    def at(du, dv, dz):
        return (x + du * c - dv * s, y + du * s + dv * c, dz)

    lib.box('plinth', *at(0, 0, PLINTH / 2), length, BENCH_D - 0.10, PLINTH, p['dark'], rz)
    lib.box('carcass', *at(0, 0.02, (BENCH_H - TOP_T + PLINTH) / 2 + PLINTH / 2),
            length, BENCH_D - 0.06, BENCH_H - TOP_T - PLINTH, p['case'], rz)
    lib.box('top', *at(0, 0, BENCH_H - TOP_T / 2), length + 0.02, BENCH_D, TOP_T, p['top'], rz)
    if back:
        lib.box('upstand', *at(0, -BENCH_D / 2 + 0.01, BENCH_H + 0.04),
                length + 0.02, 0.02, 0.08, p['top'], rz)
    if drawers:
        n = max(1, int(length // 0.60))
        for i in range(n):
            du = -length / 2 + length / n * (i + 0.5)
            for k, dz in enumerate((0.30, 0.52, 0.74)):
                lib.box(f'd{i}{k}', *at(du, BENCH_D / 2 - 0.015, dz),
                        length / n - 0.03, 0.02, 0.19, p['case'], rz)
                lib.box(f'h{i}{k}', *at(du, BENCH_D / 2 + 0.005, dz + 0.07),
                        length / n * 0.4, 0.016, 0.016, p['steel'], rz)


def wall_cabinets(p, x, y, length, rz=0.0, z=1.45, h=0.70, d=0.34):
    lib.box('wallcab', x, y, z + h / 2, length, d, h, p['case'], rz)
    n = max(1, int(length // 0.50))
    for i in range(n):
        du = -length / 2 + length / n * (i + 0.5)
        c, s = math.cos(rz), math.sin(rz)
        hx, hy = x + du * c - (d / 2 + 0.006) * s, y + du * s + (d / 2 + 0.006) * c
        lib.box(f'wc{i}', hx, hy, z + h / 2, length / n - 0.02, 0.012, h - 0.03, p['case'], rz)
        lib.box(f'wh{i}', hx, hy, z + 0.12, length / n * 0.35, 0.014, 0.014, p['steel'], rz)


def fume_hood(p, x, y, rz=0.0, w=1.50):
    """1500 wide, sash at 1100, the height your hands work at."""
    d, h = 0.85, 2.40
    c, s = math.cos(rz), math.sin(rz)

    def at(du, dv, dz):
        return (x + du * c - dv * s, y + du * s + dv * c, dz)

    lib.box('fh-base', *at(0, 0, 0.45), w, d, 0.90, p['case'], rz)
    lib.box('fh-deck', *at(0, 0, 0.92), w, d, 0.04, p['top'], rz)
    lib.box('fh-back', *at(0, -d / 2 + 0.03, 1.60), w, 0.06, 1.36, p['inst'], rz)
    lib.box('fh-l', *at(-w / 2 + 0.04, 0, 1.60), 0.08, d, 1.36, p['inst'], rz)
    lib.box('fh-r', *at(w / 2 - 0.04, 0, 1.60), 0.08, d, 1.36, p['inst'], rz)
    lib.box('fh-top', *at(0, 0, h - 0.10), w, d, 0.20, p['inst'], rz)
    # The sash, raised to a working 1100, and its handle.
    lib.box('fh-sash', *at(0, d / 2 - 0.05, 1.78), w - 0.12, 0.012, 0.92, p['glass'], rz)
    lib.box('fh-grip', *at(0, d / 2 - 0.05, 1.31), w - 0.16, 0.035, 0.035, p['steel'], rz)
    lib.box('fh-light', *at(0, 0, 2.27), w - 0.20, 0.22, 0.03, p['led'], rz)
    lib.box('fh-duct', *at(0, -d / 2 + 0.18, 2.70), 0.34, 0.34, 0.40, p['steel'], rz)


def balance(p, x, y, z=BENCH_H, rz=0.0):
    """Analytical, 0.1 mg: the draft shield is the shape you recognise."""
    c, s = math.cos(rz), math.sin(rz)

    def at(du, dv, dz):
        return (x + du * c - dv * s, y + du * s + dv * c, dz)

    lib.box('bal-base', *at(0, 0, z + 0.045), 0.23, 0.36, 0.09, p['inst'], rz)
    lib.box('bal-sh', *at(0, -0.055, z + 0.21), 0.20, 0.21, 0.24, p['glass'], rz)
    lib.cyl('bal-pan', 0.045, 0.004, at(0, -0.055, z + 0.10), p['steel'], 24)
    lib.box('bal-disp', *at(0, 0.145, z + 0.10), 0.16, 0.05, 0.03, p['screen'], rz)


def ph_meter(p, x, y, z=BENCH_H, rz=0.0):
    c, s = math.cos(rz), math.sin(rz)

    def at(du, dv, dz):
        return (x + du * c - dv * s, y + du * s + dv * c, dz)

    lib.box('ph-body', *at(0, 0, z + 0.055), 0.20, 0.15, 0.11, p['inst'], rz)
    lib.box('ph-face', *at(0, 0.072, z + 0.09), 0.13, 0.014, 0.05, p['screen'], rz)
    lib.cyl('ph-rod', 0.008, 0.46, at(-0.16, -0.02, z + 0.23), p['steel'], 12)
    lib.cyl('ph-el', 0.007, 0.15, at(-0.11, -0.02, z + 0.10), p['glass'], 12)
    lib.cyl('ph-buf', 0.026, 0.07, at(-0.11, -0.02, z + 0.035), p['glass'], 18)


def stirrer(p, x, y, z=BENCH_H, rz=0.0, beaker=True, ml=250):
    """Hotplate stirrer with a beaker on it - the most common thing in sight."""
    c, s = math.cos(rz), math.sin(rz)

    def at(du, dv, dz):
        return (x + du * c - dv * s, y + du * s + dv * c, dz)

    lib.box('st-body', *at(0, 0, z + 0.045), 0.18, 0.28, 0.09, p['inst'], rz)
    lib.cyl('st-plate', 0.075, 0.008, at(0, -0.04, z + 0.094), p['steel'], 28)
    lib.cyl('st-k1', 0.016, 0.022, at(-0.045, 0.10, z + 0.10), p['dark'], 16)
    lib.cyl('st-k2', 0.016, 0.022, at(0.045, 0.10, z + 0.10), p['dark'], 16)
    if beaker:
        # Millilitres. Written as cubic metres the first time, which put a
        # 330 mm beaker on the bench and made the room look like a doll's
        # house - the one error of this kind that is invisible in the code
        # and unmissable in the picture.
        r = (ml * 1e-6 / (math.pi * 1.4)) ** (1 / 3)
        hgt = r * 1.4
        lib.cyl('bk', r, hgt, at(0, -0.04, z + 0.098 + hgt / 2), p['glass'], 28)
        lib.cyl('bk-liq', r * 0.94, hgt * 0.62, at(0, -0.04, z + 0.098 + hgt * 0.31),
                p['liquid'], 28)


def water_bath(p, x, y, z=BENCH_H, rz=0.0):
    c, s = math.cos(rz), math.sin(rz)

    def at(du, dv, dz):
        return (x + du * c - dv * s, y + du * s + dv * c, dz)

    lib.box('wb', *at(0, 0, z + 0.10), 0.42, 0.32, 0.20, p['inst'], rz)
    lib.box('wb-water', *at(0, -0.02, z + 0.165), 0.34, 0.24, 0.07, p['liquid'], rz)
    lib.box('wb-disp', *at(0, 0.145, z + 0.15), 0.12, 0.03, 0.035, p['screen'], rz)


def sonicator(p, x, y, z=BENCH_H, rz=0.0):
    c, s = math.cos(rz), math.sin(rz)
    lib.box('son', x, y, z + 0.115, 0.30, 0.25, 0.23, p['steel'], rz)
    lib.box('son-w', x - 0.02 * s, y + 0.02 * c, z + 0.20, 0.23, 0.18, 0.05, p['liquid'], rz)


def uv_vis(p, x, y, z=BENCH_H, rz=0.0):
    """A double-beam spectrophotometer: the long low case with a lid."""
    c, s = math.cos(rz), math.sin(rz)

    def at(du, dv, dz):
        return (x + du * c - dv * s, y + du * s + dv * c, dz)

    lib.box('uv-body', *at(0, 0, z + 0.115), 0.56, 0.46, 0.23, p['inst'], rz)
    lib.box('uv-lid', *at(-0.08, 0, z + 0.245), 0.26, 0.30, 0.04, p['dark'], rz)
    lib.box('uv-panel', *at(0.21, 0.236, z + 0.14), 0.12, 0.012, 0.08, p['screen'], rz)
    for i in range(4):  # cuvette rack
        lib.box(f'cuv{i}', *at(0.30, -0.10 + i * 0.035, z + 0.022), 0.012, 0.012, 0.045,
                p['glass'], rz)


def hplc(p, x, y, z=BENCH_H, rz=0.0):
    """A stack: degasser, pump, autosampler, column oven, detector."""
    c, s = math.cos(rz), math.sin(rz)

    def at(du, dv, dz):
        return (x + du * c - dv * s, y + du * s + dv * c, dz)

    hts = (0.11, 0.16, 0.20, 0.17, 0.14)
    zz = z
    for i, hgt in enumerate(hts):
        lib.box(f'hp{i}', *at(0, 0, zz + hgt / 2), 0.44, 0.50, hgt - 0.006, p['inst'], rz)
        lib.box(f'hpf{i}', *at(0, 0.253, zz + hgt / 2), 0.30, 0.008, hgt * 0.4,
                p['screen'] if i in (1, 3) else p['dark'], rz)
        zz += hgt
    # Solvent bottles on top, which is how every stack in the world looks.
    for i, dx in enumerate((-0.14, 0.0, 0.14)):
        lib.cyl(f'sol{i}', 0.055, 0.21, at(dx, 0, zz + 0.105), p['glass'], 24)
        lib.cyl(f'soll{i}', 0.050, 0.13, at(dx, 0, zz + 0.07), p['liquid'], 24)


def rheometer(p, x, y, z=BENCH_H, rz=0.0):
    """Cone-and-plate on a column, with its temperature jacket."""
    c, s = math.cos(rz), math.sin(rz)

    def at(du, dv, dz):
        return (x + du * c - dv * s, y + du * s + dv * c, dz)

    lib.box('rh-base', *at(0, 0, z + 0.05), 0.40, 0.46, 0.10, p['inst'], rz)
    lib.box('rh-col', *at(0, -0.16, z + 0.44), 0.11, 0.13, 0.68, p['inst'], rz)
    lib.box('rh-head', *at(0, -0.02, z + 0.70), 0.20, 0.26, 0.16, p['inst'], rz)
    lib.cyl('rh-shaft', 0.012, 0.16, at(0, 0.02, z + 0.545), p['steel'], 16)
    lib.cyl('rh-cone', 0.032, 0.012, at(0, 0.02, z + 0.468), p['steel'], 32)
    lib.cyl('rh-plate', 0.055, 0.022, at(0, 0.02, z + 0.45), p['steel'], 32)
    lib.box('rh-disp', *at(0, 0.055, z + 0.76), 0.14, 0.012, 0.07, p['screen'], rz)


def microscope(p, x, y, z=BENCH_H, rz=0.0):
    c, s = math.cos(rz), math.sin(rz)

    def at(du, dv, dz):
        return (x + du * c - dv * s, y + du * s + dv * c, dz)

    lib.box('ms-foot', *at(0, 0, z + 0.03), 0.20, 0.32, 0.06, p['dark'], rz)
    lib.box('ms-arm', *at(0, -0.10, z + 0.23), 0.09, 0.12, 0.34, p['dark'], rz)
    lib.box('ms-stage', *at(0, 0.02, z + 0.16), 0.16, 0.16, 0.02, p['steel'], rz)
    lib.cyl('ms-tur', 0.040, 0.04, at(0, 0.02, z + 0.235), p['dark'], 20)
    for i, a in enumerate((0.5, 1.9, 3.3)):
        lib.cyl(f'ms-ob{i}', 0.010, 0.055, at(0.026 * math.cos(a), 0.02 + 0.026 * math.sin(a),
                                              z + 0.188), p['steel'], 12)
    lib.cyl('ms-eye', 0.023, 0.13, at(0, -0.055, z + 0.37), p['dark'], 18)


def stability_chamber(p, x, y, rz=0.0):
    """Floor-standing, glass door, the rack of samples visible inside."""
    w, d, h = 0.70, 0.80, 1.85
    c, s = math.cos(rz), math.sin(rz)

    def at(du, dv, dz):
        return (x + du * c - dv * s, y + du * s + dv * c, dz)

    lib.box('sc-body', *at(0, 0, h / 2), w, d, h, p['inst'], rz)
    lib.box('sc-door', *at(0, d / 2 + 0.005, h / 2 - 0.10), w - 0.07, 0.02, h - 0.34,
            p['glass'], rz)
    lib.box('sc-grip', *at(w / 2 - 0.09, d / 2 + 0.03, h / 2), 0.03, 0.05, 0.40, p['steel'], rz)
    lib.box('sc-panel', *at(0, d / 2 + 0.012, h - 0.11), 0.26, 0.02, 0.10, p['screen'], rz)
    for k in range(4):
        lib.box(f'sc-sh{k}', *at(0, 0, 0.36 + k * 0.33), w - 0.11, d - 0.14, 0.015,
                p['steel'], rz)
        for i in range(5):
            lib.cyl(f'sc-v{k}{i}', 0.016, 0.07,
                    at(-0.22 + i * 0.11, -0.05, 0.40 + k * 0.33), p['glass'], 14)


def cold_store(p, x, y, rz=0.0, h=1.85):
    lib.box('fz-body', x, y, h / 2, 0.65, 0.70, h, p['inst'], rz)
    c, s = math.cos(rz), math.sin(rz)
    lib.box('fz-grip', x + 0.24 * c - 0.36 * s, y + 0.24 * s + 0.36 * c, h * 0.62,
            0.03, 0.04, 0.34, p['steel'], rz)
    lib.box('fz-panel', x - 0.37 * s, y + 0.37 * c, h - 0.14, 0.20, 0.016, 0.09,
            p['screen'], rz)


def oven(p, x, y, z=BENCH_H, rz=0.0):
    lib.box('ov', x, y, z + 0.21, 0.52, 0.48, 0.42, p['inst'], rz)
    c, s = math.cos(rz), math.sin(rz)
    lib.box('ov-door', x + 0.245 * c, y + 0.245 * s, z + 0.19, 0.012, 0.40, 0.32,
            p['glass'], rz + math.pi / 2)
    lib.box('ov-panel', x + 0.25 * c, y + 0.25 * s, z + 0.39, 0.016, 0.42, 0.06,
            p['screen'], rz + math.pi / 2)


def centrifuge(p, x, y, z=BENCH_H, rz=0.0):
    lib.cyl('cf-body', 0.23, 0.26, (x, y, z + 0.13), p['inst'], 32)
    lib.cyl('cf-lid', 0.235, 0.05, (x, y, z + 0.28), p['dark'], 32)
    c, s = math.cos(rz), math.sin(rz)
    lib.box('cf-panel', x + 0.20 * c - 0.10 * s, y + 0.20 * s + 0.10 * c, z + 0.23,
            0.10, 0.012, 0.05, p['screen'], rz)


def sink(p, x, y, rz=0.0):
    c, s = math.cos(rz), math.sin(rz)

    def at(du, dv, dz):
        return (x + du * c - dv * s, y + du * s + dv * c, dz)

    lib.box('sk-base', *at(0, 0, 0.45), 0.90, BENCH_D, 0.90, p['case'], rz)
    lib.box('sk-top', *at(0, 0, BENCH_H - 0.02), 0.92, BENCH_D, 0.04, p['top'], rz)
    lib.box('sk-bowl', *at(0, 0.02, BENCH_H - 0.10), 0.44, 0.38, 0.16, p['steel'], rz)
    lib.cyl('sk-neck', 0.014, 0.30, at(0, -0.26, BENCH_H + 0.15), p['steel'], 14)
    lib.cyl('sk-spout', 0.012, 0.22, at(0, -0.16, BENCH_H + 0.28), p['steel'], 14)
    bpy.context.object.rotation_euler = (math.pi / 2, 0, rz)
    lib.box('sk-eye', *at(0.36, -0.28, BENCH_H + 0.20), 0.10, 0.08, 0.10, p['led'], rz)


def stool(p, x, y, rz=0.0, h=0.62):
    lib.cyl('sl-seat', 0.17, 0.05, (x, y, h), p['dark'], 24)
    lib.cyl('sl-post', 0.028, h - 0.06, (x, y, (h - 0.06) / 2), p['steel'], 14)
    for i in range(5):
        a = rz + i * 2 * math.pi / 5
        lib.box(f'sl-f{i}', x + 0.14 * math.cos(a), y + 0.14 * math.sin(a), 0.03,
                0.26, 0.035, 0.035, p['dark'], a)
    lib.cyl('sl-ring', 0.15, 0.018, (x, y, 0.26), p['steel'], 24)


def glassware(p, x, y, z=BENCH_H, rz=0.0, n=5):
    """A row of 100 mL Class A volumetric flasks: 160 mm tall, and unmistakable."""
    c, s = math.cos(rz), math.sin(rz)
    for i in range(n):
        du = (i - (n - 1) / 2) * 0.09
        fx, fy = x + du * c, y + du * s
        lib.cyl(f'vf-b{i}', 0.038, 0.075, (fx, fy, z + 0.037), p['glass'], 22)
        lib.cyl(f'vf-n{i}', 0.009, 0.10, (fx, fy, z + 0.125), p['glass'], 14)
        lib.cyl(f'vf-l{i}', 0.034, 0.045, (fx, fy, z + 0.027), p['liquid'], 22)


def pipette_stand(p, x, y, z=BENCH_H, rz=0.0):
    lib.cyl('pp-base', 0.075, 0.016, (x, y, z + 0.008), p['dark'], 24)
    lib.cyl('pp-post', 0.012, 0.30, (x, y, z + 0.16), p['steel'], 12)
    for i in range(3):
        a = rz + i * 2.1
        lib.cyl(f'pp{i}', 0.014, 0.23, (x + 0.065 * math.cos(a), y + 0.065 * math.sin(a),
                                        z + 0.21), p['dark'], 12)


def waste(p, x, y, rz=0.0, colour='dark'):
    lib.cyl('wb-bin', 0.17, 0.46, (x, y, 0.23), p[colour], 20)
    lib.cyl('wb-lid', 0.175, 0.03, (x, y, 0.47), p['steel'], 20)


def door(p, x, y, rz=0.0, w=0.95, h=2.10, vision=True, leaf=True):
    c, s = math.cos(rz), math.sin(rz)

    def at(du, dv, dz):
        return (x + du * c - dv * s, y + du * s + dv * c, dz)

    if leaf:
        lib.box('dr-leaf', *at(0, 0, h / 2), w, 0.045, h, p['case'], rz)
    lib.box('dr-fr', *at(0, 0, h + 0.03), w + 0.12, 0.09, 0.06, p['inst'], rz)
    lib.box('dr-fl', *at(-w / 2 - 0.03, 0, h / 2), 0.06, 0.09, h, p['inst'], rz)
    lib.box('dr-frr', *at(w / 2 + 0.03, 0, h / 2), 0.06, 0.09, h, p['inst'], rz)
    if vision and leaf:
        lib.box('dr-v', *at(0, 0, 1.55), 0.22, 0.055, 0.60, p['glass'], rz)
    if leaf:
        lib.cyl('dr-h', 0.014, 0.26, at(w / 2 - 0.09, 0.045, 1.05), p['steel'], 14)
        bpy.context.object.rotation_euler = (math.pi / 2, 0, rz)


# --------------------------------------------------------------------------
# the things that make a room look worked in
# --------------------------------------------------------------------------
#
# A laboratory rendered from its fixed furniture alone reads as a showroom:
# benches round the wall, a clean floor, nobody has ever run anything. What
# fills a real one is the movable half - trolleys parked where they were last
# pushed, a cylinder strapped to the wall, bins at the end of the run, a step
# stool nobody put away. None of it is architecture and all of it is what the
# eye uses to decide whether a place is used.

def trolley(p, x, y, rz=0.0, w=0.80, d=0.52, loaded=True, seed=3):
    """A two-shelf stainless trolley, parked."""
    rng = random.Random(seed)
    for z in (0.28, 0.80):
        lib.box('trol-shelf', x, y, z, w, d, 0.025, p['steel'], rz=rz, bevel=0.006)
    for sx in (-1, 1):
        for sy in (-1, 1):
            px = x + (sx * (w / 2 - 0.05)) * math.cos(rz) - (sy * (d / 2 - 0.05)) * math.sin(rz)
            py = y + (sx * (w / 2 - 0.05)) * math.sin(rz) + (sy * (d / 2 - 0.05)) * math.cos(rz)
            lib.cyl('trol-leg', 0.012, 0.80, (px, py, 0.42), p['steel'], verts_n=8)
            lib.cyl('trol-cast', 0.035, 0.030, (px, py, 0.030), p['dark'], verts_n=10)
    lib.box('trol-push', x, y, 0.96, w, 0.025, 0.025, p['steel'], rz=rz, bevel=0.004)
    if loaded:
        for i in range(rng.randint(3, 5)):
            u = rng.uniform(-w / 2 + 0.10, w / 2 - 0.10)
            v = rng.uniform(-d / 2 + 0.09, d / 2 - 0.09)
            bx = x + u * math.cos(rz) - v * math.sin(rz)
            by = y + u * math.sin(rz) + v * math.cos(rz)
            hh = rng.uniform(0.09, 0.17)
            lib.cyl('trol-item', rng.uniform(0.035, 0.055), hh,
                    (bx, by, 0.815 + hh / 2),
                    p['amber'] if rng.random() < 0.45 else p['glass'], verts_n=16)


def cylinders(p, x, y, rz=0.0, n=3, gas='nitrogen'):
    """Gas cylinders, chained to the wall as they have to be."""
    colour = {'nitrogen': 'dark', 'argon': 'cobalt', 'air': 'green'}.get(gas, 'dark')
    for i in range(n):
        u = (i - (n - 1) / 2) * 0.30
        cx = x + u * math.cos(rz)
        cy = y + u * math.sin(rz)
        lib.cyl('gas', 0.115, 1.36, (cx, cy, 0.68), p[colour], verts_n=20)
        lib.cyl('gas-neck', 0.045, 0.14, (cx, cy, 1.42), p['steel'], verts_n=12)
        lib.cyl('gas-cap', 0.085, 0.12, (cx, cy, 1.54), p['yellow'], verts_n=14)
    # The chain. Unglamorous, and the single detail that says this is a
    # laboratory rather than a picture of one.
    lib.box('gas-chain', x, y, 1.02, 0.30 * n + 0.12, 0.012, 0.012, p['steel'],
            rz=rz, bevel=0.0)


def solvent_store(p, x, y, rz=0.0, w=0.90, h=1.35, d=0.52):
    """A ventilated flammables cabinet, yellow because they all are."""
    lib.box('sol-body', x, y, h / 2, w, d, h, p['yellow'], rz=rz, bevel=0.012)
    lib.box('sol-split', x, y, h / 2, w * 0.02, d + 0.01, h * 0.92, p['dark'], rz=rz, bevel=0.0)
    for sx in (-1, 1):
        hx = x + sx * (w * 0.30) * math.cos(rz) - (d / 2 + 0.012) * math.sin(rz)
        hy = y + sx * (w * 0.30) * math.sin(rz) + (d / 2 + 0.012) * math.cos(rz)
        lib.box('sol-handle', hx, hy, h * 0.52, 0.025, 0.030, 0.14, p['dark'], rz=rz, bevel=0.004)
    lib.box('sol-label', x, y - 0.0, h * 0.80, w * 0.52, 0.006, 0.20, p['red'],
            rz=rz, bevel=0.0)
    lib.cyl('sol-vent', 0.045, 0.30, (x, y, h + 0.15), p['steel'], verts_n=12)


def extract_arm(p, x, y, z=2.30, rz=0.0, reach=1.05):
    """An articulated extraction arm, dropped over a bench."""
    lib.cyl('arm-boss', 0.075, 0.12, (x, y, z), p['steel'], verts_n=16)
    ex = x + reach * math.cos(rz)
    ey = y + reach * math.sin(rz)
    lib.cyl('arm-a', 0.048, reach, ((x + ex) / 2, (y + ey) / 2, z - 0.22), p['inst'], verts_n=14)
    ob = bpy.data.objects.get('arm-a')
    if ob is not None:
        ob.rotation_euler = (math.pi / 2, 0, rz + math.pi / 2)
    lib.cyl('arm-b', 0.052, 0.46, (ex, ey, z - 0.50), p['inst'], verts_n=14)
    lib.cyl('arm-hood', 0.135, 0.13, (ex, ey, z - 0.76), p['glass'], verts_n=18)


def bins(p, x, y, rz=0.0, seed=2):
    """Waste, glass and sharps, in a row, which is how they end up."""
    rng = random.Random(seed)
    for i, (col, hh) in enumerate((('dark', 0.68), ('cobalt', 0.52), ('yellow', 0.34))):
        u = (i - 1) * 0.40
        bx = x + u * math.cos(rz)
        by = y + u * math.sin(rz)
        lib.box('bin', bx, by, hh / 2, 0.34, 0.34, hh, p[col], rz=rz, bevel=0.02)
        lib.box('bin-lid', bx, by, hh + 0.02, 0.36, 0.36, 0.035, p['dark'], rz=rz, bevel=0.01)
        if rng.random() < 0.5:
            lib.box('bin-tag', bx, by, hh * 0.72, 0.16, 0.004, 0.10, p['paper'],
                    rz=rz, bevel=0.0)


def step_stool(p, x, y, rz=0.0):
    """Two steps, kicked somewhere near where it was used."""
    lib.box('step-a', x, y, 0.11, 0.42, 0.34, 0.22, p['case'], rz=rz, bevel=0.012)
    lib.box('step-b', x - 0.16 * math.sin(rz), y + 0.16 * math.cos(rz), 0.30,
            0.42, 0.30, 0.16, p['case'], rz=rz, bevel=0.012)


def chair(p, x, y, rz=0.0):
    """A lab chair with a back, as opposed to a stool."""
    lib.cyl('ch-base', 0.26, 0.030, (x, y, 0.028), p['dark'], verts_n=20)
    lib.cyl('ch-post', 0.035, 0.42, (x, y, 0.25), p['steel'], verts_n=12)
    lib.box('ch-seat', x, y, 0.47, 0.44, 0.42, 0.065, p['cobalt'], rz=rz, bevel=0.02)
    lib.box('ch-back', x - 0.19 * math.sin(rz), y + 0.19 * math.cos(rz), 0.72,
            0.42, 0.055, 0.38, p['cobalt'], rz=rz, bevel=0.02)


def spill_kit(p, x, y, rz=0.0):
    """A wall-hung spill kit and a fire extinguisher under it."""
    lib.box('spill', x, y, 1.18, 0.34, 0.20, 0.44, p['yellow'], rz=rz, bevel=0.014)
    lib.box('spill-tag', x, y - 0.0, 1.18, 0.22, 0.006, 0.16, p['dark'], rz=rz, bevel=0.0)
    lib.cyl('ext', 0.075, 0.52, (x + 0.26 * math.cos(rz), y + 0.26 * math.sin(rz), 0.30),
            p['red'], verts_n=16)
    lib.cyl('ext-top', 0.040, 0.10, (x + 0.26 * math.cos(rz), y + 0.26 * math.sin(rz), 0.61),
            p['dark'], verts_n=10)
