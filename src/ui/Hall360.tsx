import { useCallback, useEffect, useRef, useState } from 'react';
import { onWall } from '../lab/hall';

/**
 * The entrance hall, as a room you can turn round in.
 *
 * This is the first screen the app shows, every time, before anything is
 * unlocked - so it carries no library at all. Six square pictures are laid
 * out as the inside of a cube with CSS transforms and the browser composites
 * them on the GPU; three.js would be a quarter of a megabyte to load before
 * a passcode could be typed, for a box with six pictures on it.
 *
 * The faces come out of Blender in its own directions: f is +Y, which is the
 * way the hall faces, r is +X, u is +Z. Those map onto the cube below.
 */
export interface HallSpot {
  id: string;
  /** Where it is, from the standing point: degrees right of straight ahead. */
  yaw: number;
  /** And degrees above the horizon. */
  pitch: number;
  label: string;
  disabled?: boolean;
}

/**
 * A picture hung on the end wall, in the room's own metres.
 *
 * Unlike a door, this is a thing in the room rather than a label over it:
 * it goes inside the cube and turns with the wall it hangs on.
 */
export interface HallPicture {
  id: string;
  src: string;
  alt: string;
  /** Across the hall, and how high up the wall. */
  x: number;
  z: number;
}

const FACES = ['f', 'r', 'b', 'l', 'u', 'd'] as const;
const RAD = Math.PI / 180;

/**
 * How far the eye sits from the middle of the room, in pixels, for a
 * viewport of this shape.
 *
 * It cannot be one number. A single fraction of the longer edge gives a
 * handsome 58 degrees across on a laptop and about 29 on an upright phone -
 * and both doors stand 25 degrees either side of straight ahead, so on the
 * phone they fall off the sides of the screen and the room has nothing in
 * it you can touch. Taking the width into account keeps the doors on screen
 * on a phone, and keeps the view from going fish-eyed on a wide one.
 */
const lensFor = (w: number, h: number) => Math.max(1, Math.min(0.95 * h, 0.9 * w));

/** Pitch is clamped: there is a ceiling and a floor, and no reason to roll. */
const PITCH_MAX = 42;

