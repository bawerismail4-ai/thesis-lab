// The supervisor's side of the sign-off, and the student's list of who they
// trust. One page, because which half you use depends only on which hat you
// are wearing.

import { useState } from 'react';
import {
  DECISION_WORDS,
  allApprovals,
  approvalFile,
  approvalSummary,
  fingerprint,
  newSigningKey,
  ownKey,
  publicKeyOf,
  readRequest,
  saveOwnKey,
  saveTrusted,
  signApproval,
  signState,
  trustedSigners,
  type Decision,
  type Request,
} from '../core/signoff';
import { copyText } from '../ui/CrossCheck';
import { Empty } from '../ui/components';
import { pickFile, saveFile } from '../ui/files';
import { href } from '../ui/router';
import { toast, useVault } from '../ui/store';
import { Icon } from '../ui/Icon';

const date = (ms: number) => new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

export function SignOffPage() {
  const [tab, setTab] = useState<'mine' | 'supervisor' | 'keys'>('mine');
  return (
    <div>
      <h1><Icon glyph={"\u270d\ufe0f"} label="Supervisor sign-off" /> Supervisor sign-off</h1>
      <p className="muted">
        A signature your supervisor makes on their own device, carried across on a file. Nothing goes over the internet,
        and nothing can be signed in your supervisor&rsquo;s name but by their own copy of this app.
      </p>
      <div className="row tabs" style={{ flexWrap: 'wrap' }}>
        <button className={tab === 'mine' ? 'primary' : ''} onClick={() => setTab('mine')}>
          📄 What has been signed
        </button>
        <button className={tab === 'supervisor' ? 'primary' : ''} onClick={() => setTab('supervisor')}>
          I am the supervisor
        </button>
        <button className={tab === 'keys' ? 'primary' : ''} onClick={() => setTab('keys')}>
          🔑 Keys I trust
        </button>
      </div>
      {tab === 'mine' ? <Signed /> : tab === 'supervisor' ? <Supervisor /> : <Keys />}
    </div>
  );
}

// ------------------------------------------------------- the student's list

