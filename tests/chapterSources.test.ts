import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { ThesisDB } from '../src/core/db';
import { Vault } from '../src/core/vault';
import { chapterReadiness } from '../src/core/readiness';

const PASS = 'violet kettle maple otter';
const IT = 1000;
let n = 0;
const fresh = () => new Vault(new ThesisDB('chapsrc-' + ++n));

async function setup() {
  const v = fresh();
  await v.setup(PASS, IT);
  // A chapter whose wording mentions one section while reporting another.
  await v.create(
    'writing',
    {
      number: 3,
      chapter: 'Results',
      draft: 'Gelation was assessed. Rheology is discussed in the next chapter.',
      figures: '',
      tables: '',
    },
    'chapter',
  );
  return v;
}

describe('which sections a chapter is built from', () => {
  it('guesses from the wording when nothing is said', async () => {
    const v = await setup();
    const [r] = chapterReadiness(v);
    expect(r.feeds.every((f) => f.guessed)).toBe(true);
  });

  it('takes the student\u2019s word when they say it', async () => {
    const v = await setup();
    const rec = v.list('writing')[0];
    await v.update(rec, { ...rec.data, sources: ['Materials & inventory'] }, 'sources');
    const [r] = chapterReadiness(v);
    const pre = r.feeds.find((f) => f.sectionId === 'materials');
    expect(pre).toBeTruthy();
    expect(pre!.guessed).toBe(false);
    expect(pre!.reason).toMatch(/you listed this section/);
  });

  it('stops guessing entirely once anything is said', async () => {
    // A list that says one section means one. Adding a second from a passing
    // mention would undo the point of having been asked.
    const v = await setup();
    const rec = v.list('writing')[0];
    await v.update(rec, { ...rec.data, sources: ['Materials & inventory'] }, 'sources');
    const [r] = chapterReadiness(v);
    expect(r.feeds.every((f) => !f.guessed)).toBe(true);
    expect(r.feeds.map((f) => f.sectionId)).toEqual(['materials']);
  });

  it('goes back to guessing when the list is emptied', async () => {
    const v = await setup();
    const rec = v.list('writing')[0];
    await v.update(rec, { ...rec.data, sources: ['Materials & inventory'] }, 'sources');
    const again = v.list('writing')[0];
    await v.update(again, { ...again.data, sources: [] }, 'cleared');
    const [r] = chapterReadiness(v);
    expect(r.feeds.every((f) => f.guessed)).toBe(true);
  });

  it('matches a section by its id as well as its name', async () => {
    const v = await setup();
    const rec = v.list('writing')[0];
    await v.update(rec, { ...rec.data, sources: ['materials'] }, 'sources');
    const [r] = chapterReadiness(v);
    expect(r.feeds.map((f) => f.sectionId)).toContain('materials');
  });

  it('ignores a name that matches no section', async () => {
    const v = await setup();
    const rec = v.list('writing')[0];
    await v.update(rec, { ...rec.data, sources: ['Mass spectrometry'] }, 'sources');
    const [r] = chapterReadiness(v);
    // Nothing stated that exists, so the guess is still what is left.
    expect(r.feeds.every((f) => f.guessed)).toBe(true);
  });

  it('accepts a comma-separated string as well as a list', async () => {
    const v = await setup();
    const rec = v.list('writing')[0];
    await v.update(rec, { ...rec.data, sources: 'Materials & inventory, Lab notebook' }, 'sources');
    const [r] = chapterReadiness(v);
    expect(r.feeds.map((f) => f.sectionId).sort()).toEqual(['materials', 'notebook']);
  });
});
