/**
 * Working out what blocks each chapter, from what is actually in the vault.
 *
 * The judgement itself lives in calc/chapterBlocks.ts so it can be tested
 * without a database. This part does the gathering: which sections feed which
 * chapter, which of their entries are missing or thin, and which captions in
 * the chapter still have nothing behind them.
 */

import { listItems } from '../calc/lists';
import {
  namesSection,
  readinessSummary,
  sortBlocks,
  type ChapterBlock,
  type ChapterReadiness,
} from '../calc/chapterBlocks';
import { followBatches } from './flow';
import { isEmpty } from './records';
import { chapterSources, type ChapterSource } from './thesisSource';
import type { SectionSchema } from './types';
import type { Vault } from './vault';

/** Sections that hold experimental results rather than writing or admin. */
function resultSections(v: Vault): SectionSchema[] {
  return v.schemas().filter((s) => {
    if (s.id === 'notebook') return false;
    // A section holds results when it has numbers in it.
    return s.fields.some((f) => f.type === 'number' || f.type === 'replicates' || f.type === 'series');
  });
}

function feedsOf(chapter: ChapterSource, sections: SectionSchema[], v: Vault) {
  const feeds: ChapterReadiness['feeds'] = [];
  const text = `${chapter.title}\n${chapter.draft}\n${chapter.figures}\n${chapter.tables}`;

  // A hard link the student made themselves: a figure or table in this
  // chapter pointing at an entry. This is certain, not guessed.
  const linked = new Set<string>();
  for (const a of Object.values(chapter.saved)) if (a.recordId) linked.add(a.recordId);

  for (const s of sections) {
    const owns = linked.size > 0 && v.list(s.id).some((r) => linked.has(r.id));
    if (owns) {
      feeds.push({
        sectionId: s.id,
        sectionName: s.name,
        reason: 'a figure or table in this chapter points at an entry here',
        guessed: false,
      });
      continue;
    }
    const named = namesSection(text, s.name);
    if (named) {
      feeds.push({
        sectionId: s.id,
        sectionName: s.name,
        reason: `this chapter mentions \u201c${named}\u201d`,
        guessed: true,
      });
    }
  }
  return feeds;
}

/** What is holding every chapter up. */
export function chapterReadiness(v: Vault): ChapterReadiness[] {
  const sections = resultSections(v);
  const chapters = chapterSources(v);
  const { batches } = followBatches(v);

  return chapters.map((chapter) => {
    const feeds = feedsOf(chapter, sections, v);
    const blocks: ChapterBlock[] = [];

    // 1. Captions written with nothing behind them. The student has already
    //    said this figure belongs in the chapter; it just has no picture.
    const lines = [{ number: chapter.number, title: chapter.title, figures: chapter.figures, tables: chapter.tables }];
    for (const kind of ['figure', 'table'] as const) {
      for (const item of listItems(lines, kind)) {
        const saved = chapter.saved[item.text];
        if (!saved || (!saved.fileId && !saved.recordId)) {
          blocks.push({
            what: `${item.label} \u2014 \u201c${item.text}\u201d \u2014 has nothing behind it yet.`,
            why: 'You have written the caption, so the chapter expects it. It needs a picture or a set of data choosing for it.',
            weight: 'minutes',
            goTo: ['thesis'],
            goLabel: 'Choose it',
          });
        }
      }
    }

    // 2. Sections this chapter draws on that have no entries at all. This is
    //    the expensive kind: it means the experiment has not been done.
    for (const f of feeds) {
      const schema = sections.find((s) => s.id === f.sectionId);
      if (!schema) continue;
      const recs = v.list(schema.id);
      if (recs.length === 0) {
        blocks.push({
          what: `${schema.name} has no entries.`,
          why: `This chapter ${f.reason}, but nothing has been recorded there. The experiment still has to be run.`,
          weight: 'bench',
          goTo: ['s', schema.id],
          goLabel: `Open ${schema.name}`,
        });
        continue;
      }

      // 3. Entries that exist but are empty where it counts.
      const thin = recs.filter((r) =>
        schema.fields.some(
          (fd) =>
            (fd.type === 'number' || fd.type === 'replicates' || fd.type === 'series') &&
            isEmpty(r.data[fd.id]),
        ),
      );
      if (thin.length) {
        blocks.push({
          what: `${thin.length} ${thin.length === 1 ? 'entry' : 'entries'} in ${schema.name} ${thin.length === 1 ? 'is' : 'are'} missing a measurement.`,
          why: 'The entry exists but a number was never filled in, so it cannot go in a table or a mean.',
          weight: 'desk',
          goTo: ['s', schema.id],
          goLabel: `Open ${schema.name}`,
        });
      }

      // 4. Nothing checked by anyone else.
      if (recs.length && !recs.some((r) => (r as unknown as { verified?: unknown }).verified)) {
        blocks.push({
          what: `Nothing in ${schema.name} has been checked against the source.`,
          why: 'Unchecked numbers are the ones that turn out to be typed wrong, and it is a page of the thesis you cannot defend.',
          weight: 'desk',
          goTo: ['verification'],
          goLabel: 'Check them',
        });
      }
    }

    // 5. Batches stopped at a gate, which no amount of writing will clear.
    const stopped = batches.filter((b) => b.stoppedAt);
    if (stopped.length && feeds.length) {
      blocks.push({
        what: `${stopped.length} ${stopped.length === 1 ? 'batch is' : 'batches are'} stopped at a gate.`,
        why: `${stopped.map((b) => `${b.label} at ${b.stoppedAt?.name}`).join('; ')}. Nothing downstream of that gate can be reported for ${stopped.length === 1 ? 'it' : 'them'}.`,
        weight: 'bench',
        goTo: ['flow'],
        goLabel: 'See the batch flow',
      });
    }

    const sorted = sortBlocks(blocks);
    return {
      chapterId: chapter.rec.id,
      title: chapter.title || 'Untitled chapter',
      blocks: sorted,
      feeds,
      summary: readinessSummary(sorted),
    };
  });
}
