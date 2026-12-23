/**
 * Your own music: what the app keeps about it, and what it refuses to keep.
 *
 * WHY THERE ARE NO SONGS IN THIS APP
 *
 * Because they would not be mine to give. A recording of a song belongs to
 * the people who made it, and this app is published openly - putting other
 * people's recordings in it would be handing out copies of their work. So
 * the app ships ten pieces it generates itself, note by note, and for
 * everything else it is a library you fill from your own device with music
 * you already have.
 *
 * WHAT IT KEEPS
 *
 * The file, encrypted with the same key as your results, and four things
 * about it: a title, a singer, a language and a kind. Those four are what
 * the lists and playlists are built from, and they are encrypted too - a
 * person who takes this phone learns no more about what you listen to than
 * about what you measured.
 *
 * WHAT IT WILL NOT DO
 *
 * It will not look anything up. No cover art, no artist biography, no
 * "listening to" anything. Those all mean a request to somebody else's
 * server carrying what you are playing and, with it, that you are at your
 * desk at two in the morning. The rule this whole app is built on does not
 * get an exception for being a nice feature.
 */

export const LANGUAGES = ['Kurdish', 'Arabic', 'Persian', 'Turkish', 'English', 'Other'] as const;
export type Language = (typeof LANGUAGES)[number];

export const CATEGORIES = [
  'Instrumental',
  'Classical',
  'Folk',
  'Modern',
  'Quiet',
  'Other',
] as const;
export type Category = (typeof CATEGORIES)[number];

/** What is kept about one piece of music, all of it encrypted. */
export interface TrackMeta {
  title: string;
  singer: string;
  language: Language;
  category: Category;
  /** The file's own type, so the browser knows how to play it back. */
  mime: string;
}

export interface Track extends TrackMeta {
  id: string;
  addedAt: number;
  size: number;
}

/** The file types a browser can be relied on to play. */
export const AUDIO_TYPES = '.mp3,.m4a,.aac,.ogg,.oga,.opus,.wav,.flac,.weba,.webm';

/**
 * Whether this looks like audio at all. Checked on the name as well as the
 * type, because a file copied off a computer often arrives with no type at
 * all and refusing it would be unhelpful and wrong.
 */
export function looksLikeAudio(name: string, type: string): boolean {
  if (type.startsWith('audio/')) return true;
  const ext = name.toLowerCase().replace(/^.*\./, '');
  return ['mp3', 'm4a', 'aac', 'ogg', 'oga', 'opus', 'wav', 'flac', 'weba', 'webm'].includes(ext);
}

/**
 * A title out of a file name, for when you add twenty at once and do not
 * want to type twenty titles.
 *
 * File names from a music collection are mostly one of two shapes:
 * "04 - Singer - Title.mp3" or "Singer - Title.mp3". Taking the last part
 * after a dash gets the title right in both, and the part before it is a
 * fair guess at the singer. A track number on the front is dropped. None of
 * this is clever and all of it is editable - it is a starting point, not a
 * claim to have understood the file.
 */
export function guessFromName(name: string): { title: string; singer: string } {
  const base = name
    .replace(/\.[a-z0-9]{1,5}$/i, '')
    .replace(/_/g, ' ')
    .trim();
  const parts = base
    .split(/\s[-\u2013]\s|\s-\s/)
    .map((x) => x.trim())
    .filter(Boolean);
  if (parts.length >= 2) {
    const title = parts[parts.length - 1];
    let singer = parts[parts.length - 2];
    // "04" in front of the singer is a track number, not a name.
    singer = singer.replace(/^\d{1,3}[.\s]*/, '').trim();
    return { title, singer };
  }
  return { title: base.replace(/^\d{1,3}[.\s]+/, '').trim() || name, singer: '' };
}

export interface Group {
  key: string;
  tracks: Track[];
}

/** The library split up the way the screen shows it. */
export function groupBy(tracks: Track[], by: 'language' | 'category' | 'singer'): Group[] {
  const map = new Map<string, Track[]>();
  for (const t of tracks) {
    const raw = by === 'singer' ? t.singer.trim() : t[by];
    const key = raw || (by === 'singer' ? 'Unknown singer' : 'Other');
    const list = map.get(key);
    if (list) list.push(t);
    else map.set(key, [t]);
  }
  return [...map.entries()]
    .map(([key, list]) => ({ key, tracks: sortTracks(list) }))
    .sort((a, b) => {
      // The biggest group first, then alphabetically, so a library of three
      // hundred songs opens on the thing you actually listen to.
      if (b.tracks.length !== a.tracks.length) return b.tracks.length - a.tracks.length;
      return a.key.localeCompare(b.key);
    });
}

export function sortTracks(tracks: Track[]): Track[] {
  return [...tracks].sort(
    (a, b) => a.singer.localeCompare(b.singer) || a.title.localeCompare(b.title),
  );
}

/** What plays next, in order or at random, wrapping round at the end. */
export function nextInList<T extends { id: string }>(
  list: T[],
  currentId: string | null,
  shuffle: boolean,
  roll: () => number = Math.random,
): T | null {
  if (list.length === 0) return null;
  if (list.length === 1) return list[0];
  if (shuffle) {
    // Pick from everything except what is playing, so "next" never means
    // "the same song again", which looks broken however random it is.
    const others = list.filter((t) => t.id !== currentId);
    return others[Math.min(others.length - 1, Math.floor(roll() * others.length))];
  }
  const at = list.findIndex((t) => t.id === currentId);
  if (at < 0) return list[0];
  return list[(at + 1) % list.length];
}

/** A size in words. */
export function sizeText(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
