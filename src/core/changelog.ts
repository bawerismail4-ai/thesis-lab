// What changed, in words a person who does not write software can read.
//
// Every entry answers one question: what can I do now that I could not do
// before, or what is safer than it was? Version numbers are here so that a
// screen can say "you are running this one", not because they mean anything
// on their own.

export interface ChangeEntry {
  version: string;
  /** The day the version was finished, as YYYY-MM-DD. */
  date: string;
  /** One line: what this version is about. */
  headline: string;
  /** The changes themselves, each a complete sentence. */
  items: string[];
}

export const CHANGELOG: ChangeEntry[] = [
  {
    version: '1.43.0',
    date: '2027-01-01',
    headline: 'Every measurement a step asks you to take now has a box waiting under it.',
    items: [
      'The twenty-six boxes added last time existed in their sections but only twelve were actually offered by a step, so the other fourteen could only be reached by leaving the bench and hunting for the field by hand. All twenty-six are now on the step that takes the measurement.',
      'The melting point now has two numbers, first liquid and last solid gone, instead of a paragraph. A melting range is judged against 165 to 170 \u00b0C, and that comparison needs numbers.',
      'The pH-solubility profile now records the pH you actually reached beside the pH you aimed at. Dissolving the salt of a base moves a weak buffer, so the curve belongs to the measured pH, not the intended one.',
      'Ex vivo permeation now has a box for the dose applied. The mass balance is a percentage of that dose, so without it the balance could not be worked out or checked.',
      'Nasal cast deposition now records insertion depth in millimetres and device angle in degrees as numbers. The acceptance asks for the difference between two geometries, which a sentence cannot give.',
      'The irritation step that will not release a result until tissue thickness is recorded now has somewhere to record it.',
      'UV robustness now records the largest change across the conditions, which is the figure the method is judged on and the one easiest to lose inside a paragraph.',
      'The gellan lot-to-lot repeat now offers viscosity and pH, which the section already held but the step never put in front of you.',
      'The test that guards all of this was strengthened: it used to check only that a section could hold a figure, which is how fourteen of them were shipped half-done. It now also requires that some step offers the box at the moment you measure.',
    ],
  },
  {
    version: '1.42.0',
    date: '2027-01-01',
    headline: 'Readings that had nowhere to go now have somewhere to go.',
    items: [
      'Every written procedure was checked, step by step, against the sections its results are meant to reach: 845 result boxes across 33 procedures. Sixteen of them named a field that did not exist. Nothing was being lost - the reading went into that section\u2019s notes as a line of writing - but a line of writing cannot be averaged, plotted, put in a column of the export or read by the thesis writer. Those sixteen now land as data. One of them, the four numbers that decide the drug loading, named no section at all and was only ever saved on the step itself.',
      'Twenty-six fields were added across fifteen sections, each one for a figure that a procedure already tells you to measure or that its own acceptance criteria are written against. Among them: \u03bbmax and the recovery after filtration on a calibration record; the enthalpy of fusion and the largest band shift, so the compatibility study can be judged as numbers instead of sentences; the calcium of the nasal fluid, which is the ion that does the gelling; the mass balance for release and for permeation; the enhancement ratio the permeation chapter rests on; the probe contact area, without which a detachment force cannot be compared with anybody else\u2019s; the quantitation limit and the extrapolated part of AUC; and gel strength and shot weight after storage.',
      'A reading can no longer change magnitude on its way into a section. One box asked for a volume in microlitres and filled a field measured in millilitres, which would have written the number through unchanged - a thousandfold error with nothing on screen to show for it. All 809 places where a result box meets a field now agree on the unit, and a test keeps them agreeing.',
      'The check itself is now part of the test suite, so a box can never again be added without somewhere to land. It names the field, the section and the exact step, and it failed correctly when a field was removed on purpose to try it.',
      'If your notebook already exists, open Settings and press \u201cBring my notebook up to date\u201d: it offers all twenty-six and removes nothing.',
    ],
  },
  {
    version: '1.41.0',
    date: '2026-12-31',
    headline: 'Work you did before the app existed can come in as one file.',
    items: [
      'A new screen takes a whole set of finished entries from a file and puts them in your notebook at once, across several sections, grids included. It shows you exactly what it would add before it adds anything, names every field it cannot find a home for rather than quietly dropping it, and only ever adds: nothing already in your notebook is changed or removed, and one press of Undo takes the whole file back out. You will find it beside Import measurements.',
      'Where two entries in the same file belong together - a gellan rung and the gelation test run on it - the link between them is filled in as they are added, so they arrive already joined up rather than needing to be paired by hand afterwards.',
      'Gelation in simulated nasal fluid now asks for the pH you measured on the day, how old the sol was, whether you tilted the tube to ninety degrees or turned it right over, and how long you held it. These are the things that decide whether two runs can be compared at all, and without them a pair of runs that disagree cannot be explained.',
      'Spray performance now has somewhere for the density you measured, the volume you put in the bottle, the actuation that first produced liquid, the bottle weight after each shot, and the end of the bottle in full: first incomplete spray, first empty actuation, confirmed cessation and what was left over. It also asks whether that leftover was measured or estimated, and whether the density was good enough to use at all - so a rejected density can be recorded as rejected instead of being quoted as though it were sound.',
    ],
  },
  {
    version: '1.40.1',
    date: '2026-12-31',
    headline: 'The order you recorded things in is no longer lost.',
    items: [
      'Entries saved in the same instant - which is what bringing in a spreadsheet, or a quick run of readings, does - used to have nothing left to tell them apart by, so the results wall could draw a rising set of readings as falling. Each entry now carries the moment it was made, so the order you wrote them in is kept, the small charts draw the right way round, and the direction arrow is shown rather than withheld. Entries made before this keep being treated as unordered, which is honest rather than guessed.',
      'The reference style now starts on the one your own university asks for, in the citations screen, the thesis builder and the report export, rather than on a numbered style you would have had to change every time.',
    ],
  },
  {
    version: '1.40.0',
    date: '2026-12-31',
    headline: 'The thesis writes itself as you finish each piece of work.',
    items: [
      'A writing desk, in Writing room two of the succinate pavilion. Finish one piece of work - not a whole stage, one experiment - and its paragraphs appear there, in the past tense, in the chapter and under the number your university guideline gives them. Nothing is written until the work behind it is finished, and nothing is written about work that is not there.',
      'It is laid out to the Hawler Medical University guideline of June 2023, read in full and stored in the app so it can be corrected if the university changes it. Two things in it are worth knowing: the methods chapter is Chapter Two and results is Chapter Three, which is not the numbering most pharmaceutics theses use, and the referencing it asks for is a modified Harvard that differs from ordinary Harvard in several small ways. The app now follows both, and its reference formatter was checked against the worked examples printed in the guideline itself.',
      'Where the thesis needs something your notebook does not hold - which instrument, how many replicates, at what temperature, in what medium - the sentence stops and shows a marked gap, and the question appears at the top of the desk. Answer it and the sentence completes itself, there and in every other sentence that needed the same thing. Nothing is ever guessed or filled in on your behalf.',
      'Which kind of paragraph gets written is decided by the shape of what you recorded, not by the name of the section. A ladder or a matrix is written up as a screening series, with its grading scale set out and its go/no-go rule stated as fixed beforehand. A calibration curve is written up with its equation, correlation, confidence intervals, limits of detection and quantification and the worst back-calculated standard. A decision gate is written up whichever way it went, because a formulation that failed its gate is a result. Everything else is written from its measurements. A section you add next year gets a paragraph without anything being added to a list.',
      'A measurement is only summarised when it was recorded for every entry. One recorded for some entries is left out and named, because the mean of four batches out of seven, written as the mean, is the kind of mistake that survives into a printed thesis because nothing about it looks wrong.',
      'Tables are numbered by chapter, titled above, and drawn without the internal rules the guideline forbids. Numerals one to nine are written out in text as it asks, while quantities, decimals and anything that names a table, a grade or a pH keep their numerals.',
      'The reference list holds only the works actually cited in what has been written. Sources your procedures relied on that are not yet in your library are listed separately and are not cited, because a citation with no entry in the list is the error an examiner always finds.',
      'If you change a reading after a passage was written, the desk says that passage is out of date rather than letting the thesis and the notebook quietly disagree.',
    ],
  },
  {
    version: '1.39.0',
    date: '2026-12-30',
    headline: 'Photographs you can actually look at, and a wall with every number on it.',
    items: [
      'Opening a photograph used to hand it to the browser in a new tab, which on a phone means the app disappears and the picture arrives with no scale. It now opens inside the app: pinch, double-tap or the wheel to get close, drag to move about, swipe sideways for the next photograph, swipe down or press Escape to come back. Where the photograph has been calibrated against something of a known size, the bar underneath is worked out afresh at every magnification, so reading a gel diameter off it is a real measurement.',
      'The results wall: every number in the notebook on one screen, grouped by section, each with a small chart of every reading of it, the mean and spread, the range, and which way it has moved. It can be narrowed to the things measured more than once, or to the things measured only once - which is the list worth looking at before writing up, because a number reported without a spread, where a spread was possible, is one a reader will ask about.',
      'The wall says plainly when it cannot know what order some readings were taken in - several entries written in the same instant, with no date, which is what bringing in a spreadsheet does. The readings are kept and the mean and spread are given, because those do not depend on the order; no arrow is drawn, because that would.',
      'Curves and small charts now draw themselves in from left to right, as the experiment ran. A screen with nothing on it yet shows the molecule behind the words rather than reading like something failed to load. Screens with no room of their own carry the structure faintly behind their title. Pressing anything gives way slightly, so a press that registered looks different from one that did not.',
      'All of it stops moving for anyone whose device asks for less movement, and the contrast of every one of the fourteen palettes is unchanged.',
    ],
  },
  {
    version: '1.38.0',
    date: '2026-12-30',
    headline: 'Audited against outside tools, and the spell checker now speaks British English.',
    items: [
      'Every calculation was checked against SciPy and NumPy - the libraries used in published work - on the same numbers: the calibration line and its standard errors, LOD and LOQ, fitting several factors at once, one-way ANOVA, the three t-tests, the t, F, normal and chi-squared distributions, non-compartmental analysis, zero order, Higuchi and Korsmeyer-Peppas, f1 and f2, statistical power, and the power-law flow model. All 23 comparisons agree to about a millionth. The comparison is now a test, so it stays true.',
      'The spelling checker used an American dictionary while the app and the thesis are written in British English, so it called colour, behaviour, characterisation, optimised, judgement, artefact, haemorrhage and defence mistakes. Both dictionaries are now carried, and a word is accepted if either knows it.',
      'Three screens printed their own title underneath the title band, so you saw it twice: Supervisor sign-off, Checked in another program, and Preformulation. Two more headings that were standing in for the screen title became sub-headings, which is what they are.',
      'New checks that stay: the encryption is tested by behaviour (a different IV every time, a flipped byte refused, the key impossible to read out), and awkward numbers are put through saving, locking, backing up and restoring to prove they come back exactly - 1e-7, a third, 0.49999999999999994, and a reading left blank staying blank rather than becoming nought.',
    ],
  },
  {
    version: '1.37.0',
    date: '2026-12-30',
    headline: 'No menu. The app is the scroll.',
    items: [
      'There is no menu any more - no button, no drawer, no list of names. The home screen is everything the app holds, in the order the work happens, and you scroll to what you want. The mark at the top left always takes you back to it.',
      'Nothing was lost. Five ways in lived in the menu alone - the campus, the entrance hall, Today, Search, and Add / edit sections - and they are now the first block of the scroll. There is a test that fails if any screen is ever left out of it again.',
      'Every screen opens the same way: full width, with the room it happens in across the top and its title on the picture, then your work underneath.',
      'A chapter is named once. It used to appear both as its own block and as a line under Chapters; its own screen is now the Overview line at the head of its block.',
      'A long chapter shows its first eight and opens the rest where it stands, so a block stays a chapter instead of becoming the list this replaced.',
      'The scroll is marked as the app\u2019s navigation for screen readers, which is what the menu used to be.',
    ],
  },
  {
    version: '1.36.0',
    date: '2026-12-30',
    headline: 'The menu no longer sits open down the side.',
    items: [
      'On an iPad or a laptop the menu used to stay open beside every screen, so you got a column of links next to the page instead of the page. It opens from the button now, over the page, at every size - the scroll has the full width everywhere.',
      'The scrolling look now works in the light theme as well as the dark one. It was forcing white text onto a light page, which is why your notebook looked wrong while a new one looked right: words take the page colour now, and only the panels with a night picture behind them stay white.',
      'Each panel with a room behind it keeps its own dark floor, so a render never washes out on a light page.',
    ],
  },
  {
    version: '1.35.0',
    date: '2026-12-30',
    headline: 'One app, one design, one scroll.',
    items: [
      'The app is now a single page you scroll: the campus comes down to meet you, then every part of the work goes past in order, each with the room it happens in behind it and a live count of what it holds.',
      'The blocks are built from the sections that exist and the menu the app already has, so a section you add appears in the scroll without anything being edited, and nothing can go missing by being forgotten.',
      'The whole app is dark now, on a lifted charcoal rather than black, and the night renders are lifted to match - a white page around a night render made the render look like a hole, and a black one made it disappear.',
      'Fixed links in the new scroll being encoded twice, which made every one of them go nowhere.',
    ],
  },
  {
    version: '1.34.0',
    date: '2026-12-30',
    headline: 'The dashboard became a film you scroll through.',
    items: [
      'The dashboard now opens with the campus coming down to meet you, and the seven stages of the thesis run as full-screen rows over the room each one happens in.',
      'The molecule holds still while its story moves past it, and the figures count up as they arrive - all of them counted from entries that exist, none estimated.',
      'Five scroll effects run from a single listener, so a phone stays smooth: the descent, parallax, the depth sandwich where the writing passes behind the molecule, the pinned story, and the counting figures.',
      'Anyone who has asked their device to reduce motion gets the finished page with no movement at all.',
      'Fixed the campus hint printing "&plus;" where a plus sign belonged.',
    ],
  },
 {
    version: '1.33.0',
    date: '2026-12-29',
    headline: 'A new typeface, a live molecule, and the room each chapter happens in across the top of it.',
    items: [
      'The app has its own typeface now. The menu, the buttons, the headings and the labels are set in Manrope, a modern face made for screens, instead of following whatever you had chosen for reading - which is what made the app look like a printed journal. Every reading font is still there to choose from under Settings, Appearance.',
      'Sumatriptan succinate is drawn live on the dashboard, turning gently. Put a finger on it and turn it yourself. It is drawn from the same atoms the campus is laid out on; carbon dark, nitrogen blue, oxygen red, sulfur amber.',
      'Each chapter screen opens with the room it happens in - the front wall of the real render - with a way straight into that room from the corner of it.',
      'Cards lift into place as you reach them instead of all being there at once. If your device is set to reduce motion, nothing moves.',
    ],
  },
  {
    version: '1.32.0',
    date: '2026-12-29',
    headline: 'Look closer inside a room, and no more black screen while one opens.',
    items: [
      'Inside a room you can now look closer: pinch with two fingers, or use the + and \u2212 buttons at the top right. The labels stay on the things they name.',
      'A room that is still loading says so and counts the walls in, instead of showing black. Six walls at about half a megabyte each take a moment on a phone.',
      'The campus map stays smoother while you pinch it, and the sharp picture is now decoded out of the way rather than on the screen you are moving.',
      'Every chair in every room faces the table or desk it belongs to. Several rooms had them turned away.',
      'The sumatriptan succinate model in the pavilion is lower and smaller, so you can see the room over it instead of only it.',
    ],
  },
  {
    version: '1.31.0',
    date: '2026-12-29',
    headline: 'The whole campus is open: all twelve rooms, and the old building retired.',
    items: [
      'Every wing is finished. Materials, Quality by design, UV calibration, Stability, DoE and Analysis have joined Preformulation and the pavilion, so all twelve rooms can be walked into from the campus.',
      'The old five-floor 3D lab has gone. Each of its floors is now a room of the campus, rendered properly, and nothing in it was lost - the same screens open from the same places.',
      'The app is much smaller to install: 7.8 MB instead of 21.6 MB, because 13.6 MB of that was the old building.',
      'If the old lab was your home screen, the app now opens on the campus instead.',
    ],
  },
  {
    version: '1.30.1',
    date: '2026-12-29',
    headline: 'The campus holds up when you zoom into it.',
    items: [
      'A second copy of the campus at twice the width, for each of day, dusk and night. Zoomed in, the windows, railings and paving now have edges instead of dissolving into grey.',
      'It is not part of the install. It is fetched the first time you zoom past about a third in, and kept from then on, so the app downloads no more than before unless you actually look closely.',
    ],
  },
  {
    version: '1.30.0',
    date: '2026-12-29',
    headline: 'The campus moves, and the wings are named on it.',
    items: [
      'The campus you arrive at can be pinched, dragged and zoomed. It could not before: the dark sheet laid over the foot of the picture, which keeps the words readable, was taking every touch before it reached the campus.',
      'Zoom buttons, on both campus screens. Pinching worked on the Outside page already and still read as a photograph that would not move, because nothing on it said otherwise.',
      '"Fit" now shows the whole campus, not just the part that fills the screen - which on a phone held upright is most of it.',
      'Naming the wings works before you go in, says how many rooms of each wing you can walk into, and opens that wing when you touch it.',
      'The Materials store is finished: you can walk into it from the campus.',
    ],
  },
  {
    version: '1.29.1',
    date: '2026-12-29',
    headline: 'The finished rooms are named on the campus page, not hidden in the picture.',
    items: [
      'EVERY FINISHED ROOM IS NOW A BUTTON WITH ITS NAME ON IT, on the campus page under the picture. Before this the only way in was to touch the right building among two dozen on an aerial view: on a tablet that is a small dot among many, and the laboratory looked as though it had not been built at all.',
      'THE OLD FIVE-FLOOR BUILDING SAYS WHERE THE LABORATORY WENT. It is still in the menu, so it is still where you look first - its floor list now tells you the laboratory is being rebuilt outside, and offers the rooms that are finished.',
      'A ROOM NO LONGER ARRIVES WITH A BLACK BAND DOWN THE SIDE. At a few viewing angles the browser quietly refuses to draw a wall it is only catching the edge of. The entrance hall hid it, because the wall behind it is black anyway; a lit room does not. Each room now arrives at an angle checked to be whole, and every room is measured on arrival from now on.',
    ],
  },
  {
    version: '1.29.0',
    date: '2026-12-29',
    headline: 'You can walk into the first rooms of the laboratory.',
    items: [
      'TWO WINGS ARE BUILT INSIDE. Preformulation has two rooms - the wet bench, where a batch is weighed, hydrated, gelled and sprayed, and the instrument room next door, where it is measured. The succinate pavilion has two places to stand: at the shelves in the library, and at the supervision table.',
      'YOU WALK IN FROM THE CAMPUS. Touch a building on the site and, where the inside has been built, "Walk in" stands you in it. From one room of a wing you can walk straight through to the other.',
      'THE THINGS IN THE ROOM OPEN THE WORK DONE ON THEM. Touch the water bath and the simulated nasal fluid records open; the rheometer opens rheology; the shelves open your references; the spray rig opens spray performance. Each one is written as a position in the room in metres, the same metres the room was built from, so what you touch is what is actually there.',
      'IT IS NIGHT INSIDE, ALWAYS, WITH THE LIGHTS ON. However bright it is outside, a laboratory with daylight pouring through it is not the room you work in at two in the morning. Through the glass you now see the rest of the campus lit across the grounds, with the mountains dark behind it.',
      'THE ROOMS ARE FURNISHED LIKE WORKING LABORATORIES, not showrooms: trolleys parked where they were last pushed, gas cylinders chained to the wall, a flammables cabinet, extraction arms over the benches, waste and glass and sharps bins, a step stool nobody put away.',
      'THE PICTURES ARE NOT PART OF THE INSTALL. A room is about a megabyte of renders and none of it is needed to sign in or record a result, so it is fetched the first time you walk in and kept from then on - which means it still works offline afterwards without making the first install carry four megabytes it may never show you.',
      'Thirteen new checks on the rooms, including one that reads the Blender files the rooms were built from and fails if the app thinks you are standing somewhere the camera was not, and a browser walk-through of all four.',
    ],
  },
  {
    version: '1.28.0',
    date: '2026-12-28',
    headline: 'Your own pictures hang above the doors, and they stay on your device.',
    items: [
      'THE APP OPENS OUTSIDE, ON THE CAMPUS. The whole site - the structural formula of sumatriptan succinate, built - fills the screen, and you go in from there, the way you arrive at a building rather than appearing inside it. Day, dusk and night are all there to arrive in.',
      'THEN THE ENTRANCE, THEN YOUR DOOR. Going in puts you in the hall with the two doors; touching yours asks for your passcode. Refreshing the page in a tab you have already come in by leaves you where you were - you did not go back out to the lawn.',
      'THERE IS A LIT FRAME ABOVE EACH DOOR in the entrance hall, and you choose what hangs in it: a picture of you above yours, a picture of your supervisor above theirs. Appearance is where you pick them, change them or take them down.',
      'A PICTURE IS HUNG ON THE WALL, NOT STUCK ON THE GLASS. It sits in the room with the frame, so when you turn to look at a door the picture turns and narrows with the wall it is on, the way a real one would.',
      'THE PICTURES NEVER LEAVE YOUR DEVICE. They are not in the published app, not in your backup, and not sent anywhere. The hall itself is rendered with both frames empty and lit; your copy is laid into the frame by the app as it draws.',
      'THEY ARE THE ONE THING THIS APP KEEPS WITHOUT ENCRYPTING IT, and the reason is not laziness: the hall is the sign-in screen, so a picture hanging in it has to be drawn before anybody has typed a passcode, and a key that exists before the passcode is not a key. A face is not a result, and anyone who can read the storage can already see the device it is on.',
      'NOTHING IS DRAWN AS A PERSON ANYWHERE. The little door symbol that stood on each sign-in card has gone too; what is on a card now is the picture you chose, or just your name.',
      'Thirteen checks on the room itself, including two new ones that work out where a picture lands and prove it is inside its frame rather than beside it, with the ceiling clear of it.',
    ],
  },
  {
    version: '1.27.0',
    date: '2026-12-28',
    headline: 'You sign in standing in the entrance hall, and there is nobody in this laboratory.',
    items: [
      'THE SIGN-IN SCREEN IS NOW A ROOM. The entrance hall - burgundy and black, twenty-four metres to the ceiling, with the structural formula of sumatriptan succinate cut into the end wall - is a full 360 degree photograph you can turn round in by dragging. Six pictures, one for each direction, rendered properly rather than drawn.',
      'YOU SIGN IN BY TOUCHING YOUR DOOR. There are two: yours and your supervisor\u2019s, ten metres tall, either side of the molecule. Touching one turns you to face it and asks for that person\u2019s passcode. The plain list of names is still there underneath for a keyboard or a screen reader.',
      'UNLOCKING WALKS YOU INTO THE HALL, so for a moment you are standing in the room rather than looking at a menu, and the doors become the way on - yours into the campus, your supervisor\u2019s into the weekly forms. This happens when you open the app, not when it has locked itself while you were away: being thrown back to the front door in the middle of writing up a batch would lose the screen you were on.',
      'THERE IS NOBODY IN THIS APP ANY MORE. Two portraits hung above the doors, filled from photographs. They are gone, and so is everything that put them there: the frames, the code that loaded an image, the argument that carried the path, the thirteen figures standing in another room, and the two helpers in the drawing library that made a person at all. Above each door now is the work done beyond it, cut into a lit plate - RESEARCHER, SUPERVISOR - with a tall slot of light above it. A test fails the whole build if a person ever reappears.',
      'ROLES, NOT NAMES, ON ANYTHING RENDERED. This app is published on the open web. A face, or a real person\u2019s name, baked into a picture that is published on the open web is a permanent public address carrying it, and one of those two faces was never the author\u2019s to publish.',
      'THE ROOM IS DRAWN WITHOUT LOADING ANYTHING. The sign-in screen is the first thing the app draws, before a passcode can even be typed, so the hall is laid out with the browser\u2019s own 3D transforms rather than a graphics library - no quarter-megabyte download standing between you and your notebook.',
      '2,842 tests and a new set of browser checks that walk the room in all six directions, because a cube map that is inside out looks perfectly normal in a screenshot of a dark room - left and right were mirrored and up and down were swapped the first time this was built, and the checks caught both.',
    ],
  },
  {
    version: '1.26.0',
    date: '2026-12-28',
    headline: 'The campus is the front door, and a new version no longer waits for you to notice it.',
    items: [
      'THE APP OPENS ON THE CAMPUS OUTSIDE. The whole site is the structural formula of sumatriptan succinate, and you now arrive at it instead of having to find it in the menu. The dashboard and the 3D lab are both still there, and either can be made the first screen again in Appearance.',
      'YOUR DEVICE IS MOVED ACROSS ONCE. Changing what a new installation does reaches nobody who already has the app, because the choice saved on your phone was made before the campus existed. So each device is moved over the first time it opens this version - and the move is written down, so that if you afterwards pick the dashboard, it stays the dashboard.',
      'A NEW VERSION IS NOW TAKEN WHILE THE APP IS LOCKED, without being asked. At the lock screen there is nothing part-written and nothing to lose, so there is nothing to ask about. This is the difference between a fix being published and a fix being on your phone: the bar asking you to restart is easy to miss on a small screen, and pressing Later hid it for good, so the app could sit on an old version for weeks with nothing on screen explaining why nothing had changed.',
      'WHILE YOU ARE WORKING IT STILL NEVER INTERRUPTS. The bar appears, says what it is, warns you if something is part-written, and waits. That has not changed and will not.',
      'THE CAMPUS IS RENDERED AT 3840 BY 2160, in day, dusk and night, and the picture zooms to four times by scrolling, pinching or double-tapping - far enough to read the mullions on a curtain wall and the plant on a roof. The buildings stay pinned where they belong at any magnification.',
      'THE CANAL NO LONGER RUNS THROUGH THREE BUILDINGS. It was forty-two metres wide because forty-two looked right; it is measured from the buildings now, and the campus refuses to build if any tower stands in it.',
      '2,833 tests, 21 campus checks and 32 deployment checks, including a real one that publishes a new version while a locked app is sitting there and proves the app takes it by itself with nobody pressing anything.',
    ],
  },
  {
    version: '1.25.0',
    date: '2026-12-26',
    headline: 'Ten procedures had steps to follow and nowhere to write them down.',
    items: [
      'The analytical chapter can now be recorded as you run it. Identity, pH-solubility, compatibility, the UV assay and the HPLC assay had fifty-one steps between them and not one result box, so every number had to be carried to the section afterwards on paper or in your head.',
      'Making the simulated nasal fluid, in vitro release, ex vivo permeation, the in vivo study and the QbD risk assessment got their boxes too.',
      'Ex vivo permeation now has a field for the thickness of each piece of tissue and for whether its barrier was intact before dosing. Nasal tissue varies more than anything else in that experiment, and a flux measured on a piece that was never checked is not a measurement of the formulation.',
      'Every list of choices in a result box is now identical to the list in the field it fills. Seventeen were not, so a box could offer a word the section had no way to store.',
      'The test that guards this used to check a hand-written list of procedures. Ten were missing from the list, which is why none of this failed. It now checks every procedure, with no list to forget.',
    ],
  },
  {
    version: '1.24.0',
    date: '2026-12-26',
    headline: 'The iPhone could never find a new version. Now it asks.',
    items: [
      'THIS IS WHY THE APP STOPPED CHANGING ON YOUR PHONE. The offline copy was registered once, when the page first loaded, and then never asked again whether a newer one existed. On a laptop that is survivable, because you reload all the time. On an iPhone it is fatal: an app on the Home Screen is FROZEN when you leave it and RESUMED when you come back, so the page never loads again, so the question was never asked. A new version could sit on the server for weeks while the phone showed the old one, with nothing looking broken.',
      'THE APP ASKS FOR ITSELF NOW: when it opens, every half hour, and - the one that matters on a phone - every time you come back to it. It skips the question when there is no network, because being offline is the normal way to use this app and not a fault.',
      'DEVICE CHECK NOW SAYS WHICH VERSION IS RUNNING, with a button to ask for a new one on the spot, and tells you what to do if an iPhone is still stuck on an old one.',
      'OUTSIDE: THE MOLECULE IS NOW THE FIRST THING IN THE MENU, above the 3D lab, instead of being the last line under How it looks. It is the building, not a preference about appearance, and under five groups of menu items it could not be found at all.',
      '12 tests on the version check, including the two that matter: that coming back to the app asks, and that being offline skips instead of failing.',
    ],
  },
  {
    version: '1.23.0',
    date: '2026-12-26',
    headline: 'The building outside is sumatriptan succinate, and you can see it now',
    items: [
      'You said you could not see the molecule, and you were right: the campus shaped like sumatriptan succinate had been designed, but it was never in the app. The app opened straight inside the reception of a building whose outside you never saw. THE CAMPUS IS IN THE APP NOW \u2014 Outside: the campus, in the menu under HOW IT LOOKS, and from the reception desk, which is where the front doors are.',
      'THE PLAN IS THE STRUCTURAL FORMULA, drawn to scale and then built. Every atom of sumatriptan succinate is a building: the indole core in the middle is the bench, the amine arm east is the device laboratory \u2014 the arm that takes the proton is where a formulation becomes a dose \u2014 and the sulfonamide arm west is the safety wing. The succinate sits across water with NO BRIDGE TO IT, because there is no bond: a salt is two separate ions, and a number crosses that water only once it has been checked against its source.',
      'It opens FROM THE AIR, in daylight. The approach is the better picture, but from the ground this reads as a campus and nothing more; the whole point of the plan is only legible from above, which is exactly what you could not see. There are five places to stand, three times of day, and a button that names the wings with the chemistry each one stands for.',
      'TOUCHING A BUILDING OPENS THE WORK DONE IN IT. The analytical tower opens UV and calibration, the fluid room opens the calcium budget, the atrium opens the design of experiments, the library and the evidence room and the submissions desk open the pavilion across the water. Twenty-four of the twenty-nine buildings open a screen; the other five are link bridges and the sample stores, which hold things rather than records.',
      'THE SUPERVISOR\u2019S OFFICE IS NAMED BY ITS JOB, not by a person. The name belongs in the supervision records inside your notebook, where it is encrypted, not in a label in a public repository. A test checks that it stays that way.',
      'A device that cannot run 3D is not a broken app: the campus is written out in words instead, wing by wing, and every building in that list still opens. Nothing is downloaded either \u2014 every texture is drawn when the view opens \u2014 so it works with no signal at all, like the rest of the app.',
    ],
  },
  {
    version: '1.22.0',
    date: '2026-12-26',
    headline: 'Chapter One becomes evidence, the thesis gets a spine, and there are now three gates',
    items: [
      'An introduction is judged on one question, and it is not whether it reads well: why THESE objectives and not seven others? Written as prose that question cannot be checked by anyone, including you. There are now three sections that make the chain a structure instead \u2014 PRIOR ART (one record per study, with the field that matters: what it did NOT settle), GAPS IN THE LITERATURE (one record per hole, numbered, with the studies that reveal it), and OBJECTIVES (each naming the gap it closes and the sections of your notebook that will close it).',
      'THE GAPS WALL reads that chain in both directions and asks the three questions nobody asks of their own introduction: is there a gap you identified and then never answered, is there an objective with no gap behind it, and is there an objective whose evidence sections are still empty? None of them is an error \u2014 each has a perfectly good answer \u2014 but it is better to give it now than in a viva.',
      'THE WHOLE THESIS, subsection by subsection. Chapter readiness has a new tab holding the shape a formulation thesis usually takes: 1.1 to 1.11, 2.1 to 2.8, results, the discussion laid out 4.1 to 4.10, and the conclusions. Each subsection names the sections of your notebook that feed it and says where it stands. Nothing in it is compulsory and nothing is written into your notebook \u2014 it exists so that something missing shows up as missing rather than as nothing at all. It also marks the twenty subsections you could be drafting tonight, from reading alone, without a single result.',
      'THE SUBMISSIONS DESK. The part between a finished Chapter Five and a thesis the registry accepts: eleven preliminary pages in the order they are bound, each with the thing that goes wrong with it; ten format rules to copy from YOUR handbook, because the app has not read it and will not pretend to; and a length budget per chapter against what is drafted. It separates the pages you could do today \u2014 several of which need somebody else\u2019s signature, which is the reason to start now \u2014 from the four that can only be finished last.',
      'THERE ARE NOW THREE DECISION GATES, not one. Gate 1 was already there: which candidates are worth making design batches of. GATE 2 asks which design batches are fit to carry into the full evaluation panel, which is months of work per batch \u2014 and treats a batch that fails as a point on the edge of your design space rather than as a deletion. GATE 3 asks whether the optimum the model predicted is real when you actually make it, putting predicted and measured side by side against the prediction interval before the word \u201coptimised\u201d is written anywhere. All three run on the same engine and obey the same rule: nothing stores a verdict and there is nowhere to type one.',
      'THE CALCIUM BUDGET, in the nasal calculators. Low-acyl gellan gels because calcium bridges the carboxylates on neighbouring chains, the nose supplies that calcium, and it does not supply much. The sum compares what the fluid delivers at your dilution against what bridging the polymer stoichiometrically asks for \u2014 and, if you have measured a critical ionic concentration, against that too. When theory and measurement disagree it reports the disagreement rather than choosing, and it never claims a gel will form: only the bench settles that.',
      'The seventeen sourced evaluation methods that were written into the app and reachable from nowhere are now on the DoE evaluation tab, in full, with their locators. Evidence you cannot open is worse than evidence you do not have.',
      'All three new screens go into the whole-thesis PDF, under one switch you can turn off.',
    ],
  },
  {
    version: '1.21.0',
    date: '2026-12-26',
    headline: 'Bawar\u2019s Lab: five floors, two ways in, and people who walk with you',
    items: [
      'The laboratory is a building now. The ground floor is the reception: the clock with today\u2019s date, the coffee bar, the seats, and the screen that opens the dashboard, the materials, the project, the floors and your progress. The first floor holds the library, the meeting room and the writing room. The second is the preformulation laboratory, a bench for every step. The third is the design of experiments laboratory, with the batches that passed, every evaluation and the stability chambers. The fourth is analysis.',
      'The lifts take you between the floors, from the Floors button or by touching the lift doors. Each floor has its own map and its own list, so nothing needs the 3D view to be reached.',
      'Every bench opens the section it belongs to, with its written procedure beside the boxes its readings go in. The benches are named by your own notebook, so renaming a section renames its bench.',
      'The lab asks who is opening it. Dr. Bawar opens everything. Dr. Huner has a passcode of his own, which you give him in Settings: everything opens for him to read, and he can write in messages, meetings and tasks, and the supervision forms. Settings also makes an encrypted copy of the notebook for his own device; it is that moment\u2019s notebook and does not follow what you write afterwards.',
      'Your references stand on the library shelves, in order by title, A to Z. Touch one and it opens. An empty shelf means an empty Library: nothing is invented.',
      'Bawar walks in the lab with you, and when Dr. Huner is the one who signed in, Bawar welcomes him and walks beside him. They are characters built in a 3D program; no photograph of either of you is in the app. If your device prefers less movement, they stay out of it.',
      'The Tour button walks you through the floor you are on, place by place. The Map button shows the plan and a plain list of everything, for when you know what you want.',
      'The labels tell you what needs you: how many things are due today, and when a backup is late. If you prefer the plain dashboard as your home screen, choose it at the top of Appearance.',
      'The pictures of all five floors are stored inside the app and work with no internet. The two people are fetched the first time they are shown and then kept on the device as well.',
    ],
  },
  {
    version: '1.20.0',
    date: '2026-12-25',
    headline: 'Spot measurements is gone, and the partition coefficient has a proper home',
    items: [
      'You asked what Spot measurements was for, which turned out to be the right question. It was the app\u2019s very first section, from when the whole of preformulation was one free-form box, and it had been kept rather than deleted on the grounds that it still did a job no stage did.',
      'Checked properly, that was no longer true. Of the eight studies it offered, SEVEN already had a stage built for them: appearance, melting point, FTIR and DSC are asked for on the material\u2019s own record in Materials as received; solubility belongs to Sumatriptan concentration; the wavelength and the calibration curve belong to the UV chapter. Keeping both meant half your DSC traces could end up in one place and half in the other, with no way to tell which set was complete.',
      'THE PARTITION COEFFICIENT, the one thing with nowhere else to go, is now in \u201cpH profile: solubility and stability\u201d \u2014 which is where an ionisable drug\u2019s partition belongs. It asks for three things: log P of the free base, which is a property of the molecule; log D against pH, which is what is actually in your bottle; and how you obtained the number, because shake-flask, HPLC and a calculated value do not agree and a reader cannot tell them apart from the figure alone.',
      'That makes three curves in one subsection, and it carries the trade-off that matters for a nasal formulation: for a base, the pH that dissolves the most drug is usually the pH that lets the least of it cross. There is a box for what the number means for YOUR formulation, which is where the sentence justifying the DDM belongs.',
      'NOTHING IS REMOVED FROM YOUR NOTEBOOK AUTOMATICALLY. If you have Spot measurements with work in it, the app lists it, says what replaced it and why, and will not touch it \u2014 it offers to clear a retired section only while it is completely empty, and re-reads the count itself at the moment of removal rather than trusting the list it was given. Move what you want to keep into the stage it belongs to, then clear it yourself.',
      'The app no longer asserts a partition value of its own anywhere, and a test checks that: the help says what to expect of a hydrophilic base, and asks you to cite the paper if you take a figure from the literature.',
    ],
  },
  {
    version: '1.19.0',
    date: '2026-12-25',
    headline: 'The menu is six short lists instead of one long one',
    items: [
      'You said months ago that the app was getting crowded, and we fixed it by folding sections into Library, Quality by Design, UV, Preformulation and DoE. That worked \u2014 but the TOOLS heading then quietly grew to twenty-six lines, from "Preformulation" at the top to "Lock now" at the bottom, with a stopwatch, the backup and the music in between. Nothing could be found by looking at it, only by reading from the top.',
      'It is six headings now, in the order the work actually happens: CHAPTERS (the parts of the thesis), AT THE BENCH (what you open with your hands busy), CHECKING, WRITING UP, YOUR NOTEBOOK, and HOW IT LOOKS. The longest list under any one of them is six lines.',
      'Nothing was taken away. A test holds the full list of screens as it was before and fails if one goes missing, and another checks that every line still points at a screen that exists.',
      'A heading with only one section under it is now dropped \u2014 "METHODS" above a single line was a label with a label above it \u2014 and that section shows as a plain line instead. BUT ONLY IF THE APP WROTE THE HEADING. One you typed yourself is kept however few sections are under it, because it is how you have chosen to think about your own work, and it returns by itself the moment a second section joins it.',
      'The supervisor chat stays out of the menu entirely until you switch it on, which is unchanged and is tested.',
    ],
  },
  {
    version: '1.18.0',
    date: '2026-12-25',
    headline: 'Gelation and spray tests belong to any sample, not only to gellan',
    items: [
      'The gellan work is three subsections now, not one. "Gellan solutions: the ladder" is the polymer by itself \u2014 how each rung was made, and what the solution is like. "Gelation in simulated nasal fluid" is what nasal fluid does to a sample. "Spray performance" is whether it comes out of a pump.',
      'THE REASON FOR THE SPLIT. Gelation in nasal fluid and spray performance are not gellan tests. You run both on the combination matrices, and again on every design batch. While they were blocks of fields inside the gellan section, they could only ever be recorded for a rung of the ladder \u2014 a matrix tested the same way had nowhere to put its result, and could never be shown beside the rung it came from.',
      'Both of those sections now start by asking WHICH SAMPLE THIS IS, and offer you a grouped list: the ten rungs of the ladder, the combination matrices, and the formulation batches once they exist. A group with nothing in it is not offered, so formulation batches stay out of the list until there are some.',
      'The record is then titled by the sample, so a list of nasal-fluid results reads as a list of samples rather than a column of dates. If you delete the sample later, the result stays and says plainly that the sample is no longer in the notebook, rather than showing you an identifier.',
      'Two measurements that used to fall into the notes now have fields of their own: how long a sprayed film held on a warm wet surface, and how far it ran before stopping.',
      'Nothing was lost in the split. Every field that was on the combined section is on one of the three, and a test pins that whole list so it stays true.',
      'If your notebook already has the old combined section, the Preformulation page offers the two new ones to add, and the "bring sections up to date" button clears the moved fields from the gellan record \u2014 but only where every one of them is empty. A field with so much as one measurement in it is kept exactly where it is.',
    ],
  },
  {
    version: '1.17.0',
    date: '2026-12-25',
    headline: 'Your notebook can finally catch up with the app',
    items: [
      'THE BUG BEHIND EVERY "nothing has changed". This app writes your sections once, when the notebook is first set up, and never rewrites them \u2014 that is what stops an update reaching into work you have already done. But it meant that every improvement since your notebook was made landed in the app and never on your screen. Sections renamed to tell two studies apart, fields removed because another section already held them, descriptions rewritten to say which of two similar things this one is: none of it arrived. You were right to say the chapter looked the same. It was.',
      'There is now one button that closes the gap, on the Preformulation page, the DoE page and Add / edit sections: "Bring N sections up to date". It lists every change in words BEFORE it does anything \u2014 each rename as old name to new name, each field it would add or remove, and why.',
      'What it will not do, and is tested not to do: it never changes or deletes a record; it only removes a field that is empty in every record of that section, and a field holding so much as one measurement is kept and reported as kept, with the reason; a section you made yourself is never touched; a field you added yourself is never touched; a field you renamed yourself keeps your name for it. The section id never changes, so every record stays attached to its section.',
      'It is one step, so a single Undo puts the whole notebook back the way it was.',
      'The empty sections the app has replaced are cleared by the same button, and a replaced section that still holds work is listed and left alone for you to empty yourself.',
      'Tested the only way that proves anything: the browser suite restores a backup built to look like a notebook from before the rewrite, presses the button, and checks that the new names arrived, the old ones went, and a measurement sitting in a field that was nearly removed is still there.',
    ],
  },
  {
    version: '1.16.0',
    date: '2026-12-25',
    headline: 'The preformulation chapter, audited against the whole app',
    items: [
      'The stages are in the order the work is done. "Materials as received" was being shown fifth, after the gellan ladder and the pH work: you characterise what arrived before you make anything out of it. The chapter now runs materials, components, gellan, drug, pH, binding, matrix, and on to the decision gate, which really is last.',
      'The section called just "Preformulation", sitting in the list among the real stages, is gone from the chapter. It was the free-form section the app started with, from before the chapter had any structure, and among fourteen purpose-built stages it read as a fifteenth that nobody could name. It was not deleted: it still does a job no stage does \u2014 one measurement and its replicates, belonging to no stage \u2014 so it is called "Spot measurements" now and sits under Methods.',
      '"Drug and polymer interaction" and "Drug and excipient compatibility" are not the same study, but the names gave you no way to tell. They are now "Drug\u2013gellan binding and release" (does the drug stick to the polymer, and does that slow its release \u2014 a physical question, answered in an afternoon) and "Chemical compatibility: the 8-week stress study" (does an excipient destroy the drug \u2014 a chemical question, answered over eight weeks at 40 \u00b0C and 75 % relative humidity). Each description now points at the other.',
      '"What carries into the design" sounded exactly like what a decision gate does. It is now "Design factors and ranges", and it says in its first line that it is not the gate: the gate answers WHICH candidates go through, one record per candidate; this answers WITH WHAT RANGES, one record for the design.',
      '"Materials as received" has stopped asking for the expiry date and where the certificate of analysis is filed. Both live on the material\u2019s record in Materials & inventory, and the Material field is now a real link to that record rather than a list of names typed again. The one warning the certificate field carried \u2014 check it against your own DSC onset, because when they disagree one of them is about a different batch \u2014 now sits on the DSC onset itself.',
      'The pH profile and Sumatriptan concentration sections each say what the other one is for, because both measure solubility and it was fair to wonder why there were two. One draws the curves across pH to choose a formulation pH; the other asks how much dissolves in the media you will actually use, and whether the dose fits in a nasal volume.',
      'Checked and found to be no duplicate: there is one gellan section, not several, and it already covers hydration and nasal-fluid gelation in one record per rung; the component screen does not include gellan, so it does not repeat the ladder; the physical stress battery is a different thing from product stability; and container compatibility, microbial quality and the preservative challenge each answer a question nothing else in the app asks.',
    ],
  },
  {
    version: '1.15.0',
    date: '2026-12-25',
    headline: 'Three tabs, not twenty-four \u2014 and the sections the app replaced can finally go',
    items: [
      'You asked for three parts under DoE. The strip was showing all twenty-four sections, with the three parts lost at the front of it, and "Formulation batches" appearing twice: once as a part, once as the section of the same name directly beneath. The strip is now the three parts and nothing else.',
      'Preformulation had the same problem and worse: nineteen sections in the strip, with "Gellan method" sitting above "Gellan testing" and "Drug concentration" above "Sumatriptan concentration", which read as duplicates even though they are not. That strip is now its three written chapters only.',
      'The sections have not gone anywhere. Each part of DoE lists the sections it holds, with a line saying what each is for and how many records are in it. Preformulation lists its sections on the plan, the same way. A section page still shows the three parts above it, with the part it belongs to lit up, so there is always one tap back to the chapter.',
      'The card under "Formulation batches" no longer repeats that heading. It says what it opens: "Open the 12 records", or "Write down your first batch" when there are none.',
      'NOW THE REAL CAUSE. This app writes its sections once, when a notebook is first set up, and never rewrites them. That is deliberate \u2014 it is what stops an update from reaching into work you have already done. But it has a cost nobody sees until a notebook is a few months old: when a section is replaced by a better one, the old one never leaves on its own.',
      'That is why your notebook still has "Gelation time" and "Gelation temperature", months after you asked for them to go, and "Gellan solutions", which was replaced by Gellan testing in Preformulation. They went from the app that day. They stayed in your notebook because nothing in the app had any way of saying so.',
      'Add / edit sections now says so. It lists every section in your notebook that this app has replaced, what replaced it, why it went, and how many records are in it \u2014 so you can check each one against your own memory of the project instead of taking the app\u2019s word for it.',
      'A section that is EMPTY can be removed with one button, all of them in a single write, so one Undo puts them back. A section with anything written in it is NEVER offered for removal and this app will not touch it, even if something asks it to. It is shown with a note of where that work belongs now, and you move it and delete the section yourself when you are satisfied nothing is left. Losing a measurement to tidy a menu would be the worst thing this app could do.',
      'The whole of that was tested on a real notebook: an old one is built, backed up, restored into a fresh notebook, and the replaced sections are found and cleared \u2014 with the one holding a measurement surviving all of it.',
    ],
  },
  {
    version: '1.14.0',
    date: '2026-12-25',
    headline: 'The DoE chapter: batches, their evaluation, and the analysis, in one place',
    items: [
      'Formulation comes after preformulation, and until now it was scattered. There is now one menu entry, DoE, with three parts along the top: Formulation batches, Evaluation, Analysis. Everything already built has moved under it; nothing was rebuilt and nothing was lost.',
      'The three parts are plain menu headings, which means you can move any section between them yourself, from Add / edit sections, without asking for code. Type "Evaluation" on a section and it appears under Evaluation.',
      'The decision gate now hands its survivors over. On Formulation batches the app lists every formulation the gate judged as carry or conditional, you tick the ones you want, and it writes a batch record for each, with the composition copied across and a note of which gate decision it came from. A formulation the gate rejected is not offered. Nor is one it has not judged: not yet known is not the same as good enough, and making a batch of it would quietly turn one into the other.',
      'Every batch now carries its own copy of how it was made. One button loads the written preparation procedure into the batch as real, tickable steps, and once there, they are that batch\u2019s own: editing them records what you actually did on the day, and the master procedure in Experimental steps is left alone. The button is withdrawn the moment a batch has steps, so it can never overwrite work you have already done.',
      'The batch record asks the things that decide whether a gellan batch worked at all, because each one is in the procedure\u2019s own list of critical parameters: which water (tap water carries the calcium and magnesium that gel gellan prematurely), the hydration temperature, how long it stood before use, whether the pH was adjusted, and whether it is a placebo.',
      'It also asks how the batch is kept and until when: the container, the storage condition, light protection, a use-by date, and whether a retained sample was taken. A retained sample is worth a great deal three months later when a result looks strange and you want to re-test the actual batch.',
      'Batches with a use-by date now appear on the dashboard\u2019s "Expiring soon" card beside the materials. Evaluating a batch past its use-by is the same mistake as using a reagent past its expiry.',
      'There is a field for deviations from the procedure, which is not the same as a batch with none. A thesis that records what went wrong is more believable than one that records nothing.',
      'A gap the literature search found and the app had nowhere for: nasal residence time. It is the one claim an in situ gel exists to support \u2014 that it stays on the mucosa longer than a solution does \u2014 and there was no section for it. There is now, under Evaluation.',
      'That section asks which of the three approaches you used, and does not treat them as equal: gamma scintigraphy in a living subject is the strong evidence; a tilted excised mucosa with a tracked marker is the common laboratory substitute; washing the formulation off at intervals measures release and calls it retention, which is weaker. It also insists on a control, because a retention figure on its own says nothing \u2014 the number only means something next to the plain solution.',
      'The ranking of those approaches, and the section built from it, are reasoned from the logic of the test, not copied from a document this app has read. It says so on the section, and it offers you no citation for it, because inventing one would be worse than offering none.',
      'The analysis part gathers what was already there and scattered: release kinetics, the response surface and desirability, the confirmation batch with its prediction interval, PK, IVIVC and PBPK, the cross-check against another program, and the figures.',
      'The last real duplicate in the app is gone. "Methods & protocols" came with the app at the start; "Experimental steps" was built later and does everything it did and more. Every one of the older section\u2019s ten fields had a home in the newer one, and the two sat one line apart under the same heading. New notebooks now get only the one with real steps.',
      'If your notebook has both, the Add / edit sections screen offers to move your methods across. Nothing is thrown away: the old steps are a paragraph of text rather than numbered steps, and guessing where one step ended would put a wrong instruction in a method, so the paragraph is carried over labelled as what it is, for you to rewrite when you want to. It happens in one write, so a single undo puts it all back.',
    ],
  },
  {
    version: '1.13.0',
    date: '2026-12-25',
    headline: 'Spray content uniformity: the app counts the tiers, so you do not have to',
    items: [
      'Delivered dose uniformity was a CRITICAL quality attribute in your QbD chapter with no measurement anywhere in the app. The decision gate could never judge it, because nothing fed it. That is now closed.',
      'Shot weight, which the app already recorded, says how much LIQUID the pump throws. It says nothing about how much drug is in it. Spray content uniformity is the measurement a patient actually receives, and it is a different test.',
      'Add it on Spray performance and dose uniformity. Press one button and ten containers are laid out, each sampled at the beginning and at the end of its life. Type the amount found and the percentage of label claim appears beside it.',
      'The acceptance rule comes from the FDA nasal spray guidance, section III.F.1(g), and it is unusual in being fully specified with numbers — and TIERED, which is why doing it by hand goes wrong. No more than 2 of 20 outside 80 to 120 % of label claim; none outside 75 to 125 %; both the beginning mean and the end mean within 85 to 115 %.',
      'Between 3 and 6 outside the inner band is NOT a failure. The guidance lets you test 20 more containers, and the app offers the button at exactly that point and nowhere else. The second tier is then judged over all 60 determinations together, the first 20 included, against no more than 6 outside.',
      'One determination outside 75 to 125 % ends it, at either tier, however good the other nineteen are. The app fails it immediately — before it has even finished counting, because no amount of further measuring can undo it — and tells you to look at the pump, the actuator or the angle the container was held at, which is where a single wild spray comes from.',
      'The two means are a condition in their own right. A batch where every determination sits inside 80 to 120 % still fails if a mean drifts past 115 or below 85. When the beginning and end means differ, the app says so, and says what that pattern means: the container emptying unevenly, or the drug settling.',
      'Nothing stores a verdict. There is nowhere in the panel to type one. The decision is worked out again from the determinations every time it is shown, on screen and in a printed report, so correcting one number re-decides the batch instead of leaving a stale conclusion behind.',
      'The decision gate now arrives with the uniformity limit filled in: the 85 to 115 % band, marked as coming from a guideline. It is the one part of the tiered rule a single gate row can hold, and the gate says so rather than pretending to judge the whole test.',
      'Also tells you what the panel can and cannot answer: it records how many sprays make up one determination, because that changes what a determination means and a reader cannot tell from the numbers.',
    ],
  },
  {
    version: '1.12.0',
    date: '2026-12-25',
    headline: 'The evaluation chapter audited against the FDA nasal spray guidance, and the menu tidied',
    items: [
      'The evaluation chapter now has sources. Until now every method in it was unreferenced in the record itself: the procedures carried their citations, but the RESULT could not say what it was measured against. Every one of the fourteen evaluation sections has a “Reference this method came from” field, and there is a dossier of sixteen sources behind the chapter.',
      'The sources are one real document, read rather than remembered: the FDA guidance on nasal spray and inhalation drug products, chemistry, manufacturing and controls, July 2002, with the section letter beside each point. It is United States guidance and it says of itself that it is nonbinding; the dossier says so too, because if your examiners work to the European Pharmacopoeia you need to say which you followed and why.',
      'Reading its list of recommended release tests against the app found six with nowhere at all to be recorded. All six now have a home, added to the section that already owns the measurement rather than as new sections.',
      'DEGRADATION PRODUCTS, the biggest gap. The app could record how much drug was there and never what it had turned into — though degradants are a critical quality attribute in your own QbD chapter, and you have a stability-indicating HPLC method written. Drug content now records the largest individual degradant, the total, every degradant at 0.1 % or more by name, and the mass balance. It also asks, as a plain checkbox, whether the method was ever shown to separate a degradant from the parent: without that, an assay of 99 % is not what it appears to be.',
      'PRESERVATIVE ASSAY, which is not the preservative challenge. The challenge is microbiology and it is in the microbiology chapter; the assay is chemistry, and the guidance wants criteria at release and through shelf life. A preservative that passed its challenge at release is no use if it has adsorbed onto the gellan by month six.',
      'NET CONTENT by minimum fill, PARTICULATE MATTER (expected for solutions, not only suspensions), and the CONTAINER AND CLOSURE as part of the appearance test — the pump components and the texture inside the container, not just the colour of the liquid.',
      'WEIGHT LOSS ON STABILITY, in more than one orientation. The seal has a different job upright and inverted, so the guidance asks for both. Upright alone is the arrangement that hides a leak. Leachables from the plastic and rubber go on the same record.',
      'A drug content result can now be linked to the calibration record it was read against. A concentration is only as good as the curve behind it.',
      'Removed the last gelation temperature in the app, a field inside Stability. Its section went in the previous release for the same reason: an ion-triggered gellan gel does not have one. What Stability follows instead is whether the gel still sets with nasal fluid after storage, and how long it takes.',
      'THE MENU IS TIDIED. Seven sections never had a heading — Methods & protocols, Experimental steps, Formulation batches, Characterisation package, Supervisor, Supervision forms, Meetings & tasks — so they collected at the bottom under “Sections” while everything else was filed. They now sit under Methods, Evaluation and Supervision.',
      'Because a section lives in your notebook rather than in the app, a new heading cannot reach a notebook that already exists. So the Sections screen offers a button, and it only ever fills in a BLANK heading: one you chose yourself is never overwritten, and nothing you have written down is touched. Press it once and the menu is filed.',
    ],
  },
  {
    version: '1.11.0',
    date: '2026-12-25',
    headline: 'Three sections fewer, and nothing lost: the Evaluation overlaps resolved',
    items: [
      'DELETED "Gelation temperature". An ion-triggered gellan gel does not have one \u2014 it gels when it meets the ions in nasal fluid, not when it reaches a temperature. The section even said so in its own description while still asking you to fill it in. A field that cannot be measured is worse than no field: somebody eventually writes a number in it.',
      'DELETED "Gelation time". Eight fields doing, less well, what Gellan testing already does with the nasal fluid time course: graded at every rung, at four fluid strengths, at eight time points. The bench panel that used to feed it now writes into Gellan testing instead, so no reading loses its home.',
      'MERGED "Nasal mucosal safety" into "Irritation screening", which is now "Mucosal safety and irritation". They were one question asked twice \u2014 does this harm the lining of the nose \u2014 and the only thing that genuinely differed was the stage, which is now the first field: screening a component, the formulation itself, or repeated exposure.',
      'The merge closes a real gap. Ciliary beat frequency existed only in the Evaluation section, so the preformulation chapter had no way to record the one measurement that matters most for a nasal product. It is in the preformulation chapter now: baseline, during exposure, after washing, and recovery within an hour.',
      'The recovery series is the one that decides tolerability. Cilia that slow during exposure and come back are a tolerable product; cilia that do not come back are not. Only the after-washing measurement tells the two apart, and the field says so.',
      'The group list keeps "Formulation without the enhancer" \u2014 the comparison that shows whether any damage is the enhancer\u2019s doing or the polymer\u2019s, and the one a reviewer asks for.',
      'KEPT, deliberately: Ion-triggered gelation, Viscosity, Mucoadhesion, pH and Spray performance. They record work on formulated batches with instruments, which is not what the preformulation screens measure, and deleting them would have cost real data.',
      'A new test walks every bench panel in the app and fails if any of them points at a section that no longer exists. Deleting a section silently breaks the panels that fed it, and nothing on screen would have told you: the reading would simply have gone nowhere.',
    ],
  },
  {
    version: '1.10.0',
    date: '2026-12-24',
    headline: 'The decision gate: the app decides which formulations go into the design',
    items: [
      'New last subsection of Preformulation: Decision gate. One record per candidate formulation. Press “Load the quality attributes from my QbD work” and every critical quality attribute arrives with how critical it is and how it is measured. You set the limit for each, enter what you measured, and the app decides.',
      'There is nowhere in the gate to type a verdict, and no verdict is stored. The decision is worked out again every time it is shown, so a report you printed last month and the screen today cannot disagree — and correcting one number re-decides the whole gate instead of leaving a stale conclusion in an appendix.',
      'One failed CRITICAL attribute rejects the candidate on its own. That is what critical means: the product fails the patient without it, so no number of passes elsewhere compensates. The app says which attribute drove the rejection and why nothing was weighed against it.',
      'A critical attribute with no limit set, or with no measurement, leaves the gate UNDECIDED rather than letting it pass. An attribute with no limit cannot be met, because there is nothing to meet. This is the honest answer and the one that sends you back to the bench.',
      'Most limits arrive deliberately empty. There is no pharmacopoeial monograph for an in situ nasal gel, so almost none of these attributes has a number to copy — they are yours to set and defend. The app pre-fills only the drug assay interval, and even there it tells you to confirm it against the monograph you work to. Filling in a plausible-looking number would have turned your decision into the app’s guess.',
      'An attribute that genuinely cannot be judged yet can be marked out of scope WITH a reason. That keeps it off the decision and on the record, which is different from leaving it blank and different again from pretending it passed.',
      'The gate asks whether the limits were set before the measurements. Setting a limit after seeing the result is the commonest way a go/no-go gate stops being one, and the app cannot prevent it — only ask, and record your answer.',
      'The whole gate goes into the PDF with its verdict, its reason, and every criterion beside what was measured.',
      'Fixed a duplicate in Materials as received: melting point was asked for twice, in two fields that even disagreed about the published value. One field now, and it says the reported melting points disagree between sources rather than picking one.',
      'The microbiology work now uses the app’s purpose-built microbiology panel instead of the plain grid it had. The panel works out log reductions from your counts and re-judges them whenever it is shown; the grid could only store numbers. The panel had been in the app all along with no section using it.',
    ],
  },
  {
    version: '1.9.0',
    date: '2026-12-24',
    headline: 'Five subsections the regulators ask for, and two duplicates removed',
    items: [
      'Preformulation has a new subsection, Microbial quality and preservative. The European Pharmacopoeia requires an aqueous nasal preparation in a multidose bottle to contain a preservative unless the product preserves itself or you can justify leaving it out, and it requires you to show BOTH that you needed one and that it works. There was a full written procedure for this in the app and nowhere at all to record it; now there is.',
      'That subsection asks the awkward question first. Benzalkonium chloride is the usual nasal preservative and it is positively charged; gellan is negatively charged. They are likely to stick to each other and ruin both. The section asks about charge, then whether the gel survives the preservative, and only then starts the 28 day challenge test - so you find that out in an afternoon rather than a month.',
      'The 28 day challenge is one table, not twenty boxes. One button lays out a row for each of the five organisms the pharmacopoeia names and a column for days 0, 7, 14 and 28.',
      'New subsection: Drug and polymer interaction. Sumatriptan is positively charged at nasal pH and gellan is negatively charged, so they will interact. No study of this particular pairing was found anywhere in the literature, which the app says plainly - it is your finding to make, not a result to repeat.',
      'New subsection: Container and device compatibility. How much drug the bottle and the pump quietly take out of solution, measured against glass held alongside, and whether the gel still gels afterwards.',
      'New subsection: pH profile. Solubility against pH and stability against pH as two separate curves, because the pH that dissolves best and the pH that keeps best need not be the same one.',
      'New subsection: What carries into the design. The ranges and fixed values your design of experiments will start from, written down and dated before the first design batch is made.',
      'Materials as received now has somewhere to say what the DSC, FTIR and XRD traces actually SHOWED, instead of only attaching the files. Certificates of analysis stay in Materials and inventory; the new field just points at them.',
      'Each component alone now asks which side of the critical micelle concentration your enhancer sits on, what it does to the gel, and for haemolysis against concentration.',
      'Two duplicates removed. "Gellan solutions" under Evaluation described itself as the polymer on its own before any drug - which is exactly what Gellan testing does - so it is gone. "Each component alone" no longer offers gellan either, so the ten-rung ladder is asked for in one place and one place only.',
    ],
  },
  {
    version: '1.8.0',
    date: '2026-12-24',
    headline:
      'Sumatriptan concentration: what dissolves, what the dose needs, and whether it is still a solution three days later.',
    items: [
      'A new Preformulation subsection, Sumatriptan concentration: how much the drug dissolves in each medium that matters, what concentration the dose actually needs, and whether the chosen solution is still a solution three days later. One record per medium, so the five solubilities sit side by side.',
      'It leads with the arithmetic, because that is where a thesis on this drug goes wrong. The FDA injection label states the equivalence outright and twice - 8.4 mg of sumatriptan succinate equivalent to 6 mg of sumatriptan, and 5.6 mg to 4 mg - a factor of 1.400. So a dose written as 20 mg means weighing 28.0 mg of the salt. Weigh 20 mg of the salt and you have made a 14.3 mg dose while writing 20 mg: a 29 % error no later statistic will catch. The app now keeps the basis as well as the number, and converts.',
      'A live calculator turns dose, basis and spray volume into the concentration the vehicle must carry, then compares it with what you measured. Start it where the marketed product sits and it returns the finding this whole subsection turns on: 20 mg in 100 microlitres is 200 mg/mL as base but 280 mg/mL as the succinate, at or above everything the succinate is reported to dissolve. The marketed spray does not use the succinate - it uses sulfuric acid to make a different salt. That may mean the marketed dose is simply not reachable here, and finding that out is a result.',
      'The published figures disagree, and the app says so rather than averaging them. One product monograph gives about 101 mg/mL in water at 20 degrees; another has been reported at 200 mg/mL at 25. Both cannot be right to better than twofold, which is why you measure it. Two of the three FDA nasal labels also say the free base is very slightly soluble while the third copies the salt wording onto it.',
      'Solubility nearly halves between a bench and a fridge - about 101 mg/mL at 20 degrees against 54 at 4 - so the working concentration has to be safe at the cold end. There is a cold challenge for exactly this, and the calculator flags anything above two thirds of saturation as tight.',
      'The USP descriptive scale is laid out with each band converted into mg/mL, and it notes that "readily soluble", the phrase on the FDA label, is not a USP term at all.',
      'Nine shake-flask steps and four for choosing the concentration, each with its source. They insist on solid left over at the end - without it the number is a lower bound dressed up as a result - and on showing equilibrium rather than assuming it. Phase separation is named as the place the method goes wrong in both directions: hard centrifugation overstates solubility by carrying colloids over, filters understate it by adsorbing drug.',
      'The 0, 24 and 72 hour hold is ONE grid per record: a row per time point, columns for clarity, pH, assay against time zero, and colour. Any visible precipitate fails outright, a pH move over half a unit fails, and assay under 95 % of time zero fails. The pH limit is stated in units rather than the 10 % the literature uses, because pH is a logarithm and 10 % of 5.5 is 0.55 units.',
      'Two duplicates removed. "Solubility and the calibration" held both the solubility work and a second copy of the UV calibration; the calibration already has its own section, so that section is gone and its real content - saturation solubility, the dose it needs, filter loss, proof of saturation - moved here. The drug colour-over-three-days field on "Each component alone" is gone too, since the hold grid covers it.',
          ],
  },
  {
    version: '1.7.0',
    date: '2026-12-24',
    headline: 'Gellan testing: the polymer alone, 0.1 to 1.0 % w/v, from how to make each rung to whether it will go through a pump.',
    items: [
      'A new first subsection under Preformulation holding the whole gellan-only ladder. Before a single design-of-experiments batch is made, the polymer on its own has to be understood: in the finished formulation gellan, drug, enhancer and mannitol all move at once, so a sprayability failure there cannot be pinned on any of them.',
      'Three subsections became one. Gellan hydration trials, Gelation screening and Spray feasibility were each running their own version of the same ladder. There is now exactly one.',
      'Ten rungs of 0.1 %, bracketing the published window at both ends. The nasal literature sits between about 0.2 and 0.5 % w/v, and the ends of the ladder are not padding - they are where the behaviour changes, and a ladder that covers only the window cannot show you the edges of it.',
      'Eight preparation steps, written to be followed with the bottle in your hand. Three independent nasal in situ gel papers agree on 90 °C with stirring and cooling to room temperature; they do not agree on the hold time, which runs from 20 minutes to an hour. Where they agree the app states it; where they disagree it says so and tells you to follow the endpoint instead.',
      'The traps are named with the step: % w/v is grams per 100 mL of FINAL solution, so make up to volume cold in a volumetric flask; sprinkle the gum onto a vortex rather than tipping it in, because a lump gels on the outside and seals dry powder inside; a rung with fisheyes is discarded, not strained, because you no longer know its concentration; and a rung that sets solid while cooling is a real, reportable result, not a failed preparation.',
      'Ten evaluation tests: appearance and clarity, pH, osmolality, sol viscosity, gelation capacity on the three-step vial scale from the risperidone gellan work, time to gel, viscosity after gelation, gel strength, mucoadhesion, and retention on a tilted surface. The two judged tests get a second observer and a written endpoint, because "when it gels" means different things to different people.',
      'Eight sprayability tests, taken from the FDA nasal spray guidance read directly for this chapter: priming and repriming, shot weight consistency, spray pattern with dye coverage area, plume geometry, droplet size distribution, tail-off near container exhaustion, number of actuations per container, and weight loss.',
      'The FDA numbers are quoted exactly where the guidance gives them: individual sprays within ±15 % of the target weight and the mean within ±10 %; an ovality range of 1.00 to 1.30 as its own worked example; D10, D50, D90, span and the percentage of droplets below 10 µm.',
      'And the app refuses to invent the numbers the guidance does not give. There is no standard priming count to copy - the guidance requires you to establish "the number of sprays recommended to prime or reprime the unit" yourself. There is no named spray-pattern distance either; it requires data showing your distance discriminates best.',
      'Tail-off is what answers low fill weight, and it is nearly always skipped. Keep weighing every actuation past the labelled number until the bottle is empty: the guidance says these studies "help determine if the target fill and any proposed overfill of the containers are justified", and it allows weighing instead of an assay for solution formulations, so no analysis is needed.',
      'The gelation test in simulated nasal fluid is written out step by step, and recorded as ONE grid per batch: a row for each nasal fluid strength (25, 50, 75 and 100 % of the standard recipe) and a column for 30 s, 1, 2, 5, 15, 30 and 60 min, plus the time it first became a gel. One tap lays the whole table out. Nothing is entered twice.',
      'Both things have to vary. How much nasal fluid the sol meets decides whether it gels at all - a formulation that only sets at equal volumes is a laboratory artefact, because the nose holds very little. When it sets decides whether it was any use. A gel that forms in ten seconds at quarter-strength fluid is a different formulation from one that needs an hour at full strength, and only a time course tells them apart.',
      'It stops at an hour, on purpose. A tube not gelled by 60 minutes is recorded as not gelled - mucociliary clearance has carried the dose away long before then, so an overnight gel written down as a gel is the most misleading number this test can produce.',
      'And it names the two ways the test is quietly ruined: stirring after the sol and the fluid meet, which breaks the structure as it forms, and tilting a tube repeatedly, since every tilt is itself a small experiment.',
      'Preformulation is one menu entry now, not two. A free-form section called Preformulation sat one line away from the Preformulation workbench; the section is "Preformulation notes" and both live under the one hub, as the Library, Quality by Design and UV and calibration already do.',
      'Every source says what it actually contains, not just where to find it - the most useful column in a reference table and the one usually left out.',
    ],
  },
  {
    version: '1.6.0',
    date: '2026-12-24',
    headline: 'UV and calibration: its own section, with the method worked out and the curve analysed as you type.',
    items: [
      'A new section for the assay that underpins every number in the thesis. Four screens: what the literature says, the wavelength you find in each medium, the stock and aliquots worked out for you, and the curves you have built.',
      'The published UV methods for sumatriptan disagree about the wavelength: 282 nm, 226, 228, 220, 230. The app explains why, and the explanation is the useful part. Sumatriptan is an indole, and the indole chromophore has two bands, not one. Both are genuine. Which a paper reports sets its working range, which is why one method works from 1 to 12 micrograms per mL and another from 21 to 39.',
      'It argues for the longer band for this formulation, and says why: below about 240 nm the buffers and the surfactant absorb, and gellan gum SCATTERS light, which a spectrophotometer cannot tell from absorbance. You pay in sensitivity. For a nasal gel carrying milligrams per mL that is a price worth paying.',
      'The wavelength table keeps the literature value and your own measured value in separate columns, on purpose. A value you measured is data; a value you copied is a citation.',
      'The stock and aliquot planner: set the stock, the range and how many standards, up to fifteen, and it gives the volume to take for each one. It flags an aliquot too small to pipette accurately, a standard stronger than the stock, and a top standard that would read above 1 absorbance.',
      'Type the concentrations and absorbances and the line appears as you go: the equation, r squared, the graph, a residual plot, every standard read back off the line, confidence intervals on the slope and intercept, and estimated detection and quantitation limits.',
      'It also runs the test that r squared cannot: a lack-of-fit F test. A visibly bent calibration still returns r squared of 0.999, because the range dominates the arithmetic. The F test asks the sharper question and catches it.',
      'And it checks the placebo against a standard at your wavelength, which for a gellan and surfactant formulation is most of what UV can say about specificity.',
      'UV and calibration is one menu entry, not two, with the section folded in beneath it - the same arrangement as the Library and Quality by Design.',
    ],
  },
  {
    version: '1.5.0',
    date: '2026-12-24',
    headline: 'The Quality by Design chapter is written out for you, with the source beside every line.',
    items: [
      'Quality by Design used to be two empty tools waiting for you to type your targets in. It now opens on the chapter itself, written for this formulation only: the target product profile, sixteen quality attributes, the material attributes of all six components, nine process parameters, thirteen ranked risks, and the control for each one.',
      'Every single line names the source it came from, and says what kind of source that is: a guideline, an approved product, a published study, or an argument made here with no paper behind it. The last kind is marked deliberately. Those are the ones you have to defend in a viva, and knowing which they are is what makes them defensible.',
      'Press "Show every source" to open all of them at once, for checking or for printing. On paper they are always open, so a printed chapter carries its citations.',
      'The chapter warns about the three things that would quietly wreck this formulation: benzalkonium chloride would gel it in the bottle, citrate would chelate the calcium the gel needs, and phosphate would precipitate it. All three are the choices a formulator reaches for first.',
      'The design space is deliberately left empty. It is the one part that has to be measured on your own polymer and your own pump, so the factors and responses are set out and the answer is left to your experiments.',
      'Quality by Design is now one menu entry instead of three. Experimental design and your own QbD records fold in underneath it, with a strip of tabs along the top, exactly as the Library works. Nothing was moved or deleted: change a section\u2019s heading in Add / edit sections and it leaves again.',
    ],
  },
  {
    version: '1.4.0',
    date: '2026-12-24',
    headline: 'Seven lines in the menu became one: Library, with subsections.',
    items: [
      'The menu had grown to one flat list of more than thirty entries. Seven of them were the written side of the thesis seen from different angles, so they are now subsections of a single Library.',
      'Library holds: References, Materials & inventory, Lab notebook, Thesis writing, Import references, Citations, Thesis builder and Chapter readiness. A strip along the top of each one lets you move between them in a single tap.',
      'Nothing was moved or rewritten. Every entry is exactly where it was, under the same section, with the same history \u2014 only the way in has changed.',
      'References are no longer typed by hand. Export them from the journal page or your reference manager and bring the file in, and the authors, the year, the journal and the DOI arrive already correct. For the odd one with no file to export, such as an old book chapter, there is still a form on the Import references screen.',
      'The section holding them is now called References rather than Library, so that Library means the whole thing. If yours still says Library you can rename it in Fields.',
      'A section belongs to the Library because its menu heading says so, so you can move one in or out in Add / edit sections without any code.',
    ],
  },
  {
    version: '1.3.0',
    date: '2026-12-23',
    headline: 'The music is rewritten. It is actual music now, and the pieces differ from each other.',
    items: [
      'The old composer started a seven second note every two and a half seconds, so two were always sounding at once \u2014 and because the line only ever moved one step at a time, the two sounding together were neighbouring notes. Two neighbouring notes held together is the harshest interval in music, and the app was producing them continuously. That was the awkward noise.',
      'It also made every piece sound identical: the modes were real and completely inaudible underneath it.',
      'Now there is one long note at a time over a held drone, which is how the music these modes come from is actually played. Each note lasts four to seven seconds \u2014 longer than before, not shorter \u2014 and runs right up to the next one, so the line is seamless.',
      'The notes are arranged in phrases that go somewhere: a phrase sets off, arches up and comes to rest on the tonic or the fifth, then takes a breath while the drone carries on underneath.',
      'And every minute or two the piece moves to a new section \u2014 the line lifts an octave, drops one, or opens out. Over ten minutes it does not repeat.',
      'The seventeen pieces now differ in every way, not just the mode: notes from three and a half to seven seconds, tonics more than an octave apart, five different instruments (a reed, a pad, a plucked string, a struck wooden bar, a bell), and a drone on the tonic or on the tonic and the fifth.',
      'Two older bugs were found by measurement on the way. Every pad note rang for at least four and a third seconds no matter how long it was asked for, which is what made notes pile up; and a note could be skipped by a note that had itself been skipped, which tore ten second holes in the middle of phrases.',
      'Six new tests hold all of this down, including one that proves no piece ever plays two notes of the tune at once, and one that refuses to let two pieces be built the same way.',
    ],
  },
  {
    version: '1.2.1',
    date: '2026-12-23',
    headline: 'The music was too quiet to hear. Fixed, and seven calmer pieces added.',
    items: [
      'The music played at about a fifteenth of a normal level, which on a phone speaker is nothing at all. It is now eight times louder and starts the moment you press play, rather than fading up from silence over several seconds.',
      'There is a bar on the Music screen showing the sound actually coming out. If it moves, the app is making sound and the problem is between the app and your ears; if it does not, it is the app. There was no way to tell those apart before.',
      'And a panel listing what silences a phone. The first item is the one that catches everybody: on an iPhone the silent switch stops a web page making any sound at all, whatever the volume says, and nothing in a web page can even detect that it is set.',
      'Seven more pieces, all of them slower and quieter than the ones before: Still water and Breathing room on five notes that cannot clash, Saba, Ajam, Hijazkar, Long road, and Night bench for working very late. Eight pieces are now marked as the quietest and sit at the top of the list.',
      'Clean room was silent four fifths of the time and a quarter the loudness of everything else. It now has a quiet bed under its bells.',
      'The tests had a ceiling on how loud a note could be and no floor, and the browser checks asked the app whether it was playing instead of listening to it. Both are fixed: every piece must now be above a set level and must sound at the moment it starts, and a browser check reads the meter rather than taking the app at its word.',
    ],
  },
  {
    version: '1.2.0',
    date: '2026-12-23',
    headline: 'Something behind the page, and something to listen to.',
    items: [
      'There is now a layer behind the whole app, and what it draws comes out of your own thesis: the junction zones that make gellan gum set, the ring sumatriptan is built around, release curves, the turbinates as a cast drawing shows them, a spray plume, or plain graph paper. Three strengths. It is drawn rather than photographed, so it takes the colour of whichever palette you pick.',
      'It can never get in the way: it takes no clicks, it is hidden from a screen reader, and it is never printed, so no figure reaches your examiner with gel ribbons across it.',
      'Music, with a Music screen in the menu and one button in the top bar that stops it from anywhere. It never starts by itself, and it stops the moment the app locks.',
      'Ten pieces are built in, and there is no audio file in the app at all - each is a page of numbers the browser performs while you listen, which is why they work with the network off. Several are built on the modes of the music you already listen to: maqam Rast, Bayati, Kurd, Hijaz and Nahawand, the Persian dastgah-e Shur and a Turkish makam. Those use intervals that are not on a piano, and the app works them out itself rather than rounding them to the nearest key.',
      'For everything else there is a library you fill from your own device. Tag each file with a language - Kurdish, Arabic, Persian, Turkish, English - a kind and a singer, and the playlists are built from those. The title and singer are guessed from the file name, so adding forty songs is not forty pieces of typing.',
      'Your music is encrypted like your results, titles and singers included. It is deliberately left out of your backups: a backup you keep for years should be your work, not four hundred megabytes of songs.',
      'Nothing about what you play leaves the device. No cover art, no artist lookup, no "now playing" - and a check in the privacy tests that breaks the build if anyone ever adds one.',
    ],
  },
  {
    version: '1.1.0',
    date: '2026-12-23',
    headline: 'Eight places where the app was still guessing, and now is not.',
    items: [
      'The shelf life bench follows ICH Q1E properly. It asks how many batches the readings came from, runs the analysis of covariance that decides whether those batches may be combined at all, and where they may not, reports the shortest batch rather than the flattering pooled line. Until you answer, it says what is unanswered instead of ticking conditions off.',
      'A measurement table can now be typed in whatever unit the instrument showed you, the same as a single number could. Enter a release profile in minutes when the field is kept in hours and the whole column is converted as it saves.',
      'A figure now says when an axis has no unit on it, or carries one the app does not recognise, before the figure goes into the thesis.',
      'A response surface says the same about its factors and responses, and catches a range that cannot be right - a percentage above 100, a negative mass, a low and high that are the same number.',
      'The number check no longer reports a worked-out number as missing. A results chapter is largely made of numbers nobody recorded - the mean across three batches, the drop in assay over a year - and the app now shows the arithmetic behind them. It only claims this when the arithmetic comes out exactly, only compares values of the same measurement, and always reports a drift from something you actually measured ahead of any arithmetic.',
      'A chapter can be told which sections it is built from, instead of the app guessing from the wording. Tick the boxes and the guessing stops.',
      'Every supervision form can be handed in as one Word file or one PDF, oldest first, one form per page - and that file reads back in, week by week, so the handed-in copy is also a backup.',
      'Excel workbooks open directly in Import measurements, with no saving as CSV first - which is the only way to do it on a phone. Empty columns stay empty instead of shifting everything after them, and dates come back as dates.',
      'The chapter readiness screen now refreshes when you change something, instead of showing whatever was true when you opened it.',
    ],
  },
  {
    version: '1.0.0',
    date: '2026-12-22',
    headline: 'The release check: safe to trust with a thesis.',
    items: [
      'Your work can leave the app at any time in plain formats: a folder of CSV and JSON files, your photographs, and the PDF reports, readable in fifty years without this app.',
      'The passcode is checked for strength as you type, a long passphrase is offered if you want one, and the paper recovery key is put in front of you on the first run.',
      'Every procedure is stamped "DRAFT — not validated by supervisor" until somebody signs or reviews it, on the screen and in every PDF.',
      'Every calculator carries a worked example with its source, and every statistic now says which test was used, how many readings went into it, and which assumptions were actually checked.',
      'Photographs keep a tiny copy for lists, so a notebook with hundreds of them stays quick, and a backup of a photo-heavy notebook no longer stalls.',
      'A new Device check screen lists the nine things only a real phone can prove, and keeps your answers.',
      'This screen: the version you are running, when it was built, and what changed.',
    ],
  },
  {
    version: '0.9.0',
    date: '2026-12-20',
    headline: 'Data safety first.',
    items: [
      'A bar on every screen says how old your last backup is, and turns red when it is too old.',
      'The app asks the browser to protect its storage from automatic clean-up, and says plainly whether the browser agreed.',
      'A backup is made and checked before the app ever changes how data is stored.',
      'The number of rounds between a guessed passcode and your data went from 600,000 to 2,000,000; an older notebook is re-locked with the new figure the first time it is opened.',
      'The supervisor conversation is off and out of sight unless you turn it on under Advanced.',
    ],
  },
  {
    version: '0.8.0',
    date: '2026-12-18',
    headline: 'Writing the thesis, not just filling it in.',
    items: [
      'A Word (.docx) thesis builder, so chapters come out ready to edit.',
      'Figures and tables are numbered and captioned for you.',
      'A methods section is drafted from the work you actually recorded.',
      'Photographs can be compared side by side at a fixed scale.',
    ],
  },
  {
    version: '0.7.0',
    date: '2026-12-16',
    headline: 'Trust: who checked what, and when.',
    items: [
      'Entries can be marked as checked against the source, with a list of what is still unchecked.',
      'Statistics can be cross-checked against R or Minitab, with the two sets of numbers side by side.',
      'A supervisor can sign off work offline, and the signature travels with the entry.',
      'Every change is written into a chain that shows if anything was altered afterwards.',
    ],
  },
  {
    version: '0.6.0',
    date: '2026-12-14',
    headline: 'At the bench.',
    items: [
      'A day planner that shows what is due today.',
      'Timers that keep counting while the screen is locked.',
      'Bench mode: big buttons, strong contrast, the screen kept awake, and voice notes for gloved hands.',
      'A deviation can be recorded against any step of a procedure.',
    ],
  },
  {
    version: '0.5.0',
    date: '2026-12-10',
    headline: 'The science behind the notebook.',
    items: [
      'Design of experiments: factorial, screening, response surface and mixture designs, with the analysis to match.',
      'A statistics toolkit that explains its answers in words as well as numbers.',
      'Nasal in situ gel calculators: osmolarity, tonicity, buffers, spray dose, permeation.',
      'Pharmacokinetics, IVIVC and a PBPK model, all worked out on the device.',
    ],
  },
];

