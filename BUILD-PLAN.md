# The build plan for the sumatriptan succinate laboratory

Written before anything is built, so that it can be argued with while
arguing is still cheap. Rendering is the expensive part; changing a line
in this file is not.

---

## Why the last two attempts had to be re-planned

Not bad luck. Three specific mistakes, and this plan is built to make each
of them impossible rather than unlikely.

1. **The campus was designed outside the app.** It lived in a separate
   page, so "the building" and "the app" were two different things and had
   to be reconciled by hand. &rarr; *Fix: the scene is generated FROM the
   app's own files. It cannot describe a room the app does not have.*

2. **The 3D source of the five-floor interior was never committed** &mdash;
   only its 243 finished pictures, and a `packall.py` that is not in the
   repository. That building can never be changed again, only replaced.
   &rarr; *Fix: the scene builder is a committed file in this repository.
   Any room can be moved, renamed or relit and re-rendered in minutes,
   forever, by re-running one command.*

3. **The room programme lived in prose** &mdash; in messages, where two
   readings were always possible. &rarr; *Fix: `src/core/campusRooms.ts` is
   the single list. The renderer reads it. A test already checks that every
   room stands on a real atom and opens a real screen.*

**The promise this plan makes: after this, nothing has to be re-planned to
be changed.** Moving the imaging room to a different floor becomes an edit
and a re-render, not a redesign.

---

## 1. What is being built

The site plan is the structural formula of sumatriptan succinate, to
scale. Atom coordinates come from `src/lab/molecule.js` &mdash; the same
file the app already uses &mdash; so the plan and the building cannot
drift apart.

**29 buildings, in four wings and the grounds.**

### The bench &mdash; the indole core (9 buildings)

| | Room | What is in it | Opens |
|---|---|---|---|
| C4 | Reception, goods-in, weighing | Front desk, delivery bay, balance room with the draught shield | Materials & inventory |
| C3a | The analytical tower | UV bench, calibration standards, the HPLC | UV and calibration |
| C7a | The data tower | Workstations; the check room on the top floor | Analysis |
| C5 | Preformulation | Solubility, pH profile, DSC and FTIR benches | Preformulation |
| C6 | The fluid room | SNF make-up; **the calcium budget on the wall** | Calcium budget |
| C7 | Sol preparation | Gellan hydration, hot plates, the deaeration vessel | Formulation batches |
| N1 | The atrium | The full height of the core; **the three decision gates on the stair** | DoE |
| C2 | The gelation laboratory | Rheometer, gelation tubes, the 0&ndash;4 grading bench | DoE evaluation |
| C3 | Release and permeation | Franz cells, dialysis, the water bath | DoE evaluation |

### The amine wing, east &mdash; where a formulation becomes a dose (3)

| | Room | What is in it | Opens |
|---|---|---|---|
| NB | The device laboratory | Actuation rig, shot-weight balance, plume and spray-pattern bay | Spray performance |
| M1 | The clogging bay | Priming, re-priming, the hold-and-fire tests | Spray performance |
| M2 | The enhancer bench | DDM handling and the matrix work | Enhancer / matrix |

### The sulfonamide wing, west &mdash; safety and time (5)

| | Room | What is in it | Opens |
|---|---|---|---|
| SS | Containment | Ciliotoxicity, with its positive control | Mucosal safety |
| O1 | Imaging | Microscope, camera rig, the fixed scale bar | Figures |
| O2 | Sample preparation | Dilution, filtration, labelling | *&mdash; store, no screen* |
| NS | The stability chambers | 4&nbsp;&deg;C, 25&nbsp;&deg;C/60%, 40&nbsp;&deg;C/75% | Stability |
| M3 | Retained samples | The shelves nothing is taken from | *&mdash; store, no screen* |

### The succinate pavilion, across the water &mdash; reading and writing (8)

