# The campus, room by room, and what stands in each room

This is the build list. Nothing gets rendered at full quality until it is
agreed here, because a 360° room costs about an hour of machine time per
standing point and cannot be cheaply changed afterwards.

**Every instrument below is taken from the `equipment` field of a real
procedure in `src/templates/procedures.ts`** — 33 procedures, 165 distinct
equipment lines. Nothing here is invented to fill a room. Where a room has
no instrument, it says so.

The campus is laid out on the eight wings of the thesis plan, which is the
order the work is actually done in.

---

## A note on something that does not line up yet

`src/core/campusRooms.ts` groups the buildings by **molecular arm** —
bench / amine / sulfonamide / pavilion. The render styles are keyed to the
**thesis plan** — pavilion, materials, qbd, uv, preform, doe, stability,
analysis. These are two different maps of the same campus and they will
drift apart unless one is made to follow the other. The list below uses
the thesis plan, because that is what was agreed. `campusRooms.ts` needs
updating to match before any room goes live.

---

## What is actually being built: twelve rooms

The list further down is the full programme — fifty-one rooms, which is
what this laboratory would have if it were real. It is not the build list.
A 360° standing point at 1536 px and 110 samples costs **about two hours**
of this machine, measured, not guessed: one face of a furnished drum took
17m 24s, and a room is six faces. Fifty-one rooms is a hundred hours and
nobody would ever walk round most of them.

So the campus is built as **twelve rooms**, two for each wing where the
work is dense and one where it is not:

| Wing | Style | Rooms |
|---|---|---|
| Preformulation | terrace | the wet bench · the instrument room |
| DoE | tessera | batch preparation · evaluation |
| Analysis | solstice | the statistics room · the check room |
| Succinate pavilion | onyx | the library · the supervision table |
| Materials | meridian | one room |
| Quality by design | strata | one room |
| UV and calibration | halo | one room |
| Stability | oxide | one room |

A "room" is a standing point, not a building. The pavilion is one grand
drum and its two rooms are two places to stand in it, seven metres apart,
which share almost nothing: from the library you look across the molecule
at the writing alcove, from the table you look back at the shelves. The
preformulation wing is two separate drums, because a wet bench and an
instrument room are genuinely different rooms — and keeping powder and
water away from a DSC is why they are, in a real building too.

**Built so far:** `preform` (wet bench), `preform_b` (instruments),
`pavilion` (library, supervision). Each is a module in `render/wings/`
and an entry in `src/lab/rooms.ts`, and `tests/rooms.test.ts` reads both
and fails if they disagree about where you are standing.

---

## 1 · Succinate pavilion — *onyx*
Theory, writing and supervision. Across the water from the bench, because
no number crosses until it has been checked.

**No instruments in this wing.** Everything here is furniture.

| Room | What stands in it |
|---|---|
| The library | Shelving A–Z, the review bays (migraine and the triptans → device guidance), reading lecterns, a card index |
| The reading room | Long table, task lighting, paper trays, a scanner |
| The evidence room | The prior-art table, and the **gaps wall** — each numbered gap joined by a line to the objective that answers it |
| Writing room one | The Introduction and Chapter Two on a writing wall, plan chests, a standing desk |
| Writing room two | Chapter Three as it assembles, the figures-and-tables studio beside it, a large plotting screen |
| The supervisor's office | Meeting table, the shared-task board, the forms tray, the **sign-off desk** |
| The discussion room | 4.1 to 4.10 laid out in argument order on a long wall |
| Conclusions and submissions | Preliminary pages, format rules, the page budget, the appendices store below |

---

## 2 · Materials and inventory — *meridian*
Goods-in, the store, and proving a material is what the label says.

