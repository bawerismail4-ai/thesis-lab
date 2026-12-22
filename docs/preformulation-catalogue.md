# Preformulation and screening tests — candidate catalogue
### For: intranasal in situ gel of sumatriptan succinate (low-acyl gellan gum · dodecyl maltoside · mannitol)

This is a menu, not a plan. Every test below is something real groups have done
and that I can justify. You choose what goes in the app; nothing here is built yet.

**How to read it.** Each test has: what you do · what you write down · why it is
worth a page in a thesis · how sure the literature is. Tests marked **[core]** are
the ones a thesis of this kind is usually criticised for *missing*.

---

## Stage 0 — Each material on its own, as received (identity and baseline)

| # | Test | What you record | Why |
|---|------|-----------------|-----|
| 0.1 | Organoleptic description | colour, form, odour, photo, lot number, supplier, expiry | The first line of every characterisation chapter; also the audit trail for which lot produced which batch |
| 0.2 | Loss on drying / moisture | % w/w after 105 °C to constant weight | Gellan and mannitol are hygroscopic; an undeclared 8 % water silently changes every "% w/v" you report |
| 0.3 | pH of a 1 % w/v aqueous solution | pH ± temperature | A reported sumatriptan succinate powder gives pH 4.77 at 1 % w/v; this is your reference point for any later pH drift |
| 0.4 | **[core]** Saturation (shake-flask) solubility of the drug | mg/mL in water, in simulated nasal fluid, and in buffers pH 4.0 / 5.5 / 6.5 / 7.4, at 25 °C and 34 °C, 24 h, filtered, assayed | One nostril takes only 100–140 µL. A 10 mg dose therefore needs ≈ 70–100 mg/mL **in the final gel**. Literature reports ≈ 100 mg/mL at pH 6.8 — comfortable, but it must be shown in *your* vehicle, not quoted |
| 0.5 | **[core]** UV scan and calibration | λmax, ε, linear range, r², in water / SNF / PBS, plus a placebo blank containing gellan + DDM + mannitol | Published methods read sumatriptan at 227–228 nm. The placebo blank is the part students skip, and it is exactly where gellan scatter and DDM absorb |
| 0.6 | Apparent partition coefficient | log P or the octanol:buffer ratio at pH 6.8 | A published ratio of 1.2 at pH 6.8 explains why an enhancer is needed at all; it frames the whole DDM rationale |
| 0.7 | DSC / FTIR / XRD fingerprint of each raw material | onset and peak temperature, key wavenumbers, diffractogram | Drug melting is reported near 174 °C. These are the "before" traces that make the compatibility study in Stage 6 interpretable |

---

## Stage 1 — Each component alone, in solution ("gellan alone", "DDM alone", …)

| # | Test | What you record | Why |
|---|------|-----------------|-----|
| 1.1 | **[core]** Gellan hydration matrix | temperature (75 / 80 / 85 / 90 °C) × time (10 / 20 / 30 min) × stirring, scored for lumps ("fish-eyes"), clarity, and viscosity re-checked at 24 h | Suppliers put full hydration of low-acyl gellan at ≥ 75 °C without a sequestrant; practical guides say 80–90 °C, others 85–95 °C. **The sources disagree, so this has to be measured.** Under-hydrated gellan is the single most common hidden cause of irreproducible gels |
| 1.2 | Sequestrant trial (optional) | sodium citrate 0.05–0.15 % vs none: hydration temperature needed, clarity, later gelation | Citrate holds back calcium so the gum hydrates more easily — but it also competes with the calcium you *want* for gelation. A clean, cheap, highly publishable trade-off |
| 1.3 | **[core]** Gellan concentration ladder | 0.1 → 1.0 % w/v in 0.1 % steps: appearance, clarity against black and white backgrounds, pH, viscosity at 34 °C, behaviour on tube inversion at room temperature | Must *not* gel in the bottle. The reported working window for nasal use is roughly 0.4–0.7 % once nasal-fluid dilution is allowed for; ≤ 0.5 % has been reported as failing to gel at all. Your own ladder decides it |
| 1.4 | Sol stability on standing | 24 h and 7 days at 25 °C and 4 °C: sedimentation, lumps, viscosity drift, pH | Shows the sol is a real dosage form, not a thing that must be used within an hour |
| 1.5 | **[core]** DDM critical micelle concentration | surface tension vs log concentration (du Noüy ring, Wilhelmy plate, or stalagmometric drop count) → CMC | Enhancement and tolerability both track micellisation. I could **not** confirm a published CMC for dodecyl maltoside in this sweep, which makes measuring it a genuine contribution rather than a repetition |
| 1.6 | DDM solution behaviour | foaming on shaking, clarity, pH, time for foam to collapse | Foam in a nasal pump means an inaccurate dose; nobody writes this down and everybody meets it |
| 1.7 | Drug solution behaviour | pH vs concentration, colour at 0 / 24 / 72 h, clear vs amber glass under room light | Reported degradation is slow at ambient but real under acid, base and oxidation when heated; this is the cheap in-house check |
| 1.8 | **[core]** Mannitol osmolality calibration | measured mOsm/kg vs % w/v on *your* osmometer, 5–8 points | Gives you the exact mannitol needed to land a finished formulation in the accepted 275–325 mOsm/kg band, instead of taking a number from another group's paper |

