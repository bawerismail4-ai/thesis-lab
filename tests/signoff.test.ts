import { describe, expect, it } from 'vitest';
import {
  APPROVAL_FORMAT,
  DECISION_WORDS,
  REQUEST_FORMAT,
  SIGN_KEY,
  STATE_WORDS,
  addApproval,
  allApprovals,
  approvalFile,
  approvalRows,
  approvalSummary,
  approvalsOf,
  checkApproval,
  contentDigest,
  fingerprint,
  latestApproval,
  makeRequest,
  newSigningKey,
  problemText,
  publicKeyOf,
  readApproval,
  readRequest,
  removeApproval,
  requestFile,
  signApproval,
  signState,
  verifyApproval,
  type Approval,
  type Signer,
} from '../src/core/signoff';
import type { Rec, SectionSchema } from '../src/core/types';
import type { Vault } from '../src/core/vault';

const T0 = Date.UTC(2026, 5, 1, 9, 0);

const schema: SectionSchema = {
  id: 'procedures',
  name: 'Experimental procedures',
  icon: '🧪',
  titleField: 'name',
  order: 1,
  fields: [
    { id: 'name', label: 'Procedure', type: 'text' },
    { id: 'objective', label: 'Objective', type: 'longtext' },
  ],
};

const rec = (over: Partial<Rec> = {}): Rec => ({
  id: 'p1',
  col: 'procedures',
  createdAt: T0,
  updatedAt: T0,
  data: { name: 'Preparation of the gellan gel', objective: 'Make 50 mL of F3' } as never,
  ...over,
});

const sup = newSigningKey();

const request = (r = rec()) => makeRequest(r, schema, 'The whole procedure, step by step.', 'Bawer', T0);

const approve = (req = request(), decision: 'approved' | 'changes-needed' = 'approved', comment?: string) =>
  signApproval(req, decision, comment, sup.seed, 'Dr Supervisor', T0 + 3600_000);

const trusted: Signer[] = [{ name: 'Dr Supervisor', publicKey: sup.publicKey, trustedAt: T0 }];

describe('the fingerprint of what is being approved', () => {
  it('is the same for the same content', () => {
    expect(contentDigest(rec())).toBe(contentDigest(rec()));
  });

  it('changes when the content changes', () => {
    const edited = rec({ data: { name: 'Preparation of the gellan gel', objective: 'Make 100 mL of F3' } as never });
    expect(contentDigest(edited)).not.toBe(contentDigest(rec()));
  });

  it('does not change when the record is merely re-saved', () => {
    expect(contentDigest(rec({ updatedAt: T0 + 999999 }))).toBe(contentDigest(rec()));
  });

  it('ignores the approvals themselves, so adding one does not invalidate it', () => {
    const withApproval = rec({ data: { ...(rec().data as object), [SIGN_KEY]: [approve()] } as never });
    expect(contentDigest(withApproval)).toBe(contentDigest(rec()));
  });

  it('ignores the \u201cchecked against the source\u201d marker too', () => {
    const verified = rec({ data: { ...(rec().data as object), _verified: { state: 'verified' } } as never });
    expect(contentDigest(verified)).toBe(contentDigest(rec()));
  });

  it('is readable aloud', () => {
    expect(fingerprint('a3f291bc7d045e66' + '00'.repeat(8))).toBe('A3F2 91BC 7D04 5E66');
  });
});

describe('the signing key', () => {
  it('is a real key pair', () => {
    const k = newSigningKey();
    expect(k.seed).toMatch(/^[0-9a-f]{64}$/);
    expect(k.publicKey).toMatch(/^[0-9a-f]{64}$/);
    expect(publicKeyOf(k.seed)).toBe(k.publicKey);
  });

  it('is different every time', () => {
    expect(newSigningKey().seed).not.toBe(newSigningKey().seed);
  });
});

