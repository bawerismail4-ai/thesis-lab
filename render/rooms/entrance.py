"""The entrance hall: the room you sign in from.

Rectangular, unlike every wing, because this is the one room that is not
inside the molecule - it is the way into it. Two very large doors at the
far end, one each. You touch yours to go in.

THERE IS NOBODY IN THIS LABORATORY, and nothing here can put anybody in
it. Two portraits used to hang above the doors, filled at render time from
a photograph handed in on the command line. That is gone - the frames, the
loader, the argument that carried the path, all of it - and what hangs
there now is the name of the work done beyond each door, cut into a lit
plate. Nothing in this module can load an image, so no face can reach a
render by accident, and the repository is public, which is the other half
of the reason.

Roles, not names: a real person's name in a committed render is the same
public URL problem in different clothing.
"""
import math
import json
import os

import bpy

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

import lib
import style as ST

# Eight other halls were drawn and shown, and this is the one that was
# chosen. The rejected seven are not kept: every one of them carried the
# portrait code above, and a design nobody picked is not worth the risk of
# somebody calling it.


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



def _frame(name, cx, cz, w, h, back, edge, lit, y):
    """An empty frame on the wall, lit from above, with nothing in it.

    Nothing in this module can load an image. The frame is a surround, a
    bright edge, a dark recessed field and a lamp over it; what hangs in it
    is put there by the app, from a picture on the owner's own device.
    """
    lib.box(name + '-sur', cx, y + 0.20, cz, w + 0.90, 0.40, h + 0.90, back,
            bevel=0.05)
    lib.box(name + '-be', cx, y + 0.02, cz, w + 0.46, 0.22, h + 0.46, edge,
            bevel=0.035)
    # The field is held back from the edge so the frame reads as a recess,
    # and kept near black so a picture laid over it is what you see.
    lib.box(name + '-field', cx, y + 0.12, cz, w, 0.16, h, back, bevel=0.015)
    lib.box(name + '-lamp', cx, y - 0.40, cz + h / 2 + 0.46, w * 0.78, 0.26,
            0.10, lit, bevel=0.0)
    lib.box(name + '-hood', cx, y - 0.46, cz + h / 2 + 0.62, w * 0.86, 0.40,
            0.13, edge, bevel=0.03)
    return None


def _plate(name, title, cx, y, cz, w, h, back, edge, lit, letters):
    """What hangs above a door: the work done beyond it, cut into a plate.

    A text object is a curve lying in the xy plane and reading along +x,
    facing +z. The camera is down the hall at -y looking toward +y, so a
    quarter turn about x stands the letters up and turns them to face it.
    """
    lib.box(name + '-sur', cx, y + 0.18, cz, w + 1.05, 0.36, h + 1.05, back,
            bevel=0.04)
    lib.box(name + '-be', cx, y, cz, w + 0.62, 0.20, h + 0.62, edge, bevel=0.03)
    lib.box(name + '-face', cx, y - 0.14, cz, w, 0.10, h, back, bevel=0.02)
    lib.box(name + '-lx', cx, y - 0.46, cz + h / 2 + 0.56, w + 0.2, 0.34, 0.10,
            lit, bevel=0.0)

    cu = bpy.data.curves.new(name + '-t', type='FONT')
    cu.body = title
    cu.align_x = 'CENTER'
    cu.align_y = 'CENTER'
    cu.size = h * 0.46
    cu.space_character = 1.28           # cut letters, not typed ones
    cu.extrude = 0.018
    ob = bpy.data.objects.new(name + '-t', cu)
    bpy.context.collection.objects.link(ob)
    ob.rotation_euler = (math.pi / 2, 0, 0)
    ob.location = (cx, y - 0.21, cz)
    ob.data.materials.append(letters)
    return ob

def core():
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
    PW, PH = 6.40, 1.70               # the plate over each door
    FW, FH = 4.60, 6.10               # and the empty frame above that
    SX = 9.2                                  # the doors, and the plates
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

    # the two doors, and the name of the work above each one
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

        # Above the door: the work done beyond it, cut into a lit plate, and
        # a tall slot of light above that. Two portraits hung here once. The
        # wall is twenty-four metres and the door is ten, so something has to
        # carry the fourteen metres above it or the hall reads empty - the
        # slot does that, and nobody has to stand in the room to do it.
        zc = DH + 1.25
        _plate('plate', 'RESEARCHER' if sgn < 0 else 'SUPERVISOR',
               cx, D / 2 - 0.44, zc, PW, PH, black, beige,
               lib.glow('co-sur', (1.0, 0.91, 0.74), 7.5), line)
        # And above the plate, an empty lit frame. The picture that goes in
        # it is NOT here and never will be: it is held on the owner's own
        # device and drawn into the frame by the app at the moment it is
        # looked at. This repository is public, so a face rendered into
        # these six pictures would be a permanent public address carrying
        # it - and one of the two faces is not the author's to publish.
        _frame('frame', cx, zc + PH / 2 + FH / 2 + 0.95, FW, FH, black, beige,
               lib.glow('co-fr', (1.0, 0.90, 0.73), 6.0), D / 2 - 0.44)

    lib.camera((0.0, -D / 2 + 1.5, 1.80), (0.0, D / 2, 6.6), lens=22.0)
    return 0.66


OPTIONS = {'core': core}