function Signed() {
  const v = useVault();
  const all = allApprovals(v);
  const byRecord = new Map<string, (typeof all)[number]>();
  for (const a of all) if (!byRecord.has(a.rec.id)) byRecord.set(a.rec.id, a);

  return (
    <>
      <div className={`banner ${all.some((a) => a.state === 'lapsed') ? 'warn' : 'info'}`}>
        <div>
          <strong>{approvalSummary(v)}</strong>
        </div>
      </div>
      <div className="card">
        {byRecord.size === 0 ? (
          <Empty>
            Nothing has been signed off yet.
            <br />
            <span className="small">
              Open a procedure or a batch and press &ldquo;Send for sign-off&rdquo; on it. The file that saves is what
              you give your supervisor.
            </span>
          </Empty>
        ) : (
          <ul className="list">
            {[...byRecord.values()].map(({ rec, schema, approval, state }) => (
              <li key={rec.id}>
                <a href={href('s', rec.col, 'r', rec.id)}>
                  <div className="spread">
                    <span className="item-title">{approval.title}</span>
                    <span className={`chip ${state === 'approved' ? 'ok' : 'warn'}`}>
                      {state === 'lapsed' ? '! edited since' : DECISION_WORDS[approval.decision]}
                    </span>
                  </div>
                  <div className="small muted">
                    {schema?.name ?? rec.col} · {approval.signer.name || '(unnamed)'} · {date(approval.at)}
                    {approval.comment ? ` · ${approval.comment}` : ''}
                  </div>
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="card soft">
        <strong>How it works</strong>
        <ol className="small" style={{ margin: '0.4rem 0 0', paddingLeft: '1.1rem' }}>
          <li>Open the procedure or batch and press &ldquo;Send for sign-off&rdquo;. A readable file is saved.</li>
          <li>Give your supervisor that file — email, a message, a USB stick, whatever suits.</li>
          <li>
            Your supervisor opens their own copy of this app, goes to &ldquo;I am the supervisor&rdquo;, reads it and
            signs.
          </li>
          <li>They send the small signed file back. Press &ldquo;Record the reply&rdquo; on the same entry.</li>
          <li>
            The app checks the signature itself. If anyone has changed a word of the file, it says so and records
            nothing.
          </li>
        </ol>
      </div>
    </>
  );
}

// ---------------------------------------------------- the supervisor's side

function Supervisor() {
  const v = useVault();
  const key = ownKey(v);
  const [name, setName] = useState(key?.name ?? '');
  const [request, setRequest] = useState<Request | null>(null);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);

  const makeKey = async () => {
    if (!name.trim()) {
      toast('Put your name in first — it goes on every signature.', { kind: 'error' });
      return;
    }
    const k = newSigningKey();
    await saveOwnKey(v, { seed: k.seed, name: name.trim() });
    toast('Signing key made. It never leaves this device.');
  };

  const open = async () => {
    const files = await pickFile('.tlask,.json,application/json');
    if (!files.length) return;
    const req = readRequest(await files[0].text());
    if (!req) {
      toast('That is not a request for approval.', { kind: 'error' });
      return;
    }
    setRequest(req);
    setComment('');
  };

  const sign = async (decision: Decision) => {
    if (!key || !request) return;
    setBusy(true);
    try {
      const a = signApproval(request, decision, comment, key.seed, name.trim() || key.name);
      const file = `${(request.title || 'procedure').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40)}-signed.tlsign`;
      await saveFile(new Blob([approvalFile(a)], { type: 'application/json' }), file, 'application/json');
      toast('Signed. Send that file back to your student.');
    } finally {
      setBusy(false);
    }
  };

  if (!key) {
    return (
      <div className="card">
        <h2>Make your signing key</h2>
        <p className="small muted">
          Do this once, on the device you will sign from. The key is kept inside this app&rsquo;s own encrypted store on
          this device and is never sent anywhere. Your student keeps only the public half of it, which cannot sign
          anything.
        </p>
        <label className="field">
          <span className="lbl">Your name, as it should appear on the signature</span>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Dr A. Supervisor" />
        </label>
        <button className="primary" onClick={makeKey}>
          Make my signing key
        </button>
        <p className="small muted">
          If you are the student, you do not need this. Use the other two tabs.
        </p>
      </div>
    );
  }

  const pub = publicKeyOf(key.seed);
  return (
    <>
      <div className="card">
        <h2>Your key</h2>
        <p className="small">
          <strong>{key.name}</strong>
          <br />
          Fingerprint: <code>{fingerprint(pub)}</code>
        </p>
        <p className="small muted">
          Read that fingerprint out to your student once, out loud, so they can trust it. Then every file you sign is
          checked against it automatically.
        </p>
        <div className="row wrap">
          <button
            onClick={async () => {
              const ok = await copyText(pub);
              toast(ok ? 'Public key copied.' : 'Could not copy.', { kind: ok ? 'ok' : 'error' });
            }}
          >
            Copy my public key
          </button>
          <button
            className="ghost danger"
            onClick={async () => {
              if (!confirm('Throw this key away? Everything you have already signed stays valid, but you cannot sign with it again.')) return;
              await saveOwnKey(v, null);
              toast('Key removed.');
            }}
          >
            Throw it away
          </button>
        </div>
      </div>

      <div className="card">
        <h2>Read and sign</h2>
        <button className="primary" onClick={open}>
          Open a request from your student
        </button>
        {request && (
          <>
            <h3 style={{ marginTop: '1rem' }}>{request.title}</h3>
            <p className="small muted">
              {request.student ? `From ${request.student}. ` : ''}Written out on {date(request.at)}.
            </p>
            <div className="readable" style={{ maxHeight: '26rem', overflow: 'auto', whiteSpace: 'pre-wrap' }}>
              {request.summary || '(nothing written in it yet)'}
            </div>
            <label className="field">
              <span className="lbl">Comment (optional, and signed with the rest)</span>
              <input
                type="text"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="e.g. add the filtration step before the autoclave"
              />
            </label>
            <div className="row wrap">
              <button className="primary" disabled={busy} onClick={() => sign('approved')}>
                ✓ Approve and sign
              </button>
              <button disabled={busy} onClick={() => sign('changes-needed')}>
                ✎ Ask for changes and sign
              </button>
            </div>
            <p className="small muted">
              Either way a small file is saved. Send it back to your student; it is the signature, and it cannot be
              altered without showing.
            </p>
          </>
        )}
      </div>
    </>
  );
}

// -------------------------------------------------------------- trusted keys

function Keys() {
  const v = useVault();
  const list = trustedSigners(v);
  const [name, setName] = useState('');
  const [pub, setPub] = useState('');

  const add = async () => {
    const key = pub.trim().toLowerCase();
    if (!/^[0-9a-f]{64}$/.test(key)) {
      toast('A public key is 64 letters and numbers. Copy the whole thing.', { kind: 'error' });
      return;
    }
    if (list.some((s) => s.publicKey === key)) {
      toast('That key is already trusted.', { kind: 'error' });
      return;
    }
    await saveTrusted(v, [...list, { name: name.trim() || 'Supervisor', publicKey: key, trustedAt: Date.now() }]);
    setName('');
    setPub('');
    toast('Trusted.');
  };

  const drop = async (key: string) => {
    if (!confirm('Stop trusting this key? Signatures already recorded stay where they are.')) return;
    await saveTrusted(
      v,
      list.filter((s) => s.publicKey !== key),
    );
  };

  return (
    <>
      <div className="card">
        <h2>Keys you trust</h2>
        {list.length === 0 ? (
          <p className="small muted">
            None yet. You can add one here, or simply import a signed file — the app will show you its fingerprint and
            ask whether to trust it.
          </p>
        ) : (
          <ul className="list">
            {list.map((s) => (
              <li key={s.publicKey}>
                <div className="item">
                  <div className="spread">
                    <span className="item-title">{s.name}</span>
                    <button className="ghost small" onClick={() => drop(s.publicKey)}>
                      Stop trusting
                    </button>
                  </div>
                  <div className="small muted">
                    <code>{fingerprint(s.publicKey)}</code>
                    {s.trustedAt ? ` · trusted ${date(s.trustedAt)}` : ''}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="card">
        <h3>Add one by hand</h3>
        <label className="field">
          <span className="lbl">Whose key is it?</span>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Dr A. Supervisor" />
        </label>
        <label className="field">
          <span className="lbl">Their public key</span>
          <textarea rows={2} value={pub} onChange={(e) => setPub(e.target.value)} placeholder="64 letters and numbers" />
          <span className="help">
            They find it under &ldquo;I am the supervisor&rdquo; in their own copy of the app. Check the fingerprint with
            them out loud before you trust it.
          </span>
        </label>
        <button className="primary" onClick={add}>
          Trust this key
        </button>
      </div>
    </>
  );
}

export { signState };
