// The banner across the top of a chapter's screen: the room it happens in.

import type { Hero } from '../core/hero';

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
        <p className="small hero-wing">{hero.wing}</p>
        <h1>{title}</h1>
      </div>
      <a className="hero-in" href={`#/room/${hero.room}`}>
        Stand in the room
      </a>
    </header>
  );
}
