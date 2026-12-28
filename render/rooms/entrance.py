"""The entrance hall: the room you sign in from.

Rectangular, unlike every wing, because this is the one room that is not
inside the molecule - it is the way into it. Two very large doors at the
far end, one each. You touch yours to go in.

The portraits are NOT part of this repository. The repository is public
and served on the open web, so two identifiable faces committed here
become two public URLs forever, one of them belonging to someone who
never agreed to it. Instead each door carries an empty lit frame, and the
app fills it at runtime from a picture held on that person's own device.

_portrait() below will texture a frame if it is handed a path that exists,
which is how the preview images are made - those are sent straight to the
person and never committed. With no path it renders the empty frame, which
is what the committed room will show.
"""
import math
import json
import os

import bpy

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

import lib
import style as ST

# The hall: 9 m across, 15 m deep, 4.8 m to the ceiling.
HW, DEPTH, H = 4.5, 15.0, 4.8
DOOR_W, DOOR_H = 2.45, 3.85     # "very large" - these are nearly 4 m tall
PIER = 0.55                      # the pier between the two doors
FRAME_W, FRAME_H = 1.32, 1.76
DOOR_Y = DEPTH / 2 - 0.30        # leaf centre; the leaf is 0.16 thick
DOOR_FACE = DOOR_Y - 0.08        # the surface you touch


def _portrait(name, path, cx, cz, w, h, frame_mat, lit=0.55, y=None):
    """A framed portrait on the far wall, facing the camera down the hall.

    With a readable path the picture goes in; without one the panel is a
    softly lit blank, which is what the public repository renders.
    """
    if y is None:
        y = DOOR_Y - 0.10
    lib.box(name + '-frame', cx, y + 0.028, cz, w + 0.14, 0.05, h + 0.14,
            frame_mat, bevel=0.006)

    mesh = bpy.data.meshes.new(name)
    ob = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(ob)
    mesh.from_pydata(
        [(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)],
        [], [(0, 1, 2, 3)])
    mesh.uv_layers.new(name='UVMap')
    uv = mesh.uv_layers[0].data
    for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))):
        uv[i].uv = c
    ob.location = (cx, y, cz)

    mat = bpy.data.materials.new(name + '-mat')
    mat.use_nodes = True
    nt = mat.node_tree
    # Removing nodes one by one invalidates Python references to the ones
    # left behind, so the output node has to be made after the clear, not
    # kept across it.
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    em = nt.nodes.new('ShaderNodeEmission')
    em.inputs['Strength'].default_value = lit
    if path and os.path.exists(path):
        tex = nt.nodes.new('ShaderNodeTexImage')
        tex.image = bpy.data.images.load(path)
        nt.links.new(tex.outputs['Color'], em.inputs['Color'])
    else:
        em.inputs['Color'].default_value = (0.70, 0.74, 0.82, 1.0)
        em.inputs['Strength'].default_value = lit * 0.65
    nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
    ob.data.materials.append(mat)
    return ob


def who_path(me, sup, sgn):
    """Left-hand door is yours, right-hand door is your supervisor's."""
    return me if sgn < 0 else sup


def _shell(floor, wall, ceil):
    """Four walls, a floor and a ceiling. Rectangular, not a drum."""
    lib.box('floor', 0, 0, -0.08, HW * 2, DEPTH, 0.16, floor, bevel=0.0)
    lib.box('ceil', 0, 0, H + 0.08, HW * 2, DEPTH, 0.16, ceil, bevel=0.0)
    for s in (-1, 1):
        lib.box('side', s * (HW + 0.09), 0, H / 2, 0.18, DEPTH, H, wall, bevel=0.0)
    lib.box('far', 0, DEPTH / 2 + 0.09, H / 2, HW * 2, 0.18, H, wall, bevel=0.0)
    lib.box('near', 0, -DEPTH / 2 - 0.09, H / 2, HW * 2, 0.18, H, wall, bevel=0.0)


def _doors(leaf, reveal, frame_mat, me, sup, lit=0.55, pier_mat=None):
    """Two very large doors at the far end, with a lit gap between them."""
    y = DOOR_Y
    for s, who in ((-1, me), (1, sup)):
        cx = s * (PIER / 2 + DOOR_W / 2)
        lib.box('door', cx, y, DOOR_H / 2, DOOR_W, 0.16, DOOR_H, leaf, bevel=0.010)
        # a hairline of light all the way round each leaf, so it reads as a
        # door that opens rather than a panel that is part of the wall
        for ox, oz, sx, sz in ((0, DOOR_H, DOOR_W + 0.10, 0.030),
                               (-(DOOR_W / 2 + 0.035), DOOR_H / 2, 0.030, DOOR_H),
                               (DOOR_W / 2 + 0.035, DOOR_H / 2, 0.030, DOOR_H)):
            lib.box('seam', cx + ox, y - 0.06, oz, sx, 0.025, sz, reveal, bevel=0.0)
        _portrait('portrait', who, cx, DOOR_H * 0.58, FRAME_W, FRAME_H,
                  frame_mat, lit)
    # The pier is solid, with a hairline either side. Lit whole, a 0.55 by
    # 3.85 m slab of emission is the brightest thing in the room by far.
    lib.box('pier', 0, y + 0.01, DOOR_H / 2, PIER, 0.18, DOOR_H,
            pier_mat or leaf, bevel=0.008)


def gallery(me=None, sup=None):
    """Warm stone and bronze. A long gallery that happens to end in doors.

    The quietest of the three: travertine, a bronze inlay down the floor,
    and a picture light over each portrait, as if the pair of you were
    already hanging in an institution.
    """
    lib.night(ambient=0.011)
    ST.world('onyx')
    floor = lib.stone('ent-floor', (0.115, 0.105, 0.095), 0.22, bump=0.10)
    wall = lib.stone('ent-trav', (0.47, 0.425, 0.355), 0.52, bump=0.40)
    ceil = lib.matte('ent-ceil', (0.105, 0.098, 0.090), 0.82)
    bronze = lib.metal('ent-bronze', (0.60, 0.44, 0.24), 0.26)
    warm = lib.glow('ent-warm', (1.0, 0.86, 0.62), 1.6)
    _shell(floor, wall, ceil)

    # bronze pilasters down both side walls, lit from behind
    for i in range(7):
        y = -DEPTH / 2 + 1.5 + i * 2.0
        for s in (-1, 1):
            lib.box('pil', s * (HW - 0.14), y, H / 2, 0.26, 0.30, H, bronze,
                    bevel=0.010)
            lib.box('pil-lx', s * (HW - 0.32), y, 1.05, 0.035, 0.10, 1.75,
                    lib.glow('pil-g', (1.0, 0.84, 0.58), 1.1), bevel=0.0)
    # a bronze inlay running the length of the floor, to the doors
    lib.box('inlay', 0, 0, 0.004, 0.16, DEPTH - 1.0, 0.02, bronze, bevel=0.0)
    # a long slot in the ceiling
    lib.box('slot', 0, 0, H - 0.05, 0.42, DEPTH - 2.2,
            0.06, lib.glow('ent-slot', (1.0, 0.89, 0.70), 1.3), bevel=0.0)
    _doors(lib.metal('leaf-br', (0.30, 0.225, 0.135), 0.30), warm, bronze,
           me, sup, lit=0.62)
    # a picture light over each portrait
    for s in (-1, 1):
        cx = s * (PIER / 2 + DOOR_W / 2)
        lib.box('plight', cx, DEPTH / 2 - 0.42, DOOR_H * 0.60 + FRAME_H / 2 + 0.26,
                FRAME_W + 0.3, 0.12, 0.07,
                lib.glow('plight-g', (1.0, 0.88, 0.66), 2.6), bevel=0.0)
    runner = lib.matte('ent-runner', (0.185, 0.135, 0.105), 0.94)
    lib.box('runner', 0, -0.6, 0.012, 2.5, DEPTH - 4.6, 0.025, runner, bevel=0.0)
    seat = lib.matte('ent-seat', (0.20, 0.165, 0.140), 0.86)
    for s_ in (-1, 1):
        lib.box('bench', s_ * 2.95, -2.4, 0.22, 0.56, 2.1, 0.44, seat, bevel=0.03)
        lib.box('bench-br', s_ * 2.95, -2.4, 0.455, 0.60, 2.16, 0.04, bronze,
                bevel=0.0)
        # A slim torchere either side of the doors. Stacked spheres read
        # as a topiary cone, which is not what this hall is.
        lib.cyl('torch-base', 0.21, 0.05, (s_ * 3.15, 5.0, 0.03), bronze, verts_n=32)
        lib.cyl('torch-stem', 0.045, 2.05, (s_ * 3.15, 5.0, 1.05), bronze, verts_n=20)
        lib.cyl('torch-cup', 0.17, 0.26, (s_ * 3.15, 5.0, 2.20), bronze,
                verts_n=32, bevel=0.01)
        lib.cyl('torch-lit', 0.145, 0.05, (s_ * 3.15, 5.0, 2.34),
                lib.glow('torch-g', (1.0, 0.87, 0.64), 7.0), verts_n=32)
    lib.camera((0.0, -DEPTH / 2 + 1.25, 1.62), (0.0, DEPTH / 2, 1.90), lens=27.0)
    return 0.62


