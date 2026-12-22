// Turning a figure's SVG into a PNG, in the browser.
//
// Everything mathematical is in figures.ts, where it can be tested without a
// browser. This file is the small part that needs one, and it does nothing a
// test could meaningfully check beyond "it produced a PNG".
//
// It stays offline: the SVG is handed to the image decoder as a data URL, not
// fetched, so nothing leaves the device and nothing is loaded from a network.

/** Dots per inch a thesis printer expects. 300 is the usual requirement. */
export const THESIS_DPI = 300;
/** A figure is laid out at 96 CSS pixels to the inch. */
const CSS_DPI = 96;

export function scaleForDpi(dpi = THESIS_DPI): number {
  return dpi / CSS_DPI;
}

/**
 * Render SVG markup to a PNG blob at the given scale.
 *
 * A scale of 3.125 takes the 520-pixel figure to 1625 pixels, which is about
 * 5.4 inches wide at 300 dots per inch: a single-column thesis figure.
 */
export async function svgToPng(svg: string, scale = scaleForDpi()): Promise<Blob> {
  const width = Number(/width="(\d+(?:\.\d+)?)"/.exec(svg)?.[1] ?? 520);
  const height = Number(/height="(\d+(?:\.\d+)?)"/.exec(svg)?.[1] ?? 360);
  // encodeURIComponent, not btoa: the SVG holds characters outside Latin-1
  // (the degree sign, the plus-minus sign, times) and btoa throws on those.
  const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('The figure could not be drawn.'));
    img.src = url;
  });
  const w = Math.round(width * scale);
  const h = Math.round(height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('This browser would not give the app a canvas to draw on.');
  // White, not transparent: a transparent figure pasted into Word on a dark
  // theme comes out as white text on white paper.
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('This browser would not turn the figure into a picture.');
  return blob;
}

/** The pixel size a figure will come out at, for showing before downloading. */
export function pngSize(svg: string, scale = scaleForDpi()): { w: number; h: number; inches: number } {
  const width = Number(/width="(\d+(?:\.\d+)?)"/.exec(svg)?.[1] ?? 520);
  const height = Number(/height="(\d+(?:\.\d+)?)"/.exec(svg)?.[1] ?? 360);
  return {
    w: Math.round(width * scale),
    h: Math.round(height * scale),
    inches: Number(((width * scale) / THESIS_DPI).toFixed(2)),
  };
}
