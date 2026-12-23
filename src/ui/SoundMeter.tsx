/**
 * Proof that sound is coming out.
 *
 * This is here because of a mistake worth remembering. The music played at
 * about a fifteenth of the level it should have, which on a phone is
 * silence, and nothing on the screen distinguished that from the music not
 * playing at all. The button said Stop, so the app believed it was working;
 * the person heard nothing, so they knew it was not. Neither could tell the
 * other anything.
 *
 * A bar fed from the real output settles it in a second. If it moves and you
 * hear nothing, the fault is between the app and your ears - the silent
 * switch, the volume, a pair of headphones in another room - and the panel
 * underneath says so.
 */

import { useEffect, useState } from 'react';
import { player } from '../audio/player';

export function SoundMeter() {
  const [level, setLevel] = useState(0);
  const [file, setFile] = useState<{ at: number; of: number } | null>(null);
  const [everHeard, setEverHeard] = useState(false);

  useEffect(() => {
    // Twenty times a second: enough to look alive, far too little to matter
    // on a phone battery.
    const t = setInterval(() => {
      const l = player.level();
      const f = player.elapsed();
      setFile(f);
      if (l !== null) {
        setLevel(l);
        if (l > 0.02) setEverHeard(true);
      } else if (f) {
        // Your own file: there is no level to read, but time moving on is
        // the same proof.
        setEverHeard(f.at > 0.2);
      }
    }, 50);
    return () => clearInterval(t);
  }, []);

  const state = player.get();
  if (!state.playing) return null;

  return (
    <div className="meter-box">
      {file ? (
        <>
          <div className="lbl">Playing your file</div>
          <div
            className="meter"
            role="meter"
            aria-label="How far through the track"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={file.of > 0 ? Math.round((file.at / file.of) * 100) : 0}
          >
            <div
              className="meter-fill steady"
              style={{ width: file.of > 0 ? `${(file.at / file.of) * 100}%` : '0%' }}
            />
          </div>
          <div className="small muted">
            {clock(file.at)}
            {file.of > 0 ? ` of ${clock(file.of)}` : ''}
          </div>
        </>
      ) : (
        <>
          <div className="lbl">Sound coming out</div>
          <div
            className="meter"
            role="meter"
            aria-label="How loud the sound coming out is"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(level * 100)}
          >
            {/* Square-rooted, because loudness is not linear and a bar that
                reads the raw number barely leaves the left-hand end. */}
            <div className="meter-fill" style={{ width: `${Math.sqrt(level) * 100}%` }} />
          </div>
          <div className="small muted">
            {everHeard
              ? 'The bar moves, so the app is producing sound. If you cannot hear it, see below.'
              : 'Waiting for the first note\u2026'}
          </div>
        </>
      )}
    </div>
  );
}

function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/**
 * The things that actually silence a phone, in the order they catch people.
 *
 * The first one is the one that matters. On an iPhone the side switch does
 * not only silence notifications: sound made by a web page is silenced with
 * them, outright, whatever the volume is set to. Nothing the app can do
 * reaches past it and nothing in the browser can even detect it, so the only
 * useful thing is to say so.
 */
export function CannotHear() {
  return (
    <details className="card">
      <summary>I cannot hear anything</summary>
      <p className="small muted">
        Work down this list. The bar above is the test: if it is moving, the app is making
        sound and the problem is between here and your ears.
      </p>
      <ul className="list">
        <li>
          <strong>On an iPhone or iPad, check the silent switch</strong> &mdash; the small switch
          on the side, above the volume buttons. When it is set to silent, a web page is not
          allowed to make any sound at all, whatever the volume says. No app can get past it and
          no web page can even tell that it is set. This is the usual answer.
        </li>
        <li>
          <strong>Turn the device volume up</strong> with the buttons on the side, while something
          is playing. Phones keep a separate volume for media, and turning it up on the home
          screen often does not change it.
        </li>
        <li>
          <strong>Check where the sound is going.</strong> Headphones or a car still connected by
          Bluetooth will take it, even from another room.
        </li>
        <li>
          <strong>Turn the volume slider above up.</strong> It starts at about two thirds.
        </li>
        <li>
          If the bar does not move at all, press Stop and then Play once more. A browser will
          sometimes refuse the very first attempt if the screen has not been touched yet.
        </li>
      </ul>
    </details>
  );
}
