"""The shell every laboratory sits in, and the light that fills it.

One rig, built once, used in every room. That is the whole reason the night
rule is a gift rather than a restriction: there is no sun angle to re-judge
per room, no time of day to keep consistent across fifty renders. Every room
is lit the same way a working laboratory is lit at night, which is to say
brightly and evenly, from a ceiling grid.

Rooms are rectangles, given as a width and a depth, centred on the origin,
because a laboratory is a rectangle. The camera stands inside.
"""
import math

import bpy

import kit
import lib

CEIL = 2.95          # a real lab ceiling, under the services
LUX_Z = 2.92         # the luminaire plane


def shell(p, w, d, h=CEIL, skirt=True, door_at=None, door_w=1.10, door_h=2.14):
    """Floor, ceiling and four walls, built inward-facing.

    The walls are solid boxes rather than planes: a plane has no thickness and
    catches no light on its edge, and at a door reveal that reads instantly as
    cardboard.
    """
    t = 0.12
    lib.box('floor', 0, 0, -t / 2, w + 2 * t, d + 2 * t, t, p['floor'])
    lib.box('ceiling', 0, 0, h + t / 2, w + 2 * t, d + 2 * t, t, p['ceil'])
    lib.box('w-n', 0, d / 2 + t / 2, h / 2, w + 2 * t, t, h, p['wall'])
    if door_at is None:
        lib.box('w-s', 0, -d / 2 - t / 2, h / 2, w + 2 * t, t, h, p['wall'])
    else:
        # A real opening, not a door leaf pressed against a solid wall. The
        # first lock screen rendered pure black because of exactly that: the
        # room was lit, and none of it could get out.
        x0, x1 = door_at - door_w / 2, door_at + door_w / 2
        lw = x0 - (-w / 2 - t)
        rw = (w / 2 + t) - x1
        if lw > 0.01:
            lib.box('w-s-l', (-w / 2 - t + x0) / 2, -d / 2 - t / 2, h / 2, lw, t, h, p['wall'])
        if rw > 0.01:
            lib.box('w-s-r', (x1 + w / 2 + t) / 2, -d / 2 - t / 2, h / 2, rw, t, h, p['wall'])
        lib.box('w-s-h', door_at, -d / 2 - t / 2, (door_h + h) / 2,
                door_w, t, h - door_h, p['wall'])
        lib.box('w-s-j', door_at, -d / 2 - t / 2, door_h + 0.03,
                door_w + 0.14, t + 0.03, 0.06, p['inst'])
    lib.box('w-e', w / 2 + t / 2, 0, h / 2, t, d, h, p['wall'])
    lib.box('w-w', -w / 2 - t / 2, 0, h / 2, t, d, h, p['wall'])
    if skirt:
        # A coved skirting is what a real pharmaceutical room has, so that
        # there is no corner for anything to sit in.
        for x, y, sx, sy in ((0, d / 2 - 0.02, w, 0.04), (0, -d / 2 + 0.02, w, 0.04),
                             (w / 2 - 0.02, 0, 0.04, d), (-w / 2 + 0.02, 0, 0.04, d)):
            lib.box('skirt', x, y, 0.05, sx, sy, 0.10, p['case'])


def lighting(p, w, d, rows=2, per_row=3, watts=20.0):
    """A ceiling grid of recessed troughs, plus a trace of ambient.

    Large emitters, not many small ones: a long panel is an easy target for a
    ray to find, so the picture settles in a fraction of the samples a dozen
    downlights would need. It is also what a laboratory actually has.

    The strength is per square metre of panel, so it does not scale with the
    room: a 2.95 m ceiling puts the fittings close, and the value that lit a
    34 m atrium blows a laboratory out to white paper. The test is the worktop: epoxy
    resin reflects about 8% of what lands on it, so if it is not clearly the
    darkest thing in the room the room is overlit, whatever the walls look
    like. Settled by measuring the
    finished frame rather than by eye: mean brightness around 145 of 255,
    the 95th percentile at 175, and under 1% of pixels blown. 150 washed
    everything white, 7.5 left the room grey; 20 holds both ends.
    """
    for r in range(rows):
        y = -d / 2 + d * (r + 0.5) / rows
        for c in range(per_row):
            x = -w / 2 + w * (c + 0.5) / per_row
            ln = min(1.25, w / per_row - 0.5)
            lib.box(f'lx{r}{c}', x, y, LUX_Z + 0.03, ln + 0.10, 0.36, 0.06, p['inst'])
            lib.trough(f'lt{r}{c}', (x - ln / 2, y), (x + ln / 2, y), 0.30, LUX_Z, watts)


def services(p, w, d, y, rz=0.0):
    """The gas and vacuum spine above a bench, and a socket rail.

    Small, but it is the thing that says 'laboratory' rather than 'office with
    worktops', and it sits right at the 25 mm the eye can still resolve.
    """
    lib.box('srv-rail', 0, y, 1.28, w - 0.6, 0.06, 0.09, p['case'], rz)
    n = max(2, int((w - 1.0) // 0.75))
    for i in range(n):
        x = -(w - 1.2) / 2 + (w - 1.2) * i / max(1, n - 1)
        lib.box(f'sock{i}', x, y - 0.035, 1.28, 0.10, 0.03, 0.07, p['dark'], rz)
        lib.cyl(f'tap{i}', 0.012, 0.11, (x + 0.16, y - 0.05, 1.14), p['steel'], 12)
        bpy.context.object.rotation_euler = (math.pi / 2, 0, 0)


def signage(p, w, d, h=CEIL):
    """A hazard sign by the door and an emergency light. Two small bright
    things in a white room, which is what stops it reading as a render."""
    lib.box('exit', 0.0, -d / 2 + 0.07, h - 0.28, 0.26, 0.04, 0.11, p['led'])


def eye(x=0.0, y=0.0, z=1.58):
    """Standing eye height. 1.58 m is where a person's eyes actually are, and
    a room shot from 1.2 or 1.8 looks subtly wrong in a way nobody can name."""
    return (x, y, z)
