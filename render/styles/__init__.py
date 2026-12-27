"""One module per architectural language.

The campus has eight wings and no two may look alike, so the four original
languages - Observatory, Terrace, Onyx, Lumen - are nowhere near enough.
They live inline in style.py for historical reasons; every language added
after them lives here, one file each.

A language module declares:

    HEIGHT     ceiling height in metres
    TITLE      what it is called on screen
    EXPOSURE   how far it is lifted at tonemap (see lib.tonemap)
    AMBIENT    world ambient for lib.night
    palette(p) takes the common palette, returns it with this language's
               floor, wall, ceiling, accent and seating written over it
    envelope(p, r, h)  floor edge, drum wall, ceiling and the view beyond
    hero(p, r, h)      the one fitting the room is remembered for
    fill(p, r, h)      the working light, hidden

Everything is built in polar coordinates, because every room is a drum: the
building outside is laid out on the sumatriptan succinate molecule and the
wings are its atoms. style.py holds the shared parts - arc, arc_glass,
radial_fins, ceiling_disc, floor_disc, light_ring, mountains, city,
skydome - and a language calls them rather than reinventing them.
"""
import importlib

# Languages that live in style.py rather than here. Nothing new joins this.
INLINE = ('observatory', 'terrace', 'onyx', 'lumen')

# Every language in this package, in the order they were written.
EXTRA = ('basalt', 'cryo', 'monolith', 'meridian')

ALL = INLINE + EXTRA

# What each wing has been given. No two wings may share a language: the
# campus is eight separate buildings and they are not meant to look like a
# chain. A wing with no entry here has not been decided yet.
CHOSEN = {
    'pavilion': 'onyx',      # theory, writing and supervision
    'preform': 'terrace',    # preformulation
}


def unchosen():
    """Languages still free to offer, in the order they were written."""
    taken = set(CHOSEN.values())
    return tuple(n for n in ALL if n not in taken)


def clashes():
    """Any language handed to more than one wing. Must always be empty."""
    seen, bad = {}, {}
    for wing, name in CHOSEN.items():
        seen.setdefault(name, []).append(wing)
    for name, wings in seen.items():
        if len(wings) > 1:
            bad[name] = sorted(wings)
    return bad

_cache = {}


def get(name):
    """The module for a language, or None if style.py handles it inline."""
    if name in INLINE:
        return None
    if name not in _cache:
        _cache[name] = importlib.import_module(f'styles.{name}')
    return _cache[name]
