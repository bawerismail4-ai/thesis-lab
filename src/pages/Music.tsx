/**
 * Music while you work.
 *
 * Two halves. The pieces the app makes itself, which are always there and
 * cost nothing; and your own music, which you add from this device.
 *
 * On why there is no catalogue of songs to download here, see the note at
 * the top of core/music.ts. The short version: they would not be mine to
 * give away.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { toast, usePrefs, useVault, vault } from '../ui/store';
import { usePlayer } from '../ui/usePlayer';
import { player, type Playing } from '../audio/player';
import { PIECES } from '../audio/pieces';
import { scale } from '../audio/scales';
import {
  AUDIO_TYPES,
  CATEGORIES,
  LANGUAGES,
  groupBy,
  guessFromName,
  looksLikeAudio,
  sizeText,
  sortTracks,
  type Category,
  type Language,
  type Track,
} from '../core/music';
import { Empty } from '../ui/components';
import { CannotHear, SoundMeter } from '../ui/SoundMeter';
import { useRemembered } from '../core/remember';

export function MusicPage() {
  const v = useVault();
  const state = usePlayer();
  const { setPrefs } = usePrefs();
  const [tracks, setTracks] = useState<Track[] | null>(null);
  const [busy, setBusy] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useRemembered<string>('music.tab', 'built-in', {
    valid: (t) => typeof t === 'string' && ['built-in', 'mine'].includes(t),
  });
  const [by, setBy] = useRemembered<string>('music.by', 'language', {
    valid: (t) => typeof t === 'string' && ['language', 'category', 'singer'].includes(t),
  });

  const version = v.getVersion();
  useEffect(() => {
    let alive = true;
    if (!v.unlocked) {
      setTracks(null);
      return;
    }
    v.tracks()
      .then((t) => {
        if (alive) setTracks(t);
      })
      .catch(() => {
        if (alive) setTracks([]);
      });
    return () => {
      alive = false;
    };
  }, [v, version]);

  // Tell the player where your own music is, so that pressing next on a
  // song can find the one after it.
  useEffect(() => {
    if (!v.unlocked) {
      player.connect(null);
      return;
    }
    player.connect({ bytes: (id) => v.trackBytes(id), all: () => v.tracks() });
  }, [v, v.unlocked]);

  async function addFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    let added = 0;
    let skipped = 0;
    setBusy(`Adding 0 of ${files.length}\u2026`);
    try {
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        setBusy(`Adding ${i + 1} of ${files.length}\u2026`);
        if (!looksLikeAudio(f.name, f.type)) {
          skipped++;
          continue;
        }
        const guess = guessFromName(f.name);
        await v.addTrack(await f.arrayBuffer(), {
          title: guess.title,
          singer: guess.singer,
          language: 'Other',
          category: 'Other',
          mime: f.type || 'audio/mpeg',
        });
        added++;
      }
      setTracks(await v.tracks());
      toast(
        added === 0
          ? 'Nothing was added \u2014 none of those looked like audio.'
          : `Added ${added} ${added === 1 ? 'track' : 'tracks'}${skipped ? `, skipped ${skipped} that were not audio` : ''}. Set the language and singer so the playlists work.`,
      );
    } catch {
      toast('That did not finish. The device may be out of space.');
    } finally {
      setBusy('');
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  const mine = useMemo(() => sortTracks(tracks ?? []), [tracks]);
  const queue: Playing[] = useMemo(
    () => mine.map((t) => ({ id: t.id, kind: 'track' as const, name: t.title, by: t.singer })),
    [mine],
  );
  const groups = useMemo(
    () => groupBy(mine, by as 'language' | 'category' | 'singer'),
    [mine, by],
  );
  const totalBytes = mine.reduce((a, t) => a + t.size, 0);

  return (
    <div className="page">
      <h1>Music</h1>
      <p className="small muted">
        Something to work to. It never starts by itself, it stops when the app locks, and nothing
        about what you play leaves this device &mdash; there is no cover art to fetch and nothing
        to tell anybody what you are listening to.
      </p>

      {state.problem && <div className="banner warn">{state.problem}</div>}

      <div className="tabs" role="tablist" aria-label="Music">
        <button
          role="tab"
          aria-selected={tab === 'built-in'}
          className={tab === 'built-in' ? 'chosen' : ''}
          onClick={() => setTab('built-in')}
        >
          Built in
        </button>
        <button
          role="tab"
          aria-selected={tab === 'mine'}
          className={tab === 'mine' ? 'chosen' : ''}
          onClick={() => setTab('mine')}
        >
          My own music{mine.length ? ` (${mine.length})` : ''}
        </button>
      </div>

      <div className="card">
        <div className="field">
          <label className="lbl" htmlFor="music-vol">
            Volume: {Math.round(state.volume * 100)} %
          </label>
          <input
            id="music-vol"
            type="range"
            min={0}
            max={100}
            value={Math.round(state.volume * 100)}
            onChange={(e) => {
              const vol = Number(e.target.value) / 100;
              player.setVolume(vol);
              setPrefs({ musicVolume: vol });
            }}
          />
        </div>
        <label className="check">
          <input
            type="checkbox"
            checked={state.shuffle}
            onChange={(e) => {
              player.setShuffle(e.target.checked);
              setPrefs({ musicShuffle: e.target.checked });
            }}
          />
          <span>Play in a random order</span>
        </label>
        {state.playing && <SoundMeter />}
        {state.playing && (
          <div className="row wrap gap" style={{ marginTop: '0.5rem' }}>
            <button className="ghost" onClick={() => player.stop()}>
              Stop
            </button>
            <button className="ghost" onClick={() => void player.next()}>
              Next
            </button>
            <span className="small muted">
              Playing: {state.playing.name}
              {state.playing.by ? ` \u2014 ${state.playing.by}` : ''}
            </span>
          </div>
        )}
      </div>

      {state.playing && <CannotHear />}

      {tab === 'built-in' ? (
        <BuiltIn />
      ) : (
        <div className="card">
          <h2>My own music</h2>
          <p className="small muted">
            Add files from this device. They are encrypted with your passcode, like everything
            else, and they are deliberately <strong>left out of your backups</strong> &mdash; a
            backup you copy about and keep for years should be your results, not four hundred
            megabytes of songs. Keep the music where you got it from.
          </p>
          <div className="row wrap gap">
            <button
              onClick={() => fileRef.current?.click()}
              disabled={!v.unlocked || busy !== ''}
            >
              {busy || 'Add music from this device'}
            </button>
            {mine.length > 0 && (
              <span className="small muted">
                {mine.length} {mine.length === 1 ? 'track' : 'tracks'}, {sizeText(totalBytes)} on
                this device
              </span>
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept={AUDIO_TYPES}
            multiple
            aria-label="Music files to add"
            style={{ display: 'none' }}
            onChange={(e) => void addFiles(e.target.files)}
          />

          {mine.length === 0 ? (
            <Empty>
              Nothing here yet. Add a few files and set the language and singer on each &mdash;
              that is what the playlists below are built from.
            </Empty>
          ) : (
            <>
              <div className="field" style={{ marginTop: '0.75rem' }}>
                <label className="lbl" htmlFor="music-by">
                  Group by
                </label>
                <select id="music-by" value={by} onChange={(e) => setBy(e.target.value)}>
                  <option value="language">Language</option>
                  <option value="category">Kind</option>
                  <option value="singer">Singer</option>
                </select>
              </div>
              {groups.map((g) => (
                <div key={g.key} className="group-block">
                  <h3>
                    {g.key} <span className="small muted">({g.tracks.length})</span>
                  </h3>
                  <ul className="list">
                    {g.tracks.map((t) => (
                      <TrackRow
                        key={t.id}
                        track={t}
                        queue={queue}
                        onChanged={async () => setTracks(await v.tracks())}
                      />
                    ))}
                  </ul>
                </div>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}

function BuiltIn() {
  const state = usePlayer();
  // Calmest first. Somebody looking for something to work to should not have
  // to play eight of them to find it.
  const ordered = [...PIECES].sort((a, b) => Number(!!b.calm) - Number(!!a.calm));
  const queue: Playing[] = PIECES.map((p) => ({
    id: p.id,
    kind: 'piece',
    name: p.name,
    by: 'Built in',
  }));
  return (
    <div className="card">
      <h2>Made by the app</h2>
      <p className="small muted">
        These are not recordings. There is no audio file in this app at all &mdash; each piece is
        a handful of numbers that the browser plays, note by note, as you listen. That is why they
        work with the network off and add nothing to the download.
      </p>
      <p className="small muted">
        Several are built on the modes of the music you already listen to: maqam Rast and Bayati
        from Arabic music, maqam Kurd, the Persian dastgah-e Shur, a Turkish makam. Some of those
        use intervals that are not on a piano &mdash; the half-flat &mdash; and the app works out
        every frequency itself, so they are where they belong rather than rounded to the nearest
        key. They are meant to be worked to rather than listened to: slow, quiet, and going
        nowhere in particular.
      </p>
      <p className="small muted">
        One long note at a time over a held drone, which is how the music these modes come from
        is actually played. Each note lasts four to seven seconds, phrases run for half a minute
        or so with a breath between them, and every minute or two the piece moves somewhere new,
        so it does not repeat. The quietest are marked.
      </p>
      <ul className="list">
        {ordered.map((p) => {
          const on = state.playing?.kind === 'piece' && state.playing.id === p.id;
          const s = scale(p.scale);
          return (
            <li key={p.id} className="spread">
              <div className="grow">
                <div className="item-title">
                  {p.name}
                  {p.calm && <span className="chip ok">quietest</span>}
                </div>
                <div className="small muted">{p.blurb}</div>
                <div className="small muted">
                  {s.name} &mdash; {s.tradition} &middot; notes of {p.pace} s &middot;{' '}
                  {p.drone === 'fifth' ? 'drone on the tonic and fifth' : p.drone === 'tonic' ? 'drone on the tonic' : 'no drone'}
                </div>
              </div>
              <button
                className={on ? 'primary' : ''}
                aria-pressed={on}
                onClick={() =>
                  void player.toggle({ id: p.id, kind: 'piece', name: p.name, by: 'Built in' }, queue)
                }
              >
                {on ? 'Stop' : 'Play'}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function TrackRow({
  track,
  queue,
  onChanged,
}: {
  track: Track;
  queue: Playing[];
  onChanged: () => void | Promise<void>;
}) {
  const state = usePlayer();
  const [open, setOpen] = useState(false);
  const on = state.playing?.kind === 'track' && state.playing.id === track.id;

  async function patch(p: Parameters<typeof vault.updateTrack>[1]) {
    await vault.updateTrack(track.id, p);
    await onChanged();
  }

  return (
    <li className="track">
      <div className="spread">
        <div className="grow">
          <div className="item-title">{track.title}</div>
          <div className="small muted">
            {[track.singer || 'Unknown singer', track.language, track.category, sizeText(track.size)]
              .filter(Boolean)
              .join(' \u00b7 ')}
          </div>
        </div>
        <button
          className={on ? 'primary' : ''}
          aria-pressed={on}
          onClick={() =>
            void player.toggle(
              { id: track.id, kind: 'track', name: track.title, by: track.singer },
              queue,
            )
          }
        >
          {on ? 'Stop' : 'Play'}
        </button>
        <button className="ghost" onClick={() => setOpen(!open)} aria-expanded={open}>
          {open ? 'Done' : 'Edit'}
        </button>
      </div>
      {open && (
        <div className="grid two" style={{ marginTop: '0.5rem' }}>
          <div className="field">
            <label className="lbl" htmlFor={`t-title-${track.id}`}>
              Title
            </label>
            <input
              id={`t-title-${track.id}`}
              value={track.title}
              onChange={(e) => void patch({ title: e.target.value })}
            />
          </div>
          <div className="field">
            <label className="lbl" htmlFor={`t-singer-${track.id}`}>
              Singer
            </label>
            <input
              id={`t-singer-${track.id}`}
              value={track.singer}
              onChange={(e) => void patch({ singer: e.target.value })}
            />
          </div>
          <div className="field">
            <label className="lbl" htmlFor={`t-lang-${track.id}`}>
              Language
            </label>
            <select
              id={`t-lang-${track.id}`}
              value={track.language}
              onChange={(e) => void patch({ language: e.target.value as Language })}
            >
              {LANGUAGES.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label className="lbl" htmlFor={`t-cat-${track.id}`}>
              Kind
            </label>
            <select
              id={`t-cat-${track.id}`}
              value={track.category}
              onChange={(e) => void patch({ category: e.target.value as Category })}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <button
              className="ghost danger"
              onClick={async () => {
                if (on) player.stop();
                await vault.removeTrack(track.id);
                await onChanged();
                toast('Removed from the library. The file where you got it from is untouched.');
              }}
            >
              Remove from the library
            </button>
          </div>
        </div>
      )}
    </li>
  );
}
