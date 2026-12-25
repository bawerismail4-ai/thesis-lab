// The home screen as a laboratory you walk through.
//
// Every object in the hall opens one part of the notebook. Which screens an
// object holds is decided in core/labHome.ts, from the same lists the menu is
// drawn from; the hall itself is in lab/hall.ts and knows nothing about the
// notebook. This page puts the two together.
//
// The object that is open is part of the address (#/?open=doe), so the phone's
// own Back closes it, and Back from a section returns to the object it was
// opened from, in the place in the hall where you stood.

import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKey } from 'react';
import { labStations, type LabStation } from '../core/labHome';
import { dayPlan, dueCount } from '../core/day';
import { recordTitle } from '../core/records';
import { closeUp, Hall, loadPicture } from '../lab/hall';
import { MAP, SPOTS, type SpotId, type StationId } from '../lab/places';
import { back, go, href, useCanGoBack, useRoute } from '../ui/router';
import { usePrefs, useVault } from '../ui/store';
import { useBackupStatus } from '../ui/protection';
import { useChatEnabled } from '../ui/useAdvanced';
import { allTimers } from '../ui/timers';
import { timeAgo } from '../ui/components';
import { BackupBar } from '../ui/BackupBar';
import { SelfCheckBar } from '../ui/SelfCheckBar';
import { RecoveryBar } from '../ui/RecoveryBar';
import { UpdatedBar } from '../ui/UpdatedBar';
import '../lab/lab.css';

const SEEN_KEY = 'thesis-lab-hall-seen';
const TOUR: StationId[] = [
  'today', 'library', 'writing', 'notebook', 'doe', 'evaluation', 'batches', 'supervision',
  'qbd', 'analysis', 'materials', 'preformulation', 'uv', 'export', 'backup',
];
const TOUR_STOP_MS = 3400;

function seenBefore(): boolean {
  try {
    return localStorage.getItem(SEEN_KEY) === '1';
  } catch {
    return true;
  }
}

function rememberSeen() {
  try {
    localStorage.setItem(SEEN_KEY, '1');
  } catch {
    // private mode: the welcome simply shows again next time
  }
}

