// Your references, standing on the shelves of the library floor.
//
// The shelves themselves are part of the rendered picture and are left empty:
// the books are built here, from the Library section of your own notebook, and
// are put on those shelves in order, A to Z. Touching one opens that
// reference. Nothing is invented - a shelf with nothing on it means there is
// nothing in the Library yet.
//
// The whole wall is ONE mesh with one picture on it, because a phone cannot
// draw three hundred separate little boxes thirty times a second. The picture
// is a sheet of spines drawn with a canvas; the mesh carries each book's
// corner of that sheet.

import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Group,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  SRGBColorSpace,
  Texture,
  Vector3,
} from 'three';

export interface BookRef {
  id: string;
  title: string;
  /** Shown under the title when the book is looked at. */
  author?: string;
}

/** The shelves on the first floor, measured from the 3D model. */
const SHELF = {
  /** The bays, left to right: the inside edges of each. */
  bays: [
    [-5.1, -2.71],
    [-2.49, -0.11],
    [0.11, 2.49],
    [2.71, 5.1],
  ],
  /** The floor of each row, lowest first. */
  rows: [0.27, 0.745, 1.22, 1.695, 2.17, 2.645],
  /**
   * Where the front of a book stands, and how deep it is. The shelf is part
   * of the picture, whose depth is measured coarsely, so the books stand at
   * the very front of the shelf, clear of it, where they can be seen and
   * touched.
   */
  front: 11.44,
  deep: 0.18,
  high: 0.3,
};
const SPINE_PX = 42;
const SHEET = 2048;

const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return Math.abs(h);
};

const COLOURS = ['#2b1a16', '#1d2a3a', '#132520', '#32221c', '#201d33', '#3a2418', '#14222c', '#2c1c28'];

export interface Shelf {
  group: Group;
  /** Which book a ray from the eye hits, if any. */
  hit(from: Vector3, way: Vector3): BookRef | null;
  dispose(): void;
}

/** Sorted the way a person reads a shelf: by title, ignoring "The" and the case. */
export function shelfOrder(books: BookRef[]): BookRef[] {
  const key = (b: BookRef) => b.title.replace(/^(the|a|an)\s+/i, '').toLocaleLowerCase();
  return [...books].sort((a, b) => key(a).localeCompare(key(b)) || a.id.localeCompare(b.id));
}

/**
 * Build the wall. Books go left to right along the top row first, then down,
 * which is how a reference shelf is read.
 */