| Room | Equipment |
|---|---|
| Goods-in and quarantine | Pallet racking, quarantine cage, label printer, the lot/COA register |
| The weighing room | **Analytical balance 0.1 mg**, calibrated, on an anti-vibration bench with a draught shield; calibration weight set |
| The materials store | Shelving by lot, **desiccator**, fridge at 5 °C, freezer at −21 °C, light-protected amber store |
| The identity bench | **FTIR spectrometer** with KBr press *or* ATR accessory · **Differential scanning calorimeter**, aluminium pans and lids, nitrogen purge · **UV-visible spectrophotometer**, 1 cm quartz cells · **Melting point apparatus** · **pH meter** · **Agate mortar and pestle** |

*From:* `identity`, `compatibility`

---

## 3 · Quality by Design — *strata*
Where the targets are set before anything is made.

**No instruments in this wing.** The procedure itself says so: *"The QbD
section of this app, and the Risk tools inside it. Paper and a wall are
also entirely adequate for the first pass."*

| Room | What stands in it |
|---|---|
| The QTPP room | The target product profile on one wall, the long table beneath it |
| The risk room | Ishikawa wall, the FMEA board, movable risk cards and a magnetic severity/occurrence/detection matrix |
| The design-space room | A large screen for response surfaces, and the ranges written up as they are fixed |

*From:* `qbd-risk`

---

## 4 · UV and calibration — *halo*
The analytical tower. Everything numerical downstream depends on this wing.

| Room | Equipment |
|---|---|
| The UV room | **UV-visible double-beam spectrophotometer**, matched 1 cm quartz cells, on a dark bench away from the window |
| Standards and volumetric | **Class A volumetric flasks 10, 25, 50, 100 mL** and class A pipettes · **Analytical balance 0.1 mg** · **pH meter**, two buffers · **Magnetic stirrer**, **vortex mixer**, **ultrasonic bath** |
| The HPLC suite | **HPLC with UV or photodiode-array detector and autosampler** · **C18 column, 250 × 4.6 mm, 5 µm** · **Column oven** · **Degasser** (or ultrasonic bath for off-line degassing) · mobile-phase preparation bench |
| Forced degradation bay | **Stability chamber or oven at 60–80 °C** · **Photostability cabinet** |
| The validation room | The ICH Q2(R2) record wall — linearity, accuracy, precision, specificity — and the calibration graph, up to 15 aliquots |

*From:* `uv-assay`, `hplc-assay`

---

## 5 · Preformulation — *terrace*
The largest wing. Thirteen procedures live here.

