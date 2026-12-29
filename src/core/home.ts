// Which screen the app opens on, and where the others are.
//
// "#/" is always the home screen, whichever was chosen, so every "up a level"
// and every link that means "home" keeps working. The two that were not
// chosen have addresses of their own.
//
// The campus outside is the front door. You arrive at the molecule, you see
// the whole of the work laid out as the thing it is about, and you walk in -
// which is what a laboratory is like, and what was asked for. The dashboard
// is still a tap away for anyone who would rather start at a list.
import type { Prefs } from './prefs';

export function isOutsideRoute(path: string[], home: Prefs['home']): boolean {
  return path[0] === 'outside' || (path.length === 0 && home === 'outside');
}

export function homeLinks(home: Prefs['home']): { outside: string; dashboard: string } {
  return {
    outside: home === 'outside' ? '#/' : '#/outside',
    dashboard: home === 'dashboard' ? '#/' : '#/dashboard',
  };
}
