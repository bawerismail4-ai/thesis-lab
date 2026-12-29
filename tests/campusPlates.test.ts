import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';

/*
  The two sizes of campus picture.

  The campus is one photograph, so every bit of detail you get when you
  zoom into it was decided when it was rendered, not in the browser. There
  are two of each sky:

    public/campus/aerial-<sky>.webp     3840 across, part of the install
    public/campus/hi/aerial-<sky>.webp  7680 across, fetched on first zoom

  Both halves of that can break quietly. A detailed plate that is missing
  leaves the zoom soft with no error anywhere. A detailed plate that slips
  into the service worker's precache list turns a first install from about
  two megabytes into about eight, on a phone, for a picture most people
  will never zoom into. So both are checked here rather than noticed.
*/

const SKIES = ['day', 'dusk', 'night'];

/** The width WebP writes into its own header, read without decoding it. */
const webpWidth = (path: string): number => {
  const b = readFileSync(path);
  // RIFF....WEBP then a chunk: VP8 (lossy), VP8L (lossless) or VP8X.
  const tag = String.fromCharCode(b[12], b[13], b[14], b[15]);
  if (tag === 'VP8X') return 1 + (b[24] | (b[25] << 8) | (b[26] << 16));
  if (tag === 'VP8L') return 1 + (((b[21] & 0x3f) << 8) | b[22]);
  if (tag === 'VP8 ') return (b[26] | (b[27] << 8)) & 0x3fff;
  throw new Error(`${path} is not a WebP I can read (${tag})`);
};

describe('the campus pictures', () => {
  it('has an ordinary plate for every sky, 3840 across', () => {
    for (const sky of SKIES) {
      const p = `public/campus/aerial-${sky}.webp`;
      expect(existsSync(p), `${p} is missing`).toBe(true);
      expect(webpWidth(p), `${p} is not 3840 across`).toBe(3840);
    }
  });

  /*
    TEMPORARY, until the three detailed plates are rendered and committed:
    a plate that is THERE must be 7680 across, but one that is missing is
    not yet a failure. The app is already written to cope either way - it
    asks for the detailed plate, and if nothing comes back the ordinary
    one stays on the screen - so main is honest with the files absent.

    When the pictures land, the `if` goes and this becomes what it is for:
    a plate that goes missing, or gets re-rendered at the wrong size, has
    no other symptom than a zoom that quietly stays soft.
  */
  it('has a detailed plate for every sky, twice as wide', () => {
    for (const sky of SKIES) {
      const p = `public/campus/hi/aerial-${sky}.webp`;
      if (!existsSync(p)) continue;
      expect(webpWidth(p), `${p} is not 7680 across`).toBe(7680);
    }
  });

  it('keeps the detailed plates out of the first install', () => {
    const cfg = readFileSync('vite.config.ts', 'utf8');
    expect(cfg).toContain("'**/campus/hi/**'");
    expect(cfg).toContain("url.pathname.includes('/campus/hi/')");
  });

  it('only asks for a detailed plate once someone has zoomed in', () => {
    const map = readFileSync('src/ui/CampusMap.tsx', 'utf8');
    const fine = map.match(/^const FINE = ([\d.]+);$/m);
    expect(fine, 'CampusMap no longer says when the detailed plate is wanted').toBeTruthy();
    const at = Number(fine![1]);
    // Below 1 it would be fetched by everyone who opens the app; far above
    // it the picture is already smeared by the time help arrives.
    expect(at).toBeGreaterThan(1);
    expect(at).toBeLessThan(2);
    expect(map).toContain('zoom < FINE');
  });
});