---

## Stage 2 — The combination matrix (what you described: each alone, then each with each)

Four components give 4 singles, 6 pairs, 4 triples, 1 quad = **15 combinations**, each
at the concentrations you choose. Keep the readouts small and observational so the
matrix stays finishable:

*appearance · clarity (black/white background) · pH · viscosity at one shear rate ·
tube inversion · 24 h standing · photograph*

| # | Pair | What specifically to watch | Why it matters |
|---|------|---------------------------|----------------|
| 2.1 | **[core]** gellan + sumatriptan | haze, precipitate, pH shift, viscosity before/after 24 h, and whether the drug-loaded sol gels *prematurely* | Sumatriptan is a protonated base; gellan is an anionic polysaccharide. Gelation of gellan is itself driven by cations shielding its carboxyl groups, so a cationic drug is not a spectator. The literature on *small* cationic drugs and gellan gelation is thin — this is a real gap you could fill |
| 2.2 | gellan + DDM | clarity, viscosity, gelling temperature, gel strength with and without DDM | Non-ionic surfactants interact weakly with gellan (unlike cationic ones, which stiffen it markedly) — but 1 % Tween 20 *raised* both the gelling temperature and the storage modulus of a low-acyl gellan system. So "weak" is not "none" |
| 2.3 | gellan + mannitol | viscosity, clarity, and the gelation response to SNF with and without mannitol | Mannitol is non-ionic and should not trigger gelation, but it changes water activity and hydration. Worth proving rather than assuming |
| 2.4 | drug + DDM | clarity, pH, precipitate, foam | Cheap, and a precipitate here would reshape the whole formulation |
| 2.5 | drug + mannitol / DDM + mannitol | as above | Completes the matrix; both expected to be unremarkable, which is itself a result |
| 2.6 | triples and the full quad | as above, plus gelation grade | The point of the matrix: an interaction that only appears with three components present |
| 2.7 | **[core]** order of addition / method of preparation | the same final composition made 3–4 different ways (gellan hydrated first then drug · drug in the cold dispersion then heated · DDM before vs after hydration), compared on clarity, viscosity, gelation grade and sprayability | In other fields, identical compositions have been stable *only* when the polymer and surfactant met before the third component. Treating addition order as a named, tested variable is unusual in student work and very defensible |

---

## Stage 3 — Ion-triggered gelation screening (the heart of the feasibility work)

