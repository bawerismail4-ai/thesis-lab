// The cinematic band: the app's opening scroll.
//
// WHAT IT IS COPYING, AND WHY
// The films you sent were all one idea: the page keeps moving while you
// scroll. In the property film the camera starts in cloud, descends to the
// city, finds the building, then goes inside one floor - and the writing
// changes as it travels. That works here better than it works for a block
// of flats, because the campus IS the thesis: sky, campus, wing, room, and
// the room is where the work is recorded.
//
// So scrolling this page flies you down into your own building.
//
// FOUR EFFECTS, ALL OFF ONE SCROLL LISTENER
//   descend   the campus grows as you scroll: the camera coming down
//   parallax  the picture drifts slower than the words over it
//   pinned    the molecule holds still while the story moves past it
//   count     figures count up once, as they arrive
//
// DARK, BECAUSE THE RENDERS ARE NIGHT RENDERS
// Every interior was lit as night with the lights on - that was decided
// early and it was the right call. A white page around a night render makes
// the render look like a hole. The dark comes from the pictures, not from
// fashion.
//
// EVERY FIGURE IS COUNTED, NONE INVENTED.

import { useEffect, useMemo, useRef, useState } from 'react';
import { useVault } from '../ui/store';
import { buildReport } from '../core/report';
import { chapterProgress } from '../core/progress';
import { Molecule } from '../ui/Molecule';
import { href } from '../ui/router';
import { drive, parallax, descend, fadeOut, lift, pinned, settle } from '../ui/scroll';
import { stillness } from '../ui/reveal';
import type { Mover } from '../ui/scroll';

const PARTS = [
  { t: 'Indole core', d: 'Benzene fused to pyrrole. The two fusion towers carry nine floors; five more stand around the atrium.' },
  { t: 'The atrium', d: 'The pyrrole ring encloses it. Five sides, five floors, the lift at its heart.' },
  { t: 'Amine wing', d: 'Dimethylaminoethyl. The proton sits here, and that is what makes it a salt.' },
  { t: 'Sulfonamide wing', d: 'Methanesulfonamide: a four-square graphite block under two oxygen domes.' },
  { t: 'Succinate pavilion', d: 'The other ion, never touching the building. A salt is two separate ions.' },
  { t: 'The approach', d: 'The avenue arrives from the south, between the water and the parterres.' },
];

/**
 * The seven stages of the thesis, in the order you will do them, each with
 * the room it happens in. This is the spine the whole page hangs on - the
 * giant stacked rows from the property film, except these rows are the
 * thesis plan, so the showpiece is also the main way you get anywhere.
 */
const STAGES = [
  { to: 'materials', label: 'Materials', shot: 'wings/materials-store-f.webp', d: 'Sumatriptan succinate, low-acyl gellan, DDM, mannitol. What you hold and where it came from.' },
  { to: 'qbd', label: 'Quality by Design', shot: 'wings/qbd-table-f.webp', d: 'The target profile and every limit a batch is judged against, each with its source.' },
  { to: 'uv', label: 'UV calibration', shot: 'wings/uv-bench-f.webp', d: 'The standard curve the whole assay rests on. Up to fifteen aliquots.' },
  { to: 'preformulation', label: 'Preformulation', shot: 'wings/preform-bench-f.webp', d: 'Gellan 0.1 to 1.0 % w/v against simulated nasal fluid, graded 0 to 4 at four time points.' },
  { to: 'doe', label: 'DoE batches', shot: 'wings/doe-batching-f.webp', d: 'The formulation batches themselves, and the full characterisation of each.' },
  { to: 'stability', label: 'Stability', shot: 'wings/stability-chambers-f.webp', d: 'What the formulation does over months, at each condition.' },
  { to: 'analysis', label: 'Analysis', shot: 'wings/analysis-hplc-f.webp', d: 'The numbers turned into findings, and the findings into chapters.' },
];

