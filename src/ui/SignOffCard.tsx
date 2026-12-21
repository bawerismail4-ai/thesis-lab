// What a procedure or a batch says about its supervisor's approval, and the
// two buttons that move it along: send it out, bring the signature back.

import { useState } from 'react';
import { recordTitle, valueText } from '../core/records';
import {
  DECISION_WORDS,
  STATE_MARK,
  STATE_WORDS,
  addApproval,
  approvalsOf,
  checkApproval,
  fingerprint,
  latestApproval,
  makeRequest,
  problemText,
  removeApproval,
  requestFile,
  saveTrusted,
  signState,
  trustedSigners,
  type SignState,
} from '../core/signoff';
import type { Rec } from '../core/types';
import { pickFile, saveFile } from './files';
import { toast, useVault, vault } from './store';

const CHIP: Record<SignState, string> = {
  none: 'chip',
  approved: 'chip ok',
  'changes-needed': 'chip warn',
  lapsed: 'chip warn',
};

export function SignOffBadge({ rec }: { rec: Rec }) {
  const state = signState(rec);
  if (state === 'none') return null;
  return (
    <span className={CHIP[state]} title={STATE_WORDS[state]}>
      {STATE_MARK[state]} {STATE_WORDS[state]}
    </span>
  );
}

const date = (ms: number) => new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

/** Everything in the record, written out so the supervisor can read it. */
export function readableSummary(rec: Rec, v: ReturnType<typeof useVault>): string {
  const schema = v.schema(rec.col);
  if (!schema) return '';
  const lines: string[] = [];
  for (const f of schema.fields) {
    const text = valueText(f, rec.data[f.id], v).trim();
    if (!text) continue;
    lines.push(`## ${f.label}${f.unit ? ` (${f.unit})` : ''}\n${text}`);
  }
  return lines.join('\n\n');
}

export function SignOffCard({ rec }: { rec: Rec }) {
  const v = useVault();
  const [busy, setBusy] = useState(false);
  const schema = v.schema(rec.col);
  const state = signState(rec);
  const last = latestApproval(rec);
  const all = approvalsOf(rec);

  const sendOut = async () => {
    const summary = readableSummary(rec, v);
    const author = (v.getSecret<string>('author') as string | undefined) ?? undefined;
    const req = makeRequest(rec, schema!, summary, author);
    const name = `${(req.title || 'procedure').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40)}-for-approval.tlask`;
    await saveFile(new Blob([requestFile(req)], { type: 'application/json' }), name, 'application/json');
    toast('Saved. Send that file to your supervisor however you like.');
  };

  const bringBack = async () => {
    const files = await pickFile('.tlsign,.json,application/json');
    if (!files.length) return;
    setBusy(true);
    try {
      const text = await files[0].text();
      const problem = checkApproval(text, rec, trustedSigners(v));
      if (problem.kind === 'unknown-signer') {
        const a = problem.approval;
        const ok = confirm(
          `This file is really signed by the key below, but you have not trusted that key yet.\n\n` +
            `Name on it: ${a.signer.name || '(none)'}\n` +
            `Fingerprint: ${fingerprint(a.signer.publicKey)}\n\n` +
            `Check that fingerprint with your supervisor — out loud, not by message — before you say yes.\n\n` +
            `Trust this key from now on?`,
        );
        if (!ok) {
          toast('Nothing recorded.', { kind: 'error' });
          return;
        }
        await saveTrusted(v, [...trustedSigners(v), { name: a.signer.name, publicKey: a.signer.publicKey, trustedAt: Date.now() }]);
        const again = checkApproval(text, rec, trustedSigners(v));
        if (again.kind !== 'ok') {
          toast(problemText(again), { kind: 'error' });
          return;
        }
        await vault.update(rec, addApproval(rec, again.approval) as never, `Supervisor sign-off recorded: ${recordTitle(rec, schema)}`);
        toast(problemText(again));
        return;
      }
      if (problem.kind !== 'ok') {
        toast(problemText(problem), { kind: 'error' });
        return;
      }
      await vault.update(rec, addApproval(rec, problem.approval) as never, `Supervisor sign-off recorded: ${recordTitle(rec, schema)}`);
      toast(problemText(problem));
    } finally {
      setBusy(false);
    }
  };

  const drop = async (signature: string) => {
    if (!confirm('Take this signature off the record? It can be imported again from the file.')) return;
    await vault.update(rec, removeApproval(rec, signature) as never, `Sign-off removed: ${recordTitle(rec, schema)}`);
  };

  return (
    <div className={`verify-card ${state === 'approved' ? 'verified' : state === 'none' ? 'draft' : 'lapsed'}`}>
      <div className="spread">
        <strong>
          ✍️ {STATE_MARK[state]} {STATE_WORDS[state]}
        </strong>
        <span className="row" style={{ gap: '0.4rem' }}>
          <button onClick={sendOut}>Send for sign-off</button>
          <button className="primary" disabled={busy} onClick={bringBack}>
            Record the reply
          </button>
        </span>
      </div>

      {state === 'none' && (
        <p className="small muted">
          &ldquo;Send for sign-off&rdquo; saves a readable file of this entry. Your supervisor opens it in their own copy
          of this app, reads it and signs it. Nothing goes over the internet.
        </p>
      )}
      {state === 'approved' && last && (
        <p className="small muted">
          Signed by {last.signer.name || 'your supervisor'} on {date(last.at)}
          {last.comment ? ` — ${last.comment.replace(/[.\s]+$/, '')}` : ''}. The signature covers this text as it stands;
          editing it will show as needing signing again.
        </p>
      )}
      {state === 'changes-needed' && last && (
        <p className="small">
          {last.signer.name || 'Your supervisor'} asked for changes on {date(last.at)}
          {last.comment ? `: ${last.comment}` : '.'}
        </p>
      )}
      {state === 'lapsed' && last && (
        <p className="small">
          This was signed on {date(last.at)}, and has been edited since. What was approved is not what is here now — send
          it again.
        </p>
      )}

      {all.length > 0 && (
        <details style={{ marginTop: '0.5rem' }}>
          <summary className="small">
            {all.length} signature{all.length === 1 ? '' : 's'} on file
          </summary>
          <ul className="list small">
            {[...all]
              .sort((a, b) => b.at - a.at)
              .map((a) => (
                <li key={a.signature}>
                  <div className="item">
                    <div className="spread">
                      <span>
                        <strong>{DECISION_WORDS[a.decision]}</strong> — {a.signer.name || '(unnamed)'}, {date(a.at)}
                      </span>
                      <button className="ghost small" onClick={() => drop(a.signature)}>
                        Remove
                      </button>
                    </div>
                    {a.comment && <div className="muted">{a.comment}</div>}
                    <div className="muted">Key {fingerprint(a.signer.publicKey)}</div>
                  </div>
                </li>
              ))}
          </ul>
        </details>
      )}
    </div>
  );
}
