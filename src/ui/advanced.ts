// Settings that are off until somebody deliberately turns them on.
//
// There is only one so far, and it is the only part of this app that can send
// anything anywhere: the supervisor conversation. Everything else \u2014 every
// measurement, every photograph, every calculation \u2014 happens on the device and
// has no way out except a file you save yourself.
//
// The switch lives in the `meta` table, which is per-device and is NOT carried
// in backups. Restoring your notebook onto a new phone therefore does not
// quietly switch the internet on there: that is a decision you make again, on
// each device.
import type { Vault } from '../core/vault';

export const CHAT_ENABLED_KEY = 'supervisorChatEnabled';

export async function chatEnabled(vault: Vault): Promise<boolean> {
  return (await vault.getMeta<boolean>(CHAT_ENABLED_KEY)) === true;
}

export async function setChatEnabled(vault: Vault, on: boolean): Promise<void> {
  await vault.setMeta(CHAT_ENABLED_KEY, on);
}

/** The warning shown beside the switch. Kept here so a test can read it. */
export const CHAT_WARNING = [
  'Everything else in this app stays on this device. This is the one exception.',
  'With it on, the app gains a way to reach the internet: your messages to your supervisor can travel through public relay servers so they arrive on their device. The messages themselves are encrypted end to end \u2014 the relays carry sealed envelopes and cannot read them \u2014 but the relays do see that a device is connected, roughly when, and from which network.',
  'Your experimental data, photographs and calculations never go through it, whether it is on or off.',
  'Turning it on here only makes the feature visible. Nothing is sent until you also create or join a link inside it, which asks you separately.',
].join(' ');