def causeway(me=None, sup=None):
    """Steel, dark mirror and one line of light on the floor.

    The futuristic one. Ribbed brushed steel, a channel of light let into
    the floor that runs the length of the hall and stops at the doors, and
    two door leaves that glow white from their own edges.
    """
    lib.night(ambient=0.008)
    ST.world('obsidian')
    floor = lib.metal('cw-floor', (0.075, 0.080, 0.090), 0.10)
    wall = lib.metal('cw-steel', (0.235, 0.245, 0.265), 0.34)
    ceil = lib.matte('cw-ceil', (0.065, 0.068, 0.075), 0.86)
    cool = lib.glow('cw-cool', (0.88, 0.94, 1.0), 2.2)
    _shell(floor, wall, ceil)

    # horizontal ribs with a lit reveal under each
    for i in range(9):
        z = 0.55 + i * 0.46
        for s in (-1, 1):
            lib.box('rib', s * (HW - 0.10), 0, z, 0.19, DEPTH - 0.6, 0.30,
                    wall, bevel=0.008)
            lib.box('rib-lx', s * (HW - 0.22), 0, z - 0.185, 0.05, DEPTH - 1.2,
                    0.035, lib.glow('rib-g', (0.86, 0.93, 1.0), 0.9), bevel=0.0)
    # the causeway itself
    lib.box('channel', 0, -0.4, 0.012, 0.52, DEPTH - 2.6, 0.03,
            lib.glow('cw-ch', (0.90, 0.95, 1.0), 1.5), bevel=0.0)
    lib.box('cw-slot', 0, 0, H - 0.04, 0.60, DEPTH - 1.6, 0.05,
            lib.glow('cw-sl', (0.90, 0.95, 1.0), 1.1), bevel=0.0)
    _doors(lib.glow('leaf-lit', (0.93, 0.96, 1.0), 0.30), cool,
           lib.metal('cw-fr', (0.40, 0.415, 0.44), 0.22), me, sup, lit=0.52,
           pier_mat=lib.metal('cw-pier', (0.085, 0.090, 0.100), 0.26))
    lib.camera((0.0, -DEPTH / 2 + 1.10, 1.55), (0.0, DEPTH / 2, 1.85), lens=25.0)
    return 0.52


def atrium(me=None, sup=None):
    """Two lit monoliths standing free, with the night campus behind them.

    The end wall is glass instead of stone, so the doors are silhouetted
    against the mountains and the dark, and they stand forward of the wall
    rather than being cut into it - two slabs you walk up to and touch.
    """
    lib.night(ambient=0.016)
    ST.world('terrace')
    ST.mountains(seed=7)
    ST.moon(elevation=16.0, rotation=208.0, strength=1.4)
    floor = lib.stone('at-floor', (0.095, 0.098, 0.105), 0.16, bump=0.07)
    wall = lib.stone('at-wall', (0.26, 0.245, 0.225), 0.46, bump=0.30)
    ceil = lib.matte('at-ceil', (0.085, 0.085, 0.092), 0.84)
    lib.box('floor', 0, 0, -0.08, HW * 2, DEPTH, 0.16, floor, bevel=0.0)
    lib.box('ceil', 0, 0, H + 0.08, HW * 2, DEPTH, 0.16, ceil, bevel=0.0)
    for s in (-1, 1):
        lib.box('side', s * (HW + 0.09), 0, H / 2, 0.18, DEPTH, H, wall, bevel=0.0)
    lib.box('near', 0, -DEPTH / 2 - 0.09, H / 2, HW * 2, 0.18, H, wall, bevel=0.0)

    # the far end is glazed: mullions and glass, the night beyond
    glass = lib.glazing('at-glass', (0.80, 0.86, 0.90), 0.012)
    dark = lib.matte('at-mull', (0.045, 0.047, 0.052), 0.60)
    lib.box('glass', 0, DEPTH / 2, H / 2, HW * 2, 0.04, H, glass, bevel=0.0)
    for i in range(7):
        x = -HW + 0.4 + i * (HW * 2 - 0.8) / 6
        lib.box('mull', x, DEPTH / 2, H / 2, 0.10, 0.14, H, dark, bevel=0.0)
    lib.box('transom', 0, DEPTH / 2, 2.55, HW * 2, 0.12, 0.10, dark, bevel=0.0)

    # the two doors stand free, 1.6 m in front of the glass, lit from behind
    bronze = lib.metal('at-fr', (0.58, 0.47, 0.30), 0.26)
    leaf = lib.stone('at-leaf', (0.175, 0.165, 0.155), 0.30, bump=0.16)
    for s, who in ((-1, me), (1, sup)):
        cx = s * (PIER / 2 + DOOR_W / 2)
        y = DEPTH / 2 - 1.65
        lib.box('mono', cx, y, DOOR_H / 2, DOOR_W, 0.26, DOOR_H, leaf, bevel=0.014)
        lib.box('backlight', cx, y + 0.34, DOOR_H / 2, DOOR_W + 0.5, 0.05,
                DOOR_H + 0.4, lib.glow('at-back', (1.0, 0.88, 0.66), 1.5),
                bevel=0.0)
        lib.box('base', cx, y, 0.05, DOOR_W + 0.34, 0.62, 0.10, bronze, bevel=0.0)
        _portrait('portrait', who, cx, DOOR_H * 0.60, FRAME_W, FRAME_H, bronze,
                  0.60).location = (cx, y - 0.16, DOOR_H * 0.60)
    # the campus beyond the glass
    far = lib.matte('at-far', (0.030, 0.034, 0.045), 0.88)
    lib.box('ground', 0, DEPTH / 2 + 34, -0.35, 150, 70, 0.6, far, bevel=0.0)
    for dx, dy, w, hh, lit in ((-11.5, 17, 5.4, 6.2, 0.42), (9.0, 22, 6.8, 8.4, 0.34),
                               (-3.0, 33, 9.0, 5.0, 0.26), (17.0, 41, 7.4, 11.0, 0.22)):
        y2 = DEPTH / 2 + dy
        lib.cyl('wing', w / 2, hh, (dx, y2, hh / 2), far, verts_n=26)
        for k in range(3):
            lib.cyl('wing-lx', w / 2 + 0.05, 0.16,
                    (dx, y2, hh * (0.26 + k * 0.26)),
                    lib.glow('wing-g', (1.0, 0.88, 0.70), lit), verts_n=26)
    lib.box('at-slot', 0, -1.0, H - 0.05, 0.50, DEPTH - 5.2, 0.06,
            lib.glow('at-sl', (1.0, 0.90, 0.74), 1.0), bevel=0.0)
    lib.camera((0.0, -DEPTH / 2 + 1.30, 1.60), (0.0, DEPTH / 2 - 1.0, 2.00),
               lens=25.0)
    return 0.58



# ---------------------------------------------------------------------------
# The first three were all the same room: a box with two doors at the end.
# These two are not corridors. One is a flooded stone chamber with the whole
# molecule hanging over it; the other is a cavern of falling light. In both
# the portraits are ABOVE the doors, not on them.
# ---------------------------------------------------------------------------