export default function LabPage() {
  const v = useVault();
  const { prefs } = usePrefs();
  const route = useRoute();
  const canBack = useCanGoBack();
  const chatOn = useChatEnabled() === true;
  const backup = useBackupStatus();
  const stations = useMemo(() => labStations(v, chatOn), [v, v.version, chatOn]);

  const view = useRef<HTMLDivElement>(null);
  const hall = useRef<Hall | null>(null);
  const [state, setState] = useState<'opening' | 'ready' | 'failed'>('opening');
  const [busy, setBusy] = useState(false);
  const [spot, setSpot] = useState<SpotId>('a');
  const [intro, setIntro] = useState(() => !seenBefore());
  const [hint, setHint] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [tour, setTour] = useState<{ stop: LabStation | null } | null>(null);
  const tourRun = useRef(0);

  const open = stations.find((s) => s.id === route.query.get('open')) ?? null;
  const home = '#/' + route.path.join('/');

  const stopTour = useCallback(() => {
    if (!tourRun.current) return;
    tourRun.current = 0;
    setTour(null);
  }, []);

  const pick = useCallback(
    async (id: StationId) => {
      const h = hall.current;
      stopTour();
      setHint(false);
      setMapOpen(false);
      if (h) {
        if (h.busy) return;
        const picture = loadPicture(closeUp(id)).catch(() => undefined);
        await h.goTo(id);
        await picture;
        // Locked, or gone to another screen, while walking there.
        if (hall.current !== h) return;
      }
      go(`${home}?open=${id}`);
    },
    [home, stopTour],
  );
  const pickNow = useRef(pick);
  pickNow.current = pick;

  const close = useCallback(() => {
    if (canBack) back(route.path);
    else go(home, true);
  }, [canBack, home, route.path]);

  useEffect(() => {
    let h: Hall;
    try {
      h = new Hall(view.current!, {
        onPick: (id) => void pickNow.current(id),
        onSpot: setSpot,
        onBusy: setBusy,
        onTouch: () => {
          setHint(false);
          stopTour();
        },
      });
    } catch {
      setState('failed');
      return;
    }
    hall.current = h;
    setSpot(h.spot);
    h.start(!seenBefore()).then(
      () => hall.current === h && setState('ready'),
      () => {
        if (hall.current !== h) return;
        hall.current = null;
        h.dispose();
        setState('failed');
      },
    );
    return () => {
      hall.current = null;
      tourRun.current = 0;
      h.dispose();
    };
  }, [stopTour]);

  // Written over the objects: what is due today, and a backup that is late.
  const due = dueCount(dayPlan(v, { warnDays: prefs.expiryWarnDays, timers: allTimers(v) }));
  useEffect(() => {
    hall.current?.setLabels(
      stations.map((s) => ({
        id: s.id,
        name: s.name,
        badge:
          s.id === 'today' && due ? `${due} due` : s.id === 'backup' && backup.overdue ? 'Back up now' : undefined,
      })),
    );
  }, [stations, due, backup.overdue, state]);

  const covered = !!open || mapOpen || state === 'failed';
  useEffect(() => {
    hall.current?.pause(covered);
  }, [covered, state]);

  // Closing an object, however it was closed, steps back into the room.
  const wasOpen = useRef(!!open);
  useEffect(() => {
    if (wasOpen.current && !open) void hall.current?.stepBack();
    wasOpen.current = !!open;
  }, [open]);

  const enter = async () => {
    rememberSeen();
    setIntro(false);
    await hall.current?.enter();
    hall.current?.focus();
  };

  const startTour = async () => {
    const h = hall.current;
    if (!h || h.busy || tourRun.current) return;
    const me = (tourRun.current = performance.now());
    setHint(false);
    setTour({ stop: null });
    for (const id of TOUR) {
      await h.goTo(id);
      if (tourRun.current !== me) return void h.stepBack();
      setTour({ stop: stations.find((s) => s.id === id)! });
      const until = performance.now() + TOUR_STOP_MS;
      while (performance.now() < until) {
        await new Promise((r) => setTimeout(r, 100));
        if (tourRun.current !== me) return void h.stepBack();
      }
      setTour({ stop: null });
    }
    stopTour();
    void h.stepBack();
  };

  const closeMap = useCallback(() => setMapOpen(false), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (mapOpen) setMapOpen(false);
      else if (open) close();
      else stopTour();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mapOpen, open, close, stopTour]);

  const name = [
    'lab',
    busy && 'busy',
    open && 'open',
    intro && state !== 'failed' && 'intro',
    tour && 'touring',
    state === 'ready' && 'ready',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={name}>
      <div className="lab-view" ref={view} />
      {open && <div className="lab-photo" style={{ backgroundImage: `url("${closeUp(open.id)}")` }} />}
      {!intro && !open && state === 'ready' && (
        <div className="lab-bar">
          <Notices />
          <span className="lab-gap" />
          <button type="button" onClick={() => (tour ? stopTour() : void startTour())}>
            {tour ? 'Stop tour' : 'Tour'}
          </button>
          <button
            type="button"
            onClick={() => {
              stopTour();
              setHint(false);
              setMapOpen(true);
            }}
          >
            Map
          </button>
        </div>
      )}
      {hint && !open && !mapOpen && (
        <p className="lab-hint">Drag to look around. Tap an object to open it, or a gold arrow to walk.</p>
      )}
      {tour?.stop && (
        <div className="lab-caption" role="status">
          <div>
            <h2>{tour.stop.name}</h2>
            <p>{tour.stop.line}</p>
          </div>
          <button type="button" className="lab-main" onClick={() => void pick(tour.stop!.id)}>
            Open
          </button>
        </div>
      )}
      {intro && state === 'ready' && (
        <section className="lab-intro">
          <h1>Thesis Lab</h1>
          <p>Your thesis, in a laboratory of the future. Walk through the hall and tap any object to open its section.</p>
          <div>
            <button
              type="button"
              className="lab-main"
              onClick={async () => {
                await enter();
                setHint(true);
              }}
            >
              Enter the lab
            </button>
            <button
              type="button"
              onClick={async () => {
                await enter();
                void startTour();
              }}
            >
              Take the tour
            </button>
          </div>
        </section>
      )}
      {state === 'opening' && !open && (
        <div className="lab-wait" role="status">
          Opening the lab
        </div>
      )}
      {(mapOpen || state === 'failed') && !open && (
        <MapPanel
          stations={stations}
          spot={spot}
          failed={state === 'failed'}
          onPick={(id) => void pick(id)}
          onClose={closeMap}
        />
      )}
      {open && <StationSheet key={open.id} station={open} onClose={close} />}
    </div>
  );
}

/**
 * The warnings every other screen carries across its top.
 *
 * In full they would cover half of the hall on a phone, so here they are one
 * button that says how many there are. They must not disappear altogether: a
 * notebook with no backup or no recovery key is one accident from being lost.
 */
function Notices() {
  const box = useRef<HTMLDivElement>(null);
  const [count, setCount] = useState(0);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const el = box.current!;
    const look = () => setCount(el.querySelectorAll('.page-bar, .backup-bar:not(.ok)').length);
    look();
    const watch = new MutationObserver(look);
    watch.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    return () => watch.disconnect();
  }, []);
  return (
    <>
      {count > 0 && (
        <button type="button" className="lab-notice" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? 'Hide' : count === 1 ? '1 notice' : `${count} notices`}
        </button>
      )}
      <div className="lab-notices" ref={box} hidden={!open || !count}>
        <SelfCheckBar />
        <RecoveryBar />
        <UpdatedBar />
        <BackupBar />
      </div>
    </>
  );
}

