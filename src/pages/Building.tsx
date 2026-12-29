// The home screen as Bawar's Lab: a building of five floors you walk through.
//
// Every object on every floor opens one part of the notebook. Which screens an
// object holds is decided in core/building.ts, from the same lists the menu is
// drawn from; the building itself is in lab/world.ts and knows nothing about
// the notebook. This page puts the two together.
//
// The object that is open is part of the address (#/?open=doe), so the phone's
// own Back closes it, and Back from a section returns to the object it was
// opened from, on the floor and in the place where you stood.

import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKey } from 'react';
import { allStations, buildingStations, type Station } from '../core/building';
import { dayPlan, dueCount } from '../core/day';
import { recordTitle } from '../core/records';
import { World } from '../lab/world';
import { BUILT, centre, extent, FLOORS, type FloorId, type SpotId, type StationId } from '../lab/floors';
import { back, go, href, useCanGoBack, useRoute } from '../ui/router';
import { usePrefs, useVault } from '../ui/store';
import { useBackupStatus } from '../ui/protection';
import { useChatEnabled } from '../ui/useAdvanced';
import { allTimers } from '../ui/timers';
import { timeAgo } from '../ui/components';
import { LAB_ROOMS } from '../lab/rooms';
import { BackupBar } from '../ui/BackupBar';
import { SelfCheckBar } from '../ui/SelfCheckBar';
import { RecoveryBar } from '../ui/RecoveryBar';
import { UpdatedBar } from '../ui/UpdatedBar';
import '../lab/lab.css';

const SEEN_KEY = 'thesis-lab-hall-seen';
const TOUR_STOP_MS = 3400;

/** The six choices on the lobby screen, in the order they are drawn on it. */
const TILES: { label: string; to?: string; station?: StationId; lift?: boolean }[] = [
  { label: 'Dashboard', to: '#/dashboard' },
  { label: 'Materials and inventory', station: 'reception' },
  { label: 'Bawar’s project', to: '#/qbd' },
  { label: 'The floors', lift: true },
  { label: 'Progress', to: '#/readiness' },
  { label: 'Settings', to: '#/settings' },
];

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

