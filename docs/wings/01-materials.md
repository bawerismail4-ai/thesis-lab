> **This wing is built.** It was rendered on 29 December 2026 and is live.
> What follows is the record of how, kept because the next person to change
> this room will want it. The measured results are at the end.

# Build the Materials wing

**You are rendering one room of the Bawar Thesis Lab and putting it into the app.**
Everything you need is in this one document. Nothing in it depends on any other
wing being finished, and nothing you do here can collide with the five other
wings being built at the same time.

Expect **1 hour 10 to 1 hour 45** of rendering. The rendering is the only slow part; it uses
all the processor and no network.

---

## 1. What this wing is

Everything the thesis is made of arrives here and is checked: the gellan gum, the sumatriptan succinate, the mannitol, the DDM, each with its lot number and its certificate. The room is goods-in and the weighing room in one.

On the campus you reach it from **Reception, goods-in and the weighing room (C4 on the campus)**.

The design language is **meridian** &mdash; locked, already written, not to be
changed. Each wing has its own and no two share one.

### The store &mdash; `materials-store`

You stand at **(-0.45, 2.97, 1.62)** in the room's own metres, the goods-in bench from a few paces back, with the balance and the pH meter along it and the three lit chambers of the cold store away to your right.

| What you can touch | What it opens |
|---|---|
| What arrived | `#/s/pre-materials` |
| The gellan gum | `#/s/pre-gellan` |
| Sumatriptan succinate | `#/s/pre-drug` |
| Certificates and labels | `#/library` |
| Cold store | `#/s/pre-container` |
| Weighing out | `#/calculators` |
| Back outside | `#/outside` |

Its six pictures are `public/wings/materials-store-f.webp` and the same for
`r`, `b`, `l`, `u`, `d`.


---

## 2. Set the machine up

```bash
git clone https://github.com/bawerismail4-ai/thesis-lab.git
```

```bash
cd thesis-lab && npm install
```

```bash
blender --version
```

That must print **Blender 4.0.2**. If there is no blender at all:

```bash
sudo apt-get update && sudo apt-get install -y blender
```

The denoiser runs outside Blender and needs two Python packages. Without them
the first face renders and then stops with "No module named 'OpenEXR'":

```bash
pip install oidn OpenEXR
```

Check the rooms you are about to render are already described in the app
(they are &mdash; this is just so you can see them):

```bash
grep -n "id: 'materials-store'" -A 16 src/lab/rooms.ts
```

---

## 3. The rules, which matter more than the pictures

This repository is **public** and it is a real person's thesis. Six sessions are
working in it at once. So:

**Only ever change these files:**

- `public/wings/materials-store-{f,r,b,l,u,d}.webp` &mdash; new files, nobody else writes them
- `src/lab/rooms.ts` &mdash; **only** the `built: false` line(s) of `materials-store`, and
  only to make it `true`; and `yaw0` of those same rooms, only if §7 tells you to

**Never change any of these:**

- `package.json`, `src/core/changelog.ts` &mdash; the version and the release notes
  are written once at the end, by the session that finishes last. If every wing
  bumps the version, every wing conflicts.
- `src/core/campusRooms.ts` &mdash; the campus already points at your rooms.
- any other wing's rooms, `render/` apart from reading it, `src/styles.css`,
  `vite.config.ts`, the service worker, any test file.

**Never commit a photograph of a person.** Before every commit:

```bash
git status --porcelain | grep -iE "\.(jpg|jpeg|png|webp)$"
```

The only pictures that may appear there are your own `public/wings/*.webp`
renders. If anything else shows up, stop and remove it from the staging area.

**Never put a real person's name, email address or a supervisor's name** into a
file, a commit message or a commit author. Before every commit:

```bash
bash scripts/privacy-check.sh
```

That must print **privacy check passed**. It looks for the shape of an
email address in every tracked text file, so it catches one that was never
meant to be there without naming anybody. Leave the commit author as the
repository's default; do not set `user.name` or `user.email`.

**Do not touch the app's data model, encryption, backups or sections.** You are
hanging pictures in a room. Nothing you do should change what the notebook
stores or how it is encrypted.

---

## 4. Render it

```bash
blender -b -noaudio -P render/concept_cube.py -- \
  --wing materials --style meridian --spot store \
  --out /tmp/wings/materials-store --scratch /tmp/wings/scratch-materials-store \
  --samples 110 --px 1536
```