function StationSheet({ station, onClose }: { station: LabStation; onClose: () => void }) {
  const v = useVault();
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => title.current?.focus({ preventScroll: true }), []);
  const recent = station.sections
    .flatMap((id) => v.list(id))
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, 5);
  return (
    <aside className="lab-sheet" role="dialog" aria-label={station.name}>
      <div className="lab-top">
        <button type="button" className="lab-main" onClick={onClose}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" />
          </svg>
          Back to the lab
        </button>
      </div>
      <div className="lab-in">
        <h2 ref={title} tabIndex={-1}>
          {station.name}
        </h2>
        <p className="lab-soft">{station.line}</p>
        {station.addTo && (
          <a className="lab-new" href={href('s', station.addTo, 'new')}>
            New entry
          </a>
        )}
        <h3>Open</h3>
        <ul>
          {station.links.map((l) => (
            <li key={l.href}>
              <a href={l.href}>
                <span>
                  <b>{l.label}</b>
                  {l.about && <small>{l.about}</small>}
                </span>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M9 5l7 7-7 7" />
                </svg>
              </a>
            </li>
          ))}
        </ul>
        {station.sections.length > 0 && (
          <>
            <h3>Latest entries</h3>
            {recent.length === 0 ? (
              <p className="lab-soft">Nothing written here yet.</p>
            ) : (
              <ul>
                {recent.map((r) => (
                  <li key={r.id}>
                    <a href={href('s', r.col, 'r', r.id)}>
                      <span>
                        <b>{recordTitle(r, v.schema(r.col))}</b>
                        <small>
                          {v.schema(r.col)?.name} · {timeAgo(r.updatedAt)}
                        </small>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </aside>
  );
}

function MapPanel({
  stations,
  spot,
  failed,
  onPick,
  onClose,
}: {
  stations: LabStation[];
  spot: SpotId;
  failed: boolean;
  onPick: (id: StationId) => void;
  onClose: () => void;
}) {
  const closer = useRef<HTMLButtonElement>(null);
  useEffect(() => closer.current?.focus(), []);
  const here = SPOTS[spot].p;
  return (
    <aside className={`lab-panel${failed ? ' only' : ''}`} aria-label="Map and all sections">
      <div className="lab-top">
        <h2>{failed ? 'All sections' : 'Map'}</h2>
        {!failed && (
          <button type="button" className="lab-x" ref={closer} aria-label="Close the map" onClick={onClose}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        )}
      </div>
      {failed && (
        <p className="lab-soft lab-pad">The 3D hall could not open on this device. Every section still opens from here.</p>
      )}
      <svg className="lab-map" viewBox="-11.6 -16.6 23.2 33.2" role="group" aria-label="Floor map">
        <rect className="hall" x={-11} y={-16} width={22} height={32} rx={1.2} />
        <circle className="floor" cx={0} cy={-1.6} r={3.6} />
        <rect className="floor" x={-1.5} y={4} width={3} height={12} />
        {stations.map((s) => {
          const [x, y] = MAP[s.id];
          const right = x > 3.5;
          const middle = !right && x > -3;
          return (
            <g
              key={s.id}
              className="mark"
              tabIndex={0}
              role="button"
              aria-label={s.name}
              onClick={() => onPick(s.id)}
              onKeyDown={(e: ReactKey) => {
                if (e.key !== 'Enter' && e.key !== ' ') return;
                e.preventDefault();
                onPick(s.id);
              }}
            >
              <rect x={right ? x - 6 : middle ? x - 3 : x - 1.2} y={-y - 1.4} width={right || !middle ? 7.2 : 6} height={2.8} />
              <circle cx={x} cy={-y} r={0.36} />
              <text
                x={right ? x - 0.7 : middle ? x : x + 0.7}
                y={middle ? -y - 0.65 : -y + 0.26}
                textAnchor={right ? 'end' : middle ? 'middle' : 'start'}
              >
                {s.short ?? s.name}
              </text>
            </g>
          );
        })}
        {!failed && (
          <>
            {Object.values(SPOTS).map((p) => (
              <circle key={p.name} className="spot" cx={p.p[0]} cy={-p.p[1]} r={0.45} />
            ))}
            <circle className="you" cx={here[0]} cy={-here[1]} r={0.45} />
          </>
        )}
      </svg>
      <h3>All sections</h3>
      <ul className="lab-list">
        {stations.map((s) => (
          <li key={s.id}>
            <button type="button" onClick={() => onPick(s.id)}>
              <b>{s.name}</b>
              <small>{s.thing}</small>
            </button>
          </li>
        ))}
      </ul>
      <p className="lab-soft lab-pad">
        Prefer a plain page? <a href="#/dashboard">Open the dashboard</a>, or choose what the app opens on in{' '}
        <a href="#/appearance">Appearance</a>.
      </p>
      <p className="lab-soft lab-pad">
        The hall is a computer-made 3D model, stored inside the app. Plant model: Poly Haven and Darmstadt Graphics
        Group (CC BY 4.0).
      </p>
    </aside>
  );
}
