import { useMemo, useState } from 'react';
import { Hall360, type HallSpot } from '../ui/Hall360';
import { go } from '../ui/router';
import { LAB_ROOMS, aimAt, labRoom, wingOf } from '../lab/rooms';

/**
 * Standing in one room of one wing.
 *
 * The same six-picture cube as the entrance hall, so none of the viewer is
 * written twice. What is different is that a room's hotspots are not two
 * doors in fixed places: they are the things in the room - the balance, the
 * water bath, the shelves - and each opens the part of the app where that
 * work is recorded. Their positions are metres in src/lab/rooms.ts, the
 * same metres the Blender module used, and the angles come out of those.
 *
 * Nothing here reads the notebook. The pictures are files, and which room
 * you are in is in the address, so this screen costs nothing to draw and
 * works the same offline.
 */
export default function RoomPage({ id }: { id: string }) {
  const room = labRoom(id);
  const [going, setGoing] = useState<string | null>(null);

  const spots: HallSpot[] = useMemo(() => {
    if (!room || going) return [];
    return room.spots.map((s) => ({ id: s.id, label: s.label, ...aimAt(room.eye, s.at) }));
  }, [room, going]);

  const look = useMemo(() => {
    if (!room || !going) return null;
    const s = room.spots.find((x) => x.id === going);
    return s ? aimAt(room.eye, s.at) : null;
  }, [room, going]);

  if (!room) {
    return (
      <div className="page">
        <p className="warn">That room is not part of the building.</p>
        <button type="button" className="btn" onClick={() => go('#/outside')}>
          Back to the campus
        </button>
      </div>
    );
  }

  if (!room.built) {
    // The room is designed and in the plan; its pictures are not rendered
    // yet. Saying so is better than a black cube with nothing in it.
    return (
      <div className="page">
        <h2>{room.name}</h2>
        <p className="muted">{room.about}</p>
        <p className="warn">
          This room is still being built &mdash; its pictures have not been rendered yet.
        </p>
        <button type="button" className="btn" onClick={() => go('#/outside')}>
          Back to the campus
        </button>
      </div>
    );
  }

  const enter = (spotId: string) => {
    setGoing(spotId);
    const s = room.spots.find((x) => x.id === spotId);
    // Half a second of the view turning to face it, then through.
    window.setTimeout(() => go(s ? s.to : '#/outside'), 560);
  };

  const siblings = wingOf(room.id);

  return (
    <Hall360
      base={`${import.meta.env.BASE_URL}wings/`}
      className="hall-room"
      stem={room.stem}
      yaw0={room.yaw0}
      // A shade below the horizon. These rooms are ten metres to the
      // ceiling and the light fitting in the middle of it is the brightest
      // thing in the render, so looking level or above puts the ceiling in
      // half the screen and the benches - which is what the room is for -
      // down in the last quarter.
      pitch0={-5}
      spots={spots}
      onPick={enter}
      look={look}
    >
      <div className="hall-foot">
        <p className="muted small">
          <strong>{room.name}</strong> &mdash; {room.about} Drag to look around.
        </p>
        <div className="row">
          {siblings
            .filter((r) => r.id !== room.id)
            .map((r) => (
              <button key={r.id} type="button" className="btn" onClick={() => go(`#/room/${r.id}`)}>
                {r.name}
              </button>
            ))}
          <button type="button" className="btn" onClick={() => go('#/outside')}>
            Back outside
          </button>
        </div>
      </div>
    </Hall360>
  );
}

/** Every room, for the test that walks them all. */
export const ROOM_IDS = LAB_ROOMS.map((r) => r.id);
