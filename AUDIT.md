# What the app already has, and the one thing it is missing

An audit run against the code, not against memory. Numbers are counted
from the templates, and every gap below was confirmed three separate ways
before being written here.

**117 sections &middot; 33 procedures &middot; 324 bench steps &middot; 69 result boxes.**

---

## 1. The three things you asked about are already built

I understated all three in the build plan, which is why they looked missing.

### The combination matrix &mdash; `pre-matrix`

Not a side note. It is **fifteen rows**: each of the four components alone,
every pair, every triple, and all four together &mdash; gellan, sumatriptan,
DDM, mannitol. It also carries:

- **Order of addition screened**: the same final composition made three or
  four different ways, compared on clarity, viscosity, gelation and
  sprayability.
- **"Did anything gel in the bottle"** &mdash; gellan plus a cationic drug can
  set before it ever reaches the nose.
- pH shift against the single components, and viscosity change on mixing
  measured *against the sum of the components alone*, so more-than-additive
  shows up as interaction.

The section's own description already states the scientific reason the
gellan + sumatriptan row matters most: gellan gels when cations shield its
carboxyl groups, and sumatriptan is a protonated base, so the drug is not a
spectator.

### SNF gelation on combinations, not only on gellan &mdash; `pre-snf`

Already done. The section's sample field is
`linkTo: ['pre-gellan', 'pre-matrix', 'batches']`, so **every SNF gelation
record picks what it was run on**: a rung of the gellan ladder, a row of the
combination matrix, or a DoE batch. One test, three kinds of sample, one
table.

It records the SNF recipe and the date it was made, the temperature, the
sol-to-fluid ratio, strength against time as a grid, a second observer's
grades for agreement, time to gel, viscosity before and after with the fold
increase, gel strength, mucoadhesion and drainage.

### Spray coverage by dye &mdash; `pre-spray-perf`

Already there: `patternDye` (which dye), `patternArea` in mm&sup2;, longest
and shortest axis and their ratio. The method behind it is written out with
its FDA basis, and carries two cautions that matter for the thesis:

- The guidance deliberately does **not** name a collection distance &mdash; it
  requires you to show the distance you chose discriminates. So run more than
  one and pick the one that separates the rungs.
- **Adding dye changes the formulation you are testing.** Keep it low and
  identical across rungs, and say in the methods that it was present.

The app also marks the dye imprint as a screening stand-in for the
instrumented test, in every table, on screen and in the PDF.

---

## 2. The gap, found and closed: ten procedures had nowhere to write

**Corrected after a second pass.** My first count said twelve procedures and
123 steps. It was wrong twice over, and both corrections matter:

- It counted only result boxes written as a **named constant**
  (`logs: GELLAN_HYDRATION`). Several files write them **inline**
  (`logs: cap(...)`), and those were invisible to the count.
- So the combination matrix and spray feasibility were reported as having no
  data entry. **They had it all along** &mdash; three boxes and five boxes,
  written inline.

The true figure was **ten procedures and 106 steps**. Those are now fixed.

| Procedure | Steps | Boxes before | Boxes now |
|---|---|---|---|
| Identity and purity | 10 | 0 | 4 |
| pH&ndash;solubility profile | 8 | 0 | 4 |
| Chemical compatibility | 10 | 0 | 4 |
| UV assay | 11 | 0 | 3 |
| HPLC assay | 12 | 0 | 3 |
| Simulated nasal fluid | 8 | 0 | 1 |
| In-vitro release | 11 | 0 | 3 |
| Ex-vivo permeation | 12 | 0 | 3 |
| In-vivo pharmacokinetics | 14 | 0 | 4 |
| QbD risk assessment | 10 | 0 | 4 |

The whole analytical chapter had none: `bench-assay.ts` was 51 steps and zero
boxes, which was all of stage 3 and much of stage 4. It now has 18.

**33 procedures &middot; 323 steps &middot; 102 result boxes. No procedure is
left with steps to follow and nowhere to write.**

### Two things the fix found

**Ex-vivo permeation had no field for tissue thickness or barrier integrity.**
Both are now fields of the section. Nasal ex-vivo work varies most because the
tissue varies, and a flux from a piece whose thickness was never measured, or
whose barrier was never shown intact, is not a measurement of the formulation.

**Every choice list is now identical to the field it fills.** Seventeen were
not &mdash; a box offering "Accepted / Rejected" against a field holding
"Fit to use / Reject this lot" would have written a value the section could
not display. A test now compares them.

### The guard

`tests/captures.test.ts` previously checked a hand-written list of procedure
ids. Ten procedures were missing from that list, so nothing failed. The test
now asserts it for **every** procedure, with no list to forget to update.

---

## 3. Nothing is missing as a topic

Every section has at least one procedure whose text covers it, including the
ones with no section of their own &mdash; container compatibility,
drug&ndash;gellan binding, nasal residence, order of addition, tonicity and
osmolality. No step or procedure has been dropped.

The gap is not coverage. It is the **bridge between the procedure and the
panel**, missing on twelve of thirty-three.
