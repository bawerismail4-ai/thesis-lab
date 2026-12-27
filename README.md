# Thesis Lab

A private, offline app for my master’s thesis in pharmaceutics:
*Development, optimization and evaluation of an intranasal in situ gel of a 5-HT1 receptor agonist.*

It works on iPhone, Android and laptop browsers, can be added to the home screen like a normal
app, and works with **no internet connection**.

---

## Outside: the campus is the molecule

**Menu → How it looks → Outside: the campus**, or from the reception desk,
which is where the front doors are.

The plan of the site is the structural formula of **sumatriptan succinate**,
drawn to scale and then built. Every atom is a building:

| | |
|---|---|
| The indole core, in the middle | the bench &mdash; preformulation, the fluid room, sol preparation, the gelation laboratory, the analytical and data towers, and the atrium where the design of experiments happens |
| The **amine wing**, east | the device laboratory. The arm that takes the proton is where a formulation becomes a dose: shot weight, delivered dose, spray pattern, plume, droplet size, priming |
| The **sulfonamide wing**, west | the safety arm. Ciliotoxicity with its positive control, imaging, the stability chambers, the retained samples |
| The **succinate**, across water | writing, reading and supervision. The library, the evidence room, the two writing rooms, the supervisor's office, the discussion room and the submissions desk |

**There is no bridge to the succinate, because there is no bond.** A salt is
two separate ions. A number crosses that water only once it has been checked
against its source.

It opens from the air, in daylight, because that is the only view the plan can
be read in &mdash; from the ground it is just a campus. **Touching a building
opens the work done in it:** the analytical tower opens UV and calibration, the
fluid room opens the calcium budget, the atrium opens the design of
experiments. Twenty-four of the twenty-nine buildings open a screen; the rest
are link bridges and the sample stores.

Nothing is downloaded: every texture is drawn when the view opens, so it works
with no signal at all. On a device that cannot run 3D the campus is written out
in words instead, and every building in that list still opens.

The supervisor's office is named by its job, not by a person &mdash; that name
belongs in the supervision records inside the notebook, where it is encrypted.

---


## Bawar's Lab: the home screen

The app opens on a building of five floors that you walk through. The ground
floor is the reception, the first holds the library, meeting room and writing
room, the second is the preformulation laboratory, the third the design of
experiments laboratory, and the fourth analysis. Each object opens one part of
the notebook and lists the real screens and the latest entries behind it.
**Floors** is the lift, **Tour** walks past everything on this floor, and
**Map** is the floor plan with a plain list. The plain dashboard is still in
the menu, and *Appearance* chooses which of the two the app opens on.

- `src/core/building.ts` decides what each object holds, from the same lists as
  the menu. `tests/building.test.ts` fails if a screen or section is missing.
- `src/lab/floors.json` is written from the 3D model by `packall.py`: the
  standing places, the box around every object, and how much of each can be
  seen from where. `src/lab/floors.ts` adds only the names.
- `src/lab/world.ts` draws a floor and takes the lift between floors. It never
  reads the notebook. `src/lab/books.ts` puts your own references on the
  library shelves, A to Z; `src/lab/people.ts` is the two people who walk in it.
- `public/lab/` holds the pictures: for each standing place, six views
  (`<floor><place>-<face>.webp`) and six distance pictures (`.png`). They are
  stored on the device with the rest of the app, so it works offline. The
  people (`public/lab/people/`) are fetched when first shown and then kept.
- Who opens the lab is asked on the lock screen: Dr. Bawar writes, Dr. Huner
  reads and writes only in what the two of them share (`core/supervisorAccess.ts`).
- The browser tests start on the dashboard (`scripts/home.mjs`);
  `npm run test:lab` tests the building itself.



## Chapter One, as evidence rather than as prose

An introduction is judged on one question, and it is not whether it reads
well: **why these objectives and not seven others?** A reader who cannot
trace an objective back to something the literature genuinely leaves open has
no reason to accept it, and an examiner will ask.

Three sections make that chain a structure instead of an assertion:

| Section | One record per | The field that matters |
|---|---|---|
| **Prior art** | study you have read | *What this study did NOT settle* |
| **Gaps in the literature** | hole, numbered | *What the literature does not settle, in one sentence*, and *where you looked before claiming it* |
| **Objectives** | objective, numbered | *The gap it closes*, and *the sections that will answer it* |

**The gaps wall** then reads the chain in both directions and asks the three
questions nobody asks of their own introduction:

- is there a gap you identified and then never answered?
- is there an objective with no gap behind it?
- is there an objective whose evidence sections are still empty?

None of them is an error. Each has a perfectly good answer &mdash; a gap can
be out of scope, an objective can be methodological, a section can be work
not yet done. The point is to put the question in front of you while there is
still time to answer it.

## The whole thesis, subsection by subsection

Under **Chapter readiness → The whole thesis**: the shape a formulation
thesis usually takes, from 1.1 to 5.3, with the discussion laid out 4.1 to
4.10. Each subsection names the sections of the notebook that feed it and says
where it stands.

Nothing in it is compulsory and nothing is written into the notebook. It
exists so that something missing shows up as missing rather than as nothing at
all &mdash; and so that the twenty subsections that can be drafted from
reading alone, with no results at all, are visible as a list you can start
tonight.

## The submissions desk

The part between a finished Chapter Five and a thesis the registry will
accept. Nobody builds a tool for it and it is what costs people their
submission date.

- **Eleven preliminary pages** in the order they are bound, each with the
  thing that actually goes wrong with it. Several need somebody else's
  signature, which is the reason to start them now rather than in the last
  week. Four can only be finished last, and are listed separately.
- **Ten format rules** to copy from *your* handbook. The app suggests what is
  common and says plainly that it has not read your handbook and will not
  pretend to.
- **A length budget** per chapter, as proportions, against what is drafted.

## Three decision gates

A formulation study has three moments where work either continues or stops.
All three run on the same engine, and all three obey the same rule: **nothing
stores a verdict and there is nowhere to type one.** Change a measurement and
the decision changes with it, on screen and in every report.

| | Question | Between |
|---|---|---|
| **Gate 1** | Which candidates are worth making design batches of? | preformulation → design |
| **Gate 2** | Which design batches are worth the full evaluation panel? | made → measured |
| **Gate 3** | Is the optimum the model predicted real when you make it? | modelled → confirmed |

Gate 2 exists because the full panel is months of work per batch, and a batch
that separated overnight does not need them. A batch rejected there is still a
result: it is a point on the edge of the design space, and the gate keeps the
reason.

Gate 3 exists because the optimiser **always** returns an optimum. It returns
one from a model fitted to a handful of points, and the model does not know
whether it is extrapolating. Gate 3 is where predicted and measured are put
side by side against the prediction interval, before the word "optimised" is
written anywhere.

## The calcium budget

Low-acyl gellan gels because calcium bridges the carboxylates on neighbouring
chains. In the nose that calcium comes from nasal fluid, and there is not much
of it. So the question that decides whether an ion-triggered nasal gel works
at all is arithmetic: **does the fluid supply enough calcium to bridge the
polymer that lands in it?**

Almost nobody does this sum. A gellan concentration is chosen because it
gelled in a beaker with a generous volume of fluid, and the beaker ratio is
nothing like the ratio in a nose.

The calculator (Calculators → Nasal) puts three numbers side by side: what the
fluid supplies at your dilution, what bridging stoichiometrically asks for,
and &mdash; if you have measured one &mdash; your critical ionic
concentration. When the theory and the measurement disagree it **reports the
disagreement** rather than choosing between them, because that disagreement is
a real finding about your system. It never says a gel will form: only the
bench settles that.

---


## Gellan solutions: the polymer alone, before anything is mixed with it

The first subsection under Preformulation, and deliberately first. Ten rungs
of gellan in water, 0.1 to 1.0&nbsp;% w/v, with no drug, no dodecyl maltoside
and no mannitol.

### Why alone, and why first

In the finished formulation everything moves at once. If the spray pump
blocks there, nothing tells you which component did it. This ladder answers
one question &mdash; **what does gellan concentration alone do?** &mdash; and
every later result is read against it. It also fixes the range the design of
experiments will explore, which is otherwise guessed.

### Why 0.1 to 1.0, when the literature says 0.2 to 0.5

Because the ends are the interesting part. Galgatte studied 0.2, 0.3 and 0.4
and found 0.2 the best balance of viscosity and mucoadhesion; the salbutamol
work used 0.2 to 0.5; the gastrodin work used 0.5. A ladder that covers only
that window cannot show you where the behaviour changes. The rungs below and
above are there to find the edges, and **a rung that fails is a result**
&mdash; it is what defines the space the factorial design may use.

### Making each rung

Eight steps, written to be followed with the bottle in your hand. Three
independent nasal in situ gel papers agree on the temperature: **90&nbsp;°C
with stirring until no solids remain, then cool to room temperature.** They
do *not* agree on the hold time &mdash; 20 minutes in one, an hour in
another, "until dissolved" in the third. Where the sources agree, the app
states it; where they disagree, it says so and tells you to follow the
endpoint rather than a clock.

The traps are printed with the step they belong to:

- **% w/v is grams per 100&nbsp;mL of *final* solution.** Not per 100&nbsp;g,
  not per 100&nbsp;mL of water. Make up to volume *cold*, in a volumetric
  flask. Getting this wrong biases every rung the same way, so nothing in the
  data looks odd.
- **Sprinkle the gum onto a vortex; never tip it in.** A lump gels on the
  outside and seals dry powder inside, and no amount of stirring will fix it.
- **A rung with fisheyes is discarded, not strained.** Once you have taken
  solid out, you no longer know its concentration.
- **A rung that sets solid while cooling is a reportable result**, not a
  failed preparation. It means that concentration is not sprayable at all.
  Photograph it and move on &mdash; do not reheat it to rescue it.
- **Rest every rung for the same time, in the same water.** Otherwise the
  ladder is measuring time, or your water's calcium, as well as
  concentration.

### Looking at it, and gelling it

Appearance and clarity, pH, osmolality, sol viscosity, gelation capacity in
simulated nasal fluid, time to gel, viscosity after gelation, the calcium at
gelation onset, gel strength, mucoadhesion, and retention on a tilted
surface.

Two of those are judgements rather than measurements, and the app treats them
as such. **Gelation capacity** uses the three-step vial scale from the
risperidone gellan work (+ gels but slips, ++ between, +++ firm and does not
slip) and asks for a second observer who has not seen your grades. **Time to
gel** makes you write the endpoint down before the first rung, because "when
it gels" means different things to different people and to the same person on
different days.

A viscosity may not be reported without its instrument, geometry, shear rate
and temperature &mdash; gellan is shear-thinning, so a number without them is
not a measurement. And where a published figure exists (one review collects
post-transition viscosities at roughly 56 to 4681&nbsp;cP and a gel strength
near 89&nbsp;g), the app gives it as orientation and says in as many words
that it is **not a specification**.

### The gelation test, and why it is one grid per batch

Two things vary at once, and neither can be dropped. **How much nasal fluid**
the sol meets decides whether it gels at all &mdash; a formulation that only
sets at equal volumes of fluid is a laboratory artefact, because the nose
holds very little. **How long it takes** decides whether it was any use; a
gel that forms after the dose has run down the throat has not helped.

So the record is a single table for each gellan batch: a row for each nasal
fluid strength (25, 50, 75 and 100&nbsp;% of the standard recipe) and a
column for 30&nbsp;s, 1, 2, 5, 15, 30 and 60&nbsp;min, plus the time it first
reached grade 3. One tap on *Gelation time course, one batch* lays the whole
grid out. You grade the cells, and nothing is typed twice &mdash; the
alternative is the same data entered thirty times, which is how a long
experiment stops being recorded properly somewhere around tube eleven.

A gel that forms in ten seconds at quarter-strength fluid is a different
formulation from one needing an hour at full strength, and only a time course
tells them apart.

**It stops at an hour.** A tube not gelled by 60&nbsp;minutes is recorded as
not gelled, because mucociliary clearance has carried the dose away long
before then. An overnight gel written down as a gel is the single most
misleading number this test can produce, since it reads as a pass in a
results table.

The nine written steps cover making and dating the fluid (calcium chloride
last, into a large volume &mdash; added to concentrated salt it comes out of
solution and you have made a weaker fluid than you recorded), diluting it to
the four strengths, bringing everything to 34&nbsp;°C, **fixing the endpoint
and the go/no-go rule in writing before the first tube**, mixing once and
starting the clock, grading at each time point, stopping at an hour, a second
observer, and photographing each tube against its own row.

Two ways this test is quietly ruined, both named with the step they belong
to: **stirring after the sol and the fluid meet**, which breaks the structure
as it forms and makes a good rung look like it never set; and **tilting a set
tube repeatedly**, since every tilt is itself a small experiment.

### Sprayability

Eight tests, taken from the FDA nasal spray CMC guidance, which was read
directly for this chapter rather than from memory.

| Test | What it answers |
|---|---|
| Priming and repriming | How many actuations before a full shot, and how long before it needs priming again |
| Shot weight consistency | Does every actuation deliver the same amount |
| Spray pattern and dye coverage | What shape and how big is the footprint |
| Plume geometry | What shape is the spray in the air |
| Droplet size distribution | How fine is it &mdash; and how much could reach the lung |
| Tail-off near exhaustion | What comes out past the labelled number of sprays |
| Actuations per container | How many full doses a bottle really gives |
| Weight loss | Does water escape and concentrate the gellan left behind |

Where the guidance gives a number, it is quoted exactly: individual sprays
within **±15&nbsp;%** of target weight and the mean within **±10&nbsp;%**; an
ovality range of **1.00 to 1.30** as its own worked example; **D10, D50, D90,
span and the percentage of droplets below 10&nbsp;µm**.

### Where the app refuses to give you a number

This is the part worth reading twice.

**There is no standard priming count.** The guidance requires you to
establish "the number of sprays recommended to prime or reprime the unit" and
sets no value. Published and commercial products use anywhere from five to
ten, because it depends on the pump, the bottle and the formulation &mdash;
and with a viscous gellan sol it is very likely to differ from the pump
maker's figure for water. So the app gives you the study, not a number.

**There is no named spray-pattern distance either.** The guidance asks for
the opposite: data showing that the distance you chose "will provide the
optimal discriminatory capability". Run more than one and pick the one that
separates the rungs.

### Tail-off, which is what "low fill weight" actually means

Keep actuating past the labelled number of sprays, weighing every shot, until
no more sprays are possible. Plot it. The guidance calls this *Profiling of
Sprays Near Container Exhaustion* and says plainly what it is for: these
studies "help determine if the target fill and any proposed overfill of the
containers are justified".

Two things make it practical for a student. It explicitly allows weighing
instead of an assay &mdash; "SCU testing can be replaced by pump delivery
testing for solution formulations" &mdash; so you need a balance, not an
HPLC. And it is nearly always skipped, which means doing it is a real
contribution rather than a box ticked. It is also where a viscous formulation
misbehaves most, since tail-off "can vary as a function of pump design,
container geometry, and formulation", and gellan left in a dip tube is
exactly that.

### Preformulation is one menu entry now

A free-form section called "Preformulation" used to sit one line away from
the Preformulation workbench in the menu. The section is **Preformulation
notes**, and both live under one hub with the subsections as tabs &mdash; the
same arrangement as the Library, Quality by Design and UV and calibration.

Three subsections also became one. *Gellan hydration trials*, *Gelation
screening* and *Spray feasibility* were each running their own version of the
same ladder. There is now exactly one place the gellan ladder lives.

## Sumatriptan concentration: what dissolves, and what the dose needs

The second Preformulation subsection, and the one that decides whether the
formulation is possible at all. One record per medium, so the solubilities sit
side by side.

### The arithmetic comes first, because that is where this drug trips you up

There are two numbers both called "the dose". Sumatriptan base has a relative
molecular mass of about 295.4; the succinate salt about 413.5. The FDA
injection label states the equivalence outright, and twice over &mdash;
*8.4&nbsp;mg of sumatriptan succinate equivalent to 6&nbsp;mg of sumatriptan*,
and *5.6&nbsp;mg equivalent to 4&nbsp;mg*. Both give a factor of **1.400**.

So a dose written as 20&nbsp;mg of sumatriptan means weighing **28.0&nbsp;mg**
of the succinate. Weigh 20&nbsp;mg of the salt and you have made a
14.3&nbsp;mg dose while writing 20&nbsp;mg in the thesis &mdash; a **29&nbsp;%
error** that survives every statistic, every calibration curve and every
release profile, because nothing downstream can see it.

The app therefore never stores "the dose" as one number. It stores the basis
too, and converts. The record form makes you state which basis the whole
project uses.

### The live calculator, and the finding it returns

Enter the dose, the basis, what one actuation delivers and how many
actuations, and it gives the concentration the vehicle must carry in both
bases. Enter your measured solubility and it says whether that is reachable.

Start it where the marketed product sits &mdash; 20&nbsp;mg in
100&nbsp;&micro;L &mdash; and it returns the result this subsection is really
about. That is 200&nbsp;mg/mL as base, but **280&nbsp;mg/mL as the
succinate**, which is at or above everything the succinate is reported to
dissolve. The marketed spray does not use the succinate: its excipient list
includes sulfuric acid, which makes a different salt in situ. So the marketed
dose may simply not be reachable with sumatriptan succinate in one nostril,
and establishing that is a result, not a failure.

You cannot spray your way out of it either. A nostril holds roughly 100 to
140&nbsp;&micro;L before the dose runs back out, so the volume is fixed by
anatomy. The honest options are a smaller dose, a second actuation, both
nostrils, or a different salt &mdash; and each of those is a sentence in the
thesis.

### The published figures disagree, and the app says so

One product monograph gives about 101&nbsp;mg/mL in water at 20&nbsp;&deg;C
and 54&nbsp;mg/mL at 4&nbsp;&deg;C (62 and 109&nbsp;mg/mL in saline). Another
has been reported at 200&nbsp;mg/mL at 25&nbsp;&deg;C. Both cannot be right to
better than twofold. Two of the three FDA nasal labels say the free base is
*very slightly soluble* while the third copies the salt's wording onto it.

None of that is averaged away. It is the reason the subsection exists: you
measure it, and you treat the published value as an expectation to check
rather than a specification to meet.

**Solubility nearly halves between a bench and a fridge.** That is the most
practical number here, and there is a cold challenge for it: hold an aliquot
at 2 to 8&nbsp;&deg;C, inspect it cold, then warm it and inspect again.
Crystals that do not redissolve fail outright; crystals that do are a warning
the concentration sits too near saturation. The calculator flags anything
above two thirds of saturation as tight.

### The USP scale, and the word that is not on it

Each band is laid out with its conversion into mg/mL, so a pharmacopoeial word
can be compared with a bench number. Note that **"readily soluble" &mdash; the
phrase the FDA labels use for the succinate &mdash; is not a USP term at all.**
Quote it as label wording if you quote it, and give a measured figure instead.

### Five media, nine shake-flask steps

