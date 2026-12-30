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
          {block.items.map((i) => (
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
        </div>
      </div>
    </section>
  );
}

export function Reel({ blocks }: { blocks: ReelBlock[] }) {
  return (
    <div className="reel">
      {blocks.map((b, i) => (
        <Block block={b} n={i + 1} key={b.key} />
      ))}
    </div>
  );
}
