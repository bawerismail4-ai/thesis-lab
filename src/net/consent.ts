// Turning the supervisor chat on is a deliberate choice.
//
// Nothing in this app ever reaches the internet unless this agreement is in
// place. It is stored in the vault, so it is encrypted like everything else,
// and it carries the date it was given. Restoring a backup from a device where
// the chat was on does NOT turn the chat on here: the agreement is checked
// again before a single connection is opened.

import { DEFAULT_RELAYS } from './nostr';

/**
 * Raised when the wording below changes in a way the reader should see again.
 * An older agreement then stops counting and the explanation is shown afresh.
 */
export const CONSENT_VERSION = 1;

export const CONSENT_KEY = 'chatConsent';

export interface ChatConsent {
  /** When the agreement was given, as a moment in time. */
  at: number;
  version: number;
}

/** One plain-language fact about the relay servers in the middle. */
export interface RelayFact {
  /** 'can' = the servers can see this. 'cannot' = they cannot. */
  kind: 'can' | 'cannot' | 'care';
  text: string;
}

/**
 * What the relay servers can and cannot see, in words a person who does not
 * write software can check. The page shows this list, and a test checks the
 * page really shows it, so it can never quietly drift away from the truth.
 */
export const RELAY_FACTS: RelayFact[] = [
  {
    kind: 'cannot',
    text: 'They cannot read your messages. Every message, picture and voice note is locked on this device before it leaves, with a key made from the link. The servers only hold scrambled bytes.',
  },
  {
    kind: 'cannot',
    text: 'They never receive your experiments. Batches, results, photos of gels, the notebook, references, calculations and backups stay on this device. Only this one conversation travels.',
  },
  { kind: 'cannot', text: 'They are not told your name, your email address or your supervisor\u2019s name.' },
  {
    kind: 'can',
    text: 'They can see that some device sent a scrambled block of a certain size at a certain moment, and the internet address it came from \u2013 usually your phone network or your university.',
  },
  {
    kind: 'can',
    text: 'They can see that the same hidden conversation name keeps coming back, so they can tell that two devices are talking, without knowing who they are or what is said.',
  },
  {
    kind: 'can',
    text: 'They can keep those scrambled blocks for as long as they like, and so can anyone else who is listening. Locked bytes sent today stay locked, but they do not disappear on request.',
  },
  {
    kind: 'care',
    text: 'Anyone who gets hold of the link can read the conversation from then on. Send it like a password, and press Stop if it goes astray.',
  },
  {
    kind: 'care',
    text: 'If you would rather send nothing at all over the internet, use the message file instead: it is locked in the same way, but you send it yourself by email or AirDrop.',
  },
];

/**
 * The servers the messages are handed to, so the reader can see the list. Taken
 * from the list the app really uses, so the two can never drift apart.
 */
export const RELAY_NAMES = DEFAULT_RELAYS.map((r) => r.replace(/^wss:\/\//, ''));

export function newConsent(now = Date.now()): ChatConsent {
  return { at: now, version: CONSENT_VERSION };
}

/** True only for an agreement that is still the one the reader was shown. */
export function consentIsCurrent(c: ChatConsent | null | undefined): boolean {
  return !!c && typeof c.at === 'number' && c.at > 0 && c.version === CONSENT_VERSION;
}

/** The sentence shown beside the switch once it is on. */
export function consentLine(c: ChatConsent | null | undefined, dateOf: (ms: number) => string): string {
  if (!consentIsCurrent(c)) return 'The internet is switched off for this app.';
  return `The live chat has been on since ${dateOf(c!.at)}.`;
}
