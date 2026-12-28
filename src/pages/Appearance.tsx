// Choosing how the app looks.
//
// Shown as samples rather than as a list of names: nobody can tell what
// "Oxford" or "Instrument" means from the word, and a typeface has to be read
// to be judged. Every tile on this screen is drawn in the thing it offers, so
// the choice is made by looking rather than by guessing and then undoing.
//
// Every option is built into the app. No font service is contacted, here or
// anywhere: the samples below are drawn with files that shipped inside the
// app, so they look the same offline and no request leaves the device.

import { Icon } from '../ui/Icon';
import { LINE_ICONS } from '../ui/lineIcons';
import { Glyph } from '../ui/Glyph';
import { usePrefs, vault } from '../ui/store';
import { usePortraits } from '../ui/usePortraits';
import { hang, takeDown, FRAMES, type Frame } from '../core/portraits';
import type { Prefs } from '../core/prefs';
import { BACKDROPS, Backdrop } from '../ui/Backdrop';
import { forgetAllRemembered, rememberedCount } from '../core/remember';
import { useState } from 'react';

/**
 * The two pictures that hang in the entrance hall.
 *
 * The hall is rendered with both frames empty and lit; a picture chosen
 * here is laid into its frame by the app. It stays on this device: it is
 * not in a backup, and it is not in the published site. A face in those
 * rendered pictures would be a permanent public address carrying it, and
 * one of these two faces is not ours to publish.
 */
function PortraitCard() {
  const { urls, reload } = usePortraits();
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');

  const choose = async (frame: Frame, file: File | undefined) => {
    if (!file) return;
    setErr('');
    setBusy(frame);
    try {
      await hang(vault.db, frame, file, file.name);
      reload();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'That picture could not be used.');
    } finally {
      setBusy('');
    }
  };

  return (
    <div className="card">
      <h2>The pictures in the entrance hall</h2>
      <p className="small muted">
        There is a lit frame above each door. Whatever you put in it is kept on this device only: it is not in your
        backup, and it is not part of the app that other people can see.
      </p>
      <div className="who">
        {FRAMES.map((f) => (
          <div key={f} className="who-card">
            {urls[f] ? <img className="who-face" src={urls[f]} alt="" /> : null}
            <b>{f === 'researcher' ? 'Above your door' : "Above your supervisor's door"}</b>
            <label className="btn small" style={{ marginTop: '0.4rem' }}>
              {busy === f ? 'Hanging\u2026' : urls[f] ? 'Change it' : 'Choose a picture'}
              <input
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={(e) => void choose(f, e.target.files?.[0])}
              />
            </label>
            {urls[f] ? (
              <button
                type="button"
                className="btn small danger"
                onClick={() => void takeDown(vault.db, f).then(reload)}
              >
                Take it down
              </button>
            ) : null}
          </div>
        ))}
      </div>
      {err ? <p className="warn small">{err}</p> : null}
    </div>
  );
}

const ARRIVALS: { id: Prefs['arrive']; name: string; note: string }[] = [
  {
    id: 'hall',
    name: 'Stand in the hall',
    note: 'You arrive in the entrance for a moment and walk on through a door: yours into the work, your supervisor\u2019s into the weekly forms.',
  },
  {
    id: 'work',
    name: 'Straight to work',
    note: 'Go directly to your home screen. For the days when you only want to write down a weight.',
  },
];

const HOMES: { id: Prefs['home']; name: string; note: string }[] = [
  {
    id: 'outside',
    name: 'The campus outside',
    note: 'Arrive at the molecule. The whole site is the formula of your drug; touch a building to walk in.',
  },
  {
    id: 'lab',
    name: '3D lab',
    note: 'A large laboratory you walk through. Every object in it opens one part of your notebook.',
  },
  {
    id: 'dashboard',
    name: 'Dashboard',
    note: 'One plain page: what is due, your progress and the latest results. Lighter on an older phone.',
  },
];

