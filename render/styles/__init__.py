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
EXTRA = ('basalt', 'cryo', 'monolith', 'meridian',
         'verdigris', 'obsidian', 'prism', 'strata', 'nimbus', 'ferro',
         'halo', 'quartz', 'vellum', 'ink', 'chrome',
         'lattice', 'tessera', 'graphite', 'amber', 'mercury',
         'cellar', 'permafrost', 'oxide', 'sable', 'kiln',
         'aurora', 'opaline', 'carbon', 'solstice', 'datum')

ALL = INLINE + EXTRA

# What each wing has been given. No two wings may share a language: the
# campus is eight separate buildings and they are not meant to look like a
# chain. A wing with no entry here has not been decided yet.
CHOSEN = {
    'pavilion': 'onyx',       # theory, writing and supervision
    'materials': 'meridian',  # materials and inventory
    'qbd': 'strata',          # quality by design
    'uv': 'halo',             # UV and calibration
    'preform': 'terrace',     # preformulation
    'doe': 'tessera',         # DoE formulation batches
    'stability': 'oxide',     # stability study
    'analysis': 'solstice',   # statistics, surfaces and the check room
}

# The five languages offered to each undecided wing. Five per wing, and no
# language may appear under two wings or under a wing that has already
# chosen - that is the whole point of writing so many of them. Rendering a
# wing's options reads this, so the rule is enforced by the thing that does
# the work rather than by remembering.
CANDIDATES = {
    'materials': ('basalt', 'cryo', 'monolith', 'meridian', 'verdigris'),
    'qbd': ('obsidian', 'prism', 'strata', 'nimbus', 'ferro'),
    'uv': ('halo', 'quartz', 'vellum', 'ink', 'chrome'),
    'doe': ('lattice', 'tessera', 'graphite', 'amber', 'mercury'),
    'stability': ('cellar', 'permafrost', 'oxide', 'sable', 'kiln'),
    'analysis': ('aurora', 'opaline', 'carbon', 'solstice', 'datum'),
}


def spoken_for():
    """Every language already chosen by, or offered to, some wing."""
    taken = set(CHOSEN.values())
    for names in CANDIDATES.values():
        taken.update(names)
    return taken


def unchosen():
    """Languages free to offer to a wing that has none yet."""
    taken = spoken_for()
    return tuple(n for n in ALL if n not in taken)


def for_wing(wing):
    """What to build for a wing: its chosen language, else its candidates."""
    if wing in CHOSEN:
        return (CHOSEN[wing],)
    return tuple(CANDIDATES.get(wing, ()))


def clashes():
    """Any language belonging to more than one wing. Must always be empty.

    Covers chosen languages and offered ones together, because offering
    Basalt to two wings is the same mistake as giving it to two wings - it
    is just discovered later, after the renders are done.
    """
    seen, bad = {}, {}
    for wing, name in CHOSEN.items():
        seen.setdefault(name, []).append(wing)
    for wing, names in CANDIDATES.items():
        for name in names:
            seen.setdefault(name, []).append(wing)
    for name, wings in seen.items():
        if len(set(wings)) > 1:
            bad[name] = sorted(set(wings))
    return bad


def short():
    """Every wing that has neither a language nor a full set of five."""
    out = {}
    for wing in WINGS:
        if wing in CHOSEN:
            continue
        n = len(CANDIDATES.get(wing, ()))
        if n != 5:
            out[wing] = n
    return out


WINGS = ('pavilion', 'materials', 'qbd', 'uv', 'preform', 'doe', 'stability',
         'analysis')

_cache = {}


def get(name):
    """The module for a language, or None if style.py handles it inline."""
    if name in INLINE:
        return None
    if name not in _cache:
        _cache[name] = importlib.import_module(f'styles.{name}')
    return _cache[name]
