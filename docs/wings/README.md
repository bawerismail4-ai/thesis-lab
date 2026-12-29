# Finishing the laboratory: six wings, six sessions, one app

This folder holds one build document per unfinished wing. Each is written so
that a coding session which has never seen this project can open it, follow it
from top to bottom, and end with that wing live in the app &mdash; without talking
to any of the other five.

## Why it is split up

Rendering a room takes a little over an hour of solid processor time, and there
are eight rooms left. Done one after another in one session that is most of a
night. Done in six sessions at once it is one long render.

The only reason that works is that **almost nothing is shared**. The hard part
of a room &mdash; where you stand, which way you face, what you can touch and what
each thing opens &mdash; is already written down, for all twelve rooms, in
`src/lab/rooms.ts`. It was written before the pictures existed, on purpose. A
session's job is to produce six `.webp` files and change one word from `false`
to `true`.

## The twelve rooms

| Wing | Room | Document | State |
|---|---|---|---|
| Preformulation | The wet bench | &mdash; | **done** |
| Preformulation | The instrument room | &mdash; | **done** |
| Succinate pavilion | The library | &mdash; | **done** |
| Succinate pavilion | The supervision table | &mdash; | **done** |
| Materials | The store | `01-materials.md` | **done** |
| Quality by Design | The design table | `02-qbd.md` | to render |
| UV and calibration | The calibration bench | `03-uv.md` | to render |
| Stability | The chamber room | `04-stability.md` | to render |
| DoE | The batching floor | `05-doe.md` | to render |
| DoE | The evaluation bench | `05-doe.md` | to render |
| Analysis | The chromatography bench | `06-analysis.md` | to render |
| Analysis | The writing desks | `06-analysis.md` | to render |

That is the thesis in order: materials, quality by design, calibration,
preformulation, the design of experiments, stability, analysis &mdash; and the
pavilion off to one side for the reading and the supervision.

## How to use these

Start one session per unfinished wing. Give each the contents of one document,
and nothing else. (Materials is already built, so `01-materials.md` is now a
record of how it was done rather than a job to hand out.) They do not need this README and they do not need each other.

`05-doe.md` and `06-analysis.md` each cover two rooms in the same wing,
because the two rooms are two standing points inside one circular drum: the
same model, furnished once, photographed from two places. Those two sessions
will take about twice as long as the other four.

## What each session may touch

- `public/wings/<room>-{f,r,b,l,u,d}.webp` &mdash; its own new files
- `src/lab/rooms.ts` &mdash; the `built:` and, if needed, `yaw0:` of its own rooms

Nothing else. In particular **no session touches the version number or the
changelog**: if six sessions each bump `package.json`, six sessions each
conflict. The version is bumped once, at the end, by whoever is last.

## When all six are in

One final pass, by one session:

1. `git pull`
2. check all twelve rooms are `built: true`
3. bump `package.json` and add one entry to `src/core/changelog.ts` covering the
   whole laboratory, not six separate entries
4. the full battery: `npx tsc -b`, `npx vitest run`, `npm run build`, then
   `test:rooms`, `test:hall`, `test:campus`, `test:browser`, `test:quality`,
   `test:backup`, `test:privacy`
5. retire the old five-floor building in `public/lab/` (about 8.4 MB) and the
   `#/lab` menu item &mdash; it was always meant to go once the wings landed
6. push, and run `test:rooms` against the live site

## The two rules that are not about rendering

This repository is public and it is a real person's thesis.

**No photograph of a person is ever committed.** Before any commit:

```bash
git status --porcelain | grep -iE "\.(jpg|jpeg|png|webp)$"
```

Only `public/wings/*.webp` renders may appear.

**No real name, email address or supervisor's name** goes into a file, a commit
message or a commit author. Before any commit:

```bash
bash scripts/privacy-check.sh
```

It looks for the shape of an email address in every tracked text file.
