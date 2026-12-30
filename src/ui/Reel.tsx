// The reel on screen: the whole app, in one scroll.
//
// EVERY BLOCK IS BUILT THE SAME WAY, and that is the point. One language from
// the first screen to the last: a room behind it, a number, a giant title,
// what it is in one line, then what it holds with a live count beside each.
//
// WHY THE PICTURES ARE MOUNTED LATE
// There can be twenty blocks, each with a room render behind it. Asking the
// browser for twenty full-size pictures at once on a phone is how a page like
// this stalls on the first scroll. Each block's picture is put in only as the
// block comes near, and then stays - so scrolling back up never flickers.

import { useEffect, useRef, useState } from 'react';
import type { ReelBlock } from '../core/reel';
import { drive, parallax, lift } from './scroll';
import { timeAgo } from './components';
import type { Mover } from './scroll';

/** One block, with its picture mounted as it approaches. */
function Block({ block, n }: { block: ReelBlock; n: number }) {
  const box = useRef<HTMLElement>(null);
  const shot = useRef<HTMLImageElement>(null);
  const ink = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  // A WALL IS STILL A WALL, EVEN IN A SCROLL.
  // Preformulation has sixteen stages. Listing all sixteen makes one block
  // taller than three screens, and a block that long stops reading as a
  // chapter and starts reading as the flat list this design replaced. So a
  // long block shows the first eight and opens the rest in place - nothing
  // is hidden behind a different screen, and nothing is dropped.
  const [all, setAll] = useState(false);
  const SHOWN = 8;
  const long = block.items.length > SHOWN + 2;
  const rows = long && !all ? block.items.slice(0, SHOWN) : block.items;

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    // One screen of warning is enough to have the picture decoded by the time
    // the block arrives, without asking for all of them at once.
    const io = new IntersectionObserver(
      (es) => {
        if (es.some((e) => e.isIntersecting)) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: '100% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!near) return;
    const m: Mover[] = [];
    if (shot.current) m.push(parallax(shot.current, 0.22));
    if (ink.current) for (const el of Array.from(ink.current.children)) m.push(lift(el as HTMLElement, 24));
    return drive(m);
  }, [near]);

  const has = block.shot && near;

  return (
    <section className={`reel-block${has ? ' shot' : ''}`} id={block.key} ref={box}>
      {has && (
        <div className="pv-frame">
          <img ref={shot} src={block.shot} alt="" loading="lazy" decoding="async" />
        </div>
      )}
      <div className="reel-ink" ref={ink}>
        <span className="reel-n">{String(n).padStart(2, '0')}</span>
        <h2>{block.title}</h2>
        {block.blurb && <p className="reel-blurb">{block.blurb}</p>}
        {block.total > 0 && (
          <p className="reel-count">
            {block.entries} {block.entries === 1 ? 'entry' : 'entries'} &middot; {block.started} of{' '}
            {block.total} started
          </p>
        )}
        <div className="reel-list">
          {rows.map((i) => (
            <a className="reel-row" key={i.to} href={i.to}>
              <span className="reel-row-name">{i.label}</span>
              {i.count !== undefined && (
                <span className="reel-row-n">
                  {i.count > 0 ? `${i.count}` : '\u2014'}
                </span>
              )}
              {i.last ? <span className="reel-row-when">{timeAgo(i.last)}</span> : null}
            </a>
          ))}
          {long && !all && (
            <button type="button" className="reel-more" onClick={() => setAll(true)}>
              Show all {block.items.length}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

export function Reel({ blocks }: { blocks: ReelBlock[] }) {
  // MARKED AS NAVIGATION, BECAUSE THAT IS WHAT IT IS.
  // With the menu gone this scroll is the only way around the app, so it
  // has to carry the navigation landmark the menu used to. Without it a
  // screen reader offers no way to jump to the list of places at all - the
  // app would be harder to use without sight than it was before.
  return (
    <nav className="reel" aria-label="Everything in the notebook">
      {blocks.map((b, i) => (
        <Block block={b} n={i + 1} key={b.key} />
      ))}
    </nav>
  );
}
