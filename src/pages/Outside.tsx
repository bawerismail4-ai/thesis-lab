// Outside: the campus, which is the molecule.
//
// The plan of this site is the structural formula of sumatriptan succinate,
// drawn to scale and then built. The indole core is the bench, the amine arm
// is the device laboratory, the sulfonamide arm is the safety wing, and the
// succinate sits across water with no bridge to it, because there is no bond.
//
// TWO WAYS TO SEE IT, and why.
// The picture is a Cycles render out of render/rooms/campus.py: real towers
// with curtain walls and mullions, a real garden, real water, lit three ways.
// Nothing on a phone or a laptop can draw that live, which is why the campus
// used to look cheap beside the interiors - those were always pre-rendered
// and the outside was not. So the picture is what you see first.
//
// It is still a map, not a postcard: every building carries a pin at the
// exact place the renderer projected it to, so touching a building opens the
// work done in it, exactly as before. render/campusshot.py writes those
// positions as src/lab/campusPins.ts at the same moment it writes the
// picture, so the two cannot drift apart.
//
// "Move around" hands over to the live three.js campus, which you can orbit.
// What each building is for is in core/campusRooms.ts.

import { useCallback, useEffect, useRef, useState } from 'react';
import { CampusMap, readWingLabels, writeWingLabels } from '../ui/CampusMap';
import { mountCampus, type Campus, type CampusView } from '../lab/campus';
import { ROOMS, roomFor, WINGS, wingRooms, type Room } from '../core/campusRooms';
import { canStand, LAB_ROOMS } from '../lab/rooms';
import { go } from '../ui/router';
import { Icon } from '../ui/Icon';

const SKIES: { id: 'day' | 'dusk' | 'night'; name: string }[] = [
  { id: 'day', name: 'Day' },
  { id: 'dusk', name: 'Dusk' },
  { id: 'night', name: 'Night' },
];

const shot = (sky: string) => `${import.meta.env.BASE_URL}campus/aerial-${sky}.webp`;

