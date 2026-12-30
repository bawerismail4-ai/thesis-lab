// Putting photographs of the same thing at different times beside each other,
// at the same magnification, with one scale bar.
//
// A photograph on its own says very little: a gel that looks twice the size
// may only have been held closer to the lens. So each picture is calibrated
// against something of a known size in the shot (a ruler, the vial, a slide
// graticule), and from then on every picture is drawn at the same number of
// pixels per millimetre. Then the sizes really can be compared, and the bar
// under them means the same thing in each.

import { formatDate, recordDate, recordTitle } from './records';
import { isScreening } from '../calc/preform';
import type { Rec } from './types';
import type { Vault } from './vault';

/** Kept on the record the photo belongs to, keyed by file id. */
export const SCALE_KEY = '_scales';

export type LengthUnit = 'mm' | 'cm' | 'µm';

export const UNIT_IN_MM: Record<LengthUnit, number> = { mm: 1, cm: 10, 'µm': 0.001 };

export interface Scale {
  /** The two points clicked, in the picture's own pixels. */
  ax: number;
  ay: number;
  bx: number;
  by: number;
  /** How far apart they really are. */
  length: number;
  unit: LengthUnit;
}

export type Scales = Record<string, Scale>;

export function savedScales(rec: Rec): Scales {
  const raw = (rec.data as Record<string, unknown>)[SCALE_KEY];
  return raw && typeof raw === 'object' ? ({ ...(raw as Scales) }) : {};
}

export interface PhotoItem {
  fileId: string;
  name: string;
  mime?: string;
  recordId: string;
  recordTitle: string;
  section: string;
  /** The date of the entry the photo sits in, when it has one. */
  date?: string;
  scale?: Scale;
}

const isPicture = (mime?: string, name?: string) =>
  (mime ?? '').startsWith('image/') || /\.(png|jpe?g|gif|webp)$/i.test(name ?? '');

/** Every photo in the app, oldest first, with whatever calibration it has. */
export function photoItems(v: Vault): PhotoItem[] {
  const out: PhotoItem[] = [];
  for (const rec of v.allUserRecords()) {
    const schema = v.schema(rec.col);
    if (!schema) continue;
    const scales = savedScales(rec);
    const take = (refs: unknown, extra?: string) => {
      if (!Array.isArray(refs)) return;
      for (const ref of refs as { fileId: string; name: string; mime?: string }[]) {
        if (!ref?.fileId || !isPicture(ref.mime, ref.name)) continue;
        out.push({
          fileId: ref.fileId,
          name: ref.name,
          mime: ref.mime,
          recordId: rec.id,
          recordTitle: extra ? `${recordTitle(rec, schema)} \u2014 ${extra}` : recordTitle(rec, schema),
          section: schema.name,
          date: recordDate(rec, schema),
          scale: scales[ref.fileId],
        });
      }
    };
    for (const field of schema.fields) {
      if (field.type === 'photos' || field.type === 'files') {
        take(rec.data[field.id]);
        continue;
      }
      // A screening table keeps a photograph on each row, so that the tube and
      // the grade given to it cannot drift apart. Those pictures belong in the
      // comparison sheet as much as any other, labelled with the row they came
      // from: "0.5 % w/v" means more on a contact sheet than a file name does.
      if (field.type === 'screening') {
        const v = rec.data[field.id];
        if (isScreening(v)) for (const row of v.rows) take(row.photos, row.label);
      }
    }
  }
  return out.sort((a, b) => (a.date ?? '').localeCompare(b.date ?? '') || a.name.localeCompare(b.name));
}

/** What to write under a picture when the student has not written anything. */
export function defaultLabel(item: PhotoItem): string {
  if (item.date) return formatDate(item.date);
  return item.recordTitle || item.name;
}

// ------------------------------------------------------------- calibration

/** Millimetres per pixel from two points clicked and the real distance between them. */
export function mmPerPixel(scale: Scale): number | null {
  const dx = scale.bx - scale.ax;
  const dy = scale.by - scale.ay;
  const pixels = Math.sqrt(dx * dx + dy * dy);
  const mm = scale.length * (UNIT_IN_MM[scale.unit] ?? 1);
  if (!Number.isFinite(pixels) || pixels < 1 || !Number.isFinite(mm) || mm <= 0) return null;
  return mm / pixels;
}

/** Says in plain words what one picture was calibrated against. */
export function scaleText(scale: Scale): string {
  const mmpp = mmPerPixel(scale);
  if (!mmpp) return 'not calibrated';
  return `${scale.length} ${scale.unit} across ${Math.round(
    Math.hypot(scale.bx - scale.ax, scale.by - scale.ay),
  )} pixels`;
}

/**
 * The scale bar for a photograph being looked at on screen, at whatever
 * magnification it is at right now.
 *
 * The calibration is in millimetres per pixel OF THE PICTURE. What a person
 * sees is the picture drawn smaller or larger than its own pixels, and then
 * zoomed. So the bar has to be worked back through both: how much the picture
 * was shrunk to fit the screen, and how far it has since been zoomed in.
 *
 * Getting this wrong in either direction would put a bar under a photograph
 * that says 10 mm when it is 3 mm, which is worse than no bar at all - so the
 * sum is kept here, next to the rest of the calibration, and tested.
 *
 *   natW   the picture's own width in pixels
 *   drawnW how wide it is drawn on screen before any zoom
 *   zoom   1 when fitted, 2 when twice as close, and so on
 */
