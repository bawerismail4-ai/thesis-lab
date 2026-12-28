/**
 * The two pictures that hang in the entrance hall.
 *
 * These are the only thing this app stores without encrypting it, and the
 * reason is structural rather than lazy: the hall IS the sign-in screen, so
 * a picture hanging in it has to be drawn before anybody has typed a
 * passcode - and a key that exists before the passcode is not a key at all.
 * They never leave the device, they are not in a backup, and they are not in
 * the repository: this site is published on the open web, so a face rendered
 * into the hall would be a permanent public address carrying it, and one of
 * the two faces is not ours to publish.
 *
 * What is stored is a copy scaled to the size of the frame it hangs in, not
 * the original off the camera: a frame is 4.6 m wide across a 20 m hall,
 * which is about 600 px on the largest screen anybody will use.
 */
import type { ThesisDB, PortraitRow } from './db';

export type Frame = 'researcher' | 'supervisor';
export const FRAMES: Frame[] = ['researcher', 'supervisor'];

/** The longest edge kept, in pixels. */
const FIT = 900;

/** What the frame's opening is, so a picture can be cut to it. */
const ASPECT = 4.6 / 6.1;

export function isFrame(id: string): id is Frame {
  return id === 'researcher' || id === 'supervisor';
}

/**
 * Scale a chosen picture down and cut it to the shape of the frame.
 *
 * Cut, not squashed: a face stretched to fit a frame is worse than a face
 * with its shoulders cropped. The middle is kept, and the crop is taken a
 * little above centre, which is where a head is in almost every photograph.
 */
export async function fitToFrame(file: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  try {
    const want = bitmap.width / bitmap.height > ASPECT;
    const sw = want ? bitmap.height * ASPECT : bitmap.width;
    const sh = want ? bitmap.height : bitmap.width / ASPECT;
    const sx = (bitmap.width - sw) / 2;
    const sy = Math.max(0, (bitmap.height - sh) * 0.38);

    const scale = Math.min(1, FIT / sh);
    const w = Math.round(sw * scale);
    const h = Math.round(sh * scale);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('This browser cannot resize a picture.');
    ctx.drawImage(bitmap, sx, sy, sw, sh, 0, 0, w, h);
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('The picture could not be saved.'))),
        'image/webp',
        0.9,
      );
    });
  } finally {
    bitmap.close();
  }
}

export async function hang(db: ThesisDB, id: Frame, file: Blob, name: string): Promise<void> {
  const image = await fitToFrame(file);
  const row: PortraitRow = { id, image, name, addedAt: Date.now() };
  await db.portraits.put(row);
}

export async function takeDown(db: ThesisDB, id: Frame): Promise<void> {
  await db.portraits.delete(id);
}

export async function hanging(db: ThesisDB): Promise<Record<string, PortraitRow>> {
  const rows = await db.portraits.toArray();
  return Object.fromEntries(rows.map((r: PortraitRow) => [r.id, r]));
}

/**
 * Object URLs for whatever is hanging, ready to put in an <img>.
 *
 * The caller must revoke them when it is finished; every screen that uses
 * this does so when it goes away, or a long session leaks a picture at a
 * time.
 */
export async function hangingUrls(db: ThesisDB): Promise<Partial<Record<Frame, string>>> {
  const rows = await hanging(db);
  const out: Partial<Record<Frame, string>> = {};
  for (const f of FRAMES) {
    const r = rows[f];
    if (r) out[f] = URL.createObjectURL(r.image);
  }
  return out;
}
