// The campus, on the dashboard, slowly drifting. Touch it to go there.
//
// WHY A DRIFT AND NOT A VIDEO
// The aerial plate is one picture. Moving it very slowly across its own
// frame - a few pixels a second, in a long figure that never repeats to the
// eye - makes a still photograph feel like a place rather than a poster,
// and it costs one transform on one element. A video of the same thing
// would be megabytes, would have to decode every frame, and would not
// survive being installed for offline use.
//
// AND IT STOPS
// It stops when the screen is off, when the tile is scrolled away, and for
// anyone whose device asks for less motion. A picture that drifts forever
// in a background tab is a battery bill with nobody looking at it.

import { useEffect, useRef, useState } from 'react';
import { stillness } from './reveal';

/**
 * Which sky to show: the one outside your window.
 *
 * Three aerials were rendered - day, dusk and night - and the dashboard
 * shows whichever matches the hour. It is the cheapest way an app has of
 * feeling like it is in the room with you, and it costs nothing: the same
 * three pictures were already on the device.
 */
export function skyNow(now = new Date()): string {
  const h = now.getHours();
  if (h >= 7 && h < 17) return 'day';
  if (h >= 17 && h < 20) return 'dusk';
  return 'night';
}

export function CampusTile({ plate }: { plate?: string }) {
  const sky = plate ?? `campus/aerial-${skyNow()}.webp`;
  const box = useRef<HTMLAnchorElement>(null);
  const [ready, setReady] = useState(false);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el || stillness()) return;
    let on = true;
    const io = new IntersectionObserver((e) => el.classList.toggle('drifting', e[0].isIntersecting && on), {
      threshold: 0.05,
    });
    io.observe(el);
    const vis = () => {
      on = !document.hidden;
      el.classList.toggle('drifting', on && el.getBoundingClientRect().top < innerHeight);
    };
    document.addEventListener('visibilitychange', vis);
    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', vis);
    };
  }, []);

  if (gone) return null;

  return (
    <a className="campus-tile" href="#/outside" ref={box} aria-label="The campus, from above. Go outside.">
      <img
        src={`${import.meta.env.BASE_URL}${sky}`}
        alt=""
        loading="lazy"
        decoding="async"
        onLoad={() => setReady(true)}
        // If the aerial plate is not on this device yet, the tile removes
        // itself rather than leaving a grey hole on the dashboard.
        onError={() => setGone(true)}
        className={ready ? 'in' : ''}
        draggable={false}
      />
      <div className="campus-tile-ink">
        <p className="small">The campus, {skyNow() === 'day' ? 'by day' : skyNow() === 'dusk' ? 'at dusk' : 'at night'}</p>
        <strong>Go outside</strong>
      </div>
    </a>
  );
}