def reliquary(me=None, sup=None):
    """A flooded stone chamber with the molecule suspended over the water.

    Eight metres to the ceiling, a black pool either side of a stone
    causeway, and sumatriptan succinate hanging in gold above it, lit, so
    that the molecule, the doors and both portraits all come back off the
    water. You walk up the middle of it to the doors.
    """
    from rooms import signin

    W, D, HH = 5.4, 14.5, 8.2        # half-width, depth, height
    DH, DW = 4.30, 2.60              # door height, leaf width
    PIER_W = 0.70
    y_door = D / 2 - 0.34

    lib.night(ambient=0.013)
    ST.world('onyx')

    rock = lib.stone('rq-rock', (0.225, 0.200, 0.170), 0.62, bump=0.70)
    dark = lib.stone('rq-dark', (0.105, 0.094, 0.082), 0.55, bump=0.50)
    bronze = lib.metal('rq-bronze', (0.62, 0.45, 0.24), 0.24)
    # still black water: a dielectric this smooth is a mirror that keeps
    # its own darkness, which a metal shader cannot do
    water = lib.stone('rq-water', (0.016, 0.019, 0.024), 0.018, bump=0.0)

    lib.box('pool', 0, 0, -0.12, W * 2, D, 0.24, water, bevel=0.0)
    lib.box('ceil', 0, 0, HH + 0.1, W * 2, D, 0.2, dark, bevel=0.0)
    for sgn in (-1, 1):
        lib.box('side', sgn * (W + 0.1), 0, HH / 2, 0.2, D, HH, rock, bevel=0.0)
    lib.box('far', 0, D / 2 + 0.1, HH / 2, W * 2, 0.2, HH, rock, bevel=0.0)
    lib.box('near', 0, -D / 2 - 0.1, HH / 2, W * 2, 0.2, HH, rock, bevel=0.0)

    # the causeway: a stone walk 2.6 m wide, 120 mm clear of the water
    lib.box('walk', 0, -0.9, 0.06, 2.60, D - 2.2, 0.12,
            lib.stone('rq-walk', (0.195, 0.175, 0.152), 0.40, bump=0.30),
            bevel=0.0)
    lib.box('walk-edge', 0, -0.9, 0.125, 2.72, D - 2.2, 0.025, bronze, bevel=0.0)
    # a line of light just above the water either side of the walk, so the
    # pool has something to reflect and reads as water rather than as floor
    for sgn in (-1, 1):
        lib.box('pool-lx', sgn * 1.62, -0.9, 0.105, 0.05, D - 3.0, 0.02,
                lib.glow('rq-pool', (1.0, 0.82, 0.54), 2.2), bevel=0.0)

    # courses of rough stone up both walls, each grazed from beneath
    for i in range(4):
        z = 0.80 + i * 1.95
        for sgn in (-1, 1):
            lib.box('course', sgn * (W - 0.16), 0, z, 0.34, D - 0.4, 1.45,
                    rock, bevel=0.03)
            lib.box('graze', sgn * (W - 0.38), 0, z - 0.75, 0.05, D - 1.6, 0.03,
                    lib.glow('rq-graze', (1.0, 0.76, 0.46), 0.75), bevel=0.0)

    # the molecule, 4.6 x 5.6 m, hanging over the water
    signin._molecule(scale=0.44, z=HH - 1.75, y=-0.6, drug_only=False, lit=True)
    for k in range(5):
        lib.cyl('hang', 0.010, 0.70, (-2.3 + k * 1.15, -0.6, HH - 0.42),
                bronze, verts_n=8)

    # the portal, and the two leaves in it
    lib.box('portal', 0, D / 2 - 0.22, (DH + 2.3) / 2,
            DW * 2 + PIER_W + 1.3, 0.34, DH + 2.3, dark, bevel=0.04)
    leaf = lib.metal('rq-leaf', (0.255, 0.180, 0.100), 0.32)
    seam = lib.glow('rq-seam', (1.0, 0.80, 0.50), 2.0)
    for sgn in (-1, 1):
        cx = sgn * (PIER_W / 2 + DW / 2)
        lib.box('leaf', cx, y_door, DH / 2, DW, 0.18, DH, leaf, bevel=0.012)
        for ox, oz, sx, sz in ((0, DH, DW + 0.10, 0.030),
                               (-(DW / 2 + 0.04), DH / 2, 0.030, DH),
                               (DW / 2 + 0.04, DH / 2, 0.030, DH)):
            lib.box('seam', cx + ox, y_door - 0.10, oz, sx, 0.025, sz, seam,
                    bevel=0.0)
        # ABOVE the door: a lit recess holding the portrait
        zc = DH + 0.30 + 1.05
        lib.box('niche', cx, D / 2 - 0.30, zc, 1.94, 0.26, 2.55, dark, bevel=0.02)
        lib.box('niche-lx', cx, D / 2 - 0.50, zc + 1.33, 1.78, 0.20, 0.05,
                lib.glow('rq-niche', (1.0, 0.86, 0.62), 3.0), bevel=0.0)
        _portrait('portrait', who_path(me, sup, sgn), cx, zc, 1.52, 2.03,
                  bronze, 0.95, y=D / 2 - 0.44)
    lib.box('pier', 0, y_door + 0.02, DH / 2, PIER_W, 0.20, DH, dark, bevel=0.01)

    lib.camera((0.0, -D / 2 + 0.7, 1.80), (0.0, D / 2, 2.85), lens=22.0)
    return 1.05


def cascade(me=None, sup=None):
    """A cavern of falling light over black mirror, and a wall of lit onyx.

    Four hundred glass rods hang from the ceiling at every length, lit at
    the tip, so the whole upper half of the room is weather. The end wall
    is one slab of backlit onyx with two voids cut out of it for the doors,
    and each portrait floats above its door in a halo with no frame at all.
    """
    import random

    W, D, HH = 4.8, 15.0, 7.5
    DH, DW = 4.10, 2.55
    PIER_W = 0.80
    y_wall = D / 2 - 0.30

    lib.night(ambient=0.009)
    ST.world('obsidian')

    mirror = lib.stone('cs-floor', (0.022, 0.024, 0.030), 0.022, bump=0.0)
    wall = lib.matte('cs-wall', (0.045, 0.047, 0.055), 0.80)
    steel = lib.metal('cs-steel', (0.42, 0.435, 0.47), 0.22)
    lib.box('floor', 0, 0, -0.1, W * 2, D, 0.2, mirror, bevel=0.0)
    lib.box('ceil', 0, 0, HH + 0.1, W * 2, D, 0.2, wall, bevel=0.0)
    for sgn in (-1, 1):
        lib.box('side', sgn * (W + 0.1), 0, HH / 2, 0.2, D, HH, wall, bevel=0.0)
    lib.box('near', 0, -D / 2 - 0.1, HH / 2, W * 2, 0.2, HH, wall, bevel=0.0)
    # a graze up each side wall, or the hall reads as two black voids
    for sgn in (-1, 1):
        lib.box('side-lx', sgn * (W - 0.14), -1.0, 0.045, 0.06, D - 3.0, 0.03,
                lib.glow('cs-side', (0.84, 0.90, 1.0), 1.6), bevel=0.0)

    # the weather: 420 rods, longest at the back, lit only at the tip, so
    # the light reads as a cloud of points and not as a ceiling of lamps
    rod = lib.glazing('cs-rod', (0.80, 0.88, 0.96), 0.02)
    tip = lib.glow('cs-tip', (0.86, 0.93, 1.0), 6.0)
    rng = random.Random(19)
    for i in range(420):
        x = rng.uniform(-W + 0.35, W - 0.35)
        y = rng.uniform(-D / 2 + 0.9, D / 2 - 2.6)
        drop = rng.uniform(0.70, 4.10) * (0.92 - 0.42 * (y + D / 2) / D)
        top = HH - 0.12
        lib.cyl('rod', 0.019, drop, (x, y, top - drop / 2), rod, verts_n=8)
        lib.cyl('rod-tip', 0.027, 0.085, (x, y, top - drop - 0.03), tip,
                verts_n=8)

    # the end wall: one slab of onyx, lit from behind
    onyx = ST.onyx('cs-onyx', warm=(0.50, 0.14, 0.03), pale=(1.0, 0.62, 0.26),
                   strength=1.1)
    lib.box('onyx', 0, D / 2 + 0.02, HH / 2, W * 2, 0.10, HH, onyx, bevel=0.0)
    lib.box('onyx-back', 0, D / 2 + 0.26, HH / 2, W * 2 - 0.4, 0.06, HH - 0.5,
            lib.glow('cs-back', (1.0, 0.72, 0.40), 0.9), bevel=0.0)

    # two voids cut into it, with the leaves set back inside
    # Pure matte near-black rendered as two holes in the wall. A dark
    # metal with some sheen reads as a leaf you would put a hand on.
    leaf = lib.metal('cs-leaf', (0.085, 0.090, 0.105), 0.30)
    seam = lib.glow('cs-seam', (0.90, 0.95, 1.0), 3.0)
    for sgn in (-1, 1):
        cx = sgn * (PIER_W / 2 + DW / 2)
        lib.box('reveal', cx, y_wall + 0.16, DH / 2, DW + 0.34, 0.42,
                DH + 0.34, wall, bevel=0.0)
        lib.box('leaf', cx, y_wall + 0.02, DH / 2, DW, 0.16, DH, leaf,
                bevel=0.010)
        # a touch plate, so it is obvious which part of the door you press
        lib.box('touch', cx, y_wall - 0.085, 1.08, 0.46, 0.02, 0.46,
                lib.glow('cs-touch', (0.88, 0.94, 1.0), 1.2), bevel=0.0)
        for ox, oz, sx, sz in ((0, DH, DW + 0.08, 0.026),
                               (-(DW / 2 + 0.03), DH / 2, 0.026, DH),
                               (DW / 2 + 0.03, DH / 2, 0.026, DH)):
            lib.box('seam', cx + ox, y_wall - 0.08, oz, sx, 0.022, sz, seam,
                    bevel=0.0)
        # ABOVE the door: the portrait floats on a halo, no frame
        zc = DH + 0.42 + 1.00
        lib.box('halo', cx, D / 2 - 0.06, zc, 2.34, 0.05, 2.92,
                lib.glow('cs-halo', (1.0, 0.93, 0.84), 0.70), bevel=0.0)
        lib.box('shelf', cx, D / 2 - 0.34, zc - 1.42, 1.90, 0.34, 0.07, steel,
                bevel=0.01)
        _portrait('portrait', who_path(me, sup, sgn), cx, zc, 1.66, 2.21,
                  steel, 1.05, y=D / 2 - 0.24)
    lib.box('pier', 0, y_wall + 0.04, DH / 2, PIER_W, 0.22, DH, wall, bevel=0.0)

    lib.camera((0.0, -D / 2 + 0.6, 1.80), (0.0, D / 2, 2.45), lens=22.0)
    return 0.50





