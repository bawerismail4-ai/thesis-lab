"""Vellum: warm parchment panels and dark oak, a reading room that is a lab.

Tall panels of backlit parchment-coloured stone between dark oak mullions,
so the wall glows the colour of old paper. Low, warm, generous light; a
deep cornice; no cold light anywhere in the room.

The warmest language on the campus, and the only one that takes its cue
from a library rather than from a workshop.
"""
import math

import lib
import style as ST

HEIGHT = 4.00
TITLE = 'Vellum'
EXPOSURE = 0.18    # globes at 4.0, not 9.0
AMBIENT = 0.010


def palette(p):
    p['floor'] = lib.stone('vellum-floor', (0.185, 0.145, 0.105), 0.36, bump=0.16)
    p['rug'] = lib.matte('rug-wine', (0.22, 0.125, 0.105), 0.93)
    p['wall'] = lib.matte('oak-dark', (0.135, 0.095, 0.060), 0.62)
    p['ceil'] = lib.matte('vellum-ceil', (0.125, 0.100, 0.075), 0.82)
    p['accent'] = lib.metal('brass-old', (0.62, 0.48, 0.24), 0.30)
    p['uph'] = lib.matte('uph-tan', (0.36, 0.255, 0.165), 0.88)
    p['seat'] = lib.matte('seat-oak', (0.155, 0.110, 0.072), 0.80)
    return p


def envelope(p, r, h):
    ST.arc('wall', r + 0.09, 0.0, math.tau, 0.0, h, p['wall'], thick=0.16, seg=150)
    ST.ceiling_disc(p, r, h)

    # Backlit parchment panels. Wide and tall, so the emission is low.
    panel = lib.glow('vellum-panel', (1.0, 0.845, 0.575), 0.52)
    n = 22
    span = math.tau / n
    for i in range(n):
        a0 = span * i
        ST.arc('panel', r - 0.02, a0 + 0.034, a0 + span - 0.034, 0.46, h - 0.56,
               panel, thick=0.035, seg=6)
        a = a0 + span - 0.017
        x, y = (r - 0.03) * math.cos(a), (r - 0.03) * math.sin(a)
        lib.box('mull', x, y, (h - 1.02) / 2 + 0.46, 0.10, 0.055, h - 1.02,
                p['accent'], rz=a, bevel=0.006)

    ST.arc('rail', r - 0.03, 0.0, math.tau, 0.40, 0.48, p['accent'], thick=0.10, seg=140)
    ST.arc('cornice', r - 0.03, 0.0, math.tau, h - 0.56, h - 0.42, p['accent'],
           thick=0.12, seg=140)
    ST.arc('skirt', r - 0.03, 0.0, math.tau, 0.0, 0.17, p['accent'], thick=0.08, seg=140)


def hero(p, r, h):
    # A brass chandelier of small warm globes on three rings.
    for rad, z, cnt in ((r * 0.34, h - 0.86, 12), (r * 0.22, h - 1.10, 8),
                        (r * 0.10, h - 1.32, 5)):
        ST.light_ring(rad, z, p['accent'], 0.045)
        for k in range(cnt):
            a = math.tau * k / cnt
            lib.ball('globe', 0.085, (rad * math.cos(a), rad * math.sin(a), z - 0.10),
                     lib.glow('globe-lit', (1.0, 0.80, 0.50), 4.0), subdiv=3)
    for a in (0.5, 2.6, 4.7):
        lib.cyl('rod', 0.007, 0.90,
                (r * 0.34 * math.cos(a), r * 0.34 * math.sin(a), h - 0.42),
                p['accent'], verts_n=8)


def fill(p, r, h):
    ST.light_ring(r * 0.54, h - 0.26, lib.glow('vellum-up', (1.0, 0.86, 0.60), 0.75), 0.28)
