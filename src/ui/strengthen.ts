// Moving an older notebook up to the current number of passcode rounds.
//
// The app used to put 600 000 rounds of PBKDF2 between a guessed passcode and
// the data. That is the floor the OWASP guidance names, but a processor that
// does SHA-256 in hardware gets through it in about a tenth of a second, so the
// app now uses 2 000 000. A notebook made under the old figure is moved up the
// first time it is opened: it costs one write of everything, happens once, and
// does not change the passcode or the paper recovery key.
import { DEFAULT_ITERATIONS } from '../core/crypto';
import type { Vault } from '../core/vault';
import { toast } from './store';

/** For the message: "2,000,000". */
export function roundsText(n: number): string {
  return n.toLocaleString('en-GB');
}

/**
 * Re-lock the notebook with the current number of rounds if it is behind.
 *
 * Runs after the app has already opened, so nobody waits at a blank screen for
 * it, and says nothing at all when there was nothing to do. If it fails (the
 * app was closed half way, say) the notebook is untouched and the next unlock
 * tries again.
 */
export async function keepStrong(vault: Vault, passcode: string): Promise<boolean> {
  try {
    const moved = await vault.strengthen(passcode);
    if (moved) {
      toast(`Passcode protection strengthened to ${roundsText(DEFAULT_ITERATIONS)} rounds.`);
    }
    return moved;
  } catch {
    // Left for the next time the app is opened; nothing has changed.
    return false;
  }
}