describe('the request the student sends out', () => {
  it('carries what is to be read and a fingerprint of it', () => {
    const r = request();
    expect(r.format).toBe(REQUEST_FORMAT);
    expect(r.title).toBe('Preparation of the gellan gel');
    expect(r.digest).toBe(contentDigest(rec()));
    expect(r.summary).toMatch(/step by step/);
    expect(r.student).toBe('Bawer');
  });

  it('survives the trip through a file', () => {
    const text = requestFile(request());
    expect(text).toContain('"thesis-lab-approval-request"');
    expect(readRequest(text)).toEqual(request());
  });

  it('refuses anything that is not one', () => {
    expect(readRequest('hello')).toBeNull();
    expect(readRequest('{}')).toBeNull();
    expect(readRequest(JSON.stringify({ format: REQUEST_FORMAT, version: 2 }))).toBeNull();
  });
});

describe('the approval the supervisor sends back', () => {
  it('is signed, and the signature checks out', () => {
    const a = approve();
    expect(a.format).toBe(APPROVAL_FORMAT);
    expect(a.signer.publicKey).toBe(sup.publicKey);
    expect(a.decision).toBe('approved');
    expect(verifyApproval(a)).toBe(true);
  });

  it('survives the trip through a file', () => {
    const a = approve(request(), 'changes-needed', 'Add the filtration step.');
    const back = readApproval(approvalFile(a));
    expect(back).toEqual(a);
    expect(verifyApproval(back!)).toBe(true);
    expect(DECISION_WORDS[back!.decision]).toBe('Changes asked for');
  });

  it('cannot be edited without breaking the signature', () => {
    const a = approve(request(), 'changes-needed');
    const forged: Approval = { ...a, decision: 'approved' };
    expect(verifyApproval(forged)).toBe(false);
  });

  it('cannot have its comment changed', () => {
    const a = approve(request(), 'approved', 'Looks fine.');
    expect(verifyApproval({ ...a, comment: 'I never said that.' })).toBe(false);
  });

  it('cannot be moved onto another procedure', () => {
    const a = approve();
    expect(verifyApproval({ ...a, recordId: 'p2' })).toBe(false);
    expect(verifyApproval({ ...a, digest: 'f'.repeat(64) })).toBe(false);
  });

  it('cannot be claimed by someone else\u2019s key', () => {
    const other = newSigningKey();
    const a = approve();
    expect(verifyApproval({ ...a, signer: { ...a.signer, publicKey: other.publicKey } })).toBe(false);
  });

  it('cannot have the signer\u2019s name swapped', () => {
    const a = approve();
    expect(verifyApproval({ ...a, signer: { ...a.signer, name: 'Professor Someone Else' } })).toBe(false);
  });

  it('refuses rubbish without throwing', () => {
    expect(readApproval('not json')).toBeNull();
    expect(readApproval(JSON.stringify({ format: APPROVAL_FORMAT, version: 1, decision: 'maybe' }))).toBeNull();
    expect(verifyApproval({ ...approve(), signature: 'zz' })).toBe(false);
  });
});

describe('importing a file somebody sends you', () => {
  it('accepts a good one', () => {
    const p = checkApproval(approvalFile(approve()), rec(), trusted);
    expect(p.kind).toBe('ok');
    expect(problemText(p)).toMatch(/Signed by Dr Supervisor on 2026-06-01/);
  });

  it('refuses a file that is not an approval', () => {
    expect(checkApproval('{"hello":1}', rec(), trusted).kind).toBe('unreadable');
  });

  it('refuses one that has been tampered with', () => {
    const text = approvalFile(approve(request(), 'changes-needed'));
    const tampered = text.replace('"changes-needed"', '"approved"');
    const p = checkApproval(tampered, rec(), trusted);
    expect(p.kind).toBe('forged');
    expect(problemText(p)).toMatch(/does not match its contents/);
  });

  it('refuses a real signature from a key you have not trusted', () => {
    const stranger = newSigningKey();
    const a = signApproval(request(), 'approved', undefined, stranger.seed, 'Someone', T0);
    const p = checkApproval(approvalFile(a), rec(), []);
    expect(p.kind).toBe('unknown-signer');
    expect(problemText(p)).toContain(fingerprint(stranger.publicKey));
  });

  it('refuses one meant for a different record', () => {
    const p = checkApproval(approvalFile(approve()), rec({ id: 'p2' }), trusted);
    expect(p.kind).toBe('wrong-record');
  });

  it('notices one that is already recorded', () => {
    const a = approve();
    const already = rec({ data: addApproval(rec(), a) as never });
    expect(checkApproval(approvalFile(a), already, trusted).kind).toBe('already-there');
  });
});

