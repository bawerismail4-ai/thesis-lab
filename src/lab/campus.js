/* The campus: sumatriptan succinate, built.
 *
 * The plan is the structural formula. Every atom is a building, every bond a
 * link bridge or a path, and the succinate sits across water with no bridge,
 * because there is no bond. molecule.js holds the plan; this file raises it,
 * clads it, lands it in its grounds and lights it.
 *
 * Nothing is downloaded: every texture is drawn into a canvas when the view
 * opens, so the campus works with no signal at all, like the rest of the app.
 *
 * WHY THIS FILE IS JAVASCRIPT and not TypeScript, when everything else here
 * is TypeScript: it is nine hundred lines of working, visually checked 3D
 * code, ported from the standalone page it was designed in. Fighting nine
 * hundred lines of geometry through strict inference risks changing what it
 * draws, which is the one thing that matters about it. Its contract with the
 * app is typed instead, in campus.d.ts, and that contract is the only way in.
 */

/* Bawar's Lab - the exterior.
   The campus is the structural formula of sumatriptan succinate, built as a
   working pharmaceutical research site: curtain-wall laboratory volumes on a
   recessed ground floor, aluminium sun-shading, roof plant and fume-exhaust
   stacks, glazed link bridges, a glass-and-steel atrium dome.

   molecule.js holds the plan; this file raises it, clads it, lands it in its
   grounds and lights it. Nothing is loaded from anywhere: every texture is
   drawn into a canvas when the page opens.                                  */

/* Bawar's Lab - the exterior.
   The campus is the structural formula of sumatriptan succinate, built as a
   working pharmaceutical research site: curtain-wall laboratory volumes on a
   recessed ground floor, aluminium sun-shading, roof plant and fume-exhaust
   stacks, glazed link bridges, a glass-and-steel atrium dome.

   molecule.js holds the plan; this file raises it, clads it, lands it in its
   grounds and lights it. Nothing is loaded from anywhere: every texture is
   drawn into a canvas when the page opens.                                  */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ATOMS, BONDS, PARTS, BOND, FLOOR } from './molecule.js';

const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const rnd = (a, b) => a + Math.random() * (b - a);

/* ---------------------------------------------------------------- the site */
const px = Object.values(ATOMS).map((a) => a.p[0]);
const py = Object.values(ATOMS).map((a) => a.p[1]);
const CX = (Math.min(...px) + Math.max(...px)) / 2;
const CY = (Math.min(...py) + Math.max(...py)) / 2;
const at = (a) => new THREE.Vector3((a.p[0] - CX) * BOND, 0, -(a.p[1] - CY) * BOND);
const P = Object.fromEntries(Object.entries(ATOMS).map(([k, a]) => [k, at(a)]));
/* Laboratories are low and wide: deep floor plates, short stacks of them.
   The plan gives the relative heights; this flattens the whole set so the
   campus reads horizontally instead of as a row of towers. */
const top = (k) => (ATOMS[k].f * 0.72 + 1.1) * FLOOR;
const GF = 7.4;                       // a double-height, glazed ground floor

/* ------------------------------------------------------------- the palette */
/* A research campus is white composite panel, anodised aluminium and dark
   low-e glass. The three elements differ only in the metal, so the plan still
   reads as chemistry without anything looking painted on. */
const SKIN = {
  C: { panel: '#dde2e6', trim: '#9aa3ab', glass: '#4b717c', lit: '#eef6ff' },
  N: { panel: '#c6b49a', trim: '#9b8768', glass: '#4e6673', lit: '#ffeccc' },
  S: { panel: '#4c535b', trim: '#343a41', glass: '#33454f', lit: '#cfe4ff' },
};

/**
 * Build the campus into a canvas, and give back the handful of things the
 * screen around it needs. Everything else stays inside.
 */
