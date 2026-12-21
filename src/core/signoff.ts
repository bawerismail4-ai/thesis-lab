// A supervisor's signature, made on the supervisor's own device, carried
// across on a file, and checked here.
//
// Nothing on a server. The student exports a request: a readable file holding
// what is to be approved and a fingerprint of it. The supervisor opens it in
// their own copy of this app, reads it, and presses Approve. Their app makes a
// small signed file. The student imports that file; this app checks the
// signature against the supervisor's public key, which the student trusted
// once by reading its fingerprint aloud, and records "read and approved on
// <date>".
//
// The signature covers the fingerprint of the content, so if the procedure is
// edited afterwards the approval no longer matches and is shown as lapsed. A
// supervisor's approval should mean a particular text, not a moving one.
//
// The signatures are schnorr over secp256k1 — the same curve the chat already
// uses, so there is no new cryptography in the app, and nothing is invented.

import { schnorr } from '@noble/curves/secp256k1.js';
import { sha256 as sha256Bytes } from '@noble/hashes/sha2.js';
import { recordTitle } from './records';
import type { Rec, SectionSchema } from './types';
import type { Vault } from './vault';

/** Where approvals are kept inside a record. */
export const SIGN_KEY = '_approvals';
/** Where the supervisor's own signing key is kept, on the supervisor's device. */
export const SIGNING_KEY_ID = 'signing-key';
/** Where the student keeps the public keys they have decided to trust. */
export const TRUSTED_ID = 'trusted-signers';

export const REQUEST_FORMAT = 'thesis-lab-approval-request';
export const APPROVAL_FORMAT = 'thesis-lab-approval';

const hex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
const unhex = (h: string) => Uint8Array.from((h.match(/.{2}/g) ?? []).map((x) => parseInt(x, 16)));
const utf8 = (s: string) => new TextEncoder().encode(s);

export type Decision = 'approved' | 'changes-needed';

export const DECISION_WORDS: Record<Decision, string> = {
  approved: 'Read and approved',
  'changes-needed': 'Changes asked for',
};

export interface Signer {
  name: string;
  /** The public key, as hex. */
  publicKey: string;
  /** When the student decided to trust it. */
  trustedAt?: number;
  note?: string;
}

/** What the student sends out. */
export interface Request {
  format: typeof REQUEST_FORMAT;
  version: 1;
  recordId: string;
  col: string;
  title: string;
  /** A fingerprint of what is to be approved. */
  digest: string;
  /** The content itself, in readable text, so the supervisor can read it. */
  summary: string;
  at: number;
  student?: string;
}

/** What the supervisor sends back. */
export interface Approval {
  format: typeof APPROVAL_FORMAT;
  version: 1;
  recordId: string;
  title: string;
  digest: string;
  decision: Decision;
  at: number;
  comment?: string;
  signer: { name: string; publicKey: string };
  /** Schnorr signature over the fingerprint below, as hex. */
  signature: string;
}

// ------------------------------------------------------------ fingerprints

/**
 * Keys that are about a record rather than part of it, and so are left out of
 * the fingerprint: the approvals themselves, the "checked against the source"
 * marker, and the note saying a supervisor went through it. None of them
 * changes what was written, so none of them should make a signature lapse.
 * ('_review' is REVIEW_KEY in reviewed.ts, which imports this file; the two
 * are kept in step by a test.)
 */
const NOT_CONTENT = new Set([SIGN_KEY, '_verified', '_review']);

/**
 * A fingerprint of what the supervisor is being asked to approve: the record's
 * own content, without the housekeeping keys above.
 */
export function contentDigest(rec: Rec): string {
  const data = rec.data as Record<string, unknown>;
  const pairs = Object.keys(data)
    .filter((k) => !NOT_CONTENT.has(k))
    .sort()
    .map((k) => [k, data[k]]);
  return hex(sha256Bytes(utf8(JSON.stringify([rec.id, rec.col, pairs]))));
}

/** The bytes that are actually signed, so both sides compute the same thing. */
export function signedPayload(a: Omit<Approval, 'signature'>): string {
  return JSON.stringify([a.format, a.version, a.recordId, a.digest, a.decision, a.at, a.comment ?? '', a.signer.name, a.signer.publicKey]);
}

/** A key written so two people can read it to each other over the phone. */
export function fingerprint(publicKey: string): string {
  const short = publicKey.slice(0, 16).toUpperCase();
  return (short.match(/.{1,4}/g) ?? []).join(' ');
}

// ------------------------------------------------------------------- keys

/** A fresh signing key for a supervisor's device. */
export function newSigningKey(): { seed: string; publicKey: string } {
  const seed = crypto.getRandomValues(new Uint8Array(32));
  return { seed: hex(seed), publicKey: hex(schnorr.getPublicKey(seed)) };
}

