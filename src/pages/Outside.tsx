// Outside: the campus, which is the molecule.
//
// The plan of this site is the structural formula of sumatriptan succinate,
// drawn to scale and then built. The indole core is the bench, the amine arm
// is the device laboratory, the sulfonamide arm is the safety wing, and the
// succinate sits across water with no bridge to it, because there is no bond.
//
// Touching a building opens the part of the work that is done in it. What
// each one is for is in core/campusRooms.ts; the campus itself is in
// lab/campus.js and knows nothing about the notebook.

import { useCallback, useEffect, useRef, useState } from 'react';
import { mountCampus, type Campus, type CampusView } from '../lab/campus';
import { ROOMS, roomFor, WINGS, wingRooms, type Room } from '../core/campusRooms';
import { go } from '../ui/router';
import { Icon } from '../ui/Icon';

const SKIES: { id: string; name: string }[] = [
  { id: 'day', name: 'Day' },
  { id: 'dusk', name: 'Dusk' },
  { id: 'night', name: 'Night' },
];

export function OutsidePage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const campus = useRef<Campus | null>(null);
  const [views, setViews] = useState<CampusView[]>([]);
  const [sky, setSky] = useState('day');
  const [view, setView] = useState('aerial');
  const [labels, setLabels] = useState(false);
  const [room, setRoom] = useState<Room | null>(null);
  const [plan, setPlan] = useState(false);
  const [failed, setFailed] = useState('');

  const pick = useCallback((key: string) => {
    const r = roomFor(key);
    if (r) setRoom(r);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const box = labelRef.current;
    if (!canvas || !box) return;
    let live: Campus | null = null;
    try {
      live = mountCampus(canvas, box, { onPick: pick });
      campus.current = live;
      setViews(live.views);
    } catch (e) {
      // A machine with no working 3D is not a broken app: the list below is
      // the whole campus in words, and every building in it still opens.
      setFailed(e instanceof Error ? e.message : String(e));
      setPlan(true);
    }
    return () => {
      live?.dispose();
      campus.current = null;
    };
  }, [pick]);

  return (
    <div className="outside">
      <p className="muted small outside-what">
        The plan of this site is the structural formula of{' '}
        <strong>sumatriptan succinate</strong>, drawn to scale and then built. From the air: the indole
        core in the middle, the <strong>amine wing</strong> east, the <strong>sulfonamide wing</strong>{' '}
        west, and the <strong>succinate</strong> across the water &mdash; a separate ion, so there is no
        bridge to it. Touch a building to open the work that is done in it.
      </p>

      <div className="outside-stage" hidden={plan && !!failed}>
        <canvas ref={canvasRef} className="outside-view" aria-label="The campus, seen from outside" />
        <div ref={labelRef} className="outside-tags" hidden />
      </div>

      <div className="outside-bar">
        <div className="row tabs" role="group" aria-label="Time of day">
          {SKIES.map((s) => (
            <button
              key={s.id}
              className={'btn' + (sky === s.id ? ' primary' : '')}
              aria-pressed={sky === s.id}
              onClick={() => {
                setSky(s.id);
                campus.current?.setSky(s.id);
              }}
            >
              {s.name}
            </button>
          ))}
        </div>
        <div className="row tabs" role="group" aria-label="Where to stand">
          {views.map((v) => (
            <button
              key={v.id}
              className={'btn' + (view === v.id ? ' primary' : '')}
              aria-pressed={view === v.id}
              onClick={() => {
                setView(v.id);
                campus.current?.go(v.id);
              }}
            >
              {v.name}
            </button>
          ))}
        </div>
        <div className="row tabs">
          <button
            className={'btn' + (labels ? ' primary' : '')}
            aria-pressed={labels}
            onClick={() => {
              setLabels(!labels);
              campus.current?.setLabels(!labels);
            }}
          >
            Name the wings
          </button>
          <button className={'btn' + (plan ? ' primary' : '')} aria-pressed={plan} onClick={() => setPlan(!plan)}>
            The plan in words
          </button>
          <button className="btn" onClick={() => go('#/')}>
            <Icon glyph="&#8594;" label="" /> Go inside
          </button>
        </div>
      </div>

      {room && (
        <div className="card outside-room">
          <div className="spread">
            <h3 style={{ margin: 0 }}>{room.name}</h3>
            <button className="btn small" onClick={() => setRoom(null)}>
              Close
            </button>
          </div>
          <p className="muted" style={{ marginTop: 6 }}>
            {room.about}
          </p>
          {room.to ? (
            <button className="btn primary" onClick={() => go(room.to as string)}>
              Open it
            </button>
          ) : (
            <p className="small muted">
              Nothing in the notebook stands behind this one yet &mdash; it is a room on the plan, not a
              screen.
            </p>
          )}
        </div>
      )}

      {plan && (
        <div className="card">
          {failed && (
            <p className="warn small">
              This device could not start the 3D view{failed ? `: ${failed}` : ''}. The campus is written out
              below instead, and every building in it still opens.
            </p>
          )}
          <h3 style={{ marginTop: 0 }}>The campus, wing by wing</h3>
          <p className="muted small">
            The plan is the structural formula of sumatriptan succinate. The water between the pavilion and
            the bench has no bridge, because there is no bond: a number crosses it once it has been checked
            against its source.
          </p>
          {(Object.keys(WINGS) as Room['wing'][]).map((w) => {
            const rs = wingRooms(w).filter((r) => r.to || w !== 'grounds');
            if (!rs.length) return null;
            return (
              <div key={w} style={{ marginTop: 14 }}>
                <h4 style={{ margin: '0 0 6px' }}>{WINGS[w]}</h4>
                <div className="list">
                  {rs.map((r) => (
                    <div key={r.key} className="kv" style={{ padding: '6px 0' }}>
                      <strong>{r.name}</strong>
                      <span className="small muted"> {r.about}</span>
                      {r.to && (
                        <>
                          {' '}
                          <button className="btn small" onClick={() => go(r.to as string)}>
                            Open
                          </button>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
          <p className="small muted" style={{ marginTop: 12 }}>
            {ROOMS.filter((r) => r.to).length} of {ROOMS.length} buildings open a screen.
          </p>
        </div>
      )}
    </div>
  );
}
