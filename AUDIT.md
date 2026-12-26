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

## 2. The real gap: twelve procedures have no data entry under their steps

This is what "I want each step's procedure within its building AND its data
entry panel" is asking for, and it is genuinely missing.

A step can carry **result boxes** &mdash; you record the number at the moment
you measure it, and it lands straight in the right field of the right
section. 69 steps have them. **123 steps do not.**

| Procedure | Steps | Boxes |
|---|---|---|
| Combination matrix | 8 | **0** |
| Spray feasibility (incl. dye coverage) | 8 | **0** |
| UV assay | 11 | **0** |
| HPLC assay | 12 | **0** |
| Identity and purity | 10 | **0** |
| pH&ndash;solubility profile | 8 | **0** |
| Chemical compatibility | 10 | **0** |
| SNF preparation | 8 | **0** |
| In-vitro release | 11 | **0** |
| Ex-vivo permeation | 12 | **0** |
| In-vivo pharmacokinetics | 15 | **0** |
| QbD risk assessment | 10 | **0** |

**The whole analytical chapter has none.** `bench-assay.ts` is 51 steps and
zero result boxes &mdash; that is UV, HPLC, identity, pH&ndash;solubility and
compatibility, which is all of stage 3 and much of stage 4.

### Why it matters

Without boxes the procedure is a thing you *read*, and the section is a thing
you *fill in afterwards*. In between is paper, or memory. That gap is where
numbers get transcribed wrongly, and it is the single most likely place for
an error that no test in this app can catch.

### What fixing it means

For each of the 123 steps, decide what is written down at that moment and
which field of which section it belongs in &mdash; then the box appears under
the step, and typing into it writes the record. Nothing new to learn: it is
the same mechanism already working on the gellan ladder, the gelation test
and the preservative study.

---

## 3. Nothing is missing as a topic

Every section has at least one procedure whose text covers it, including the
ones with no section of their own &mdash; container compatibility,
drug&ndash;gellan binding, nasal residence, order of addition, tonicity and
osmolality. No step or procedure has been dropped.

The gap is not coverage. It is the **bridge between the procedure and the
panel**, missing on twelve of thirty-three.
