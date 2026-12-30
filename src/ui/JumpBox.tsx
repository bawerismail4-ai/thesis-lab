// The box that goes anywhere.
//
// Press the key or the button, type three letters, press Enter. It finds
// screens, sections, rooms and your own entries, all from this device.
//
// ON THE KEYBOARD
// Ctrl+K on a laptop, Cmd+K on a Mac, and a visible button everywhere else,
// because the iPad this is mostly read on has no such key. A shortcut nobody
// can see is a shortcut for the person who wrote it.

import { useEffect, useMemo, useRef, useState } from 'react';
import { findJumps, type Jump } from '../core/jump';
import { LAB_ROOMS } from '../lab/rooms';
import { useChatEnabled } from './useAdvanced';
import { go } from './router';
import { useVault } from './store';

const KIND_ICON: Record<Jump['kind'], string> = {
  Screen: '→',
  Section: '▦',
  Room: '⌂',
  Entry: '·',
};

export function JumpBox({ onClose }: { onClose: () => void }) {
  const v = useVault();
  const chatOn = useChatEnabled() === true;
  const [q, setQ] = useState('');
  const [at, setAt] = useState(0);
  const box = useRef<HTMLInputElement>(null);

  const rooms = useMemo(
    () => LAB_ROOMS.filter((r) => r.built).map((r) => ({ id: r.id, name: r.name, wing: r.wing })),
    [],
  );
  const hits = useMemo(
    () => findJumps(v, q, chatOn, rooms),
    // The vault is one object for the life of the app, so its version is what
    // says the notebook changed under us.
    [v, v.getVersion(), q, chatOn, rooms],
  );

  useEffect(() => setAt(0), [q]);
  useEffect(() => {
    box.current?.focus();
  }, []);

  const take = (j: Jump) => {
    onClose();
    go(j.to);
  };

  const key = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') return onClose();
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setAt((i) => Math.min(hits.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setAt((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && hits[at]) {
      e.preventDefault();
      take(hits[at]);
    }
  };

  return (
    <div className="jump-over" onClick={onClose}>
      <div
        className="jump"
        role="dialog"
        aria-label="Go to anything"
        onClick={(e) => e.stopPropagation()}
      >
        <input
          ref={box}
          className="jump-in"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={key}
          placeholder="Go to a screen, a section, a room or an entry&hellip;"
          aria-label="What are you looking for?"
          autoComplete="off"
          spellCheck={false}
        />
        {hits.length === 0 ? (
          <p className="small muted jump-none">
            Nothing here is called that. Everything searched is on this device.
          </p>
        ) : (
          <ul className="jump-list">
            {hits.map((j, i) => (
              <li key={`${j.to}:${j.label}`}>
                <button
                  type="button"
                  className={`jump-hit${i === at ? ' on' : ''}`}
                  onMouseEnter={() => setAt(i)}
                  onClick={() => take(j)}
                >
                  <span className="jump-icon" aria-hidden="true">
                    {j.icon || KIND_ICON[j.kind]}
                  </span>
                  <span className="jump-label">{j.label}</span>
                  <span className="small muted jump-kind">
                    {j.kind}
                    {j.under ? ` · ${j.under}` : ''}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="small muted jump-feet">
          Nothing leaves the device. Esc closes this.
        </p>
      </div>
    </div>
  );
}

/** The key that opens it, wherever the app is. */
export function useJumpKey(open: () => void) {
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        open();
      }
    };
    addEventListener('keydown', on);
    return () => removeEventListener('keydown', on);
  }, [open]);
}