function Figure({ to, of, label }: { to: number; of?: number; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [n, setN] = useState(stillness() ? to : 0);
  useEffect(() => {
    if (stillness() || to === 0) { setN(to); return; }
    const el = box.current;
    if (!el) return;
    let done = false;
    const io = new IntersectionObserver((es) => {
      if (done || !es.some((e) => e.isIntersecting)) return;
      done = true; io.disconnect();
      const started = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - started) / 900);
        setN(Math.round(to * settle(t)));
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, [to]);
  return (
    <div className="pv-fig" ref={box}>
      <b>{n}{of !== undefined && <span>/{of}</span>}</b>
      <span className="pv-lab">{label}</span>
    </div>
  );
}

export function Cinema({ title, who }: { title?: string; who?: string } = {}) {
  const v = useVault();
  const report = useMemo(() => buildReport(v), [v, v.getVersion()]);
  const chapters = useMemo(() => chapterProgress(v), [v, v.getVersion()]);
  const done = useMemo(() => {
    const m = new Map<string, { done: number; total: number }>();
    for (const c of chapters) m.set(c.route, { done: c.done, total: c.total });
    return m;
  }, [chapters]);

  const sky = useRef<HTMLImageElement>(null);
  const skyInk = useRef<HTMLDivElement>(null);
  const mark = useRef<HTMLDivElement>(null);
  const sandBack = useRef<HTMLImageElement>(null);
  const sandWord = useRef<HTMLDivElement>(null);
  const shots = useRef<(HTMLImageElement | null)[]>([]);
  const story = useRef<HTMLDivElement>(null);
  const deep = useRef<HTMLImageElement>(null);
  const risers = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const m: Mover[] = [];
    // 1 THE DESCENT: the campus grows as you come down into it.
    if (sky.current) m.push(descend(sky.current, 1, 1.42));
    if (skyInk.current) m.push(fadeOut(skyInk.current, 0.5));
    // 2 THE WORDMARK: the name drifts across as you pass it.
    if (mark.current) m.push(parallax(mark.current, -0.22));
    // 3 THE DEPTH SANDWICH: background slowest, words next, foreground fastest,
    //   so the writing passes BEHIND the thing in front of it.
    if (sandBack.current) m.push(parallax(sandBack.current, 0.34));
    if (sandWord.current) m.push(parallax(sandWord.current, 0.12));
    // 4 THE STAGE ROWS: each render drifts behind its own giant word.
    for (const el of shots.current) if (el) m.push(parallax(el, 0.22));
    // 5 STORYTELLING: the molecule held while its story moves past it.
    if (story.current) m.push(pinned(story.current, (i) => setStep(i), PARTS.length));
    // 6 VISUAL EXPERIENCE: a lit plate, the live standing rising over it.
    if (deep.current) m.push(parallax(deep.current, 0.2));
    if (risers.current) for (const el of Array.from(risers.current.children)) m.push(lift(el as HTMLElement, 30));
    // The page gives up its side padding while the band is on it, so the band
    // can run edge to edge without a negative margin that never quite matches.
    document.body.classList.add('cinema-page');
    // While the opening shot is on screen the top bar goes dark over it.
    const hero = sky.current?.closest('section');
    let io: IntersectionObserver | undefined;
    if (hero) {
      io = new IntersectionObserver(
        (es) => {
          for (const e of es) document.body.classList.toggle('cinema-top', e.isIntersecting);
        },
        { threshold: 0.12 },
      );
      io.observe(hero);
    }
    const stop = drive(m);
    return () => {
      stop();
      io?.disconnect();
      document.body.classList.remove('cinema-top');
      document.body.classList.remove('cinema-page');
    };
  }, []);

  const started = chapters.filter((c) => c.done > 0).length;

  return (
    <div className="pv">
      {/* 1 - THE DESCENT */}
      <section className="pv-hero">
        <div className="pv-frame"><img ref={sky} src="campus/aerial-night.webp" alt="" /></div>
        <div className="pv-over" ref={skyInk}>
          <span className="pv-eyebrow">
            {who ? `${who} · ` : ''}MASTER&rsquo;S THESIS
          </span>
          <h1>{title || 'The whole thesis, one building.'}</h1>
          <p>Scroll to come down into it.</p>
        </div>
        <div className="pv-scroll">scroll</div>
      </section>

      {/* 2 - THE WORDMARK. One word, the width of the screen. */}
      <section className="pv-mark">
        <div className="pv-mark-word" ref={mark} aria-hidden="true">SUMATRIPTAN</div>
        <p className="pv-mark-say">
          Succinate salt. Low-acyl gellan gum that sets on the calcium already in your nose.
          Dodecyl maltoside to carry it across. Mannitol to keep it kind.
        </p>
      </section>

      {/* 3 - THE DEPTH SANDWICH. The words pass behind the molecule. */}
      <section className="pv-sand">
        <div className="pv-frame"><img ref={sandBack} src="wings/preform-bench-f.webp" alt="" /></div>
        <div className="pv-sand-word" ref={sandWord} aria-hidden="true">Every number,<br />counted.</div>
        <div className="pv-sand-front"><Molecule height={300} /></div>
        <p className="pv-sand-real">Every number, counted.</p>
      </section>

      {/* 4 - THE SPINE. Seven giant rows: the plan, and the way in. */}
      <section className="pv-spine">
        <h2 className="pv-spine-head">The plan, in order</h2>
        {STAGES.map((st, i) => {
          const p = done.get(st.to);
          return (
            <a className="pv-stage" key={st.to} href={href(st.to)}>
              <div className="pv-frame"><img ref={(el) => { shots.current[i] = el; }} src={st.shot} alt="" loading="lazy" /></div>
              <div className="pv-stage-ink">
                <span className="pv-stage-n">{String(i + 1).padStart(2, '0')}</span>
                <h3>{st.label}</h3>
                <p>{st.d}</p>
                {p && <span className="pv-stage-c">{p.done} of {p.total} sections started</span>}
              </div>
            </a>
          );
        })}
      </section>

      {/* 5 - STORYTELLING */}
      <section className="pv-story" ref={story}>
        <div className="pv-pin">
          <Molecule height={250} />
          <div className="pv-step">
            <span className="pv-n">{String(step + 1).padStart(2, '0')} <i>/ 06</i></span>
            <h2>{PARTS[step]!.t}</h2>
            <p>{PARTS[step]!.d}</p>
          </div>
        </div>
      </section>

      {/* 6 - VISUAL EXPERIENCE */}
      <section className="pv-deep">
        <div className="pv-frame"><img ref={deep} src="campus/aerial-dusk.webp" alt="" /></div>
        <div className="pv-deep-ink" ref={risers}>
          <h2>Where it stands</h2>
          <div className="pv-figs">
            <Figure to={report.total} label="entries" />
            <Figure to={report.sectionsUsed} of={report.sections} label="sections" />
            <Figure to={started} of={chapters.length} label="chapters" />
          </div>
          <p className="pv-note">Every figure is counted from entries that exist. Nothing is estimated.</p>
          <a className="pv-go" href={href('outside')}>Walk the campus</a>
        </div>
      </section>
    </div>
  );
}
