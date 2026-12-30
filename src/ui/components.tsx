import { useEffect, useState, type ReactNode } from 'react';
import { MoleculeMark } from './MoleculeMark';
import { onToast, toast, vault, type Toast } from './store';

export function Toaster() {
  const [t, setT] = useState<Toast | null>(null);
  useEffect(() => {
    onToast(setT);
  }, []);
  useEffect(() => {
    if (!t) return;
    const timer = setTimeout(() => setT(null), t.undo ? 6000 : 3000);
    return () => clearTimeout(timer);
  }, [t]);
  if (!t) return null;
  return (
    <div className={`toast ${t.kind === 'error' ? 'error' : ''}`} role="status">
      <span>{t.text}</span>
      {t.undo && (
        <button
          onClick={async () => {
            setT(null);
            const label = await vault.undo();
            if (label) toast(`Undone: ${label}`);
          }}
        >
          Undo
        </button>
      )}
      <button className="ghost icon-btn" aria-label="Close" onClick={() => setT(null)}>
        ✕
      </button>
    </div>
  );
}

export function Modal({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}

export function Progress({ value }: { value: number }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className="progress" role="progressbar" aria-valuenow={v} aria-valuemin={0} aria-valuemax={100}>
      <span style={{ width: `${v}%` }} />
    </div>
  );
}

/** A tiny line chart for the dashboard. */
export function Sparkline({ values, width = 120, height = 36 }: { values: number[]; width?: number; height?: number }) {
  const v = values.filter(Number.isFinite);
  if (v.length === 0) return null;
  const min = Math.min(...v);
  const max = Math.max(...v);
  const span = max - min || 1;
  const pad = 3;
  const pts = v.map((y, i) => [
    pad + (v.length === 1 ? (width - 2 * pad) / 2 : (i * (width - 2 * pad)) / (v.length - 1)),
    height - pad - ((y - min) / span) * (height - 2 * pad),
  ]);
  const last = pts[pts.length - 1];
  return (
    <svg className="spark" width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      {v.length > 1 && (
        <polyline
          className="draw-in"
          pathLength={1}
          points={pts.map((p) => p.join(',')).join(' ')}
          fill="none"
          stroke="var(--primary)"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      )}
      <circle className="dot-in" cx={last[0]} cy={last[1]} r="3" fill="var(--primary-strong)" />
    </svg>
  );
}

/**
 * A screen with nothing on it yet.
 *
 * It used to be a line of grey text in the middle of a white space, which
 * reads like something failed to load rather than like a page waiting to be
 * filled. Now the molecule stands behind the words: the same structure as
 * the campus and the page heads, drawn from the same 28 atoms, so an empty
 * section still looks like part of this app and not like a gap in it.
 *
 * `plain` turns the drawing off where an empty state sits inside something
 * small - a tab, a card, a panel - and the mark would be bigger than the
 * box it is in.
 */
export function Empty({ children, plain }: { children: ReactNode; plain?: boolean }) {
  return (
    <div className={plain ? 'empty' : 'empty empty-marked'}>
      {!plain && <MoleculeMark className="empty-mark" />}
      <div className="empty-words">{children}</div>
    </div>
  );
}

export function timeAgo(t: number, now = Date.now()): string {
  const s = Math.round((now - t) / 1000);
  if (s < 60) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  if (d === 1) return 'yesterday';
  if (d < 60) return `${d} days ago`;
  return new Date(t).toLocaleDateString();
}

/**
 * Turns a technical error into something a person can act on. The one that
 * matters most is a full device: the browser then refuses to store anything.
 */
export function explainError(e: unknown, doing = 'save'): string {
  const err = e as { name?: string; message?: string };
  const text = `${err?.name ?? ''} ${err?.message ?? e}`;
  if (/QuotaExceeded|quota|storage is full|NS_ERROR_DOM_QUOTA/i.test(text)) {
    return `There is no room left on this device, so the app could not ${doing}. Make a backup, then delete some pictures or old entries and try again.`;
  }
  if (/Locked/i.test(text)) return 'The app locked itself. Unlock it and try again.';
  if (/NotAllowedError|permission/i.test(text)) return 'The browser did not allow that. Check the permissions for this app and try again.';
  if (/NotReadableError|NotFoundError/i.test(text)) return 'That file could not be read. It may have been moved or deleted.';
  return `Could not ${doing}: ${err?.message ?? String(e)}`;
}