describe('what the record then says', () => {
  it('starts with nothing', () => {
    expect(signState(rec())).toBe('none');
    expect(latestApproval(rec())).toBeNull();
    expect(STATE_WORDS.none).toBe('Not sent for approval');
  });

  it('says approved once the file is in', () => {
    const r = rec({ data: addApproval(rec(), approve()) as never });
    expect(signState(r)).toBe('approved');
    expect(approvalsOf(r)).toHaveLength(1);
  });

  it('says changes asked for when that is what was signed', () => {
    const r = rec({ data: addApproval(rec(), approve(request(), 'changes-needed')) as never });
    expect(signState(r)).toBe('changes-needed');
  });

  it('lapses when the procedure is edited afterwards', () => {
    const approved = rec({ data: addApproval(rec(), approve()) as never });
    const edited = { ...approved, data: { ...(approved.data as object), objective: 'Make 100 mL instead' } as never };
    expect(signState(edited)).toBe('lapsed');
    expect(STATE_WORDS.lapsed).toBe('Edited since it was approved');
  });

  it('keeps every approval, and the newest one decides', () => {
    const first = approve(request(), 'changes-needed', 'Add the filtration step.');
    const withFirst = rec({ data: addApproval(rec(), first) as never });
    const second = signApproval(request(), 'approved', 'Now fine.', sup.seed, 'Dr Supervisor', T0 + 7200_000);
    const both = rec({ data: addApproval(withFirst, second) as never });
    expect(approvalsOf(both)).toHaveLength(2);
    expect(latestApproval(both)!.comment).toBe('Now fine.');
    expect(signState(both)).toBe('approved');
  });

  it('can have one taken off again', () => {
    const a = approve();
    const r = rec({ data: addApproval(rec(), a) as never });
    expect(approvalsOf({ ...r, data: removeApproval(r, a.signature) as never })).toEqual([]);
  });
});

describe('the list for the thesis report', () => {
  const approved = rec({ data: addApproval(rec(), approve(request(), 'approved', 'Clear enough to follow.')) as never });
  const other = rec({
    id: 'p2',
    data: { name: 'HPLC assay', objective: 'Quantify sumatriptan' } as never,
  });
  const edited = {
    ...rec({ id: 'p3', data: addApproval(rec({ id: 'p3' }), approve()) as never }),
    data: { ...(addApproval(rec({ id: 'p3' }), approve()) as object), objective: 'changed' } as never,
  };

  const fakeVault = (recs: Rec[]) =>
    ({
      allUserRecords: () => recs,
      schema: (id: string) => (id === 'procedures' ? schema : undefined),
    }) as unknown as Vault;

  it('lists only what has been signed', () => {
    const list = allApprovals(fakeVault([approved, other]));
    expect(list).toHaveLength(1);
    expect(list[0].approval.title).toBe('Preparation of the gellan gel');
    expect(list[0].state).toBe('approved');
  });

  it('builds the table', () => {
    const rows = approvalRows(fakeVault([approved]), (ms) => new Date(ms).toISOString().slice(0, 10));
    expect(rows[0]).toEqual([
      'Experimental procedures',
      'Preparation of the gellan gel',
      'Dr Supervisor',
      'Read and approved',
      '2026-06-01',
      'matches',
      'Clear enough to follow.',
    ]);
  });

  it('marks in the table anything edited since it was signed', () => {
    const rows = approvalRows(fakeVault([edited]), () => '-');
    expect(rows[0][5]).toBe('EDITED SINCE');
  });

  it('sums it up in a sentence', () => {
    expect(approvalSummary(fakeVault([other]))).toBe('Nothing has been signed off by a supervisor.');
    expect(approvalSummary(fakeVault([approved]))).toBe(
      '1 item carries a supervisor\u2019s signature, and it still matches what was signed.',
    );
    expect(approvalSummary(fakeVault([approved, edited]))).toBe(
      '2 items carry a supervisor\u2019s signature, of which 1 has been edited since and no longer matches.',
    );
  });
});
