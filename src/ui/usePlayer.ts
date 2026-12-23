/** Subscribes a screen to the one player. */
import { useSyncExternalStore } from 'react';
import { player, type PlayerState } from '../audio/player';

export function usePlayer(): PlayerState {
  // The version, not the state object, is what is subscribed to: the player
  // hands back the same object until something changes, which is what lets
  // React skip the re-render.
  useSyncExternalStore(player.subscribe, player.getVersion, player.getVersion);
  return player.get();
}