Water (the check on your own method &mdash; miss ~100&nbsp;mg/mL at room
temperature and something is wrong), simulated nasal fluid on the same recipe
as the gellan chapter, phosphate buffer at pH&nbsp;6.4 (the sumatriptan gellan
precedent) and pH&nbsp;5.5 (the marketed spray's own pH), and **the placebo
vehicle itself** &mdash; the flask everyone skips and the only one that answers
the real question, because solubility in water does not transfer to solubility
in a gel.

The method insists on two things people quietly skip. **Solid must be left
over at the end**; without it you measured the concentration you made, not the
one the medium holds, and the number is a lower bound dressed up as a result.
And **equilibrium must be shown, not assumed** &mdash; sample at 1, 6, 24 and
48&nbsp;h and plot it. If the curve rises then falls you are watching
degradation, not equilibration.

Phase separation is named as the place the method goes wrong in both
directions: hard centrifugation overstates solubility by carrying colloids
into the supernatant, filters understate it by adsorbing drug, and the first
filtrate is the most depleted &mdash; which is why it is discarded. Filter at
the test temperature, or you will report the solubility of the syringe.

### The hold: 0, 24 and 72 hours, as one grid

One table per record: a row for each time point, columns for clarity, pH,
assay as a percentage of time zero, and colour. One tap on *Hold at 0, 24 and
72 hours* lays it out.

- **Any visible precipitate fails**, with no tolerance to argue about. A nasal
  spray that throws a crystal can block its own actuator.
- **A pH move over 0.5 units fails.** The compatibility literature uses a
  10&nbsp;% change, but pH is a logarithm &mdash; 10&nbsp;% of 5.5 is 0.55
  units, so "10&nbsp;%" quietly means half a unit. The app says half a unit.
- **Assay below 95&nbsp;% of time zero fails**, measured against the same
  solution at time zero, not against the intended concentration (that would
  fold your weighing error into the stability result).
- **Any new colour** is recorded as something to investigate, not a pass.

A solution that is clear when you make it has shown nothing. One that is clear
after three days has.

Osmolality is measured here too, before any mannitol. There is no pass mark:
the marketed nasal spray is **742&nbsp;mOsmol** and approved, while the
injection is held at **291**. The nose plainly tolerates what a vein does not,
so chasing 290 in a nasal gel is a choice you must be able to justify, not a
requirement.

### Two duplicates removed

*Solubility and the calibration* held both the solubility work and a second
copy of the UV calibration. The calibration has had its own section since
v1.6.0, so that section is gone; its real content &mdash; saturation
solubility, the concentration the dose needs, filter loss, the proof of
saturation &mdash; moved here. The drug colour-over-three-days field on *Each
component alone* is gone too, since the hold grid covers it.

## The five subsections the regulators ask for

After the gellan and sumatriptan chapters were finished, the whole
Preformulation chapter was checked against four documents: the European
Pharmacopoeia monograph on nasal preparations (0676), its chapter on
microbiological quality (5.1.4), the United States Pharmacopeia chapter on
whether a preservative actually works (&lt;51&gt;), and the European Medicines
Agency guideline on inhalation and nasal products.

That check found five things the chapter could not record, and two places
where the same work was being asked for twice. All seven are fixed.

### Microbial quality and preservative

**This is the one with a trap in it, and the trap is specific to your
formulation.**

The European Pharmacopoeia says that an aqueous nasal preparation supplied in
a multidose container has to contain a suitable preservative at a suitable
concentration — unless the preparation has adequate antimicrobial properties
of its own, or unless leaving it out is otherwise justified and authorised.
It also says that where you use one, you must demonstrate during development
both that you *needed* it and that it *works*.

The usual preservative in a nasal spray is benzalkonium chloride. It carries
a positive charge. Deacetylated gellan gum carries a negative charge — that
is the whole reason calcium turns it into a gel. Put a positive and a
negative together in one bottle and the expected result is that they stick to
each other: the preservative stops preserving and the gel stops gelling.

So the subsection asks the questions in the order that saves you a month:

1. **Do you even need one?** A single-dose container removes the requirement
   outright. So does a product that preserves itself. Both are proper
   answers, and both are offered.
2. **What charge is it?** Rule out the cationic ones on principle, and record
   that you did. This is the step that is worth an afternoon.
3. **Does the gel survive it?** Before any 28-day study. Gelation grade, pH
   and drug assay, each against the preservative-free control.
4. **Only then, does it kill anything?**

The 28-day challenge test is **one table, not twenty boxes**. Press
*Preservative challenge, 28 days* and the app lays out a row for each of the
five organisms the pharmacopoeia names — *S. aureus*, *E. coli*,
*P. aeruginosa*, *C. albicans*, *A. brasiliensis* — against columns for days
0, 7, 14 and 28.

Two more things the subsection insists on, because both are ways a failed
preservative turns into an apparent pass:

- **Validate the recovery method first, not afterwards.** A preserved product
  suppresses the very organisms you are trying to count. Unless the
  preservative is neutralised and you have shown the neutralisation works,
  your counts are of something else.
- **Count the inoculum, do not assume it.** Every log reduction is expressed
  relative to what went in. If that number is wrong, all of them are.

Microbial limits and the in-use test sit on the same record. The in-use test
— actuating the bottle as a patient would, over the labelled in-use period —
is the one that fails, because it is the only one where the container is
opened, touched and breathed on repeatedly.

**On the acceptance criteria, the app is deliberately careful.** For a
non-sterile nasal product the figures reported are a 2.0 log reduction in
bacteria by day 14 with no increase to day 28, and no increase in yeasts and
moulds. But secondary sources disagree about whether a nasal product sits in
USP Category 1 or Category 2, and the difference matters. The app says so,
rather than printing a number it cannot stand behind. Copy the criteria out
of the chapter edition your laboratory follows, and tell the app which one
you used — it will not let you mix the European and American criteria in one
table, because they are different tests with different numbers.

### Drug and polymer interaction

Sumatriptan has a tertiary amine with a pKa of 9.63, so at nasal pH it is
protonated and positively charged. Gellan is negatively charged. They will
interact.

**No study of a small cationic drug with deacetylated gellan was found
anywhere in the literature search done for this app.** Gellan's
polyelectrolyte complexation is well documented with chitosan — which is a
*polymer* that happens to be positively charged, not a drug molecule. So this
is a finding for you to make rather than a result to repeat, and the app says
that in the subsection's own description instead of inventing a citation.

Why it matters: if a real fraction of your drug is held on the polymer, then
your content assay and your release profile are both measuring something
other than what they appear to be measuring.

The subsection asks for the bound fraction across a range of pH — the
interaction should weaken as the pH falls and the carboxylates protonate, and
showing that switch is what proves the effect is electrostatic rather than
something else. It also asks two questions that are cheap and easy to forget:

- **Was the membrane checked with drug alone first?** Filters and dialysis
  membranes adsorb drug. Without a blank, that loss is reported as binding to
  the polymer, and the two have completely different consequences.
- **Does the drug itself trigger gelation?** It is a cation, and gellan gels
  with cations. A formulation that sets in its own bottle before it ever
  reaches a nose has failed, and this is the cheapest possible test for it.

### Container and device compatibility

How much drug the bottle and the pump quietly take out of solution, and what
they put in.

Everything is measured **against a glass control filled from the same batch
on the same day** — without one, a drop in assay cannot be told from the
assay drifting. The pulls go in as a grid: a row per time point, columns for
container assay, control assay, appearance and pH.

One easy mistake the subsection guards against: a surfactant changes what
sticks to plastic. Testing the drug on its own and using that result for the
real formulation is common and wrong, so there is a box to confirm you
repeated it with the enhancer present.

### pH profile: solubility and stability

Two curves, not two numbers.

Sumatriptan brings its own acid-base chemistry — the succinate pKa values are
4.21 and 5.67, the amine 9.63 — so both solubility and stability turn inside
the range a nasal formulation can use. **The pH that dissolves best and the
pH that keeps best need not be the same pH**, and the subsection is built
around letting them disagree: it records each separately, then asks which one
you chose and why, in a sentence that goes straight into the thesis.

It also holds you to two things that make the curves mean something: keep the
ionic strength constant across the series (with an ion-triggered polymer,
salt is never neutral), and say which buffer species you used at each point,
because changing species mid-curve puts a step in the data that looks like
chemistry.

And one last question that is easy to skip: **does it still gel at the pH you
chose?** Gellan is a polyacid. A pH picked purely on drug grounds can quietly
cost you the gel.

### What carries into the design

The last record of the chapter, and the shortest.

The gellan range with both edges and what set them, the drug concentration
and which basis it is stated on, the enhancer levels, the pH, the osmolality
target, the preservative decision, the container. Everything here was
measured somewhere else; the point of collecting it is that it is **signed
and dated before the first design batch is made**.

Three fields matter more than they look:

- **What was excluded, and why.** The rungs and combinations that failed.
  This is what stops a reader asking why you did not try the obvious thing,
  and it is what your design space is built from.
- **What is being assumed rather than measured.** Every design rests on
  something untested. Naming those things now is what lets you interpret a
  surprising result later instead of explaining it away.
- **The date the ranges stopped changing.** If that date is later than your
  first design batch, say so in the thesis. It is a protocol deviation, not a
  detail.

### Two duplicates removed

**"Gellan solutions" is gone.** It lived under Evaluation and described
itself as "the polymer on its own, before any drug" — which is exactly what
"Gellan solutions: the ladder" does, one menu group away. Two sections asking
for the same readings is how a notebook ends up with half a ladder in each.
Its result boxes now land in the preformulation ladder.

**"Each component alone" no longer offers gellan.** It kept a leftover copy
of the 0.1 to 1.0 % ladder. The ladder field stays — the enhancer and the
tonicity agent need one — but gellan is asked for in one place and one place
only.

### Reading the traces, not just filing them

*Materials as received* used to attach the DSC, FTIR and XRD files and stop
there. A file nobody can interpret two years later is not a result, so there
are now fields for what each one **showed**: the DSC onset and peak, the FTIR
bands you identified and whether the spectrum matches a reference, and
whether the diffractogram says crystalline or amorphous.

The FTIR bands in particular have to be written down *here*, before anything
is mixed — the compatibility work compares against them, and without them
recorded first, "no band shifted" has nothing to be measured against.

Certificates of analysis stay where you put them, in Materials and inventory.
The new field is a cross-reference, not a second copy — with one piece of
advice attached: check that the certificate's melting point and your own DSC
onset agree, because when they disagree, one of them is about a different
batch.

### The enhancer, past the point where it forms micelles

*Each component alone* measured surface tension and the critical micelle
concentration and stopped. Three questions have been added:

- **Which side of the CMC does your working level sit on?** Below it the
  enhancer acts as single molecules; above it there are micelles that can
  hold drug. The two sides are different formulations, and the answer changes
  how your release data must be read.
- **What does it do to the gel?** A surfactant that quietly weakens the gel
  is found far too late, because the sol still looks and sprays the same.
- **Haemolysis against concentration**, as a cheap stand-in for membrane
  damage — with a box for the two controls, because a haemolysis percentage
  without a 0 % and a 100 % is not a percentage of anything.

No published haemolysis or ciliotoxicity figure for dodecyl maltoside turned
up in the literature search for this app, so the app says so: measuring it is
a contribution rather than a repetition.

## The decision gate: which formulations go into the design

The last subsection of Preformulation, and the only place in the app where
**the app makes the decision, not you**.

One record per candidate formulation — including the ones you expect to fail.
Press *Load the quality attributes from my QbD work* and every critical
quality attribute from your Quality by Design chapter arrives as a row,
carrying how critical it is and how it is measured. You set the limit for
each, you enter what you measured, and the verdict follows.

**There is nowhere in this section to type a verdict.** No field for it, and
nothing stores one. The decision is worked out again from the limits and the
measurements every single time it is shown — on screen, in a report, in the
exported data. Change one number and the decision changes with it. A report
printed last month and the app today cannot disagree, because neither is
remembering a conclusion; both are doing the arithmetic.

### How it decides

Four outcomes, in this order:

| Outcome | When |
|---|---|
| **Does not go into the design** | A critical attribute failed its limit |
| **Cannot be decided yet** | A critical attribute has no limit, or no measurement |
| **Goes forward, with a reason in writing** | Everything critical passed, something lower failed |
| **Goes into the design** | Every critical attribute was judged, and passed |

The order is the argument.

**One failed critical attribute is enough.** It rejects the candidate on its
own, and nothing else is weighed against it. That is what *critical* means in
the ICH Q8 sense — an attribute the product fails the patient without. If the
gate averaged a score across attributes, a good viscosity could buy off a
failed assay, and that would be the most dangerous thing this app could do.
So it does not average anything.

**A criterion with no limit cannot pass.** This is the one people expect to
work differently. An attribute you never set a limit for is not quietly
satisfied — it leaves the gate *undecided*, which is the honest answer and the
one that sends you somewhere useful. The app tells you which attributes are
blocking and which of the two things they need: a limit, or a measurement.
Those send you to different places — one to the literature and your
supervisor, the other to the bench — so the app names them separately and
reports the missing limits first.

### Why most of the limits arrive empty

This is deliberate, and it is the part worth understanding.

**There is no pharmacopoeial monograph for an in situ nasal gel.** Your
Quality by Design chapter already says so, attribute by attribute: gelation on
contact says *"No pharmacopoeial criterion exists — set your own, state the
scale, and keep it"*; viscosity before gelation says *"Set from your own pump
trials; there is no compendial number."*

So the gate loads those attributes **with no number in them**. The only one it
pre-fills is the drug assay, at 90.0 to 110.0 % of label claim — and even
there it carries a note telling you to confirm the interval against the
monograph you are actually working to.

It would have been easy to fill the rest with plausible-looking figures. That
would have turned *your* decision into *the app's guess*, and your thesis
would then be defending a number nobody chose. A limit in a thesis is a claim,
and you have to be able to say where it came from. Each row has a box for
exactly that: where this limit comes from — a pharmacopoeia, a paper, or your
own argument — and the source or the reasoning in one line.

### Out of scope is not the same as passed

Some attributes genuinely cannot be judged before the design batches exist. A
full droplet size distribution needs a laser diffractometer and real batches.

You can mark such a row **out of scope, with a reason**. It stops blocking the
decision, it is not counted as a pass, and the reason stays on the record and
goes into the report. Three states that would otherwise look identical — not
measured, deliberately deferred, and passed — stay visibly different.

### The question the gate asks you

> **The limits were set before the measurements.**

Setting a limit after seeing the result is the single commonest way a go/no-go
gate stops being one: the limit quietly becomes whatever the batch achieved,
and a decision turns into a justification. The app cannot stop you doing that.
It can only ask, record your answer, and leave the question visible in the
report. If you cannot tick it, say why in the notes — an honest protocol
deviation is worth more than a tidy table.

### What to do with a rejection

Write down why. A rejected candidate is not a wasted experiment: the rungs and
combinations that fail are what define the edges of your design space, and
"we rejected 0.8 % because it would not spray" is a result that belongs in the
thesis. The notes field at the bottom says so, and the gate asks you to agree
a rejection with your supervisor before you stop work on it.

## Where the overlapping sections went

The app grew an Evaluation chapter before it grew a Preformulation chapter,
and the two ended up asking some of the same questions. Three sections were
resolved; four that looked like duplicates were deliberately kept.

### Deleted: Gelation temperature

An ion-triggered gellan gel **does not have a gelation temperature**. It gels
when it meets the calcium and sodium in nasal fluid, not when it reaches a
temperature. The section said exactly that in its own description — and then
asked you to fill it in anyway.

A field that cannot be measured is worse than an absent one, because sooner or
later somebody writes a number in it. If you later run a thermosensitive
system, that is a different formulation and deserves its own section.

### Deleted: Gelation time

Eight fields doing, less well, what **Gelation in simulated nasal fluid**
already does: the
nasal-fluid time course, graded at every rung, at four fluid strengths, at
eight time points from 30 seconds to an hour, with the time it first became a
gel recorded per tube.

The bench panel that used to write into it now writes into Gelation in
simulated nasal fluid, so no reading lost its home.

### Merged: Nasal mucosal safety → Mucosal safety and irritation

Two sections asking one question — *does this harm the lining of the nose?*
What actually differed was the **stage**, and a stage is a field, not a
section. It is now the first field: screening a component or a rung, the
formulation itself, or repeated exposure.

**This merge closed a real gap.** Ciliary beat frequency only ever existed in
the Evaluation section, so the preformulation chapter had no way to record the
single measurement that matters most for a nasal product. A formulation that
stops the cilia stops the nose clearing itself, and a surfactant enhancer is
exactly the class of excipient that does it. It is in the preformulation
chapter now:

| Field | Why it is there |
|---|---|
| Baseline beat frequency | Everything else is a percentage of it |
| During exposure | Whether the formulation slows the cilia |
| **After washing** | **Whether they come back** |
| Recovered within an hour | The summary number |
| Cell viability | On RPMI 2650 or equivalent |
| Repeated exposure | A migraine patient may dose more than once |

The after-washing series is the one that decides tolerability. Cilia that slow
and recover are a tolerable product; cilia that do not recover are not, and
nothing else in the record tells the two apart.

The group list keeps **Formulation without the enhancer** — the comparison
that shows whether damage is the enhancer's doing or the polymer's, and the
one a reviewer will ask for.

The egg-membrane screen is untouched: haemorrhage, lysis and coagulation times
are still there, as is the warning that the egg test cannot replace a
mammalian irritation test.

### Kept on purpose

| Section | Looks like | Why it stays |
|---|---|---|
| **Ion-triggered gelation** | `criticalCa` in the gellan ladder | Rheometer data — G′/G″ sweep and crossover. A crossover is not a vial grade |
| **Viscosity** | `solViscosity`, `gelViscosity` | Spindle, speed and shear rate on formulated batches |
| **Mucoadhesion** | `mucoadhesion` in the nasal fluid section | Detachment force on tissue, per batch |
| **Spray performance (Evaluation)** | the preformulation spray section | Instrumented work on finished batches, to the FDA guidance, with laser droplet sizing |

Each of these records instrument work on formulated batches. The
preformulation screens answer "is this polymer worth carrying forward"; these
answer "does this batch meet its specification". Deleting them would have cost
real data and real distinctions.

### A guard against the next deletion

Deleting a section silently breaks every bench panel that fed it, and nothing
on screen would say so — the reading would just go nowhere. A test now walks
every step of every procedure in the app and fails if any result panel points
at a section that no longer exists.

## Finding things in the menu

The sidebar grew one line at a time. Every new screen went under a single
heading called **Tools**, and by the time there were twenty-six of them it was
a column of unrelated words — a chapter of the thesis, then a stopwatch, then
the backup, then the music — in which nothing could be found by looking, only
by reading from the top.

It is six headings now, in the order the work happens:

| Heading | What is under it |
|---|---|
| **Chapters** | Preformulation, DoE, UV and calibration, Quality by Design, Analysis, In-silico modelling. The parts of the thesis, each with its own plan. |
| **At the bench** | Ready-made procedures, Timers, Calculators, Import measurements, Batch flow, Characterisation. What you open while your hands are busy. |
| **Checking** | Checked against the source, Checked in another program, Supervisor sign-off — and the supervisor chat, if you have switched it on. |
| **Writing up** | Figures and tables, Draw figures, Compare photos, Export PDF. |
| **Your notebook** | Backup, Changes & undo, Recovery sheet, Device check. |
| **How it looks** | Appearance, Music, Settings. |

Nothing was removed. A test holds the list of every screen that was in the
flat Tools list and fails if one goes missing while the lines are being moved
around, and a second one checks that every line still points at a screen the
app actually has.

**A heading over a single section now disappears — unless you typed it.**
*METHODS*, with one line under it, was a label with a label above it; that
section is shown as a plain line instead. But a heading **you** chose is how
you think about your own work, so it stays however few sections sit under it,
and it comes back by itself as soon as a second section joins it. The app can
only tidy away its own names, never yours.

## The preformulation chapter: sixteen stages, and which is which

Sixteen subsections is a lot, and several of them sounded like each other.
This is what each one is for, in the order the chapter runs them — which is
the order you would actually do them at the bench.

| # | Stage | The one question it answers |
|---|---|---|
| 1 | Materials as received | Is this lot what the label says? Appearance, loss on drying, the pH of a 1 % solution, DSC, FTIR, XRD. |
| 2 | Each component alone | How does DDM, mannitol or the preservative behave on its own in solution? |
| 3 | Gellan solutions: the ladder | The 0.1 to 1.0 % ladder: how each rung was made, and what the solution itself is like — clear, what pH, what viscosity. |
| 4 | Gelation in simulated nasal fluid | What nasal fluid does to a sample: how strongly and how fast it gels, out to an hour. |
| 5 | Spray performance | Whether a sample comes out of a pump properly: priming, shot weight, pattern, plume, droplet size, tail-off. |
| 6 | Sumatriptan concentration | How much dissolves in the media you will use, and does the dose fit in a nasal volume? |
| 7 | pH profile | How solubility and stability change across the pH range, so you can choose a formulation pH. |
| 8 | Drug–gellan binding and release | Does the positively charged drug stick to the negatively charged polymer, and does that slow its release? |
| 9 | Combination matrix | What happens when you put them together. |
| 10 | Chemical compatibility | Eight weeks at 40 °C and 75 % humidity: does any excipient destroy the drug? |
| 11 | Container and device compatibility | Does the bottle or the pump take the drug out of solution? |
| 12 | Microbial quality and preservative | Is a preservative needed, and does it work? (Ph. Eur. 0676 asks for both.) |
| 13 | Mucosal safety and irritation | Does it harm the tissue? |
| 14 | Stress and the screening design | Freeze–thaw, centrifugation, light, heat. |
| 15 | Design factors and ranges | The ranges and fixed values the design of experiments will start from. |
| 16 | Decision gate | Which candidates go through to the design. Worked out by the app, never typed in. |

### Stages 3, 4 and 5: why the gellan work is three sections, not one

For a while it was one section called *Gellan testing*, holding the whole
battery. That was wrong, and here is why.

Making a gellan solution and looking at it is a gellan question. Putting a
sample in simulated nasal fluid and watching it gel is **not** — you will run
that same test on the combination matrices, and again on every design batch.
So is spraying: the pump does not care what is in the bottle. While those two
were blocks of fields inside the gellan section, they could only ever be
recorded for a rung of the ladder. A matrix tested in exactly the same way had
nowhere to put its result, and could never be shown beside the rung it came
from — which is the entire reason for running both.

They are three sections now, and the two shared ones begin with the same
question: **which sample is this?** The answer is a list, grouped by where the
samples come from:

- **Gellan solutions: the ladder** — the ten rungs,
- **Combination matrix** — the mixtures,
- **Formulation batches** — the design batches, once they exist.

Pick one and the record is titled by it, so a list of nasal-fluid results
reads as a list of samples rather than a column of dates. A group with nothing
in it is not offered: formulation batches will not appear in the list for the
first weeks of the work, which is correct, because there are none.

Nothing was lost in the split. Every field that was on the old combined
section is on one of the three, and a test pins that list so it stays true.

### The three pairs people ask about

**Materials as received and Materials & inventory.** Not the same list.
Inventory holds what you *have*: supplier, lot number, how much is left, the
expiry date, the certificate of analysis. Materials as received holds what
each lot *is*, measured by you. They used to overlap — the testing section
asked for the expiry date and the certificate again — and they do not now.
Its Material field is a link into the inventory, so a lot is written down
once and the two records find each other.

**Drug–gellan binding and release, and Chemical compatibility.** The first is
physical and takes an afternoon: a cationic drug and an anionic polymer in
one bottle, how much is bound, and whether that slows the release. The second
is chemical and takes eight weeks: 1:1 mixtures held at 40 °C and 75 %
humidity, and how much drug is left at the end. They were called "Drug and
polymer interaction" and "Drug and excipient compatibility", which gave you
no way to tell them apart.

**Design factors and ranges, and the Decision gate.** The gate answers
**which** formulations go through, one record for each candidate, judged
against the quality limits. Design factors and ranges answers **with what**:
the low and high levels of each factor, the values held fixed, the responses
you will measure. One record for the design as a whole, dated before the
first design batch is made.

### And one that is gone

Your notebook may still show a section called **Spot measurements** — before
that, just **Preformulation**. It was the free-form section the app started
with, from the days when the whole chapter was one box: Study, Sample,
Conditions, Measurements, Result.

It was kept for a while because it seemed to do one job no stage did — a
single measurement with its replicates, belonging to nowhere. Checked
properly, that was no longer true. Of the studies it offered:

| It offered | Which now has a stage of its own |
|---|---|
| Organoleptic properties | Materials as received → Appearance |
| Melting point | Materials as received → DSC melting onset |
| Solubility | Sumatriptan concentration → Saturation solubility |
| UV λmax | Drug content → Wavelength |
| Calibration curve | Calibration records → The calibration |
| FTIR compatibility | Materials as received → FTIR trace |
| DSC | Materials as received → DSC trace |
| **Partition coefficient** | **nowhere — so it moved, see below** |

Seven of the eight were duplicates of a stage built for them, and the risk of
a near-duplicate is always the same: half your DSC traces filed in one place
and half in the other, with no way to tell which set is complete when you come
to write the chapter.

**The partition coefficient is now in the pH profile**, which is where an
ionisable drug's partition belongs. The section asks for three things: log P
of the free base, which is a property of the molecule; log D against pH, which
is what is actually in your bottle; and how you obtained the number, because
shake-flask, HPLC and a calculated value do not agree and a reader cannot tell
them apart from the figure alone. That is the third curve in a subsection that
already had two, and it carries the trade-off that matters: for a base, the pH
that dissolves the most drug is usually the pH that lets the least of it cross.
It is also where the sentence justifying the DDM belongs.

**If Spot measurements is in your notebook with work in it, nothing will
remove it.** The app lists a retired section, says what replaced it and why,
and offers to clear it only while it is completely empty — the removal re-reads
the count itself rather than trusting the list it was given. Move anything you
want to keep into the stage it belongs to, then clear it yourself.

## “I updated the app and nothing changed”

If you have been using this notebook for a while, an update to the app does
**not** change the sections you already have. That is on purpose, and it is
the single most important safety rule in here: an update must never be able
to reach into work you have already done and rewrite it.

The cost is real, though, and it is worth saying plainly. When a section gets
a clearer name, or loses a field because another section already held that
information, or has its description rewritten to say which of two similar
studies it is — none of that reaches a notebook that already exists. The app
changes. Your screen does not. From where you are sitting, the work was never
done.

### The one button that fixes it

Open **Preformulation**, **DoE**, or **Add / edit sections**. If your
notebook is behind, there is a yellow panel at the top saying so, with:

> **Bring 9 sections up to date**  ·  *Show me exactly what changes*

Press **Show me exactly what changes** first. It lists every single thing it
would do, in words:

- each rename, as *old name* → *new name*
- each field it would add, and each it would remove, and why
- each field it is **keeping** because you have a measurement in it

Then press the button. It is one step, so **Undo** puts everything back.

### What it will never do

This matters more than anything else the button does, so it is tested
directly, and the tests are the kind that fail loudly:

| It will never | Because |
|---|---|
| Change or delete a record | Your measurements are the whole point of the app |
| Remove a field that has anything in it | Even one value in one record keeps the field, and you are told it was kept |
| Touch a section you made yourself | It is yours, not the app's |
| Touch a field you added yourself | Same reason |
| Rename a field you renamed yourself | You chose that word on purpose |
| Change a section's id | That is what every record is attached to |

A section that the app has **replaced** and that still holds work is never
removed either. It is listed, with a note of where that work belongs now, and
you move it yourself and delete the empty section when you are satisfied.

### If you would rather do it by hand

You never have to press it. Everything it does, you can do yourself in **Add /
edit sections**: rename a section, change which heading it sits under, add or
remove a field. The button is a shortcut, not a gatekeeper.

## Why your notebook has sections the app no longer has

**This is the cause of nearly every duplicate you have seen, so it is worth
understanding once.**

This app writes its sections into your notebook **once**, when the notebook is
first set up, and then never rewrites them. That is deliberate, and it is the
right choice: it means no update can ever reach into work you have already
done and change it.

It has a cost, though, and the cost only shows up once a notebook is a few
months old. When a section is replaced by a better one:

- the **new** section does not arrive in your notebook on its own (you add it
  from *+ Add a ready-made section*, or from the button on the Preformulation
  plan), and
- the **old** section does not leave on its own either.

So an old notebook slowly fills up with sections the app itself no longer
ships, sitting in the menu beside the sections that replaced them. From where
you are standing those are duplicates, and they are.

This is why your notebook still has **Gelation time** and **Gelation
temperature** months after you asked for them to go, and **Gellan solutions**,
which was replaced by the preformulation ladder. They went from the app the
day you asked.
They stayed in your notebook because nothing in the app had any way of telling
you.

### What to do about it

Open **Add / edit sections**. If your notebook has any of them, a panel lists
them with:

- what each one is now called in the app, so you can find it in your menu
- **what replaced it**, and whether that replacement is actually in your
  notebook yet
- **why** it went, in enough detail to check against your own memory
- **how many records are in it**

Then:

| If it is… | What the app does |
| --- | --- |
| **Empty** | One button removes it. All the empty ones go in a single write, so one **Undo** brings them all back. |
| **Holding anything at all** | Nothing. The app will not touch it. |

That second row is the important one. A section with a measurement in it is
never offered for removal, and the code refuses to remove one even if
something asks it to — there is a test whose only job is to try that and
confirm it fails. You open it, copy what you need into the section named
beside it, and delete it yourself from **Edit** when you are satisfied nothing
is left.

A menu that needs tidying is a small problem. A lost measurement is not.

## The tab strips: three tabs, not twenty-four

The chapter strips used to list every section in the chapter. For the Library,
with four sections, that is a useful quick switcher. For **DoE**, with
twenty-four, it was six lines of small text with the three parts lost at the
front of it — and "Formulation batches" appeared **twice**, once as a part and
once as the section of the same name directly beneath, which reads as a
duplicate.

**Preformulation** was worse: nineteen sections, with *Gellan method* sitting
directly above the gellan section, and *Drug concentration* above *Sumatriptan
concentration*. Those are not duplicates — one is the written chapter, the
other is where you record the work — but side by side in a strip there is no
way to tell.

Both strips now hold only their own parts:

- **DoE** — Formulation batches · Evaluation · Analysis
- **Preformulation** — The plan · Gellan method · Drug concentration

The sections are listed **inside** the part they belong to, each with a line
saying what it is for and how many records are in it, which is a better place
to choose one from than a wall of small tabs. On a section page the strip is
still there with the right part lit up, so you are never more than one tap from
the chapter.

To move a section between the three parts of DoE, open **Add / edit sections**,
press **Edit**, and type `Formulation batches`, `Evaluation` or `Analysis` in
the menu heading box. That is all it takes, and no code is involved.

## The DoE chapter

**Formulation comes after preformulation, and in the app it used to be
scattered.** The batches were in one place, the fifteen evaluation sections in
another, the design and the statistics in a third. There is now one menu entry,
**DoE**, with three parts along the top.

| Part | What it is for |
| --- | --- |
| **Formulation batches** | The batches you actually make, how each was made, and how it is kept |
| **Evaluation** | Every measurement you take on a batch. Each one is a response the design can model |
| **Analysis** | The design itself, and the screens that turn the measurements into results |

Nothing was rebuilt to do this and nothing was lost. The sections are the same
sections; they are filed under a chapter now instead of lying loose in the menu.

### You can move things between the three yourself

The three parts are nothing clever — they are the same plain **menu headings**
the rest of the app uses. Open **Add / edit sections**, press **Edit** on any
section, and type `Evaluation`, `Formulation batches` or `Analysis` in the menu
heading box. That section moves. Type something else and it leaves the chapter
altogether.

This is deliberate. A thesis is not a fixed shape, and you should not have to
ask for code to change where something sits.

### The gate hands its survivors over

The decision gate at the end of preformulation decides which formulations are
worth making. On **Formulation batches** the app now lists every formulation
the gate judged **carry** or **conditional**, with the decision beside it. Tick
the ones you want and press the button: a batch record is written for each one,
with the composition copied across and a note of which gate decision it came
from.

Two things it will not do:

- A formulation the gate **rejected** is not offered.
- Nor is one the gate has **not judged yet**. "Not yet known" is not the same as
  "good enough", and making a batch of an unjudged formulation would quietly
  turn one into the other.

The verdict is always recalculated from the measurements when the list is
built. It is never read back from something stored earlier, so correcting a
measurement changes who is offered.

### Every batch carries its own copy of how it was made

Open a new batch and you will see **How this batch was actually made**, empty,
with one button: *Load the N steps of this procedure*. Press it and the written
preparation procedure is copied into the batch as real, tickable steps.

Once they are in the batch they are **that batch's own**. Editing them records
what you actually did on the day — the temperature you really reached, the step
you had to repeat — and the master procedure in Experimental steps is left
alone. This is the difference between a protocol and a batch record, and a
thesis needs both.

The button disappears the moment a batch has any steps in it, so it can never
overwrite work you have already done.

### What the batch record asks, and why

Each of these is in the preparation procedure's own list of critical
parameters. That is why they are fields you fill in rather than prose you might
forget to write.

- **Which water.** Tap water carries the calcium and magnesium that gel low-acyl
  gellan prematurely. A batch made with tap water is not the same experiment.
- **Hydration temperature**, and **how long it stood** before use.
- **Whether the pH was adjusted**, and **whether it is a placebo** — a placebo
  batch that gets mixed up with a real one ruins a release study.

And how it is kept, which matters as much as how it was made:

- the **container** and whether it was **protected from light**
- the **storage condition**, from room temperature to 40 °C / 75 % RH
- a **use-by date**
- whether a **retained sample** was taken

A retained sample is worth a great deal three months later, when a result looks
strange and you want to re-test the actual batch rather than a fresh one you
hope is the same.

Batches with a use-by date now appear on the dashboard's **Expiring soon** card
beside the materials. Evaluating a batch past its use-by is the same mistake as
using a reagent past its expiry, and the card used to watch only the reagents.

There is also a field for **deviations from the procedure**, which is not the
same as a batch with none. A thesis that records what went wrong is more
believable than one that records nothing.

## Nasal residence time, and an honest note about where it came from

The literature search behind this chapter was looking for an evaluation the app
had nowhere for. It found one, and it is not a small one: **nasal residence
time** is the single claim an in situ gel exists to support. The whole argument
for gelling in the nose is that the formulation stays on the mucosa longer than
a solution does. The app had no section for it.

It has one now, under Evaluation, and it asks **which of three approaches you
used** — and does not treat them as equal:

1. **Gamma scintigraphy in a living subject.** The strong evidence. It watches
   the formulation where it actually is.
2. **A tilted excised mucosa with a tracked marker.** The common laboratory
   substitute, and a reasonable one.
3. **Washing the formulation off at intervals and measuring what comes away.**
   This measures release and calls it retention. It is the weakest of the three
   and the section says so.

It also insists on a **control**, because a retention figure on its own says
nothing at all. Six hours means nothing until you know the plain solution
cleared in fifteen minutes. The control options include *no control*, and
choosing it is a way of admitting the limitation rather than hiding it.

The section records the **whole curve** — how much is retained at each time
point — not just a half-life read off it. You can derive a half-life from a
curve; you cannot recover a curve from a half-life.

**Where this came from.** The ranking above, and the section built from it, are
reasoned from the logic of the test itself. They are not taken from a document
this app has read. The app says so on the section, in those words, and it offers
you **no citation** for it. Offering one that had not been read would be worse
than offering none: a citation that was never read looks like evidence. When you
write this chapter, find the method paper for whichever approach you use and
cite that.

## Every step has somewhere to write the answer

A procedure you can only read is a procedure that sends you back to paper in the
middle of the work, and paper is where a number gets copied across wrongly — the
one kind of mistake no test in this app can catch.

An audit of all **33 ready-made procedures** found **102 result boxes against 323
steps**, and the gaps were not spread evenly. The stability study had one box for
twelve steps: "test everything at time zero", "run a photostability study",
"propose a shelf life" all had nowhere to go. The nasal cast study had one for
eleven, with no place for the mass balance, the inspiratory flow or the
deposition photograph.

**All 323 steps now have result boxes.** Each box writes into a real field of a
real section — same unit, same choices — so a reading lands in its own field and
shows up on the dashboard and in the analysis, not in a notes box. A test checks
every step of every procedure and fails if one is left with nowhere to write.

The ICH Q2 **method validation** panel — accuracy from recovery at three levels,
repeatability and intermediate precision, specificity against the real placebo,
system suitability and the quantitation limit — existed and was tested, but no
section shipped with it, so it could only be reached by adding the field by hand.
It is now on **Calibration records** and on **Drug content**, where the UV method
and the assay are validated.

**If your notebook already exists,** these are template changes, so open *Add /
edit sections* and press **Refresh from the app**. It shows every change in words
first, touches no record, and one Undo puts it all back.

## The last duplicate

**"Methods & protocols"** came with the app on the first day. **"Experimental
steps"** was built later, with numbered steps you can tick off at the bench,
result boxes that write straight into a section, the reference the method is
based on, acceptance criteria, calculations, safety and troubleshooting.

Every one of the older section's ten fields had a home in the newer one. The two
sat one line apart under the same heading. A new notebook now gets only the one
with real steps.

**If your notebook already has both,** the Add / edit sections screen offers to
move your methods across. Nothing is thrown away. The old steps are a paragraph
of text rather than numbered steps, and guessing where one step ended and the
next began would put a wrong instruction in a method — worse than plain text. So
the paragraph is carried over, labelled as what it is, for you to rewrite as real
steps when you have a moment. The whole move is one change in the history, so a
single **Undo** puts it all back.

## Spray content uniformity

**Delivered dose uniformity was a critical quality attribute in your QbD
chapter with no measurement anywhere in the app.** The decision gate had a row
for it and nothing to put in that row, so it could never be judged. This closes
it.

### It is not shot weight

The app already recorded shot weight. That says how much **liquid** the pump
throws. Spray content uniformity says how much **drug** is in it — which is
what a patient receives, and a different test. Both now sit on the same record,
*Spray performance and dose uniformity*.

### What you do

Press one button and ten containers are laid out, each sampled at the
beginning and at the end of its life: twenty determinations. Type the amount
found and the percentage of label claim appears beside it, coloured by which
band it falls in.

### The rule it is judged against

From the FDA nasal spray guidance, section III.F.1(g). Unusually among the
criteria in this app it is **fully specified, with numbers** — and **tiered**,
which is exactly why counting it by hand goes wrong:

| Condition | First tier (20) | Second tier (60) |
| --- | --- | --- |
| Outside 80–120 % of label claim | at most 2 | at most 6 |
| Outside 75–125 % | none | none |
| Beginning mean | 85–115 % | 85–115 % |
| End mean | 85–115 % | 85–115 % |

**Between 3 and 6 outside the inner band is not a failure.** The guidance lets
you sample 20 more containers, and the app offers that button at exactly that
point and nowhere else. The second tier is then judged over **all sixty**
determinations together, the first twenty included — not over the new twenty
on their own, which is the mistake the arithmetic invites.

**One determination outside 75–125 % ends it**, at either tier, however good
the other nineteen are. The app fails it at once — before it has finished
counting, because no further measuring can undo it — and points you at the
pump, the actuator or the angle the container was held at, which is where a
single wild spray comes from rather than the formulation.

**The two means are a condition in their own right.** A batch in which every
determination sits inside 80–120 % still fails if a mean drifts past 115 % or
below 85 %. When the beginning mean and the end mean differ, the app says what
that pattern means: the container emptying unevenly, or the drug settling.
When both are off together it points at the strength of the formulation or at
the assay instead.

### No verdict is stored

There is nowhere in the panel to type one. The decision is worked out again
from the determinations every time it is shown, on screen and in a printed
report. Correcting one number re-decides the batch, rather than leaving a
stale conclusion behind — the same rule as the decision gate and the
microbiology panel.

### What it changes in the gate

The decision gate now arrives with the uniformity limit filled in: the
85–115 % band, marked as coming from a guideline. That band is the one part of
the tiered rule a single gate row can hold, and the gate's source line says so,
rather than pretending one row judges the whole test. The counting and the
tiers stay where they belong, on the spray record.

## The evaluation chapter, and where its tests come from

The preformulation chapter was built from the literature test by test. The
evaluation chapter was not — it grew earlier, as somewhere to put results, and
until now **the records in it were unreferenced**. The procedures carried
their citations; the result could not say what it had been measured against.

Every evaluation section now has a *Reference this method came from* field,
and the chapter has a dossier of sixteen sources behind it.

### One document, read rather than remembered

Nearly all of it comes from one text:

> U.S. Food and Drug Administration, Center for Drug Evaluation and Research.
> *Guidance for Industry: Nasal Spray and Inhalation Solution, Suspension, and
> Spray Drug Products — Chemistry, Manufacturing, and Controls Documentation.*
> July 2002.

Each source in the dossier names the section letter that carries the point, so
anything the app claims can be checked against the document itself.

**It is United States guidance, and it states that it is nonbinding.** The
dossier says so in its own header. It is a defensible default and a good
answer to "where did your specification come from", but if your examiners work
to the European Pharmacopoeia you should say which you followed and why. This
is the same caution the microbiology chapter gives, for the same reason.

### Six tests that had nowhere to go

Reading the guidance's list of recommended release tests against the app found
six with no home at all. Each went to the section that already owns the
measurement, rather than becoming a new section.

**Degradation products.** The largest gap. The app could record how much drug
was present and never what it had turned into — although degradants are a
critical quality attribute in your own QbD chapter and you have a
stability-indicating HPLC method written up. *Drug content* now records the
largest individual degradant, the total, every degradant at 0.1 % or more by
name with its relative retention time, and the mass balance.

It also asks one plain question as a checkbox: **was the method ever shown to
separate a degradant from the parent?** If it was not, an assay of 99 % is not
what it appears to be — a degradant hiding under the parent peak is being
counted as drug.

**Preservative assay**, which is not the preservative challenge. The challenge
is microbiology and lives in the microbiology chapter. The assay is chemistry,
and criteria are wanted at release *and* through shelf life. A preservative
that passed its challenge at release is no use if it has adsorbed onto the
gellan by month six.

**Net content**, by minimum fill — a weighing, and easy to omit in an academic
project where the container is whatever was to hand.

**Particulate matter**, which is expected for solution nasal sprays and not
only for suspensions.

**The container and closure**, as part of the appearance test: the size and
shape of the pump components and the texture inside the container, not only
the colour of the liquid.

**Weight loss on stability, in more than one orientation.** The seal has a
different job upright and inverted, so both are expected. Upright alone is the
arrangement that hides a leak. Leachables from the plastic and rubber sit on
the same record.

### Two smaller things

A drug content result can be linked to the **calibration record** it was read
against, so the number is traceable rather than taken on trust.

The last *gelation temperature* in the app, a field inside Stability, is gone.
Its section went in the previous release for the same reason: an ion-triggered
gellan gel does not have one. What Stability follows instead is whether the
gel **still sets** with nasal fluid after storage, and how long it takes.

### What this does not cover

The guidance is about chemistry, manufacturing and controls. It says nothing
about mucoadhesion, ex vivo permeation, nose-to-brain delivery or rheology —
those tests come from the literature, and their references sit on the
procedures. Spray content uniformity is in the guidance, with real acceptance
numbers, and is handled separately.

## Filing the menu

Seven sections never had a menu heading — Methods & protocols, Experimental
steps, Formulation batches, Characterisation package, Supervisor, Supervision
forms and Meetings & tasks. They collected at the bottom of the menu under
"Sections" while everything else was filed. They now belong to **Methods**,
**Evaluation** and **Supervision**.

A section lives in your notebook, not in the app, so a heading added to the
app cannot reach a notebook that already exists. The Sections screen therefore
offers a button, and it is careful about what it touches:

- it only ever fills in a **blank** heading;
- a heading you chose yourself is never overwritten;
- nothing you have written down is touched — only where a section appears in
  the menu;
- you can change any heading afterwards from Edit.

## UV and calibration

The assay sits underneath every number in the thesis, so it has a section of
its own: the method, the wavelength in each medium, the standards worked out
rather than guessed, and the curves themselves.

### The published methods disagree, and that is the interesting part

Search for a UV method for sumatriptan and you will find 282&nbsp;nm in
water, 226&nbsp;nm in 0.1&nbsp;M hydrochloric acid, 228&nbsp;nm in
acetonitrile, 220&nbsp;nm in double distilled water, 230&nbsp;nm for HPTLC
detection. A student finding this assumes somebody is wrong.

Nobody is wrong. Sumatriptan is an **indole**, and the indole chromophore has
**two** absorption bands: a strong one near 220&ndash;230&nbsp;nm and a much
weaker one near 275&ndash;285&nbsp;nm. Both are genuine maxima. Which band a
paper used sets its working range, which is why one method is linear from 1
to 12&nbsp;µg/mL and another from 21 to 39. The ratio between those ranges is
the ratio between the two absorptivities &mdash; one molecule, seen two ways.

### Which band this formulation can actually use

The longer one, near 282&nbsp;nm, **despite** being the less sensitive. Below
about 240&nbsp;nm nearly everything absorbs: buffer end-absorption, the
surfactant, anything with a carbonyl. And gellan gum adds a problem that is
not absorption at all &mdash; a polysaccharide solution **scatters** light,
and a spectrophotometer cannot tell scattered light from absorbed light.
Scatter rises steeply as wavelength falls, so it is worst exactly where the
sensitive band sits.

That argument is graded **reasoned here**, not cited. The chemistry is
standard and the published ranges fit it, but no paper was found comparing
the two bands in a gellan nasal formulation. So the app says: do not assert
it, demonstrate it, with your own placebo scans. It is an afternoon of work
and it turns an assumption into a result.

### Literature value and measured value are kept in separate columns

Every medium shows what the literature reports beside a box for what you
found. The two never merge. A value you measured is data; a value you copied
is a citation, and a methods chapter must not blur them. Media with nothing
published &mdash; simulated nasal fluid, the placebo &mdash; say so rather
than borrowing a number from somewhere else.

### The standards, worked out

Set the stock, the range and how many standards &mdash; up to fifteen &mdash;
and the planner gives the aliquot for each. The warnings are the useful part,
because a dilution scheme can be arithmetically perfect and impossible to
perform:

- an aliquot below what your pipette measures accurately (the commonest
  reason the bottom point of a curve is the bad one), with the fix named:
  make an intermediate dilution;
- a standard stronger than the stock it comes from;
- a top standard that would read above about 1.0, where stray light bends the
  line.

The starting defaults used to walk straight into the first of those &mdash; a
1000&nbsp;µg/mL stock forces the 5&nbsp;µg/mL standard down to a
0.05&nbsp;mL aliquot. A test caught it. The stock is now 200&nbsp;µg/mL and
every standard needs between 0.25 and 2&nbsp;mL.

### The curve, analysed as you type

Type concentrations and absorbances &mdash; several readings per level, comma
separated &mdash; and the line appears: the equation, r², the graph, a
residual plot, every standard read back off the line as a percentage of
nominal, confidence intervals on slope and intercept, and estimated detection
and quantitation limits (labelled as estimates about concentrations that were
never measured).

**It fits every reading, not the level means.** Averaging first throws away
how repeatable each level was, inflates r², and makes the next test
impossible.

### The test r² cannot do

> "The curve was linear (r² = 0.999)."

That sentence is close to worthless. r² says how much of the spread in
absorbance the spread in concentration explains, and over a wide range the
range dominates the arithmetic &mdash; a **visibly bent** calibration still
returns 0.999. Which is exactly what you get when the top standard runs past
the linear range, and it gives wrong answers up there.

The test that detects it is a **lack-of-fit F test**: is the scatter of the
level means about the line bigger than the scatter of replicates about their
own mean? If so, the line is the wrong shape, whatever r² says. There is a
unit test that builds a flattening curve and asserts **both** that r² stays
above 0.98 and that lack of fit fails it.

It needs genuine replicates &mdash; separately prepared standards. The same
cuvette read three times measures the detector, makes pure error far too
small, and can declare a straight line bent. The app says so where you would
read it.

### Two more things it will not let slide

**The intercept is a measurement, not a nuisance.** One significantly above
zero means something is adding absorbance that is not the drug. The app tests
it, and requires the offset to be *both* statistically significant *and* big
enough to shift a result &mdash; because a large data set makes a trivial
offset significant. When it does matter, it names the likely causes in order,
and excipients absorbing or scattering at the chosen wavelength is first.

**The placebo is judged, not assumed.** In UV there is no retention time to
separate anything, so the placebo response is most of what the technique can
say about specificity. If it fails, the app distinguishes the two causes
&mdash; absorption, fixed by moving to the longer band; scatter, reduced by
filtering &mdash; and says plainly not to subtract the placebo and carry on,
because a blank correction hides an interference that may not be constant
across the range.

### Where the numbers come from

As everywhere else: ICH Q2 names the characteristics to assess and says the
criteria follow from the purpose. It does **not** set numbers. r² ≥ 0.999,
RSD ≤ 2&nbsp;%, recovery 98&ndash;102&nbsp;% are laboratory conventions. They
are the defaults here, every one can be changed, and the app says in as many
words that they are the laboratory's own &mdash; because a thesis sentence
reading "ICH requires an r² of 0.999" is wrong, and an examiner who knows the
guideline will say so.

## The Quality by Design chapter

For a long time Quality by Design in this app was two tools and an empty
section. The tools were good ones &mdash; check your results against criteria you
set, score and rank your risks &mdash; but both of them waited for you to supply
the thing that is hardest to supply: what the targets should be, and why.

That is now written out. Opening Quality by Design gives you the chapter for
this formulation only: sumatriptan succinate in low-acyl gellan gum, with
dodecyl maltoside and mannitol. A target product profile of seventeen
elements. Sixteen quality attributes, each with how it is measured, what it
has to be, and what will catch you out. The material attributes of all six
components. Nine process parameters. Thirteen risks, ranked, each with its
control.

### The part that matters: four kinds of justification, kept apart

A target in a QbD dossier is worth exactly what the thing behind it is worth,
and in a viva the question is never "what is your limit?" but "why that
limit?". So every line names its source, and every source carries a grade:

- **Guideline** &mdash; ICH, a pharmacopoeia, a regulator's guidance. Binding, or
  near enough.
- **Approved product** &mdash; a marketed product doing the same job. Not a rule,
  but proof a regulator has accepted it once.
- **Published study** &mdash; a paper, weighed by how it was designed.
- **Reasoned here** &mdash; a decision taken from mechanism and context, with no
  external source at all.

**The fourth grade is the one that earns its place.** Several choices in this
formulation are sound and simply not published. The clearest is tonicity:
gellan gels on cations, so adjusting tonicity with sodium chloride would add
the gelling trigger inside the bottle, and mannitol raises osmolality without
supplying a counterion. The mechanism is solid. A study comparing the two in
the same gellan formulation does not appear to exist.

The temptation at that point is to hang a loosely related citation on the row
so the table looks uniformly sourced. That is how fabricated justification
gets into a thesis. The row says instead: this is the argument, here is the
mechanism, and no, there is no paper &mdash; and suggests running the comparison,
because it is a small experiment and it would be a real contribution.

The same honesty cuts the other way. A mucociliary clearance time of roughly
fifteen to twenty minutes circulates widely in reviews; a targeted search did
not trace it to a primary source, so the chapter does not state it. It says
to quote a number only from a reference you have actually read. There is a
test that fails if such a figure ever appears.

### What it warns you about

Three choices would quietly wreck this formulation, and all three are what a
formulator reaches for first:

- **Benzalkonium chloride**, the usual nasal preservative, is a quaternary
  ammonium cation. It would gel the product in the bottle &mdash; and it is also
  the most cited cause of ciliary damage in nasal preparations. Wrong twice.
- **Citrate buffer** chelates calcium. It would sequester the ions the gel
  depends on. An approved nasal sumatriptan product does contain citric acid,
  but that product is a solution with no gelation to protect, so its buffer
  choice does not transfer.
- **Phosphate buffer** precipitates calcium instead.

### What it deliberately does not contain

The design space. That is the one part of a QbD dossier that cannot be read
out of the literature, because the answer depends on your polymer lot, your
batch and your pump. The factors and the responses are set out, together with
the conflict that makes the problem interesting &mdash; more polymer gels better
and sprays worse, so there is no best level, only a region where every
response is acceptable at once. Finding that region is what the experiments
are for. A test fails if anything ever fills it in.

### One menu entry instead of three

Quality by Design appeared twice in the menu, once as a tool and once as a
section to type into, and Experimental design sat somewhere else again,
although a design of experiments is the part of QbD that finds the design
space. They are now one entry with a strip of tabs, exactly as the Library
works &mdash; and by the same rule: a section belongs here if its menu heading says
so, with a fallback list for notebooks made before this existed. Change the
heading in Add / edit sections and the section leaves. No code.

## The Library

The menu had grown to one flat list of more than thirty entries, and seven of
them were the same job seen from different angles: the references themselves,
the screen that brings them in, the one that formats them, the materials you
bought, the notebook you keep, the chapters you write, and the screen that
says how far along they are. All of that is the written side of the thesis.
It is now one entry with subsections, and a strip along the top of each so
that moving between the references and the citations built from them is one
tap rather than three.

**Nothing was moved.** Every entry is in the same section it was in, with the
same history. Only the way in changed. That matters because the alternative
&mdash; actually merging the records &mdash; is a migration, and a migration
is a thing that can go wrong with somebody's thesis in it.

**A section belongs to the Library because its menu heading says so.** The
starting list is only what a new notebook begins with, and it is also the
fallback for notebooks made before the Library existed, which is why nothing
had to be rewritten for them. Change a section's heading in Add / edit
sections and it moves in or out. No code, which is the rule this app is built
on.

**References are no longer typed by hand.** They come in by importing a file
from the journal page or a reference manager, where the authors, the year,
the journal and the DOI are already right &mdash; which typing them rarely is,
and a reference list with a wrong DOI in it is worse than one entry short. The
form still exists for the odd reference with no file to export, such as an old
book chapter; it is on the Import references screen rather than in the way.

## 🔒 Where my data is, and how it is protected

- **Everything stays on the device.** There is no cloud, no account, no analytics and no AI. The app is not allowed
  to contact any other website (the browser itself blocks it).
- **One exception, and only if I switch it on:** the live chat with my supervisor (see below). Those messages are
  locked on the device first and passed on by relay servers that cannot read them. My thesis data — batches, results,
  notebook, designs — never travels, whether the chat is on or off.
- **Files I hand over are files, not traffic.** The cross-check code for R, the request a supervisor
  reads and the signature they send back are all saved as ordinary files that I carry across myself.
  The app never sends them; it only writes them and reads them.
- **A passcode locks the app** every time it opens, and again after a few minutes without use.
- **Everything saved is encrypted** with the passcode (AES-GCM, 256-bit). Without the passcode the
  stored data is unreadable.
- ⚠️ **If I forget the passcode, nobody can recover the data** — unless I made a
  [recovery key on paper](#-forgot-the-passcode) first, which is worth five minutes. My backup file is the
  other safety net.
- **Nothing I type is lost** if the app locks while I am writing: it is held in memory and offered back when
  I open that entry again (never written to the device unencrypted).
- After five wrong passcodes the app pauses, for longer each time, even if it is closed and reopened.

## 📱 Install on a phone or laptop

Open the app’s web address once (while online), then:

| Device | What to tap |
|---|---|
| **iPhone / iPad** | Open in **Safari** → tap **Share** (square with an arrow) → **Add to Home Screen** → **Add** |
| **Android** | Open in **Chrome** → tap **⋮** → **Install app** (or **Add to Home screen**) |
| **Laptop** | Open in **Chrome or Edge** → click the **install icon** at the right end of the address bar |

After that, open it from the home-screen icon. It works offline.

Each device keeps its **own** copy of the data. To bring data from one device to another, use a backup (below).

## 🚀 First start

1. Choose a passcode (at least 6 characters, longer is safer). Type it twice.
2. Tick “I understand…” and tap **Create passcode**.
3. The dashboard opens. Under **Settings → Thesis details**, add your name and your supervisor’s name.

## ✍️ Everyday use

- **Dashboard:** thesis progress (tap **Edit** to move the sliders), items in progress, key results with
  mini charts, tasks and meetings, backup status, and quick buttons (**New experiment**, **New note**,
  **Add reference**).
- **Menu (☰ on phones, left side on laptops):** open any section, such as Library, Methods,
  Materials, Preformulation, Formulation batches, Lab notebook, Meetings & tasks or Thesis writing.
- **+ New** adds an entry. **Edit** changes it. Every save keeps the previous version.
- **Replicate measurements:** type each value (e.g. three pH readings) and the mean ± SD appears
  automatically.
- **Photos:** **📷 Add photos** opens the camera or gallery. Photos are shrunk to save space and encrypted.
- **🔍 Search** looks through everything.
- **Undo:** after each change a small bar shows **Undo**. **Changes & undo** in the menu goes further
  back. On any entry, **Versions** brings back an older version.
- **🔒** (top right) locks the app immediately.

### Sorting any list

Every section's list has a **Sort by…** picker and an arrow button for the direction.

- The choices are built from the section's own fields, so the Library offers *first author*, *year of
  publication*, *title*, *journal* and anything else you have added, while Batches offers batch code,
  date and status.
- **Authors** sorts on the **first author's surname**, not on the whole typed string, so `Patel R,
  Smith J` files under P.
- *Last edited* and *Added* are always offered at the end of the list.
- Entries with nothing in the field you sorted by are always put **last**, whichever direction you
  choose, and the line under the list says how many there are — so an empty field looks like an empty
  field rather than like a zero.
- The footer line also says what you are looking at: `12 of 40 shown · sorted by year, newest first`.

The sort is remembered in the page address, so a bookmark or a back button brings the same order
back.

## ⚗️ Preformulation and screening

This is the part of the work the thesis stands on: the many small experiments where you
line up a row of tubes that differ in one thing, look at each one, and write the same few
observations down for every one. Gellan at ten concentrations. The drug alone. The
enhancer alone. Every pair. Every triple. All four together. The same formulation made
four different ways.

**Where it is.** Menu → **⚗️ Preformulation**. On first use, tap **Add all ten to my
notebook** and you get ten sections, in the order you would actually do them:

| | Section | What goes in it |
| --- | --- | --- |
| 1 | 📦 Materials as received | Lot, appearance, loss on drying, a photograph of the powder |
| 2 | 🧫 Solubility and the calibration | The assay, the curve, the filter test |
| 3 | 🌡️ Gellan hydration trials | The temperature-and-time grid, with a viscosity the next morning |
| 4 | 🔬 Each component alone | Gellan, drug, enhancer and mannitol, one at a time |
| 5 | 🧩 Combination matrix | All fifteen combinations, and the order of addition |
| 6 | 💧 Gelation screening | Which concentration sets on nasal fluid, graded and timed |
| 7 | 💨 Spray feasibility | Does it spray at all, and up to what concentration |
| 8 | 🧯 Drug and excipient compatibility | 1:1 binaries at 40 °C and 75 % humidity |
| 9 | 🥚 Mucosal safety and irritation | The egg membrane test, then ciliary beat frequency |
| 10 | 🧊 Stress and the screening design | Heat, freeze, spin, and the design space that comes out |

### The screening table

Most of those sections hold a new kind of box: a **screening table**. Tap into one and it
offers to build the rows for you — a **gellan ladder** from 0.1 to 1.0 % in ten steps, or
a **combination matrix** of all fifteen. Then you fill it in a column at a time rather
than a tube at a time, which is what makes sixty readings take forty-five minutes instead
of three hours.

Grading is by big thumb-sized buttons, because you will be doing it standing up with
gloves on. The gelation scale is five points:

| | What it means |
| --- | --- |
| 0 | Flows freely |
| 1 | Viscous flow, still runs down the glass |
| 2 | Slow creep, moves within 30 s at 90 degrees |
| 3 | **No flow within 30 s at 90 degrees — this is a gel** |
| 4 | Stiff gel, holds its own shape |

Grade 3 is the criterion published protocols use. **No published grading scale for gellan
gelation exists** — I searched and could not find one — so this one is the app's own, and
the app says so, in as many words, under every table it prints. Put that sentence in your
thesis too.

### The rule comes before the data

Above the table there is a box for your **go/no-go rule**: what a sample has to do to go
forward. Write it before you start looking. The app stamps the moment you wrote it and
keeps that stamp in the tamper-evident log, so your notebook can prove the rule was a
criterion and not a description of whatever happened to survive.

Rows that fail stay in the table, marked **FAIL**, in the report and in the export.
Nothing is hidden and nothing is deleted. A screen that shows its failures is believed; a
screen that shows only survivors is not.

Underneath, the app writes the answer in a sentence: *"0.4 % w/v to 0.7 % w/v passes the
rule"* — the window that is still open.

### Instruments and honest stand-ins

Every test has **two** boxes: one for the instrument reading and one for the visual
stand-in, clearly labelled. A flow time from a pipette instead of a viscometer. A
calculated osmolality instead of a measured one. A dye imprint instead of a spray-pattern
test.

A stand-in is marked with a star and its own explanation, and that explanation follows it
into the PDF, the spreadsheet export and the methods draft. One exception: for **droplet
size** the app tells you to leave the table empty rather than fill it with a photograph,
because nothing substitutes for laser diffraction there.

### The tube beside the grade

Each row of a screening table takes its own photographs — open **Notes, observers and
photographs, row by row**. A grade by eye is an assertion until the tube is beside it, and
a picture is the only part of a visual scale that survives being questioned a year later.
The photographs follow the row into the backup, the export, the PDF and the comparison
sheet, labelled with the row they came from.

### Two people, one scale

Put a second person's grades in the **Who looked** box of a second table and the
Preformulation screen works out how often you agreed, and — more usefully — the widest
single disagreement. Ninety per cent agreement can still hide a tube one of you called a
gel and the other called a liquid. Both figures belong in your methods chapter.

### The workbench

The **⚗️ Preformulation** screen reads every screening table in the notebook without your
opening any of them, and shows for each one: the window still open, what is still alive,
the date the rule was fixed, and any stand-in notes. Screens with **no rule written down**
are listed separately, in a warning card, so you can see at a glance which of your screens
could not be used to justify a choice.

### From the screening straight into the design

Every preformulation procedure ends with the same instruction: *write the range you found
into the design*. That is a retyping job, and retyping is how a 0.4 becomes a 0.3 and
nobody notices until the thesis no longer matches the notebook.

So the app reads it instead. At the bottom of the **⚗️ Preformulation** screen there is a
card called **The design space your screening has earned**, which says, for each factor,
something like:

> Gellan gum: 0.4 to 0.7 % w/v, the floor from "Gellan ladder on nasal fluid" and the
> ceiling from "Spray ladder through the pump".

Two things about how it works are worth knowing:

- **It takes the overlap, not the generous end.** A gelation screen sets the *floor* — the
  lowest concentration that still sets. A spray ladder sets the *ceiling* — the highest
  that still sprays. Where two screens both demand a floor, the stricter one wins. The
  design space is what every screen agrees on.
- **If there is no overlap, it says so.** If nothing both sets and sprays, the card says
  the formulation as conceived cannot work, and offers nothing to the design builder — a
  design cannot be built inside a window that does not exist. That is a real finding, and
  finding it now costs you ten days instead of a block of optimisation batches.

**Copy the justification for the thesis** puts a paragraph on the clipboard naming, for
each end of each range, the table it came from, how many levels met the rule, and the date
the rule was fixed. That paragraph is the answer to *"why these limits?"*, and it is the
one thing a range copied out of a paper can never have.

Then, in **Experimental design**, the factor list offers a button: **Use the ranges my
screening found**. A factor you have already named keeps its place and takes the screened
numbers; anything else is added after it; a factor the screening says nothing about is left
exactly as it was. Nothing is applied until you press it, and nothing is ever removed.

The PDF prints the same provenance under the factor table, but only where the design's
numbers still match the screening — so if you widen a range by hand afterwards, the app
stops claiming the screening justified it.

### The confirmation batch

The optimiser gives you a predicted best setting and a predicted value for each
response. That prediction is an extrapolation through a surface fitted to a handful of
runs, and in a viva it is the first thing that gets questioned. The honest answer has
three parts: what the model predicted, what the batch measured, and **whether the
difference is inside what the model itself said its uncertainty was**. The third part is
the one that usually goes missing, and it is the only one that separates *"close enough"*
from *"I decided it was close enough"*.

Under **Response surface → Find the best combination** there is now a **Confirmation
batch** box. Type what you measured — every repeat, separated by spaces — and the app
says, for each response:

> Gelation time: predicted 41.2 s, measured 41.6 s (1.0 % away), inside the 95 %
> prediction interval of 38.9 to 43.5 s. The model held.

or, when it did not:

> **OUTSIDE** the 95 % prediction interval of 38.9 to 43.5 s. The model did not hold
> here.

Three things worth knowing:

- **A prediction interval, not a confidence interval.** A confidence interval says where
  the *surface* sits. A prediction interval says where a *single new batch* should land,
  and is always wider, because one batch carries the error of making and measuring it on
  top of the uncertainty in the surface. A confirmation batch is a single new batch, so
  the prediction interval is the fair test. The app reports both and says which is which.
- **It will not judge what it cannot judge.** A model with no degrees of freedom left for
  error — as many terms as runs — fits its own runs perfectly and can say nothing about a
  new one. The app says so and refuses to pass the confirmation, rather than quoting an
  interval it has made up.
- **It warns about a confirmation measured once**, which cannot be told apart from an
  ordinary batch-to-batch difference, and about a result that sits inside a *wide*
  interval but far from the prediction — inside is a weaker result than it looks when the
  interval is loose.

Press **Save this onto the entry** and it is stored on the design itself, so it is in the
backup, in the PDF and in the change log — not left in a text box that empties when the
page closes. The model it was judged against is saved with it, so a report cannot quietly
refit with a different one. And it stays judged at the settings the batch was actually
made at: change a goal next week, and the batch you made last week was still made where
it was made.

### ⚖️ The weighing sheet, and the amount that is too small to weigh

A formulation is written in concentrations; a balance takes masses. Turning one into the
other is arithmetic you do at the bench, usually in a hurry, and it is where a ten-fold
slip lives. **Calculators → ⚖️ Weighing sheet** does it: type the formulation once, choose
the batch size, and it tells you what to put on the balance.

It also does the thing this tool really exists for. **An amount can be too small for the
balance it is weighed on.** A two-decimal balance asked for 6 mg does not give you
approximately 6 mg; it gives you a number with no information in it, and every result
from that batch inherits the error. So the sheet checks each amount against *your*
balance, and says so.

**How the limit is worked out.** Two rules, and the app obeys whichever is stricter:

- **USP <41>**: twice the balance's repeatability, divided by the amount weighed, must not
  exceed 0.10 % — which makes the smallest usable mass **2000 × the repeatability standard
  deviation**.
- **The classical pharmacy rule**: the sensitivity requirement divided by the error you
  will accept. For a Class A balance with a 6 mg sensitivity requirement and 5 % allowed
  error, that is 120 mg.

If you have never measured your balance's repeatability, the chapter has an answer for
that too: it puts a floor of 0.41 × the scale interval under the standard deviation, so
the minimum weight is **820 × the scale interval** — 82 mg on a four-place balance reading
to 0.1 mg. The app uses that floor and says it is doing so, because it is the most
favourable figure the rule allows: weigh one mass ten times, enter the standard deviation,
and the honest answer can only come out the same or higher, never lower.

**When an amount is below the limit, it gives you the aliquot.** Weigh a larger amount,
triturate it evenly with a diluent to a known total, weigh out part of that mixture. The
app works out all three numbers so that *both* weighings clear the minimum — which is what
sets how much diluent you need — and it tells you how much diluent the aliquot carries
into your batch, which is the part that gets forgotten.

Two more things it will not do: it will not weigh a **% w/v against a batch given as a
mass** (a percentage w/v is grams per 100 mL, so it needs a volume), and it will not guess
at a unit it does not recognise. In both cases it says what is wrong instead of producing
a number.

Your balance is remembered on the device, not in the notebook — a balance belongs to the
bench, not to the data. And the same sheet appears under **Analysis → Find the best
combination → ⚖️ Weigh this batch**, with the optimised formulation already in it, so the
settings the design found are never retyped on their way to the balance.

### 🔬 Validating the analytical procedure

Every result in your thesis comes out of your HPLC assay, so the assay has to be shown fit
for what you are using it for before any of those results mean anything. That is a chapter
of its own. **Analysis → 🔬 Method validation** does the arithmetic: accuracy, precision,
specificity, system suitability and the quantitation limit, each judged and assembled into
a report you can copy into the methods chapter.

The arithmetic is small. The care is in what the numbers are allowed to claim, and the
screen is built around the three mistakes a methods chapter usually makes.

**1. "ICH requires an RSD below 2 %" is wrong.** ICH Q2 names the characteristics that
have to be assessed — specificity and selectivity, accuracy, precision, the reportable
range, detection and quantitation limits, linearity — and says the criteria should follow
from the intended purpose of the procedure. It does **not** fix the numbers. *RSD not more
than 2 %*, *recovery 98 to 102 %*, *r² at least 0.999* are conventions from laboratory
practice and the pharmacopoeias. Every limit on the screen is yours to change, every one
says where the conventional figure comes from, and the report says in as many words that
the limits are the laboratory's. An examiner who knows the guideline will ask.

**2. A quantitation limit from the calibration line has not been measured.** 10σ/S is a
prediction about a concentration you never analysed. The app computes it, and then refuses
to mark it pass or fail until you enter determinations actually made at that level — and
while it is unjudged, the report will not call the method validated. If those
determinations miss, it says plainly that your working limit is higher than the line
suggests.

**3. A clean placebo is not specificity.** It shows the formulation does not interfere; it
says nothing about a degradation product co-eluting with your peak. The app computes the
placebo interference and attaches that caveat every time, naming what specificity actually
needs: forced-degradation samples — acid, alkali, oxidation, heat, light — and a
peak-purity check.

Two more things it does properly:

- **Accuracy is reported level by level, not just pooled.** A method that recovers 99 %
  overall while recovering 93 % at the bottom level is not an accurate method with a good
  average; it is an inaccurate method whose average hides it. The app fails the level and
  says so. It also gives a **confidence range for the mean recovery** — because a mean of
  101 % from nine scattered determinations does not *establish* that the method recovers
  within the band, it is merely consistent with it.
- **Intermediate precision is separated from repeatability by analysis of variance**, not
  by pooling everything into one long run. Repeatability is the scatter within a day;
  the between-day component comes from the mean squares, and intermediate precision is the
  two added in quadrature. Where the days agree no better than the repeats within them the
  variance estimate goes negative — the app reports zero and explains that this means no
  detectable day-to-day effect, not a perfect method.

Robustness is not computed here, and the report says why: it means running the method under
deliberate small changes to flow, pH, column temperature and mobile-phase composition, and
it belongs with how the procedure was developed.

### 🧮 How many do I need?

The in vivo procedure in this app tells you to justify your group size with a power
calculation, and your ethics committee will ask for the same thing. Until now the app
asked for something it could not help you produce. **Analysis → 📐 Statistics → 🧮 How
many?** now does it, for two separate groups, a paired design, three or more groups, and a
percentage or rate.

Two things make it worth using rather than a formula off a website.

**It works from the noncentral *t*, not the normal approximation.** For a difference the
size of one standard deviation at 80 % power, the exact answer is **17 per group**. The
normal shortcut says 16. That gap is small in percentage terms and real in practice — and
it is widest exactly at the sample sizes a thesis actually uses, where being wrong costs
the most. The app computes the noncentral *t* properly (Lenth's series), and the test suite
checks it against four published sample sizes.

**It answers the other direction too, which matters more than students expect.** If your
number is already fixed — by the ethics committee, by how much drug you have, by how many
weeks are left — then the question is no longer *how many*, but *what size of difference
could this study possibly find?* Enter the number you will have and it tells you.

That second number is also what belongs beside a result of "no significant difference,"
which on its own tells a reader almost nothing. *"No difference was found, and this study
could have detected a difference of 18 % or more"* is a finding. *"No difference was
found"* from six animals is not.

It also catches the commonest error in a paired calculation: the scatter you need is the
scatter **of the differences**, not of the measurements. Using the wrong one understates
the number you need by a wide margin, so the app labels the box in capitals and says why.

### Keeping a validation, not just calculating one

**Method validation is now a field type**, not only a calculator. Add a *Method validation*
field to any section (Sections → + Field → Method validation) and the whole form — accuracy,
precision, specificity, system suitability, quantitation limit — lives on an entry. That
means it is in your encrypted backup, in the tamper-evident change log, and in the PDF,
like every other result in the app.

The loose calculator under **Analysis → 🔬 Method validation** is still there, and now says
plainly at the top that nothing on it is saved, and points at the field that is.

One detail worth knowing: **only your measurements are stored — never a verdict.** The
report is worked out again from the raw numbers every time it is shown, on screen and in the
PDF. So a saved report can never drift away from the data behind it, and changing a
criterion re-judges the whole thing rather than leaving a stale conclusion in your appendix.

### 🦠 The preservative that would ruin your gel

This is the gap that mattered most, and the most useful thing in it is specific
to your formulation.

**Do not use benzalkonium chloride.** It is the standard preservative for nasal
products, your supervisor may well suggest it, and it is a quaternary ammonium
*cation*. Low-acyl gellan gels on contact with cations — that is the entire
mechanism your product depends on. Putting a cationic preservative in the bottle
means putting a gelling agent in the bottle: the product thickens or gels during
storage, the spray fails, and the shelf life is short. It is also the most cited
cause of ciliary damage in nasal preparations. It is wrong here twice over.

The new procedure (**Procedures → Preservative efficacy and microbial limits**,
33 procedures now) makes that step two of ten, before any culture work, and tells
you to run the thickening test yourself on 5 mL of placebo and photograph it. One
tube of ruined gel is a better figure in a thesis than a paragraph of citation.

**Analysis → 🦠 Microbiology**, and the matching *Microbiology* field type, do the
arithmetic:

- **CFU/mL from a plate**, with the countable range from your own method, so a
  plate with 4 colonies or 400 is flagged rather than averaged in silently.
- **Log reductions**, and the thing a spreadsheet gets wrong: *there is no
  logarithm of zero*. When nothing grows you have not measured zero, you have
  measured below the limit of detection, and the honest result is "at least 4.7
  log", with the ≥ sign carried all the way into your thesis table.
- **"No increase"** is not "the count did not go up" — chapters allow a drift of
  about half a log because plate counts scatter, and it is measured against the
  *previous sampling point*, except at the first one where the inoculum is the
  baseline.
- **Microbial limits** with the interpretation rule people misread: compendial
  limits are powers of ten, so a limit of 10² means a maximum acceptable count of
  200. A count of 150 is not a failure.

**What the app deliberately will not do: supply the acceptance criteria.** The
required log reductions differ between pharmacopoeias, between product categories
and between revisions of the same chapter, and an authoritative current copy was
not reachable while this was built. A compendial number with nothing behind it is
worse in a thesis than no number at all. So you copy them from your own current
copy, record which chapter and edition, and the app judges against them — which is
the part that actually goes wrong.

It also insists on the step most often skipped: **validating the recovery method
before the test**. Without it, a low count means either that the preservative
killed the organism or that it came through onto the plate and stopped it growing
there, and nothing in the data can tell those apart.

### 📈 Figures drawn from your readings

The Word thesis builder carried your tables and your photographs but **not one
chart**. Every release profile, every comparison between batches, would have had
to be redrawn by hand in a spreadsheet.

That is not just tedious. It is the usual way a thesis ends up with figures that
no longer agree with its own tables: the chart is drawn once, a reading is
corrected a month later, and nobody redraws the chart.

## Something behind the page

A plain white page is restful for ten minutes and institutional for a year,
and this app is going to be open for a year. So there is a layer behind
everything, and what it draws comes out of the thesis rather than out of a
pattern library: the **junction zones** that make gellan gum set, the
**indole ring** sumatriptan is built around, **release curves** climbing to a
plateau, the **turbinates** as a cast drawing shows them, a **spray plume**,
or plain **graph paper**. Three strengths, from "you have to look for it" to
"clearly there".

It is drawn, not photographed, which is why it takes the colour of whichever
palette you pick: burgundy draws it in burgundy, midnight in its own blue.
Fourteen palettes times six pictures would otherwise be eighty-four images to
download.

Three rules it keeps. It **takes no clicks**, so it can never swallow a tap
meant for the thing above it. It is **hidden from a screen reader**, because
it says nothing. And it is **never printed** &mdash; a figure handed to an
examiner with gel ribbons across it would be worse than no decoration at all.
All four are checked by the browser tests rather than left as good
intentions.

There is a tinted wash under the drawing as well as the drawing itself. The
first version was the line work alone and it looked well enough on a laptop,
but almost every part of this app is cards, a card is opaque, and on a phone
cards run the full width &mdash; so there was nothing to see. The page is now
a tinted surface with clean paper lying on it, which is what makes it visible
from across the room without being visible under a number.

## Music while you work

Press play and the app plays. Press it again and it stops. It **never starts
by itself** &mdash; not on opening, not after an update &mdash; and it
**stops the moment the app locks**, because music carrying on behind a lock
screen tells whoever is holding the phone that the app is open and what you
listen to.

### Seventeen pieces, and not one audio file

There is no music file anywhere in this app. Each of the seventeen built-in
pieces is a page of numbers that the browser performs, note by note, while
you listen. That is why they work with the network off, why they add nothing to
the download, and why they cannot be anybody else's recording.

They are written to be worked to rather than listened to: slow, quiet, no
beat to fall into step with, and nothing that resolves &mdash; because the
moment background music arrives somewhere you notice it, and noticing it is
the one thing it must not do while you are counting out a dilution.

**One long note at a time, over a held drone.** Each note lasts between four
and seven seconds. Phrases run for half a minute or so and then take a
breath, with the drone carrying through it. Every minute or two the piece
moves to a new section &mdash; the line lifts an octave, or drops one, or
opens out &mdash; so over ten minutes it does not repeat.

That is not a stylistic choice, it is how the music these modes come from is
played: a single line over a drone, never a chord. It is also what fixes the
fault described below.

Eight are marked **quietest** and sit at the top of the list: the slowest, for
leaving on all afternoon. *Still water* and *Breathing room* are built on five
notes with no half steps in them, so nothing in them can clash at all. *Night
bench* is the lowest and slowest, almost entirely drone.

Several are built on the modes of the music you already listen to: **maqam
Rast**, **Bayati**, **Saba**, **Ajam**, **Hijaz**, **Hijazkar**, **Nahawand**
and **maqam Kurd**, the Persian **dastgah-e Shur**, a Turkish **makam
H&uuml;seyni**.
Those are not decoration. Rast and Bayati and Shur all use a step that falls
between the black note and the white one &mdash; the half-flat &mdash; and a
piece that rounds it to the nearest semitone is simply in a different mode.
The app works out every frequency itself, in cents, so the half-flats are
where they belong.

It is not a claim to be authentic. Real practice tunes those intervals by ear
and by region, a Syrian Rast and a Turkish Rast are not the same, and a maqam
is a way of moving through a mode rather than the mode alone. What is here is
the ladder at the commonly quoted intervals: enough to sound like itself, not
enough to pass for the real thing.

### Why there are no songs in it, and what there is instead

I cannot put recordings of songs in this app. A recording belongs to the
people who made it, this app is published openly, and shipping their work in
it would be handing out copies of it. There is no version of that which is
acceptable, so there is no catalogue to browse here.

What there is instead is **a library you fill from your own device**. Add the
files you already have, and tag each with a **language** &mdash; Kurdish,
Arabic, Persian, Turkish, English &mdash; a **kind** and a **singer**. The
playlists are built from those three: group by language, by kind or by
singer, and play straight through or shuffled.

The title and the singer are guessed from the file name when you add one, so
adding forty songs does not mean typing forty titles: `03 - Ciwan Haco -
Dilbere.mp3` arrives as *Dilbere* by *Ciwan Haco*, with the track number
dropped. All of it is editable, because it is a starting point and not a
claim to have understood the file.

Your music is encrypted with your passcode like everything else, and the
titles and singers are encrypted too &mdash; somebody who takes this phone
learns no more about what you listen to than about what you measured.

### Two deliberate limits

**Music is not in your backups.** It is kept in its own place in the database
and the backup walks straight past it. A backup is something you copy to a
second device, send to yourself and keep for years, and a backup that is four
hundred megabytes of songs is a backup that does not get made &mdash; and
then it is the results that are lost. Keep the music where you got it from.
"Delete everything on this device" does delete it, because that has to mean
everything.

**It asks nobody anything.** No cover art, no artist biography, no "now
playing". Each of those is a request to somebody else's server carrying what
you are listening to and, with it, that you are at your desk at two in the
morning. The rule this whole app is built on does not get an exception for
being a nice feature, and there is a check in the privacy tests that breaks
the build if anyone adds one.

### Then it was "all the same, just a very awkward noise"

That report was exactly right, and both halves of it had one cause.

The composer worked like this: every few seconds, maybe play a note; choose
its pitch by wandering one step up or down from the last one; hold it for
seven seconds. A hundred seconds of it, written out as scale degrees, reads

```
0 0 -1 -1 -1 -2 -3 -3 -1 -1 -1 0 0 0 1 0 -1 0 1
```

which is not a melody. No phrase, no rest, no shape, nowhere it is going.

And starting a seven-second note every two and a half seconds means two are
always sounding &mdash; two *neighbouring* ones, because the line only ever
moved by a step. Two neighbouring degrees held together is a second, the
harshest interval there is. **The piece was manufacturing them continuously.**
That is the awkward noise, and it was not a side effect; it was the main
output.

It also explains "all the same". The modes were real and completely inaudible
underneath a wash of unresolved seconds. Changing the ladder changes nothing
if nobody can hear a tune. The pieces also shared one tempo range, one
texture, one register and one timbre, so there was nothing else left to tell
them apart.

**What it does now**

- **One note at a time.** A note runs until the next begins &mdash; no gap, no
  overlap. Two melody notes can no longer meet on a second, and a test proves
  it for every piece across four hundred seconds.
- **Phrases that arrive.** A phrase leaves a resting degree, arches up, and
  lands on the tonic, the fifth or the third. The old one stopped wherever the
  random walk happened to be, which is why it never sounded finished.
- **Breath between them**, with the drone carrying through, so the music does
  not stop &mdash; the voice on top of it does.
- **Sections.** Every minute or two the piece lifts an octave, drops one, or
  opens out. Over ten minutes each piece covers more than an octave and does
  not repeat.
- **Pieces that differ in every dimension**: notes from 3.5 to 7 seconds,
  phrases from 9 to 12 notes, tonics from 110 Hz to 196 Hz, five timbres (a
  reed, a pad, a plucked string, a struck wooden bar, a bell), and a drone on
  the tonic or on the tonic and fifth. A test refuses to let two pieces share
  a shape.

Two bugs were found by measurement while fixing it, and both had been audible
without being understood. A note's envelope was never scaled to the note, so
every pad note rang for at least 4.3 seconds whatever length it was asked for
&mdash; which is what made the notes pile up regardless of what the composer
intended. And a note was skipped if the beat before it *would have been* a long
note, rather than if anything actually sounded there, so three long rolls in a
row skipped each other and the line stopped dead for ten seconds mid-phrase.
Phrases were coming out two notes long.

### Before that, it shipped inaudible. What went wrong, and what now stops it

The first version of this played at about **a fifteenth of a normal level**,
which on a phone speaker is silence. Every test passed, because every test
asked the app whether it was playing and the app said yes &mdash; truthfully.
It was playing. Nobody could hear it.

Three separate decisions caused it, each defensible on its own. Background
music should be quiet, so the master level was halved. A note is one of
several, so each note's gain was kept low. Leave headroom, so the volume
started at a third. The product of all three was a peak of 0.04 of full
scale.

What let it ship was how it was checked. The sound was measured at twelve
voices all at maximum &mdash; the loudest the player will ever permit &mdash;
and that said there was no clipping. Perfectly true, and beside the point:
the pieces never go near it. **Headroom was measured and reported as
loudness.**

Three things now stand in the way of it happening again.

- **A meter on the screen**, fed from the real output. If it moves, the app
  is making sound and the problem is between here and your ears. If it does
  not, it is the app. There is no longer a state where the app believes one
  thing and you hear another with no way to tell which is right.
- **A browser check that reads that meter**, rather than asking the app how
  it is getting on. It fails if the level does not reach a quarter of the bar
  within six seconds of pressing play.
- **A lower guard in the unit tests.** There was a ceiling on how loud a note
  could be and no floor at all. Now every piece must produce a note above a
  set level, and every piece must put a note at second zero &mdash; because
  pressing play and hearing nothing for eight seconds does not read as quiet
  music, it reads as a button that did nothing.

Measured on all seventeen pieces at normal volume: peaks between 0.33 and
0.67, and **zero clipped samples** across every one of them. At full volume on
the loudest piece, over 35 seconds and 4.3 million samples: peak 0.53, zero
clipped. The limiter sits at &minus;3 dB now rather than &minus;6, so it
catches only real peaks instead of squeezing the ordinary level of a line
whose whole character is that it swells and falls away.

The lower guard is written across three files on purpose, because that is
where the bug lived: it multiplies the note gain by the master ceiling by the
starting volume, which is what the speaker does, and fails if the product
falls below an audible level. No test that looks at one file at a time could
have caught it.

Everything else about the engine is unchanged and still holds: every gain
change is a ramp rather than an assignment, which is what stops the volume
slider making a zipper noise; notes fade in and out, the longest over several
seconds; and a compressor sits across the output as a limiter.

### If you cannot hear it

There is a panel on the Music screen that lists what actually silences a
phone, and the first item is the one that catches everybody: **on an iPhone,
the silent switch stops a web page making any sound at all**, whatever the
volume is set to. No app can reach past it and no web page can even detect
that it is set. The meter will be moving and you will hear nothing.

The notes themselves are worked out by a plain function that makes no sound,
so they can be checked by machine rather than by ear: every frequency is
checked against the mode it belongs to, every gain against its ceiling, and
the same stretch of time asked for in pieces gives each note exactly once
&mdash; which matters, because the player asks every quarter of a second for
hours, and a note counted twice is audible.

## How the app looks

**Appearance** (in the menu) is where the typeface, the colours and the icons
are chosen. Every option is shown drawn in the thing it offers rather than
named, so the choice is made by looking.

**Twelve typefaces**, in two groups. The serifs: Tinos (the Times New Roman
look the app ships with), EB Garamond, Cormorant, Source Serif, Spectral and
Lora. The sans faces: Manrope, Jost, DM Sans, IBM Plex Sans, Inter and your
device's own font. All of them are built into the app - nothing is fetched from
a font service, not on first use and not ever, so the app reads the same
offline and no request leaves the device. The privacy check confirms it on
every run.

**Seven sets of colours by day** - Clean Lab, Burgundy, Navy, Linen, Graphite,
Oxford and Instrument - and **seven at night** - Midnight, Claret, Admiral,
Noir, Carbon, Ink and Dusk. The two are chosen separately, so you can have
burgundy paper by day and near-black with gold at night. Claret and Admiral are
the burgundy and the navy after dark. Ink and Noir are worth knowing about on a
phone: on an OLED screen a true black background is switched off rather than
lit, which is easiest on the eyes in a dark room and kindest to the battery.

Every one of the fourteen is measured on each release against the published
contrast thresholds - body text, quiet text, links, buttons and the pass,
warning and failure marks - so no palette can be made pretty at the cost of
being readable.

**Three ways to show section icons.** *Drawn icons* is the default: line art
drawn inside the app, one stroke weight throughout, taking the colours you
chose. *Symbols* is the emoji the app shipped with. *None* shows names alone.

There is no table of section names behind the drawn icons, because you can
invent and rename sections without touching any code. Each section is matched
first by the symbol it carries - a thermometer means a temperature, a nose
means nasal deposition - and failing that by words in its name, and failing
both it gets a plain document mark rather than a wrong guess. So a section you
add yourself gets a sensible icon on its own.

The app's own marks - the logo, and the menu, back, search, lock, bench and
delete buttons - are drawn here too, so they look the same on every device and
take whichever colours you chose. The buttons keep their icons whichever style
you pick, because a button with no icon and no label is a blank square.

## Screens open the way you left them

Sort your batches by code once and they stay sorted by code. The same goes for
the direction, for which tab or bench you were on, and for which status a list
is filtered to. Each section keeps its own arrangement, because how you read
your batches says nothing about how you read the lab notebook.

It survives closing the app. None of it is in your backups: how you like a
screen on your phone is not a result, and it is not something to carry to your
laptop.

**One thing is deliberately not kept: what you type into a search box.** Two
reasons. A search box holds your own words, and those words can be about the
work - everything you record is encrypted on this device, and a remembered
search term would sit outside that in plain text for no good reason. More
importantly, a search box still full when you come back *hides entries without
telling you*: forty entries, four on screen, and no reason to suspect the other
thirty-six. In a lab notebook that is a hazard, not a convenience.

The status filter is kept, because it is a named choice from a short list
rather than free text - and wherever a filter is hiding entries the list says
so plainly and offers to show them all in one tap.

**Appearance → How screens open** has a button to put every screen back to how
it started, and it says how many it will forget.

## Getting back

Every screen except the dashboard has a **←** button in the top bar, next to the
menu. It takes you back to where you came from — so going from one section to
another to check something, and then back, is two taps rather than a trip
through the whole menu.

It steps back through everywhere you have been this session, not just one hop.
If you arrived somewhere with nothing behind you — the app had restarted, or you
opened a link straight into an entry — the button goes **up a level** instead:
out of an entry to its section, out of a section to the dashboard. Either way
there is always a way out.

If you are part-way through writing an entry, it asks before leaving. It only
asks when there is really something to lose: a form you opened and did not type
in is let go without a question, because a warning you see every time is a
warning you stop reading.

## Units you pick, instead of words you type

A unit used to be whatever you typed into a box. "mg", "mg/ml", "MG", "g or
mL" — all the same to the app, which printed them beside your numbers and
understood none of them. Now you pick the unit from a list: first what it
measures (mass, volume, concentration, temperature, viscosity…), then the
unit itself.

Three things follow from that.

**You can type a reading in whatever unit the instrument showed you.** The
balance reads grams, the field is kept in milligrams. Beside the number there
is now the unit you are typing in. Change it to grams, type 0.0025, and the
app stores 2.5 mg — and tells you, as you type, exactly what it is about to
store. You never do that arithmetic at the bench holding a weighing boat.

What you type stays exactly as you typed it. Changing the unit does not
rewrite your numbers; it says what they *mean*. What gets **saved** is always
the field's own unit, so a column never ends up half in one unit and half in
another.

**That now works on a measurement table too**, not only on single numbers. A
release profile or a rheology sweep has a unit over the time column and one
over the readings, and both can be set to whatever the instrument showed you:
enter a dissolution run in minutes when the field is kept in hours, and the
app converts the whole column as it saves. The same rule applies — the unit
says what the numbers mean, it never quietly rewrites them.

**Two sets of numbers can be checked against each other.** Same unit, nothing
to say. Same kind of thing in different units — the app offers to put them in
one. Different things altogether — it says so, because averaging a mass with
a volume gives a number that means nothing.

**Capital letters are respected, because they have to be.** `nm` and `nM` are
different things. Type `NM` and the app stops and asks which you meant, with
both spelled out.

A unit the app does not know is still allowed. It prints it, never converts
it, and says so plainly — nothing is broken by it.

## Three samples of one batch is not n = 3

This is the most common statistical mistake in formulation work, and it is
one of the first things an examiner looks for.

You make one batch of gel. You take three samples. You measure each. You now
have three numbers, and every statistics program in the world will happily
call that n = 3 and give you a small p-value.

They are not three batches. They are one batch measured three times. They
tell you how **uniform that batch** is. They tell you nothing about whether
your **formulation** is reproducible — which is what a comparison between
formulations needs.

So before the statistics bench reports anything, it asks two questions:

- **What is this test meant to answer?** Do these formulations differ, or is
  one batch uniform / on target / the method repeatable?
- **What are these numbers?** Separate preparations, samples from one batch,
  or repeat readings of one sample?

If you are asking about the formulation and the numbers are not separate
preparations, the result is marked **not reportable**, and the p-value is
tucked away behind "show the arithmetic anyway" rather than printed in bold
beside a warning. A warning next to a small number in bold is decoration —
the eye goes to the number.

The arithmetic is still there if you want it. It is not wrong arithmetic.
What is wrong is the claim it would be used to make.

It also writes the sentence for your methods section — the one almost nobody
remembers to write — and it notices when both sides of a comparison come from
the same entry, which is a batch compared with itself.

## The same question on every bench that reports a p-value

The guard above now covers **Compare two** and **Compare several** (the
one-way ANOVA — F1 against F2 against F3, which is where most of a
formulation thesis makes its case). With three or more groups it asks once,
not once per group: nobody prepares one formulation in triplicate and samples
the next one three times.

If the answer collapses your n, the F-test is marked not reportable, exactly
as on the two-group bench — but the group means and the table below stay
visible, because seeing them is how you decide what to prepare next. What is
withheld is the claim that they differ, not the arithmetic.

## f2: the number that travels furthest with the least qualification

f2 is quoted everywhere and qualified almost nowhere. It is one figure, it
has a bright line at 50, and once it is written down it travels into the
thesis, the viva and the paper. The guidance that defines it also puts
conditions on it — and the arithmetic will run on any two rows of numbers you
give it, whether those conditions hold or not.

So beside every f2 the app now shows whether it is allowed to mean what it
looks like it means:

| | |
|---|---|
| **Twelve units per profile** | FDA 1997, VI.A |
| **The same sampling times** | EMA CPMP/EWP/QWP/1401/98 Rev. 1 |
| **At least three points** after the 85 % rule | FDA 1997, VI.A |
| **Spread within the limits** — 20 % RSD at the first point, 10 % after | FDA 1997, VI.A |
| **One point above 85 % at most** | FDA 1997, VI.A |
| **Is f2 needed at all?** — not if both release 85 % in fifteen minutes | EMA |
| **More than one batch of each** | *not in the guidance; see below* |

Each row says met, not met, "say this" or "cannot tell", and names the
document it comes from.

**Pull your profiles from a saved release study** and the app checks the
vessel count and the spread itself, because it has the per-vessel numbers.
Type them in as means and it says plainly that it cannot — it does not guess.

**On twelve units.** That requirement was written for immediate-release oral
tablets. An in situ nasal gel is neither, and release studies on semi-solids
are routinely run with three or six units. That is not a mistake — but it
does mean the f2 is being used outside the setting its cut-off of 50 was
validated in, and your thesis has to say so rather than quote the number as
though the guidance covered it. So the app reports the shortfall and tells
you what to write. It never refuses to compute.

**The condition the guidance does not state.** f2 compares two profiles. If
each profile is one batch, the answer is about those two batches. "F3 is
similar to the reference" is a claim about the *formulation*, and it needs
more than one batch of each — the same pseudo-replication that catches people
with a t-test, in the one place where the result is a regulatory number. Tell
the app how many independent batches are behind each profile and it will say
which claim you are entitled to.

It also writes the sentence to put beside the f2, as English rather than as a
list of condition names.

## A shelf life is a statement about the product

The same idea, on the bench that produces the number most likely to end up on
a label. Fit a straight line to assay against time, find where it crosses the
limit, and you get a confident-looking shelf life from a single batch. ICH
asks for three, and then asks a question most people skip.

**May the batches be combined?** Q1E does not let you average three batches
and fit one line to the lot. It asks for an analysis of covariance first —
slopes compared, then intercepts, at a significance level of **0.25** rather
than the usual 0.05, because with only three batches a 0.05 test has so
little power that it would wave almost anything through. The app runs it,
shows the F values behind the verdict, and says which part of Q1E it comes
from.

If they may not be combined, the number you are allowed to report is **the
shortest of the individual batch estimates**, not the flattering pooled line
— and the app applies the extrapolation rule to that number, not to the
pooled one, which is the mistake it made first and was caught by its own
tests.

**How far past the data may it go?** Q1E allows extrapolation to at most
twice the period you actually observed, and never more than twelve months
beyond it. Twelve months of real data cannot support a thirty-month shelf
life, however good the fit.

Until you say how many batches the readings came from, the card says what is
still unanswered rather than ticking the conditions off. An unanswered
question is not a condition that was met, and a green tick over an empty
bench would be the single most misleading thing it could show you.

## The supervision form, every week

The college's form — فۆرمی تۆماری سەرپەرشتیکردنی توێژینەوەی قوتابی خوێندنی باڵا —
is now a section of its own, and the app asks for one once a week.

**It asks on the dashboard**, counted from the meeting date written on your
last form rather than from when you last opened the app, so a fortnight away
from the bench produces one question and not fourteen. Past three weeks it
says so more plainly: the forms are a record of regular supervision, and a run
of them with holes is harder to explain at the end than to keep up with now.

**Forms you already have go straight in.** Open the Word files — the ones you
filled in before, or the ones your supervisor signed and sent back — and the
app reads them. The file is unzipped and parsed on your device; nothing is
uploaded. It is deliberately forgiving about the headings, because four forms
written over four weeks already disagree about zero-width marks, spacing and
which key was used for ی and ک.

**The seven standing details are typed once.** Your name, email, supervisor,
the title, when you started, what degree, when it is due. Every form after
the first carries them forward, so a date cannot drift onto one form and go
unnoticed.

**Two boxes are drafted from your notebook**: what was discussed, and what you
should do. Both are built from what you actually recorded in the week —
entries by section, named batches, which ones passed a gate and which stopped
at one, and the bench work a chapter is still waiting on. Both are editable,
and the screen says what they were built from.

**Three boxes are never drafted**, and this is deliberate. What your supervisor
recommended, what your supervisor should do, and their further comments are a
record of what another person said in a room, on a page both of you sign. An
app generating a plausible sentence for those boxes would be fabricating
minutes of a meeting. Last week's wording is offered beside each one, to copy
if they genuinely said it again.

### Why the PDF is printed rather than drawn

The form is bilingual: Kurdish headings, English answers. Kurdish is written
in the Arabic script, which is cursive — every letter changes shape depending
on what sits beside it — and runs right to left, with the English and the
dates embedded left to right inside it.

The app's other PDFs are drawn with jsPDF, which places one glyph after
another at a fixed position. It does not know that ب followed by ا is a
different shape from ب alone, and does not know which direction either of them
runs. A Kurdish form drawn that way comes out as disconnected letters in
reverse order — unmistakably wrong, on a document with two signatures on it.
The Kurdish-specific letters ڕ ڵ ێ ۆ make it worse: they have no presentation
forms in Unicode at all, so there is no shortcut.

Your browser already does this correctly — it shapes and orders Arabic script
for every web page in the region. So the form is laid out as a page and handed
to the browser's own **Save as PDF**. The PDF is real, it is made offline, and
the Kurdish is right.

- **On a laptop:** the Save as PDF or print button, then choose *Save as PDF*
  as the printer.
- **On an iPhone:** the share button, then Print, then pinch outwards on the
  preview — that turns it into a PDF you can save or send.

The same form also downloads as **.docx**, because the original the college
issues is a Word file and your supervisor may want to type into it. That one
is written directly, with the table marked right-to-left and each run marked
for its own direction, so the Kurdish and the English both come out the right
way round in the same document.

**And the whole set, at the end.** One form a week is what the college asks
for; all of them together is what it wants when you submit. Once you have more
than one, the screen offers **Save all N forms as one Word file** and **Print
all N as one PDF** — oldest first, one form per page. A folder of forty files
called *form (3).docx* is not a set.

That file reads back in, too. Open it with the same button you use for a
single form and every week comes back one at a time, so the handed-in copy is
also a backup of the forms.

## Chapter readiness

A progress bar that says "Evaluation 60 %" tells you nothing you can act on.
**Chapter readiness** (in the menu) turns the same information into three
lists.

**What blocks each chapter.** One sentence per thing, and each says roughly
what it costs: *Bench work* (an experiment that has not been run — three
weeks), *Desk work*, or *A few minutes* (a caption with no picture behind it).
Bench work is listed first, because that is the one with a lead time. Each
item has a button that takes you to where you fix it.

It works out which sections feed a chapter from the figures and tables you
have attached, and from the section names the chapter mentions. Where it is
guessing, it says so, and says what it matched on.

**Or tell it, and it stops guessing.** Open *Why these* under any chapter and
tick the sections that chapter actually reports. The guess is a text match: it
gets *Rheology* right, misses *pH (apparent)*, and cannot tell a chapter that
reports a section's results from one that mentions the technique in passing.
Ticking the boxes takes a few seconds. While nothing is ticked the app
guesses; once anything is, it uses exactly what you ticked and adds nothing
behind your back. Untick everything to go back to guessing.

**Numbers against the data.** It takes every number in a chapter and looks for
it in what you have recorded.

- A number that **matches** — nothing to do.
- A number that is **close but not equal** — this is the one worth your time.
  Your chapter says 32.4, the notebook says 32.9. Almost always the chapter
  was written before the batch was remade. It tells you which entry to look
  at.
- A number it **cannot find at all** — usually from a paper or a
  specification. It says it could not check it, and says no more than that.
- A number it **worked out from your data** — a results chapter is largely
  made of numbers nobody recorded: the mean across three batches, the drop in
  assay over twelve months, a reading as a percentage of the starting value.
  These used to be reported as missing, which trains you to ignore the whole
  screen. Now the app tries the handful of things a person does with a
  calculator and shows the arithmetic: *(30.1 + 31.5 + 32.0) / 3 = 31.2, from
  B1, B2 and B3*.

Three rules keep that last one honest, each of which it got wrong first and
was caught by its own tests:

- **The arithmetic has to come out exactly.** Not "within rounding" — a number
  written as a whole number accepts anything within half a unit, and on a
  notebook of a few hundred values something always lands there.
- **It only compares like with like.** Values of the same measurement, never
  one measurement against another. Every pair of every number gives tens of
  thousands of candidates, and at that scale a ratio lands on almost anything.
- **A recorded value always wins.** If your number sits near something you
  actually measured, that is what you are shown — even when some combination
  happens to give it exactly. The arithmetic is added to the message so you
  have both facts and decide.

It will not argue with you about rounding: "about 33 °C" where the mean is
32.9 is correct English and is left alone.

**Where a number came from.** Type a number as it appears in your thesis and
the app finds every recorded value it could be: the readings behind the mean,
which entry, when it was last changed, and whether anybody has checked it
against the instrument. This is the question you get asked in a viva.

## Files your instrument actually writes

**Import measurements** now reads more than spreadsheets:

- **JCAMP-DX** (`.jdx`, `.dx`, `.jcm`) — what an FTIR or UV spectrophotometer
  exports. Both the plain form and the squeezed/difference shorthand most
  instruments use. The check value JCAMP puts on every line is verified, so a
  file that was cut short in transfer is caught rather than read short and
  believed.
- **Excel workbooks** (`.xlsx`, `.xlsm`) — opened on the device, with no need
  to save them as CSV first. That matters most on a phone, where you cannot.
  It finds the sheet with the data on it, keeps an empty column empty instead
  of shifting everything after it one place to the left, and turns Excel's
  day-count dates back into dates.
- **Two columns of numbers** (`.asc`, `.prn`, `.dat`, `.txt`, `.csv`) under
  whatever method and settings the software printed above them — which is what
  DSC and rheometer software calls "export ASCII". It finds the numbers, takes
  the column headings from the line above them, and tells you how many lines
  it did not read, so nothing is dropped silently.

**What it will not read:** anything binary and proprietary — `.spa`, `.spc`,
OPUS, an Agilent `.D` folder, a Netzsch DSC file, or the older `.xls`. These are undocumented
vendor formats, and a half-working reader for them would be worse than none:
it would put numbers in your thesis that nobody could check. Every one of
those programs can export ASCII, CSV or JCAMP-DX. Do that instead.

## Batch flow: a batch that fails goes no further

**Batch flow** (in the menu) follows every batch through your tests and shows,
on one board, where each one has got to. A batch that fails a test is stopped:
it is not offered to the tests after it, and the reason travels with it.

It works out the board from what you have already recorded. A *test* is any
section that records results against a batch; the *criteria* are the quality
targets you set in a Criteria field, each one saying which section and which
field it judges. Nothing extra to set up.

Each cell reads one of six ways:

- **passed** — every criterion for that test was met.
- **FAILED** — at least one was not. The batch is stopped here.
- **part done** — the test has an entry but the measurement the criterion needs
  is missing. Not a pass, and never treated as one.
- **ready** — nothing is stopping the batch; there is a button to start it.
- **blocked** — the batch failed earlier. The screen says where, and on what.
- **not judged** — no criteria have been set for that test yet.

### The rule that matters most

**A criterion with no source cannot stop a batch.**

Blocking a formulation out of the rest of your thesis is a serious act, and in
an examination you will be asked where the limit came from. "It felt about
right" is not an answer. So a criterion without a reference beside it is still
judged, and still shown — but it is advisory: it never blocks, and the screen
lists it under *Criteria that are not being enforced*, with a button to copy
the list for your supervisor. Add the reference and it takes effect at once.

An **unfinished** test is different from a failed one. Tests run side by side in
a real laboratory, and a measurement you have not taken yet is not a failure, so
it does not block the next test. The next test says so instead: you may go
ahead, knowing that if the earlier one fails later, the work was spent on a
batch that was already out.

## The characterisation package

**Characterisation** (in the menu, and as a *Characterisation* field you can put
on any section) holds what is published about sumatriptan succinate for UV,
HPLC, FTIR, DSC, XRD and laser diffraction, and reads your measurement against
it.

The important thing is what it does **not** do. It does not give you one number
per technique and mark you right or wrong against it, because the literature
will not support that:

- The ultraviolet maximum is **282 nm in water**, about **226 nm in 0.1 M
  hydrochloric acid**, and about **228 nm in acetonitrile**. A λmax with no
  solvent beside it is half a fact, and judging a correct reading against the
  wrong half would make it look like a failure. So the app gives the maximum
  once per solvent.
- The melting endotherm is reported at **165.6, 168.8 and 172 °C** by three
  different groups. None is wrong — DSC depends on heating rate, pan, sample
  mass and how the peak is read. The app shows the whole range, marks it
  **SOURCES DISAGREE**, and says why, rather than averaging them into a figure
  nobody reported.
- In the infrared the sources agree closely on the **N–H stretch near 3371
  cm⁻¹** and the **S=O stretch at 1081–1084 cm⁻¹**, and genuinely disagree about
  whether 1341 and 1169 belong to the sulfone. That disagreement is shown as a
  disagreement, with the warning not to present either assignment as settled.

Every expected value carries its **source** and the **conditions it holds
under**. Where nothing reliable was found — the retention time, the XRD peak
list, the droplet-size target — the app says so plainly and tells you exactly
what to fetch and from where, instead of inventing a number.

### What actually settles identity

Not a paper. **Your own reference standard**, run on your instrument, the same
day, at the same settings. There is a box for it on every characterisation, and
until you fill it in the app says, at the top of the report, that every
comparison on the screen is against somebody else's instrument.

Readings are reported as **consistent** or **outside** the published range —
never as pass or fail, because an identity measurement is not a pass/fail
against a paper. If the conditions you typed do not look like the ones that
range belongs to, the app says that first: the expected value may simply be the
wrong one to compare with.

**Draw figures** (in the menu) finds every figure your recorded readings can
make, and draws them from the readings themselves. Correct a measurement and the
figure changes with it.

It finds two kinds, which between them cover almost every figure in this sort of
thesis:

- **Something against time** — any *series* field becomes a profile, with one
  line per entry and error bars from your replicates. Release, permeation,
  stability.
- **Something compared across batches** — any *number* or *replicates* field
  filled in on two or more entries becomes a bar chart with standard deviations.

A few deliberate choices:

- **Black on white, no colour.** Series are told apart by marker shape and dash,
  not by hue, so the figure survives being printed in grey and photocopied.
- **The fitted line never runs past the data.** A calibration line drawn on to
  the end of the axis is the commonest accidentally dishonest figure in a thesis.
- **Axes are labelled in steps a person would choose** — 1, 2 or 5 times a power
  of ten — rather than the 0, 3.7, 7.4 a spreadsheet will give you.
- **One value is not a figure.** The app will not draw a chart of a single bar;
  that is a number and belongs in your text.
- **Entries appear oldest first**, the opposite of how the app lists them on
  screen, so a legend reads F1, F2, F3 rather than backwards.

**Captions.** Each figure gets one drafted from what the app knows, and the app
tells you what is still missing — the conditions, the replicate count, whether
the bars are standard deviation or standard error. A figure caption has to stand
alone: a reader who sees only the figure must be able to tell what was measured,
on what, how many times. "Figure 3. Release profile" loses marks, every time.
Captions are stored with your work, so they are in your encrypted backup and
your change log, and come back on a new device.

**Into Word.** On the thesis builder, any caption that previously could only take
a photograph can now take a drawn figure instead. It is rendered fresh at the
moment the Word file is made — about 5.4 inches wide at 300 dots per inch — so
the figure in your document cannot be an old picture of corrected data.

## 🧪 Evaluation tests

Menu → **Add / edit sections** → **+ Add a ready-made section** → under **Evaluation**, tap
**Add all** (or add only the tests you need). You get eighteen panels: **Gellan solutions**,
**Incorporation trials**, Appearance, pH, Gelation temperature, **Ion-triggered gelation**, Gelation
time, Viscosity, **Rheology**, Mucoadhesion, Drug content, In vitro release, Ex vivo permeation,
**Spray performance**, **Nasal cast deposition**, **In vivo
pharmacokinetics** and Stability.

The first two are for the work that comes before the first real batch: **Gellan solutions** for the
polymer on its own (how each concentration hydrated, how it pours, whether it sets on nasal fluid)
and **Incorporation trials** for putting the drug, the enhancer and the mannitol in (what dissolved,
what clouded, how much drug was recovered, what was decided).

For a gellan gel, **Ion-triggered gelation** is the one to use rather than Gelation temperature:
it records the critical cation concentration and the G′/G″ crossover instead of a temperature.
Gelation temperature is still there for a thermosensitive system.

**Already have the Evaluation sections, from before these were added?** Open **Add / edit sections**
and you will see a note at the top listing the new fields; one button adds them to the end of each
section without touching anything you have typed.

Each one already has the right fields, links to the batch it belongs to, and works out
**mean ± SD** for you. Release and permeation use a **measurement table**: one row per time point,
one column per repeat. Mean ± SD and a chart with error bars appear as you type, and they go into the
PDF reports too.

Adding these never touches what you already have, and you can change every field afterwards.

## 🧴 Batch composition

Open a batch in **Formulation batches** and use the **Composition** table: type the batch size (e.g.
50 g), then one line per ingredient with its function and amount. The app works out **% w/w** for each
one, the total, and how much vehicle is needed to make up the batch. **Scale…** converts the whole
recipe to another batch size and keeps the percentages the same.

If your Formulation batches section does not have the table yet: **☰ → Add / edit sections →
Formulation batches → + Add ready-made fields → Save changes**.

## 🧮 Experimental design (screening, optimisation, mixtures)

Add the section (**Add / edit sections → + Add a ready-made section → Experimental design**), then
make a new entry:

1. Add your **factors** (what you change), each with a unit and its low (−1) and high (+1) level.
   The centre is the midpoint unless you type your own.
2. Add your **responses** (what you measure), e.g. gelation temperature, viscosity.
3. Choose the design, set how many centre runs you want, and press **Generate run table**.
4. The table shows every run with the **real amounts to weigh out** (the coded level is in small
   brackets). Press **🎲 Randomise order** to get a run order, then type each result in as you go.

Rebuilding the table keeps the results you have already entered. The whole table goes into the PDF.

### Which design to choose

The picker groups them by the question they answer.

| Group | Design | What it is for |
|---|---|---|
| Screening | **Full factorial** | 2–6 factors at two levels, every combination. Nothing is confounded, but the runs double with each factor. |
| Screening | **Fractional factorial** | 3–8 factors in half, a quarter or an eighth of the runs. Published minimum-aberration generators, so the confounding is the least bad there is for that size. |
| Screening | **Plackett-Burman** | Up to 11, 19 or 23 factors in 12, 20 or 24 runs. The cheapest way to ask *which of these matter at all?* |
| Optimisation | **Box-Behnken** | 3–5 factors, three levels, no extreme corner runs. The usual choice for formulation work. |
| Optimisation | **Central composite** | 2–5 factors with star points outside the range, for curvature. |
| Mixture | **Simplex lattice {q, m}** | The components are proportions of one batch. Points on the edges of the triangle, plus the centre. |
| Mixture | **Simplex centroid** | Each component alone, every pair 50:50, every triple in thirds… 2^q − 1 blends. |

**A screening design is for finding out which factors matter, not for finding the best settings.**
Run it, see which two or three factors move the response, then take those into a Box-Behnken or
central composite design. The Analysis page says this on the screen when you open one.

### What a fractional design cannot tell apart

A fractional factorial buys its runs by **confounding**: each effect you measure is the sum of itself
and of others you cannot separate from it. The app never hides this.

- The run-count picker shows the **resolution** of each choice (III, IV, V…) before you commit.
- Under the run table, **What this design cannot tell apart** opens a table that names, in your own
  factor names rather than letters, every effect you can estimate and everything it is tangled with.
  Rows where the tangle is another main effect or a two-factor interaction are marked.
- The generators (`D = AB`, `E = AC`…) and the plain-English meaning of the resolution are printed
  with it, and the whole thing goes into the PDF under **Confounding** — which is exactly what a
  methods section has to state.

For a Plackett-Burman design the app says how many columns you left unused and suggests the standard
trick: assign them as **dummy factors** and the spread of their estimates becomes your error
estimate, with no extra runs.

### Mixture designs

A mixture is different from an ordinary design and the app treats it differently throughout. The
components are proportions of **one** batch, so they are not independent — raise the gellan and
something else has to come down. The space is a triangle (a simplex), not a cube.

- Give each component the **least** you would ever put in. The design is built in the smaller
  triangle left above those lower bounds (L-pseudocomponents) and mapped back, so every blend
  respects them. The app says how much of the batch the bounds use up and how much is left to move.
- Set the **batch size and its unit** (10 g, 100 %, …). The run table is then in real amounts you can
  weigh, with each component's share of the batch beside it.
- **Axial check blends** sit inside the triangle rather than on its edges, which is where a model
  fitted to the edges is least tested. Tick them if you want to be able to check the fit rather than
  only report it.
- The model is **Scheffé canonical** — no constant, because the components carry it between them.
  A single component's coefficient is the response predicted for that component on its own; a
  coefficient on a pair says whether the two together beat the straight line between them
  (**synergism**) or fall below it (**antagonism**). The app writes that reading out in words under
  the coefficient table.
- The analysis of variance reports the components as one grouped **Linear mixture** row with q − 1
  degrees of freedom, which is what mixture software prints and what the maths supports.
- Instead of a contour map you get the **mixture triangle**: the surface in colour, contour lines, the
  blends you ran as circles, and a ring on the best blend the model predicts. It is drawn in the PDF
  too, as vectors, so it prints sharply.
- **Find the best blend** searches the whole triangle, keeping the parts adding up to the batch, and
  answers in grams.

## 📊 Analysis (no AI, no internet)

Menu → **Analysis**. Everything is ordinary maths done on your device: straight-line fits and least
squares.

**Release kinetics.** Pick any measurement table (in vitro release, permeation…) and the app fits all
five models at once and sorts them by how well they fit:

| Model | What is plotted | What you get |
|---|---|---|
| Zero order | % released against time | K0 |
| First order | log(% remaining) against time | K1 |
| Higuchi | % released against √time | KH |
| Korsmeyer-Peppas | log(%) against log(time), first 60 % | K and the release exponent **n** |
| Hixson-Crowell | cube root of % remaining against time | KHC |

The best R² is marked ★, and the release exponent is read for you (Fickian diffusion, anomalous
transport, case II…). Tap any row to see its straight-line plot. The whole table goes into the PDF.

**Response surface.** Pick a design that has results and the app fits a model (linear, with
interactions, or full quadratic) to each response:

- the equation in coded levels, with R² and adjusted R²;
- a full **analysis of variance**: sum of squares, degrees of freedom, mean square, F and a p-value
  for the model and for every term, with the usual stars (\*\*\* p < 0.001, \*\* p < 0.01, \* p < 0.05);
- every term tested on its own: coefficient, standard error, 95 % confidence range, t, p and VIF;
- **predicted R²** (from PRESS), **adequate precision** (the signal-to-noise ratio — above 4 means the
  model can be used to navigate the design space), standard deviation, mean and C.V. %;
- a **lack-of-fit** test when the design has repeated centre runs;
- a tick box that **drops the terms that do not matter** (p ≥ 0.05) and fits the reduced model, keeping
  any main effect that its own square or interaction still needs — this is the model a thesis reports;
- a **contour map** and a **3D response surface** for any two factors you pick, with the others held at
  their middle setting — or, for a mixture design, the **mixture triangle** (see above);
- **diagnostic plots**: residuals against predicted, a normal probability plot, and Cook's distance,
  so an odd run shows up before it misleads you;
- measured against predicted for every run;
- **🎯 Find the best combination:** say what you want from each response (maximise, minimise or aim at
  a value) and the app searches the whole factor space and tells you the **real amounts** to use,
  with the predicted results and an overall desirability score.

That last one is a prediction from your own data, not a measurement: prepare the batch and check it.

For a mixture design the model picker offers the **Scheffé** models instead, and the page switches to
mixture language throughout: proportions rather than coded levels, no constant in the equation, a
grouped *Linear mixture* row in the ANOVA, the blending reading in words, and the best **blend** in
grams.

The ANOVA table, the term table, the fit statistics, the contour map or mixture triangle, and the
confounding table of a screening design all go into the PDF.

**Rheology.** The third tab turns what the rheometer gave you into the numbers a thesis reports.
Paste the readings (shear rate in 1/s, stress in Pa, moduli in Pa — divide centipoise by 1000 first)
and it does the rest.

| Bench | What it does |
|---|---|
| 🌊 Flow curve | Fits all five flow models at once — **Newtonian**, **power law**, **Bingham**, **Herschel-Bulkley** and **Casson** — and picks the best by corrected AIC, which rewards a close fit and penalises extra parameters, so a three-parameter model has to earn its place rather than winning on R² alone. You get the yield stress, the consistency index K, the flow behaviour index n, R², RMSE, the apparent-viscosity curve, the shear-thinning ratio across the measured range, and a **sprayability** reading at the two shear rates you set: thin enough to spray, thick enough to stay put |
| 🔁 Thixotropy | The **hysteresis loop area** between the up and down ramps, as an absolute figure and as a percentage of the up curve, read as thixotropy or — honestly — as a sample that was still setting; and the **three-interval recovery test**: how much structure the shear took out, how much came back, and how long it took to reach the recovery target you set |
| 〰️ Oscillation | **tan δ** at every point, the **G′/G″ crossover** by interpolation (the gel point — in cation concentration, temperature, strain or frequency, whichever you swept), and the end of the **linear viscoelastic region**, beyond which a modulus describes a structure the measurement itself has broken |

Each one says in words what the numbers mean, and says plainly when the sample never gelled or was
a gel throughout, rather than inventing a gel point.

**Statistics.** The fourth tab is a bench of the tests a formulation thesis reports. Type the numbers
in, or pick a set you have already saved, and each answer comes with a sentence written the way it
would read in the discussion.

| Bench | What it does |
|---|---|
| ⚖️ Compare two | One group against a claimed value, the same samples before and after (paired), or two separate batches — Welch's or the pooled t-test, with the difference and its 95 % confidence range, Cohen's d, an F-test of the spreads and a normality check of each group |
| 📶 Compare several | One-way ANOVA for three or more formulations, with **Tukey's honestly significant difference** telling you exactly which pairs differ |
| 📏 Calibration | Slope and intercept with their standard errors, R², whether the intercept differs from zero, **LOD = 3.3 σ/S** and **LOQ = 10 σ/S** by the ICH Q2 formula, and reading a concentration back from a measurement |
| 💧 Release profiles | **f1** and **f2** similarity factors (keeping only the first point past 85 %, as the guidance asks), plus Pearson and Spearman correlation |
| 🔍 Outliers & normality | **Grubbs'** test for a single outlier, the **Anderson-Darling** test for normality with skewness and kurtosis, and the confidence interval of the mean |
| ⏳ Stability | **Shelf life the ICH Q1E way** — where the 95 % one-sided confidence band of the fitted line reaches your specification limit, drawn as a chart — and **Arrhenius** for carrying an accelerated result to room temperature |

Every one of these is checked in the automated tests against SciPy, statsmodels and published
statistical tables, so the numbers are the same ones Design-Expert or Minitab would give.

## 🫀 In-silico modelling

Menu → **In-silico modelling**. Four benches that work out what the blood and the organs would do.
None of this replaces an animal or a clinical study — it is a prediction, and the app says so on
every screen. What it is good for is planning a study, sanity-checking a result, and giving the
discussion chapter something quantitative to argue with.

Every bench has a **💾 Keep this run in the notebook** button. Pressing it saves the run — what you
put in, what came out, and the predicted curve — as an entry in a section called **In-silico runs**.
From there it is encrypted like everything else, it turns up in the search, it keeps a version
history, and it goes into the PDF report with the rest of the thesis.

**📈 Curve summary (non-compartmental analysis).** Type the times and the concentrations you
measured, or pick a profile you have already saved, and you get Cmax and Tmax, the terminal rate
constant λz (chosen automatically as the window with the best adjusted R², never starting before
Cmax), half-life, AUC to the last point and to infinity by the linear-up/log-down rule with the
percentage extrapolated, AUMC, mean residence time, and — if you give the dose — clearance and
volume of distribution. For an extravascular dose these are reported honestly as CL/F and Vz/F.
Below it there is a **nose-to-brain targeting** calculator: give the brain and plasma AUCs from a
nasal study and from an intravenous one and it works out **drug targeting efficiency (DTE %)** and
**direct transport percentage (DTP %)**.

**🧩 Model fitting.** Fits one- and two-compartment models (with or without first-order absorption,
with an optional lag time) by weighted least squares, and ranks them by the **Akaike information
criterion** — because a richer model always fits more closely, so a smaller sum of squares proves
nothing on its own. You get the fitted equation written out, every parameter, the quantities derived
from them, the fitted curve over your points, and a residual plot. Where the data are from a
first-order absorption model the app also shows the **flip-flop** reading: plasma data alone cannot
tell absorption from elimination, so both answers are given, with a note that only an intravenous
reference settles it.

**🔗 In vitro / in vivo.** Works out how much drug entered the blood over time — by **Wagner-Nelson**
(one compartment) or by **numerical point-area deconvolution** against a fitted unit response — and
lines it up against the percentage released in the beaker. You get the **Level A** correlation with
its slope, intercept and R², an optional search for a **time scaling** (`in-vivo time = a × in-vitro
time + b`) when the beaker runs on a different clock, both profiles drawn together, the scatter with
its fitted line, and the **prediction error** against the usual internal-validation limits of 10 % on
average and 15 % for Cmax or AUC on its own.

**🫀 Whole-body model (PBPK).** A perfusion-limited physiologically based model: twelve organs, each
with its own volume, blood flow and tissue-to-plasma partition coefficient, with the gut and spleen
draining into the liver and the lung sitting between the venous and arterial blood.

- Elimination in the **liver** by intrinsic clearance of unbound drug (the well-stirred model) and in
  the **kidney** by renal clearance of plasma, each capped by the blood the organ actually receives.
- Dosing **into a vein** all at once, **infused** over any number of hours, or **into the nose** —
  with absorption into the blood, **mucociliary clearance** carrying drug away to be swallowed, an
  optional **direct nose-to-brain** route, and an optional pick-up of the swallowed drug from the gut.
- Human and rat physiology, and any body weight you like (the cardiac output is scaled by the
  three-quarter power, as is usual).
- Partition coefficients either **predicted from log P and pKa**, **typed in** if you have measured or
  published values, or **all set to 1** for checking the model. Two prediction methods, and the app
  picks the right one from the chemistry unless you override it:
  - **Rodgers and Rowland** for a base with a pKa of about 7 or more — which is what a 5-HT1 agonist
    is. A base is protonated inside the cell, where the pH is lower, so more of it is held there than
    the pH of plasma would suggest, and the cation sticks to the acidic phospholipid of the
    membranes. How strongly it sticks is not guessed: it is worked backwards from the
    **blood-to-plasma ratio** you measured, because red cells are a tissue whose partitioning really
    can be measured. So that ratio is worth getting from your own data.
  - **Poulin and Theil** for acids, neutrals and weak bases: the drug divides between the fat, the
    phospholipid and the water of each tissue.

  The difference is not small. For the worked example on the page — a base with log P 1.9 and pKa 9.7
  — Poulin and Theil predicts a kidney-to-plasma ratio of 0.83, and Rodgers and Rowland predicts 1.72.
  Counting only fat and water badly under-predicts how far a basic amine spreads into tissue.
- Out of it: the plasma curve and the curve in every organ, Cmax, Tmax and AUC per organ, the
  **brain-to-plasma exposure ratio**, systemic clearance, the fraction of the dose that reached the
  blood, and a **one-at-a-time sensitivity analysis** showing which parameters the answer really
  depends on — the ones worth measuring properly.

Because every term in a perfusion-limited model is first order, the whole system is linear, so the
app solves it with a **matrix exponential** instead of stepping through it. That is exact at any step
length: the areas under the curves are right however coarse the output grid is, and the model does
not fall apart when one organ is much faster than the rest. The report includes the worst drift in
the total amount of drug, which should sit around 10⁻¹² % of the dose.

**The organ volumes and blood flows are the commonly quoted literature values.** Check them against
the source you actually cite, change anything that differs, and say in the thesis which values you
used. The same goes for the predicted partition coefficients: they are a starting point, not a
measurement.

## 💬 Supervisor conversation

Menu → **Supervisor** (add it once from **Add / edit sections → + Add a ready-made section → 💬 Supervisor**).

It looks like a chat: tap **Me** or your supervisor's name, write the message, and add a **📷 picture**, a **📎 file**
or a **🎤 voice note** recorded on the spot. Pictures can be rotated and drawn on before you send them (the original
is kept). Each message carries a small round badge with the writer's initials — the app knows nothing about either
of you beyond the names you typed, so it does not put a face or a figure on anyone.

### Keeping a long conversation usable

Beside **Me** and their name there is a picker for **what the message is**:

| Choice | What it does |
|---|---|
| Just a message | The ordinary case, no marking |
| **Question** | Marked ❓, and counted as waiting for an answer |
| **Decision** | Marked ✔, so what was agreed can be found again when you write the thesis up |
| **Action** | Marked ☑, for something that has to be done |

And the rest of it:

- **↩ Reply** quotes the message you are answering. The quote shows at the top of your message, and tapping it
  jumps to the original and flashes it — so a thread of twenty messages still makes sense a month later.
  A reply survives the trip through the live chat: it points at the other message by its conversation id, not by
  anything local, and it finds it even if the two arrive out of order.
- **☆ / ★** stars a message. **The star is yours alone — it is never sent to the other person.**
- **needs a reply ✓** on a message ticks it off once it has been answered.
- **# Topic** tags a message (`gellan, HPLC`). Every topic you have used becomes a chip at the top.
- **🔍 Search, filter and topics** opens a search box that looks through the words, the topics and the file names,
  and chips for **Needs a reply · Questions · Decisions · Starred · Pictures and files**, each with its count. The
  line underneath says `3 of 41 messages shown`.
- **⋯** on any message opens the rest: edit it, make a task from it, open it as an ordinary record, or delete it
  (with undo).

### Writing to each other for real (live chat)

The two of you can be connected, so a message written on your phone appears on your supervisor's screen within
seconds — and the other way round.

1. On your device: **Supervisor → 🔗 Create a link for my supervisor**.
2. **📋 Copy the link** and send it to them once (WhatsApp, email, anything).
3. They open the link on their phone or laptop, set their own passcode, and press **Connect**.
4. From then on the top of the page says **🟢 live** and you simply write.

Tap the **🟢 live** bar to open the panel: there you can copy the link again, say **what to call the other person**
(their name then appears on their messages), resend anything stuck, or press **Stop**.

Your own messages show **⏳ waiting** until they are on their way, then **✓ sent**. Write with no internet and
everything goes out by itself when you are back online.

**What is private, and what is not**

- Every message, picture, file and voice note is **locked on your device before it leaves**, with a key that only
  comes out of your link. The servers in the middle hold scrambled bytes: they cannot read the text, open the
  pictures, or tell who the two of you are.
- **Only this conversation travels.** Batches, results, notebook, designs, everything else never leaves your device.
- **The link is the key.** Anyone who gets hold of it can read the conversation. Send it like a password, and press
  **Stop** if it goes astray — you can make a fresh link any time (older messages already on each device stay).
- Files up to about **0.9 MB** each are sent. Bigger ones stay on your device and are left out, and the app says so.
- A message is handed to free public relay servers, which hold it until the other person's app picks it up. They are
  reliable but they are not yours: if your supervisor does not open the app for weeks, send the important things again
  (**↻ Send again**) or export a PDF.
- Switch the whole thing off with **Stop**, and the app is back to being completely offline.

**Prefer to stay fully offline?** Then simply do not create a link. Write what your supervisor says into the thread
yourself and share the conversation with the **📄 PDF** on the section page — exactly as before.

## 🧾 Experimental steps (detailed procedures)

Menu → **Experimental steps** (add it from the ready-made list).

This section is empty on purpose: it is where the procedures you take from the literature go. Each procedure has its
objective, materials, equipment, critical parameters, acceptance criteria, safety and troubleshooting — and a
**step-by-step procedure** box where each step has:

- what to do, in one line,
- **🧰 Have these in front of you** — the glassware with its size, the equipment with its setting and the
  materials with their weights, so nothing has to be looked up while your hands are busy,
- **what to actually do**, numbered, with the amounts and the vessels named (“add 0.4 mL of nasal fluid down the
  inside wall of the tube”, not “add the fluid”),
- **⚠ Watch out** — the mistake usually made at that point, or the hazard, and what it costs,
- **💡 Tip** — the trick that is not written in the paper,
- **⏱ how long it takes**, so the day can be planned,
- a **critical step** tick for the steps that change the result,
- a **decision gate**: what must be true before going on, and what to do if it is not.

All thirty-two ready-made procedures are written this way: **313 steps**, every one of them with its materials,
its numbered actions, its timing and its decision gate; four fifths also carry a warning and a tip. If you went
to the laboratory tomorrow with nothing but this app, every step would tell you what to take out of the cupboard,
how much of it to weigh, what to put it in, what to do next, and what would go wrong if you did it the usual way.

You can also paste a list of steps (one per line) and the app numbers them, and fill in the needs, actions,
warning and tip for any step yourself — all of it is editable, with no code. While you work in the lab, tick the
steps off from the entry itself; the progress bar shows how far you are.

> The amounts are a worked starting point from the ranges in the references listed with each procedure — they are
> not transcribed from one paper and not validated for your drug batch, your gellan grade or your equipment.
> Check them, change what your equipment needs, and have your supervisor read the procedure before the first run.

### Writing the results under the step that produced them

Most steps that measure something now have a **📝 result panel** right underneath them. You do not go
looking for the right section in the middle of an experiment: you read the step, do it, and write the
number into the boxes below it.

- The panel says **what is being measured** and, where it is known, **what a good result looks like**
  (`Expect: under 30 s at 34 °C`).
- Press **+ Write a result**, type the sample name (F3, F4 …) and fill the boxes. Several readings go
  in a **replicates** box, and the mean, SD and RSD appear as you type.
- **Nothing has to be pressed to save.** A moment after you stop typing it is saved, and the line
  under the boxes says `Saved · also in Gelation time`.
- **+ Another sample** adds a second set of boxes under the same step, so a whole row of formulations
  can be done in one pass.

### The same number also appears in its own section

This is the point of the panel. A gelation time written under a step **also becomes a record in the
Gelation time section**, so it reaches the dashboard, the charts, the analysis, the PDF and the
statistics without being typed twice.

- Boxes whose name matches a field of that section go straight into that field (gelation time →
  Gelation time, temperature → Test temperature).
- Anything with no field of its own is written into that record's **notes**, so nothing is lost.
- Every copied record carries the line *Written at step 4 of "…"*, so you can always see where a
  number came from.
- **Open it ↗** beside the boxes jumps to that record; the section name at the top of the panel jumps
  to the whole section.
- If the section is not in your app yet, it is **added for you** the first time you write a result.
- Deleting a result from a step asks whether the record in the section should go too.

Your own steps can do this as well: when you edit a procedure, each step has **+ Write results under
this step**, where you name the measurement, choose the section it belongs to, and add the boxes
(several readings, one number, a note, a choice from a list, yes/no, a date or photos). A box whose
name matches a field of that section lands in that field.

Everything written down this way is printed in the PDF too, under
**Results written down while working through it**.

## 📋 Ready-made experimental procedures

Menu → **📋 Ready-made procedures**. Twenty-five full working drafts of the laboratory work for
**this** formulation, from characterising the drug powder and looking at the polymer on its own,
through the screening and feasibility work that decides the formulation, to the in vivo study and the
six-month stability study.

They are shown as **plain numbered step cards** — one card per step, with the settings and the
decision point written underneath it in words. Everything else (what you need, how to judge the run,
what to do when it goes wrong, the references) is folded away into named groups, so the steps stay in
view and you open only what you need.

They are written for one formulation and nothing else:

| | |
| --- | --- |
| Drug | Sumatriptan succinate |
| Gelling polymer | Low-acyl (deacetylated) gellan gum — gels on the calcium already in nasal fluid |
| Permeation enhancer | n-Dodecyl-β-D-maltopyranoside (DDM) — the enhancer in the marketed DFN-02 spray, and non-ionic, so it does not precipitate the anionic gellan |
| Tonicity | Mannitol, where it is needed — a sugar alcohol, so it does not add the cations that would gel the product in the bottle |
| Not used | No poloxamer, no thermosensitive polymer, and no benzalkonium chloride (it both complexes gellan and harms the cilia) |

Each one gives you:

- **What it is for** and what it does and does not prove.
- **Materials and equipment**, with the grade and the settings.
- **What must be controlled** — the handful of things that decide whether the run works.
- **Step by step**, each step with its amounts, times and temperatures, marked **critical** where
  small changes change the result, and with a **decision point** saying what must be true before you
  go on and what to do if it is not.
- **What a good run looks like** — the acceptance criteria.
- **Calculations**, with the formulas and which calculator in the app does them.
- **Safety and waste.**
- **When it goes wrong** — the real problems, in the order they usually happen, and what to do about
  each one.
- **Based on these references** — printed beside the method itself: the papers the procedure was
  built from, each with its year or DOI, so you can see at a glance where a method came from. Steps
  that take a particular number from a particular paper name that paper in the step.
- **Other references**, from your own library.

### The thirty-two

| Stage | Procedure | Mainly based on |
| --- | --- | --- |
| Preformulation | Identity and characterisation of sumatriptan succinate | USP-NF monographs; Nanaware 2021 |
| Preformulation | UV assay for routine work: calibration and ICH Q2(R2) validation | ICH Q2(R2) 2023; USP-NF |
| Preformulation | Stability-indicating HPLC assay for sumatriptan | USP-NF; ICH Q2(R2) 2023; ICH Q14 2023 |
| Preformulation | pH–solubility profile of sumatriptan succinate | USP-NF; Hernandez 2025; Keller 2022 |
| Preformulation | Compatibility of sumatriptan with gellan, DDM and mannitol | ICH Q8(R2); Gadziński 2022; Kirchmajer 2014 |
| Preformulation | Low-acyl gellan on its own: hydration, clarity, flow and whether it sets | Kirchmajer 2014; Tavagnacco 2023; Robinson 2021 |
| Preformulation | Gellan hydration: the temperature and time grid | Morris 2012; Kirchmajer 2014; Milivojevic 2023 |
| Preformulation | Mannitol: the osmolality curve, and proving it leaves the gel alone | Mahajan 2009; Gratieri 2017; Gels 2025 |
| Preformulation | Sumatriptan in solution on its own: pH, light and what the filter keeps | USP-NF; ICH Q1B 1996; stress degradation 2018 |
| Preformulation | The combination matrix: each alone, every pair, every triple, all four | Milivojevic 2023; Mithra 2021; Nickerson 2013; Lipton 2019 |
| Preformulation | Spray feasibility: can it be sprayed at all, and up to what concentration | FDA 2003; EMA 2006; Robinson 2021 |
| Preformulation | Irritation screening: the egg membrane test, and tissue for anything borderline | Luepke 1985; Lobo 2025; Keller 2022; Li 2016 |
| Preformulation | The stress battery, and fixing the design space | Mahajan 2009; ICH Q1A(R2); ICH Q8(R2); Robinson 2021 |
| Formulation | Simulated nasal fluid: preparation and use | Mahdi 2015; Robinson 2021; Diryak 2018 |
| Formulation | Dodecyl maltoside: handling, concentration and the micelle check | Krieter 2019; Lipton 2019; Li 2016 |
| Formulation | Gelation screening: which gellan concentration sets on nasal fluid, and how fast | Mahdi 2015; Diryak 2018; Zhao 2025 |
| Formulation | Incorporation feasibility: drug, enhancer and mannitol into the gellan solution | Lipton 2019; Krieter 2019; Picone & Cunha 2011 |
| Formulation | Deciding the drug loading | USP-NF; Munjal 2017; Lipton 2019; ICH Q8(R2) |
| Formulation | Preparation of the sumatriptan / gellan / DDM in situ gel | Mahdi 2015; Robinson 2021; Fiorica 2021 |
| Evaluation | Routine batch checks: appearance, clarity, pH, osmolality, drug content | USP-NF; Trows 2014 |
| Evaluation | Ion-triggered sol–gel transition: critical cation concentration and rheological crossover | Picone & Cunha 2011; Tavagnacco 2023; Kirchmajer 2014 |
| Evaluation | Gelation time and in situ gelling capacity | Mahdi 2015; Robinson 2021 |
| Evaluation | Rheology: flow curves, shear thinning and structure recovery | Mahdi 2015; Robinson 2021; Tavagnacco 2023 |
| Evaluation | Mucoadhesive strength: detachment force and work of adhesion | Fiorica 2021; Sipos 2025; Mardikasari 2024 |
| Evaluation | In vitro drug release through a dialysis membrane or Franz cell | Galgatte 2014; Gadziński 2022; Paganini 2025 |
| Evaluation | Ex vivo permeation across excised nasal mucosa, with thickness correction | Lobo 2025; Zhao 2025; Bartos 2021; Krieter 2019 |
| Evaluation | Nasal mucosal safety: ciliary beat frequency, histology and cell viability | Tratnjek 2021; Jiao & Zhang 2019; Pandey 2019; Munjal 2017 |
| Evaluation | Spray performance: shot weight, droplet size, spray pattern and plume | Doub 2023; Trows 2014; FDA 2020; EMA 2006 |
| Evaluation | Deposition in a 3D nasal cast: where the spray actually lands | Williams & Suman 2022; Martin 2021; Perkušić 2023 |
| Evaluation | In vivo study in rats: pharmacokinetics and nose-to-brain delivery | Galgatte 2014; Mikhel 2024; Krieter 2019; Pandey 2019 |
| Stability | Stability study under ICH conditions | ICH Q1A(R2); ICH Q2(R2); Kopongpanich 2025 |
| Quality by Design | QTPP, critical quality attributes and risk assessment | ICH Q8(R2); ICH Q9(R1); Yu 2014; Bakhrushina 2024 |

Every one of these is built on references **from the library you imported**. The full list, with the
part each paper supplies, is printed under **Based on these references** inside the procedure.

### How to use them

1. Open **📋 Ready-made procedures**.
2. Press **Read it** on any one to see the whole thing before you take it.
3. Tick the ones you want and press **📋 Add to Experimental steps**.
4. They land in your **🧾 Experimental steps** section as **Drafts**, where every word is editable
   and every change is kept in the version history.
5. Work through a procedure by ticking the steps off as you do them, and **write each result into the
   boxes under the step that produced it**; it is saved on its own and also lands in the section it
   belongs to. The section shows how far through you are and how many results you have written down.

Everything you add goes in as **one step**, so a single **Undo** takes it all back out.

### Please read this part

These are written from the general method literature for nasal in situ gels, and each one names the
papers it follows. **They are not copied from a single paper and they are not validated for your
drug, your polymer batch or your equipment.** Every amount, time and temperature is a starting
point taken from the usual ranges in that literature.

Before you run one: open the references it names, check the numbers against them, change anything
your own equipment requires, and have your supervisor read it. That is why each arrives marked
**Draft** — change it to **In use** once it has been checked.

## 🎯 Quality by Design

Menu → **🎯 Quality by Design**. Two tabs: **Quality targets** and **Risk tools**.

### Quality targets

1. Make an entry (for example “Target product profile”) and fill in the **Quality targets** table: the attribute
   (critical cation concentration), the limit, which section and field holds your result, and the reference the
   limit comes from.
2. Enter your results as usual in the evaluation sections.
3. The **Quality targets** tab compares the two: ✓ pass or ✗ fail for every target and for every batch, with critical
   failures flagged. Tap a row to see each batch and its value.

The app never decides what a good formulation is — it only applies the limits you typed in.

### Risk tools: the fishbone and the FMEA

In a Quality by Design entry, the **Risk assessment (fishbone and FMEA)** table is where the whole
development programme gets its justification. For each cause of variation you write:

- **What could go wrong**, and which of the six fishbone groups it belongs to — Materials, Method,
  Equipment, Measurement, Environment, People.
- **Which quality attribute it threatens** and how it shows up.
- **Severity, occurrence and detectability**, each 1 to 5. Every level has a written description
  under the box, so a score can be defended rather than guessed.
- **Why those scores**, and the **reference** that supports them.
- **The control you put in place**, and then the scores again, once the control is working.

Severity × occurrence × detectability is the **risk priority number**, from 1 to 125. It is worked
out as you type, banded Low (≤ 20), Medium (≤ 50) or High, and shown before and after the control.

The **Risk tools** tab then does the thinking across every entry you have:

- **Where the risk is** — how many high, medium and low, and the overall reduction your controls
  achieved.
- **The ten worst, in order** — the ranking the design of experiments should follow.
- **What the design of experiments should study** — the highest-ranked causes you can actually set a
  level for, which is the sentence your design-of-experiments chapter opens with.
- **The fishbone** — the same causes gathered under the six bones, with the total risk under each,
  and a note saying which bones you have not thought about yet.
- **Which attributes are most at risk**, so you can check each one has a target set.
- **What to fix** — it tells you when a score has no reason written against it, when no row names a
  reference, when a top severity is hiding behind a low risk number, when every row scores the same,
  and when an after-score went up instead of down.

The whole table, ranked, goes into the PDF reports.

Do this **before** the design of experiments, not afterwards. A risk assessment written once the
results are known fools nobody. The written procedure **Quality by Design: QTPP, critical quality
attributes and risk assessment** walks you through it step by step.

## 📥 Import references (Zotero, Mendeley, EndNote, PubMed)

Menu → **📥 Import references**. The file is read **on your device** — nothing is sent anywhere and
nothing is looked up online.

**Getting the file out of Zotero**

1. Select the references you want, or right-click the whole collection.
2. Choose **Export Items…**
3. Pick **RIS**. That format carries every author, the abstract and the keywords.
4. Save the file.

Mendeley and EndNote export RIS the same way. PubMed gives a `.nbib` file under
**Send to → Citation manager**. BibTeX (`.bib`) works too.

**Bringing them in**

1. Drag the file onto the page, or press **Choose file**.
2. You get a table of everything found. Each line says what will happen:
   - **Added** — not in the Library yet.
   - **Fills in …** — already there, and these empty fields will be filled from the file.
   - **Already there** — nothing to do.
3. Untick anything you do not want.
4. Press **📥 Import**.

Everything goes in as **one step**, so a single **Undo** on the *Changes & undo* page puts it back.

**What it will never do**

- It never overwrites something you typed. An entry already in the Library only has its *empty*
  fields filled in.
- It never adds the same reference twice: entries are matched by DOI first, then by title and year.
- It never silently repairs an entry. If the year is missing, the journal is missing, or a character
  came through mangled (`Hus⊘y` instead of `Husøy`), the line is flagged with ⚠ and left for you to
  fix — guessing is how a bibliography goes quietly wrong.

**If all you have is the finished bibliography** (copied off the screen, or saved as a web page),
paste it into the box and press **🔍 See what is in it**. It works, but a printed list has already
thrown most of the authors away behind “et al.”, so the app tells you how many are affected. Export
the same collection as RIS later and import it again — the missing authors are filled in rather than
added a second time.

## 📚 Citation list (Vancouver, APA, Harvard)

Menu → **Citations** (or the **📚 Citations** button in the Library).

1. Fill in the Library entry: authors (`Smith J, Patel R`), year, title, journal, volume, pages, DOI.
2. Pick a style: **Vancouver** (numbered, “et al” after six authors), **APA 7th** or **Harvard**.
3. Choose **the order the list comes out in** — by first author's surname, by year, by title, or by
   any other field you have. In Vancouver the order you pick *is* the numbering, so set it before you
   copy the list.
4. Tick only the entries you want, or leave them all ticked.
5. **📋 Copy** puts the list on the clipboard, **💾 Save as text** makes a .txt file, and
   **💾 Save as RIS** makes the file EndNote, Mendeley and Zotero import.

The whole-thesis PDF can also end with the reference list — choose the style under **Export PDF**.

Nothing is looked up online, so the list is only as good as what you typed in. Check the details
before handing in.

## ⏳ Expiry alerts

Any material in **Materials & inventory** with an **Expiry date** is watched. The dashboard shows an
**⏳ Expiring materials** card with what has already expired (red) and what runs out soon (amber).
Change how far ahead it warns in **Settings → Expiry warning** (7 to 90 days).

It works even if you rename the section or the field, as long as the field is a date whose name
mentions “expiry” (or “use by”).

## 🖼 List of figures and tables

Menu → **Figures and tables** (or the **🖼️ Figures** button in Thesis writing).

In each chapter, type one figure per line in the **Figures** box and one table per line in the
**Tables** box. The app numbers them by chapter — Figure 3.1, Figure 3.2, Figure 4.1 — and ignores any
numbering you typed yourself, so the list stays right when you move things around. **📋 Copy** or
**💾 Save as text** gives you the finished list, and the whole-thesis PDF includes both lists.

## 📝 Thesis builder (Word)

Menu → **Thesis builder (Word)**. Turns your chapters into one **.docx** that Word, Pages, LibreOffice and
Google Docs all open — real text you can keep editing, not a picture of a document.

In a chapter’s **Draft** box you write normally, and use these five marks where you want the app to fill
something in:

| You write | You get |
| --- | --- |
| `[[cite: okafor gellan]]` | The matching reference, written the way your style does it (`[1]`, `(Okafor, 2023)`, `(Okafor 2023)`), and that reference added to the list at the end. |
| `[[fig: 1]]` or `[[fig: viscosity]]` | “Figure 3.1”, and the figure itself placed just after that paragraph. |
| `[[tab: composition]]` | The same for a table. |
| `# A heading` | A heading inside the chapter (`##` goes one level deeper). |
| `- a point`, `1. a point`, `**bold**`, `*italic*` | A bullet, a numbered point, bold, italic. |

The builder page lists every figure and table you have typed in your chapters and lets you choose, for each
one, a **picture from anywhere in the app** or **real recorded data** — a release series, a batch
composition, a design layout — which goes in as a proper Word table with its mean and SD columns worked
out. You choose the citation style, the font (**Tinos** by default, which is the same shape as Times New
Roman), the text size, the line spacing, and whether the lists of figures and tables go at the front.

Anything the app cannot match — a citation with no reference, a figure number that is not there, a figure
with no picture chosen — is listed in plain words before you make the file, and left visible in the
document as `[?your words]` rather than quietly dropped.

The font is **named** in the file, not packed into it. A computer without Tinos shows Times New Roman
instead, and because the two have the same letter widths every line still breaks in the same place.

## 🔬 Compare photos side by side

Menu → **Compare photos**. A photograph on its own proves very little: a gel that looks twice the size may
only have been held closer to the camera. So:

1. Tick the photos you want to compare. They are listed **oldest first**, so a time course comes out in
   order.
2. For each one, press **Set the scale**, click the two ends of something whose size you know — a ruler
   mark, the width of the vial, the bar on a micrograph — and type how long it really is (mm, cm or µm).
3. Press **Make the comparison picture**.

Every photo is then drawn at the same number of pixels per millimetre, so the sizes can honestly be
compared, with **one scale bar** that means the same in all of them. Until every chosen photo has been
calibrated the app refuses to pretend: it draws them the same height and writes “Not to scale” across the
bottom. Save the result as a PNG, add it to a chapter, and the thesis builder will number it as a figure.

## ✍️ Methods section written from what you did

Open any procedure → **Write the Methods draft**.

It takes the steps as you wrote them — instructions to yourself — and turns them into the past tense the
way a thesis says them: “Disperse the gellan gum in water at 90 °C” becomes “The gellan gum was dispersed
in water at 90 °C.” Around that it gathers the materials and equipment named in the steps, the equipment it
recognises by name, how many samples readings were written for, and **everything you recorded as done
differently**, with the reason.

It only rewrites a line it is sure of — one instruction, one thing acted on. A line holding two
instructions is turned around in both halves (“The dispersion was cooled to 40 °C and the sumatriptan
succinate was added”); a line with a list, a colon or a phrase it would get wrong is left **word for word** as you
wrote it, and the draft tells you how many lines that was, so you know what still needs turning around by
hand.

Nothing is invented: every sentence is your own writing rearranged. The draft comes with a short list of
what it could not say — steps with no amounts or settings, steps not ticked off, departures marked as
affecting the result — and you can copy it or drop it straight into the end of a chapter, where the thesis
builder will pick it up.

## 🧮 Calculators

Menu → **Calculators**. Nothing is saved; type and read the answer.

- **Dilution** (C1 × V1 = C2 × V2): fill any three boxes to get the fourth, plus how much stock and
  diluent to measure out.
- **Percentage strength:** grams needed for a % w/w or % w/v batch, the percentage a weighed mass
  represents, conversions between % w/v, mg/mL and µg/mL, and grams for a molar solution.
- **Buffers and media:** simulated nasal fluid pH 6.4, PBS pH 7.4, phosphate buffer pH 6.4, acetate
  buffer pH 4.6 and 0.1 N HCl, scaled to the volume you want.
- **Drug content:** concentration from a calibration curve (y = m·x + c) and content as a percentage
  of the label amount.
- **Flux and permeability:** steady-state flux (J) and permeability coefficient (Kp).

They are grouped into three tabs.

**🧮 Making up solutions** — dilution, the dilution planner, percentage strength, buffers, and unit
conversions:

- **Dilution plan for a set of standards:** give the stock and the concentrations you want, and it
  tells you what to pipette for each one, either from the stock each time or down the series, and
  warns you when a step needs under 50 µL.
- **Unit conversions:** % w/v ↔ mg/mL, mg/mL ↔ µg/mL, cP ↔ mPa·s, Pa·s ↔ cP, g-weight ↔ N, N ↔ dyne,
  mmHg ↔ Pa, mJ ↔ erg, kJ/mol ↔ kcal/mol, mN/m ↔ dyne/cm, and **µg/mL ↔ µM** once you give the
  molecular weight.

**👃 Nasal in situ gel** — the ones this thesis needs:

- **Isotonicity:** list what is in the formulation with its % w/v and sodium chloride equivalent (E),
  and it tells you how much sodium chloride to add, or says the solution is already hypertonic. If
  you do not know an E value you can work it out from the molecular weight and the Liso value
  (E = 17 × Liso ÷ MW) or from the freezing point of a 1 % solution. There is also the
  freezing-point method itself, and an **osmolarity** table in mOsm/L with a note on what nasal
  mucosa tolerates.
- **Dose per actuation:** concentration × the volume the pump delivers gives the dose in one spray,
  how many sprays a dose needs, how many doses the bottle holds after priming, whether the volume
  per nostril is above the roughly 150 µL a nostril holds, and the concentration that would give a
  whole number of sprays.
- **Mucoadhesive force:** the detachment weight in grams becomes a force in newtons, a stress in kPa
  and N/cm², and a work of adhesion in mJ when you give the travel.
- **Entrapment efficiency and drug loading:** from the free drug in the supernatant or from the
  pellet, with the production yield.

**⚗️ Release and permeation:**

- **Drug content** from a calibration curve.
- **Absorbance to cumulative release:** paste the times and absorbances, give the calibration slope,
  the vessel and sample volumes and the dose, and it puts back the drug carried away in every sample
  — the correction a release study needs when the medium is replaced each time — and gives you the
  cumulative % table.
- **Diffusion cell:** the open area from the bore diameter, then steady-state flux, lag time,
  permeability coefficient, apparent diffusion coefficient and the enhancement ratio against a
  control, taken from the straight part of the plot.

## ✍️ Automatic correction and spell check

Everything you type in a text box is tidied when you leave it: common English and pharmaceutics mistypings
(“viscocity”, “poloxomer”, “recieved”), double spaces, missing capitals at the start of a sentence. Links, file names,
batch codes, numbers, units and abbreviations such as “e.g.” are never touched, and a green line under the box shows
what changed with an **Undo** button.

For a full check, press **🔤 Check spelling** while editing an entry. It uses an English dictionary stored inside the
app (so it works offline) and suggests corrections; **Keep “…”** adds a word to your own list. Switch the automatic
correction off, or add your own corrections (“sumatriptane → sumatriptan”), in **Settings → ✍️ Writing help**.

## 🛠 Change sections and fields yourself (no code)

Menu → **Add / edit sections** (or the **✏️ Fields** button inside a section):

- **Add field:** choose a name and a kind (text, number, replicate measurements with mean ± SD, date, choice
  list, tags, yes/no, link, photos, files). Numbers can have a unit and can be shown on the dashboard
  as a key result.
- Rename, reorder (↑ ↓) or remove (🗑) fields. Then press **Save changes**.
- **+ Add a new section** creates a section of your own. Deleting a section can be undone.

## 📆 Today — what is due

Menu → **Today** (and the same line appears at the top of the dashboard).

One screen for the morning. Nothing on it is a separate to-do list: everything
shown is already written somewhere in the app, gathered and put in order.

- **Time points that are due** — the pull dates of a stability study, the sampling times of a
  release run, an overnight check (see the next section).
- **Tasks and meetings** from *Meetings & tasks* that are late, due today or due this week.
- **Reagents** that have expired or are about to.
- **Timers** still running, and timers that have gone off.

They are grouped as **Late**, **Within the hour**, **Today** and **This week**. A time point can be
ticked off straight from here, and ticking it here ticks it off in the study itself.

## 🧪 Plan of time points

A new kind of field, so the app knows when a sample is due. Add it to a section in
**Add / edit sections** → the section → **+ Add field** → *Plan of time points*. The **Stability**
ready-made section already has one.

Press **📅 Make a whole plan at once**, choose a ready-made set, give it a starting date and the
whole plan appears:

| Plan | Time points |
|---|---|
| In vitro release / diffusion run | 5, 10, 15, 30, 45, 60, 90, 120, 180, 240 min |
| Short release run | 5, 10, 15, 30, 45, 60, 90, 120 min |
| ICH long-term stability | 0, 3, 6, 9, 12 months |
| ICH accelerated stability | 0, 1, 2, 3, 6 months |
| Short-term stability | 0, 1, 2, 4 weeks |
| Overnight, then the next morning | 1, 12, 24 h |
| Once a day for a week | days 1–7 |
| My own time points… | whatever you type: `0, 1, 2, 4, 8, 24` |

Months are counted by the calendar, not as 30 days, so a 3-month pull from 14 March falls on
14 June. Each point gets a sensible name (*“F3 — Pull the 3-month sample”*), its own date, a tick
box and a space for a note. Dates you can change one by one afterwards.

## ⚠️ “I did this differently”

Under every step of every procedure there is now a button: **⚠️ I did this differently**.

It asks four short questions — what you actually did, why, which sample, and whether you think it
changed the result — and keeps the answer **with that step**. From then on:

- it is shown under the step, in amber, or in red when you said it does affect the result;
- the **search** finds it, so months later the reason an odd reading happened is still there;
- it can point at the **entry it produced**, so the reading and its explanation stay joined;
- it is **printed in the report** twice: under its own step, and in one table of everything that
  was done differently, near the end of the whole-thesis PDF (tick box on the Export page).

This is the part of a thesis that is usually lost. A reading that disagrees with the rest is not a
problem if you can say *why*; it is a problem if you cannot.

## ⏱ Timers

Menu → **Timers**, or the **⏱ Timer** button on any step of a procedure.

- **As many at once as the bench needs.** Each shows what it is for.
- **They survive the phone locking.** A timer is kept as the clock time it ends at, not as a number
  counted down by the screen — so it is still right after the phone has been in a pocket for an
  hour, after the app has been closed, and after the browser has thrown the page out of memory.
- Started from a step, it offers the lengths the step itself mentions (*“stir for 30 min”* gives a
  **30 min** button), and it remembers which step it came from.
- **Pause**, **+1 min**, **+5 min**, **↻ Again** for the next replicate.
- When one finishes the app beeps, buzzes, flashes the bar at the bottom, and — if you allow it —
  shows the phone's own notification. Nothing is sent anywhere; it is your device telling you.
- **Privacy:** only the *end times* are written outside the encrypted store, never the names. So
  the lock screen can say *“⏱ 2 timers finished — unlock to see which”* without saying what the
  experiment was.

On an iPhone, notifications work only after the app has been added to the Home Screen, and a phone
that has been asleep for a long time may show them when you next open the app rather than at the
exact second.

## 🧤 Bench mode

The **🧤** button at the top of every screen, or **Settings → 🧤 Bench mode**.

For working at a fume hood with gloves on:

- **Everything grows** — buttons and boxes at least 48 px tall, bigger text, bigger tick boxes.
- **Stronger colours**, because soft greys disappear under strip lighting and behind a sash.
- **The screen is kept awake** while it is on (where the browser allows it).
- **🔢 Keypad** under every number and every replicate box: twelve big keys, so a number can be
  typed with a gloved finger instead of a phone keyboard. What you type goes through the normal
  field, with its unit, its checks and its mean ± SD.
- **🎤 Voice note** on every *files* field: speak an observation instead of typing it. The recording
  is encrypted and kept on the device like any other file; nothing is sent anywhere and nothing is
  transcribed.
- A blue strip across the top says it is on, so it is never on by accident.

There is one setting worth reading: **“While bench mode is on, do not lock the app by itself.”** It
is off unless you turn it on. It is convenient with wet gloves and **less safe** — anyone who picks
up the device while bench mode is on can read everything. The app still locks when you press 🔒.

## ✅ Checked against the source

Menu → **Checked against the source**, and a card on every reference and every procedure.

A reference typed off a reading list, or a method copied out of a review, is a **draft** until
somebody has sat down with the paper itself. Most of what goes wrong in a bibliography goes wrong
right there: a year off by one, a volume from the wrong issue, a method quoted at second hand from a
review that quoted it wrong.

So each reference and each procedure carries one of three states:

- **○ Draft** — nobody has confirmed it against the paper.
- **✓ Verified** — you ticked, one by one, that you checked it.
- **! Changed since it was verified** — it was checked, and has been edited since. What was checked
  is no longer what is there, so it goes back in the queue.

To mark one, press **Mark as verified** and tick every box. The button does nothing until all of
them are ticked — the app cannot know whether you opened the paper, so this is you saying you did.
For a reference the four are: you opened the paper itself and not an abstract; the authors, year,
title, journal, volume, issue and pages match exactly; the DOI opens that same paper; and what you
wrote that it says is what it says, on the page you noted. For a procedure they are about the
source of each step, the numbers and their units, having worked through it at the bench, and the
gaps somebody else would fall into.

The **Checked against the source** screen lists what is still outstanding, worst first (edited-since
before never-checked), with a progress bar. Everything on it is printed in the whole-thesis report,
so the list of what still rests on memory is in front of you rather than in your head.

## ⚠️ “DRAFT — not validated by supervisor”

Every written procedure carries a badge at the top, and it starts loud and red:

> ⚠️ **DRAFT — not validated by supervisor.** Nobody has checked this yet. Do not follow it at the
> bench, and do not quote it in your thesis, until your supervisor has been through it.

A procedure that looks finished is a procedure somebody will follow, so the app says plainly that
nobody has looked at it yet. There are two ways the badge changes, and the app never pretends they
are the same thing:

- **✅ Reviewed by \<name\>** — you pressed **Record a supervisor review…**, typed who went through
  it with you and on what day, and added a note if you wanted. This is **your own record**. Nobody
  else can check it, and the badge says so. It is still worth having: a dated record of who approved
  what is exactly what a thesis committee asks for.
- **🔏 Validated by \<name\>** — your supervisor signed it with their own key, offline (see
  *Supervisor sign-off* above). The app has checked the signature itself.

**Edit the procedure afterwards and it drops back to a draft**, in both cases, saying so: *“…but it
has been edited since, so the signature no longer covers what is written.”* What was approved is no
longer what is written, so it would be dishonest to keep the badge.

The badge is printed **above every procedure in every PDF report**, in red while it is a draft and
in green once somebody has validated it, so an examiner reading the report sees the same thing you
see on the screen.

## 📐 A worked example beside every calculator

Under each calculator there is a grey box: **📐 Worked example**. Open it and you get the same sum
done by hand — what went in, the arithmetic line by line, the answer, the units followed through to
the end, and the textbook the method comes from.

There is one for tonicity with mannitol, osmolarity, E values from Liso, buffers, dilution, per cent
to mg/mL, the dose per spray, shot weight uniformity, and flux and Papp from a Franz cell.

Two things make these worth more than an example printed in a manual:

1. **The numbers are run through the real calculator every time the app is built.** If the code
   ever stopped agreeing with the worked example, the build would fail and the app would not ship.
2. **Each one ends with a unit check** — `(µg·cm⁻²·h⁻¹) ÷ (µg·mL⁻¹) = mL·cm⁻²·h⁻¹`, and mL is cm³,
   so that is cm/h ✔ — because a wrong answer in pharmaceutics is usually a unit that was never
   followed through, not arithmetic that went wrong.

Each one also carries a **Watch out** line: the calculated osmolarity is not a measured osmolality,
the E value from Liso is an estimate, gellan clumps if you do not sprinkle it onto hot water.

## 🧾 What every statistic now says about itself

Under every answer on the statistics bench there is a line like:

> **Test:** Two-sample t-test (Welch) · **n = 12 in all: Group 1 6, Group 2 6**

and, when you open **🧾 Assumptions checked, and what worked this out**:

- ✅ **The readings follow a normal distribution** — checked, and it holds. Checked with the
  Anderson-Darling test and not rejected (Group 1: A² = 0.2731, p = 0.573; …).
- ℹ️ **The groups scatter by about the same amount** — cannot be checked from the numbers. Welch’s
  t-test does not need this, which is why it was used.
- ℹ️ **The readings are independent of each other** — cannot be checked from the numbers. Nothing in
  the numbers can show this. It holds only if each reading came from a separately prepared and
  separately measured sample: three readings from one vial are not three independent results.
- ✅ **No single reading is driving the answer** — Grubbs’ test found no outlier in 2 groups.
- **Worked out by:** Thesis Lab 1.x.x, calculated on the device (no external statistics package).

The checks are **really run**, on your numbers, every time. Where an assumption cannot be tested the
app says so rather than ticking it, and where there are too few readings to test it, it says that
too. If an assumption comes out doubtful, a warning appears above the fold: *“⚠️ One assumption of
this test is doubtful… Open the list below before quoting the p-value.”*

The same block is printed under the analysis of variance in the PDF, and the app version is on the
cover of every report, so a result in your thesis can always be traced back to the version that
produced it.

## 🔁 Checked in another program (R, Minitab…)

Menu → **Checked in another program**, and a **Cross-check** button under every statistic.

Every number in a thesis that came out of a program should have come out of two. This app works its
statistics out with its own arithmetic; R and Minitab work them out with theirs. If the two agree to
the fourth figure, the number is almost certainly right. If they disagree, one of them is wrong and
it matters which.

1. Work the statistic out as usual — a t-test, an ANOVA, a calibration curve, f1/f2, a shelf life,
   an Arrhenius fit, a release-kinetics model, a design-of-experiments ANOVA.
2. Press **🔁 Cross-check** under the answer and choose R or Minitab.
3. For R you get a block of code: your very numbers as vectors, then the same test with the same
   assumptions (`var.equal = FALSE` when the app used Welch, the same model formula for a design).
   For Minitab you get the columns to paste and the menu path to click. **Copy** it, or save it as a
   file. Nothing is sent anywhere — you carry the text across yourself.
4. Press **✚ Keep this to compare**. The data and the app's own answer are saved as they stand.
5. Run it in the other program, come back, and type what it printed beside what the app printed.

The app then says, number by number, **✓ agrees** or **⚠ off by x %**, against a tolerance you set
(1 % by default, which forgives the rounding both programs do). One thing no tolerance excuses: if
the app says p < 0.05 and the other program says p > 0.05, it is reported as **a different
conclusion** in red, with a note telling you not to report either until you know which is right.

Each check also writes the sentence for your Methods section — *"…was calculated in this notebook
and repeated independently in R (4.4.1) on 2026-06-01; all 6 reported quantities agreed to within
1 %"* — and the whole comparison table goes into the thesis report.

## ✍️ Supervisor sign-off (no internet)

Menu → **Supervisor sign-off**, and a card on every procedure and batch.

A signature your supervisor makes on their own device and you carry across on a file. Nothing goes
over the internet, and nothing can be signed in your supervisor's name except by their own copy of
this app.

**Your supervisor, once:** they open the app, go to **✍️ I am the supervisor**, type their name and
press **Make my signing key**. The secret half never leaves that device and is never shown on the
screen. They read you the **fingerprint** — eight groups like `A3F2 91BC 7D04 5E66` — out loud, not
by message.

**Each time:**

1. You open the procedure or batch and press **Send for sign-off**. A readable file is saved, holding
   the whole entry in plain words plus a fingerprint of exactly that text.
2. You give them the file — email, a message, a USB stick, whatever suits.
3. They open it under **I am the supervisor**, read it on screen, add a comment if they want, and
   press **✓ Approve and sign** or **✎ Ask for changes and sign**. A small signed file is saved.
4. They send it back. You press **Record the reply** on the same entry.

The app checks the signature itself. If anyone changed a word of that file after it was signed —
the comment, the decision, the name on it, which entry it is about — it is **refused** and nothing is
recorded. If the key is one you have not trusted before, the app shows you its fingerprint and asks
you to confirm it before accepting anything from it.

Because the signature covers a fingerprint of the text, **editing the procedure afterwards shows the
approval as lapsed**: what was approved is not what is there now. A supervisor's approval should
mean a particular text, not a moving one. Every signature on file is kept, the newest decides, and
the whole list is printed in the thesis report.

## 🔒 The internet is off, and the chat is not even there

Everything in Thesis Lab happens on your device. There is exactly one part that
*could* send anything anywhere — the supervisor conversation — and it is now
hidden until you ask for it: no menu entry, nothing loaded, nothing connected.
Open it by its address and you get a page explaining what it is, where the
messages would travel, and what would *not* travel (your measurements,
photographs and calculations, ever).

To turn it on: **Settings → ⚙️ Advanced → Show advanced settings → Switch it on.**
The warning beside the switch is the plain truth: with it on, your messages can
travel through public relay servers so they arrive on your supervisor's device.
The messages are sealed end to end — the relays carry envelopes they cannot
open — but they do see that a device is connected, roughly when, and from which
network. Switching it on only makes the feature visible; nothing is sent until
you also create or join a link inside it, which asks you again.

The switch is remembered **on this device only**. It is stored outside the
backup, so restoring your notebook onto a new phone does not quietly switch the
internet on there. There is a test for exactly that.

If all you need is your supervisor's approval, you do not need any of this:
**Supervisor sign-off** and the **encrypted message file** both work with no
internet at all.

### How this was checked

`npm run test:privacy` runs the app with every request to anywhere but its own
address refused, and writes down every request and every live connection. Then
it uses the app properly — an entry with a photograph, fourteen more screens, a
PDF report — and checks the list. The last run: **38 requests, every one of them
to the app's own address; nothing refused; no live connection opened.** It then
switches the conversation on and confirms that still nothing is sent until a
link is made.

## ✉️ Writing to your supervisor with no internet at all

Menu → **Supervisor** → **✉️ no internet**.

The other way to reach your supervisor: a small locked file you send yourself.

1. The card shows a **code** in four groups, like `k3mq-7prs-wd2n-bhxe`. Both of you use the same one.
   Press **🎲 New code** to change it.
2. Press **📤 Save a message file**. Choose *only what has not gone out yet* or *everything I have
   written*. Your supervisor's own words are never put in the file — only yours. Pictures, files and
   voice notes travel with the message.
3. Send the file however you like: email, AirDrop, WhatsApp, a memory stick. **Send the code a
   different way** — say it on the phone, or write it on paper. Anyone who has both can read the
   messages.
4. Your supervisor opens their copy of the app, presses **📥 Open one I was sent**, types the code
   and picks the file. The messages appear in their conversation, pictures and all.

The file is an ordinary `.json`, so no phone or mail server refuses it. From the outside it holds
nothing but the locked bytes: not your name, not the date of the conversation, not a single word of
it. The code is stretched 2 000 000 rounds before it becomes a key, so guessing it is slow. Opening the
same file twice is safe — nothing is doubled.

## 🙈 Hiding the screen, and the panic button

Menu → **Settings** → **🕶️ Privacy on screen**.

**Hide the screen while the app is in the background** (on from the start). When you switch to
another app, the page is covered and blurred. The small picture your phone keeps for the app
switcher then shows nothing that can be read — handy on a shared bench or a crowded train.

**Show the panic button** (off unless you ask for it). A red 🛑 button in the bottom left of every
screen. One press locks the app at once *and* leaves the dashboard showing behind the lock screen,
so nobody reading over your shoulder sees which page you were on. On a keyboard, **two presses of
Escape** close together do the same; one press does nothing.

**Lock the moment I leave the app** (Settings → 🔒 Security, off unless you ask for it). The
strictest setting: the passcode is asked for again as soon as you switch to another app, instead of
after the minutes you chose.

## 🔗 The record of changes

Menu → **Changes & undo**, under the undo button.

Beside the ordinary undo history, the app keeps a second record that is never pruned and never
rewritten: every write is a link carrying the fingerprint of the link before it. Change a link, or
take one out of the middle, and every link after it stops matching.

The card says **✓ The chain holds — every change links to the one before it. Nothing has been
altered or removed**, or names the first link that is wrong and what sort of wrong it is. Under it
is a plain list of how many changes each section has had and when it was last touched, and on a
record with a problem a one-line warning appears on the record itself.

It is ordinary good practice, not a regulated audit trail, and it is honest about one limit: it can
prove that nothing in the middle was altered, not that nothing was ever written at the very end.
The chain travels inside the encrypted backup and is printed in the thesis report.

## 📊 Import measurements from an instrument

Menu → **Import measurements** (or the **📊 Import** button at the top of any section).

Instead of typing a dissolution run or an HPLC sequence by hand, give the app the file the machine
produced, or simply copy the cells out of Excel and paste them.

1. **Choose where it goes** — the section (for example *In vitro release*) and the instrument
   (HPLC, dissolution, rheometer, texture analyser, plate reader, pH meter, or *Other*).
2. **Give it the numbers** — **Open a file** (`.csv`, `.tsv` or `.txt`), or paste straight into the
   box. Excel files (`.xlsx`) are not read directly: in Excel use *Save As → CSV*, or select the
   cells and paste them, which is usually quicker.
3. **Check the columns.** The app skips the machine's heading lines, finds the real header row and
   suggests what each column is: the sample name, the time axis, a reading, or *Ignore*. Change any
   of them from the drop-down.
4. **Look at the preview** before anything is saved: the entries that will be created, the values
   in them, any cell it could not read, and a tick box per entry so you can leave one out. Then
   press **Save**.

Points worth knowing:

- **The mapping is remembered per instrument and per section.** The second file from the same
  machine lands by itself; a small banner says it was remembered, and **Forget it and guess again**
  clears it.
- **Awkward files are read properly:** decimal commas (`6,42`), thousands separators, units written
  beside the number (`6.42 pH`), clock times (`00:30` becomes 30 min), and preamble lines above the
  table.
- **Empty is empty.** `n.d.`, `n/a`, `<LOQ`, `BQL`, `—` and `###` are kept as *missing*, never
  turned into zero.
- **One paste can become several entries.** Rows are grouped by the sample-name column, so a
  sequence with F1, F2 and F3 in it creates three entries.
- **Where the numbers came from is kept.** Each imported entry shows a line such as
  *“Imported from release-run-3.csv (dissolution), 21 Dec 2026, 36 rows”*, on screen and in the PDF
  report.
- If an entry with that name already exists you can choose to add the readings to it instead of
  making a second one.

## ⚠️ Checks while you type

Numbers are checked as they are entered — in the normal editor and in the import preview. Nothing is
ever blocked; the app only puts a short line under the box:

- **Against your own acceptance criteria.** If the Quality by Design section says pH must be
  4.5–6.5, a pH of 7.1 is flagged as outside what you asked for.
- **Against what is physically possible or usual.** A pH of 64 cannot be real; a pH of 9.2 is
  possible but unusual for a nasal gel, so it gets a quieter note. The same for gelation
  temperature and time, percentages, osmolality, viscosity, droplet size, spray angle, zeta
  potential, mucoadhesion, volumes, masses, concentrations and times.
- **Against your last five entries.** A value ten times larger or a tenth the size of the recent
  ones is almost always a decimal point in the wrong place, and it says so in those words. Values
  far outside the recent spread get a milder note.

## ⌨️ Quick entry for long studies

Time-course tables (release profiles, rheology sweeps) now behave like a spreadsheet:

- **Enter** moves down the column, **Shift+Enter** up, **↑ ↓** move between rows, **← →** move
  between columns when the cursor is at the edge of the box.
- **Enter on the last row makes a new one** and fills in the next time point by itself, continuing
  the spacing you have been using (5, 10, 15 → 20).
- **Paste a block of cells** copied from Excel and the whole block lands at once — extra rows and
  extra replicate columns are created as needed, and a pasted header row is dropped.
- **+ 5 rows** adds five empty rows. The mean ± SD updates as you go.

## 💾 Backups: please do this every week

Menu → **Backup**:

1. Tap **1. Prepare backup**.
2. Tap **2. Save backup file**. On a phone the Share sheet opens. Choose **Save to Files** (iPhone) or
   Google Drive / Files (Android), or email it to yourself. On a laptop the file is downloaded.

The file (`thesis-lab-backup-DATE.tlbackup`) contains **everything**, encrypted with your current
passcode. Keep it somewhere outside the device. The app reminds you when your last backup is older than 7 days
(you can change this in Settings).

> Why it matters: phones (especially iPhones) can delete website data that has not been used for weeks,
> and a lost or broken phone takes its data with it. The backup file is your only copy elsewhere.

### How safe your data is (the card at the top)

The dashboard and the Backup page both show one line that tells you where you stand:

| What it says | What it means |
| --- | --- |
| **Protected** | The browser has been asked to keep this app’s data and agreed, and your last backup is recent. |
| **Storage not pinned** | Your backups are fine, but the browser has not promised to keep the on-device copy. Adding the app to the Home Screen usually fixes it. |
| **At risk, back up now** | There is work here that exists nowhere else, or the last backup is older than your reminder setting. |

The app asks the browser for permanent storage by itself (`navigator.storage.persist()`); it also shows how
much space is in use.

### Backups kept on this device

Every backup you make — by hand or automatically — is also kept inside the app, with its date. The last
five are kept (change the number in the Backup page), plus one from each of the last few days, so a mistake
made on Tuesday can still be undone on Friday. They are already encrypted files, so keeping them adds no risk.

For each one you can:

- **Verify…** — type the passcode and the app decrypts the file and checks it is complete, **without
  changing anything**. It tells you how many entries, sections, photos and files it found, and lists anything
  that looks damaged.
- **Save a copy out** — write it to Files, a cloud drive or a USB stick.
- **Use for restore** — bring it into the restore box below.
- **Delete**.

### Automatic backups to a folder (laptop)

On a laptop (Chrome, Edge, or any browser with the File System Access API) choose a folder once —
Documents, a Dropbox or OneDrive folder, a USB stick — and the app writes an encrypted backup there by
itself: at most once every six hours, and only when something has changed. Nothing goes over the internet;
the file is written straight to that folder. Old automatic files are tidied up, and files that are not ours
are never touched.

On an iPhone the browser is not allowed to write to a folder, so the app instead keeps the copies on the
device and reminds you, prominently, to do the two-tap save.

## 🔀 Putting two devices together (merge restore)

Working on the phone at the bench and on the laptop at home used to be a problem: restoring replaces
everything, so one side’s work was always lost. Now there are two ways to use a backup file:

- **Add what is missing (recommended)** — the app compares the backup with this device, entry by entry,
  and shows four plain piles: *new in the backup*, *only on this device*, *different on both*, *identical*.
  Entries that are only in the backup are added. Entries that are only here are left alone. **Nothing is
  ever deleted**, and the passcode of this device does not change.
- **Replace everything** — the old behaviour, for a new or emptied device.

Where an entry differs on both sides, you see the fields side by side (“on this device” vs “in the
backup”) and choose, one by one. The newer one is chosen for you, and there are *Keep all of mine* and
*Take all from the backup* buttons. The whole merge goes into **Changes & undo**, so it can be undone.

## 🔁 Move data to another device (or restore)

On the **new** device, open the app:

- **Not set up yet:** tap **📂 Restore from backup file** on the welcome screen, choose the file and
  enter the passcode that was used when the backup was made.
- **Already set up:** Menu → **Backup** → **Choose backup file…**, then choose **Add what is missing**
  (merge, nothing is deleted) or **Replace everything…**.

⚠️ *Replace everything* wipes all data on that device. Afterwards that device uses the backup’s passcode.
*Add what is missing* deletes nothing and leaves the passcode alone — see
[Putting two devices together](#-putting-two-devices-together-merge-restore) above.

## 📄 PDF reports

Menu → **Export PDF** (or **📄 PDF** on any entry). Choose one entry, one section or the whole
thesis, then **1. Create PDF** → **2. Save / share PDF**. Reports contain tables, photos and bar charts
with SD error bars (for number fields marked “Show on dashboard”). The whole-thesis report also has a
progress table, a contents list, the numbered lists of figures and tables, and a reference list in the
style you choose.

**Sharing with my supervisor:** send a PDF. (A backup file would only open with *my* passcode.)

## 📤 Getting your data out, in formats that outlive this app

Backup → **Export everything (unencrypted)** writes a single ZIP folder
holding, for every section, one `entries.csv` (one row per entry, one column
per field, opens in Excel, Numbers, LibreOffice, `read.csv` in R or
`pandas.read_csv` in Python), one `entries.json` with the raw values and
nothing rounded or flattened, and one `fields.json` saying what each field id
means. Every photograph and attachment goes into a `files/` folder with an
`index.csv` saying which entry each one belongs to, the PDF report goes into
`reports/`, and a `README.txt` at the top explains the whole layout.

**That file has no passcode on it.** The app says so twice, asks for your
passcode again before it will build one, and afterwards shows you the counts
(sections, entries, photographs, reports) so you can check them against what
the app is showing. Keep it off shared computers, and use the encrypted backup,
not this, for moving your notebook between your own devices.

## 🛟 Keeping your work safe

A small bar sits at the top of every screen and tells you how long it has been
since your last backup. It is quiet for the first three days, turns **amber**
after three, and turns **red** after seven — and after seven it also announces
itself to a screen reader, so it is hard to miss. **Back up now** on that bar
saves an encrypted backup in one tap: on a phone it opens the usual share
sheet, so you can put it in Files, iCloud Drive, Google Drive, or email it to
yourself; on a laptop it downloads. The bar stays silent while the notebook is
empty, because then there is nothing to lose.

The app also asks your browser, the first time you open it, to promise not to
delete your data when it is tidying up space. Settings → **Storage on this
device** shows the answer in plain words, warns you clearly if the browser said
no, and lets you ask again (installing the app to the Home Screen usually turns
a no into a yes). That promise is a second line of defence, never the first
one: the backup file is the first one.

Two things can rewrite everything stored on the device at once — moving an
older notebook up to the current passcode strength, and any future change to
the shape of the database. Before either happens, the app now makes a full
encrypted backup, **opens it again to prove it works**, counts the entries in
it against the entries on the device, and only then goes ahead. If the copy
cannot be made or cannot be opened, nothing is changed at all and it tries
again next time. These safety copies are kept on the device and are never
cleared away by the usual rolling clear-out.

Finally, every time you unlock, the app looks itself over: it checks that every
stored row could be read, that every entry is shaped like an entry, and that
every photograph an entry points at is still there. If anything is wrong it
says so at the top of the screen in plain language, tells you nothing has been
deleted, and tells you what to do. If a row cannot be read, the app also stops
its usual tidy-up of unused photographs that time round, so the photographs
belonging to a damaged entry survive until you have restored a backup. When
everything is fine it says nothing at all, and Settings shows the result.

## 👓 Reading the screen

The app is built to be read, not squinted at.

- **Text size.** Menu → **Settings** → **Text size**. The slider goes up to the largest size a phone
  usually offers. Every screen has been checked at 320 pixels wide (an iPhone SE held upright) at
  both the normal and the largest size, and nothing runs off the side.
- **Colours.** Every colour pair the app puts on screen — writing on a card, writing on a chip, the
  white letters on a blue button, the edge of a box you type in — meets the contrast the Web Content
  Accessibility Guidelines ask for (4.5:1 for ordinary writing, 3:1 for the edges of controls). A
  test checks the stylesheet itself, so a colour that would be hard to read cannot slip back in.
- **Dark mode.** Settings → **Theme**. The same checks are run on the dark colours.
- **Spoken out loud.** Every button, link and box you can type in has a name a screen reader
  (VoiceOver on iPhone, TalkBack on Android) can say. Pictures that are only decoration are marked
  so that a screen reader skips them instead of reading out a file name.

## 📚 When the notebook gets big

A whole PhD is thousands of entries. The app is tested with **3,000**:

- A section lists **100 entries at a time**, with **Show 100 more** and **Show all** underneath, and
  a line saying what you are looking at (“100 of 3,000 drawn, 3,000 in all”). Filtering or
  re-sorting starts again at the top.
- **Search** (🔍 in the menu) lists the first 200 matches and then asks you for another word.
- Opening a section of 3,000 entries takes about a tenth of a second on a laptop; typing in the
  filter box answers in about a third of a second. The passcode step itself (2,000,000 rounds) takes
  about a third of a second on a laptop — on a phone, expect a second or so.

## 📷 Photographs: how much room they take, and how fast

A picture from a modern phone is about **3 MB**. The app makes a smaller one before storing it
(1600 pixels on the long side), which comes out around **200 KB** — about **fifteen times
smaller**, and still clear enough to read a label or judge a gel. Beside each one it keeps a
**tiny copy of about 7 KB**, and that tiny copy is what lists and entries draw, so looking through
a notebook full of photographs never pulls whole pictures into memory. Tapping a photograph opens
the full-size one, and only then is it loaded.

If a photograph must be kept exactly as the camera took it, turn on **Settings → 📷 Photographs
→ Also keep the untouched picture from the camera**. It costs roughly ten times more space per
photograph, so it is off until you ask for it. Untouched pictures travel in backups, and come out
in the plain-formats folder as `name-original.jpg` beside the stored one.

### Measured with a notebook of 10,000 entries and 500 photographs

Everything below was measured through the real app on a phone-sized screen (Chromium, on this
project’s test machine), with a backup file of **155.7 MB** holding 143 MB of photographs:

| What | How long / how much |
| --- | --- |
| Restoring the whole 155.7 MB backup | 2.6 s |
| Unlocking (2,000,000 rounds) and drawing the home screen | 1.7 s |
| Opening the photograph section (10,000 entries in the notebook) | 0.03 s |
| Opening one entry with its photographs | 0.12 s |
| Making a new backup of all of it | 1.0 s |
| Memory the app holds while you work | about 20 MB |
| Extra memory per entry of photographs you look at | about 20 KB |
| Room used on the device | 164 MB |

Two things were fixed by those measurements:

- **A backup of a photo-heavy notebook used to stop dead.** The app kept a second copy of every
  backup inside the device’s own storage, and a 156 MB copy never finished being written. Now a
  backup over **48 MB** is not copied onto the device at all — the app says so plainly and hands
  you the file — and even a small copy is given a time limit, so nothing can hold your backup up
  again.
- **Photographs used to be held twice in memory** while a backup was packed, and again while a
  backup was restored. Each picture is now let go the moment it has been written, and pictures are
  worked through a few at a time rather than all at once.

## 📱 The device check (the one list a machine cannot fill in)

Open **📱 Device check** in the menu. It is a short list of the things that can only be proved by a
person holding the phone, and the app keeps your answers:

1. It installs on this device.
2. It works with no internet at all.
3. The camera button takes a photograph.
4. A voice note records and plays back.
5. A timer still finishes after the screen goes dark.
6. A backup saves and really opens again.
7. The passcode really locks it.
8. A PDF report comes out and opens.
9. A Word file opens in Word.

Each one says what to do, what you should see, and what to try if it does not work. Tap **It
worked** or **It did not work**, and write a line about what happened. Five of them are marked
**important** — those are the ones that would cost you data. **Save this list as a text file**
gives you something to keep with the thesis or send to your supervisor.

The answers describe the device, not your work, so they stay on that device and never travel in a
backup. Do the list once on each phone, tablet or laptop you use.

## 🔄 Updating the app, and which version you are on

New versions are published automatically, but **nothing is ever installed behind your back**. When a
new version has finished downloading, a bar appears on every screen:

> **Update available — restart to use it.** Your notebook is not touched. You will type your
> passcode again. · *What changed?*

The old version keeps running until you tap **Restart now**, or **Later** to put it off. Two things
are worth knowing:

- Restarting reloads the app, so you type your **passcode** again. That is on purpose: the key to
  your data lives only in the phone's memory while the app is open.
- Anything **half-written** is held in memory too, so a restart would lose it. If you are part-way
  through an entry, the bar turns amber and says so, and tapping **Restart now** asks you again
  before it does anything. Save the entry first and the restart costs you nothing.

Your notebook is never touched by an update: it stays on the device, encrypted, exactly as it was.
After an update the app tells you once — *"The app has been updated to version 1.0.0. It was 0.9.0
when you last used it."* — with a button to **🆕 What changed**.

**🆕 What changed** (in the menu, and from Settings → About) shows the version on this device, the
day that copy was built, and a plain-language list of what every version brought. It needs no
internet: the answer to *"which version did I use for that batch?"* is on the device itself. **Save
this list as a text file** keeps a copy with your thesis.

### How this was tested

`npm run test:update` builds the app twice, serves the first build to a real browser, lets it
install itself, then swaps the folder underneath exactly the way a deployment does. It proves, end
to end: the app runs with the network switched off; entries written offline are saved; a new
version waits instead of taking over; a half-written entry is defended; after the restart every
entry is still there word for word; and the new version runs offline too. All 24 of those checks
pass.

## 🔐 Choosing a passcode

The app asks for **at least 10 characters, or 4 ordinary words with spaces
between them**. Four words beat ten characters on both counts: harder to guess
and easier to remember. The **🎲 Suggest a passphrase** button writes you six
words drawn at random — take it, and copy it onto paper before you save.

Under the box is a bar that tries to tell you the truth rather than flatter
you. It does not give points for a capital letter and an exclamation mark: it
looks for the *cheapest* way to describe what you typed, and reports how big a
search that leaves. So "Sumatriptan2026!" is marked **far too easy to guess**,
because a program guessing at a pharmacy student's notebook tries the drug name
and a year in its first second — while six plain words are marked **very hard
to guess**. Words from your own project (sumatriptan, gellan, nasal, gel,
thesis…) are counted as cheap on purpose. If you insist on a weak one, the app
makes you tick a second box saying so.

The number under the bar is "about N for someone with a hundred graphics cards
and your backup file". That is deliberately generous to the attacker: a hundred
cards, each a billion SHA-256 operations a second, against the 2 000 000 rounds
this app puts your passcode through — about 25 000 guesses a second. It is an
estimate, and it does not know your supervisor's name or your birthday. A real
attacker might.

### Why unlocking takes about a second

Every unlock puts your passcode through **2 000 000 rounds** of PBKDF2. That
slowness is the whole point: it costs you one second, once, and it multiplies
the cost of every guess somebody else makes. Measured here, in a phone-sized
browser with the processor slowed six times to stand in for a mid-range phone:

| What | Time |
| --- | --- |
| The key work alone, 2 000 000 rounds | 330–354 ms |
| The same at 600 000 rounds (the old figure) | 99–116 ms |
| Whole unlock, 60 entries, full speed | 821 ms |
| Whole unlock, 60 entries, processor 6× slower | 914 ms |
| Whole unlock, 3 000 entries, full speed | 827 ms |
| Whole unlock, 3 000 entries, processor 6× slower | 1 470 ms |

When the wait goes past 0.4 seconds the app shows a moving bar and says
*"Working out the key…"*, so it never looks as though it has frozen. That was
measured too: on the 3 000-entry notebook the message appeared 484 ms in.

One honest caveat: the processor throttle does **not** slow the key work, which
runs in the browser's own compiled code. A real mid-range phone would be slower
on that part than the figures above. Only a real phone can settle it — which is
one of the things on your own testing list.

## 🔑 The paper recovery key

On the first run the app puts a red bar across the top asking you to make one,
and it comes back every day until you do. A recovery key is a long code you
write on paper; it opens this device, and any backup made after you create it,
without the passcode. Once the key exists the bar changes to ask you to print
the sheet and put it somewhere safe, and only goes for good when you tick
**"I printed it and stored it"**.

## 🙈 Forgot the passcode?

Without help, it cannot be recovered — that is what keeps the data private. So the app offers a
**recovery key on paper**, and it is worth five minutes.

### Making one

Menu → **Settings** → **Security** → **🔑 Recovery key (on paper)** → *Make a recovery key…* →
type your current passcode. A code of eight groups appears, like
`K4P1-PA94-6R1A-EZQ5-N73Q-9MHH-R519-XTKB`. **Write it on paper.** It is shown once: the app keeps only a
locked copy of your passcode and cannot show the code again. You are asked to type it back, to prove it was
copied correctly.

Then Menu → **🔑 Recovery sheet** → **Print this sheet**: one page explaining the whole thing, with
boxes for the key and a line for where your backups live. Keep it with your thesis papers — not next to the
laptop.

### Using one

- **On this device:** lock screen → *Forgot the passcode?* → type the key → **Unlock with the recovery key**.
- **On a new device, from a backup file:** choose the file, then *Forgot that passcode?* → type the key, and
  the passcode is filled in for you. (This works for backups made *after* you created the key: the backup
  file carries the locked copy with it.)

### What it costs

The data is now as safe as that piece of paper: anyone holding it can open your notebook on a device that has
your data, or from one of your backup files. Keep it somewhere the computer is not. The key itself is 160
random bits, so guessing it is out of the question.

Changing your passcode cancels the recovery key, because it would still hold the old one. Make a new key
afterwards — the Settings card says so too.

**Last resort, with no key:** lock screen → *Forgot the passcode?* → **Erase this device…**, type `ERASE`,
then restore your latest backup (it needs the passcode that was active when that backup was made).

---

## For the technically curious

Built with React, TypeScript, Vite, Dexie (IndexedDB) and a Workbox service worker. The serif font is Tinos
(Apache 2.0) and the spell checker is nspell with dictionary-en (MIT AND BSD); both are bundled, so nothing is
fetched at run time. Encryption uses
the browser’s Web Crypto API: PBKDF2-SHA-256 (2 000 000 rounds) derives an AES-GCM-256 key. Every stored
row, photo and history entry is encrypted separately, and a Content-Security-Policy blocks all network
connections to other sites.

```bash
npm install          # once
npm run dev          # local development server
npm test             # automated tests (statistics, encryption, undo, backup/restore, PDF text)
                     # the statistical results are checked against SciPy, statsmodels and
                     # published tables; the nasal calculators against textbook worked examples
npm run build        # production build in dist/
node scripts/smoke-test.mjs   # click-through test in a headless browser (needs `npx vite preview --port 4173`)
ENGINE=webkit node scripts/smoke-test.mjs      # the same, in Safari’s own engine
npm run test:quality         # small screens, largest text, a long idle, screen-reader names
DEVICE="Pixel 7" npm run test:quality          # the same, on an Android phone profile
npm run test:privacy         # nothing leaves the device: every request logged and off-site ones refused
npm run test:backup          # fill a device, save one backup, throw the device away, restore on a
                             # second one, then compare every section, entry and photograph
BREAK=1 npm run test:backup  # the same, with one entry quietly deleted first: it must FAIL
npm run test:big             # 3,000 entries: lists, filtering, and the passcode timing
node scripts/unlock-time.mjs # how long one unlock really takes, in parts
```

Pushing to `main` runs the tests, builds the app and publishes it to the `gh-pages` branch, which GitHub Pages serves (`.github/workflows/deploy.yml`).

### What was checked in the review

Every module was read line by line and the findings fixed; the ones worth knowing about:

- Your own spelling words and corrections used to sit in the device's unencrypted settings table. They are now
  inside the encrypted vault and travel in backups. Old lists are moved over by themselves.
- Pictures you removed, or picked and never saved, used to stay on the device for ever. They are cleared away
  each time you unlock (anything an undo still needs is kept).
- On the live chat: only parts signed with your shared key are accepted, a message you deleted no longer comes
  back from a relay, notes written before the link existed are never sent, corrections to a sent message reach
  the other side, incoming messages stay off your undo list, and times are shown in each reader's own clock.
- A link typed into a record only becomes clickable when it is a real web, mail or DOI address.
- One picture the PDF cannot take no longer loses the whole report.

### How the live chat works

Both apps work the same secret out of the pairing link (HKDF-SHA-256): a signing key, a message key (AES-GCM-256)
and a random-looking "room" name. A message becomes one JSON payload (text, time, topic and any attachments),
is encrypted, cut into parts of at most 28 KB and published as signed events (kind 4242, tagged with the room name)
to four public Nostr relays at once; the other device subscribes to that room, puts the parts back together,
unlocks them and files them into its own vault. Relays never see the key, the room name is not derivable from
anything public, and the Content-Security-Policy of the built app allows connections to those four relays and to
nothing else. Tests: `npm test` covers the key derivation, signing, sealing, cutting and re-assembly;
`npm run test:chat` drives two real browsers through a real conversation and checks that no readable text goes
out over the wire; `npm run test:reconnect` writes with the internet off and checks the message goes by itself
when it comes back.

### Project structure

```
src/core/       encryption, storage (vault), backup, records, preferences
src/templates/  starting sections, the ready-made template library, and twenty-one written
                experimental procedures (all editable in the app)
src/core/       instruments.ts    the instrument list, the column-mapping guesser and the saved mapping
                importing.ts      turns a mapped table into entries, with provenance
                checking.ts       what is possible, what is usual, and the comparison with your last
                                  five entries
                timers.ts         bench timers kept as the clock time they end at
                deviations.ts     what was done differently, and where it is written
                day.ts            gathers everything that is due into the Today screen
src/calc/       statistics, profiles, calculators, designs, kinetics, regression, optimisation
                table.ts          reads pasted or loaded CSV/TSV: delimiter, header row, decimal
                                  commas, units beside numbers, clock times, missing-value words
                schedule.ts       plans of time points: the ready-made ICH and release sets, calendar
                                  arithmetic, and how urgent each point is from today
                rheology.ts       five flow models chosen by corrected AIC, apparent viscosity,
                                  hysteresis loop area, three-interval structure recovery, the
                                  G'/G'' crossover, the linear viscoelastic limit and sprayability
                risk.ts           the fishbone groups, the 1-to-5 scales with their descriptions,
                                  risk priority numbers before and after control, the ranking and
                                  the checks on what the assessment is still missing
                references.ts     reads RIS, BibTeX, MEDLINE and finished bibliographies; matches
                                  entries by DOI and merges without overwriting what you typed
                distributions.ts  t, F, chi-squared, normal and studentized-range distributions
                anova.ts          analysis of variance, PRESS, VIF, lack of fit, diagnostics
                surface.ts        contour lines (marching squares) and the 3D projection
                tests.ts          t-tests, one-way ANOVA + Tukey, calibration, f1/f2, Grubbs,
                                  normality, correlation, ICH Q1E shelf life, Arrhenius
                nasal.ts          tonicity, spray dosing, entrapment, mucoadhesion, release
                                  correction, diffusion cell, dilution plans, unit conversions
                optimise.ts       Nelder-Mead simplex search, run from several starting points
                pk.ts             non-compartmental analysis, one- and two-compartment fitting
                                  with AIC, flip-flop detection, nose-to-brain targeting
                ivivc.ts          convolution, point-area deconvolution, Wagner-Nelson,
                                  Loo-Riegelman, Level A correlation, prediction error
                physiology.ts     organ volumes, blood flows, tissue composition, acidic
                                  phospholipid content, haematocrit
                pbpk.ts           the whole-body model: partition coefficients by Poulin & Theil
                                  and by Rodgers & Rowland, well-stirred clearance, nasal input,
                                  matrix-exponential solver, sensitivity analysis
src/ui/         layout, theme, shared components, field editors
src/pages/      dashboard, sections, search, backup, export, settings
src/net/        the live supervisor chat: pairing link, relay client, locked message sync
src/export/     PDF report builder
tests/          automated tests
scripts/        icon generator, browser click-through test, two-device live-chat test
```

### Roadmap

- [x] Step 1: foundation (passcode, encryption, storage, theme, dashboard, sections with editable fields,
      version history and undo, search, backup/restore, PDF export)
- [x] Step 2: evaluation panels (appearance, pH, gelation temperature and time, viscosity, mucoadhesion,
      drug content, in vitro release, ex vivo permeation, stability), measurement tables with charts, and
      calculators (dilutions, % w/w, buffers, drug content, flux)
- [x] Step 3: batch composition tables with % w/w and scaling; experimental design with generated
      Box-Behnken, central composite, full and fractional factorial, Plackett-Burman and mixture
      (simplex lattice and centroid) run tables, with alias tables and pseudo-component bounds
- [x] Step 4: analysis – release kinetics (zero order, first order, Higuchi, Korsmeyer-Peppas,
      Hixson-Crowell) with R² and the release exponent, response-surface fitting and optimum finding
- [x] Step 5: citation lists (Vancouver, APA, Harvard, RIS export), expiry alerts for materials, and
      numbered figure/table lists for the thesis chapters
- [x] Step 6: thesis serif font, automatic correction and offline spell check, supervisor conversation with
      pictures, files and voice notes, detailed experimental steps with decision gates, and Quality by Design
      with pass / fail testing of your results
- [x] Step 7: live chat with the supervisor over public relays — every message locked on the device first, the
      conversation syncing between the two devices, and nothing else ever leaving yours
- [x] Step 8: a full review of every part of the app — encryption, storage, the live chat, the calculations, the
      pages and the PDF — with the problems found fixed and covered by tests
- [x] Step 9: proper statistics — ANOVA with p-values, lack of fit, predicted R², adequate precision, model
      reduction, contour, 3D surface, mixture-triangle and diagnostic plots for the design of experiments; a bench of
      t-tests, one-way ANOVA with Tukey, calibration with LOD/LOQ, f1/f2, Grubbs, Anderson-Darling, ICH Q1E
      shelf life and Arrhenius; and the nasal calculators (isotonicity and osmolarity, dose per actuation,
      mucoadhesive force, entrapment efficiency, absorbance to corrected cumulative release, diffusion cell,
      dilution planner and unit conversions)
- [x] Step 10: in-silico modelling — non-compartmental analysis of a measured curve, one- and
      two-compartment fitting ranked by AIC, in vitro / in vivo correlation by Wagner-Nelson or
      numerical deconvolution with its prediction error, and a whole-body physiologically based model
      with nasal dosing, a direct nose-to-brain route, per-organ exposure and a sensitivity analysis;
      every run can be kept in the notebook and goes into the PDF report
- [x] Step 10b: partition coefficients for basic drugs by the Rodgers and Rowland method, with the
      binding to acidic phospholipid worked back from the measured blood-to-plasma ratio
- [x] Step 11: importing references from Zotero, Mendeley, EndNote or PubMed — RIS, BibTeX, MEDLINE
      and plain finished bibliographies read on the device, matched by DOI, merged without overwriting
      anything typed by hand, flagged when an entry looks wrong, and taken in as one undoable step
- [x] Step 12: eighteen written experimental procedures — preformulation, the three gel preparations,
      the full evaluation panel and the stability study — each with materials, equipment, critical
      parameters, numbered steps with decision points, acceptance criteria, calculations, safety and a
      real troubleshooting section, added to your own Experimental steps where every word is editable
- [x] Step 13: rebuilt around one formulation — sumatriptan succinate, low-acyl gellan gum, dodecyl
      maltoside and mannitol, with poloxamer and every thermosensitive step taken out. Twenty-one
      procedures now, each naming beside it the references it was built on, with the new ones written
      for the stability-indicating HPLC assay, the enhancer itself, the ion-triggered sol–gel
      transition, deposition in a 3D nasal cast, the in vivo rat study with DTE and DTP, and the
      Quality by Design risk assessment. Six new evaluation sections to record them in — ion-triggered
      gelation, rheology, spray performance, nasal cast deposition, nasal mucosal safety and in vivo
      pharmacokinetics — a rheology bench that fits the five flow models and reads the thixotropy and
      the gel point, and QbD risk tools: a scored fishbone and FMEA with before-and-after risk
      priority numbers that pick out the factors the design of experiments should study
- [x] Step 14: sorting in every section — by first author's surname, year, title or any field you
      have, in either direction, with blanks always last and the count of them under the list; and the
      citation list numbered in the order you pick. Screening designs (fractional factorial with
      published minimum-aberration generators, and Plackett-Burman) with the resolution, the
      generators and a named alias table saying what the design cannot tell apart; and mixture designs
      (simplex lattice and simplex centroid, with lower bounds as pseudo-components and axial check
      blends) fitted with Scheffé canonical models, read out as synergism or antagonism, drawn as a
      mixture triangle on screen and in the PDF, and searched over the simplex for the best blend
- [x] Step 15: the supervisor conversation reworked — no stand-in figure for either person, initials
      instead; messages marked as a question, a decision or an action; replies that quote what they
      answer and survive the trip through the live chat; private stars; topics; a search box and
      filters with counts; and the pop-up message moved clear of the Send button
- [x] Step 16: results written down under the step that produced them — every measuring step of the
      ready-made procedures now carries its own result panel, saved on its own as you type and copied
      into the section it belongs to (a gelation time typed under the step also becomes a record in
      Gelation time, with the line saying which step it came from), with several samples under one
      step, a link both ways, and the section added for you if you do not have it yet; your own steps
      can be given result boxes the same way, with no code. The procedures themselves made simpler to
      read — plain numbered step cards instead of a four-column table, with everything else folded
      away into named groups. Four new procedures: the polymer on its own, gelation screening,
      incorporation feasibility and deciding the drug loading, with the Gellan solutions and
      Incorporation trials sections to record them in
- [x] Step 17: every procedure rewritten as a bench walkthrough — all 25 procedures, 257 steps, each one
      naming the glassware with its size, the equipment with its setting and the materials with their weights
      (“250 mL beaker”, “0.200 g of gellan”, “40 mL of water at 90 ± 2 °C”), then the numbered actions in
      order, a warning about the mistake usually made there, a tip that is not in the paper, how long it takes
      and what must be true before going on. Worked arithmetic where it is needed (the salt factor, the batch
      weights for 50 mL, the calcium ladder from a 100 mM stock). The result panels stay where they were, under
      the step that produces the reading. Shown the same way on screen and in the PDF, and all of it editable.
- [x] Step 18: data safety, in five parts.
      **1.** The app asks the browser for permanent storage, and the dashboard says in one line whether the
      data is *Protected* or *At risk, back up now*, with how much space is in use.
      **2.** Automatic encrypted backups to a folder you choose on a laptop (at most every six hours, only
      when something changed, nothing over the internet); on a phone, where browsers may not write to folders,
      a prominent reminder and the two-tap save.
      **3.** The last few backups are kept inside the app with their dates — newest five plus one a day —
      and a **Verify** button decrypts one and checks it is complete without touching anything.
      **4.** **Merge restore**: a backup is compared with the device entry by entry and shown as four plain
      piles (new in the backup / only here / different on both / identical); differences are decided one by
      one with the two versions side by side; nothing is ever deleted and the passcode does not change.
      **5.** A printable one-page **recovery sheet**, and an optional **recovery key** of eight groups written
      on paper that opens the app, or a backup file, when the passcode has been forgotten. The backup format
      moved to version 2 to carry that key; version 1 files still restore, which the tests check.
- [x] Step 19: getting numbers in without typing them.
      **1.** An **Import measurements** page that reads a CSV, TSV or pasted block from the HPLC,
      dissolution bath, rheometer, texture analyser, plate reader or pH meter — machine preamble skipped,
      header row found, decimal commas and units beside numbers understood, clock times converted,
      `n.d.`/`<LOQ`/`—` kept as missing rather than zero. The column mapping is guessed, correctable, and
      **remembered per instrument and per section**, so the next file from the same machine lands by itself.
      One paste can become several entries, grouped by the sample-name column, and each entry keeps a
      provenance line (file name, instrument, date, number of rows) shown on screen and in the PDF.
      **2.** **Unit-aware checks while typing**, in the editor and in the import preview: against your own
      acceptance criteria, against what is physically possible or usual for that kind of measurement, and
      against your last five entries — a value ten times larger or a tenth the size is called out as a
      probable decimal slip. Nothing is ever blocked from being saved.
      **3.** **Quick entry** for long studies: the time-course table works like a spreadsheet — Enter walks
      down the column, Enter on the last row makes a new one and fills in the next time point, arrow keys
      move between cells, and a block of cells copied from Excel pastes straight in, growing the rows and
      replicate columns as needed.
- [x] Step 20: the working day.
      **1.** A **Today** screen: the pull dates of a stability study, the sampling times of a release run,
      tasks and meetings that are late or due, reagents running out, and timers still running — grouped as
      late / within the hour / today / this week, each tickable from there. The same line sits on the
      dashboard. Nothing is kept twice: it is all gathered from what is already written.
      **2.** A new **Plan of time points** field. One press builds a whole ICH long-term or accelerated set,
      a release run, an overnight check or your own list of offsets, counted by the calendar rather than in
      blocks of 30 days, each point named the way it is said out loud.
      **3.** **“I did this differently”** on every step: what you actually did, why, which sample, and
      whether you think it changed the result. Kept with the step, found by the search, able to point at the
      entry it produced, and printed in the report both under its step and in one table of its own.
      **4.** **Timers** that survive the phone locking, because each is kept as the clock time it ends at.
      Several at once, started from a step with the lengths that step mentions, with pause, +1 min and start
      again. They beep, buzz and notify. Only the end times are written outside the encrypted store, so the
      lock screen can say a timer finished without saying what the experiment was.
      **5.** **Bench mode**: 48-px targets, stronger contrast, the screen kept awake, a keypad of big keys
      under every number box, and a voice note on every files field — with an optional, clearly-labelled
      setting to hold off the automatic lock while it is on.
- [x] Step 21: scientific trust.
      **1.** **Checked against the source**: every reference and every procedure is a draft until you tick,
      one by one, that you have opened the paper itself and that the details and the claim match. Editing it
      afterwards puts it back, because what was checked is no longer what is there. A checklist screen shows
      what is still outstanding, and the list goes into the thesis report.
      **2.** **Checked in another program**: under every statistic, a button that writes the data out as R
      code or as columns for Minitab, with the same test and the same assumptions. You run it there, type
      what it printed beside what the app printed, and the app says number by number whether they agree
      inside a tolerance — and shouts when the two programs disagree about significance. The comparison and
      a ready sentence for the Methods section go into the report.
      **3.** **Supervisor sign-off that works offline**: you export a readable file of a procedure or a
      batch; your supervisor opens it in their own copy of the app, reads it and signs it with a key held
      only on their device; you import the small signed file back. The app checks the signature itself,
      refuses anything altered after signing, asks you to confirm an unfamiliar key by its fingerprint, and
      shows the approval as lapsed if the text is edited afterwards.
      **4.** An **append-only, hash-chained record of changes**: every write is a link carrying the
      fingerprint of the link before it, so an entry altered or removed behind the app’s back can be found
      and named. It is never pruned, travels inside the encrypted backup, and is printed in the report.
- [x] Step 22: thesis output.
      **1.** A **thesis builder** that writes your chapters out as a real Word (.docx) file: figures and
      tables numbered by chapter and placed where you refer to them, pictures and recorded data dropped in,
      citations written into the sentences from your own library, a reference list at the end, and the
      Tinos font named throughout. Whatever it cannot match is listed in plain words first and left visible
      in the document rather than dropped. The file is built on the device — no converter, no upload.
      **2.** **Side-by-side photo comparison**: calibrate each photo by clicking the two ends of something
      of a known size, and every photo is then drawn at the same millimetres per pixel with one scale bar,
      so a change in size is real and not just the camera. If any photo is not calibrated the picture says
      “Not to scale” instead of pretending.
      **3.** A **Methods draft written from the recorded work**: your steps turned into the past tense,
      with the materials, the equipment, the samples measured and every recorded departure from the
      procedure — your own words rearranged, with a list of what it could not say, ready to drop into a
      chapter.
- [x] Step 23: chat and privacy.
      **1.** The live chat is now **opt-in and off by default**: the app opens no connection at all until
      you read what the relay servers can and cannot see and tick the box. The day you agreed is shown,
      a backup restored from a device where it was running does not switch it on, and one press puts the
      app back to making no connection.
      **2.** An **offline message file**: your messages, pictures and voice notes locked into one small
      `.json` with a code you agree between you, sent by email or AirDrop and opened in the other copy of
      the app. Nothing is uploaded, the outside of the file says nothing about who or when, and opening
      the same file twice adds nothing.
      **3.** A **privacy cover** that hides and blurs the screen while the app is in the background, so
      the app switcher picture is blank, plus an optional **panic button** (and two presses of Escape)
      that locks the app at once and leaves the dashboard showing, and an optional **lock the moment I
      leave the app**.
- [x] Step 24: quality and testing.
      **1.** The whole app is now run in **Safari's own engine** and in a **Pixel phone profile** as well
      as in Chrome, at **320 pixels wide**, at the **largest text size**, with the **network cut off**, and
      after being **left alone** until it locks itself.
      **2.** An **accessibility pass**: every colour pair now meets the contrast the guidelines ask for
      (the stylesheet itself is tested), and every control on all 33 screens has a name a screen reader
      can say.
      **3.** **Thousands of entries**: a section draws 100 at a time with *Show 100 more*, the searchable
      text of each entry is worked out once and remembered, and the timings are measured and kept with
      `npm run test:big` — including how long the passcode step really takes.
- [x] Step 25: a harder passcode to guess.
- [x] Step 33: deployment safety — the update bar now says **"Update available — restart to use
      it"**, warns when an entry is half-written and asks again before restarting, and a new
      **What changed** screen names the version on the device, the day it was built and what each
      version brought. Proved end to end by building the app twice and swapping one for the other
      under a running browser, with the network off for part of it.
- [x] Step 32: a **device check** screen — the nine things only a real phone can prove (installing,
      no internet, camera, voice note, a timer through a locked screen, a backup that opens again, the
      passcode, a PDF, a Word file), each with what to do and what you should see, ticks and notes kept
      on that device, and a text file to keep with the thesis.
- [x] Step 31: room for a real notebook — measured with **10,000 entries and 500 photographs**
      (a 155.7 MB backup): restore 2.6 s, unlock 1.7 s, a new backup 1.0 s, about 20 MB of memory
      while you work. A tiny copy is kept beside every photograph and that is what lists draw, the
      full picture is loaded only when you open it, the untouched camera picture is kept only if you
      ask for it, a backup too big to copy onto the device says so instead of stalling, and
      photographs are no longer held twice in memory while a backup is packed or restored.
- [x] Step 30: honest science — every procedure stamped **DRAFT - not validated by supervisor** until
      somebody signs or reviews it (on the screen and in every PDF), a worked example with a unit check
      and a source beside every calculator, a shot weight uniformity calculator, and a line under every
      statistic naming the test, the number of readings, the assumptions that were actually checked and
      the version of the app that did the arithmetic.
- [x] Step 29: the supervisor conversation hidden until it is asked for.
- [x] Step 28: passcode rules, an honest strength meter and the paper key up front.
- [x] Step 27: the way out — everything in CSV, JSON and plain folders.
- [x] Step 26: data safety — the backup bar, one-tap backup, the storage promise, verified backups before any migration, and the check on opening.
      The number of rounds between a guessed passcode and the data went from **600,000 to 2,000,000**.
      A notebook made before the change is re-locked with the new figure the first time it is opened,
      without changing the passcode or the paper recovery key, and backups made before the change
      still restore.