export function Hall360({
  base,
  stem = 'hall',
  spots = [],
  pictures = [],
  onPick,
  yaw0 = 0,
  pitch0 = 0,
  look = null,
  className = '',
  children,
}: {
  /** Folder the six faces live in, under the app's base URL. */
  base: string;
  stem?: string;
  spots?: HallSpot[];
  /** Pictures hung on the end wall, which turn with it. */
  pictures?: HallPicture[];
  onPick?: (id: string) => void;
  yaw0?: number;
  /** And how far above the horizon it starts. */
  pitch0?: number;
  /** Turn the view to face this, when it changes. Choosing a door walks you up to it. */
  look?: { yaw: number; pitch: number } | null;
  /** An extra class on the room, for screens that need their own sizing. */
  className?: string;
  children?: React.ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ yaw: yaw0, pitch: pitch0 });
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [ready, setReady] = useState(0);
  const drag = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Counting the walls that have arrived.
  //
  // An <img>'s load event is no use on its own here: on a second visit the
  // six pictures come straight out of the cache and are already finished
  // before React has attached a listener, so the event never fires, and
  // anything waiting on it - the doors - never appears. Asking the elements
  // what they are rather than waiting to be told works either way.
  useEffect(() => {
    let raf = 0;
    const count = () => {
      const imgs = [...(box.current?.querySelectorAll('img.hall-face') ?? [])] as HTMLImageElement[];
      const n = imgs.filter((i) => i.complete && i.naturalWidth > 0).length;
      setReady(n);
      if (n < FACES.length) raf = requestAnimationFrame(count);
    };
    raf = requestAnimationFrame(count);
    return () => cancelAnimationFrame(raf);
  }, []);

  // The room does NOT turn by itself. It did, very slowly, to say without a
  // label that it could be turned - and that made both doors a moving
  // target, which is miserable to tap on a phone and impossible to click at
  // all. A still room and a line of text is the better trade.

  // Walking up to a door: the view turns to face whatever it is told to, in
  // about half a second. Snapping there instead would lose where you were.
  const target = look ? `${look.yaw},${look.pitch}` : '';
  useEffect(() => {
    if (!look) return;
    let raf = 0;
    const started = performance.now();
    let from: { yaw: number; pitch: number } | null = null;
    const step = (now: number) => {
      const t = Math.min(1, (now - started) / 520);
      const e = 1 - (1 - t) ** 3;
      setView((v) => {
        if (!from) {
          // The shortest way round: turning 350 degrees to reach a door one
          // step to your left is not what a person does.
          let d = look.yaw - v.yaw;
          while (d > 180) d -= 360;
          while (d < -180) d += 360;
          from = { yaw: v.yaw, pitch: v.pitch };
          (from as { to: number } & typeof from).to = v.yaw + d;
        }
        const to = (from as unknown as { to: number }).to;
        return { yaw: from.yaw + (to - from.yaw) * e, pitch: from.pitch + (look.pitch - from.pitch) * e };
      });
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);

  const down = useCallback(
    (e: React.PointerEvent) => {
      if ((e.target as HTMLElement).closest('.hall-spot, .hall-over')) return;
        e.currentTarget.setPointerCapture(e.pointerId);
      drag.current = { x: e.clientX, y: e.clientY, yaw: view.yaw, pitch: view.pitch };
    },
    [view],
  );
  const move = useCallback(
    (e: React.PointerEvent) => {
      const d = drag.current;
      if (!d) return;
      const k = 0.18;
      setView({
        yaw: d.yaw - (e.clientX - d.x) * k,
        pitch: Math.max(-PITCH_MAX, Math.min(PITCH_MAX, d.pitch + (e.clientY - d.y) * k)),
      });
    },
    [],
  );
  const up = useCallback((e: React.PointerEvent) => {
    drag.current = null;
    // A browser releases the capture itself when a real pointer lifts, but
    // not for an event that was dispatched by hand; left held, every later
    // click in the room is delivered to the room rather than to the door
    // that was pressed.
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  }, []);

  // The cube is sized to the longer edge so it always covers the viewport,
  // and each face is nudged a hair outwards; without that the browser leaves
  // a hairline of background where two faces meet.
  const S = Math.max(size.w, size.h) || 1;
  const f = lensFor(size.w || 1, size.h || 1);

  // The box the walls and the pictures share: a square centred on the view.
  const square = {
    width: S,
    height: S,
    marginLeft: (size.w - S) / 2,
    marginTop: (size.h - S) / 2,
    // Half the cube's side, which the faces need in pixels.
    ['--half' as string]: `${S / 2}px`,
  };
  const eye = `translateZ(${f}px) rotateX(${view.pitch}deg) rotateY(${view.yaw}deg)`;

  /** Where a direction lands on the screen, or null if it is behind you. */
  const place = (yaw: number, pitch: number) => {
    const ry = (yaw - view.yaw) * RAD;
    const rp = pitch * RAD;
    const vy = view.pitch * RAD;
    const x = Math.sin(ry) * Math.cos(rp);
    const y = Math.sin(rp);
    const z = Math.cos(ry) * Math.cos(rp);
    const y2 = y * Math.cos(vy) - z * Math.sin(vy);
    const z2 = y * Math.sin(vy) + z * Math.cos(vy);
    if (z2 < 0.15) return null;
    // Kept inside the screen. On an upright phone the doors stand almost at
    // the edges of the view, and a label centred on one hangs half off the
    // glass where it cannot be read or pressed. A door is metres wide, so a
    // label nudged in by a thumb's width still plainly belongs to it.
    const PAD_X = 70;
    const PAD_Y = 30;
    const at = { x: size.w / 2 + (f * x) / z2, y: size.h / 2 - (f * y2) / z2 };
    return {
      x: Math.min(Math.max(at.x, PAD_X), Math.max(PAD_X, size.w - PAD_X)),
      y: Math.min(Math.max(at.y, PAD_Y), Math.max(PAD_Y, size.h - PAD_Y)),
    };
  };

  return (
    <div
      className={className ? `hall ${className}` : 'hall'}
      ref={box}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      style={{ perspective: `${f}px` }}
    >
      {/*
        Each wall carries the whole journey from its own square to the screen,
        rather than sharing a 3D space with the other five. Sharing one makes
        the browser sort the walls by depth, and it loses any wall that runs
        past the eye and out behind it - which left black where a wall or the
        floor should be, at most angles. From the inside of a box no wall is
        ever in front of another, so there is nothing to sort.
      */}
      <div
        className="hall-walls"
        style={{ ...square, ['--eye' as string]: `perspective(${f}px) ${eye}` } as React.CSSProperties}
      >
        {FACES.map((k) => (
          <img
            key={k}
            className={`hall-face hall-${k}`}
            src={`${base}${stem}-${k}.webp`}
            alt=""
            draggable={false}
            style={{ width: S, height: S }}
          />
        ))}
      </div>

      <div className="hall-cube" style={{ ...square, transform: eye } as React.CSSProperties}>
        {/*
          Anything hung on the end wall goes INSIDE the cube, unlike the
          doors below. A picture on a wall has to turn and foreshorten with
          the wall it is on, and the cube's own 3D context does that for
          free; the doors are labels that must stay the same size and be
          pressable, which is the opposite requirement.
        */}
        {pictures.map((p) => {
          const at = onWall(p.x, p.z, S / 2);
          return (
            <img
              key={p.id}
              className="hall-art"
              src={p.src}
              alt={p.alt}
              draggable={false}
              style={{
                width: at.w,
                height: at.h,
                // Out to the front face, across to where it hangs, then a
                // whisker back toward the eye so it is not fighting the
                // rendered wall for the same plane.
                transform: `translateZ(calc(var(--half) * -1)) translate(${at.x}px, ${at.y}px) translateZ(3px)`,
              }}
            />
          );
        })}
      </div>

      {/*
        The doors live OUTSIDE the cube, in a flat layer of their own.
        Inside it they are drawn on top and `elementFromPoint` even returns
        them - but the click never arrives, because a 3D rendering context
        hit-tests its planes in three dimensions and the walls of the room
        are in front of everything. A door that looks pressable and is not
        is worse than no door at all.
      */}
      <div className="hall-spots">
        {ready >= FACES.length &&
          spots.map((s) => {
            const at = place(s.yaw, s.pitch);
            if (!at) return null;
            return (
              <button
                key={s.id}
                type="button"
                className="hall-spot"
                disabled={s.disabled}
                style={{ left: at.x, top: at.y }}
                onClick={() => onPick?.(s.id)}
              >
                {s.label}
              </button>
            );
          })}
      </div>
      <div className="hall-over">{children}</div>
    </div>
  );
}