const FONTS: { id: Prefs['font']; name: string; note: string; stack: string }[] = [
  {
    id: 'serif',
    name: 'Tinos',
    note: 'The metrics of Times New Roman. What most theses are set in, and the app\u2019s own default.',
    stack: "'Tinos', 'Times New Roman', serif",
  },
  {
    id: 'source',
    name: 'Source Serif',
    note: 'A serif drawn for screens rather than for print. Easier to read for a long stretch than Times, and still unmistakably academic.',
    stack: "'Source Serif 4', 'Tinos', Georgia, serif",
  },
  {
    id: 'lora',
    name: 'Lora',
    note: 'A serif with a little more character in it \u2014 slightly calligraphic, warmer on the page.',
    stack: "'Lora', 'Tinos', Georgia, serif",
  },
  {
    id: 'plex',
    name: 'IBM Plex Sans',
    note: 'Drawn by IBM for technical work. Numbers and units are unusually clear, which is what a notebook is mostly made of.',
    stack: "'IBM Plex Sans', 'Tinos', system-ui, sans-serif",
  },
  {
    id: 'inter',
    name: 'Inter',
    note: 'The typeface most modern software interfaces use. Neutral, precise, and the plainest of the six.',
    stack: "'Inter', 'Tinos', system-ui, sans-serif",
  },
  {
    id: 'garamond',
    name: 'EB Garamond',
    note: 'A Garamond, which is what fine books have been set in for four hundred years. The most classical of the set, and still easy at this size.',
    stack: "'EB Garamond', 'Tinos', Garamond, Georgia, serif",
  },
  {
    id: 'cormorant',
    name: 'Cormorant',
    note: 'A Garamond drawn finer and more open \u2014 the lightest and most elegant here. Set a little larger to hold its own on screen.',
    stack: "'Cormorant Garamond', 'EB Garamond', 'Tinos', serif",
  },
  {
    id: 'spectral',
    name: 'Spectral',
    note: 'Refined and even, drawn for reading on screens. Quieter than Lora, warmer than Source Serif.',
    stack: "'Spectral', 'Tinos', Georgia, serif",
  },
  {
    id: 'manrope',
    name: 'Manrope',
    note: 'A clean geometric sans with rounded ends. Modern and unfussy without looking like a phone app.',
    stack: "'Manrope', 'Tinos', system-ui, sans-serif",
  },
  {
    id: 'jost',
    name: 'Jost',
    note: 'Circles and straight lines, in the Bauhaus manner. The most minimal of the set \u2014 very little decoration anywhere.',
    stack: "'Jost', 'Tinos', system-ui, sans-serif",
  },
  {
    id: 'dmsans',
    name: 'DM Sans',
    note: 'Low-contrast and quietly geometric. Plain in a considered way rather than a plain way.',
    stack: "'DM Sans', 'Tinos', system-ui, sans-serif",
  },
  {
    id: 'sans',
    name: 'This device\u2019s own font',
    note: 'Whatever your phone or laptop uses for its own screens. Adds nothing to download.',
    stack: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
  },
];

const LIGHT: { id: Prefs['palette']; name: string; note: string; swatch: string[] }[] = [
  {
    id: 'lab',
    name: 'Clean Lab',
    note: 'White and a soft blue. The one the app ships with.',
    swatch: ['#ffffff', '#f4f7fb', '#2b6fd4', '#111827'],
  },
  {
    id: 'graphite',
    name: 'Graphite',
    note: 'Neutral greys and one restrained blue. The most sober of the four \u2014 nothing on screen competes with the data.',
    swatch: ['#ffffff', '#f0f2f5', '#2f5fb3', '#15181d'],
  },
  {
    id: 'oxford',
    name: 'Oxford',
    note: 'Warm paper and a deep navy \u2014 the colours of a printed thesis.',
    swatch: ['#fffdf9', '#f1ece2', '#1f4068', '#1b1a16'],
  },
  {
    id: 'instrument',
    name: 'Instrument',
    note: 'Cool blue-grey with a teal accent. Reads as laboratory software rather than as a document.',
    swatch: ['#ffffff', '#e6ecf1', '#0d6b73', '#0f1b23'],
  },
];

