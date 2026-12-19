// The panel that connects your app to your supervisor's app.

import { useEffect, useState } from 'react';
import { Modal } from '../ui/components';
import { toast, useVault } from '../ui/store';
import { codeFromText, inviteUrl, isCode, prettyCode } from '../net/link';
import { live, useLive } from '../net/live';
import { MAX_ATTACHMENT } from '../net/chat';

const niceSize = Math.round(MAX_ATTACHMENT / 100_000) / 10; // MB, one decimal

/** The pairing code must not stay in the address bar or the browser history. */
function forgetCodeInAddress() {
  if (/[?&]join=/.test(location.hash)) history.replaceState(null, '', '#/supervisor');
}

export function LinkPanel({ joinFromLink }: { joinFromLink?: string }) {
  const { link, status } = useLive();
  useEffect(() => {
    if (joinFromLink) forgetCodeInAddress();
  }, [joinFromLink]);
  const [show, setShow] = useState(false);
  const [join, setJoin] = useState(joinFromLink ?? '');
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState('');
  const [asking, setAsking] = useState<null | 'join' | 'stop'>(joinFromLink ? 'join' : null);
  useVault(); // redraw when the vault changes

  const create = async () => {
    setBusy(true);
    try {
      const made = await live.createLink();
      setShow(true);
      toast('Live chat is on. Send the link to your supervisor.');
      return made;
    } catch (e) {
      toast(`Could not start: ${(e as Error).message}`, { kind: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const useLink = async () => {
    const code = codeFromText(join);
    if (!code) {
      toast('That does not look like a link. Paste the whole link your supervisor sent.', { kind: 'error' });
      return;
    }
    setBusy(true);
    try {
      await live.joinLink(code);
      forgetCodeInAddress();
      setAsking(null);
      setJoin('');
      toast('Connected. Messages will now reach each other.');
    } catch (e) {
      toast(`Could not connect: ${(e as Error).message}`, { kind: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const stop = async () => {
    await live.disconnect();
    setAsking(null);
    toast('Live chat is off. The conversation stays on this device.');
  };

  const joinModal = asking === 'join' && (
    <Modal onClose={() => setAsking(null)}>
      <h2>Paste the link you were sent</h2>
      <label className="field">
        <span>Link or code</span>
        <textarea rows={3} value={join} onChange={(e) => setJoin(e.target.value)} id="f-joinlink" />
      </label>
      <p className="small muted">
        It looks like <code>…/thesis-lab/#/supervisor?join=…</code>. Opening the link on this device fills this in
        by itself.
      </p>
      <p className="small muted">
        On an iPhone with the app on the Home Screen, the link opens in Safari instead of the app: open the app
        from the Home Screen and paste the link here.
      </p>
      {link && (
        <p className="small">
          <strong>You are already connected.</strong> Connecting with this link replaces the current one.
        </p>
      )}
      <div className="row">
        <button className="primary" onClick={useLink} disabled={busy || !isCode(codeFromText(join) ?? '')}>
          Connect
        </button>
        <button onClick={() => setAsking(null)}>Cancel</button>
      </div>
    </Modal>
  );

  if (!link) {
    return (
      <>
        <div className="card link-panel">
          <div className="spread">
            <strong>💬 Live chat with your supervisor</strong>
            <span className="chip">off</span>
          </div>
          <p className="small muted">
            Right now this conversation only lives on this device. Switch the live chat on and the two of you can write
            to each other in real time – from your phone and their computer.
          </p>
          <div className="row">
            <button className="primary" onClick={create} disabled={busy}>
              🔗 Create a link for my supervisor
            </button>
            <button onClick={() => setAsking('join')} disabled={busy}>
              📥 I was sent a link
            </button>
          </div>
        </div>
        {joinModal}
      </>
    );
  }

  const url = inviteUrl(link.code);
  const dot = status.state === 'online' ? '🟢' : status.state === 'connecting' ? '🟡' : '⚪';
  const word = status.state === 'online' ? 'live' : status.state === 'connecting' ? 'connecting…' : 'not connected';

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast('Link copied. Paste it in a message to your supervisor.');
    } catch {
      setShow(true);
      toast('Copy it by hand from the box below.', { kind: 'error' });
    }
  };

  const share = async () => {
    try {
      await navigator.share?.({ title: 'Thesis Lab chat', text: 'Join my thesis conversation', url });
    } catch {
      // the person closed the share sheet
    }
  };

  return (
    <>
      <div className="card link-panel connected">
        <button className="bar" onClick={() => setShow((o) => !o)} aria-expanded={show}>
          <span className={`chip ${status.state === 'online' ? 'ok' : ''}`}>
            {dot} {word}
          </span>
          <span className="small muted grow">
            {status.sending > 0
              ? `Sending ${status.sending} message${status.sending > 1 ? 's' : ''}…`
              : status.state === 'online'
                ? 'Live chat with your supervisor is on'
                : status.detail || 'Trying to connect…'}
          </span>
          <span className="small muted">{show ? '▴' : '▾'}</span>
        </button>
        {show && (
          <div className="link-box">
            <label className="field">
              <span>What to call the other person</span>
              <input
                id="f-peername"
                value={name || link.peerName}
                onChange={(e) => setName(e.target.value)}
                onBlur={() => void live.rename(name || link.peerName)}
                placeholder="Supervisor"
              />
            </label>
            <p className="small">
              Send this link to your supervisor once. They open it on their phone or computer and press{' '}
              <strong>Connect</strong>. After that you simply write to each other.
            </p>
            <textarea readOnly rows={3} value={url} onFocus={(e) => e.target.select()} id="f-invite" />
            <p className="small muted">
              Code: <code>{prettyCode(link.code)}</code>
            </p>
            <div className="row">
              <button className="small" onClick={copy}>
                📋 Copy the link
              </button>
              {typeof navigator.share === 'function' && (
                <button className="small" onClick={share}>
                  📤 Send it
                </button>
              )}
              <button className="small" onClick={() => void live.retryPending()}>
                ↻ Send again
              </button>
              <button className="small danger" onClick={() => setAsking('stop')}>
                Stop
              </button>
            </div>
            <details className="small">
              <summary>What the servers in the middle can see</summary>
              <ul>
                <li>Every message, picture and voice note is locked on this device before it leaves.</li>
                <li>
                  The relay servers that pass it on hold only scrambled bytes. They cannot read the text, open the
                  pictures or tell who you are.
                </li>
                <li>
                  Only this conversation travels. Batches, results, notebook and everything else never leave the device.
                </li>
                <li>
                  Anyone who gets hold of the link can read the conversation – send it like a password, and press{' '}
                  <strong>Stop</strong> if it goes astray.
                </li>
                <li>Files up to about {niceSize} MB each can be sent. Bigger ones stay here and are left out.</li>
              </ul>
            </details>
          </div>
        )}
      </div>
      {joinModal}
      {asking === 'stop' && (
        <Modal onClose={() => setAsking(null)}>
          <h2>Stop the live chat?</h2>
          <p>
            Messages will no longer travel between the two of you. Everything already written stays on this device, and
            you can start a new link later.
          </p>
          <div className="row">
            <button className="danger" onClick={stop}>
              Stop the live chat
            </button>
            <button onClick={() => setAsking(null)}>Keep it on</button>
          </div>
        </Modal>
      )}
    </>
  );
}
