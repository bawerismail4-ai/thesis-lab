import { useMemo, useState } from 'react';
import { figureSources, type FigureSource } from '../core/figureSources';
import {
  barFigure,
  caption as captionText,
  captionGaps,
  profileFigure,
  type CaptionInput,
} from '../export/figures';
import { pngSize, svgToPng, THESIS_DPI } from '../export/raster';
import { toast, useVault } from '../ui/store';
import { parseNum } from '../ui/fields';
import { axisGaps } from '../calc/axisCheck';

/**
 * What is wrong with this figure's axes.
 *
 * The labels themselves are built from the field definition, so a figure can
 * never mix two units and the unit on the axis is always the one the numbers
 * are stored in. What nothing checked until now is whether there is a unit at
 * all, and whether what is written is one - and an axis with no unit is the
 * first thing an examiner circles, while looking perfectly finished on screen.
 */
function AxisNotes({ src }: { src: FigureSource }) {
  const gaps = axisGaps(src);
  if (!gaps.length) return null;
  return (
    <div className="banner warn">
      <strong>{gaps.length === 1 ? 'An axis needs attention' : 'Both axes need attention'}</strong>
      <ul className="list">
        {gaps.map((g) => (
          <li key={g.axis}>
            {g.message}
            {g.suggestions && <> Did you mean {g.suggestions.join(' or ')}?</>}
          </li>
        ))}
      </ul>
      <p className="small muted">
        Set the unit on the field itself, in Settings &rarr; Sections &amp; fields, and every figure drawn
        from it picks it up.
      </p>
    </div>
  );
}

export function svgFor(src: FigureSource): string {
  if (src.kind === 'profile') return profileFigure(src.series ?? [], src.xLabel, src.yLabel);
  return barFigure(src.bars ?? [], src.yLabel);
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

const safeName = (s: string) => s.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'figure';

export function FiguresPage() {
  const v = useVault();
  const sources = useMemo(() => figureSources(v), [v]);
  const settings = v.settings();
  const stored = settings.figureCaptions ?? {};
  const [busy, setBusy] = useState(false);

  const setCaption = async (id: string, next: CaptionInput) => {
    await v.saveSettings({ ...settings, figureCaptions: { ...stored, [id]: next } });
  };

  const saveOne = async (src: FigureSource, number: number) => {
    const svg = svgFor(src);
    if (!svg) return;
    setBusy(true);
    try {
      const blob = await svgToPng(svg);
      download(blob, `figure-${number}-${safeName(src.title)}.png`);
      toast('Figure saved. Paste it into your thesis and copy the caption under it.');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'The figure could not be saved.', { kind: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const saveAll = async () => {
    setBusy(true);
    try {
      for (let i = 0; i < sources.length; i++) {
        const svg = svgFor(sources[i]!);
        if (!svg) continue;
        const blob = await svgToPng(svg);
        download(blob, `figure-${i + 1}-${safeName(sources[i]!.title)}.png`);
        // A pause between downloads, or a browser treats the run as a popup
        // storm and silently drops all but the first.
        await new Promise((r) => setTimeout(r, 350));
      }
      toast(`${sources.length} figures saved.`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <h1>Figures</h1>
      <p className="muted">
        Every figure your recorded readings can make, drawn from the readings themselves. Change a measurement and the
        figure changes with it — which is the point: a chart drawn once in a spreadsheet and never redrawn is how a
        thesis ends up with figures that no longer match its tables.
      </p>

      {sources.length === 0 ? (
        <div className="card">
          <h2>Nothing to draw yet</h2>
          <p>
            A figure needs either a <strong>series</strong> field with at least two time points — a release or
            permeation profile — or a <strong>number</strong> or <strong>replicates</strong> field filled in on at least
            two entries, so there is something to compare.
          </p>
          <p className="small muted">
            One value is not a figure; it is a number, and it belongs in the text. The app will not draw a chart of a
            single bar.
          </p>
        </div>
      ) : (
        <>
          <div className="card">
            <p className="small">
              {sources.length} {sources.length === 1 ? 'figure' : 'figures'} available. Each is saved as a PNG about{' '}
              {pngSize(svgFor(sources[0]!)).inches} inches wide at {THESIS_DPI} dots per inch, which is what a thesis
              printer asks for.
            </p>
            <button type="button" className="primary" onClick={saveAll} disabled={busy}>
              {busy ? 'Saving…' : `Save all ${sources.length} as PNG`}
            </button>
          </div>

          {sources.map((src, i) => {
            const number = i + 1;
            const c: CaptionInput = stored[src.id] ?? src.suggested;
            const svg = svgFor(src);
            const gaps = captionGaps(c);
            return (
              <div className="card" key={src.id}>
                <h2>
                  Figure {number}: {src.title}
                </h2>
                {svg ? (
                  <div className="figure-preview" dangerouslySetInnerHTML={{ __html: svg }} />
                ) : (
                  <p className="small muted">Not enough readings to draw this one yet.</p>
                )}

                <p className="found-line">{captionText(number, c)}</p>

                <AxisNotes src={src} />

                <label className="field">
                  <span className="lbl">What the figure shows</span>
                  <input
                    type="text"
                    value={c.what}
                    onChange={(e) => setCaption(src.id, { ...c, what: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span className="lbl">Conditions</span>
                  <span className="small muted">The medium, the temperature, the apparatus</span>
                  <input
                    type="text"
                    value={c.conditions ?? ''}
                    placeholder="in simulated nasal fluid at 34 °C, Franz cell"
                    onChange={(e) => setCaption(src.id, { ...c, conditions: e.target.value })}
                  />
                </label>
                <div className="row wrap gap">
                  <label className="field">
                    <span className="lbl">Replicates (n)</span>
                    <input
                      type="text"
                      value={c.n == null ? '' : String(c.n)}
                      onChange={(e) => setCaption(src.id, { ...c, n: parseNum(e.target.value) })}
                    />
                  </label>
                  <label className="field">
                    <span className="lbl">The error bars are</span>
                    <select
                      value={c.spread ?? 'none'}
                      onChange={(e) => setCaption(src.id, { ...c, spread: e.target.value as CaptionInput['spread'] })}
                    >
                      <option value="sd">Standard deviation</option>
                      <option value="sem">Standard error of the mean</option>
                      <option value="none">No error bars</option>
                    </select>
                  </label>
                </div>
                <label className="field">
                  <span className="lbl">Anything a reader must know</span>
                  <input
                    type="text"
                    value={c.note ?? ''}
                    placeholder="One replicate excluded; the cell leaked"
                    onChange={(e) => setCaption(src.id, { ...c, note: e.target.value })}
                  />
                </label>

                {gaps.length > 0 && (
                  <div className="rule-box">
                    {gaps.map((g) => (
                      <p className="small warn-text" key={g}>
                        {g}
                      </p>
                    ))}
                  </div>
                )}

                {src.n == null && (
                  <p className="small muted">
                    The replicate count is not the same at every point in this figure, so the app has not filled n in
                    for you. Say in the caption what it varied between, or say it per point.
                  </p>
                )}

                <div className="row wrap gap">
                  <button type="button" onClick={() => saveOne(src, number)} disabled={busy || !svg}>
                    Save as PNG
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(captionText(number, c));
                        toast('Caption copied.');
                      } catch {
                        toast('This browser would not let the app use the clipboard.', { kind: 'error' });
                      }
                    }}
                  >
                    Copy the caption
                  </button>
                </div>
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}