export function makeShelf(all: BookRef[]): Shelf | null {
  const books = shelfOrder(all);
  if (!books.length) return null;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SHEET;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0b0a09';
  ctx.fillRect(0, 0, SHEET, SHEET);

  const placed: { book: BookRef; x0: number; x1: number; z0: number; z1: number; cell: number }[] = [];
  const perRow = Math.floor(SHEET / SPINE_PX);
  let cell = 0;
  // A full library fills the wall from the top left, the way a shelf is read.
  // A few references would be lost up in that corner, so while they still fit
  // in one bay they stand in the middle of the wall, at eye height.
  const few = books.length * 0.05 < SHELF.bays[0][1] - SHELF.bays[0][0];
  let row = few ? 3 : SHELF.rows.length - 1;
  let bay = few ? 2 : 0;
  let x = SHELF.bays[bay][0];
  for (const book of books) {
    if (cell >= perRow * perRow) break;
    const wide = 0.022 + ((hash(book.id) % 100) / 100) * 0.023;
    if (x + wide > SHELF.bays[bay][1]) {
      bay++;
      if (bay >= SHELF.bays.length) {
        bay = 0;
        row--;
        if (row < 0) break;
      }
      x = SHELF.bays[bay][0];
    }
    const z = SHELF.rows[row];
    placed.push({ book, x0: x, x1: x + wide, z0: z, z1: z + SHELF.high, cell });
    // The spine, drawn upright in its own cell of the sheet.
    const cx = (cell % perRow) * SPINE_PX;
    const cy = Math.floor(cell / perRow) * SPINE_PX;
    ctx.save();
    ctx.beginPath();
    ctx.rect(cx, cy, SPINE_PX, SPINE_PX);
    ctx.clip();
    ctx.fillStyle = COLOURS[hash(book.id + 'c') % COLOURS.length];
    ctx.fillRect(cx, cy, SPINE_PX, SPINE_PX);
    ctx.fillStyle = 'rgba(255,255,255,.07)';
    ctx.fillRect(cx, cy, 2, SPINE_PX);
    ctx.translate(cx + SPINE_PX * 0.72, cy + SPINE_PX - 3);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#e8cf9c';
    ctx.font = '600 13px Jost, system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(book.title.slice(0, 44), 0, 0, SPINE_PX * 3.4);
    ctx.restore();
    x += wide + 0.004;
    cell++;
  }

  // Four sides of each book: the spine carries the title, the rest is plain.
  const n = placed.length;
  const position = new Float32Array(n * 4 * 4 * 3);
  const uv = new Float32Array(n * 4 * 4 * 2);
  const index: number[] = [];
  let v = 0;
  const cellUV = (c: number) => {
    const u0 = ((c % perRow) * SPINE_PX + 1) / SHEET;
    const v0 = (Math.floor(c / perRow) * SPINE_PX + 1) / SHEET;
    const w = (SPINE_PX - 2) / SHEET;
    return [u0, 1 - v0 - w, u0 + w, 1 - v0];
  };
  const quad = (p: number[][], c: number, side: boolean) => {
    const [u0, v0, u1, v1] = cellUV(c);
    // The sides and top take a sliver of the spine, so they are the same
    // leather without needing a picture of their own.
    const su = side ? [u0, u0 + (u1 - u0) * 0.12] : [u0, u1];
    const corners = [
      [su[0], v0],
      [su[1], v0],
      [su[1], v1],
      [su[0], v1],
    ];
    for (let i = 0; i < 4; i++) {
      position.set(p[i], v * 3 + i * 3);
      uv.set(corners[i], v * 2 + i * 2);
    }
    index.push(v, v + 1, v + 2, v, v + 2, v + 3);
    v += 4;
  };
  const y0 = SHELF.front;
  const y1 = SHELF.front + SHELF.deep;
  for (const b of placed) {
    // Three-dimensional, but only the faces a reader can see are made.
    quad(
      [
        [b.x0, b.z0, -y0],
        [b.x1, b.z0, -y0],
        [b.x1, b.z1, -y0],
        [b.x0, b.z1, -y0],
      ],
      b.cell,
      false,
    );
    quad(
      [
        [b.x1, b.z0, -y0],
        [b.x1, b.z0, -y1],
        [b.x1, b.z1, -y1],
        [b.x1, b.z1, -y0],
      ],
      b.cell,
      true,
    );
    quad(
      [
        [b.x0, b.z0, -y1],
        [b.x0, b.z0, -y0],
        [b.x0, b.z1, -y0],
        [b.x0, b.z1, -y1],
      ],
      b.cell,
      true,
    );
    quad(
      [
        [b.x0, b.z1, -y0],
        [b.x1, b.z1, -y0],
        [b.x1, b.z1, -y1],
        [b.x0, b.z1, -y1],
      ],
      b.cell,
      true,
    );
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setAttribute('uv', new BufferAttribute(uv, 2));
  geometry.setIndex(index);
  const texture = new Texture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.generateMipmaps = false;
  texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  // The room is a picture whose depth is measured coarsely, and at the edge
  // of a shelf board that measurement stretches across the empty shelf, which
  // would hide the books standing in it. They are drawn over the picture
  // instead, and only from the places the shelves can be seen from.
  const material = new MeshBasicMaterial({ map: texture, side: DoubleSide, depthTest: false, depthWrite: false });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  const group = new Group();
  group.add(mesh);

  return {
    group,
    hit(from: Vector3, way: Vector3) {
      let best: { far: number; book: BookRef } | null = null;
      for (const b of placed) {
        const far = slab(from, way, b.x0, b.z0, -y1, b.x1, b.z1, -y0);
        if (far !== null && (!best || far < best.far)) best = { far, book: b.book };
      }
      return best?.book ?? null;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      texture.dispose();
    },
  };
}

/** Where a ray enters a box, or null. Everything in the screen's directions. */
function slab(
  from: Vector3,
  way: Vector3,
  x0: number,
  y0: number,
  z0: number,
  x1: number,
  y1: number,
  z1: number,
): number | null {
  let near = 0;
  let far = Infinity;
  const low = [x0, y0, z0];
  const high = [x1, y1, z1];
  const o = [from.x, from.y, from.z];
  const d = [way.x, way.y, way.z];
  for (let i = 0; i < 3; i++) {
    if (Math.abs(d[i]) < 1e-9) {
      if (o[i] < low[i] || o[i] > high[i]) return null;
      continue;
    }
    let a = (low[i] - o[i]) / d[i];
    let b = (high[i] - o[i]) / d[i];
    if (a > b) [a, b] = [b, a];
    near = Math.max(near, a);
    far = Math.min(far, b);
    if (near > far) return null;
  }
  return near;
}