export function currentVersion(): string {
  try {
    return typeof __APP_VERSION__ === 'string' && __APP_VERSION__ ? __APP_VERSION__ : 'unknown';
  } catch {
    return 'unknown';
  }
}

export function builtAt(): Date | null {
  try {
    const raw = typeof __BUILT_AT__ === 'string' ? __BUILT_AT__ : '';
    const d = raw ? new Date(raw) : null;
    return d && !Number.isNaN(d.getTime()) ? d : null;
  } catch {
    return null;
  }
}

/** The entry for a version, if this app knows about it. */
export function entryFor(version: string): ChangeEntry | undefined {
  return CHANGELOG.find((c) => c.version === version);
}

/** Compare two version numbers the ordinary way: 1.10.0 is newer than 1.9.0. */
export function compareVersions(a: string, b: string): number {
  // A part that is missing counts as zero, so "1.2" and "1.2.0" are the same
  // version and neither one throws the comparison off.
  const parts = (v: string) => {
    const [x = 0, y = 0, z = 0] = v.split('.').map((p) => Number.parseInt(p, 10) || 0);
    return [x, y, z];
  };
  const [a1, a2, a3] = parts(a);
  const [b1, b2, b3] = parts(b);
  return a1 - b1 || a2 - b2 || a3 - b3;
}

/** Everything that arrived after the version the person last saw. */
export function changesSince(seen: string | undefined, now = currentVersion()): ChangeEntry[] {
  if (!seen) return [];
  return CHANGELOG.filter((c) => compareVersions(c.version, seen) > 0 && compareVersions(c.version, now) <= 0);
}

/** The whole list as plain text, for keeping or sending. */
export function changelogText(now = currentVersion()): string {
  const lines = [`Thesis Lab — what changed`, `You are running version ${now}.`, ''];
  for (const c of CHANGELOG) {
    lines.push(`${c.version} — ${c.date}${c.version === now ? '  (the version you are running)' : ''}`);
    lines.push(`  ${c.headline}`);
    for (const i of c.items) lines.push(`  - ${i}`);
    lines.push('');
  }
  return lines.join('\n');
}
