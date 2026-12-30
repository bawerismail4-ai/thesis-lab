// The banner across the top of a chapter's screen: the room it happens in.

import type { Hero } from '../core/hero';
import { MoleculeMark } from './MoleculeMark';

export function WingHero({ hero, title }: { hero: Hero; title: string }) {
  const src = `${import.meta.env.BASE_URL}wings/${hero.stem}-f.webp`;
  return (
    <header className="hero">
      <img
        className="hero-shot"
        src={src}
        alt=""
        // Fetched only when this screen is opened, and kept afterwards. It is
        // deliberately not part of the install: twelve of these would be
        // several megabytes nobody asked for on a first run.
        loading="lazy"
        decoding="async"
        draggable={false}
      />
      <div className="hero-ink">
        {/* Some routes carry no title of their own, and an empty heading
            left the head with nothing but the small wing label on it. The
            wing is the honest fallback: it is the name of the place this
            screen is, which is what the title would have said. */}
        {title ? <p className="small hero-wing">{hero.wing}</p> : null}
        <h1>{title || hero.wing}</h1>
      </div>
      <a className="hero-in" href={`#/room/${hero.room}`}>
        Stand in the room
      </a>
    </header>
  );
}

/**
 * The same opening for a screen that is not a room in the campus.
 *
 * Twelve of the app's screens stand in a room and have a render to show.
 * The rest - the backup screen, the calculators, the settings - do not, and
 * giving them a borrowed picture would say they happen somewhere they do
 * not. They get the shape without the photograph: the same full width, the
 * same large title, the same dark floor, so that moving between them and a
 * chapter feels like one app rather than two.
 */
export function PageHead({ title }: { title: string }) {
  return (
    <header className="page-head">
      {/* The molecule the thesis is about, flat and faint, behind the title.
          Only here: the twelve screens that open with a render of their own
          room do not need it and would only be cluttered by it. */}
      <MoleculeMark />
      <div className="hero-ink">
        <h1>{title}</h1>
      </div>
    </header>
  );
}
