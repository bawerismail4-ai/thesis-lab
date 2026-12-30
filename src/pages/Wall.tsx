// The results wall.
//
// Every number in the notebook on one screen: what has been measured, how
// many times, how much it varies, and which way it has moved. Nothing here
// is calculated for the first time - the spread is the ordinary spread of
// the readings, and each tile links back to the entries it was built from,
// so no figure on this screen is one you have to take on trust.
//
// It is deliberately a wall and not a table. A table of three hundred rows
// is something you scroll past; a wall of small charts is something you
// notice a drift in.

import { useMemo, useState } from 'react';
import { resultWall, summarise } from '../core/wall';
import type { WallResult } from '../core/wall';
import { fmt } from '../calc/stats';
import { Empty, Sparkline } from '../ui/components';
import { href } from '../ui/router';
import { useVault } from '../ui/store';

function Arrow({ way }: { way: WallResult['trend'] }) {
  if (!way) return null;
  const sign = way === 'up' ? '↑' : way === 'down' ? '↓' : '→';
  const said = way === 'up' ? 'rising' : way === 'down' ? 'falling' : 'steady';
  return (
    <span className={`wall-trend wall-${way}`} title={`Overall: ${said}`}>
      <span aria-hidden="true">{sign}</span>
      <span className="sr-only">{said}</span>
    </span>
  );
}

function Tile({ r }: { r: WallResult }) {
  return (
    <a className="card wall-tile" href={href('s', r.sectionId)}>
      <span className="wall-head">
        <span className="wall-label">{r.label}</span>
        <Arrow way={r.trend} />
      </span>
      <span className="wall-now">
        {fmt(r.last, 4)}
        {r.unit ? <span className="wall-unit"> {r.unit}</span> : null}
      </span>
      <Sparkline values={r.values} width={150} height={38} />
      <span className="small muted wall-sum">{summarise(r, fmt)}</span>
      {!r.ordered && !r.single ? (
        // Said out loud rather than left to be assumed. These readings are
        // real; which came first is not recorded.
        <span className="small wall-once">Recorded together &mdash; order not known</span>
      ) : null}
      {r.single ? (
        // Said plainly, because a single reading is the commonest way a
        // result ends up in a thesis without a spread beside it.
        <span className="small wall-once">One reading &mdash; no spread yet</span>
      ) : (
        <span className="small muted">
          {fmt(r.min, 3)} to {fmt(r.max, 3)}
        </span>
      )}
    </a>
  );
}

export function Wall() {
  const v = useVault();
  const wall = useMemo(() => resultWall(v), [v]);
  const [only, setOnly] = useState<'all' | 'repeated' | 'once'>('all');

  if (!wall.measures) {
    return (
      <Empty>
        <p>Nothing has been measured yet.</p>
        <p className="small">
          As soon as an entry holds a number &mdash; a weight, a viscosity, a gelation score, a time course &mdash; it
          appears here, with every other reading of the same thing beside it.
        </p>
      </Empty>
    );
  }

  const groups = wall.groups
    .map((g) => ({
      ...g,
      results: g.results.filter((r) => (only === 'all' ? true : only === 'once' ? r.single : !r.single)),
    }))
    .filter((g) => g.results.length);

  return (
    <>
      <p className="lede">
        {wall.measures} thing{wall.measures === 1 ? '' : 's'} measured, from {wall.readings} reading
        {wall.readings === 1 ? '' : 's'}, across {wall.groups.length} section{wall.groups.length === 1 ? '' : 's'}.
        Every figure here is counted from entries you have written; nothing is estimated.
      </p>

      <div className="row wall-filter" role="group" aria-label="Which results to show">
        <button type="button" aria-pressed={only === 'all'} onClick={() => setOnly('all')}>
          Everything
        </button>
        <button type="button" aria-pressed={only === 'repeated'} onClick={() => setOnly('repeated')}>
          Measured more than once
        </button>
        <button type="button" aria-pressed={only === 'once'} onClick={() => setOnly('once')}>
          Only once ({wall.singles})
        </button>
      </div>

      {only === 'once' && wall.singles > 0 && (
        <p className="note small">
          These have been measured a single time, so they carry no spread. That is perfectly normal while work is
          under way &mdash; but a number reported in a thesis without a spread, where a spread was possible, is a
          number a reader will ask about.
        </p>
      )}

      {groups.length === 0 ? (
        <Empty>
          <p>Nothing matches that.</p>
        </Empty>
      ) : (
        groups.map((g) => (
          <section className="card wall-group" key={g.sectionId}>
            <h2>
              {g.sectionName}
              {/* Only when it adds something: several sections are named after
                  the chapter they sit in, and "Formulation batches ·
                  Formulation batches" is noise. */}
              {g.group && g.group !== g.sectionName ? (
                <span className="small muted"> &middot; {g.group}</span>
              ) : null}
            </h2>
            <div className="wall-grid">
              {g.results.map((r) => (
                <Tile key={`${r.sectionId}:${r.fieldId}`} r={r} />
              ))}
            </div>
          </section>
        ))
      )}
    </>
  );
}