const LIGHT_MORE: { id: Prefs['palette']; name: string; note: string; swatch: string[] }[] = [
  {
    id: 'burgundy',
    name: 'Burgundy',
    note: 'Warm off-white and a deep wine red. Dark enough to carry white text on a button, which is why it reads as considered rather than loud.',
    swatch: ['#ffffff', '#f4edeb', '#6e1f33', '#1d1618'],
  },
  {
    id: 'navy',
    name: 'Navy',
    note: 'Cool white and a deep ink blue. The most formal of the light sets.',
    swatch: ['#ffffff', '#eef1f6', '#1b2f5c', '#121823'],
  },
  {
    id: 'linen',
    name: 'Linen',
    note: 'Almost no colour at all \u2014 warm paper and near-black. The quietest here, and the closest to a printed page.',
    swatch: ['#ffffff', '#f1efea', '#3f3a33', '#191817'],
  },
];

const DARK: { id: Prefs['dark']; name: string; note: string; swatch: string[] }[] = [
  {
    id: 'midnight',
    name: 'Midnight',
    note: 'Blue-black. The app\u2019s original dark mode.',
    swatch: ['#16202d', '#1c2838', '#6aa2f0', '#e5edf7'],
  },
  {
    id: 'carbon',
    name: 'Carbon',
    note: 'Neutral dark grey with no blue cast, so a photograph of a gel or a plate is judged on its own colour rather than the screen\u2019s.',
    swatch: ['#1d1f21', '#26292c', '#78a9f0', '#ecedee'],
  },
  {
    id: 'ink',
    name: 'Ink',
    note: 'True black. On an OLED phone the background is switched off rather than lit \u2014 easiest on the eyes in a dark room, and kindest to the battery.',
    swatch: ['#0c0e11', '#15181c', '#7ab0f2', '#e9ecf0'],
  },
  {
    id: 'dusk',
    name: 'Dusk',
    note: 'Warm and low-contrast, for working late without the screen glaring at you.',
    swatch: ['#211d26', '#2a2531', '#c2a0e8', '#ece7f0'],
  },
];

const DARK_MORE: { id: Prefs['dark']; name: string; note: string; swatch: string[] }[] = [
  {
    id: 'claret',
    name: 'Claret',
    note: 'The burgundy after dark \u2014 wine-tinted rather than grey, with a soft rose where the blue would be.',
    swatch: ['#1f171b', '#2a1f25', '#e2899d', '#f0e9ec'],
  },
  {
    id: 'admiral',
    name: 'Admiral',
    note: 'The navy after dark. Deep and cool, with the same ink blue lifted enough to read.',
    swatch: ['#131a2e', '#1b2440', '#8fb3f5', '#e8ecf7'],
  },
  {
    id: 'noir',
    name: 'Noir',
    note: 'Near-black with a muted gold. The most formal of the dark sets, and like Ink it suits an OLED phone.',
    swatch: ['#141415', '#1d1d1f', '#d6b771', '#ece9e3'],
  },
];

const ICONS: { id: Prefs['icons']; name: string; note: string }[] = [
  {
    id: 'line',
    name: 'Drawn icons',
    note: 'Line art drawn inside the app, one weight throughout, taking the colours you chose. A section you invent gets one from the symbol you give it, or failing that from its name.',
  },
  {
    id: 'symbol',
    name: 'Symbols',
    note: 'The emoji the app shipped with. Quick to pick out, but drawn by your operating system, so they differ between a phone and a laptop.',
  },
  {
    id: 'none',
    name: 'None',
    note: 'Names only. The plainest and most formal of the three.',
  },
];

