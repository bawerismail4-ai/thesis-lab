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
import os

import bpy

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


OPTIONS = {'gallery': gallery, 'causeway': causeway, 'atrium': atrium,
           'reliquary': reliquary, 'cascade': cascade}