| # | Test | Method detail found in the literature | Why |
|---|------|--------------------------------------|-----|
| 3.1 | Simulated nasal fluid, documented | 8.77 mg/mL NaCl + 2.98 mg/mL KCl + 0.59 mg/mL CaCl₂; optionally 0.5–1 % mucin | Everything in this stage depends on the fluid; it has to be a recorded recipe with a prep date, not a footnote |
| 3.2 | **[core]** Gelation grade by tube inversion / tilt | formulation : SNF at 1:1, 1:2, 1:4 and 1:7, at 34 °C; tilt to 90° and judge flow; photograph each tube | The standard visual test: a gel "does not flow under its own weight"; many protocols call it a gel if no flow is seen within 30 s at 90°. **I found no published grading scale** — so you define one (e.g. 0 flows freely · 1 viscous flow · 2 slow creep · 3 no flow in 30 s · 4 stiff, holds shape) and show two observers agree. That is a methodological contribution |
| 3.3 | Gelation time | tilt every 10 s (or every 30 s) until flow stops; report seconds | Reported in comparable systems as "under one minute"; a sol that takes 10 minutes will be cleared from the nose before it gels |
| 3.4 | **[core]** Critical gelation ion concentration | titrate CaCl₂ (or SNF) into a fixed volume of sol until gelation; report mM Ca²⁺ at onset | The supplier window for fluid low-acyl gellan gels is about 2–5 mM Ca²⁺; published work spans 2–80 mM. This single number characterises your polymer lot better than any other |
| 3.5 | Gelation after realistic dilution | the 1:4 and 1:7 arms of 3.2, read on their own | The nose holds very little fluid. A formulation that only gels at 1:1 is a laboratory artefact |
| 3.6 | Gel strength | time in seconds for a weighted piston to travel 5 cm through the gel | The common method. Published values span 0.55–2.36 s to 22–55 s, which shows how method-dependent it is — define yours precisely |
| 3.7 | Syneresis / water loss | weight loss and visible liquid at 34 °C over 1, 3 and 6 h | A gel that weeps loses drug down the throat; rarely reported, easy to measure |
| 3.8 | Reversibility on dilution and shear | does the gel re-liquefy when diluted or sheared | Speaks directly to clearance and to patient comfort |

---

## Stage 4 — Spray feasibility at the *preformulation* stage (your "feasible spray tests")

Full spray characterisation belongs to the formulation batches. What belongs here is
**"can this liquid be sprayed at all, and at what concentration does that stop being true?"**

| # | Test | What you record | Why |
|---|------|-----------------|-----|
| 4.1 | **[core]** Sprayability ladder | every gellan concentration — alone, then with DDM, mannitol and drug — through your actual pump: sprays / streams / drips / blocks; subjective force 1–5; behaviour after 10 actuations; recovery after standing overnight | This is the single most useful preformulation outcome you can produce: it puts a hard ceiling on the design space before you ever run a factorial design |
| 4.2 | **[core]** Weight per actuation (shot weight) | 10 individual actuations on a 0.1 mg balance → mean, SD, %RSD | Regulators test content or weight per actuation for exactly this; one worked example cites individual sprays within 15 % of target and the mean within 10 %. For a solution, weight per actuation is an accepted stand-in for content uniformity |
| 4.3 | Priming and re-priming | actuations needed to reach steady weight, fresh and after 24 h / 7 days | Guidance expects spray behaviour to be checked across the life of the container, not only when new |
| 4.4 | Spray-pattern imprint | spray at a fixed 3 cm onto dye-treated paper; trace the ellipse; record Dmin, Dmax, ovality ratio, photograph | A legitimate cheap screen. Say plainly in the thesis that it is a surrogate for the instrumented test, not the instrumented test |
| 4.5 | Plume photograph | side-on photo against a dark background with a scale; measure the angle | Same logic: visual, honest, and it shows a viscous formulation collapsing into a jet |
| 4.6 | Droplet size, if an instrument is available | Dv10, Dv50, Dv90 and the fraction below 10 µm, by laser diffraction | Laser diffraction is the industry standard here. The sub-10 µm fraction matters because that fraction can reach the lung rather than the nose. If you have no access, record that as a stated limitation |
| 4.7 | Dose-volume arithmetic | required mg/mL for a 10 or 20 mg dose at 100 vs 140 µL per actuation, one or two actuations, one or two nostrils | Ties Stage 0.4 solubility to the device. The app already has this calculator |

> **Note on sources for this stage:** four separate searches on spray droplet and plume
> testing were refused by the search tool itself (an unrelated content filter misfiring
> on the wording). The two regulatory documents below did come back and are the
> substantive basis; the device-level detail should be re-checked against USP <601>
> and the current EMA guideline, which I could not open directly from this machine.