Each command renders six faces &mdash; front, right, back, left, up, down &mdash; from
one standing point, at 1536 pixels and 110 samples. That is the quality the
four finished rooms were done at; do not lower it, and do not raise it.

Run them **one at a time**. The machine has four cores and two renders at once
are slower than two renders in a row.

If you want to see progress:

```bash
ls -la /tmp/wings/materials-store/
```

---

## 5. Check the pictures before you trust them

```bash
scripts/room-in.sh /tmp/wings/materials-store materials-store
```

That copies the six faces into `public/wings/` and prints a line each. What you
want to see:

- **1536x1536** on every face.
- **mean between about 60 and 115** on the four side faces. Under 40 means the
  room came out too dark to read; over 140 means it is blown out.
- **clipped under about 2%** on the side faces. The `u` (ceiling) face may clip
  5&ndash;6% because the light fittings are in it; that is expected and fine.
- a total of **roughly 500 KB to 700 KB** for the room.

If a face is missing, the render did not finish. Run that room again.

---

### What a test render of this wing measured

Before these documents were written, one face of each room was rendered at a
low quality (560 pixels, 40 samples) purely to check the standing point was in
open floor and the lighting was readable. The front face came out at:

| Room | mean brightness |
|---|---|
| `materials-store` | 64.8 |

At 1536 pixels and 110 samples expect something close to this, a little
smoother. A number far below it means something has changed in the style or
the module; stop and say so rather than shipping a dark room.

---

## 6. Put the room into the app

Open `src/lab/rooms.ts`, find `materials-store`, and change:

```
    built: false,
```

to:

```
    built: true,
```

**Only on `materials-store`.** Change nothing else in that file.

Then:

```bash
npx tsc -b
```

```bash
npm run build
```

```bash
npx vitest run
```

The unit tests must end with **2859 passed** or more &mdash; the number grows as
rooms land, it must never shrink.

---

## 7. Walk the room, in a real browser

Start the preview server and leave it running:

```bash
cd /home/user/thesis-lab && nohup npx vite preview --port 4173 > /tmp/preview.log 2>&1 &
```

Then:

```bash
npm run test:rooms
```

This does the thing a person would do: it opens each room, checks all six walls
loaded and are 1536 pixels, turns all the way round, counts what it meets,
touches the thing it expects to find and checks the right screen opened. It
must print **ALL ROOM CHECKS PASSED**.

### If "no hole in the view you arrive at" fails

This is the one failure you should expect, and it is **not** a bad render.

At a few viewing angles the browser quietly refuses to draw the wall it is only
catching the edge of, and the page behind shows through as a band down the side
of the screen. The check measures how much of the arrival screen is the page's
own background colour: about 1% when the room is whole, 6% to 48% when a wall is
missing. It fails above 2.5%.

**The cure is the arrival angle, not another render.** In `src/lab/rooms.ts`,
change `yaw0` on that room by 10 or 15 degrees, `npm run build`, and run
`npm run test:rooms` again. Keep going until it passes. Angles near a multiple
of 45 degrees are the ones that fail most; angles near 0, 90, 180 and 270 are
safest.

Then look at the screenshot the suite leaves behind and check the room is
actually worth arriving at:

```bash
ls room-out/
```

You should be looking at the goods-in bench, with the balance and the pH meter in front of you and the three lit chambers of the cold store away to your right. If you are facing a blank wall, change
`yaw0` until you are not. This is a judgement call and it is worth making: the
first thing the student sees when they walk in is this one angle.

---

## 8. Commit and push

Run the two safety checks from §3 first. Then:

```bash
git add -A
```

```bash
git status --porcelain
```

Read that list. It should contain **only** your six-per-room `public/wings`
files and `src/lab/rooms.ts`. If it contains anything else, unstage it.

Commit with a message that says what you built, and end it with exactly these
two lines:

```
Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>
Claude-Session: <the URL of this session>
```

Then:

```bash
git pull --rebase origin main
```

```bash
git push origin main
```

**If the push is rejected**, another wing landed while you were rendering. That
is normal and expected. Run `git pull --rebase origin main` again and push
again. Your change is one line in `src/lab/rooms.ts` plus files nobody else
touches, so the rebase should apply cleanly. If it does report a conflict in
`src/lab/rooms.ts`, keep **both** sides &mdash; the other wing's `built: true` and
yours &mdash; and carry on.

