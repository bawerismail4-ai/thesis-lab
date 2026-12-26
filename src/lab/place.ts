// Where you were standing when you last left the building, so that Back
// returns you there. Kept in memory only, and apart from the 3D view itself so
// that locking the app can clear it without loading the 3D library.
import type { FloorId, SpotId } from './floors';

export interface Standing {
  floor: FloorId;
  spot: SpotId;
  yaw: number;
  pitch: number;
}

let standing: Standing | null = null;

export const lastPlace = () => standing;
export function rememberPlace(p: Standing) {
  standing = p;
}
export function forgetPlace() {
  standing = null;
}
