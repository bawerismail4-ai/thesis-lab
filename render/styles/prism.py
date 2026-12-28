"""Prism: dichroic glass fins that change colour as you walk past them.

A ring of tall glass fins stood on edge round the drum, each one tinted a
different point along a spectrum, so the wall reads cold on one side of the
room and warm on the other and shifts continuously between. Behind them a
plain white cavity throws light forward through the glass.

The only language on the campus with real colour in it. Everything else
here is stone, metal or timber; this one is light.
"""
import math

import lib
import style as ST

HEIGHT = 4.05
TITLE = 'Prism'
EXPOSURE = 0.55   # measured: 1.05 lifted the dark backdrop to grey
AMBIENT = 0.010


def palette(p):
    p['floor'] = lib.stone('prism-floor', (0.055, 0.058, 0.070), 0.20, bump=0.04)
    p['rug'] = lib.matte('rug-slate', (0.135, 0.145, 0.165), 0.92)
    # Dark. The first version put a lit WHITE cavity behind the fins, and
    # white behind coloured glass does not read as colour - it reads as a
    # white room with faint pastel stripes, which is what came out.
    p['wall'] = lib.matte('prism-back', (0.075, 0.080, 0.095), 0.80)
    p['ceil'] = lib.matte('prism-ceil', (0.062, 0.066, 0.078), 0.80)
    p['accent'] = lib.metal('alu-brushed', (0.60, 0.625, 0.66), 0.28)
    p['uph'] = lib.matte('uph-steel', (0.22, 0.24, 0.28), 0.86)
    p['seat'] = lib.matte('seat-slate', (0.12, 0.13, 0.15), 0.80)
    return p


def _hue(t):
    """A slow sweep: cold blue, through green and gold, to rose and back."""
    stops = ((0.30, 0.62, 1.00), (0.36, 0.86, 0.80), (0.86, 0.90, 0.46),
             (1.00, 0.70, 0.38), (1.00, 0.48, 0.62), (0.62, 0.46, 1.00))
    f = t * len(stops)
    i = int(f) % len(stops)
    j = (i + 1) % len(stops)
    k = f - int(f)
    a, b = stops[i], stops[j]
    return tuple(a[c] + (b[c] - a[c]) * k for c in range(3))


def envelope(p, r, h):
    ST.ceiling_disc(p, r, h)
    # White cavity behind, lit, so there is something for the glass to
    # filter. Without it the fins are just dark slivers.
    ST.arc('cavity', r + 0.06, 0.0, math.tau, 0.10, h - 0.16, p['wall'],
           thick=0.14, seg=150)
    # A dim neutral wash only, so the fins have an edge without the wall
    # competing with them.
    ST.arc('cavity-lamp', r - 0.17, 0.0, math.tau, 0.34, h - 0.46,
           lib.glow('prism-back-lamp', (0.85, 0.88, 0.95), 0.18), thick=0.05, seg=140)

    n = 56
    for i in range(n):
        a = math.tau * i / n
        x, y = (r - 0.30) * math.cos(a), (r - 0.30) * math.sin(a)
        c = _hue(i / n)
        # 0.85, not 4.4. A saturated emitter driven hard loses its colour
        # before it loses its brightness: at 4.4 all 56 fins rendered white
        # and the one language on the campus with colour in it had none.
        fin = lib.glow('fin-%02d' % (i % 12), c, 1.30)
        lib.box('fin', x, y, (h - 0.60) / 2 + 0.22, 0.14, 0.030, h - 0.60,
                fin, rz=a, bevel=0.003)
        lib.box('fin-foot', x, y, 0.13, 0.16, 0.055, 0.22, p['accent'], rz=a, bevel=0.006)
    ST.arc('cap', r - 0.30, 0.0, math.tau, h - 0.40, h - 0.26, p['accent'],
           thick=0.20, seg=130)


def hero(p, r, h):
    # A clear disc edge-lit round its rim, hung flat. It picks up the fin
    # colours and smears them into a single soft band.
    z = h - 0.95
    # A bronze ring, not a lit disc: the disc read as a white blob however
    # small it got, because the thing making it white was its own rim.
    ST.light_ring(r * 0.18, z, p['accent'], 0.075)
    ST.light_ring(r * 0.165, z - 0.02,
                  lib.glow('disc-rim', (1.0, 0.95, 0.90), 2.4), 0.030)
    for a in (0.3, 2.4, 4.5):
        lib.cyl('rod', 0.007, h - z - 0.03,
                (r * 0.18 * math.cos(a), r * 0.18 * math.sin(a), z + (h - z) / 2),
                p['accent'], verts_n=8)


def fill(p, r, h):
    ST.light_ring(r * 0.52, h - 0.24, lib.glow('prism-fill', (0.90, 0.93, 1.0), 0.85), 0.28)