| Room | Equipment |
|---|---|
| Gellan hydration bay | **Hot plate stirrer with a thermocouple that goes in the liquid, not the block** · **Water bath at 90 °C** as the gentler route · **Magnetic stirrer** and small fleas · beakers 100–250 mL with watch glasses · **Analytical balance 0.1 mg** · **pH meter** · camera with black and white cards |
| Fluids room (SNF and the calcium ladder) | **Class A volumetric glassware** · **pH meter** buffered around pH 6.4 · **0.45 µm filtration setup** · amber bottles · **magnetic stirrer** · the calcium budget on the wall |
| Gelation testing bay | **Water bath or incubator at 34 ± 1 °C** with a thermometer in it · capped glass test tubes in racks that fit the bath · **stopwatches** · **positive-displacement pipettes** for viscous solutions · **camera on a stand**, fixed background and fixed lighting |
| Rheology room | **Rotational rheometer with Peltier control** — cone-and-plate 40 mm 1–2° for the liquid, parallel plate 20–40 mm at 0.5–1 mm gap for the gel · solvent trap · **OR Brookfield-type viscometer** with small-sample adapter and thermostatted jacket · calibrated thermometer |
| Solubility and pH room | **Shaking water bath or orbital incubator**, ±0.5 °C · screw-capped 20 mL glass vials with inert liners · **small-volume pH meter** · **centrifuge** · **UV spectrophotometer** |
| Osmolality bench | **Osmometer**, freezing-point or vapour-pressure, with its own standards · class A 25 mL flasks · **water bath at 34 °C** |
| Combination matrix bench | A rack holding the vials **in the order of the table** · **magnetic stirrer** · **balance 0.1 mg** · **pH meter** · **viscometer** · camera with fixed background and black/white cards |
| Enhancer bench (DDM) | **Tensiometer** — Du Noüy ring or Wilhelmy plate — *or* a **drop-shape analyser**; a stalagmometer at a push · **conductivity meter** as the second route to the micelle concentration · **dynamic light scattering instrument** for micelle size · **UV spectrophotometer** |
| Spray feasibility bay | **The nasal pump and bottle you intend to use**, several, one per concentration · **balance 0.1 mg** · a clamp holding the bottle at a fixed **3 cm** · camera with flash, dark background and a scale bar · **laser diffraction droplet sizer** |
| Compatibility room | **FTIR** with KBr press or ATR · **DSC** · **stability chamber at 40 °C / 75 % RH** (or a desiccator over saturated NaCl in a 40 °C oven) · **agate mortar and pestle** · **HPLC** for follow-up |
| Stress battery room | **Fridge 4 °C**, **oven 40 °C**, **freezer −21 °C** · **centrifuge** with a rotor rated for the speed, balanced tubes · camera on a stand, black and white cards, a scale · **viscometer**, nasal pump, balance for the function checks |
| Irritation screening suite | **Egg incubator at 37 °C, ~60 % humidity** · **egg candler**, fine scissors, forceps, scalpel · **camera on a stand that can film**, stopwatch · **micrometer** · **Franz-type diffusion cell** · **microscope** and the histology service |
| The decision gate room | No instruments. The gate board: criteria carried from QbD, and the automatic pass/fail that decides what reaches the DoE |

*From:* `gellan-only`, `hydration-matrix`, `snf`, `gel-screening`, `ddm`, `combination-matrix`, `spray-feasibility`, `ph-solubility`, `mannitol-tonicity`, `drug-solution`, `compatibility`, `stress-battery`, `hetcam-screen`, `incorporation`, `drug-loading`

---

## 6 · DoE formulation batches — *tessera*
Where batches are made and fully characterised.

| Room | Equipment |
|---|---|
| The design atrium | The design matrix on the central table, the batches that passed around the gallery, the three decision gates on the stair. No instruments |
| Sol preparation bay | **Hot plate stirrer with a thermometer or thermocouple in the liquid, not the hot plate display** · **water bath at 90 °C** · beakers 100–250 mL with watch glasses · **balance 0.1 mg** · **pH meter** · **Type I glass vials with inert closures** · **viscometer** for the in-process check |
| Filling and labelling | The nasal pumps and bottles, a crimper, the label printer, the batch record desk |
| Routine checks bench | **Black and white background board with a bright diffuse light** · **pH meter**, two bracketing buffers · **freezing-point osmometer** · **UV spectrophotometer** · **balance 0.1 mg** · **vortex mixer**, **ultrasonic bath**, **centrifuge** |
| Device laboratory | **Balance 0.1 mg** · **actuation station** (or a written hand protocol) · **laser diffraction droplet sizer** · **high-speed camera or laser-sheet imaging** for plume geometry · ruler and camera on a stand · **vernier calipers** |
| Nasal cast room | **3D-printed sectioned nasal cast** — nostril/vestibule, nasal valve, lower turbinate, middle and upper turbinate, olfactory region, nasopharynx · a stand holding it at a defined head angle · **vacuum pump or flow generator** · **flow meter** · the spray device · **UV or HPLC** · camera |
| Sol–gel transition bay | **Rotational rheometer with Peltier control**, cone-and-plate or parallel plate · **water bath at 34 ± 0.5 °C** · identical flat-bottomed 10 mL vials with 8 mm stirrer bars · **thermometer reading to 0.1 °C** · micropipettes, timer, camera on a stand |
| Release and permeation | **Franz diffusion cells**, water jacketed, receptor 5–12 mL, area 0.6–1.8 cm², magnetic stirrers · **OR dialysis bags in a shaking water bath** · **circulating bath at 34 ± 0.5 °C** · **digital micrometer or calipers** for tissue thickness · surgical instruments, glass plate, filter paper · **UV or, preferably, HPLC** · optional **Ussing chamber** |
| Mucoadhesion bench | **Texture analyser** with a mucoadhesion rig, 10 mm cylindrical probe, temperature-controlled stage · **OR a modified two-pan balance** with platform and weights · thermostatted chamber at 34 °C · surgical instruments, glass slides, filter paper · **balance** |
| Mucosal safety suite | **Light microscope with a high-speed camera**, or a stroboscopic source · **temperature-controlled stage at 34 °C** · **dissecting microscope** and fine instruments · **plate reader** and **CO₂ incubator** · the histology service |
| In vivo suite | **Approved animal facility**, trained and licensed personnel · micropipettes with fine gel-loading tips for nasal dosing · **refrigerated centrifuge** · **freezer at −80 °C** · **HPLC with fluorescence detection, or LC-MS/MS** · **tissue homogeniser** |