---

## Stage 5 — Analytical readiness (so the numbers survive a viva)

| # | Test | Why |
|---|------|-----|
| 5.1 | **[core]** Specificity against a full placebo | Gellan scatters light and DDM absorbs; without this, every assay result is arguable |
| 5.2 | Linearity, accuracy, recovery **from the gel matrix** | Recovery from water proves nothing about recovery from a gel |
| 5.3 | **[core]** Filter-adsorption check | Does drug stick to the 0.45 µm filter, or to the gellan retained on it? A classic silent 5–15 % loss |
| 5.4 | Standard and sample solution stability | How long a prepared standard may sit before it stops being a standard |
| 5.5 | Forced degradation, ICH-style | Reported behaviour: stable to acid, base, oxidation and UV at ambient, but degrading under acid, base and oxidation at 90 °C, with named impurities A and D. Gives you a stability-indicating method |

---

## Stage 6 — Formal drug–excipient compatibility

1:1 w/w binary mixtures, **open and closed**, at 40 °C / 75 % RH, sampled at initial,
2, 4 and 8 weeks, with a 25 °C / 60 % RH comparator and a dry thermal arm; drug-only
and excipient-only controls stored alongside.
**DSC to screen, HPLC to confirm, FTIR and XRD as support** — because DSC alone
over-flags interactions, and published work repeatedly used HPLC to overturn a DSC
signal. Existing sumatriptan studies report no interaction with common polymers, so a
negative result here is expected and still worth documenting.

---

## Stage 7 — Irritation and tolerability screening (cheap, before any animal work)