export function mountCampus(canvas, labelBox, opts = {}) {
  const onPick = opts.onPick || (() => {});
  const blocks = [];
  /* --------------------------------------------------------------- the stage */
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.8, 7000);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.055;
  controls.minDistance = 70;
  controls.maxDistance = 1500;
  controls.maxPolarAngle = Math.PI / 2 - 0.035;
  controls.minPolarAngle = 0.1;
  controls.enablePan = false;
  controls.target.set(0, 22, 0);

  /* ------------------------------------------------------------- the cladding */
  /* One floor of curtain wall, four bays wide, drawn three ways: what it looks
     like, what is lit after dark, and - in two channels of one picture - how
     rough and how metallic each part of it is. Glass mirrors the sky; the
     spandrel panel between the floors does not. That difference is most of
     what makes a building read as glass rather than as painted stone. */
  function cladding(skin) {
    /* A laboratory floor is almost all glass. The old skin alternated a band of
       window with a band of panel, which is how a hotel is built; this one is a
       continuous glazed wall with only a slab reveal between the floors, so the
       building reads as a glass box with floors inside it. */
    const W = 512, H = 168, bays = 4, bw = W / bays;
    const REV = H * 0.11;                                  // the slab reveal
    const c = (w, h) => { const e = document.createElement('canvas'); e.width = w; e.height = h; return e; };
    const seed = (i) => ((i * 2654435761) % 1013) / 1013;

    const day = c(W, H), gd = day.getContext('2d');
    gd.fillStyle = '#10161c'; gd.fillRect(0, 0, W, H);
    for (let b = 0; b < bays; b++) {
      for (let s = 0; s < 3; s++) {                        // three lites a bay
        const x = b * bw + (s * bw) / 3 + 1.6, w = bw / 3 - 3.2;
        const v = seed(b * 3 + s);
        const g2 = gd.createLinearGradient(x, REV, x, H);
        g2.addColorStop(0, '#b4c9d4');                     // sky down the top
        g2.addColorStop(0.3, skin.glass);
        g2.addColorStop(0.72, skin.glass);
        g2.addColorStop(1, '#223440');                     // ground in the foot
        gd.fillStyle = g2; gd.fillRect(x, REV, w, H - REV);
        gd.fillStyle = `rgba(226,242,252,${0.02 + v * 0.11})`;   // each pane differs
        gd.fillRect(x, REV, w, H - REV);
        gd.fillStyle = 'rgba(255,255,255,.1)';             // the transom
        gd.fillRect(x, REV + (H - REV) * 0.42, w, 1.1);
      }
    }
    gd.fillStyle = skin.trim; gd.fillRect(0, 0, W, REV);   // the slab edge
    gd.fillStyle = '#00000030'; gd.fillRect(0, REV, W, 2.2);
    gd.fillStyle = '#ffffff22'; gd.fillRect(0, 0, W, 1.6);
    gd.fillStyle = '#b9c3ca';                              // mullions, in metal
    for (let b = 0; b < bays * 3; b++) gd.fillRect((b * W) / (bays * 3), REV, 2.4, H - REV);
    gd.fillStyle = '#00000055';
    for (let b = 0; b < bays * 3; b++) gd.fillRect((b * W) / (bays * 3) + 2.4, REV, 1, H - REV);

    const night = c(W, H), gn = night.getContext('2d');
    gn.fillStyle = '#000'; gn.fillRect(0, 0, W, H);
    for (let b = 0; b < bays; b++) {
      for (let s = 0; s < 3; s++) {
        const v = seed(b * 7 + s * 3 + 5);
        if (v < 0.18) continue;                            // a dark lab
        gn.fillStyle = skin.lit;
        gn.globalAlpha = 0.26 + v * 0.6;
        gn.fillRect(b * bw + (s * bw) / 3 + 3, REV + 3, bw / 3 - 6, H - REV - 7);
      }
    }
    gn.globalAlpha = 1;

    const surf = c(W, H), gs = surf.getContext('2d');
    gs.fillStyle = 'rgb(0,14,255)'; gs.fillRect(0, 0, W, H);      // glass: mirror
    gs.fillStyle = 'rgb(0,150,30)'; gs.fillRect(0, 0, W, REV);    // slab: matt
    gs.fillStyle = 'rgb(0,110,80)';
    for (let b = 0; b < bays * 3; b++) gs.fillRect((b * W) / (bays * 3), REV, 2.6, H - REV);

    const tex = (e, srgb) => {
      const t = new THREE.CanvasTexture(e);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 16;
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    return { map: tex(day, true), emis: tex(night, true), surf: tex(surf, false) };
  }
  const CLAD = Object.fromEntries(Object.entries(SKIN).map(([k, s]) => [k, cladding(s)]));

  const M = {
    panel: new THREE.MeshStandardMaterial({ color: 0xdfe3e7, roughness: 0.52, metalness: 0.12 }),
    metal: new THREE.MeshStandardMaterial({ color: 0xb3b8bd, roughness: 0.42, metalness: 0.62 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x7c838a, roughness: 0.46, metalness: 0.72 }),
    dark:  new THREE.MeshStandardMaterial({ color: 0x242931, roughness: 0.55, metalness: 0.55 }),
    deck:  new THREE.MeshStandardMaterial({ color: 0x5b5c58, roughness: 0.96, metalness: 0.02 }),
    conc:  new THREE.MeshStandardMaterial({ color: 0x93989d, roughness: 0.94, metalness: 0.02 }),
    pave:  new THREE.MeshStandardMaterial({ color: 0x9aa0a4, roughness: 0.96, metalness: 0.02 }),
    road:  new THREE.MeshStandardMaterial({ color: 0x33363c, roughness: 0.97, metalness: 0.03 }),
    line:  new THREE.MeshStandardMaterial({ color: 0xd9dcd6, roughness: 0.9 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x2b3c4c, roughness: 0.07, metalness: 0.9, envMapIntensity: 0.9 }),
    lamp:  new THREE.MeshStandardMaterial({ color: 0x1d2128, roughness: 0.5, metalness: 0.7,
                                            emissive: 0xffeccb, emissiveIntensity: 0 }),
    led:   new THREE.MeshStandardMaterial({ color: 0x2a2f36, roughness: 0.5,
                                            emissive: 0xbfe4ff, emissiveIntensity: 0 }),
  };
  /* Every volume gets its own copy, because the texture has to repeat as many
     times round it as the building has bays, and as many times up as floors. */
  function clad(e, bays, floors) {
    const t = CLAD[e];
    const m = new THREE.MeshStandardMaterial({
      map: t.map.clone(), emissiveMap: t.emis.clone(), emissive: 0xffffff, emissiveIntensity: 0,
      roughnessMap: t.surf.clone(), metalnessMap: t.surf.clone(),
      roughness: 1, metalness: 1, envMapIntensity: 0.92, flatShading: true,
    });
    for (const key of ['map', 'emissiveMap', 'roughnessMap', 'metalnessMap']) {
      m[key].repeat.set(bays, floors);
      m[key].needsUpdate = true;
    }
    return m;
  }
  for (const k of ['panel', 'metal', 'dark', 'deck', 'conc', 'led']) {
    M[k + 'F'] = M[k].clone();
    M[k + 'F'].flatShading = true;
  }
  const glowing = [M.lamp, M.led, M.ledF];      // things that come on after dark
  const litClad = [];
  const finSpots = [];        // every vertical louvre, placed then instanced once

  const site = new THREE.Group();
  scene.add(site);
  const shade = (o) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };

  /* A soft dark pool under each volume. Real contact shadows need another whole
     pass; this is a painted one, and at this scale nobody can tell. */
  const aoTex = (() => {
    const e = document.createElement('canvas'); e.width = e.height = 128;
    const g = e.getContext('2d');
    const r = g.createRadialGradient(64, 64, 10, 64, 64, 64);
    r.addColorStop(0, 'rgba(0,0,0,.46)'); r.addColorStop(0.55, 'rgba(0,0,0,.2)'); r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(e);
  })();
  const aoMat = new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false });

  /* ----------------------------------------------------------- one laboratory */
  function roofPlant(g, r, h, n) {
    /* Air handling and chillers in a row behind a louvred screen, and the thing
       that says laboratory from a mile off: fume-exhaust stacks, discharging
       clear of the roof so nothing is drawn back into the intakes. */
    const deck = new THREE.Group();
    const span = r * 1.15;
    for (let i = 0; i < n; i++) {
      const x = -span / 2 + (span / Math.max(1, n - 1)) * i;
      const w = span / n * 0.74, dp = r * 0.5, ht = 2.2 + (i % 2) * 0.7;
      const box = new THREE.Mesh(new THREE.BoxGeometry(w, ht, dp), M.deckF);
      box.position.set(x, h + ht / 2 + 0.4, -r * 0.2);
      deck.add(box);
      const louvre = new THREE.Mesh(new THREE.BoxGeometry(w * 0.85, ht * 0.55, 0.18), M.metalF);
      louvre.position.set(x, h + ht / 2 + 0.4, -r * 0.2 + dp / 2 + 0.1);
      deck.add(louvre);
    }
    const scr = r * 1.3;
    for (const [sx, sz, sw, sd] of [[0, -r * 0.55, scr, 0.3], [0, r * 0.18, scr, 0.3],
                                    [-scr / 2, -r * 0.19, 0.3, r * 0.73], [scr / 2, -r * 0.19, 0.3, r * 0.73]]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(sw, 2.9, sd), M.metalF);
      wall.position.set(sx, h + 1.75, sz);
      deck.add(wall);
    }
    const stacks = r > 10.8 ? 2 : r > 8 ? 1 : 0;
    for (let i = 0; i < stacks; i++) {
      const x = (i - (stacks - 1) / 2) * 3.2, ht = 7 + (i % 2) * 1.6;
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.58, ht, 14), M.steel);
      st.position.set(x, h + ht / 2 + 0.4, r * 0.42);
      deck.add(st);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.54, 0.8, 14), M.metal);
      cap.position.set(x, h + ht + 0.6, r * 0.42);
      deck.add(cap);
      const stay = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 2.4), M.steel);
      stay.position.set(x, h + ht * 0.7, r * 0.42 - 1.2);
      deck.add(stay);
    }
    const rail = new THREE.Mesh(new THREE.TorusGeometry(r * 0.95, 0.07, 5, 48), M.steel);
    rail.rotation.x = Math.PI / 2; rail.position.y = h + 1.5;
    deck.add(rail);
    g.add(deck);
  }

  function dome(a, h, g) {
    /* Oxygen: a glass-and-steel atrium dome on a panelled drum. */
    const R = a.r, dh = h * 0.34;
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(R, R, dh, 48), M.panel);
    drum.position.y = dh / 2; g.add(drum);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.02, R * 1.02, 0.5, 48), M.metal);
    band.position.y = dh; g.add(band);
    const sh = new THREE.Mesh(new THREE.SphereGeometry(R, 56, 28, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x4e6a7e, roughness: 0.05, metalness: 0.9,
                                       emissive: 0xbcd8ef, emissiveIntensity: 0 }));
    sh.scale.y = 0.86; sh.position.y = dh; g.add(sh);
    sh.material.userData.soft = true;
    litClad.push(sh.material);
    for (let i = 0; i < 14; i++) {                                  // meridian ribs
      const rib = new THREE.Mesh(new THREE.TorusGeometry(R * 1.004, 0.16, 5, 40, Math.PI), M.steel);
      rib.rotation.y = (i / 14) * Math.PI;
      rib.scale.y = 0.86; rib.position.y = dh;
      g.add(rib);
    }
    for (const f of [0.42, 0.72]) {                                 // latitude rings
      const y = Math.sin(f * Math.PI / 2), rr = Math.cos(f * Math.PI / 2);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(R * rr, 0.13, 5, 56), M.steel);
      ring.rotation.x = Math.PI / 2; ring.position.y = dh + y * R * 0.86;
      g.add(ring);
    }
    const ocu = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.1, R * 0.1, 0.8, 16), M.metal);
    ocu.position.y = dh + R * 0.86; g.add(ocu);
  }

  function tower(key) {
    const a = ATOMS[key], h = top(key), g = new THREE.Group();
    if (a.s === 0) { dome(a, h, g); }
    else {
      const sides = a.s;
      const per = 2 * a.r * Math.sin(Math.PI / sides) * sides;
      const apo = a.r * Math.cos(Math.PI / sides);
      const spin = sides === 4 ? Math.PI / 4 : 0;

      /* A double-height glazed base on slender columns, so the laboratory
         floors above sit clear of the ground and you can see under them. */
      const base = new THREE.Mesh(new THREE.CylinderGeometry(a.r * 0.88, a.r * 0.88, GF, sides), M.glass);
      base.position.y = GF / 2; base.rotation.y = spin; g.add(base);
      const sill = new THREE.Mesh(new THREE.CylinderGeometry(a.r * 1.02, a.r * 1.06, 0.45, sides), M.concF);
      sill.position.y = 0.22; sill.rotation.y = spin; g.add(sill);
      for (let i = 0; i < sides; i++) {
        const ang = spin + (i + 0.5) * Math.PI * 2 / sides;
        const apo0 = a.r * Math.cos(Math.PI / sides);
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, GF, 14), M.steel);
        col.position.set(Math.cos(ang) * (apo0 + 0.2), GF / 2, Math.sin(ang) * (apo0 + 0.2));
        g.add(col);
      }
      const soff = new THREE.Mesh(new THREE.CylinderGeometry(a.r * 1.01, a.r * 1.01, 0.45, sides), M.ledF);
      soff.position.y = GF - 0.2; soff.rotation.y = spin; g.add(soff);

      const bh = h - GF;
      const body = new THREE.Mesh(new THREE.CylinderGeometry(a.r, a.r, bh, sides),
        clad(a.e, Math.max(2, Math.round(per / 10)), Math.max(1, Math.round((h - GF) / FLOOR))));
      body.position.y = GF + bh / 2; body.rotation.y = spin; g.add(body);
      litClad.push(body.material);

      /* Vertical louvres, right across the glass. On a laboratory these shade
         the benches and screen the services, and they are the single clearest
         difference between a research building and a block of rooms. */
      const faceW = 2 * a.r * Math.sin(Math.PI / sides);
      const nf = Math.max(3, Math.round(faceW / 3.3));
      for (let i = 0; i < sides; i++) {
        const ang = spin + (i + 0.5) * Math.PI * 2 / sides;
        const tx = -Math.sin(ang), tz = Math.cos(ang);
        for (let j = 0; j < nf; j++) {
          const t = ((j + 0.5) / nf - 0.5) * faceW;
          finSpots.push({
            x: P[key].x + Math.cos(ang) * (apo + 0.36) + tx * t,
            z: P[key].z + Math.sin(ang) * (apo + 0.36) + tz * t,
            y: GF + bh / 2, h: bh, r: -ang,
          });
        }
      }

      /* A solid service riser up one face: lifts, ducts and the pipe shafts
         that feed the fume cupboards. Every real laboratory has one. */
      if (a.f >= 5) {
        const ang = spin + 2.5 * Math.PI * 2 / sides;
        const rise = new THREE.Group();
        const shaft = new THREE.Mesh(new THREE.BoxGeometry(2.0, h + 3.2, 3.4), M.deckF);
        shaft.position.set(Math.cos(ang) * (apo + 0.8), (h + 3.2) / 2, Math.sin(ang) * (apo + 0.8));
        shaft.rotation.y = -ang;
        rise.add(shaft);
        for (const o of [-1.1, 1.1]) {
          const duct = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, h + 1.0, 12), M.metal);
          duct.position.set(Math.cos(ang) * (apo + 2.0) - Math.sin(ang) * o, (h + 1.0) / 2,
                            Math.sin(ang) * (apo + 2.0) + Math.cos(ang) * o);
          rise.add(duct);
        }
        g.add(rise);
      }
      const para = new THREE.Mesh(new THREE.CylinderGeometry(a.r * 1.025, a.r * 1.025, 1.9, sides), M.panelF);
      para.position.y = h + 0.3; para.rotation.y = spin; g.add(para);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(a.r * 1.035, a.r * 1.035, 0.3, sides), M.metalF);
      cap.position.y = h + 1.25; cap.rotation.y = spin; g.add(cap);
      const deck = new THREE.Mesh(new THREE.CylinderGeometry(a.r * 0.99, a.r * 0.99, 0.4, sides), M.deckF);
      deck.position.y = h - 0.2; deck.rotation.y = spin; g.add(deck);
      roofPlant(g, a.r, h, a.r > 9 ? 4 : 2);
    }
    g.position.copy(P[key]);
    shade(g);
    g.userData.key = key;
    blocks.push(g);
    site.add(g);

    const ao = new THREE.Mesh(new THREE.PlaneGeometry(a.r * 4.1, a.r * 4.1), aoMat);
    ao.rotation.x = -Math.PI / 2;
    ao.position.copy(P[key]).setY(0.14);
    site.add(ao);
  }
  for (const k in ATOMS) tower(k);
  {
    const geo = new THREE.BoxGeometry(0.52, 1, 0.17);
    const fins = new THREE.InstancedMesh(geo,
      new THREE.MeshStandardMaterial({ color: 0x959da6, roughness: 0.44, metalness: 0.66 }),
      finSpots.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    finSpots.forEach((f, i) => {
      q.setFromAxisAngle(up, f.r);
      m4.compose(new THREE.Vector3(f.x, f.y, f.z), q, new THREE.Vector3(1, f.h, 1));
      fins.setMatrixAt(i, m4);
    });
    fins.castShadow = fins.receiveShadow = true;
    site.add(fins);
  }

  /* One bond: a glazed link bridge on a steel frame. A double bond is two of
     them side by side, which is how it is drawn and how it reads from the air. */
  function link(ka, kb, order) {
    const A = P[ka], B = P[kb], a = ATOMS[ka], b = ATOMS[kb];
    const d = new THREE.Vector3().subVectors(B, A);
    const len = d.length(), dir = d.clone().normalize();
    const side = new THREE.Vector3(-dir.z, 0, dir.x);
    const inner = len - a.r * 0.93 - b.r * 0.93;
    if (inner <= 1) return;
    const mid = new THREE.Vector3().addVectors(A, B).multiplyScalar(0.5);
    const y = Math.min(Math.min(top(ka), top(kb)) - 5, 2 * FLOOR + GF);
    const lanes = order === 2 ? [-3.1, 3.1] : [0];
    const w = order === 2 ? 3.6 : 7.4;
    const rot = Math.atan2(-dir.z, dir.x);
    for (const off of lanes) {
      const g = new THREE.Group();
      const tube = new THREE.Mesh(new THREE.BoxGeometry(inner, 5.4, w), M.glass);
      tube.position.y = y + 0.4; g.add(tube);
      const floor = new THREE.Mesh(new THREE.BoxGeometry(inner, 0.7, w + 0.6), M.deck);
      floor.position.y = y - 2.5; g.add(floor);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(inner, 0.4, w + 0.55), M.metal);
      roof.position.y = y + 3.25; g.add(roof);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(inner - 1, 0.18, w * 0.3), M.led);
      strip.position.y = y - 2.95; g.add(strip);
      const ribs = Math.max(2, Math.round(inner / 6));
      for (let i = 0; i <= ribs; i++) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.34, 6.1, w + 0.45), M.steel);
        rib.position.set(-inner / 2 + (inner * i) / ribs, y + 0.4, 0);
        g.add(rib);
      }
      g.position.copy(mid).addScaledVector(side, off);
      g.rotation.y = rot;
      shade(g);
      site.add(g);
    }
  }
  for (const [a, b, o] of BONDS) link(a, b, o);

  /* ----------------------------------------------------------- ground, water */
  function turf(base, light, dark) {
    const e = document.createElement('canvas'); e.width = e.height = 256;
    const g = e.getContext('2d');
    g.fillStyle = base; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 70; i++) {                       // broad patches
      g.globalAlpha = 0.09 + Math.random() * 0.1;
      g.fillStyle = Math.random() < 0.5 ? light : dark;
      g.beginPath();
      g.ellipse(Math.random() * 256, Math.random() * 256, 12 + Math.random() * 46,
        10 + Math.random() * 36, Math.random() * 3.14, 0, 6.3);
      g.fill();
    }
    g.globalAlpha = 0.5;
    for (let i = 0; i < 9000; i++) {                     // the blades themselves
      g.fillStyle = Math.random() < 0.5 ? light : dark;
      g.fillRect(Math.random() * 256, Math.random() * 256, 1, 1 + Math.random() * 2);
    }
    g.globalAlpha = 1;
    const t = new THREE.CanvasTexture(e);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 16;
    return t;
  }
  const farTurf = turf('#4f5a44', '#67744f', '#3c4636');
  farTurf.repeat.set(70, 70);
  const nearTurf = turf('#5c6a4b', '#74835a', '#47543c');
  nearTurf.repeat.set(26, 26);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(2600, 84),
    new THREE.MeshStandardMaterial({ map: farTurf, roughness: 0.99 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.4; ground.receiveShadow = true;
  scene.add(ground);

  const lawn = new THREE.Mesh(new THREE.CircleGeometry(470, 80),
    new THREE.MeshStandardMaterial({ map: nearTurf, roughness: 0.98 }));
  lawn.rotation.x = -Math.PI / 2; lawn.position.y = -0.3; lawn.receiveShadow = true;
  site.add(lawn);

  const POOL = { x: 0, z: 29, w: 200, d: 22 };
  const water = new Reflector(new THREE.PlaneGeometry(POOL.w, POOL.d), {
    textureWidth: 1024, textureHeight: 1024, color: 0x6e7684,
  });
  /* The scene is rendered into a linear buffer and tone mapped at the very end,
     so the mirror hands its reflection on linear too and lets that last pass
     grade the water with everything else. */
  water.material.fragmentShader = water.material.fragmentShader.replace(
    'gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );',
    'gl_FragColor = vec4( base.rgb * color * 2.0, 1.0 );'
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(POOL.x, 0.45, POOL.z);
  site.add(water);
  const kerb = new THREE.Mesh(new THREE.BoxGeometry(POOL.w + 6, 0.9, POOL.d + 6), M.conc);
  kerb.position.set(POOL.x, -0.05, POOL.z); kerb.receiveShadow = true;
  site.add(kerb);

  /* Hard landscape: a paved apron under each volume, a paved route along every
     bond, a ring road round the whole site and two spurs in to the buildings. */
  for (const k in ATOMS) {
    const a = ATOMS[k];
    const pad = new THREE.Mesh(new THREE.CircleGeometry(a.r + 3.2, Math.max(28, a.s * 6 || 40)), M.pave);
    pad.rotation.x = -Math.PI / 2;
    pad.position.copy(P[k]).setY(0.06);
    pad.receiveShadow = true;
    site.add(pad);
  }
  for (const [ka, kb] of BONDS) {
    const A = P[ka], B = P[kb];
    const d = new THREE.Vector3().subVectors(B, A);
    const path = new THREE.Mesh(new THREE.BoxGeometry(d.length() + 4, 0.3, 10), M.pave);
    path.position.copy(A).add(B).multiplyScalar(0.5).setY(0.05);
    path.rotation.y = Math.atan2(-d.z, d.x);
    path.receiveShadow = true;
    site.add(path);
  }

  const RING = 336;
  const road = new THREE.Mesh(new THREE.RingGeometry(RING - 7, RING + 7, 128), M.road);
  road.rotation.x = -Math.PI / 2; road.position.y = 0.04; road.receiveShadow = true;
  site.add(road);
  const centre = new THREE.Mesh(new THREE.RingGeometry(RING - 0.22, RING + 0.22, 128), M.line);
  centre.rotation.x = -Math.PI / 2; centre.position.y = 0.09;
  site.add(centre);

  const AV = { x: P.C4.x, from: -44, to: 15 };
  function strip(x, z, w, d, rot, mat, y) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.3, d), mat);
    m.position.set(x, y ?? 0.07, z); m.rotation.y = rot || 0; m.receiveShadow = true;
    site.add(m); return m;
  }
  strip(AV.x, (AV.from + AV.to) / 2, 15, AV.to - AV.from, 0, M.road);
  for (const o of [-5.4, 5.4]) strip(AV.x + o, (AV.from + AV.to) / 2, 0.3, AV.to - AV.from, 0, M.line, 0.12);
  for (const sx of [-1, 1]) {            // two service roads in from the ring
    const a = sx > 0 ? -Math.PI / 4 : Math.PI / 4;
    strip(sx * 196, -196, 11, 190, a, M.road);
    strip(sx * 196, -196, 0.28, 190, a, M.line, 0.12);
  }

  /* The entrance: a thin cantilevered canopy on slender steel, over a glazed
     screen set into the south block. The doors and the hall behind them come
     later - this is the exterior only. */
  const porch = new THREE.Group();
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(31, 0.55, 12), M.panel);
  canopy.position.set(0, 8.5, 2.5); porch.add(canopy);
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(31.3, 0.26, 12.3), M.metal);
  fascia.position.set(0, 8.15, 2.5); porch.add(fascia);
  const soffit = new THREE.Mesh(new THREE.BoxGeometry(27, 0.14, 8.4), M.led);
  soffit.position.set(0, 8.17, 2.5); porch.add(soffit);
  for (const x of [-12.5, 12.5]) for (const z of [-0.6, 6.4]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 8.2, 16), M.steel);
    col.position.set(x, 4.1, z); porch.add(col);
  }
  /* The screen: glass between slender mullions, the way a lab front is built. */
  const screen = new THREE.Mesh(new THREE.BoxGeometry(25, 7.4, 0.3), M.glass);
  screen.position.set(0, 4.1, -3.4); porch.add(screen);
  for (let i = 0; i <= 10; i++) {
    const mul = new THREE.Mesh(new THREE.BoxGeometry(0.22, 7.6, 0.55), M.metal);
    mul.position.set(-12.5 + i * 2.5, 4.1, -3.4); porch.add(mul);
  }
  for (const y of [0.5, 7.7]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(25.4, 0.3, 0.62), M.metal);
    rail.position.set(0, y, -3.4); porch.add(rail);
  }
  for (let i = 0; i < 3; i++) {                                     // three shallow steps
    const st = new THREE.Mesh(new THREE.BoxGeometry(34 - i * 2, 0.22, 20 - i * 3), M.conc);
    st.position.set(0, 0.11 + i * 0.22, 6 + i * 1.4); porch.add(st);
  }
  const forecourt = new THREE.Mesh(new THREE.BoxGeometry(44, 0.3, 26), M.pave);
  forecourt.position.set(0, 0.07, 9); porch.add(forecourt);
  for (const x of [-15.5, 15.5]) for (let i = 0; i < 4; i++) {      // bollard lights
    const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 1.1, 10), M.lamp);
    bol.position.set(x, 0.75, 1 + i * 4.6); porch.add(bol);
  }
  porch.position.set(P.C4.x, 0, -44);
  shade(porch);
  site.add(porch);

  /* An energy centre and a bulk-gas compound. No laboratory runs without them,
     and nothing else on a site looks remotely like them. */
  {
    const ec = new THREE.Group();
    const hall = new THREE.Mesh(new THREE.BoxGeometry(54, 13, 22), M.panel);
    hall.position.y = 6.5; ec.add(hall);
    for (let i = 0; i < 9; i++) {                       // louvred intake bays
      const lv = new THREE.Mesh(new THREE.BoxGeometry(4.4, 6.4, 0.3), M.deck);
      lv.position.set(-22 + i * 5.5, 7, 11.2); ec.add(lv);
    }
    const band = new THREE.Mesh(new THREE.BoxGeometry(54.6, 0.5, 22.6), M.metal);
    band.position.y = 13.2; ec.add(band);
    for (let i = 0; i < 3; i++) {                       // boiler flues
      const fl = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.9, 19, 14), M.steel);
      fl.position.set(-7 + i * 7, 9.5 + 9.5, -6); ec.add(fl);
      const cp = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.85, 1.1, 14), M.metal);
      cp.position.set(-7 + i * 7, 28.6, -6); ec.add(cp);
    }
    for (const x of [-20, -11]) {                       // cooling towers
      const ct = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.9, 6.4, 20), M.deck);
      ct.position.set(x, 16.4, -4); ec.add(ct);
      const fan = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.1, 0.5, 20), M.steel);
      fan.position.set(x, 19.8, -4); ec.add(fan);
    }
    const yard = new THREE.Mesh(new THREE.BoxGeometry(74, 0.3, 40), M.road);
    yard.position.set(0, 0.07, 4); ec.add(yard);
    ec.position.set(-248, 0, 142);
    ec.rotation.y = 0.26;
    shade(ec); site.add(ec);

    const gas = new THREE.Group();
    for (let i = 0; i < 3; i++) {                       // cryogenic bulk vessels
      const t = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 12, 24), M.panel);
      t.position.set(-7 + i * 7, 7.4, 0); gas.add(t);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(2.1, 24, 12, 0, 6.3, 0, 1.57), M.panel);
      dome.position.set(-7 + i * 7, 13.4, 0); gas.add(dome);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.5, 1.4, 20), M.conc);
      leg.position.set(-7 + i * 7, 0.7, 0); gas.add(leg);
    }
    const hor = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 11, 20), M.panel);
    hor.rotation.z = Math.PI / 2; hor.position.set(0, 2.6, 9); gas.add(hor);
    for (let i = 0; i < 16; i++) {                      // the compound fence
      const a = (i / 16) * Math.PI * 2;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.6, 0.16), M.steel);
      post.position.set(Math.cos(a) * 17, 1.3, Math.sin(a) * 13 + 4); gas.add(post);
    }
    const apron2 = new THREE.Mesh(new THREE.BoxGeometry(38, 0.3, 32), M.conc);
    apron2.position.set(0, 0.08, 4); gas.add(apron2);
    gas.position.set(-142, 0, -22);
    shade(gas); site.add(gas);
  }

  /* ------------------------------------------------------------ the grounds */
  const clash = (x, z, pad) => {
    for (const k in ATOMS) {
      const p = P[k];
      if ((x - p.x) ** 2 + (z - p.z) ** 2 < (ATOMS[k].r + pad) ** 2) return true;
    }
    if (Math.abs(x - POOL.x) < POOL.w / 2 + 8 && Math.abs(z - POOL.z) < POOL.d / 2 + 8) return true;
    if (Math.abs(x - AV.x) < 26 && z > AV.from - 16 && z < AV.to + 6) return true;
    const r = Math.hypot(x, z);
    if (r > RING - 16 && r < RING + 16) return true;
    if (Math.abs(x + 248) < 52 && Math.abs(z - 146) < 34) return true;     // energy centre
    if (Math.abs(x + 142) < 26 && Math.abs(z + 18) < 22) return true;      // bulk gas
    if (Math.abs(Math.abs(x) + z) < 16 && Math.hypot(x, z) > 70 && Math.hypot(x, z) < RING) return true;
    for (const [ka, kb] of BONDS) {
      const A = P[ka], B = P[kb];
      const d = new THREE.Vector3().subVectors(B, A), l = d.lengthSq();
      let t = ((x - A.x) * d.x + (z - A.z) * d.z) / l;
      t = Math.max(0, Math.min(1, t));
      const cx = A.x + d.x * t, cz = A.z + d.z * t;
      if ((x - cx) ** 2 + (z - cz) ** 2 < 95) return true;
    }
    return false;
  };

  /* Planting. A campus is mostly open ground: an avenue of trees at the
     entrance, loose belts outside the ring road, and groves in the two gardens. */
  const spots = [];
  for (let z = -18; z <= 12; z += 11) spots.push([AV.x - 31, z, 0.72], [AV.x + 31, z, 0.72]);
  for (let i = 0; i < 1100; i++) {
    const a = Math.random() * Math.PI * 2, r = rnd(RING + 26, 460);
    spots.push([Math.cos(a) * r, Math.sin(a) * r, rnd(0.75, 1.3)]);
  }
  for (let i = 0; i < 260; i++) {
    const a = Math.random() * Math.PI * 2, r = rnd(150, RING - 24);
    spots.push([Math.cos(a) * r, Math.sin(a) * r, rnd(0.8, 1.25)]);
  }
  for (const cx of [-212, 212]) {                      // clipped rows, not a scatter
    for (let gx = -30; gx <= 30; gx += 20) {
      for (let gz = -58; gz <= 58; gz += 16.5) spots.push([cx + gx, gz - 40, 0.56]);
    }
  }
  const keep = spots.filter(([x, z]) => !clash(x, z, 14));
  /* A crown made of three overlapping lumps, not a cone: a cone reads as a
     drawing of a tree, this reads as a tree. */
  const crownGeo = new THREE.IcosahedronGeometry(3.4, 1);
  {
    const pos = crownGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const n = 0.84 + Math.random() * 0.32;
      pos.setXYZ(i, pos.getX(i) * n * 1.22, pos.getY(i) * n * 0.95 + 6.1, pos.getZ(i) * n * 1.22);
    }
    crownGeo.computeVertexNormals();
  }
  const trunkGeo = new THREE.CylinderGeometry(0.3, 0.52, 5.2, 6);
  trunkGeo.translate(0, 2.6, 0);
  const crowns = new THREE.InstancedMesh(crownGeo,
    new THREE.MeshStandardMaterial({ color: 0x475c3a, roughness: 0.98 }), keep.length);
  const trunks = new THREE.InstancedMesh(trunkGeo,
    new THREE.MeshStandardMaterial({ color: 0x4a4138, roughness: 1 }), keep.length);
  {
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
    keep.forEach(([x, z, s0], i) => {
      const s1 = s0 * rnd(0.88, 1.16);
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.random() * 6.28);
      m4.compose(new THREE.Vector3(x, 0, z), q, sc.set(s1 * rnd(0.9, 1.12), s1, s1 * rnd(0.9, 1.12)));
      crowns.setMatrixAt(i, m4); trunks.setMatrixAt(i, m4);
    });
  }
  crowns.castShadow = trunks.castShadow = true;
  crowns.receiveShadow = true;
  site.add(crowns, trunks);

  /* Two clipped gardens, east and west, cut into the lawn. */
  const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x3d5135, roughness: 0.98 });
  for (const cx of [-212, 212]) {
    const bed = new THREE.Mesh(new THREE.PlaneGeometry(104, 156),
      new THREE.MeshStandardMaterial({ color: 0x9f9a8a, roughness: 0.99 }));
    bed.rotation.x = -Math.PI / 2; bed.position.set(cx, 0.02, -40); bed.receiveShadow = true;
    site.add(bed);
    for (let r = 0; r < 2; r++) {
      const w = 96 - r * 34, d = 148 - r * 50;
      for (const [sx, sz, ww, dd] of [[0, -d / 2, w, 3], [0, d / 2, w, 3], [-w / 2, 0, 3, d], [w / 2, 0, 3, d]]) {
        const hh = new THREE.Mesh(new THREE.BoxGeometry(ww, 1.9, dd), hedgeMat);
        hh.position.set(cx + sx, 0.95, -40 + sz);
        hh.castShadow = hh.receiveShadow = true;
        site.add(hh);
      }
    }
  }

  /* Site lighting, along the avenue, the spurs and the ring road. */
  {
    const lamps = [];
    for (let z = AV.from + 4; z <= AV.to; z += 15) lamps.push([AV.x - 10, z], [AV.x + 10, z]);
    for (let i = 0; i < 56; i++) { const a = (i / 56) * Math.PI * 2; lamps.push([Math.cos(a) * (RING + 11), Math.sin(a) * (RING + 11)]); }
    for (const sx of [-1, 1]) for (let x = 150; x <= 320; x += 24) lamps.push([sx * x, -38]);
    const poleGeo = new THREE.CylinderGeometry(0.17, 0.23, 9.6, 8); poleGeo.translate(0, 4.8, 0);
    const headGeo = new THREE.BoxGeometry(2.1, 0.34, 0.6); headGeo.translate(0, 9.6, 0);
    const poles = new THREE.InstancedMesh(poleGeo, M.steel, lamps.length);
    const heads = new THREE.InstancedMesh(headGeo, M.lamp, lamps.length);
    const m4 = new THREE.Matrix4();
    lamps.forEach(([x, z], i) => {
      m4.makeTranslation(x, 0, z);
      poles.setMatrixAt(i, m4); heads.setMatrixAt(i, m4);
    });
    poles.castShadow = true;
    site.add(poles, heads);
  }

  /* ------------------------------------------------------------ sky and light */
  const SKY = {
    day:   { topC:'#1d55a0', midC:'#5e95ca', horC:'#cfe0e8', gndC:'#6d7c55', sun:'#fff3dd', str:3.3, amb:'#bcd4e8', ambI:0.62,
             el:33, az:238, fog:'#c9dbe3', fogD:0.00026, exp:0.98, lit:0, bloom:0.16, water:'#5a6676' },
    dusk:  { topC:'#101d3f', midC:'#4e6190', horC:'#f0a568', gndC:'#3f4a52', sun:'#ffd9b8', str:0.8, amb:'#8099c6', ambI:1.1,
             el:4, az:-58, fog:'#6d7d9c', fogD:0.00040, exp:1.12, lit:0.9, bloom:0.5, water:'#4e5868' },
    night: { topC:'#03060d', midC:'#0a1628', horC:'#19314d', gndC:'#0c131b', sun:'#9fb8dd', str:0.34, amb:'#2c3a55', ambI:0.42,
             el:38, az:-126, fog:'#0b121d', fogD:0.00070, exp:1.3, lit:1, bloom:0.85, water:'#333e4e' },
  };

  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: {
      topC: { value: new THREE.Color() }, midC: { value: new THREE.Color() },
      horC: { value: new THREE.Color() }, gndC: { value: new THREE.Color() },
      sunC: { value: new THREE.Color() }, sunD: { value: new THREE.Vector3() },
    },
    vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 topC,midC,horC,gndC,sunC;uniform vec3 sunD;varying vec3 v;
      void main(){float h=v.y;
        float a=pow(clamp(h,0.,1.),0.42);
        vec3 up=a<0.5?mix(horC,midC,a*2.):mix(midC,topC,(a-0.5)*2.);
        vec3 c=h>0.?up:mix(horC,gndC,pow(clamp(-h*2.1,0.,1.),0.55));
        float d=max(dot(normalize(v),normalize(sunD)),0.);
        c+=sunC*pow(d,420.)*2.2;
        c+=sunC*pow(d,6.)*0.26;
        c+=sunC*pow(max(1.-abs(h)*3.4,0.),3.)*0.10;
        gl_FragColor=vec4(c,1.);}`,
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(2800, 36, 24), skyMat));

  const sun = new THREE.DirectionalLight(0xffffff, 1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.camera.near = 120;
  sun.shadow.camera.far = 1400;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.5;
  {
    const c = sun.shadow.camera;
    c.left = -270; c.right = 270; c.top = 270; c.bottom = -270;
    c.updateProjectionMatrix();
  }
  scene.add(sun, sun.target);
  const amb = new THREE.HemisphereLight(0xffffff, 0x6b6f4e, 1);
  scene.add(amb);
  scene.fog = new THREE.FogExp2(0xcbdae0, 0.0005);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envCache = {};
  function envFor(k) {
    if (envCache[k]) return envCache[k];
    const s = SKY[k], c = document.createElement('canvas');
    c.width = 64; c.height = 32;
    const g = c.getContext('2d');
    const grd = g.createLinearGradient(0, 0, 0, 32);
    grd.addColorStop(0, s.topC);
    grd.addColorStop(0.33, s.midC);
    grd.addColorStop(0.465, s.horC);
    grd.addColorStop(0.525, s.horC);
    grd.addColorStop(0.62, s.fog);
    grd.addColorStop(1, s.gndC);
    g.fillStyle = grd; g.fillRect(0, 0, 64, 32);
    const t = new THREE.CanvasTexture(c);
    t.mapping = THREE.EquirectangularReflectionMapping;
    t.colorSpace = THREE.SRGBColorSpace;
    envCache[k] = pmrem.fromEquirectangular(t).texture;
    t.dispose();
    return envCache[k];
  }

  /* -------------------------------------------------------- the render chain */
  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.4, 0.78, 0.92);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  let sky = 'dusk';
  function setSky(k) {
    sky = k;
    const s = SKY[k];
    skyMat.uniforms.topC.value.set(s.topC);
    skyMat.uniforms.midC.value.set(s.midC);
    skyMat.uniforms.horC.value.set(s.horC);
    skyMat.uniforms.gndC.value.set(s.fog);
    skyMat.uniforms.sunC.value.set(s.sun);
    const el = s.el * Math.PI / 180, az = s.az * Math.PI / 180;
    const dir = new THREE.Vector3(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));
    skyMat.uniforms.sunD.value.copy(dir);
    sun.position.copy(dir).multiplyScalar(760);
    sun.target.position.set(0, 0, 0);
    sun.color.set(s.sun);
    sun.intensity = s.str;
    amb.color.set(s.amb); amb.groundColor.set(s.gndC); amb.intensity = s.ambI;
    scene.fog.color.set(s.fog); scene.fog.density = s.fogD;
    renderer.toneMappingExposure = s.exp;
    scene.environment = envFor(k);
    for (const m of litClad) m.emissiveIntensity = s.lit * (m.userData.soft ? 0.5 : 1);
    for (const m of glowing) m.emissiveIntensity = s.lit * 1.6;
    water.material.uniforms.color.value.set(s.water);
    bloom.strength = s.bloom;
  }

  /* ----------------------------------------------------------------- the views */
  const VIEWS = {
    approach: { p: [-16, 58, 258], t: [-12, 24, -52], n: 'Approach' },
    aerial:   { p: [6, 470, 196], t: [0, 0, -16], n: 'From the air' },
    entrance: { p: [-23, 23, 44], t: [-23, 17, -54], n: 'Entrance' },
    wings:    { p: [214, 60, 148], t: [-18, 26, -32], n: 'The wings' },
    salt:     { p: [-22, 40, 96], t: [0, 0, -16], n: 'Across the water' },
  };
  let flight = null;
  function go(k) {
    const v = VIEWS[k];
    const from = { p: camera.position.clone(), t: controls.target.clone() };
    const to = { p: new THREE.Vector3(...v.p), t: new THREE.Vector3(...v.t) };
    if (calm()) { camera.position.copy(to.p); controls.target.copy(to.t); return; }
    flight = { from, to, t0: performance.now(), ms: 1500 };
  }

  /* --------------------------------------------------------------- the labels */
  const tagBox = labelBox;
  const tags = PARTS.map((part) => {
    const d = document.createElement('div');
    d.innerHTML = `<b>${part.t}</b><span>${part.d}</span>`;
    tagBox.append(d);
    return { d, v: new THREE.Vector3(P[part.at].x, top(part.at) + 13, P[part.at].z) };
  });
  let showTags = false;
  function drawTags() {
    if (!showTags) return;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const want = tags.map((t) => {
      const q = t.v.clone().project(camera);
      return { t, q, d: camera.position.distanceTo(t.v) };
    }).sort((a, b) => a.d - b.d);
    const taken = [];
    for (const { t, q } of want) {
      const bw = t.d.offsetWidth || 224, bh = t.d.offsetHeight || 60;
      let x = (q.x + 1) / 2 * w, y = (1 - q.y) / 2 * h - bh * 0.2;
      x = Math.min(Math.max(x, bw / 2 + 8), w - bw / 2 - 8);
      y = Math.min(Math.max(y, bh + 76), h - 104);
      const r = [x - bw / 2, y - bh, x + bw / 2, y];
      const hit = q.z > 1 || taken.some((u) => r[0] < u[2] && r[2] > u[0] && r[1] < u[3] && r[3] > u[1]);
      if (!hit) taken.push(r);
      t.d.style.opacity = hit ? '0' : '1';
      t.d.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
    }
  }

  /* --------------------------------------------------------------- run it all */
  function size() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    renderer.setSize(w, h, false);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(size);
  ro.observe(canvas);
  size();

  let raf = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (flight) {
      const t = Math.min(1, (now - flight.t0) / flight.ms);
      const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      camera.position.lerpVectors(flight.from.p, flight.to.p, e);
      controls.target.lerpVectors(flight.from.t, flight.to.t, e);
      if (t >= 1) flight = null;
    }
    controls.update();
    composer.render();
    drawTags();
  }
  raf = requestAnimationFrame(frame);
  /* ------------------------------------------------------------- a tap */
  /* A building is a way in, not a picture. Touch one and the app opens the
     part of the work that is done there. A drag is a look round, not a tap,
     so a press that moves more than a few pixels is ignored. */
  const ray = new THREE.Raycaster();
  const hit = new THREE.Vector2();
  let down = null;
  const onDown = (e) => (down = [e.clientX, e.clientY]);
  const onUp = (e) => {
    if (!down) return;
    const moved = Math.hypot(e.clientX - down[0], e.clientY - down[1]);
    down = null;
    if (moved > 6) return;
    const r = canvas.getBoundingClientRect();
    hit.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    hit.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    ray.setFromCamera(hit, camera);
    const got = ray.intersectObjects(blocks, true)[0];
    if (!got) return;
    let o = got.object;
    while (o && !o.userData.key) o = o.parent;
    if (o && o.userData.key) onPick(o.userData.key);
  };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointerup', onUp);

  /* Daylight to open on, not dusk. Dusk is the better picture and the one
     to show someone; day is the one you can read the plan in. */
  setSky('day');
  /* Open from the air, not on the approach. The approach is the handsomer
     picture, but from the ground this reads as a campus and nothing more:
     the whole point of the plan - that it IS the molecule - is only legible
     from above. So the first thing you see is the formula, and the camera
     starts high so the move in is a descent rather than a climb. */
  camera.position.set(30, 760, 520);
  go('aerial');

  return {
    views: Object.entries(VIEWS).map(([id, v]) => ({ id, name: v.n })),
    setSky,
    go,
    setLabels(on) {
      showTags = on;
      tagBox.hidden = !on;
      if (on) drawTags();
    },
    /* Give the card back everything it took: the loop, the listeners, the
       textures and the buffers. A WebGL context that is dropped without this
       is kept alive by the browser, and a few of those stop the next one
       being made at all. */
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointerup', onUp);
      controls.dispose();
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
        for (const m of mats) {
          for (const k in m) {
            const t = m[k];
            if (t && t.isTexture) t.dispose();
          }
          m.dispose();
        }
      });
      composer.dispose();
      renderer.dispose();
      labelBox.replaceChildren();
    },
  };
}
