# The sumatriptan succinate laboratory &mdash; the full plan

The site plan is the structural formula of sumatriptan succinate, to scale.
**28 buildings**, one per atom, and they are laid out as the SEVEN STAGES OF
THE THESIS, in order. Walking the campus walks the thesis.

Atom positions come from `src/lab/molecule.js`; rooms from
`src/core/campusRooms.ts`. The renderer reads both, so the plan and the
building cannot drift apart.

---

## The seven stages, and where each one is

| | Stage | Buildings | Floors |
|---|---|---|---|
| **1** | Materials | C4 | 6 |
| **2** | Quality by Design | N1, the atrium | 8 |
| **3** | UV and calibration | C3a, south tower | 9 |
| **4** | Preformulation | C7, C6, C5 | 6 + 6 + 7 |
| **5** | DoE and full characterisation | C2, C3 + the amine wing NB, M1, M2 | 7 + 7 + 6 + 2 + 2 |
| **6** | Stability | the sulfonamide wing SS, NS, O1, O2, M3 | 7 + 4 + 2 + 2 + 2 |
| **7** | Analysis | C7a, north tower | 9 |
| **&mdash;** | Theory, writing and supervision | the succinate pavilion, 8 buildings | &nbsp; |

The two nine-floor fusion towers come out as **UV** and **Analysis**, facing
each other across the core. That is not an arrangement; it is where the
molecule puts them.

---

## Stage 1 &mdash; Materials. C4, the south block

**It is the main entrance.** Materials arrive at the door.

- Ground: goods-in. Deliveries, certificates of analysis.
- 1st: the weighing room, with the draught shield.
- 2nd: identity and purity of the drug as received.
- 3rd: the excipients &mdash; gellan, DDM, mannitol &mdash; as received.
- 4th&ndash;5th: the store.

Opens: **Materials &amp; inventory**.

---

## Stage 2 &mdash; Quality by Design. N1, the atrium

The void the whole core encloses, eight floors, and **the three decision
gates are on its stair**. QbD is where the criteria are set, and a gate is a
decision against those criteria, so they belong in the same building.

- The QTPP, on the ground floor where everyone passes it.
- The critical quality attributes.
- The risk assessment &mdash; Ishikawa, then FMEA.
- The design space, once there is one.
- **Gate 1** on the stair: what leaves preformulation for the DoE.
- **Gate 2**: what leaves the DoE for confirmation.
- **Gate 3**: whether the confirmation batch confirms.

Opens: **Quality by Design**, and the three gates.

---

## Stage 3 &mdash; UV and calibration. C3a, the south fusion tower, 9 floors

Nothing downstream can be quantified until this works.

- The method dossier: wavelength, solvent, linear range, from the literature.
- The standards bench, up to 15 aliquots.
- The calibration curve, with its graph and its r&sup2;.
- Accuracy, precision, LOD and LOQ.
- **The HPLC suite, upper floors.** UV at one wavelength cannot tell intact
  drug from a degradation product that absorbs in the same region, so the
  stability study in stage 6 is read here, on a separating method, not on
  the UV bench.

Opens: **UV and calibration**.

---

## Stage 4 &mdash; Preformulation. C7, C6, C5 &mdash; 19 floors between them

Your largest chapter: fourteen subsections, in three buildings, walked in
ring order C7 &rarr; C6 &rarr; C5.

### C7, the north block &mdash; the polymer
- Gellan hydration, the ladder 0.1 to 1.0% w/v in ten steps.
- SNF gelation across the ladder, at every time point to one hour.
- The matrix work: gellan with DDM, and with mannitol.

### C6, the north-west block &mdash; the drug
- Sumatriptan concentration determination.
- The pH profile, and the partition coefficient with it.
- Drug&ndash;polymer interaction.
- Excipient compatibility: FTIR and DSC.
- Stress testing.

### C5, the west block &mdash; the product
*This is the building the sulfonamide wing leaves from.*
- Spray performance &mdash; **the limited set**: priming actuations, shot
  weight consistency, low fill weight. Enough to eliminate a concentration
  that cannot be sprayed at all, not the full characterisation.
- Container compatibility.
- Microbial quality and the preservative.
- Mucosal safety.
- The handover: what carries into the design.

Then **Gate 1**, back in the atrium.

Opens: **Preformulation**, subsection by subsection.

---

## Stage 5 &mdash; DoE and full characterisation. C2, C3, and the amine wing

### C2, the east block &mdash; formulation batches
Preparation of every batch the design calls for: amounts, order of addition,
hydration, handling and storage.

### C3, where the amine wing leaves &mdash; evaluation
Rheology, gelation strength and time, drug content, in-vitro release,
permeation. The bench tests on the formulation itself.

### The amine wing &mdash; the device. NB, M1, M2
**The arm that takes the proton is where a formulation becomes a dose.**
Reached over two link bridges, B1 and B2.
- **NB**, the amine, 6 floors: shot weight, delivered dose, spray pattern,
  plume geometry, droplet size distribution, spray content uniformity.
- **M1**: the clogging bay &mdash; priming, re-priming, hold-and-fire.
- **M2**: droplet sizing.

**The DoE is analysed before stage 6 begins** &mdash; ANOVA, model fitting,
response surface, desirability, then the optimised formulation, then a
confirmation batch. That analysis happens in C7a, the north tower, and
**Gate 2** and **Gate 3** are passed in the atrium. Stability runs on the
confirmed batch, not before.