export function publicKeyOf(seedHex: string): string {
  return hex(schnorr.getPublicKey(unhex(seedHex)));
}

// -------------------------------------------------------------- the files

export function makeRequest(rec: Rec, schema: SectionSchema, summary: string, student?: string, now = Date.now()): Request {
  return {
    format: REQUEST_FORMAT,
    version: 1,
    recordId: rec.id,
    col: rec.col,
    title: recordTitle(rec, schema),
    digest: contentDigest(rec),
    summary,
    at: now,
    student: student?.trim() || undefined,
  };
}

/** The file the student hands over: readable JSON, so nothing is hidden in it. */
export function requestFile(r: Request): string {
  return JSON.stringify(r, null, 2) + '\n';
}

export function readRequest(text: string): Request | null {
  try {
    const r = JSON.parse(text) as Request;
    if (r?.format !== REQUEST_FORMAT || r.version !== 1) return null;
    if (typeof r.recordId !== 'string' || typeof r.digest !== 'string' || typeof r.title !== 'string') return null;
    return r;
  } catch {
    return null;
  }
}

/** The supervisor's device signs; nothing else can make this file. */
export function signApproval(
  req: Request,
  decision: Decision,
  comment: string | undefined,
  seedHex: string,
  signerName: string,
  now = Date.now(),
): Approval {
  const unsigned: Omit<Approval, 'signature'> = {
    format: APPROVAL_FORMAT,
    version: 1,
    recordId: req.recordId,
    title: req.title,
    digest: req.digest,
    decision,
    at: now,
    comment: comment?.trim() || undefined,
    signer: { name: signerName.trim(), publicKey: publicKeyOf(seedHex) },
  };
  const message = sha256Bytes(utf8(signedPayload(unsigned)));
  return { ...unsigned, signature: hex(schnorr.sign(message, unhex(seedHex))) };
}

export function approvalFile(a: Approval): string {
  return JSON.stringify(a, null, 2) + '\n';
}

export function readApproval(text: string): Approval | null {
  try {
    const a = JSON.parse(text) as Approval;
    if (a?.format !== APPROVAL_FORMAT || a.version !== 1) return null;
    if (typeof a.signature !== 'string' || typeof a.digest !== 'string' || !a.signer?.publicKey) return null;
    if (a.decision !== 'approved' && a.decision !== 'changes-needed') return null;
    return a;
  } catch {
    return null;
  }
}

/** Does the signature really come from the key it claims? */
export function verifyApproval(a: Approval): boolean {
  try {
    const { signature, ...rest } = a;
    const message = sha256Bytes(utf8(signedPayload(rest)));
    return schnorr.verify(unhex(signature), message, unhex(a.signer.publicKey));
  } catch {
    return false;
  }
}

export type ImportProblem =
  | { kind: 'ok'; approval: Approval }
  | { kind: 'unreadable' }
  | { kind: 'forged' }
  | { kind: 'unknown-signer'; approval: Approval }
  | { kind: 'wrong-record'; approval: Approval }
  | { kind: 'already-there'; approval: Approval };

/**
 * Everything that can be wrong with a file somebody sends you, checked in the
 * order that matters: can it be read, is the signature real, is the key one
 * you trust, and is it about the record you are looking at.
 */
export function checkApproval(text: string, rec: Rec | undefined, trusted: Signer[]): ImportProblem {
  const a = readApproval(text);
  if (!a) return { kind: 'unreadable' };
  if (!verifyApproval(a)) return { kind: 'forged' };
  if (!trusted.some((s) => s.publicKey === a.signer.publicKey)) return { kind: 'unknown-signer', approval: a };
  if (!rec || rec.id !== a.recordId) return { kind: 'wrong-record', approval: a };
  if (approvalsOf(rec).some((x) => x.signature === a.signature)) return { kind: 'already-there', approval: a };
  return { kind: 'ok', approval: a };
}

export function problemText(p: ImportProblem): string {
  switch (p.kind) {
    case 'ok':
      return `Signed by ${p.approval.signer.name || 'your supervisor'} on ${new Date(p.approval.at).toISOString().slice(0, 10)}.`;
    case 'unreadable':
      return 'This is not an approval file. Ask for the file your supervisor\u2019s app made, not a screenshot or a message.';
    case 'forged':
      return 'The signature on this file does not match its contents. It has been changed since it was signed, or it was not made by the app. Do not record it.';
    case 'unknown-signer':
      return `This is signed by a key you have not trusted yet (${fingerprint(p.approval.signer.publicKey)}). Check that fingerprint with your supervisor before you accept it.`;
    case 'wrong-record':
      return `This approves \u201c${p.approval.title}\u201d, which is not what is open here.`;
    case 'already-there':
      return 'This approval is already recorded.';
  }
}

