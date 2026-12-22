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

import { Icon, monogram } from '../ui/Icon';
import { Glyph } from '../ui/Glyph';
import { usePrefs } from '../ui/store';
import type { Prefs } from '../core/prefs';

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

const ICONS: { id: Prefs['icons']; name: string; note: string }[] = [
  {
    id: 'symbol',
    name: 'Symbols',
    note: 'The emoji the app shipped with. Quick to pick out, but drawn by your operating system, so they differ between a phone and a laptop.',
  },
  {
    id: 'mono',
    name: 'Initials',
    note: 'Each section\u2019s initials in a small tinted square. Consistent everywhere, and a section you invent gets one automatically.',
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
          {LIGHT.map((t) => (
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
          {DARK.map((t) => (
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
        {prefs.icons === 'mono' && (
          <p className="small muted">
            Initials are worked out from each section&apos;s name, so &ldquo;Drug content&rdquo; becomes{' '}
            <strong>{monogram('Drug content')}</strong> and &ldquo;Rheology&rdquo; becomes{' '}
            <strong>{monogram('Rheology')}</strong>. Rename a section and its square follows.
          </p>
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
    </div>
  );
}