# ---------------------------------------------------------------------------
# Grand halls. The five before these were rooms nine metres wide and seven
# high, which is why they read as cheap: at that size there is nothing for
# the eye to measure against and nothing to fill. These are buildings -
# twenty-six to thirty metres across, forty-five deep, nineteen to twenty-two
# to the ceiling, with colonnades, a stair, and doors nine to eleven metres
# tall. Grandeur is scale plus quantity; neither alone does it.
# ---------------------------------------------------------------------------

def _coffers(w_half, y0, y1, z, nx, ny, deep, shell, lit, strength):
    """A deep coffered ceiling. A flat slab at nineteen metres reads as a
    lid; four hundred lit caissons read as a ceiling."""
    gx = (w_half * 2 - 1.6) / nx
    gy = (y1 - y0) / ny
    for i in range(nx):
        cx = -w_half + 0.8 + gx * (i + 0.5)
        for j in range(ny):
            cy = y0 + gy * (j + 0.5)
            lib.box('cof', cx, cy, z - deep / 2, gx - 0.30, gy - 0.30, deep,
                    shell, bevel=0.03)
            lib.box('cof-lx', cx, cy, z - 0.06, gx - 0.92, gy - 0.92, 0.07,
                    lib.glow('cof-g', lit, strength), bevel=0.0)