*From:* `gellan-gel`, `physical-checks`, `spray`, `cast`, `sol-gel`, `gelling-capacity`, `release`, `permeation`, `mucoadhesion`, `ciliotoxicity`, `invivo`, `rheology`

---

## 7 · Stability study — *oxide*

| Room | Equipment |
|---|---|
| The chamber hall | **Stability chambers at 25 °C/60 % RH and 40 °C/75 % RH**, calibrated, monitored, with alarms · **refrigerator at 5 °C**, monitored · chart recorders on the wall |
| The pull bench | The booked pull schedule, sample trays, the timepoint board. No instruments |
| Stability testing bench | **HPLC with the validated stability-indicating method** · **pH meter** · **viscometer or rheometer** · the spray device · **balance** |
| Microbiology suite | **Microbiological containment** appropriate to the organisms · **incubators**, monitored · **autoclave** · **colony counter** · calibrated pipettes · a store at the specified challenge temperature |
| Retained samples store | Racking, labelled, held back from the chambers so a result can be gone back to |

*From:* `stability`, `preservative`

---

## 8 · Analysis — *style still to be chosen*
The data tower. **No instruments** — screens, surfaces and the check room.

| Room | What stands in it |
|---|---|
| The statistics room | ANOVA and diagnostics on the wall, the design matrix beside them |
| The response-surface room | A large 3D surface display, contour plots, the optimiser's answer |
| The modelling room | PK / NCA, IVIVC and PBPK on separate screens |
| The check room | The cross-check against R or Minitab, and the verified / unverified board. The last door before the jetty |
| Figures and tables studio | Side-by-side photo comparison with a fixed scale bar, the plotting bench, the figure register |

---

## Totals, and what it costs to render

| | |
|---|---|
| Wings | 8 |
| Rooms | **51** |
| Rooms with real instruments | 30 |
| Rooms that are furniture only | 21 |
| Distinct instruments to model | ~70 (from 165 equipment lines, deduplicated) |

### Render cost, measured not guessed

One standing point is a cube map: 6 faces. Measured on this machine,
`time ≈ 15 s + 3.5 s × megapixels × samples`.

At 1280×1280 (1.64 MP) and 110 samples: **≈ 10.8 min per face → 65 min per
standing point.**

| Plan | Standing points | Machine time |
|---|---|---|
| 2 points in every room | 102 | **≈ 110 hours** |
| 1 point in every room | 51 | **≈ 55 hours** |
| 1 point, 1024 px, 60 samples | 51 | **≈ 20 hours** |
| 1 point in 16 merged rooms (2 per wing), full quality | 16 | **≈ 17 hours** |

The container is reclaimed after a period of inactivity, so whichever is
chosen has to be done wing by wing, with each wing's faces committed and
pushed as they finish.
