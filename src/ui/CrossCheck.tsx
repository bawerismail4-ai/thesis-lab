// The button that sits under a result and says: now have something else work
// this out, and tell me whether the two agree.

import { useState } from 'react';
import {
  COL_CHECK,
  SOFTWARE,
  columnsText,
  exportName,
  exportText,
  newCheck,
  rScript,
  type Analysis,
  type Software,
} from '../core/crosscheck';
import { saveFile } from './files';
import { href } from './router';
import { toast, vault } from './store';

/** Put text on the clipboard, falling back to selecting it when that is blocked. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

/**
 * Offered under every analysis in the app. It copies the data out in the shape
 * the other program wants and saves the app's own answer, so the two can be
 * compared once the other program has been run.
 */
export function CrossCheckButton({ analysis }: { analysis: Analysis | null }) {
  const [open, setOpen] = useState(false);
  const [software, setSoftware] = useState<Software>('R');
  const [saved, setSaved] = useState<string | null>(null);

  if (!analysis) return null;
  const text = exportText(analysis, software);

  const start = async () => {
    const rec = await vault.create(COL_CHECK, newCheck(analysis, software) as never, `Cross-check started: ${analysis.title}`);
    setSaved(rec.id);
    toast('Saved. Run it in ' + software + ', then type the numbers back in.');
  };

  return (
    <div className="card soft">
      <div className="spread">
        <strong>🔁 Check this in another program</strong>
        <button className={open ? '' : 'primary'} onClick={() => setOpen(!open)}>
          {open ? 'Close' : 'Cross-check'}
        </button>
      </div>
      {!open && (
        <p className="small muted" style={{ margin: '0.4rem 0 0' }}>
          Two programs that share no code should give the same answer. This copies the numbers out for R or Minitab and
          keeps the app&rsquo;s own answer beside theirs.
        </p>
      )}
      {open && (
        <div style={{ marginTop: '0.6rem' }}>
          <label className="field">
            <span className="lbl">Which program will you use?</span>
            <select value={software} onChange={(e) => setSoftware(e.target.value as Software)}>
              {SOFTWARE.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="lbl">{software === 'R' ? 'Paste this into R' : 'Paste these columns in'}</span>
            <textarea readOnly rows={8} value={text} aria-label="What to paste into the other program" />
          </label>
          <div className="row wrap">
            <button
              className="primary"
              onClick={async () => {
                const ok = await copyText(text);
                toast(ok ? `Copied. Paste it into ${software}.` : 'Could not copy \u2014 select the text above and copy it by hand.', {
                  kind: ok ? 'ok' : 'error',
                });
              }}
            >
              📋 Copy
            </button>
            <button
              onClick={async () => {
                await saveFile(new Blob([text], { type: 'text/plain' }), exportName(analysis, software), 'text/plain');
                toast('Saved as a file.');
              }}
            >
              💾 Save as a file
            </button>
            {saved ? (
              <a className="btn primary" href={href('crosscheck') + `?id=${saved}`}>
                Type the answer in →
              </a>
            ) : (
              <button onClick={start}>✚ Keep this to compare</button>
            )}
          </div>
          <p className="small muted">
            &ldquo;Keep this to compare&rdquo; saves the data and the app&rsquo;s own answer. Nothing leaves this
            device: you copy the text across yourself.
          </p>
        </div>
      )}
    </div>
  );
}

export { columnsText, rScript };
