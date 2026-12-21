import { useEffect, useMemo, useRef, useState } from 'react';
import {
  SCALE_KEY,
  defaultLabel,
  layoutSheet,
  mmPerPixel,
  photoItems,
  savedScales,
  scaleText,
  sheetName,
  type LengthUnit,
  type PhotoItem,
  type Scale,
  type Shot,
} from '../core/photos';
import { formatDate } from '../core/records';
import { Empty, Modal } from '../ui/components';
import { useFileUrl } from '../ui/fields';
import { saveFile } from '../ui/files';
import { toast, useVault, vault } from '../ui/store';

const UNITS: LengthUnit[] = ['mm', 'cm', 'µm'];

/** Loads a stored photo as something canvas can draw. */
function useImage(fileId: string | undefined, mime?: string, name?: string) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    let alive = true;
    setImg(null);
    if (!fileId) return;
    vault.fileUrl({ fileId, name: name ?? '', mime: mime ?? 'image/png', size: 0 }).then((url) => {
      if (!alive || !url) return;
      const image = new Image();
      image.onload = () => alive && setImg(image);
      image.src = url;
    });
    return () => {
      alive = false;
    };
  }, [fileId, mime, name]);
  return img;
}

export function ComparePage() {
  const v = useVault();
  const photos = useMemo(() => photoItems(v), [v, v.getVersion()]);
  const [picked, setPicked] = useState<string[]>([]);
  const [labels, setLabels] = useState<Record<string, string>>({});
  const [calibrating, setCalibrating] = useState<PhotoItem | null>(null);
  const [sheetUrl, setSheetUrl] = useState<string | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => () => {
    if (sheetUrl) URL.revokeObjectURL(sheetUrl);
  }, [sheetUrl]);

  const chosen = picked.map((id) => photos.find((p) => p.fileId === id)).filter(Boolean) as PhotoItem[];
  const uncalibrated = chosen.filter((p) => !p.scale || !mmPerPixel(p.scale));

  if (!photos.length) {
    return (
      <Empty>
        No photos yet.
        <br />
        <span className="small">
          Add photos to your entries — a gel at each time point, a plate, a nasal cast — and they will all show up
          here to be compared.
        </span>
      </Empty>
    );
  }

  const make = async () => {
    setBusy(true);
    try {
      const loaded: { item: PhotoItem; img: HTMLImageElement }[] = [];
      for (const item of chosen) {
        const url = await vault.fileUrl({ fileId: item.fileId, name: item.name, mime: item.mime ?? 'image/png', size: 0 });
        if (!url) continue;
        const img = await new Promise<HTMLImageElement | null>((done) => {
          const i = new Image();
          i.onload = () => done(i);
          i.onerror = () => done(null);
          i.src = url;
        });
        if (img) loaded.push({ item, img });
      }
      if (!loaded.length) throw new Error('none of the photos could be opened');

      const shots: Shot[] = loaded.map(({ item, img }) => ({
        fileId: item.fileId,
        label: labels[item.fileId] ?? defaultLabel(item),
        width: img.naturalWidth,
        height: img.naturalHeight,
        scale: item.scale,
      }));
      const sheet = layoutSheet(shots);
      const canvas = document.createElement('canvas');
      canvas.width = sheet.width;
      canvas.height = sheet.height;
      const g = canvas.getContext('2d');
      if (!g) throw new Error('this browser would not give a drawing surface');
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, sheet.width, sheet.height);
      sheet.shots.forEach((shot, i) => {
        g.drawImage(loaded[i].img, shot.x, shot.y, shot.drawWidth, shot.drawHeight);
        g.strokeStyle = '#c8d3e0';
        g.lineWidth = 2;
        g.strokeRect(shot.x, shot.y, shot.drawWidth, shot.drawHeight);
        g.fillStyle = '#1b2a3a';
        g.font = '500 30px Tinos, Times New Roman, serif';
        g.textAlign = 'center';
        g.fillText(shot.label, shot.x + shot.drawWidth / 2, sheet.height - (sheet.bar ? 80 : 56), shot.drawWidth);
      });
      if (sheet.bar) {
        const y = sheet.height - 42;
        const x = sheet.width - 24 - sheet.bar.pixels;
        g.fillStyle = '#1b2a3a';
        g.fillRect(x, y, sheet.bar.pixels, 10);
        g.font = '500 26px Tinos, Times New Roman, serif';
        g.textAlign = 'center';
        g.fillText(sheet.bar.text, x + sheet.bar.pixels / 2, y - 10);
      } else if (sheet.warning) {
        g.fillStyle = '#9a3412';
        g.font = '500 26px Tinos, Times New Roman, serif';
        g.textAlign = 'left';
        g.fillText(sheet.warning, 24, sheet.height - 20);
      }
      const out = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png'));
      if (!out) throw new Error('the picture could not be made');
      if (sheetUrl) URL.revokeObjectURL(sheetUrl);
      setBlob(out);
      setSheetUrl(URL.createObjectURL(out));
    } catch (e) {
      toast(`Could not make the comparison: ${(e as Error).message}`, { kind: 'error' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <h1>Compare photos side by side</h1>
      <p className="small muted">
        Puts your photos next to each other at the same magnification, with one scale bar, so a change in size is
        real and not just how close the camera was. Everything happens on this device.
      </p>

      <div className="card">
        <h2>Choose the photos</h2>
        <p className="small muted">They are listed oldest first, so ticking them in order gives you a time course.</p>
        {photos.map((p) => {
          const on = picked.includes(p.fileId);
          return (
            <label className="check" key={p.fileId}>
              <input
                type="checkbox"
                checked={on}
                onChange={(e) =>
                  setPicked((old) => (e.target.checked ? [...old, p.fileId] : old.filter((id) => id !== p.fileId)))
                }
              />
              <span className="row" style={{ gap: '0.5rem', alignItems: 'center' }}>
                <Thumb item={p} />
                <span>
                  {p.date ? <strong>{formatDate(p.date)}</strong> : <strong>{p.recordTitle}</strong>}{' '}
                  <span className="small muted">
                    {p.name} · {p.section}
                    {p.date ? ` · ${p.recordTitle}` : ''}
                  </span>
                  <br />
                  <span className="small">
                    {p.scale && mmPerPixel(p.scale) ? `📏 ${scaleText(p.scale)}` : '📏 not calibrated yet'}
                  </span>
                </span>
              </span>
            </label>
          );
        })}
      </div>

      {chosen.length > 0 && (
        <div className="card">
          <h2>What to write under each one</h2>
          {chosen.map((p) => (
            <div key={p.fileId} className="row" style={{ gap: '0.5rem', alignItems: 'flex-end', flexWrap: 'wrap' }}>
              <label className="field" style={{ flex: 1, minWidth: '12rem' }}>
                <span className="lbl">{p.name}</span>
                <input
                  type="text"
                  value={labels[p.fileId] ?? defaultLabel(p)}
                  onChange={(e) => setLabels((old) => ({ ...old, [p.fileId]: e.target.value }))}
                />
              </label>
              <button onClick={() => setCalibrating(p)}>
                {p.scale ? 'Change the scale' : 'Set the scale'}
              </button>
            </div>
          ))}
        </div>
      )}

      {chosen.length > 0 && uncalibrated.length > 0 && (
        <div className="banner warn">
          <div>
            <strong>
              {uncalibrated.length} photo{uncalibrated.length === 1 ? '' : 's'} still need
              {uncalibrated.length === 1 ? 's' : ''} a scale
            </strong>
            <div className="small">
              Until every photo is calibrated the picture is marked “not to scale”, because the sizes cannot honestly
              be compared. Press “Set the scale”, click the two ends of something you know the size of, and type what
              it measures.
            </div>
          </div>
        </div>
      )}

      <div className="row" style={{ gap: '0.5rem', flexWrap: 'wrap' }}>
        <button className="primary" onClick={make} disabled={busy || chosen.length < 1}>
          {busy ? 'Making the picture…' : 'Make the comparison picture'}
        </button>
        {blob && sheetUrl && (
          <>
            <a className="btn" href={sheetUrl} target="_blank" rel="noreferrer">
              Open it full size
            </a>
            <button onClick={() => void saveFile(blob, sheetName(chosen.map((p) => labels[p.fileId] ?? defaultLabel(p))), 'image/png')}>
              Save the picture
            </button>
          </>
        )}
      </div>

      {sheetUrl && (
        <div className="card" style={{ marginTop: '0.75rem' }}>
          <h2>The comparison</h2>
          <img src={sheetUrl} alt="The photos side by side" style={{ width: '100%', borderRadius: '6px' }} />
          <p className="small muted">
            Save it, then add it to a chapter as a figure — the thesis builder will number it and write its caption.
          </p>
        </div>
      )}

      {calibrating && (
        <Calibrate
          item={calibrating}
          onClose={() => setCalibrating(null)}
        />
      )}
    </div>
  );
}

function Thumb({ item }: { item: PhotoItem }) {
  const url = useFileUrl({ fileId: item.fileId, name: item.name, mime: item.mime ?? 'image/png', size: 0 });
  return url ? (
    <img src={url} alt="" style={{ width: 52, height: 52, objectFit: 'cover', borderRadius: 4, flex: '0 0 auto' }} />
  ) : (
    <span style={{ width: 52, height: 52, flex: '0 0 auto' }} />
  );
}

/** Click the two ends of something you know the size of, then say how long it is. */
function Calibrate({ item, onClose }: { item: PhotoItem; onClose: () => void }) {
  const img = useImage(item.fileId, item.mime, item.name);
  const box = useRef<HTMLDivElement | null>(null);
  const [points, setPoints] = useState<{ x: number; y: number }[]>(
    item.scale ? [{ x: item.scale.ax, y: item.scale.ay }, { x: item.scale.bx, y: item.scale.by }] : [],
  );
  const [length, setLength] = useState(String(item.scale?.length ?? 10));
  const [unit, setUnit] = useState<LengthUnit>(item.scale?.unit ?? 'mm');

  const click = (e: React.MouseEvent<HTMLImageElement>) => {
    const rect = (e.target as HTMLImageElement).getBoundingClientRect();
    const natural = img?.naturalWidth ?? rect.width;
    const ratio = natural / rect.width;
    const point = { x: Math.round((e.clientX - rect.left) * ratio), y: Math.round((e.clientY - rect.top) * ratio) };
    setPoints((old) => (old.length >= 2 ? [point] : [...old, point]));
  };

  const scale: Scale | null =
    points.length === 2 && Number(length) > 0
      ? { ax: points[0].x, ay: points[0].y, bx: points[1].x, by: points[1].y, length: Number(length), unit }
      : null;
  const mmpp = scale ? mmPerPixel(scale) : null;

  const save = async () => {
    const rec = vault.get(item.recordId);
    if (!rec || !scale) return;
    const scales = { ...savedScales(rec), [item.fileId]: scale };
    await vault.update(rec, { ...rec.data, [SCALE_KEY]: scales as never }, 'Set the scale of a photo');
    toast('Scale saved for this photo');
    onClose();
  };

  const clear = async () => {
    const rec = vault.get(item.recordId);
    if (!rec) return;
    const scales = savedScales(rec);
    delete scales[item.fileId];
    await vault.update(rec, { ...rec.data, [SCALE_KEY]: scales as never }, 'Removed the scale of a photo');
    setPoints([]);
    onClose();
  };

  const url = useFileUrl({ fileId: item.fileId, name: item.name, mime: item.mime ?? 'image/png', size: 0 });
  const shown = box.current?.querySelector('img')?.getBoundingClientRect();
  const ratio = img && shown ? shown.width / img.naturalWidth : 1;

  return (
    <Modal onClose={onClose}>
      <h2>Set the scale</h2>
      <p className="small">
        Click <strong>one end</strong> of something you know the size of — a ruler mark, the width of the vial, the
        bar on a micrograph — then click the <strong>other end</strong>. Then type how long it really is.
      </p>
      <div ref={box} style={{ position: 'relative', lineHeight: 0 }}>
        {url && <img src={url} alt={item.name} onClick={click} style={{ width: '100%', cursor: 'crosshair', borderRadius: 6 }} />}
        {points.map((p, i) => (
          <span
            key={i}
            style={{
              position: 'absolute',
              left: `${p.x * ratio - 7}px`,
              top: `${p.y * ratio - 7}px`,
              width: 14,
              height: 14,
              borderRadius: '50%',
              border: '2px solid #e03131',
              background: 'rgba(255,255,255,0.6)',
            }}
          />
        ))}
      </div>
      <p className="small muted">
        {points.length === 0
          ? 'Nothing marked yet — click the first end.'
          : points.length === 1
            ? 'One end marked — click the other.'
            : `Marked: ${Math.round(Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y))} pixels apart. Click again to start over.`}
      </p>
      <div className="row" style={{ gap: '0.5rem', alignItems: 'flex-end' }}>
        <label className="field" style={{ flex: 1 }}>
          <span className="lbl">That distance is</span>
          <input type="number" step="any" min="0" value={length} onChange={(e) => setLength(e.target.value)} />
        </label>
        <label className="field">
          <span className="lbl">Unit</span>
          <select value={unit} onChange={(e) => setUnit(e.target.value as LengthUnit)}>
            {UNITS.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </label>
      </div>
      {mmpp && (
        <p className="small">
          One pixel of this photo is {Number(mmpp.toPrecision(3))} mm, so the whole photo is about{' '}
          {Number(((img?.naturalWidth ?? 0) * mmpp).toPrecision(3))} mm across.
        </p>
      )}
      <div className="row" style={{ gap: '0.5rem', flexWrap: 'wrap' }}>
        <button className="primary" onClick={save} disabled={!mmpp}>
          Save the scale
        </button>
        {item.scale && <button onClick={clear}>Remove the scale</button>}
        <button onClick={onClose}>Close</button>
      </div>
    </Modal>
  );
}