/** A row of sections, drawn the way the chosen option would draw them. */
function SampleRows({ icons }: { icons: Prefs['icons'] }) {
  const rows = [
    { glyph: '\u{1F321}\u{FE0F}', name: 'Gelation temperature' },
    { glyph: '\u{1F48A}', name: 'Drug content' },
    { glyph: '\u{1F4C9}', name: 'In vitro release' },
  ];
  return (
    <div className="sample-rows">
      {rows.map((r) => (
        <div className="sample-row" key={r.name}>
          <Icon glyph={r.glyph} label={r.name} style={icons} />
          <span>{r.name}</span>
        </div>
      ))}
    </div>
  );
}

export function AppearancePage() {
  // Counted rather than guessed, so the button can say how much it will undo
  // and can be unavailable when there is nothing to undo.
  const [kept, setKept] = useState(() => rememberedCount());
  const forget = () => {
    forgetAllRemembered();
    setKept(0);
  };
  const { prefs, setPrefs } = usePrefs();
  const dark =
    prefs.theme === 'dark' ||
    (prefs.theme === 'system' && window.matchMedia?.('(prefers-color-scheme: dark)').matches);

  return (
    <div>
      <h1>Appearance</h1>
      <p className="muted">
        Every sample below is drawn in the thing it offers, so you can see it rather than guess at it. Tap one and the
        whole app changes at once; nothing here touches your data, and you can change your mind as often as you like.
      </p>

      <div className="card">
        <h2>Home screen</h2>
        <p className="small muted">What the app opens on. The other one stays in the menu.</p>
        <div className="choice-grid">
          {HOMES.map((h) => (
            <button
              type="button"
              key={h.id}
              className={`choice ${prefs.home === h.id ? 'chosen' : ''}`}
              aria-pressed={prefs.home === h.id}
              onClick={() => setPrefs({ home: h.id })}
            >
              <span className="choice-name">
                {h.name}
                {prefs.home === h.id ? ' \u2713' : ''}
              </span>
              <span className="choice-note">{h.note}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        <h2>After you unlock</h2>
        <p className="small muted">
          You always sign in at the entrance hall. This is about what happens next.
        </p>
        <div className="choice-grid">
          {ARRIVALS.map((a) => (
            <button
              type="button"
              key={a.id}
              className={`choice ${prefs.arrive === a.id ? 'chosen' : ''}`}
              aria-pressed={prefs.arrive === a.id}
              onClick={() => setPrefs({ arrive: a.id })}
            >
              <span className="choice-name">
                {a.name}
                {prefs.arrive === a.id ? ' \u2713' : ''}
              </span>
              <span className="choice-note">{a.note}</span>
            </button>
          ))}
        </div>
      </div>

      <PortraitCard />

      <div className="card">
        <h2>Typeface</h2>
        <p className="small muted">
          All six are built into the app. Nothing is fetched from a font service — not on first use, not ever — so the
          app reads the same with no internet and no request leaves your device.
        </p>
        <div className="choice-grid">
          {FONTS.map((f) => (
            <button
              type="button"
              key={f.id}
              className={`choice ${prefs.font === f.id ? 'chosen' : ''}`}
              aria-pressed={prefs.font === f.id}
              onClick={() => setPrefs({ font: f.id })}
            >
              <span className="choice-name">
                {f.name}
                {prefs.font === f.id ? ' \u2713' : ''}
              </span>
              <span className="font-sample" style={{ fontFamily: f.stack }}>
                <span className="font-sample-big">Gelation at 32.5 °C</span>
                <span className="font-sample-small">
                  Sumatriptan succinate 20 mg/mL in 0.5 % w/v low-acyl gellan gum; mean 94.2 ± 1.8 % (n = 3).
                </span>
              </span>
              <span className="choice-note">{f.note}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        <h2>Colours by day</h2>
        <p className="small muted">
          {dark
            ? 'Your device is in dark mode at the moment, so this choice will show when it switches back to light.'
            : 'This is the set in use now.'}
        </p>
        <div className="choice-grid">
          {[...LIGHT, ...LIGHT_MORE].map((t) => (
            <button
              type="button"
              key={t.id}
              className={`choice ${prefs.palette === t.id ? 'chosen' : ''}`}
              aria-pressed={prefs.palette === t.id}
              onClick={() => setPrefs({ palette: t.id })}
            >
              <span className="choice-name">
                {t.name}
                {prefs.palette === t.id ? ' \u2713' : ''}
              </span>
              <span className="swatch-row" aria-hidden="true">
                {t.swatch.map((c, i) => (
                  <span className="swatch" key={i} style={{ background: c }} />
                ))}
              </span>
              <span
                className="palette-sample"
                style={{ background: t.swatch[1], color: t.swatch[3], borderColor: t.swatch[2] }}
              >
                <strong style={{ color: t.swatch[2] }}>F3 — passed</strong>
                <span> pH 5.8, gels at 32.5 °C</span>
              </span>
              <span className="choice-note">{t.note}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        <h2>Colours at night</h2>
        <p className="small muted">
          {dark ? 'This is the set in use now.' : 'Chosen separately, so you can have warm paper by day and true black at night.'}
        </p>
        <div className="choice-grid">
          {[...DARK, ...DARK_MORE].map((t) => (
            <button
              type="button"
              key={t.id}
              className={`choice ${prefs.dark === t.id ? 'chosen' : ''}`}
              aria-pressed={prefs.dark === t.id}
              onClick={() => setPrefs({ dark: t.id })}
            >
              <span className="choice-name">
                {t.name}
                {prefs.dark === t.id ? ' \u2713' : ''}
              </span>
              <span className="swatch-row" aria-hidden="true">
                {t.swatch.map((c, i) => (
                  <span className="swatch" key={i} style={{ background: c }} />
                ))}
              </span>
              <span
                className="palette-sample"
                style={{ background: t.swatch[0], color: t.swatch[3], borderColor: t.swatch[2] }}
              >
                <strong style={{ color: t.swatch[2] }}>F3 — passed</strong>
                <span> pH 5.8, gels at 32.5 °C</span>
              </span>
              <span className="choice-note">{t.note}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        <h2>Section icons</h2>
        <p className="small muted">
          This changes the icons beside your sections and in the menu. The buttons the app itself uses — menu, back,
          search, lock — keep their drawn icons whichever you pick, because a button with no icon and no label is a
          blank square.
        </p>
        <div className="choice-grid">
          {ICONS.map((o) => (
            <button
              type="button"
              key={o.id}
              className={`choice ${prefs.icons === o.id ? 'chosen' : ''}`}
              aria-pressed={prefs.icons === o.id}
              onClick={() => setPrefs({ icons: o.id })}
            >
              <span className="choice-name">
                {o.name}
                {prefs.icons === o.id ? ' \u2713' : ''}
              </span>
              <SampleRows icons={o.id} />
              <span className="choice-note">{o.note}</span>
            </button>
          ))}
        </div>
        {prefs.icons === 'line' && (
          <>
            <p className="small muted">
              There is no list of section names behind these. Each one is chosen from the symbol
              the section carries, and failing that from words in its name &mdash; so a section you
              add yourself gets a sensible icon without you doing anything, and renaming one
              changes it.
            </p>
            <div className="glyph-demo" aria-hidden="true">
              {([
                ['flask', 'batches'],
                ['thermometer', 'temperature'],
                ['wave', 'rheology'],
                ['nose', 'nasal'],
                ['droplet', 'pH'],
                ['chartLine', 'release'],
                ['dish', 'microbiology'],
                ['molecule', 'drug'],
                ['book', 'references'],
                ['clipboard', 'methods'],
                ['target', 'criteria'],
                ['balance', 'weighing'],
              ] as const).map(([name, word]) => (
                <span key={name}>
                  <svg
                    viewBox="0 0 24 24"
                    width="22"
                    height="22"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    {LINE_ICONS[name]}
                  </svg>
                  <small>{word}</small>
                </span>
              ))}
            </div>
          </>
        )}
      </div>

      <div className="card">
        <h2>The app&apos;s own buttons</h2>
        <p className="small muted">
          These replaced the emoji that used to be here. They are drawn inside the app as line art, so they look the
          same on every device and take whichever colours you chose above.
        </p>
        <div className="row wrap gap">
          {(['menu', 'back', 'search', 'lock', 'bench', 'alert', 'close'] as const).map((g) => (
            <span className="glyph-demo" key={g}>
              <Glyph name={g} size={22} />
              <span className="small muted">{g}</span>
            </span>
          ))}
        </div>
      </div>

      <div className="card">
        <h2>Light, dark, or follow the device</h2>
        <label className="field">
          <span className="lbl">When to use which</span>
          <select value={prefs.theme} onChange={(e) => setPrefs({ theme: e.target.value as Prefs['theme'] })}>
            <option value="system">Follow this device</option>
            <option value="light">Always light</option>
            <option value="dark">Always dark</option>
          </select>
        </label>
        <label className="field">
          <span className="lbl">Text size: {Math.round(prefs.fontScale * 100)} %</span>
          <input
            type="range"
            min={0.875}
            max={1.375}
            step={0.125}
            value={prefs.fontScale}
            onChange={(e) => setPrefs({ fontScale: Number(e.target.value) })}
          />
        </label>
      </div>

      <div className="card">
        <h2>Behind the page</h2>
        <p className="small muted">
          A white page is restful for ten minutes and institutional for a year, and you are going to
          have this open for a year. So there is a layer behind everything, and what it draws comes
          out of your own work rather than out of a pattern library. It takes the colour of whichever
          palette you have chosen, it is never printed, and it cannot be clicked &mdash; nothing it
          draws can end up over a number.
        </p>
        <div className="choice-grid">
          {BACKDROPS.map((o) => (
            <button
              type="button"
              key={o.id}
              className={`choice ${prefs.backdrop === o.id ? 'chosen' : ''}`}
              aria-pressed={prefs.backdrop === o.id}
              onClick={() => setPrefs({ backdrop: o.id })}
            >
              <span className="choice-name">
                {o.name}
                {prefs.backdrop === o.id ? ' \u2713' : ''}
              </span>
              <span className="art-sample">
                <Backdrop art={o.id} strength="present" inline />
                {o.id === 'none' && <span className="small muted">&mdash;</span>}
              </span>
              <span className="choice-note">{o.blurb}</span>
            </button>
          ))}
        </div>
        <div className="field">
          <label className="lbl" htmlFor="art-strength">
            How strongly
          </label>
          <select
            id="art-strength"
            value={prefs.backdropStrength}
            onChange={(e) => setPrefs({ backdropStrength: e.target.value as Prefs['backdropStrength'] })}
            disabled={prefs.backdrop === 'none'}
          >
            <option value="faint">Faint &mdash; you have to look for it</option>
            <option value="soft">Soft &mdash; you can see it, it stays out of the way</option>
            <option value="present">Present &mdash; clearly there</option>
          </select>
          <p className="help">
            Even at its strongest it is far too pale to affect reading. If you work outdoors on a
            phone, the faintest setting is the one that disappears.
          </p>
        </div>

        <h2>How screens open</h2>
        <p className="small muted">
          Every screen now opens the way you last left it: which column a list is sorted by and in
          which direction, which tab or bench you were on, which status you were looking at. You do
          not have to set any of it again, and none of it is in your backups &mdash; it is about
          this device, not about your results.
        </p>
        <p className="small muted">
          What a search box holds is the one thing deliberately not kept. It would be your own
          words sitting outside the encryption, and worse, a search box still full when you come
          back hides entries without telling you. Where a status filter is hiding entries, the list
          says so and offers to show them all.
        </p>
        <div className="row wrap gap">
          <button className="ghost" onClick={forget} disabled={kept === 0}>
            {kept === 0
              ? 'No screens are remembered yet'
              : `Start all ${kept} screens fresh`}
          </button>
        </div>
      </div>
    </div>
  );
}