| # | Test | Why |
|---|------|-----|
| 7.1 | HET-CAM (hen's egg chorioallantoic membrane) | Validated for mucosal irritancy screening, scored within ~5 minutes for haemorrhage, lysis and coagulation, with bands commonly 0–0.9 none · 1–4.9 slight · 5–8.9 moderate · ≥ 9 severe. No mammals. It cannot fully replace a mammalian test, and it is unsuitable for sticky or pigmented samples — both worth stating |
| 7.2 | Ex vivo sheep or goat nasal mucosa in Franz cells | The common model for this exact formulation type; gives permeation *and* a tissue-integrity readout. A 2025 methods paper criticises the field for variability and proposes mucosal-thickness correction and fluorescein as an integrity marker — citing that criticism strengthens your methods chapter |
| 7.3 | Ciliotoxicity / cilia beat frequency | Dodecyl maltoside is repeatedly described as non-irritating and has passed nasal ciliary toxicity testing at the concentrations used in products (0.2 % in one marketed sumatriptan spray; patents claim 0.01–2 %). Confirming that for *your* concentration is the point |

---

## Stage 8 — Physical stress on the chosen prototypes

Six heating–cooling cycles between 4 °C and 40 °C · three freeze–thaw cycles between
−21 °C and 25 °C · centrifugation at 13,000 rpm for 30 min (3,500 rpm is also used),
with visual inspection for clarity, phase separation and physical change after each.
This is the published battery for nasal in situ gels, essentially verbatim.

---

## Stage 9 — The design layer over the top

| # | Item | Why |
|---|------|-----|
| 9.1 | Preformulation screening design (Plackett–Burman or fractional factorial) | Factors: gellan % · DDM % · mannitol % · drug % · hydration temperature · addition order. Responses: sprayability, gelation grade, gelation time, viscosity, clarity. Turns 15 ad-hoc combinations into a defensible screen, and it is *separate* from the optimisation design on the final batches |
| 9.2 | A stated go / no-go rule per stage | e.g. "a concentration goes forward only if it sprays, stays clear for 7 days, and reaches grade ≥ 3 at 1:4 SNF". Writing the rule *before* the data is the difference between screening and story-telling |

---

## What of this is now in the app

Every stage above has at least one section in **Settings → Sections → Preformulation**
(ten of them, orders 30.1 to 31.0), and the screens that were missing from the written
procedures now have one of their own in **Experimental steps**:

| Stage | Procedure in the app | What it fixes |
| --- | --- | --- |
| 1 | `hydration-matrix` | The published hydration temperatures disagree; this measures which applies to your lot, and proves it with a viscosity 24 h later |
| 1 | `mannitol-tonicity` | The osmolality line measured on your own osmometer, then proof the mannitol left the gelation and the spray alone |
| 1 | `drug-solution` | pH, light, what the filter keeps and what the plastic keeps |
| 2 | `combination-matrix` | All fifteen combinations, not the singles and the quad, plus order of addition as a named variable |
| 4 | `spray-feasibility` | The ladder through a real pump; the ceiling of the design space |
| 7 | `hetcam-screen` | Ethics and the stated limits as the first two steps, and the enhancer tested alone |
| 8–9 | `stress-battery` | Heat, freeze, spin, the function checks, the dated rule, and the factor ranges |

The earlier procedures (`gellan-only`, `ddm`, `gel-screening`, `incorporation`,
`compatibility`, `uv-assay`, `ph-solubility`, `identity`, `hplc-assay`, `snf`) already
covered stages 0, 3, 5 and 6 and were left as they were.

Three things in the catalogue are carried into the app as explicit statements rather than
quietly assumed:

- **The gelation scale is the app's own.** `GELATION_SCALE` is five points, 0 to 4, with
  grade 3 as the published tube-inversion criterion (no flow within 30 s at 90°). Its
  `provenance` field says in as many words that no published scale was found, and that
  text is printed under every table in the PDF, in the CSV export and in the methods
  draft.
- **A visual stand-in is never printed as an instrument reading.** Columns carrying a
  surrogate are marked, and the note travels with them everywhere. Where there is no
  instrument — droplet size, above all — the app's advice is to leave the table empty
  rather than fill it with something else.
- **The rule is dated.** A go/no-go rule is stamped with the moment it was written and
  the failures stay in the table. The methods draft quotes the date; where no rule was
  ever written, it says so instead of describing one.

## Honest limits of this sweep

- Searching only; I could not open the two most relevant full papers (`eprints.hud.ac.uk`
  and `pharmaexcipients.com` are outside this machine's allowed network), so their method
  detail is not in here.
- Four searches on spray droplet/plume testing were refused by the search tool's own
  filter, so Stage 4 leans on two regulatory documents rather than a wide sweep.
- **No published visual grading scale for gellan gelation was found.** Any scale in the
  app will be one you define — which is fine, and must be said so in the thesis.
- **No CMC value for dodecyl maltoside was confirmed**, and no study of a small cationic
  drug's effect on gellan gelation was found. Both are genuine gaps.
- Hydration temperature sources conflict (75 °C vs 80–90 °C vs 85–95 °C).
- Many of the numeric values above come from small single-group studies using different
  instruments; they are starting points for your own ranges, not acceptance criteria.

## Sources

- [In Situ Thermosensitive Mucoadhesive Nasal Gel Containing Sumatriptan](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11644292/) · Polymers 2024
- [Gellan Gum-Based In Situ Hydrogels for Nasal Delivery of Polymeric Micelles Loaded with Risperidone](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12191529/)
- [Development and Optimization of an Eplerenone-Loaded Liposomal In Situ Gel for Enhanced Intranasal Delivery](https://pmc.ncbi.nlm.nih.gov/articles/PMC13305314/)
- [Development of in situ gel for nasal delivery: design, optimization, in vitro and in vivo evaluation](https://www.tandfonline.com/doi/full/10.3109/10717544.2013.849778)
- [Optimized Ion-Sensitive Hydrogels Based on Gellan Gum and Arabinogalactan (Gels 2025)](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12562290/)
- [Preparation and Characterization of Ion-Sensitive Brimonidine Tartrate In Situ Gel](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9866900/)
- [Ionotropic Gelation and Chemical Crosslinking as Methods for Gellan Gum-Based Drug Delivery Systems](https://www.mdpi.com/1999-4923/15/1/108)
- [Surfactant head group and concentration influence on gellan gum hydrogels](https://onlinelibrary.wiley.com/doi/10.1002/pol.20210326)
- [Production of hybrid gels from polysorbate and gellan gum](https://www.sciencedirect.com/science/article/pii/S096399691300392X)
- [How to Dissolve Gellan Gum: low acyl and high acyl procedure (E418 handbook)](https://e418.org/articles/how-to-dissolve-gellan-gum-the-complete-procedure-for-low-acyl-and-high-acyl)
- [Gellan Gum Troubleshooting Tree](https://e418.org/tools/troubleshooting)
- [Optimizing Absorption for Intranasal Delivery Using Alkylsaccharide Permeation Enhancers](https://pmc.ncbi.nlm.nih.gov/articles/PMC10458890/)
- [Clinical insights: transmucosal absorption with a focus on dodecyl maltoside](https://www.tandfonline.com/doi/full/10.1080/17425247.2026.2713668)
- [Effect of Different Absorption Enhancers on the Nasal Absorption of Nalmefene Hydrochloride](https://link.springer.com/article/10.1208/s12249-022-02252-6)
- [Bioavailability and Bioequivalence Studies for Nasal Aerosols and Nasal Sprays for Local Action (FDA)](https://www.fda.gov/files/drugs/published/Bioavailability-and-Bioequivalence-Studies-for-Nasal-Aerosols-and-Nasal-Sprays-for-Local-Action.pdf)
- [Guideline on the pharmaceutical quality of inhalation and nasal products (EMA, draft rev. 1)](https://www.ema.europa.eu/en/documents/scientific-guideline/guideline-pharmaceutical-quality-inhalation-nasal-medicinal-products-revision-1_en.pdf)
- [Nasal Spray and Inhalation Solution, Suspension, and Drug Product CMC (FDA)](https://www.fda.gov/media/70857/download)
- [Stability-indicating methods for the determination of sumatriptan succinate](https://pubmed.ncbi.nlm.nih.gov/12907255/)
- [Determination of degradation products of sumatriptan succinate using LC-MS and LC-MS-MS](https://www.sciencedirect.com/science/article/abs/pii/S0731708501004095)
- [Formulation and evaluation of bucco-adhesive tablets of sumatriptan succinate (solubility, partition)](https://pmc.ncbi.nlm.nih.gov/articles/PMC3465137/)
- [Useful In Vitro Techniques to Evaluate Mucoadhesive Properties](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6161121/)
- [Mucoadhesive interactions between synthetic polyaspartamides and porcine gastric mucin](https://www.sciencedirect.com/science/article/pii/S0927776520305750)
- [Intranasal Delivery of Darunavir-Loaded Mucoadhesive In Situ Gel (sheep mucosa, ciliotoxicity)](https://pmc.ncbi.nlm.nih.gov/articles/PMC9223067/)
- [Carnosic acid-loaded thermosensitive lipidic nanogels: ex vivo permeation and nasal ciliotoxicity](https://pmc.ncbi.nlm.nih.gov/articles/PMC12120096/)
- [Improving Ex Vivo Nasal Mucosa Experimental Design (2025 critique)](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12195738/)
- [Ex Vivo Irritation Evaluation Using HET-CAM](https://pmc.ncbi.nlm.nih.gov/articles/PMC11440450/)
- [The Hen's Egg Test on Chorioallantoic Membrane (scoring)](https://journals.sagepub.com/doi/pdf/10.1177/1091581816672187)
- [Fabrication of a Thermosensitive In Situ Gel Nanoemulsion for Nose to Brain Delivery (stress battery)](https://dx.doi.org/10.1155/2021/1546798)
- [Development of topical ophthalmic in situ gel-forming estradiol system (mannitol, osmolality)](https://pmc.ncbi.nlm.nih.gov/articles/PMC5319703/)
- [In situ gels of metoclopramide hydrochloride for intranasal delivery (mannitol as tonicity agent)](https://doi.org/10.3109/10717540903447194)
- [Gel Transition — overview (tube inversion criterion)](https://www.sciencedirect.com/topics/engineering/gel-transition)
- [Drug-Excipient Compatibility Studies: binary vs multi-component](https://www.crystalpharmatech.com/drug-excipient-compatibility-studies-binary-multi-component-or-both.html)
