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
import { mountCampus, type Campus, type CampusView } from '../lab/campus';
import { CAMPUS_PINS } from '../lab/campusPins';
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

/** Where to write each wing's name: the middle of its own buildings.
 *
 * Naming all twenty-eight buildings at once was unreadable - the labels
 * covered the campus and each other. The button says "name the wings", so
 * it names the wings: five labels, each at the centre of the buildings
 * that belong to it. A single building still names itself on hover, and
 * touching one opens its card, which carries the name anyway. */
const WING_TAGS = (() => {
  const by = new Map<Room['wing'], { x: number; y: number; n: number }>();
  for (const p of CAMPUS_PINS) {
    const r = roomFor(p.key);
    if (!r) continue;
    const at = by.get(r.wing) ?? { x: 0, y: 0, n: 0 };
    by.set(r.wing, { x: at.x + p.x, y: at.y + p.y, n: at.n + 1 });
  }
  return [...by.entries()].map(([wing, a]) => ({
    wing,
    name: WINGS[wing],
    x: a.x / a.n,
    y: a.y / a.n,
  }));
})();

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
  const [live, setLive] = useState(false);
  const [failed, setFailed] = useState('');

  // Zooming into the picture.
  //
  // The campus is rendered at 3840 x 2160, which is four times the pixels
  // a 1080p frame has, so there is real detail to find: the mullions on a
  // curtain wall, the plant on a roof, the lamps along the canal. None of
  // that is reachable unless the picture can be zoomed, so it can.
  //
  // The whole plate is transformed, picture and pins together, which is
  // why the pins stay on their buildings at any zoom - they are placed as
  // a fraction of the plate, not of the screen. They are counter-scaled so
  // the dots themselves stay the same size and stay easy to hit.
  const stageRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  // The listener below is added once, so it cannot close over `zoom`.
  const zoomRef = useRef(1);
  zoomRef.current = zoom;
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  const pinch = useRef(new Map<number, { x: number; y: number }>());
  // Past four, a 3840 px picture is being upscaled more than it is worth
  // on a 2x screen, and detail turns to mush rather than appearing.
  const MAXZ = 4;

  const clamp = useCallback((z: number, x: number, y: number) => {
    const r = stageRef.current?.getBoundingClientRect();
    const w = r?.width ?? 0;
    const h = r?.height ?? 0;
    return { x: Math.min(0, Math.max(w * (1 - z), x)), y: Math.min(0, Math.max(h * (1 - z), y)) };
  }, []);

  /** Zoom about a point, so what is under the finger stays under it. */
  const zoomAt = useCallback(
    (next: number, cx: number, cy: number) => {
      setZoom((z) => {
        const n = Math.min(MAXZ, Math.max(1, next));
        setPan((p) => clamp(n, cx - ((cx - p.x) * n) / z, cy - ((cy - p.y) * n) / z));
        return n;
      });
    },
    [clamp],
  );

  const reset = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  // The wheel over the picture zooms the picture, and does not scroll the page.
  //
  // React gives onWheel to a listener it adds once, at the root, and marks
  // PASSIVE - a handler there cannot stop the page scrolling underneath. It
  // did not matter while the campus page was short enough to fit: there was
  // nothing to scroll, so the wheel could only zoom. As soon as the page grew
  // past one screen, the same wheel scrolled the page out from under the
  // picture and the zoom looked broken. So the listener is added here by
  // hand, with passive off, and takes the event.
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoomAt(zoomRef.current * (e.deltaY < 0 ? 1.18 : 1 / 1.18), e.clientX - r.left, e.clientY - r.top);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [zoomAt, live]);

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
        <div
          className="outside-stage shot"
          ref={stageRef}
          onDoubleClick={reset}
          onPointerDown={(e) => {
            // A press that starts on a pin, or on the reset button, belongs
            // to that button. Capturing the pointer for a pan here would
            // swallow its click entirely: the first build of this did, and
            // no building could be opened once you had zoomed in.
            if ((e.target as HTMLElement).closest('.outside-pin, .outside-reset')) return;
            const r = e.currentTarget.getBoundingClientRect();
            pinch.current.set(e.pointerId, { x: e.clientX - r.left, y: e.clientY - r.top });
            if (pinch.current.size === 1 && zoom > 1) {
              e.currentTarget.setPointerCapture(e.pointerId);
              drag.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
            }
          }}
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            const here = { x: e.clientX - r.left, y: e.clientY - r.top };
            const was = pinch.current.get(e.pointerId);
            if (pinch.current.size === 2 && was) {
              const other = [...pinch.current].find(([id]) => id !== e.pointerId)?.[1];
              if (other) {
                const before = Math.hypot(was.x - other.x, was.y - other.y) || 1;
                const after = Math.hypot(here.x - other.x, here.y - other.y) || 1;
                zoomAt(zoom * (after / before), (here.x + other.x) / 2, (here.y + other.y) / 2);
              }
            } else if (drag.current) {
              const d = drag.current;
              setPan(clamp(zoom, d.px + (e.clientX - d.x), d.py + (e.clientY - d.y)));
            }
            if (was) pinch.current.set(e.pointerId, here);
          }}
          onPointerUp={(e) => {
            pinch.current.delete(e.pointerId);
            drag.current = null;
          }}
          onPointerCancel={(e) => {
            pinch.current.delete(e.pointerId);
            drag.current = null;
          }}
        >
          <div
            className="outside-plate"
            style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
          >
          <img
            className="outside-shot"
            src={shot(sky)}
            alt={`The campus from the air, at ${sky}`}
            draggable={false}
          />
          {labels &&
            WING_TAGS.map((t) => (
              <span
                key={t.wing}
                className="outside-wing"
                style={{
                  left: `${t.x * 100}%`,
                  top: `${t.y * 100}%`,
                  transform: `translate(-50%, -50%) scale(${1 / zoom})`,
                }}
              >
                {t.name}
              </span>
            ))}
          {CAMPUS_PINS.map((p) => {
            const r = roomFor(p.key);
            if (!r) return null;
            return (
              <button
                key={p.key}
                className="outside-pin"
                style={{
                  left: `${p.x * 100}%`,
                  top: `${p.y * 100}%`,
                  transform: `translate(-50%, -50%) scale(${1 / zoom})`,
                }}
                title={r.name}
                aria-label={r.name}
                onClick={() => setRoom(r)}
              >
                <i aria-hidden="true" />
                <span>{r.name}</span>
              </button>
            );
          })}
          </div>
          {zoom > 1 && (
            <button className="btn small outside-reset" onClick={reset}>
              Fit the whole campus
            </button>
          )}
        </div>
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
              campus.current?.setLabels(!labels);
            }}
          >
            Name the wings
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
