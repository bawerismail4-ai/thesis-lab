// The panel that connects your app to your supervisor's app.

import { useEffect, useState } from 'react';
import { Modal } from '../ui/components';
import { toast, useVault } from '../ui/store';
import { codeFromText, inviteUrl, isCode, prettyCode } from '../net/link';
import { live, useLive } from '../net/live';
import { MAX_ATTACHMENT } from '../net/chat';
import { RELAY_FACTS, RELAY_NAMES, consentLine } from '../net/consent';

const dayText = (ms: number) => new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });

const niceSize = Math.round(MAX_ATTACHMENT / 100_000) / 10; // MB, one decimal

/** The pairing code must not stay in the address bar or the browser history. */
function forgetCodeInAddress() {
  if (/[?&]join=/.test(location.hash)) history.replaceState(null, '', '#/supervisor');
}

/**
 * What the relay servers can and cannot see, in full, before anything is
 * switched on. The wording lives in one place (net/consent.ts) so it cannot
 * drift away from what the app really does.
 */
export function RelayFacts() {
  const line = (kind: 'can' | 'cannot' | 'care', mark: string) =>
    RELAY_FACTS.filter((f) => f.kind === kind).map((f) => (
      <li key={f.text}>
        <span aria-hidden="true">{mark}</span> {f.text}
      </li>
    ));
  return (
    <div className="relay-facts">
      <p className="small">
        The two apps do not talk to each other directly. They hand sealed blocks of bytes to a few public servers
        called relays, and each app picks its own up again. Today those servers are:
      </p>
      <div className="small relay-list">
        {RELAY_NAMES.map((r) => (
          <code key={r} className="relay-name">
            {r}
          </code>
        ))}
      </div>
      <p className="small">
        <strong>What they cannot see</strong>
      </p>
      <ul className="small">{line('cannot', '\u2714\ufe0f')}</ul>
      <p className="small">
        <strong>What they can see</strong>
      </p>
      <ul className="small">{line('can', '\u26a0\ufe0f')}</ul>
      <p className="small">
        <strong>Worth knowing</strong>
      </p>
      <ul className="small">{line('care', '\ud83d\udd11')}</ul>
    </div>
  );
}

export function LinkPanel({ joinFromLink }: { joinFromLink?: string }) {
  const { link, status, consent, allowed } = useLive();
  const [reading, setReading] = useState(false);
  const [understood, setUnderstood] = useState(false);
  useEffect(() => {
    if (joinFromLink) forgetCodeInAddress();
  }, [joinFromLink]);
  const [show, setShow] = useState(false);
  const [join, setJoin] = useState(joinFromLink ?? '');
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState('');
  const [asking, setAsking] = useState<null | 'join' | 'stop'>(joinFromLink ? 'join' : null);
  useVault(); // redraw when the vault changes

  const turnOn = async () => {
    setBusy(true);
    try {
      await live.allow();
      setReading(false);
      setUnderstood(false);
      toast('The live chat is switched on. Now link the two apps.');
    } catch (e) {
      toast(`Could not switch it on: ${(e as Error).message}`, { kind: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const offAgain = async () => {
    await live.turnOff();
    setAsking(null);
    toast('The internet is off for this app again. Your conversation stays on this device.');
  };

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

  const readModal = reading && (
    <Modal onClose={() => setReading(false)}>
      <h2>Before you switch the live chat on</h2>
      <p className="small">
        Everything else in this app stays on this device and never touches the internet. The live chat is the one
        exception, and only if you switch it on here. Please read this first.
      </p>
      <RelayFacts />
      <label className="check">
        <input
          type="checkbox"
          id="f-understood"
          checked={understood}
          onChange={(e) => setUnderstood(e.target.checked)}
        />
        <span>I have read this and I want to use the live chat.</span>
      </label>
      <div className="row">
        <button className="primary" onClick={turnOn} disabled={!understood || busy}>
          Switch the live chat on
        </button>
        <button onClick={() => setReading(false)}>Not now</button>
      </div>
      <p className="small muted">
        You can switch it off again at any time, and the conversation already on this device stays.
      </p>
    </Modal>
  );

  if (!allowed) {
    return (
      <>
        <div className="card link-panel">
          <div className="spread">
            <strong>🔒 The internet is off for this app</strong>
            <span className="chip">off</span>
          </div>
          <p className="small muted">
            Nothing you record leaves this device. Apart from loading the app itself from the web address you
            opened, no connection is made at all. Write your supervisor’s words down here yourself, send the whole
            thread as a <strong>PDF</strong>, or use the message file below.
          </p>
          <p className="small muted">
            If you would like to write to each other in real time instead, the live chat can be switched on. It sends
            only this conversation, locked, through public relay servers.
          </p>
          {joinFromLink && (
            <p className="small">
              <strong>Someone has sent you a link.</strong> It is kept here for the moment. To use it, read what it
              means and switch the live chat on; the link is then offered to you straight away.
            </p>
          )}
          <div className="row">
            <button className="primary" onClick={() => setReading(true)} disabled={busy}>
              💬 Read what this means, then switch it on
            </button>
          </div>
        </div>
        {readModal}
      </>
    );
  }

  if (!link) {
    return (
      <>
        <div className="card link-panel">
          <div className="spread">
            <strong>💬 Live chat with your supervisor</strong>
            <span className="chip">on, not linked yet</span>
          </div>
          <p className="small muted">{consentLine(consent, dayText)} Now link the two apps, once.</p>
          <div className="row">
            <button className="primary" onClick={create} disabled={busy}>
              🔗 Create a link for my supervisor
            </button>
            <button onClick={() => setAsking('join')} disabled={busy}>
              📥 I was sent a link
            </button>
            <button className="small danger" onClick={offAgain} disabled={busy}>
              Switch the internet off again
            </button>
          </div>
          <details className="small">
            <summary>What the servers in the middle can see</summary>
            <RelayFacts />
          </details>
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
              <RelayFacts />
              <p className="small muted">
                Files up to about {niceSize} MB each can be sent. Bigger ones stay here and are left out.
              </p>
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
              Stop this link
            </button>
            <button className="danger" onClick={offAgain}>
              Switch the internet off for this app
            </button>
            <button onClick={() => setAsking(null)}>Keep it on</button>
          </div>
          <p className="small muted">
            <strong>Stop this link</strong> drops the link but leaves the live chat switched on, so you can make a new
            one without reading the explanation again. <strong>Switch the internet off</strong> puts the app back to
            making no connection at all.
          </p>
        </Modal>
      )}
    </>
  );
}