def _chandelier(x, y, z_top, drop, rad, bronze, bulb, n=26):
    """A ring of light on a long drop. Six of these set the height of a
    room better than any amount of cove lighting."""
    lib.cyl('ch-rod', 0.035, drop, (x, y, z_top - drop / 2), bronze, verts_n=10)
    ring = ST.light_ring(rad, 0.0, bronze, 0.16)
    ring.location = (x, y, z_top - drop)
    inner = ST.light_ring(rad * 0.58, 0.0, bronze, 0.12)
    inner.location = (x, y, z_top - drop + 0.42)
    for k in range(n):
        a = 2 * math.pi * k / n
        lib.ball('ch-b', 0.115, (x + rad * math.cos(a), y + rad * math.sin(a),
                                 z_top - drop - 0.17), bulb, subdiv=2)
    for k in range(n // 2):
        a = 2 * math.pi * k / (n // 2) + 0.2
        lib.ball('ch-i', 0.10,
                 (x + rad * 0.58 * math.cos(a), y + rad * 0.58 * math.sin(a),
                  z_top - drop + 0.26), bulb, subdiv=2)


def basilica(me=None, sup=None):
    """The great hall: a double colonnade, a coffered ceiling nineteen
    metres up, a broad stair, and two bronze doors nine metres tall.

    Twenty-eight fluted columns twelve metres high in two rows, six
    chandeliers hung between them, ten steps across sixteen metres of
    width up to a landing, and above each door a portrait four and a half
    metres wide in a bronze aedicule. Travertine, bronze and gold.
    """
    W, D, HH = 13.0, 36.0, 26.0
    COL_H, COL_R = 11.0, 0.86
    STEP_N, STEP_R, STEP_T = 10, 0.27, 0.62
    LAND = STEP_N * STEP_R                      # 2.70 m above the floor
    DH, DW, PIER_W = 9.4, 5.00, 4.60
    FW, FH = 4.90, 6.50                         # the portraits, in metres

    lib.night(ambient=0.016)
    ST.world('onyx')

    trav = lib.stone('ba-trav', (0.455, 0.410, 0.340), 0.48, bump=0.42)
    pale = lib.stone('ba-pale', (0.530, 0.482, 0.405), 0.44, bump=0.36)
    dark = lib.stone('ba-dark', (0.135, 0.120, 0.102), 0.55, bump=0.40)
    floor = ST.marble('ba-floor', (0.125, 0.112, 0.098), (0.33, 0.29, 0.24),
                      rough=0.055, scale=2.2)
    bronze = lib.metal('ba-bronze', (0.64, 0.47, 0.25), 0.22)
    gold = lib.metal('ba-gold', (0.76, 0.60, 0.28), 0.16)
    bulb = lib.glow('ba-bulb', (1.0, 0.84, 0.58), 11.0)

    lib.box('floor', 0, 0, -0.2, W * 2, D, 0.4, floor, bevel=0.0)
    for sgn in (-1, 1):
        lib.box('side', sgn * (W + 0.3), 0, HH / 2, 0.6, D, HH, trav, bevel=0.0)
    lib.box('near', 0, -D / 2 - 0.3, HH / 2, W * 2, 0.6, HH, trav, bevel=0.0)
    lib.box('ceil', 0, 0, HH + 0.3, W * 2, D, 0.6, dark, bevel=0.0)
    _coffers(W, -D / 2 + 0.6, D / 2 - 0.6, HH, 7, 15, 0.85, pale,
             (1.0, 0.88, 0.66), 0.85)

    # a bronze border let into the marble, the length of the nave
    for sgn in (-1, 1):
        lib.box('inlay', sgn * 7.1, -2.0, 0.006, 0.22, D - 8.0, 0.02, bronze,
                bevel=0.0)

    # the colonnade: fourteen a side, base, fluted shaft, capital
    for i in range(12):
        y = -D / 2 + 3.0 + i * 2.80
        for sgn in (-1, 1):
            x = sgn * 8.45
            lib.box('col-base', x, y, 0.26, 2.30, 2.30, 0.52, pale, bevel=0.03)
            lib.box('col-plinth', x, y, 0.60, 2.00, 2.00, 0.18, pale, bevel=0.02)
            lib.cyl('col', COL_R, COL_H, (x, y, 0.69 + COL_H / 2), pale,
                    verts_n=40)
            for f in range(16):           # flutes
                a = 2 * math.pi * f / 16
                lib.cyl('flute', 0.075, COL_H - 0.3,
                        (x + COL_R * math.cos(a), y + COL_R * math.sin(a),
                         0.84 + COL_H / 2), trav, verts_n=8)
            lib.cyl('col-neck', COL_R * 1.06, 0.22,
                    (x, y, 0.69 + COL_H + 0.11), bronze, verts_n=40)
            lib.box('col-cap', x, y, 0.69 + COL_H + 0.60, 2.35, 2.35, 0.78,
                    bronze, bevel=0.05)
    # the entablature the columns carry
    for sgn in (-1, 1):
        x = sgn * 8.45
        lib.box('arch', x, 0, 13.35, 2.60, D - 2.0, 0.70, pale, bevel=0.04)
        lib.box('arch-br', x, 0, 13.74, 2.72, D - 2.0, 0.10, bronze, bevel=0.0)
        # above the entablature the wall now runs on up to twenty-six
        lib.box('attic', x, 0, 20.1, 2.20, D - 2.0, 12.0, trav, bevel=0.0)
        lib.box('arch-lx', sgn * 7.05, 0, 13.00, 0.10, D - 4.0, 0.05,
                lib.glow('ba-cove', (1.0, 0.86, 0.60), 2.6), bevel=0.0)

    for k in range(4):
        for sgn in (-1, 1):
            _chandelier(sgn * 5.0, -D / 2 + 5.5 + k * 5.6, HH - 0.9, 4.1,
                        1.75, bronze, bulb, n=22)

    # the stair, right across the hall
    for i in range(STEP_N):
        y = D / 2 - 6.4 + i * STEP_T
        lib.box('step', 0, y, STEP_R * (i + 0.5), 16.4, STEP_T,
                STEP_R * (i + 1), pale, bevel=0.012)
        lib.box('nose', 0, y - STEP_T / 2 + 0.03, STEP_R * (i + 1) - 0.02,
                16.4, 0.07, 0.03, bronze, bevel=0.0)
    lib.box('landing', 0, D / 2 - 1.6, LAND - 0.3, 16.4, 3.4, 0.6, pale,
            bevel=0.02)

    # the far wall, the portal, the doors
    lib.box('far', 0, D / 2 + 0.3, HH / 2, W * 2, 0.6, HH, trav, bevel=0.0)
    lib.box('portal', 0, D / 2 - 0.45, LAND + (DH + 7.4) / 2,
            DW * 2 + PIER_W + 4.4, 0.55, DH + 7.4, pale, bevel=0.06)
    leaf = lib.metal('ba-leaf', (0.265, 0.190, 0.105), 0.30)
    seam = lib.glow('ba-seam', (1.0, 0.82, 0.52), 1.8)
    y_door = D / 2 - 0.78
    for sgn in (-1, 1):
        cx = sgn * (PIER_W / 2 + DW / 2)
        lib.box('leaf', cx, y_door, LAND + DH / 2, DW, 0.26, DH, leaf,
                bevel=0.02)
        for r in range(5):               # panelled, like a real bronze door
            for c in (-1, 1):
                lib.box('panel', cx + c * DW * 0.235,
                        y_door - 0.14, LAND + 0.75 + r * 1.62,
                        DW * 0.40, 0.05, 1.28, bronze, bevel=0.02)
        for ox, oz, sx, sz in ((0, DH, DW + 0.22, 0.07),
                               (-(DW / 2 + 0.09), DH / 2, 0.07, DH),
                               (DW / 2 + 0.09, DH / 2, 0.07, DH)):
            lib.box('seam', cx + ox, y_door - 0.15, LAND + oz, sx, 0.05, sz,
                    seam, bevel=0.0)
        lib.box('door-arch', cx, D / 2 - 0.72, LAND + DH + 0.45, DW + 0.9,
                0.42, 0.78, bronze, bevel=0.05)

        # ABOVE the door: a bronze aedicule holding a 4.6 by 6.1 m portrait
        zc = LAND + DH + 0.9 + FH / 2 + 0.35
        lib.box('aed', cx, D / 2 - 0.62, zc, FW + 1.1, 0.40, FH + 1.1, dark,
                bevel=0.05)
        lib.box('aed-br', cx, D / 2 - 0.80, zc, FW + 0.7, 0.22, FH + 0.7,
                bronze, bevel=0.04)
        lib.box('aed-cor', cx, D / 2 - 0.92, zc + FH / 2 + 0.72, FW + 1.4,
                0.55, 0.44, bronze, bevel=0.05)
        for k in range(3):
            lib.box('aed-lx', cx + (k - 1) * FW * 0.36, D / 2 - 1.08,
                    zc + FH / 2 + 0.38, 1.5, 0.26, 0.10,
                    lib.glow('ba-aed', (1.0, 0.88, 0.64), 6.0), bevel=0.0)
        _portrait('portrait', who_path(me, sup, sgn), cx, zc, FW, FH, gold,
                  1.05, y=D / 2 - 1.02)
    lib.box('pier', 0, y_door + 0.04, LAND + DH / 2, PIER_W, 0.30, DH, pale,
            bevel=0.03)

    # a balustrade either side of the stair, for scale
    for sgn in (-1, 1):
        lib.box('bal', sgn * 8.5, D / 2 - 4.3, LAND * 0.60, 0.55, 4.6,
                LAND * 1.2, pale, bevel=0.03, rz=0.0)
        lib.box('bal-top', sgn * 8.5, D / 2 - 4.3, LAND * 1.2 + 0.07, 0.75,
                4.8, 0.14, bronze, bevel=0.02)

    lib.camera((0.0, -D / 2 + 1.6, 1.68), (0.0, D / 2, 8.6), lens=18.0)
    return 0.70


def monument(me=None, sup=None):
    """The other kind of grand: no columns, no ornament, just mass.

    Thirty metres across, forty-eight deep, twenty-two to a coffered
    ceiling. Twenty monolithic piers of black granite seventeen metres
    tall, each with a light slot cut its full height, standing in two rows
    down a reflecting pool seven metres wide. Twelve steps the width of
    the hall. A wall of lit alabaster twenty-two metres high with two
    doors eleven metres tall cut into it, and the whole molecule hanging
    over the water at nine metres across.
    """
    from rooms import signin

    W, D, HH = 15.0, 34.0, 30.0
    PIER_S, PIER_H = 3.2, 17.0
    STEP_N, STEP_R, STEP_T = 12, 0.275, 0.70
    LAND = STEP_N * STEP_R                      # 3.30 m
    DH, DW, GAP = 11.2, 5.40, 3.60
    FW, FH = 5.20, 6.90

    lib.night(ambient=0.012)
    ST.world('obsidian')

    gran = lib.stone('mo-gran', (0.085, 0.088, 0.098), 0.34, bump=0.30)
    wall = lib.stone('mo-wall', (0.145, 0.148, 0.160), 0.52, bump=0.42)
    deck = lib.stone('mo-deck', (0.115, 0.118, 0.128), 0.14, bump=0.08)
    water = lib.stone('mo-water', (0.013, 0.016, 0.021), 0.016, bump=0.0)
    steel = lib.metal('mo-steel', (0.52, 0.535, 0.57), 0.18)
    cool = lib.glow('mo-cool', (0.86, 0.92, 1.0), 2.0)
    edge = lib.glow('mo-edge', (0.92, 0.96, 1.0), 12.0)

    lib.box('deck', 0, 0, -0.2, W * 2, D, 0.4, deck, bevel=0.0)
    lib.box('pool', 0, -3.0, -0.10, 7.0, 22.0, 0.26, water, bevel=0.0)
    for sgn in (-1, 1):                          # the pool coping
        lib.box('coping', sgn * 3.62, -3.0, 0.045, 0.34, 22.0, 0.13, steel,
                bevel=0.01)
        lib.box('coping-lx', sgn * 3.44, -3.0, 0.085, 0.05, 21.0, 0.02,
                lib.glow('mo-cope', (0.88, 0.94, 1.0), 2.4), bevel=0.0)
    for sgn in (-1, 1):
        lib.box('side', sgn * (W + 0.35), 0, HH / 2, 0.7, D, HH, wall, bevel=0.0)
    lib.box('near', 0, -D / 2 - 0.35, HH / 2, W * 2, 0.7, HH, wall, bevel=0.0)
    lib.box('ceil', 0, 0, HH + 0.35, W * 2, D, 0.7, gran, bevel=0.0)
    _coffers(W, -D / 2 + 0.8, D / 2 - 0.8, HH, 6, 14, 1.10, wall,
             (0.88, 0.93, 1.0), 0.70)

    # twenty piers, each with a slot of light its full height
    for i in range(7):
        y = -D / 2 + 3.6 + i * 4.0
        for sgn in (-1, 1):
            x = sgn * 9.6
            lib.box('pier', x, y, PIER_H / 2, PIER_S, PIER_S, PIER_H, gran,
                    bevel=0.05)
            lib.box('pier-slot', x - sgn * (PIER_S / 2 + 0.03), y,
                    PIER_H / 2 + 0.4, 0.07, 0.42, PIER_H - 1.6, cool,
                    bevel=0.0)
            lib.box('pier-cap', x, y, PIER_H + 0.22, PIER_S + 0.36,
                    PIER_S + 0.36, 0.44, steel, bevel=0.03)
            lib.box('pier-base', x, y, 0.16, PIER_S + 0.50, PIER_S + 0.50,
                    0.32, steel, bevel=0.03)

    # the molecule, nine metres across, hanging over the water
    signin._molecule(scale=0.78, z=10.2, y=-10.5, drug_only=False, lit=True)
    for k in range(7):
        lib.cyl('hang', 0.016, 12.0, (-2.9 + k * 0.96, -10.5, HH - 6.3),
                steel, verts_n=8)

    # the stair, right across thirty metres
    for i in range(STEP_N):
        y = D / 2 - 9.6 + i * STEP_T
        lib.box('step', 0, y, STEP_R * (i + 0.5), W * 2 - 2.2, STEP_T,
                STEP_R * (i + 1), deck, bevel=0.012)
        lib.box('nose', 0, y - STEP_T / 2 + 0.035, STEP_R * (i + 1) - 0.02,
                W * 2 - 2.2, 0.08, 0.035,
                lib.glow('mo-nose', (0.88, 0.94, 1.0), 0.9), bevel=0.0)
    lib.box('landing', 0, D / 2 - 0.9, LAND - 0.3, W * 2 - 2.2, 2.6, 0.6,
            deck, bevel=0.02)

    # the far wall: lit alabaster, twenty-two metres of it
    alab = ST.onyx('mo-alab', warm=(0.40, 0.42, 0.50), pale=(0.94, 0.95, 1.0),
                   strength=0.9)
    lib.box('far', 0, D / 2 + 0.35, HH / 2, W * 2, 0.7, HH, wall, bevel=0.0)
    lib.box('alab', 0, D / 2 - 0.08, HH / 2, W * 2 - 1.0, 0.16, HH - 0.6,
            alab, bevel=0.0)
    lib.box('alab-back', 0, D / 2 + 0.12, HH / 2, W * 2 - 2.0, 0.07, HH - 1.6,
            lib.glow('mo-back', (0.84, 0.90, 1.0), 0.50), bevel=0.0)
    lib.box('lintel', 0, D / 2 - 0.46, 25.6, W * 2 - 1.0, 0.70, 0.9, steel,
            bevel=0.04)

    # mid steel, not near-black: across thirty metres a dark leaf on a
    # dark wall is not a door, it is a gap where a door should be
    leaf = lib.metal('mo-leaf', (0.430, 0.445, 0.480), 0.20)
    y_door = D / 2 - 0.42
    for sgn in (-1, 1):
        cx = sgn * (GAP / 2 + DW / 2)
        lib.box('reveal', cx, D / 2 - 0.30, LAND + DH / 2, DW + 0.62, 0.62,
                DH + 0.62, steel, bevel=0.03)
        lib.box('leaf', cx, y_door, LAND + DH / 2, DW, 0.24, DH, leaf,
                bevel=0.02)
        for r in range(6):
            lib.box('rib', cx, y_door - 0.13, LAND + 0.95 + r * 1.78,
                    DW - 0.5, 0.06, 0.09, steel, bevel=0.0)
        for ox, oz, sx, sz in ((0, DH + 0.16, DW + 0.80, 0.26),
                               (-(DW / 2 + 0.27), DH / 2, 0.26, DH + 0.5),
                               (DW / 2 + 0.27, DH / 2, 0.26, DH + 0.5),
                               (0, 0.10, DW + 0.80, 0.20)):
            lib.box('seam', cx + ox, y_door - 0.16, LAND + oz, sx, 0.06, sz,
                    edge, bevel=0.0)
        lib.box('touch', cx, y_door - 0.16, LAND + 1.45, 0.78, 0.04, 0.78,
                lib.glow('mo-touch', (0.92, 0.96, 1.0), 3.2), bevel=0.0)

        # ABOVE the door: five metres of portrait, lit from a slot over it
        zc = LAND + DH + 1.0 + FH / 2
        lib.box('sur', cx, D / 2 - 0.22, zc, FW + 1.0, 0.34, FH + 1.0, gran,
                bevel=0.04)
        lib.box('sur-st', cx, D / 2 - 0.42, zc, FW + 0.5, 0.16, FH + 0.5,
                steel, bevel=0.02)
        lib.box('sur-lx', cx, D / 2 - 0.86, zc + FH / 2 + 0.52, FW + 0.2,
                0.34, 0.10, lib.glow('mo-sur', (0.92, 0.95, 1.0), 7.0),
                bevel=0.0)
        _portrait('portrait', who_path(me, sup, sgn), cx, zc, FW, FH, steel,
                  1.15, y=D / 2 - 0.58)
    lib.box('mull', 0, y_door + 0.10, LAND + DH / 2, GAP - 0.9, 0.26, DH,
            steel, bevel=0.02)

    lib.camera((0.0, -D / 2 + 1.5, 1.72), (0.0, D / 2, 9.2), lens=18.0)
    return 0.64




def imperial(me=None, sup=None):
    """A full-height atrium with two staircases, one to each door.

    Thirty-two metres wide, thirty to the vault - the height is the point.
    Three tiers of galleries down both sides on a colonnade, a wall of lit
    alabaster twenty-two metres high between the two doors, and two broad
    burgundy staircases, one rising to your door and one to his, so the
    two are separated by the width of the hall instead of sharing a pier.

    Six metres of clear wall stand above each portrait. The earlier halls
    put the portrait tops at 19.9 m and 22.4 m under ceilings of 19 m and
    22 m, so the slab cut straight across both faces.
    """
    from rooms import signin

    W, D, HH = 16.0, 34.0, 30.0
    ST_N, ST_R, ST_G = 18, 0.3333, 0.362      # eighteen steps to six metres
    LAND = ST_N * ST_R                        # 6.00 m
    DH, DW = 9.5, 6.00
    FW, FH = 5.60, 7.30
    SX = 9.5                                  # the two stairs, and the doors

    lib.night(ambient=0.018)
    ST.world('onyx')

    trav = lib.stone('im-trav', (0.470, 0.428, 0.358), 0.46, bump=0.40)
    pale = lib.stone('im-pale', (0.560, 0.512, 0.432), 0.42, bump=0.34)
    dark = lib.stone('im-dark', (0.120, 0.106, 0.092), 0.54, bump=0.38)
    floor = ST.marble('im-floor', (0.150, 0.132, 0.115), (0.38, 0.33, 0.27),
                      rough=0.060, scale=3.0)
    wine = lib.matte('im-wine', (0.175, 0.030, 0.052), 0.76)
    bronze = lib.metal('im-bronze', (0.66, 0.48, 0.25), 0.21)
    gold = lib.metal('im-gold', (0.78, 0.62, 0.30), 0.15)
    bulb = lib.glow('im-bulb', (1.0, 0.85, 0.60), 10.0)

    lib.box('floor', 0, 0, -0.25, W * 2, D, 0.5, floor, bevel=0.0)
    for sgn in (-1, 1):
        lib.box('side', sgn * (W + 0.4), 0, HH / 2, 0.8, D, HH, trav, bevel=0.0)
    lib.box('near', 0, -D / 2 - 0.4, HH / 2, W * 2, 0.8, HH, trav, bevel=0.0)
    lib.box('back', 0, D / 2 + 0.4, HH / 2, W * 2, 0.8, HH, trav, bevel=0.0)
    lib.box('ceil', 0, 0, HH + 0.4, W * 2, D, 0.8, dark, bevel=0.0)
    _coffers(W, -D / 2 + 1.0, D / 2 - 1.0, HH, 6, 7, 1.40, pale,
             (1.0, 0.90, 0.70), 0.95)

    # three tiers of galleries down both sides, on a colonnade
    for t, zb in enumerate((7.2, 14.4, 21.6)):
        for sgn in (-1, 1):
            x = sgn * (W - 1.5)
            lib.box('gal', x, 0, zb, 3.0, D - 2.0, 0.55, pale, bevel=0.03)
            lib.box('gal-br', sgn * (W - 2.9), 0, zb + 0.30, 0.30, D - 2.0,
                    0.14, bronze, bevel=0.02)
            lib.box('gal-lx', sgn * (W - 2.85), 0, zb - 0.34, 0.08, D - 3.6,
                    0.05, lib.glow('im-cove', (1.0, 0.88, 0.64), 2.2),
                    bevel=0.0)
            for b in range(26):            # balustrade
                yy = -D / 2 + 1.6 + b * (D - 3.2) / 25
                lib.cyl('baluster', 0.075, 0.92,
                        (sgn * (W - 2.95), yy, zb + 0.74), pale, verts_n=10)
            lib.box('rail', sgn * (W - 2.95), 0, zb + 1.26, 0.34, D - 3.2,
                    0.16, bronze, bevel=0.02)
            for c in range(7):             # the columns carrying the tier
                yy = -D / 2 + 2.6 + c * (D - 5.2) / 6
                lib.cyl('gcol', 0.52, 6.0, (sgn * (W - 2.6), yy, zb - 3.3),
                        pale, verts_n=28)
                lib.box('gcap', sgn * (W - 2.6), yy, zb - 0.42, 1.40, 1.40,
                        0.42, bronze, bevel=0.04)

    # the alabaster between the doors, twenty-two metres of it
    alab = ST.onyx('im-alab', warm=(0.55, 0.28, 0.08), pale=(1.0, 0.86, 0.60),
                   strength=0.50)
    lib.box('alab', 0, D / 2 - 0.12, 11.4, 6.6, 0.22, 22.0, alab, bevel=0.0)
    lib.box('alab-bk', 0, D / 2 + 0.10, 11.4, 5.6, 0.08, 21.0,
            lib.glow('im-ab', (1.0, 0.76, 0.44), 0.42), bevel=0.0)
    for sgn in (-1, 1):
        lib.box('alab-ed', sgn * 3.45, D / 2 - 0.22, 11.4, 0.30, 0.42, 22.2,
                bronze, bevel=0.02)

    # two staircases, one to each door, carpeted
    for sgn in (-1, 1):
        cx = sgn * SX
        for i in range(ST_N):
            y = D / 2 - 9.6 + i * ST_G
            lib.box('step', cx, y, ST_R * (i + 0.5), 11.0, ST_G,
                    ST_R * (i + 1), pale, bevel=0.010)
            lib.box('carpet', cx, y, ST_R * (i + 1) + 0.008, 7.4, ST_G - 0.02,
                    0.016, wine, bevel=0.0)
            lib.box('nose', cx, y - ST_G / 2 + 0.03, ST_R * (i + 1) - 0.02,
                    11.0, 0.07, 0.035, bronze, bevel=0.0)
        lib.box('landing', cx, D / 2 - 1.9, LAND - 0.3, 11.0, 4.0, 0.6, pale,
                bevel=0.02)
        lib.box('land-c', cx, D / 2 - 1.9, LAND + 0.008, 7.4, 4.0, 0.016,
                wine, bevel=0.0)
        # a cheek wall each side of the flight, with a lamp on it
        for e in (-1, 1):
            lib.box('cheek', cx + e * 5.8, D / 2 - 6.4, 1.5, 0.7, 10.0, 3.0,
                    pale, bevel=0.04)
            lib.box('cheek-t', cx + e * 5.8, D / 2 - 6.4, 3.08, 0.95, 10.2,
                    0.16, bronze, bevel=0.02)
            lib.ball('newel', 0.42, (cx + e * 5.8, D / 2 - 11.2, 3.55), bulb,
                     subdiv=3)
            lib.cyl('newel-s', 0.20, 0.5,
                    (cx + e * 5.8, D / 2 - 11.2, 3.28), bronze, verts_n=14)

        # the door at the top, and the portrait with clear wall above it
        y_door = D / 2 - 0.92
        lib.box('surround', cx, D / 2 - 0.32, LAND + DH / 2 + 0.3, DW + 2.2,
                0.62, DH + 1.4, pale, bevel=0.05)
        lib.box('sur-br', cx, D / 2 - 0.52, LAND + DH / 2 + 0.3, DW + 1.3,
                0.26, DH + 0.7, bronze, bevel=0.03)
        leaf = lib.metal('im-leaf', (0.300, 0.215, 0.115), 0.28)
        lib.box('leaf', cx, y_door, LAND + DH / 2, DW, 0.26, DH, leaf,
                bevel=0.02)
        for r in range(5):
            for c in (-1, 1):
                lib.box('panel', cx + c * DW * 0.235, y_door - 0.14,
                        LAND + 0.85 + r * 1.74, DW * 0.40, 0.05, 1.36, gold,
                        bevel=0.02)
        seam = lib.glow('im-seam', (1.0, 0.86, 0.60), 7.0)
        for ox, oz, sx_, sz in ((0, DH, DW + 0.34, 0.14),
                                (-(DW / 2 + 0.13), DH / 2, 0.14, DH),
                                (DW / 2 + 0.13, DH / 2, 0.14, DH),
                                (0, 0.08, DW + 0.34, 0.12)):
            lib.box('seam', cx + ox, y_door - 0.15, LAND + oz, sx_, 0.05, sz,
                    seam, bevel=0.0)
        # a lit lintel between the door and the portrait, washing the leaf
        lib.box('lintel', cx, D / 2 - 0.78, LAND + DH + 0.52, DW + 2.0, 0.76,
                0.40, bronze, bevel=0.04)
        for k in range(4):
            lib.box('wash', cx + (k - 1.5) * (DW / 3.2), D / 2 - 1.04,
                    LAND + DH + 0.30, 0.95, 0.30, 0.09,
                    lib.glow('im-wash', (1.0, 0.88, 0.66), 9.0), bevel=0.0)
        lib.box('touch', cx, y_door - 0.16, LAND + 1.25, 0.70, 0.03, 0.70,
                lib.glow('im-touch', (1.0, 0.90, 0.70), 2.0), bevel=0.0)

        zc = LAND + DH + 1.2 + FH / 2            # top lands at 24 m of 30
        lib.box('aed', cx, D / 2 - 0.30, zc, FW + 1.2, 0.46, FH + 1.2, dark,
                bevel=0.05)
        lib.box('aed-br', cx, D / 2 - 0.56, zc, FW + 0.75, 0.24, FH + 0.75,
                bronze, bevel=0.04)
        lib.box('aed-cor', cx, D / 2 - 0.72, zc + FH / 2 + 0.84, FW + 1.8,
                0.70, 0.52, bronze, bevel=0.05)
        for k in range(3):
            lib.box('aed-lx', cx + (k - 1) * FW * 0.34, D / 2 - 0.96,
                    zc + FH / 2 + 0.40, 1.7, 0.30, 0.11,
                    lib.glow('im-aed', (1.0, 0.89, 0.66), 6.5), bevel=0.0)
        _portrait('portrait', who_path(me, sup, sgn), cx, zc, FW, FH, gold,
                  1.10, y=D / 2 - 0.92)

    # the molecule, high in the volume where nothing is in its way
    signin._molecule(scale=0.80, z=19.0, y=-5.5, drug_only=False, lit=True)
    for k in range(6):
        lib.cyl('hang', 0.016, 7.4, (-3.0 + k * 1.2, -5.5, HH - 4.1), bronze,
                verts_n=8)

    for sgn in (-1, 1):
        _chandelier(sgn * 9.0, -D / 2 + 9.5, HH - 1.2, 5.6, 2.45, bronze,
                    bulb, n=30)

    lib.camera((0.0, -D / 2 + 1.4, 1.74), (0.0, D / 2, 10.2), lens=20.0)
    return 0.64




def _engrave(name, cx, y, cz, width, mat, line=0.055, atom=0.105, flip=False):
    """The structure drawn flat into a wall, as one mesh.

    lib.box bakes its rotation about z, which is the wrong axis for a
    vertical plane, so every bond would have to be rotated after the fact
    - and that pivots about the middle of the room. Building the quads
    directly in the x-z plane avoids the whole trap.
    """
    import bmesh
    data = json.load(open(os.path.join(HERE, 'molecule.json')))
    pts = {k: a['p'] for k, a in data['atoms'].items()}
    xs = [p[0] for p in pts.values()]
    zs = [p[1] for p in pts.values()]
    s = width / (max(xs) - min(xs))
    mx = (max(xs) + min(xs)) / 2.0
    mz = (max(zs) + min(zs)) / 2.0

    def to(p):
        x = (p[0] - mx) * s * (-1 if flip else 1)
        return (cx + x, cz + (p[1] - mz) * s)

    verts, faces = [], []

    def quad(ax, az, bx, bz, w):
        dx, dz = bx - ax, bz - az
        L = math.hypot(dx, dz) or 1.0
        nx, nz = -dz / L * w / 2, dx / L * w / 2
        i = len(verts)
        verts.extend([(ax + nx, y, az + nz), (bx + nx, y, bz + nz),
                      (bx - nx, y, bz - nz), (ax - nx, y, az - nz)])
        faces.append((i, i + 1, i + 2, i + 3))

    for a, b, order in data['bonds']:
        ax, az = to(pts[a]); bx, bz = to(pts[b])
        if order == 2:                       # a double bond is two lines
            dx, dz = bx - ax, bz - az
            L = math.hypot(dx, dz) or 1.0
            ox, oz = -dz / L * line * 1.15, dx / L * line * 1.15
            quad(ax + ox, az + oz, bx + ox, bz + oz, line * 0.80)
            quad(ax - ox, az - oz, bx - ox, bz - oz, line * 0.80)
        else:
            quad(ax, az, bx, bz, line)
    for p in pts.values():                   # a node at every atom
        px, pz = to(p)
        r = atom / 2
        i = len(verts)
        verts.extend([(px - r, y, pz - r), (px + r, y, pz - r),
                      (px + r, y, pz + r), (px - r, y, pz + r)])
        faces.append((i, i + 1, i + 2, i + 3))

    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    ob.data.materials.append(mat)
    return ob


def core(me=None, sup=None):
    """No stairs. One hall, and the molecule IS the wall.

    Thirty metres across, twenty-four to a dark ceiling, a black mirror
    floor, burgundy and beige fins down both long walls. The end wall is
    one slab of burgundy, and the sumatriptan succinate molecule is drawn
    into it at seven and a half metres across - first as an engraving of
    glowing beige line, then the same structure again in real relief
    standing a metre proud of it, atom for atom in register, so the
    drawing becomes an object you walk up to and put a hand on. Its
    lowest atoms sit at about a metre, which is why it is that low on
    the wall. The two doors are cut out either side of it.

    A free-standing version was tried first and it was wrong: anything in
    the middle of the floor stands between the camera and the wall and
    swallows the room. In relief it is both at once.
    """
    from rooms import signin

    W, D, HH = 15.0, 36.0, 24.0
    DH, DW = 10.2, 5.20
    FW, FH = 5.00, 6.60
    SX = 9.2                                  # the doors, and the portraits
    MW = 8.20                                 # the molecule, across
    MZ = 5.60                                 # and its centre height
    MS = MW / 7.02                            # _engrave and _molecule agree

    lib.night(ambient=0.013)
    ST.world('obsidian')

    black = lib.stone('co-black', (0.030, 0.030, 0.034), 0.030, bump=0.0)
    char = lib.stone('co-char', (0.072, 0.070, 0.074), 0.46, bump=0.34)
    wine = lib.stone('co-wine', (0.150, 0.028, 0.048), 0.38, bump=0.26)
    wine_lit = lib.glow('co-wine-lit', (0.46, 0.085, 0.135), 0.30)
    beige = lib.stone('co-beige', (0.620, 0.560, 0.452), 0.40, bump=0.30)
    beige_lit = lib.glow('co-beige-lx', (1.0, 0.90, 0.74), 0.26)
    grey = lib.metal('co-grey', (0.430, 0.432, 0.445), 0.20)
    warm = lib.glow('co-warm', (1.0, 0.90, 0.72), 2.4)
    line = lib.glow('co-line', (1.0, 0.84, 0.60), 2.6)

    lib.box('floor', 0, 0, -0.25, W * 2, D, 0.5, black, bevel=0.0)
    lib.box('ceil', 0, 0, HH + 0.4, W * 2, D, 0.8, char, bevel=0.0)
    lib.box('near', 0, -D / 2 - 0.4, HH / 2, W * 2, 0.8, HH, char, bevel=0.0)

    for i in range(16):
        y = -D / 2 + 1.6 + i * (D - 3.2) / 15
        for sgn in (-1, 1):
            mat = wine if i % 2 else beige
            lib.box('fin', sgn * (W - 0.55), y, HH / 2, 1.10, 1.05, HH, mat,
                    bevel=0.04)
            lib.box('fin-lx', sgn * (W - 1.08), y, HH / 2, 0.05, 0.30,
                    HH - 1.2, wine_lit if i % 2 else beige_lit, bevel=0.0)
    for sgn in (-1, 1):
        lib.box('wall', sgn * (W + 0.4), 0, HH / 2, 0.8, D, HH, beige, bevel=0.0)
        lib.box('skirt', sgn * (W - 0.30), 0, 0.30, 1.70, D, 0.60, grey,
                bevel=0.03)
        lib.box('skirt-lx', sgn * (W - 1.12), 0, 0.62, 0.06, D - 2.0, 0.04,
                warm, bevel=0.0)
        lib.box('cornice', sgn * (W - 0.40), 0, HH - 0.55, 1.50, D, 0.60, grey,
                bevel=0.03)
        lib.box('cornice-lx', sgn * (W - 1.12), 0, HH - 0.92, 0.06, D - 2.0,
                0.05, warm, bevel=0.0)
    # two lines of light let into the floor, leading you to the wall
    for sgn in (-1, 1):
        lib.box('inlay', sgn * 5.2, -3.0, 0.006, 0.07, D - 10.0, 0.02,
                lib.glow('co-inlay', (1.0, 0.88, 0.70), 1.1), bevel=0.0)

    # the end wall
    lib.box('end', 0, D / 2 + 0.4, HH / 2, W * 2, 0.8, HH, char, bevel=0.0)
    lib.box('slab', 0, D / 2 - 0.10, HH / 2 - 0.3, W * 2 - 0.4, 0.42,
            HH - 0.6, wine, bevel=0.0)
    # the bay the molecule lives in, recessed and darker than the slab
    BAY_H, BAY_Z = MW * 1.52, MZ + 0.45
    lib.box('bay', 0, D / 2 - 0.30, BAY_Z, MW + 2.2, 0.26, BAY_H, black,
            bevel=0.03)
    for sgn in (-1, 1):
        lib.box('bay-ed', sgn * (MW / 2 + 1.1), D / 2 - 0.44, BAY_Z, 0.26,
                0.30, BAY_H, beige, bevel=0.02)
    lib.box('bay-lx', 0, D / 2 - 0.62, BAY_Z + BAY_H / 2 - 0.14, MW + 1.7,
            0.34, 0.10, lib.glow('co-bay', (1.0, 0.88, 0.68), 5.5), bevel=0.0)
    lib.box('bay-cap', 0, D / 2 - 0.40, BAY_Z + BAY_H / 2 + 0.28, MW + 2.6,
            0.46, 0.34, beige, bevel=0.03)

    # the structure drawn into the wall, then the same structure in relief
    # standing a metre proud of it - identical centring and scale, so the
    # real atoms land exactly on their own drawn nodes
    _engrave('engraving', 0.0, D / 2 - 0.44, MZ, MW, line,
             line=0.060, atom=0.130)
    signin._molecule(scale=MS, z=MZ, y=D / 2 - 1.45, drug_only=False, lit=True)
    lib.box('sill', 0, D / 2 - 1.15, 0.22, MW + 2.0, 1.50, 0.44, grey,
            bevel=0.03)
    lib.box('sill-lx', 0, D / 2 - 1.86, 0.46, MW + 1.4, 0.06, 0.04,
            lib.glow('co-sill', (1.0, 0.90, 0.74), 2.6), bevel=0.0)

    # the two doors, and the portraits well above them
    y_door = D / 2 - 0.46
    edge = lib.glow('co-edge', (1.0, 0.90, 0.72), 7.0)
    for sgn in (-1, 1):
        cx = sgn * SX
        lib.box('reveal', cx, D / 2 - 0.22, DH / 2, DW + 0.90, 0.60,
                DH + 0.90, beige, bevel=0.04)
        # A metal leaf mostly mirrors its surroundings, and the
        # surroundings here are burgundy and black - so a pale metal came
        # back brown however pale its albedo was. A diffuse stone shows
        # the colour it is actually given.
        lib.box('leaf', cx, y_door, DH / 2, DW, 0.26, DH,
                lib.stone('co-leaf', (0.645, 0.600, 0.520), 0.42, bump=0.16),
                bevel=0.02)
        for c in (-1, 1):
            lib.box('groove', cx + c * DW * 0.27, y_door - 0.14, DH / 2 + 0.3,
                    0.05, 0.05, DH - 1.6,
                    lib.metal('co-groove', (0.185, 0.168, 0.145), 0.34),
                    bevel=0.0)
        for ox, oz, sx_, sz in ((0, DH + 0.14, DW + 0.62, 0.22),
                                (-(DW / 2 + 0.21), DH / 2, 0.22, DH + 0.4),
                                (DW / 2 + 0.21, DH / 2, 0.22, DH + 0.4),
                                (0, 0.09, DW + 0.62, 0.18)):
            lib.box('edge', cx + ox, y_door - 0.16, oz, sx_, 0.06, sz, edge,
                    bevel=0.0)
        lib.box('touch', cx, y_door - 0.16, 1.32, 0.72, 0.04, 0.72,
                lib.glow('co-touch', (1.0, 0.92, 0.78), 2.2), bevel=0.0)
        # the leaf was lit only by burgundy bounce, which turned a pale
        # metal brown; three lamps in the head of the reveal wash it white
        for k in range(3):
            lib.box('dlx', cx + (k - 1) * (DW / 3.0), y_door - 0.42,
                    DH - 0.14, 1.05, 0.26, 0.08,
                    lib.glow('co-dlx', (1.0, 0.95, 0.88), 7.0), bevel=0.0)
        # and a trough at the foot, so the lower half is lit too
        lib.box('ulx', cx, y_door - 0.40, 0.09, DW - 0.3, 0.22, 0.06,
                lib.glow('co-ulx', (1.0, 0.94, 0.86), 5.0), bevel=0.0)

        zc = DH + 1.9 + FH / 2                # top at 18.7 m of 24
        lib.box('sur', cx, D / 2 - 0.26, zc, FW + 1.05, 0.36, FH + 1.05,
                black, bevel=0.04)
        lib.box('sur-be', cx, D / 2 - 0.44, zc, FW + 0.62, 0.20, FH + 0.62,
                beige, bevel=0.03)
        lib.box('sur-lx', cx, D / 2 - 0.92, zc + FH / 2 + 0.56, FW + 0.2,
                0.34, 0.10, lib.glow('co-sur', (1.0, 0.91, 0.74), 7.5),
                bevel=0.0)
        # black frame, and the photo now fades to neutral black at its own
        # edge, so there is no bright-to-dark step to ring on
        _portrait('portrait', who_path(me, sup, sgn), cx, zc, FW, FH, black,
                  1.15, y=D / 2 - 0.70)

    lib.camera((0.0, -D / 2 + 1.5, 1.80), (0.0, D / 2, 6.6), lens=22.0)
    return 0.66


OPTIONS = {'gallery': gallery, 'causeway': causeway, 'atrium': atrium,
           'reliquary': reliquary, 'cascade': cascade,
           'basilica': basilica, 'monument': monument,
           'imperial': imperial, 'core': core}
