import { useEffect, useState } from 'react';
import { CHANGELOG, builtAt, changelogText, currentVersion, entryFor } from '../core/changelog';
import { saveFile } from '../ui/files';
import { vault } from '../ui/store';
import { Icon } from '../ui/Icon';

export const SEEN_VERSION_KEY = 'seenVersion';

/**
 * Which version is on this device, when it was built, and what changed.
 *
 * An app that updates itself quietly is hard to trust: six months from now,
 * "which version did I use for that batch?" has to have an answer, and it has
 * to be on the device, with no internet and nothing to look up.
 */
export function WhatsNewPage() {
  const now = currentVersion();
  const built = builtAt();
  const mine = entryFor(now);
  const [seen, setSeen] = useState<string | undefined>(undefined);

  useEffect(() => {
    let alive = true;
    void (async () => {
      const was = await vault.getMeta<string>(SEEN_VERSION_KEY);
      if (alive) setSeen(was);
      // Reading this page is what counts as having seen the version.
      await vault.setMeta(SEEN_VERSION_KEY, now);
    })();
    return () => {
      alive = false;
    };
  }, [now]);

  return (
    <div>
      <h1><Icon glyph={"\u1f195"} label="What changed" /> What changed</h1>

      <div className="card">
        <h2>The version on this device</h2>
        <p className="check-line">Thesis Lab {now}</p>
        <p className="small muted">
          {built ? `Built ${built.toLocaleDateString()} at ${built.toLocaleTimeString()}.` : 'Build date not recorded.'}
          {seen && seen !== now ? ` You were on ${seen} before.` : ''}
        </p>
        {mine ? <p>{mine.headline}</p> : null}
        <p className="small muted">
          New versions arrive by themselves when you open the app with internet. A new one is taken while the app is
          locked, because nothing can be lost at the lock screen. While you are working it never interrupts: a bar
          appears saying a new version is ready, and it waits until you choose to restart. Your notebook is never
          touched by an update — it stays on this device, encrypted, exactly as it was.
        </p>
        <div className="row">
          <button onClick={() => saveFile(new TextEncoder().encode(changelogText(now)), 'thesis-lab-changes.txt', 'text/plain')}>
            Save this list as a text file
          </button>
        </div>
      </div>

      {CHANGELOG.map((c) => (
        <div key={c.version} className={`card ${c.version === now ? 'check-summary ok' : ''}`}>
          <h2>
            {c.version}
            {c.version === now ? ' — the version you are running' : ''}
          </h2>
          <p className="small muted">{c.date}</p>
          <p>
            <strong>{c.headline}</strong>
          </p>
          <ul className="check-steps">
            {c.items.map((i, n) => (
              <li key={n}>{i}</li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