Opens: **DoE** &mdash; batches, evaluation, analysis.

---

## Stage 6 &mdash; Stability. The sulfonamide wing

Reached over the S1 bridge from C5. The slow work, away from the bench.

- **SS**, the sulfur, four-square, 7 floors: the chambers. 4&nbsp;&deg;C,
  25&nbsp;&deg;C/60% RH, 40&nbsp;&deg;C/75% RH.
- **NS**, 4 floors: the pull-point bay. At each time point &mdash; assay by
  HPLC, pH, gelation, viscosity, appearance.
- **O1**, an oxygen dome: imaging, with the fixed scale bar, at every pull.
- **O2**, the other dome: sample preparation. Dilution, filtration, labelling.
- **M3**: retained samples. The shelves nothing is taken from.

Opens: **Stability**.

---

## Stage 7 &mdash; Analysis. C7a, the north fusion tower, 9 floors

- Lower floors: **the DoE analysis** &mdash; ANOVA, diagnostics, response
  surfaces, optimisation and desirability.
- Middle: the overall analysis. Pooled statistics, in-silico modelling,
  IVIVC if you do one.
- **Top floor: the check room.** Verified against the source, cross-checked
  in another program, the change log. Nothing leaves this building unchecked.

Opens: **Analysis**, **In-silico modelling**, **the check room**.

---

## The succinate pavilion &mdash; theory, writing and supervision

Across the water. **There is no bridge, because there is no bond:** a salt is
two separate ions. You cross by boat, and a number crosses only once it has
been checked in the tower.

| | Room | Opens |
|---|---|---|
| K1 | The library &mdash; the references, shelved | References |
| P1 | Prior art &mdash; what has been done | Prior art |
| P2 | **The gaps wall** &mdash; the gaps, and the objectives against them | The gaps wall |
| K2 | Writing room one &mdash; chapters one and two | Thesis builder |
| K3 | Writing room two &mdash; chapters three to five | Thesis builder |
| K4 | **The supervisor's office** &mdash; meetings, tasks, supervision forms, sign-off | Supervision |
| P3 | The discussion room &mdash; chapter readiness, the thesis spine | Chapter readiness |
| P4 | Conclusions and the submissions desk | Submissions desk |

*K4 is named by its job. The name is in your encrypted notebook, never in
this public repository.*

---

## The bridges

B1 and B2 carry you to the amine wing. S1 carries you to the sulfonamide
wing. Nothing carries you to the pavilion.

---

## What this fixes

The earlier plan placed rooms by chemistry, which split preformulation
across three wings &mdash; gellan in the core, SNF on the other side of the
core, spray performance out in the amine wing, though all three are
preformulation in your app. **Here each stage is one place, and the stages
are in order.** The only shared facility is the amine wing, used lightly in
stage 4 and fully in stage 5, which is the one place where sharing is the
honest answer: it is the same spray rig either way.

---

## What the rendering costs

Measured on this machine (4 cores, Blender 4.0 Cycles, CPU only), not
estimated: the atrium reached 5 samples in 61 seconds at 1600&times;900 with
haze, so a full-quality frame of a large volume is **about 50 minutes**.

| Recipe | Per room | All 55 |
|---|---|---|
| 1600&times;900, 300 samples, haze | ~50 min | ~46 h |
| 1600&times;900, 150 samples, no haze | ~12 min | ~11 h |
| 1280&times;720, 120 samples, no haze | ~6 min | ~5.5 h |

**The haze is the expensive part**, and it earns its cost only in a tall
volume where the sun comes through glass and the air is worth seeing. In a
small lab room it buys nothing, so it goes on the big spaces only: the
atrium, the two towers, and the entrance.

### Settled

Two recipes, in `render/lib.py` as `RECIPES` so this is not re-decided:

- **hero** &mdash; 1600&times;900, 300 samples, haze, quality 85. The four tall
  volumes only: the atrium, both towers, the entrance. These are the ones
  shown on a laptop, and the only ones where haze earns its cost.
- **standard** &mdash; 1280&times;720, 160 samples, no haze, quality 82.
  Everything else. Same detail and the same materials; smaller frame.

**The deciding factor is app weight, not picture quality.** This is an
offline-first PWA that installs on a phone. It is already about 20 MB and
takes roughly 54 seconds to install. Measured, by re-encoding a real frame:

| Setting | Each | All 55 | App becomes |
|---|---|---|---|
| 1600&times;900 q92 | 392 KB | 21 MB | 41 MB |
| 1600&times;900 q85 | 250 KB | 13 MB | 33 MB |
| **1280&times;720 q82** | **~165 KB** | **~9 MB** | **~29 MB** |

A 1280-wide image is also already past what an iPhone can show &mdash; about
1179 px across. The larger frame costs double the download and four times the
render, and puts the same picture on the phone.

**Not everything gets precached.** The eight campus exteriors and the four
hero rooms go in the precache; the rest cache themselves as they are visited,
with a button to fetch them all before travelling. That keeps the install
light without giving up working offline.

**Rendered in batches, during sessions.** Roughly fourteen hours in total, but
not queued unattended: this container is reclaimed after a stretch of
inactivity, so a long overnight batch would most likely be killed part way.

Samples past that buy noise reduction and nothing else. What makes a room
look real is what is in it &mdash; slabs with joints, mullions, brackets,
nosings, pendants at several depths, furniture, and people at true scale
&mdash; and that is modelling, not render time.
