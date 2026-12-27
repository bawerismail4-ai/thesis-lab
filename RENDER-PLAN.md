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

## 6. The rule that follows from all of it

Noise costs twice: once in render time, once in file size. A clean image is
both quicker to ship and smaller to hold. So the sample count is not set by
taste, it is set by the point where the WebP stops growing.
