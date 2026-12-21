// Writing to your supervisor with no internet at all: the message file.
//
// You save a small locked file, send it however you like, and they open it in
// their copy of the app with the code you agreed. Nothing is uploaded.

import { useEffect, useState } from 'react';
import { Modal } from './components';
import { toast, useVault, vault } from './store';
import { pickFile, saveFile } from './files';
import {
  MessageFileError,
  isFileCode,
  messageFileName,
  newFileCode,
  openMessageFile,
  packMessages,
} from '../net/messageFile';
import {
  absorbPayloads,
  buildPayloads,
  markHandedOver,
  myMessages,
  notHandedOver,
  summaryText,
} from '../net/offlineMessages';
import { live, useLive } from '../net/live';
import type { Rec } from '../core/types';

/** The code is remembered so the two of you keep using the same one. */
const CODE_KEY = 'messageFileCode';

type Which = 'new' | 'all';

export function MessageFileCard({ col }: { col: string }) {
  const v = useVault();
  const { link } = useLive();
  const [open, setOpen] = useState(false);
  const [doing, setDoing] = useState<null | 'send' | 'receive'>(null);
  const [code, setCode] = useState('');
  const [typed, setTyped] = useState('');
  const [which, setWhich] = useState<Which>('new');
  const [busy, setBusy] = useState(false);

  const all = myMessages(v.list(col));
  const waiting = notHandedOver(v.list(col));

  useEffect(() => {
    if (!open) return;
    const saved = vault.getSecret<string>(CODE_KEY);
    if (saved) {
      setCode(saved);
      return;
    }
    // Made once and kept, so the code does not change under you between one
    // file and the next. If the two apps are already linked, the link’s own
    // code is used, and then neither of you has a second secret to share.
    const first = link?.code ?? newFileCode();
    setCode(first);
    void vault.setSecret(CODE_KEY, first);
  }, [open, link]);

  const rememberCode = async (value: string) => {
    setCode(value);
    await vault.setSecret(CODE_KEY, value);
  };

  // Every device makes its own name the first time it needs one, so a message
  // written here is never mistaken for one that came from the other person.
  const device = (): Promise<string> => live.deviceId(vault);

  const chosen = (): Rec[] => (which === 'all' ? all : waiting);

  const makeFile = async () => {
    const recs = chosen();
    if (!recs.length) {
      toast('There is nothing of yours to send yet.', { kind: 'error' });
      return;
    }
    if (!isFileCode(code)) {
      toast('The code is too short. Press "New code" or type a longer one.', { kind: 'error' });
      return;
    }
    setBusy(true);
    try {
      const plan = await buildPayloads(vault, recs, await device(), link?.side);
      const bytes = await packMessages(plan.payloads, code);
      await rememberCode(code);
      const how = await saveFile(bytes, messageFileName(), 'application/json');
      if (how === 'cancelled') return;
      await markHandedOver(vault, recs);
      if (plan.tooBig.length) {
        toast(`Too large for one file, left out: ${plan.tooBig.join(', ')}`, { kind: 'error' });
      } else {
        toast(`${recs.length} message${recs.length > 1 ? 's' : ''} saved. Send the file, and the code separately.`);
      }
      setDoing(null);
    } catch (e) {
      toast(`Could not make the file: ${(e as Error).message}`, { kind: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const openFile = async () => {
    const use = typed.trim() || code;
    if (!isFileCode(use)) {
      toast('Type the code your supervisor sent you.', { kind: 'error' });
      return;
    }
    const files = await pickFile('.json,application/json');
    if (!files.length) return;
    setBusy(true);
    try {
      const bytes = new Uint8Array(await files[0].arrayBuffer());
      const payloads = await openMessageFile(bytes, use);
      const summary = await absorbPayloads(vault, payloads, { col, device: await device(), side: link?.side });
      await rememberCode(use);
      setTyped('');
      setDoing(null);
      toast(summaryText(summary));
    } catch (e) {
      const message = e instanceof MessageFileError ? e.message : `Could not open that file: ${(e as Error).message}`;
      toast(message, { kind: 'error' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="card link-panel">
        <button className="bar" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          <span className="chip">✉️ no internet</span>
          <span className="small muted grow">
            Message file{waiting.length ? ` – ${waiting.length} waiting` : ''}
          </span>
          <span className="small muted">{open ? '▴' : '▾'}</span>
        </button>
        {open && (
          <div className="link-box">
            <p className="small">
              This saves your messages into one small locked file. You send it yourself – by email, AirDrop, a
              memory stick – and your supervisor opens it in their copy of the app with the code below. Nothing is
              uploaded and no server sees it.
            </p>
            <label className="field">
              <span>The code the two of you share</span>
              <input
                id="f-filecode"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                onBlur={() => void rememberCode(code)}
                autoComplete="off"
                spellCheck={false}
              />
            </label>
            <p className="small muted">
              Send the code a different way from the file – say it on the phone, or write it on paper. Anyone who
              has both can read the messages.
            </p>
            <div className="row">
              <button className="small" onClick={() => void rememberCode(newFileCode())} disabled={busy}>
                🎲 New code
              </button>
              <button className="primary" onClick={() => setDoing('send')} disabled={busy || !all.length}>
                📤 Save a message file
              </button>
              <button onClick={() => setDoing('receive')} disabled={busy}>
                📥 Open one I was sent
              </button>
            </div>
            {!all.length && <p className="small muted">Write a message first, then you can save a file.</p>}
          </div>
        )}
      </div>

      {doing === 'send' && (
        <Modal onClose={() => setDoing(null)}>
          <h2>Save a message file</h2>
          <label className="check">
            <input type="radio" name="which-messages" checked={which === 'new'} onChange={() => setWhich('new')} id="f-only-new" />
            <span>
              Only what has not gone out yet – <strong>{waiting.length}</strong>
            </span>
          </label>
          <label className="check">
            <input type="radio" name="which-messages" checked={which === 'all'} onChange={() => setWhich('all')} id="f-all-mine" />
            <span>
              Everything I have written – <strong>{all.length}</strong>
            </span>
          </label>
          <p className="small muted">
            Your supervisor’s own words are never put in the file: only what you wrote. Pictures, files and voice
            notes travel with the message.
          </p>
          <p className="small">
            The code for this file: <code>{code}</code>
          </p>
          <div className="row">
            <button className="primary" onClick={makeFile} disabled={busy || !chosen().length}>
              Save the file
            </button>
            <button onClick={() => setDoing(null)}>Cancel</button>
          </div>
        </Modal>
      )}

      {doing === 'receive' && (
        <Modal onClose={() => setDoing(null)}>
          <h2>Open a message file</h2>
          <label className="field">
            <span>The code it was locked with</span>
            <input
              id="f-opencode"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={code}
              autoComplete="off"
              spellCheck={false}
            />
          </label>
          <p className="small muted">
            Leave it empty to use the code above. Opening the same file twice is safe: nothing is doubled.
          </p>
          <div className="row">
            <button className="primary" onClick={openFile} disabled={busy}>
              Choose the file
            </button>
            <button onClick={() => setDoing(null)}>Cancel</button>
          </div>
        </Modal>
      )}
    </>
  );
}