**No bridge.** A salt is two separate ions. You cross by boat, and a number
crosses only once it has been checked against its source.

| | Room | What is in it | Opens |
|---|---|---|---|
| K1 | The library | The references, shelved | References |
| P1 | The reading room | Prior art &mdash; what has been done | Prior art |
| P2 | The evidence room | **The gaps wall**, and the objectives against it | The gaps wall |
| K2 | Writing room one | Chapters one and two | Thesis builder |
| K3 | Writing room two | Chapters three to five | Thesis builder |
| K4 | The supervisor's office | *Named by its job. The name is in your encrypted notebook, never in this public repository.* | Supervision |
| P3 | The discussion room | Chapter readiness, the spine | Chapter readiness |
| P4 | Conclusions and the submissions desk | The format rules, the page budget | Submissions desk |

### The grounds (4)

B1, B2, S1 link bridges, and the energy centre. Exterior only.

---

## 2. What you will see

1. **The app opens outside**, from the air, in daylight. The molecule is
   the first thing on the screen.
2. **Tap a building** &mdash; or walk to the entrance &mdash; and you
   arrive at its door.
3. **Inside**, two or three views you can move between. Each has the
   benches and instruments that belong to that room.
4. **Tap the work** &mdash; the UV bench, the gaps wall, the stability
   chamber &mdash; and the app screen for it opens. Same screens as today;
   nothing you already use is taken away.
5. **Way back out** from every room, to the wing, to the campus.

The five-floor building you have now is **retired**, not deleted: its
rooms' purposes move into the wings above. Its 243 pictures go, because
they cannot be re-rendered and they will not match.

---

## 3. How it is built, and why it stays changeable

- **`render/campus.py`** &mdash; committed. Reads `molecule.js` for the atom
  positions and `campusRooms.ts` for the room list, builds the whole scene,
  and renders. One command re-makes every picture.
- **`render/rooms/*.py`** &mdash; one small file per room interior, so a
  single room can be changed without touching the others.
- **Blender 4.0, Cycles, CPU.** Measured here: 19&nbsp;s at
  960&times;540/200 samples; finals at 1600&times;900 are 2&ndash;4&nbsp;min
  each.
- **Nothing is downloaded, ever.** The sky is procedural, the materials are
  written in the file. No HDRI, no texture library, no asset pack. The app
  stays offline-only and the privacy test keeps passing.
- Output: `.webp`, in `public/lab/`, precached like everything else.

**Roughly 55 images**: 8 campus exteriors (three times of day), ~30 views
across the nine rooms that deserve three, ~17 single views for the rest.
About three hours of rendering, done in batches.

---

## 4. Order of work, and where you can stop me

| | Step | You see | You can stop me here |
|---|---|---|---|
| 1 | This plan | this file | **now &mdash; before anything is rendered** |
| 2 | Campus exteriors | 8 finished pictures | yes &mdash; if the look is wrong, we fix it before 40 interiors inherit it |
| 3 | One room, finished end to end (the atrium) | one room you can walk into | yes &mdash; this sets the standard for the rest |
| 4 | The bench wing, 9 rooms | the core, walkable | yes |
| 5 | Amine and sulfonamide wings, 8 rooms | &nbsp; | yes |
| 6 | The pavilion, 8 rooms | &nbsp; | yes |
| 7 | Retire the old building, deploy | the whole thing on your phone | &nbsp; |

Step 2 and step 3 are the real checkpoints. **I will not render 40
interiors before you have seen one and said it is right.**

---

## 5. What I am not doing

- Not copying the building in the video. The reference is for how *real* it
  looks, not what it looks like.
- Not changing any calculation, section, test or stored data. This is the
  building the app lives in, not the app.
- Not adding a server, a download, an account or an analytics call.
- Not putting anybody's name on a building.
- Not promising a moving walkthrough. These are still views you move
  between, like the building you have now &mdash; a video would be hours of
  rendering per few seconds.