---

## 9. Check it is actually live

Wait about two minutes after the push, then:

```bash
gh run list --limit 3
```

Both "Test and publish" and "pages build and deployment" must say **success**.
Then run the browser suite against the real site:

```bash
APP_URL=https://bawerismail4-ai.github.io/thesis-lab/ npm run test:rooms
```

It must print **ALL ROOM CHECKS PASSED** again.

---

## 10. Done means all of this

- [ ] six `.webp` files per room in `public/wings/`, 1536 px, brightness in band
- [ ] `built: true` on `materials-store`, and nothing else changed in `src/lab/rooms.ts`
- [ ] `npx tsc -b` clean
- [ ] `npx vitest run` &mdash; 2859 tests or more, none failing
- [ ] `npm run test:rooms` &mdash; ALL ROOM CHECKS PASSED, locally
- [ ] the arrival screenshot shows the goods-in bench, with the balance and the pH meter in front of you and the three lit chambers of the cold store away to your right
- [ ] privacy grep finds nothing; no photograph of a person staged
- [ ] pushed to `main`, both workflows green
- [ ] `APP_URL=https://bawerismail4-ai.github.io/thesis-lab/ npm run test:rooms` &mdash; passed against the live site

When you are finished, say which rooms you built, what the brightness numbers
were, and what `yaw0` you ended up with if you changed it.

---

## 11. Things that will go wrong, and what they mean

**"No module named bpy"** &mdash; you ran the Python directly. It only runs inside
Blender: `blender -b -noaudio -P concept_cube.py -- ...`.

**The render dies with no message** &mdash; almost always memory. Render one face at
a time by adding `--faces f`, then `--faces r`, and so on.

**A face is pure black** &mdash; the standing point is inside a wall or a cupboard.
Do not move it yourself: the eye point in `render/wings/materials.py` and the one
in `src/lab/rooms.ts` must agree, and a test reads both and fails if they do
not. If you really must move it, change **both**, by the same amount, and say so
in your commit message.

**`npm run test:rooms` cannot connect** &mdash; the preview server is not running, or
you rebuilt without restarting it. `vite preview` serves `dist`, so **always
`npm run build` after changing any source file**, before running any browser
suite.

**Two browser suites at once** &mdash; do not. They fight over the same port and the
same browser, and the failures look like real failures.

---

## 12. What this wing is not responsible for

The version number, the changelog, the campus page, the entrance hall, the other
five wings, and the old five-floor building. All of those are either already
done or belong to whoever finishes last. Render your rooms, prove them, push
them, and stop.

---

## 13. What actually happened

Rendered on 29 December 2026 at 1536 px and 110 samples. Six faces took **58
minutes**, not the 1 h 10 to 1 h 45 estimated here &mdash; the estimate came from a
denser wing.

| Face | mean | clipped | size |
|---|---|---|---|
| f | 64.1 | 0.03% | 61,790 B |
| r | 54.3 | 0.00% | 52,132 B |
| b | 58.2 | 0.14% | 106,576 B |
| l | 60.2 | 0.01% | 55,878 B |
| u | 52.8 | 0.00% | 16,352 B |
| d | 42.9 | 0.00% | 13,224 B |

305,952 bytes for the room &mdash; about half what the preformulation rooms weigh,
because this wing has large plain surfaces that compress well, not because
anything is missing.

**The arrival angle was changed, and it mattered more than expected.** At the
angle first chosen (`yaw0: -9`) you arrived facing the goods-in bench: four
metres of empty worktop with a cupboard filling one corner, and a thin dark
band down the left edge measuring 1.5%. A sweep of the whole circle gave:

| `yaw0` | hole |
|---|---|
| -9 | 1.5% |
| 38 | 0.3% |
| 85 | 0.0% |
| 131 | 0.3% |
| **178** | **0.0%** |
| -135 | 0.3% |
| -88 | 0.0% |
| -41 | **43.9%** |

`-41` is the failure this check exists to catch: close to -45, and half the
screen is the page showing through. `178` was chosen: no hole at all, and it
faces the island with the reagent wall lit behind it and the pendant overhead,
which is worth arriving to. The four bench labels are one drag away, and the
line under the picture tells you to drag.

No re-render was needed for any of this. The angle is a line in
`src/lab/rooms.ts`.
