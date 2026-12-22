// "The app changed under me" — said out loud, once.
//
// A notebook that silently becomes a different program is hard to trust, and
// hard to write a methods section about. When the version on the device is
// newer than the one last seen, the app says so once and offers the list of
// what changed. On a brand-new device it says nothing: nothing has changed yet.

import { useEffect, useState } from 'react';
import { currentVersion } from '../core/changelog';
import { SEEN_VERSION_KEY } from '../pages/WhatsNew';
import { go } from './router';
import { useVault } from './store';

export function UpdatedBar() {
  const v = useVault();
  const now = currentVersion();
  const [was, setWas] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void (async () => {
      const seen = await v.getMeta<string>(SEEN_VERSION_KEY);
      if (!alive) return;
      if (!seen) {
        // First time this device has been used: there is nothing to report.
        await v.setMeta(SEEN_VERSION_KEY, now);
        return;
      }
      if (seen !== now) setWas(seen);
    })();
    return () => {
      alive = false;
    };
  }, [v, now]);

  if (!was) return null;
  const dismiss = async () => {
    await v.setMeta(SEEN_VERSION_KEY, now);
    setWas(null);
  };
  return (
    <div className="banner info page-bar" role="status">
      <div>
        <strong>The app has been updated to version {now}.</strong>
        <div className="small">It was {was} when you last used it. Your notebook is exactly as you left it.</div>
      </div>
      <button
        className="primary"
        onClick={async () => {
          await dismiss();
          go('#/whats-new');
        }}
      >
        See what changed
      </button>
      <button className="ghost" onClick={dismiss}>
        Dismiss
      </button>
    </div>
  );
}