export function barForView(
  scale: Scale,
  natW: number,
  drawnW: number,
  zoom: number,
  targetPx = 130,
): { px: number; mm: number; text: string } | null {
  const mmpp = mmPerPixel(scale);
  if (!mmpp || !(natW > 0) || !(drawnW > 0) || !(zoom > 0)) return null;
  const mmPerScreenPx = (mmpp * natW) / (drawnW * zoom);
  if (!Number.isFinite(mmPerScreenPx) || mmPerScreenPx <= 0) return null;
  const mm = niceBarLength(targetPx * mmPerScreenPx);
  const px = mm / mmPerScreenPx;
  if (!Number.isFinite(px) || px < 8 || px > 2000) return null;
  return { px, mm, text: formatLength(mm) };
}

const NICE = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000];

/** A round length for the bar: the largest nice number that is not too wide. */
export function niceBarLength(mm: number): number {
  let best = NICE[0];
  for (const n of NICE) if (n <= mm) best = n;
  return best;
}

/** 0.5 mm, 10 mm, 2 cm — whichever a person would write. */
export function formatLength(mm: number): string {
  if (mm < 1) return `${Number((mm * 1000).toPrecision(3))} µm`;
  if (mm >= 10) return `${Number((mm / 10).toPrecision(3))} cm`;
  return `${Number(mm.toPrecision(3))} mm`;
}

// ----------------------------------------------------------- the one image

export interface Shot {
  fileId: string;
  label: string;
  /** The picture's own size. */
  width: number;
  height: number;
  scale?: Scale;
}

export interface Placed extends Shot {
  x: number;
  y: number;
  /** Where it is drawn, in the finished picture. */
  drawWidth: number;
  drawHeight: number;
}

export interface Sheet {
  width: number;
  height: number;
  shots: Placed[];
  /** Only when every picture was calibrated: the bar to draw. */
  bar?: { mm: number; pixels: number; text: string };
  /** Said out loud under the pictures when they cannot be compared by size. */
  warning?: string;
}

export interface SheetOptions {
  /** How tall each picture may be in the finished image. */
  rowHeight?: number;
  gap?: number;
  padding?: number;
  /** Room under each picture for its label. */
  labelHeight?: number;
}

/**
 * Works out where each picture goes. When every one is calibrated they are
 * all drawn at the same millimetres per pixel, so a gel that really grew
 * looks bigger; when one is not, they are simply made the same height and
 * the sheet says so rather than pretending.
 */
export function layoutSheet(shots: Shot[], opts: SheetOptions = {}): Sheet {
  const rowHeight = opts.rowHeight ?? 900;
  const gap = opts.gap ?? 24;
  const padding = opts.padding ?? 24;
  const labelHeight = opts.labelHeight ?? 56;
  if (!shots.length) return { width: 0, height: 0, shots: [] };

  const perMm = shots.map((s) => (s.scale ? mmPerPixel(s.scale) : null));
  const allCalibrated = perMm.every((m) => m !== null && m > 0);

  let drawn: { width: number; height: number }[];
  let pixelsPerMm = 0;
  if (allCalibrated) {
    // Real height of each picture, in millimetres.
    const heightsMm = shots.map((s, i) => s.height * (perMm[i] as number));
    const tallest = Math.max(...heightsMm);
    pixelsPerMm = rowHeight / tallest;
    drawn = shots.map((s, i) => ({
      width: Math.max(1, Math.round(s.width * (perMm[i] as number) * pixelsPerMm)),
      height: Math.max(1, Math.round(heightsMm[i] * pixelsPerMm)),
    }));
  } else {
    drawn = shots.map((s) => ({
      width: Math.max(1, Math.round((s.width / s.height) * rowHeight)),
      height: rowHeight,
    }));
  }

  const placed: Placed[] = [];
  let x = padding;
  for (let i = 0; i < shots.length; i++) {
    placed.push({
      ...shots[i],
      x,
      y: padding + (rowHeight - drawn[i].height), // sit them on the same line
      drawWidth: drawn[i].width,
      drawHeight: drawn[i].height,
    });
    x += drawn[i].width + gap;
  }
  const width = x - gap + padding;
  const barRoom = allCalibrated ? 64 : 40;
  const height = padding + rowHeight + labelHeight + barRoom;

  const sheet: Sheet = { width, height, shots: placed };
  if (allCalibrated) {
    const mm = niceBarLength((width - 2 * padding) / 4 / pixelsPerMm);
    sheet.bar = { mm, pixels: Math.round(mm * pixelsPerMm), text: formatLength(mm) };
  } else {
    sheet.warning = 'Not to scale: at least one photo has not been calibrated, so the sizes cannot be compared.';
  }
  return sheet;
}

/** A file name for the finished comparison. */
export function sheetName(labels: string[], now = new Date()): string {
  const first = (labels[0] ?? '').replace(/[^\w\s-]+/g, '').trim().replace(/\s+/g, '-').slice(0, 30);
  return `comparison${first ? `-${first}` : ''}-${now.toISOString().slice(0, 10)}.png`;
}