export default function BuildingPage() {
  const v = useVault();
  const { prefs } = usePrefs();
  const route = useRoute();
  const canBack = useCanGoBack();
  const chatOn = useChatEnabled() === true;
  const backup = useBackupStatus();
  const byFloor = useMemo(() => buildingStations(v, chatOn), [v, v.version, chatOn]);
  const stations = useMemo(() => allStations(v, chatOn), [v, v.version, chatOn]);

  const view = useRef<HTMLDivElement>(null);
  const world = useRef<World | null>(null);
  const [state, setState] = useState<'opening' | 'ready' | 'failed'>('opening');
  const [busy, setBusy] = useState(false);
  const [floor, setFloor] = useState<FloorId>(BUILT[0] ?? '0');
  const [spot, setSpot] = useState<SpotId>('a');
  const [intro, setIntro] = useState(() => !seenBefore());
  const [hint, setHint] = useState(false);
  const [panel, setPanel] = useState<'' | 'map' | 'lift'>('');
  const [tour, setTour] = useState<{ stop: Station | null } | null>(null);
  const [greeting, setGreeting] = useState('');
  const tourRun = useRef(0);

  const open = stations.find((s) => s.id === route.query.get('open')) ?? null;
  const home = '#/' + route.path.join('/');
  const here = FLOORS[floor];
  const mine = byFloor[floor] ?? [];

  const stopTour = useCallback(() => {
    if (!tourRun.current) return;
    tourRun.current = 0;
    setTour(null);
  }, []);

  const lift = useCallback(
    async (to: FloorId) => {
      const w = world.current;
      setPanel('');
      stopTour();
      if (!w || w.busy) return;
      await w.goToFloor(to);
    },
    [stopTour],
  );

  const pick = useCallback(
    async (id: StationId, tile?: number | null) => {
      const w = world.current;
      stopTour();
      setHint(false);
      const station = stations.find((s) => s.id === id);
      if (tile != null && TILES[tile]) {
        const t = TILES[tile];
        setPanel('');
        if (t.lift) {
          setPanel('lift');
          return;
        }
        if (t.to) {
          go(t.to);
          return;
        }
        if (t.station) return void pick(t.station);
      }
      if (station?.lift) {
        setPanel('lift');
        return;
      }
      setPanel('');
      if (w && station) {
        if (w.busy) return;
        if (station.floor !== floor) await w.goToFloor(station.floor);
        await w.goTo(id);
        // Locked, or gone to another screen, while walking there.
        if (world.current !== w) return;
      }
      go(`${home}?open=${id}`);
    },
    [home, stopTour, stations, floor],
  );
  const pickNow = useRef(pick);
  pickNow.current = pick;

  const close = useCallback(() => {
    if (canBack) back(route.path);
    else go(home, true);
  }, [canBack, home, route.path]);

  useEffect(() => {
    let w: World;
    try {
      w = new World(view.current!, {
        onPick: (id, tile) => void pickNow.current(id, tile),
        onBook: (id) => go(href('s', 'library', 'r', id)),
        onSpot: setSpot,
        onFloor: setFloor,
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
    world.current = w;
    setFloor(w.floor.id);
    setSpot(w.spot);
    w.start(!seenBefore()).then(
      () => {
        if (world.current !== w) return;
        setState('ready');
        // Bawar is in the lab; when his supervisor is the one who signed in,
        // Bawar welcomes him and walks with him wherever he goes.
        const reader = v.role === 'supervisor';
        void w.showPeople(reader ? ['bawar', 'huner'] : ['bawar']).then(() => {
          if (world.current !== w || !reader) return;
          w.person('bawar')?.welcome();
          setGreeting('Welcome, Dr. Huner. Bawar will walk with you wherever you would like to go.');
          setTimeout(() => setGreeting(''), 9000);
        });
      },
      () => {
        if (world.current !== w) return;
        world.current = null;
        w.dispose();
        setState('failed');
      },
    );
    return () => {
      world.current = null;
      tourRun.current = 0;
      w.dispose();
    };
  }, [stopTour]);

  // Written over the objects: what is due today, and a backup that is late.
  const due = dueCount(dayPlan(v, { warnDays: prefs.expiryWarnDays, timers: allTimers(v) }));
  useEffect(() => {
    world.current?.setLabels(
      mine.map((s) => ({
        id: s.id,
        name: s.name,
        badge:
          (s.id === 'clock' || s.id === 'screen') && due
            ? `${due} due`
            : s.id === 'lounge' && backup.overdue
              ? 'Back up now'
              : undefined,
      })),
    );
  }, [mine, due, backup.overdue, state, floor]);

  // Your references, standing on the library shelves, A to Z.
  useEffect(() => {
    if (state !== 'ready') return;
    const schema = v.schema('library');
    world.current?.setBooks(
      !schema || floor !== '1'
        ? []
        : v.list('library').map((r) => ({
            id: r.id,
            title: recordTitle(r, schema),
            author: typeof r.data.authors === 'string' ? r.data.authors : undefined,
          })),
    );
  }, [v, v.version, floor, state]);

  const covered = !!open || panel !== '' || state === 'failed';
  useEffect(() => {
    world.current?.pause(covered);
  }, [covered, state]);

  // Closing an object, however it was closed, steps back into the room.
  const wasOpen = useRef(!!open);
  useEffect(() => {
    if (wasOpen.current && !open) void world.current?.stepBack();
    wasOpen.current = !!open;
  }, [open]);

  const enter = async () => {
    rememberSeen();
    setIntro(false);
    await world.current?.enter();
    world.current?.focus();
  };

  const startTour = async () => {
    const w = world.current;
    if (!w || w.busy || tourRun.current) return;
    const me = (tourRun.current = performance.now());
    setHint(false);
    setTour({ stop: null });
    for (const s of mine) {
      if (s.lift) continue;
      await w.goTo(s.id);
      if (tourRun.current !== me) return void w.stepBack();
      setTour({ stop: s });
      const until = performance.now() + TOUR_STOP_MS;
      while (performance.now() < until) {
        await new Promise((r) => setTimeout(r, 100));
        if (tourRun.current !== me) return void w.stepBack();
      }
      setTour({ stop: null });
    }
    stopTour();
    void w.stepBack();
  };

  const closePanel = useCallback(() => setPanel(''), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (panel) setPanel('');
      else if (open) close();
      else stopTour();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [panel, open, close, stopTour]);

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
      {!intro && !open && state === 'ready' && (
        <div className="lab-bar">
          <Notices />
          <span className="lab-where">{here?.level}</span>
          <span className="lab-gap" />
          <button type="button" onClick={() => (tour ? stopTour() : void startTour())}>
            {tour ? 'Stop tour' : 'Tour'}
          </button>
          <button
            type="button"
            onClick={() => {
              stopTour();
              setHint(false);
              setPanel('lift');
            }}
          >
            Floors
          </button>
          <button
            type="button"
            onClick={() => {
              stopTour();
              setHint(false);
              setPanel('map');
            }}
          >
            Map
          </button>
        </div>
      )}
      {greeting && !open && !panel && (
        <p className="lab-hint" role="status">
          {greeting}
        </p>
      )}
      {busy && !open && !panel && state === 'ready' && (
        <button type="button" className="lab-skip" onClick={() => world.current?.skip()}>
          Skip
        </button>
      )}
      {hint && !open && !panel && !greeting && (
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
          <h1>Bawar’s Lab</h1>
          <p>
            Five floors: reception, the library and meeting room, the preformulation laboratory, the design of
            experiments laboratory, and analysis. Walk through them and tap anything to open its section.
          </p>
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
      {panel === 'lift' && !open && state !== 'failed' && (
        <LiftPanel floor={floor} byFloor={byFloor} onGo={(f) => void lift(f)} onClose={closePanel} />
      )}
      {(panel === 'map' || state === 'failed') && !open && (
        <MapPanel
          floor={floor}
          byFloor={byFloor}
          spot={spot}
          failed={state === 'failed'}
          onPick={(id) => void pick(id)}
          onGo={(f) => void lift(f)}
          onClose={closePanel}
        />
      )}
      {open && <StationSheet key={open.id} station={open} onClose={close} />}
    </div>
  );
}

/**
 * The warnings every other screen carries across its top.
 *
 * In full they would cover half of the floor on a phone, so here they are one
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

function StationSheet({ station, onClose }: { station: Station; onClose: () => void }) {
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

/** The lift: every floor, and what is on it. */
function LiftPanel({
  floor,
  byFloor,
  onGo,
  onClose,
}: {
  floor: FloorId;
  byFloor: Record<FloorId, Station[]>;
  onGo: (f: FloorId) => void;
  onClose: () => void;
}) {
  const closer = useRef<HTMLButtonElement>(null);
  useEffect(() => closer.current?.focus(), []);
  return (
    <aside className="lab-panel" aria-label="The floors">
      <div className="lab-top">
        <h2>The floors</h2>
        <button type="button" className="lab-x" ref={closer} aria-label="Close" onClick={onClose}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
      <ul className="lab-list">
        {[...BUILT].reverse().map((id) => {
          const f = FLOORS[id];
          const count = (byFloor[id] ?? []).filter((s) => !s.lift).length;
          return (
            <li key={id}>
              <button type="button" onClick={() => onGo(id)} aria-current={id === floor ? 'true' : undefined}>
                <b>
                  {f.level}: {f.name}
                  {id === floor ? ' · you are here' : ''}
                </b>
                <small>
                  {f.about} {count} {count === 1 ? 'place' : 'places'} to open.
                </small>
              </button>
            </li>
          );
        })}
      </ul>
      {/*
        This building is the old one, and it is the one in the menu, so it
        is where you end up looking for the laboratory. The real rooms are
        now out on the campus, one wing at a time - so the floor list says
        so and offers them, instead of leaving you to find out that the
        building you are standing in has been superseded.
      */}
      {LAB_ROOMS.some((r) => r.built) && (
        <div className="lab-moved">
          <h3>The laboratory has moved outside</h3>
          <p className="small">
            These floors are the first building. The laboratory is being rebuilt as the
            sumatriptan succinate campus, one wing at a time, and these rooms are finished:
          </p>
          <ul className="lab-list">
            {LAB_ROOMS.filter((r) => r.built).map((r) => (
              <li key={r.id}>
                <button type="button" onClick={() => go(`#/room/${r.id}`)}>
                  <b>
                    {r.wing} &mdash; {r.name}
                  </b>
                  <small>{r.about}</small>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </aside>
  );
}

function MapPanel({
  floor,
  byFloor,
  spot,
  failed,
  onPick,
  onGo,
  onClose,
}: {
  floor: FloorId;
  byFloor: Record<FloorId, Station[]>;
  spot: SpotId;
  failed: boolean;
  onPick: (id: StationId) => void;
  onGo: (f: FloorId) => void;
  onClose: () => void;
}) {
  const closer = useRef<HTMLButtonElement>(null);
  useEffect(() => closer.current?.focus(), []);
  const here = FLOORS[floor];
  const stations = byFloor[floor] ?? [];
  const size = here ? extent(here) : { x: 12, y: 12 };
  const you = here?.spots[spot]?.p ?? here?.spots[here.order[0]]?.p ?? [0, 0, 0];
  return (
    <aside className={`lab-panel${failed ? ' only' : ''}`} aria-label="Map and all sections">
      <div className="lab-top">
        <h2>{failed ? 'All sections' : `Map · ${here?.level ?? ''}`}</h2>
        {!failed && (
          <button type="button" className="lab-x" ref={closer} aria-label="Close the map" onClick={onClose}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        )}
      </div>
      {failed && (
        <p className="lab-soft lab-pad">
          The 3D building could not open on this device. Every section still opens from here.
        </p>
      )}
      {here && !failed && (
        <svg
          className="lab-map"
          viewBox={`${-size.x - 0.6} ${-size.y - 0.6} ${2 * size.x + 1.2} ${2 * size.y + 1.2}`}
          role="group"
          aria-label={`Map of the ${here.level.toLowerCase()}`}
        >
          <rect className="hall" x={-size.x} y={-size.y} width={2 * size.x} height={2 * size.y} rx={1.2} />
          {stations.map((s, i) => {
            const [x, y] = centre(here, s.id);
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
                {/* A laboratory floor holds sixteen benches, and their names
                    written on the plan would lie on top of one another, so each
                    carries its number and the list below names them. */}
                <circle cx={x} cy={-y} r={Math.max(0.5, size.x * 0.042)} />
                <text
                  x={x}
                  y={-y + Math.max(0.18, size.x * 0.016)}
                  style={{ fontSize: `${Math.max(0.8, size.x * 0.055)}px` }}
                  textAnchor="middle"
                >
                  {i + 1}
                </text>
              </g>
            );
          })}
          {here.order.map((k) => (
            <circle
              key={k}
              className="spot"
              cx={here.spots[k].p[0]}
              cy={-here.spots[k].p[1]}
              r={Math.max(0.45, size.x * 0.035)}
            />
          ))}
          <circle className="you" cx={you[0]} cy={-you[1]} r={Math.max(0.45, size.x * 0.035)} />
        </svg>
      )}
      <h3>{here ? `On this floor: ${here.name}` : 'All sections'}</h3>
      <ul className="lab-list">
        {stations
          .map((s, i) => [s, i] as const)
          .filter(([s]) => !s.lift)
          .map(([s, i]) => (
            <li key={s.id}>
              <button type="button" onClick={() => onPick(s.id)}>
                <b>
                  {i + 1}. {s.name}
                </b>
                <small>{s.thing}</small>
              </button>
            </li>
          ))}
      </ul>
      <h3>The other floors</h3>
      <ul className="lab-list">
        {[...BUILT]
          .reverse()
          .filter((id) => id !== floor)
          .map((id) => (
            <li key={id}>
              <button type="button" onClick={() => (failed ? undefined : onGo(id))} disabled={failed}>
                <b>
                  {FLOORS[id].level}: {FLOORS[id].name}
                </b>
                <small>{FLOORS[id].about}</small>
              </button>
            </li>
          ))}
      </ul>
      {failed && (
        <ul className="lab-list">
          {[...BUILT]
            .filter((id) => id !== floor)
            .flatMap((id) => byFloor[id] ?? [])
            .filter((s) => !s.lift)
            .map((s) => (
              <li key={s.id}>
                <button type="button" onClick={() => onPick(s.id)}>
                  <b>{s.name}</b>
                  <small>
                    {FLOORS[s.floor].level} · {s.thing}
                  </small>
                </button>
              </li>
            ))}
        </ul>
      )}
      <p className="lab-soft lab-pad">
        Prefer a plain page? <a href="#/dashboard">Open the dashboard</a>, or choose what the app opens on in{' '}
        <a href="#/appearance">Appearance</a>.
      </p>
      <p className="lab-soft lab-pad">
        The building is a computer-made 3D model, stored inside the app. Plant model: Poly Haven and Darmstadt Graphics
        Group (CC BY 4.0).
      </p>
    </aside>
  );
}
