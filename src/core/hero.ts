// The picture at the top of a chapter's screen.
//
// Each of the big screens is the inside of a room that exists in the campus,
// and the room has already been rendered - six walls of it. Putting its front
// wall across the top of the screen costs nothing new to build, and it does
// the thing the whole campus was for: it tells you where you are before you
// have read a word.
//
// It is one picture, fetched only when you open that screen and kept by the
// service worker afterwards, so it is not part of the install and does not
// slow the app's first run.

export interface Hero {
  /** public/wings/<stem>-f.webp */
  stem: string;
  /** The wing it belongs to, written above the title. */
  wing: string;
  /** The room, so the banner can offer to take you into it. */
  room: string;
}

/**
 * Which room stands behind which screen.
 *
 * Only screens that really are a place in the campus. A screen with no room
 * gets no picture rather than a borrowed one: a banner showing somewhere you
 * are not is worse than no banner.
 */
export const HEROES: Record<string, Hero> = {
  preformulation: { stem: 'preform-bench', wing: 'Preformulation', room: 'preform-bench' },
  qbd: { stem: 'qbd-table', wing: 'Quality by Design', room: 'qbd-table' },
  uv: { stem: 'uv-bench', wing: 'UV and calibration', room: 'uv-bench' },
  doe: { stem: 'doe-batching', wing: 'DoE', room: 'doe-batching' },
  analysis: { stem: 'analysis-desk', wing: 'Analysis', room: 'analysis-desk' },
  modelling: { stem: 'analysis-desk', wing: 'Analysis', room: 'analysis-desk' },
  characterisation: { stem: 'doe-evaluation', wing: 'DoE', room: 'doe-evaluation' },
  supervision: { stem: 'pavilion-supervision', wing: 'Succinate pavilion', room: 'pavilion-supervision' },
  supervisor: { stem: 'pavilion-supervision', wing: 'Succinate pavilion', room: 'pavilion-supervision' },
  library: { stem: 'pavilion-library', wing: 'Succinate pavilion', room: 'pavilion-library' },
  thesis: { stem: 'analysis-desk', wing: 'Analysis', room: 'analysis-desk' },
};

export function heroFor(route: string | undefined): Hero | null {
  if (!route) return null;
  return HEROES[route] ?? null;
}
