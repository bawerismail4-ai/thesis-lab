# What to render, and how big

Written after measuring rather than estimating. The question behind it: where
is the line between what can be built and what an iPhone, an iPad and a PC can
actually show? Anything past that line is time spent on something nobody sees.

## 1. The thing that changes everything

**The 3D lab is not a picture on a page. It is a cube map.** You stand inside
a box of six square faces, and `src/lab/world.ts` loads them per room:

```
public/lab/<floor><spot>-<face>.webp   +   the same name .png
```

Six faces: `f r b l u d`. Twenty rooms exist today, so 120 WebP and 120 PNG.
The PNG is not a picture - it is a depth and identity map, 320x320, where red
holds the object number and green and blue together hold 0.3 / distance. That
is what makes things clickable and gives the parallax.

So the campus is **not 55 images. It is 55 x 6 = 330**, each needing a depth
map too. And the wide-angle atrium photograph rendered last night, whatever it
looks like, **cannot be used by the app at all**: it is the wrong kind of
image. A cube face is a 90 degree square, six of which are exactly a sphere.
Any other lens leaves a seam.

## 2. What the devices can actually read

A cube face covers 90 degrees. You never see one square-on; you see parts of
two or three at once, so effective sharpness is better than the raw number.

| Device | Pixels across | 90 degrees needs |
|---|---|---|
| iPhone | ~1179 | ~1500 px |
| iPad | 1640-2048 | ~2000 px |
| PC at 1080p | 1920 | ~1900 px |

The app already settled this: its main rooms are **1280 x 1280**, its lesser
rooms 800 or 1100. 1280 sits just under what a big screen could resolve and
well past what the phone can. Going higher costs real weight for a difference
only an iPad held still would show. **1280 for rooms you stand in, 800 for
rooms you pass through, never more.**

## 3. What the devices can actually hold

Measured from the files already shipping:

| Face size | Mean weight |
|---|---|
| 1280 | 103 KB |
| 1100 | 63 KB |
| 800 | 20 KB |
| depth PNG (320) | 48 KB |

800 is **five times cheaper** than 1280. That is the biggest single lever in
the whole project, bigger than samples, bigger than quality.

Everything at 1280 would be 330 x (103 + 48) KB = **49 MB**, taking the app
from 19.7 MB to about 69 MB. Too much to install on a phone.

**But the old five-floor building is being retired, and its assets go with
it - 13.6 MB freed.** That is what makes this affordable:

| | Faces | Weight |
|---|---|---|
| Today's lab (to be deleted) | 120 | -13.6 MB |
| Tier 1, rooms you stand in, 1280 | 12 rooms = 72 | +10.9 MB |
| Tier 2, rooms you pass through, 800 | 20 rooms = 120 | +8.2 MB |
| Tier 3, the rest | 0 | 0 |

Net: **about +5 MB on today's app**. Tier 1 precached, Tier 2 cached as
visited. The install stays close to what it already is.

## 4. What is worth modelling

At 1280 px across 90 degrees, one pixel is about 6 mm at arm's length and
about 16 mm across a ten metre room. Detail below two pixels cannot be seen.

- **Build**: handrails, door frames, bench edges, equipment outlines, bottle
  and flask shapes, stair nosings, light fittings. 25 mm and up.
- **Do not build**: screw heads, cable runs, label text, instrument buttons,
  tap handles. They cost geometry and render time and land on half a pixel.

## 5. What the two new rules cost

**No people inside.** Good: they were the worst thing in last night's frame.
The scale they provided comes instead from objects at true size - bench at
900 mm, door at 2100, handrail at 1100, stool at 450, fume hood at 1500.
Those read as scale precisely because they are the sizes a person expects.

**Night inside, always, lights on.** This is the expensive one, and it is
worth being plain about why. A path tracer finds light by chance; in a dark
room most rays find none, so the picture stays noisy for a long time.
Measured: one 1280 face of a dimly lit atrium took **9 minutes** and came out
both noisy and 399 KB, because noise does not compress.

Two things fix it, and neither is "more samples":

1. **Light it like a real lab, not like a mood.** A working lab at night is
   bright - 500 lux on the bench. Bright rooms converge fast. Dim ones do not.
2. **Few large emitters, not many small ones.** A long ceiling trough is an
   easy target for a ray; a dozen little downlights are twelve hard ones.

Blender 4.0's fast renderer, Eevee, was tried and rejected: it has no bounce
light, so emissive panels light themselves and leave the room black. Not a
tuning problem - a missing feature in this version.

## 6. The denoiser, which changes the arithmetic

Ubuntu's Blender is built without OpenImageDenoise, so every bit of noise had
to be bought with samples. OIDN turns out to be on PyPI as a wheel with the
library inside. It cannot run inside Blender - Blender's Python is 3.12 and
the system's is 3.13, so numpy's C extension will not load across the two -
so the work goes out and comes back:

1. Blender renders at low samples and writes colour, albedo and normal as
   linear EXR (`lib.exr_passes`).
2. `render/tools/denoise.py` cleans it, guided by albedo and normal.
3. Blender tone-maps the result through the scene's own view transform, so a
   denoised frame looks exactly like one Blender wrote (`lib.tonemap`).

Two details that had to be worked around. opencv-python-headless is built
without EXR and silently fails to read a Cycles pass; the OpenEXR package
reads it directly. And this binding exposes only SetSharedFilterImage, with
no way to set the hdr flag, so the filter wants 0..1 and a linear render with
a 200 W emitter in it is nowhere near - hence a Reinhard squash before and
its exact inverse after.

Measured on one 640 face of the night atrium:

| | Time | File | Noise |
|---|---|---|---|
| 120 samples, as rendered | 2m25s | 83 KB | visible |
| 32 samples + denoise | **37s** | **13 KB** | none |

Same exposure to within half a grey level, and the same 3.31% of blown
highlights, so the round trip is exact rather than approximately right.

**Four times faster and six times smaller.** The campus goes from about
twenty hours of rendering to about five.

| | Faces | At | Each | Total |
|---|---|---|---|---|
| Tier 1, rooms you stand in | 72 | 1280 | ~2.5 min | ~3 h |
| Tier 2, rooms you pass through | 120 | 800 | ~1 min | ~2 h |
| Depth and identity maps | 192 | 320 | seconds | ~0.5 h |

## 7. The rule that follows from all of it

Noise costs twice: once in render time, once in file size. A clean image is
both quicker to ship and smaller to hold - 13 KB against 83 KB for the same
picture. So the sample count is not a matter of taste. It is set by the point
where the denoiser stops needing more, and that point is far lower than the
point where the eye stops seeing grain.