// --------------------------------------------------------------- the state

export type SignState = 'none' | 'approved' | 'changes-needed' | 'lapsed';

export const STATE_WORDS: Record<SignState, string> = {
  none: 'Not sent for approval',
  approved: 'Read and approved',
  'changes-needed': 'Changes asked for',
  lapsed: 'Edited since it was approved',
};

export const STATE_MARK: Record<SignState, string> = { none: '\u25cb', approved: '\u2713', 'changes-needed': '\u270e', lapsed: '!' };

export function approvalsOf(rec: Rec | undefined): Approval[] {
  const list = (rec?.data as Record<string, unknown> | undefined)?.[SIGN_KEY];
  return Array.isArray(list) ? (list as Approval[]) : [];
}

/** The approval that counts: the most recent one. */
export function latestApproval(rec: Rec | undefined): Approval | null {
  const list = approvalsOf(rec);
  if (!list.length) return null;
  return [...list].sort((a, b) => b.at - a.at)[0];
}

export function signState(rec: Rec | undefined): SignState {
  const last = latestApproval(rec);
  if (!rec || !last) return 'none';
  if (last.digest !== contentDigest(rec)) return 'lapsed';
  return last.decision === 'approved' ? 'approved' : 'changes-needed';
}

export function addApproval(rec: Rec, a: Approval): Record<string, unknown> {
  return { ...(rec.data as Record<string, unknown>), [SIGN_KEY]: [...approvalsOf(rec), a] };
}

export function removeApproval(rec: Rec, signature: string): Record<string, unknown> {
  return { ...(rec.data as Record<string, unknown>), [SIGN_KEY]: approvalsOf(rec).filter((a) => a.signature !== signature) };
}

// ------------------------------------------------------------------ vault

/** The supervisors whose keys the student has decided to trust. */
export function trustedSigners(v: Vault): Signer[] {
  const list = v.getSecret<Signer[]>(TRUSTED_ID);
  return Array.isArray(list) ? list : [];
}

export async function saveTrusted(v: Vault, list: Signer[]): Promise<void> {
  await v.setSecret(TRUSTED_ID, list);
}

/** This device’s own signing key, set only if its owner is a supervisor. */
export function ownKey(v: Vault): { seed: string; name: string } | null {
  const k = v.getSecret<{ seed: string; name: string }>(SIGNING_KEY_ID);
  return k?.seed ? k : null;
}

export async function saveOwnKey(v: Vault, key: { seed: string; name: string } | null): Promise<void> {
  await v.setSecret(SIGNING_KEY_ID, key ?? undefined);
}

/** Every record anywhere that carries an approval, for the report. */
export function allApprovals(v: Vault): { rec: Rec; schema: SectionSchema | undefined; approval: Approval; state: SignState }[] {
  const out: { rec: Rec; schema: SectionSchema | undefined; approval: Approval; state: SignState }[] = [];
  for (const rec of v.allUserRecords()) {
    const list = approvalsOf(rec);
    if (!list.length) continue;
    const state = signState(rec);
    for (const approval of [...list].sort((a, b) => b.at - a.at)) {
      out.push({ rec, schema: v.schema(rec.col), approval, state });
    }
  }
  return out.sort((a, b) => b.approval.at - a.approval.at);
}

export function approvalRows(v: Vault, dateOf: (ms: number) => string): string[][] {
  return allApprovals(v).map(({ rec, schema, approval, state }) => [
    schema ? schema.name : rec.col,
    approval.title,
    approval.signer.name || '(unnamed)',
    DECISION_WORDS[approval.decision],
    dateOf(approval.at),
    state === 'lapsed' ? 'EDITED SINCE' : 'matches',
    approval.comment ?? '',
  ]);
}

export function approvalSummary(v: Vault): string {
  const all = allApprovals(v);
  if (!all.length) return 'Nothing has been signed off by a supervisor.';
  const records = new Set(all.map((a) => a.rec.id));
  const lapsed = [...records].filter((id) => all.find((a) => a.rec.id === id)?.state === 'lapsed').length;
  const one = records.size === 1;
  return (
    `${records.size} item${one ? '' : 's'} ${one ? 'carries' : 'carry'} a supervisor\u2019s signature` +
    (lapsed
      ? `, of which ${lapsed} ${lapsed === 1 ? 'has' : 'have'} been edited since and no longer ${lapsed === 1 ? 'matches' : 'match'}.`
      : `, and ${one ? 'it' : 'all'} still ${one ? 'matches' : 'match'} what was signed.`)
  );
}

export { hex, unhex };
