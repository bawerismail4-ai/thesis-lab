import { useState } from 'react';
import { Hall360, type HallSpot } from '../ui/Hall360';
import { usePictures } from '../ui/usePortraits';
import { go } from '../ui/router';
import { usePrefs } from '../ui/store';
import { homeLinks } from '../core/home';
import { HALL_DOORS as DOORS } from '../lab/hall';

/**
 * The entrance hall, once you are in.
 *
 * You sign in at this hall and you arrive in it, so for a moment after
 * unlocking you are standing in the room rather than looking at a menu. The
 * two doors are the way on: yours into the work, your supervisor's into the
 * weekly forms. Nothing here reads the notebook, so it costs nothing to show.
 */

export default function HallPage() {
  const { prefs } = usePrefs();
  const homes = homeLinks(prefs.home);
  const [going, setGoing] = useState<string | null>(null);

  const enter = (id: string) => {
    setGoing(id);
    // Half a second of the view turning to the door, then through it.
    window.setTimeout(() => {
      if (id === 'supervisor') go('#/supervision');
      else go(homes.outside);
    }, 560);
  };

  const pictures = usePictures();
  const spots: HallSpot[] = going
    ? []
    : [
        { id: 'researcher', ...DOORS.researcher, label: 'Into the lab' },
        { id: 'supervisor', ...DOORS.supervisor, label: 'Supervision' },
      ];

  return (
    <Hall360
      base={`${import.meta.env.BASE_URL}hall/`}
      // Looking a little up: the name over each door is eleven metres up a
      // twenty-four metre wall, and level with the floor it sits right on
      // the top edge of the picture.
      pitch0={17}
      spots={spots}
      pictures={pictures}
      onPick={enter}
      look={going ? DOORS[going as keyof typeof DOORS] : null}
    >
      <div className="hall-foot">
        <p className="muted small">
          You are in the entrance. Drag to look around, then choose a door.
        </p>
        <button type="button" className="btn" onClick={() => go(homes.outside)}>
          Straight to the campus
        </button>
      </div>
    </Hall360>
  );
}