export function OutsidePage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const campus = useRef<Campus | null>(null);
  const [views, setViews] = useState<CampusView[]>([]);
  const [sky, setSky] = useState('day');
  const [view, setView] = useState('aerial');
  const [labels, setLabels] = useState(readWingLabels);
  const [wing, setWing] = useState<Room['wing'] | null>(null);
  const [room, setRoom] = useState<Room | null>(null);
  const [plan, setPlan] = useState(false);
  const [live, setLive] = useState(false);
  const [failed, setFailed] = useState('');

  // Moving about in the picture now lives in one place, ui/CampusMap,
  // because the arrival screen shows the same campus and had none of it.
  const pick = useCallback((key: string) => {
    const r = roomFor(key);
    if (r) setRoom(r);
  }, []);

  // The other two skies, fetched quietly once the first one is up, so that
  // pressing Dusk or Night is instant and still works with no signal.
  useEffect(() => {
    const t = setTimeout(() => {
      for (const s of SKIES) new Image().src = shot(s.id);
    }, 900);
    return () => clearTimeout(t);
  }, []);

  // The live campus is only built when it is asked for. Starting three.js
  // for a screen most people never switch to costs a second of jank on a
  // phone for nothing.
  useEffect(() => {
    if (!live) return;
    const canvas = canvasRef.current;
    const box = labelRef.current;
    if (!canvas || !box) return;
    let made: Campus | null = null;
    try {
      made = mountCampus(canvas, box, { onPick: pick });
      campus.current = made;
      setViews(made.views);
      made.setSky(sky);
    } catch (e) {
      // A machine with no working 3D is not a broken app: the picture still
      // shows, and the list below is the whole campus in words.
      setFailed(e instanceof Error ? e.message : String(e));
      setLive(false);
    }
    return () => {
      made?.dispose();
      campus.current = null;
    };
    // sky is read once on build; switching it afterwards goes through setSky
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, pick]);

  return (
    <div className="outside">
      <p className="muted small outside-what">
        The plan of this site is the structural formula of{' '}
        <strong>sumatriptan succinate</strong>, drawn to scale and then built. From the air: the indole
        core in the middle, the <strong>amine wing</strong> east, the <strong>sulfonamide wing</strong>{' '}
        west, and the <strong>succinate</strong> across the water &mdash; a separate ion, so there is no
        bridge to it. Touch a building to open the work that is done in it.
      </p>

      {live ? (
        <div className="outside-stage">
          <canvas ref={canvasRef} className="outside-view" aria-label="The campus, seen from outside" />
          <div ref={labelRef} className="outside-tags" hidden />
        </div>
      ) : (
        <CampusMap
          sky={sky as 'day' | 'dusk' | 'night'}
          pins
          wings={labels}
          onPick={setRoom}
          onWing={(w) => {
            setWing(w);
            setRoom(null);
          }}
        />
      )}

      {/*
        The rooms you can walk into, named, in one place.

        They were reachable before this: touch the right building among two
        dozen on the aerial view, then "Walk in". On an iPad that is a small
        dot among many, and it is easy to look at the picture and conclude
        that nothing was built. A finished room is the most interesting
        thing in the app and it should not be hidden behind a game of
        find-the-dot - so every room that has been rendered is listed here
        by name, and the list grows by itself as the others arrive.
      */}
      {LAB_ROOMS.some((r) => r.built) && (
        <div className="card outside-walk">
          <h3>Rooms you can walk into</h3>
          <p className="muted small">
            These are built and you are standing inside them. Drag to look around; touch
            anything to open the part of your notebook that records it.
          </p>
          <div className="row tabs">
            {LAB_ROOMS.filter((r) => r.built).map((r) => (
              <button key={r.id} className="btn primary" onClick={() => go(`#/room/${r.id}`)}>
                {r.wing} &mdash; {r.name}
              </button>
            ))}
          </div>
        </div>
      )}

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
        {live && (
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
        )}
        <div className="row tabs">
          <button
            className={'btn' + (labels ? ' primary' : '')}
            aria-pressed={labels}
            onClick={() => {
              setLabels(!labels);
              writeWingLabels(!labels);
              campus.current?.setLabels(!labels);
              if (labels) setWing(null);
            }}
          >
            {labels ? 'Hide the names' : 'Name the wings'}
          </button>
          <button
            className={'btn' + (live ? ' primary' : '')}
            aria-pressed={live}
            onClick={() => setLive(!live)}
          >
            {live ? 'The photograph' : 'Move around'}
          </button>
          <button className={'btn' + (plan ? ' primary' : '')} aria-pressed={plan} onClick={() => setPlan(!plan)}>
            The plan in words
          </button>
          <button className="btn" onClick={() => go('#/')}>
            <Icon glyph="&#8594;" label="" /> Go inside
          </button>
        </div>
        {failed && (
          <p className="warn small" style={{ margin: 0 }}>
            This device could not start the moving view{failed ? `: ${failed}` : ''}. The picture above is
            the same campus, and every building in it still opens.
          </p>
        )}
      </div>

      {/*
        A wing, opened by its name on the picture.

        The names were decoration before this: five words floating over the
        buildings. Touching one now tells you what the wing is for, which
        of its buildings are drawings and which are rooms you can stand in,
        and takes you straight into any of them.
      */}
      {wing && (
        <div className="card outside-room">
          <div className="spread">
            <h3 style={{ margin: 0 }}>{WINGS[wing]}</h3>
            <button className="btn small" onClick={() => setWing(null)}>
              Close
            </button>
          </div>
          <div className="list" style={{ marginTop: 8 }}>
            {wingRooms(wing).map((r) => (
              <div key={r.key} className="kv" style={{ padding: '6px 0' }}>
                <strong>{r.name}</strong>
                <span className="small muted"> {r.about}</span>
                <div className="row" style={{ marginTop: 4 }}>
                  {canStand(r.stand) && (
                    <button className="btn small primary" onClick={() => go(`#/room/${r.stand}`)}>
                      Walk in
                    </button>
                  )}
                  {r.to && (
                    <button className="btn small" onClick={() => go(r.to as string)}>
                      Open the records
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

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
          {canStand(room.stand) ? (
            // Some buildings have been photographed from the inside. Where
            // one has, walking in is the first offer and the records are
            // the second, because the things in the room open them anyway.
            <div className="row">
              <button className="btn primary" onClick={() => go(`#/room/${room.stand}`)}>
                Walk in
              </button>
              {room.to ? (
                <button className="btn" onClick={() => go(room.to as string)}>
                  Open the records
                </button>
              ) : null}
            </div>
          ) : room.to ? (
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
