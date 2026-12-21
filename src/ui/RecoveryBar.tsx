// The reminder that will not go away until there is a way back in.
//
// A forgotten passcode on an app that holds nothing but encrypted bytes is the
// end of a year of work. The paper recovery key is the only insurance, so it
// is put in front of the person on the first run and stays there \u2014 one day at
// a time \u2014 until it exists and the paper is somewhere safe.
import { useCallback, useEffect, useState } from 'react';
import { useVault, vault } from './store';
import { go } from './router';

export const PRINTED_KEY = 'recoveryPrintedAt';
export const SNOOZE_KEY = 'recoverySnoozedUntil';
const DAY = 86_400_000;

type State = 'loading' | 'none' | 'needs-key' | 'needs-paper' | 'done';

export function useRecoveryState(): { state: State; refresh: () => void } {
  const v = useVault();
  const [state, setState] = useState<State>('loading');
  const [tick, setTick] = useState(0);
  const refresh = useCallback(() => setTick((n) => n + 1), []);
  useEffect(() => {
    let live = true;
    void (async () => {
      const [blob, printed, snoozed] = await Promise.all([
        v.recovery(),
        v.getMeta(PRINTED_KEY) as Promise<number | undefined>,
        v.getMeta(SNOOZE_KEY) as Promise<number | undefined>,
      ]);
      if (!live) return;
      if (blob && printed) return setState('done');
      if (blob) return setState('needs-paper');
      if (typeof snoozed === 'number' && snoozed > Date.now()) return setState('none');
      setState('needs-key');
    })();
    return () => {
      live = false;
    };
  }, [v, v.version, tick]);
  return { state, refresh };
}

export function RecoveryBar() {
  const { state, refresh } = useRecoveryState();
  if (state === 'loading' || state === 'none' || state === 'done') return null;

  if (state === 'needs-key') {
    return (
      <div className="banner page-bar danger" role="alert">
        <div>
          <strong>🔑 Make your paper recovery key.</strong> Nobody \u2014 not this app, not a company, not anyone \u2014 can
          open your notebook without your passcode. A recovery key is a long code you write on paper and keep away from
          this device; it is the only way back in if the passcode ever slips your mind. It takes about two minutes.
        </div>
        <button
          className="primary small"
          onClick={() => {
            go('/settings');
            setTimeout(() => document.getElementById('recovery-key')?.scrollIntoView({ behavior: 'smooth' }), 80);
          }}
        >
          Make it now
        </button>
        <button
          className="small"
          onClick={async () => {
            await vault.setMeta(SNOOZE_KEY, Date.now() + DAY);
            refresh();
          }}
        >
          Remind me tomorrow
        </button>
      </div>
    );
  }

  return (
    <div className="banner page-bar warn" role="alert">
      <div>
        <strong>🖨️ Print your recovery sheet and put it somewhere safe.</strong> A key written on a scrap of paper next
        to the laptop is not insurance. Print the sheet, or copy the key into a notebook you keep elsewhere \u2014 then tick
        this off.
      </div>
      <a className="btn small" href="#/recovery">
        Open the sheet
      </a>
      <button
        className="primary small"
        onClick={async () => {
          await vault.setMeta(PRINTED_KEY, Date.now());
          refresh();
        }}
      >
        I printed it and stored it
      </button>
    </div>
  );
}
