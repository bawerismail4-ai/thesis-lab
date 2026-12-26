// Which screen the app opens on, and where the other one is.
//
// "#/" is always the home screen, whichever was chosen, so every "up a level"
// and every link that means "home" keeps working. The one that was not chosen
// has an address of its own.
import type { Prefs } from './prefs';

export function isLabRoute(path: string[], home: Prefs['home']): boolean {
  return path[0] === 'lab' || (path.length === 0 && home === 'lab');
}

export function homeLinks(home: Prefs['home']): { lab: string; dashboard: string } {
  return home === 'lab' ? { lab: '#/', dashboard: '#/dashboard' } : { lab: '#/lab', dashboard: '#/' };
}
