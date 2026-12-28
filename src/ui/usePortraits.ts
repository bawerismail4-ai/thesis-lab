/**
 * The two pictures hanging in the entrance hall, ready to draw.
 *
 * They are read straight from the device, without the vault, because the
 * hall is the sign-in screen: a picture in it has to be on the wall before
 * anybody has typed a passcode. Nothing else in this app is stored that
 * way, and the note on core/portraits.ts says why this one is.
 */
import { useEffect, useMemo, useState } from 'react';
import { vault } from './store';
import { hangingUrls, FRAMES, type Frame } from '../core/portraits';
import { HALL_FRAMES } from '../lab/hall';
import type { HallPicture } from './Hall360';

export function usePortraits(): { urls: Partial<Record<Frame, string>>; reload: () => void } {
  const [urls, setUrls] = useState<Partial<Record<Frame, string>>>({});
  const [n, setN] = useState(0);

  useEffect(() => {
    let dead = false;
    let mine: string[] = [];
    void hangingUrls(vault.db)
      .then((u) => {
        if (dead) {
          // The screen went away while the pictures were being read; the
          // URLs would never be revoked by anyone else.
          for (const v of Object.values(u)) URL.revokeObjectURL(v);
          return;
        }
        mine = Object.values(u);
        setUrls(u);
      })
      .catch(() => {
        // A device with no pictures hung, or storage that will not open:
        // the frames stay empty, which is what the hall was rendered as.
      });
    return () => {
      dead = true;
      for (const v of mine) URL.revokeObjectURL(v);
    };
  }, [n]);

  return { urls, reload: () => setN((v) => v + 1) };
}

/**
 * The hanging pictures as the hall viewer wants them.
 *
 * A frame with nothing in it is simply left out: the hall was rendered with
 * both frames empty and lit, so an empty one looks like an empty frame
 * rather than a hole.
 */
export function usePictures(): HallPicture[] {
  const { urls } = usePortraits();
  return useMemo(
    () =>
      FRAMES.filter((f) => urls[f]).map((f) => ({
        id: f,
        src: urls[f] as string,
        alt: f === 'researcher' ? 'The picture above your door' : "The picture above your supervisor's door",
        x: HALL_FRAMES[f].x,
        z: HALL_FRAMES[f].z,
      })),
    [urls],
  );
}
