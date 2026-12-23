/**
 * The music control that is on every screen.
 *
 * One button in the top bar. It appears only once something is playing, or
 * once you have been to the Music screen at least once in this session -
 * because a music button on the top bar of a laboratory notebook, on the
 * first morning, before anybody has asked for music, is clutter.
 */

import { player } from '../audio/player';
import { usePlayer } from './usePlayer';
import { Glyph } from './Glyph';

export function MusicButton() {
  const state = usePlayer();
  if (!state.playing) return null;
  const what = `${state.playing.name}${state.playing.by ? ` \u2014 ${state.playing.by}` : ''}`;
  return (
    <button
      className="ghost icon-btn playing-btn"
      aria-label={`Stop the music (${what})`}
      title={`Playing: ${what}. Press to stop.`}
      onClick={() => player.stop()}
    >
      <Glyph name="music" />
    </button>
  );
}
