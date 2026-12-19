import { useEffect, useMemo, useRef, useState } from 'react';
import { formatDate, todayISO } from '../core/records';
import type { FileRef, Rec, SectionSchema } from '../core/types';
import { CorrectingText } from '../ui/autocorrect';
import { Empty, Modal } from '../ui/components';
import { Files, Photos, useFileUrl } from '../ui/fields';
import { formatBytes, pickFile, shrinkImage } from '../ui/files';
import { ImageEditor } from '../ui/ImageEditor';
import { canRecord, clockTime, VoiceRecorder, voiceFileName } from '../ui/recorder';
import { href, useRoute } from '../ui/router';
import { toast, useVault, vault } from '../ui/store';
import { live, useLive } from '../net/live';
import { LinkPanel } from './SupervisorLink';

const SPEAKERS = ['Me', 'Supervisor'] as const;
type Speaker = (typeof SPEAKERS)[number];

/** The conversation section: anything with a "From: Me / Supervisor" field. */
function chatSchema(schemas: SectionSchema[]): SectionSchema | undefined {
  return (
    schemas.find((s) => s.id === 'supervisor') ??
    schemas.find((s) => s.fields.some((f) => f.type === 'select' && (f.options ?? []).includes('Supervisor')))
  );
}

const timeNow = () => new Date().toTimeString().slice(0, 5);

export function SupervisorPage() {
  const v = useVault();
  const { link, status } = useLive();
  const route = useRoute();
  const joinCode = route.query.get('join') ?? undefined;
  const schema = chatSchema(v.schemas());
  const [who, setWho] = useState<Speaker>('Me');
  const [text, setText] = useState('');
  const [photos, setPhotos] = useState<FileRef[]>([]);
  const [files, setFiles] = useState<FileRef[]>([]);
  const [voice, setVoice] = useState<FileRef[]>([]);
  const [editing, setEditing] = useState<Rec | null>(null);
  const [sending, setSending] = useState(false);
  const bottom = useRef<HTMLDivElement | null>(null);

  const messages = useMemo(() => {
    if (!schema) return [];
    return [...v.list(schema.id)].sort((a, b) => {
      const key = (r: Rec) => `${String(r.data.date ?? '')} ${String(r.data.time ?? '')}`;
      return key(a).localeCompare(key(b)) || a.createdAt - b.createdAt;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schema, v, v.getVersion()]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'end' });
  }, [messages.length]);

  useEffect(() => {
    // Make sure the live chat knows which section the messages live in.
    if (schema) void live.load(vault, schema.id);
  }, [schema]);

  if (!schema) {
    return (
      <Empty>
        The conversation section is not added yet.
        <br />
        <span className="small">
          Open <a href="#/sections">Add / edit sections</a> → <strong>+ Add a ready-made section</strong> →{' '}
          <strong>💬 Supervisor</strong>.
        </span>
      </Empty>
    );
  }

  const canSend = text.trim() !== '' || photos.length > 0 || files.length > 0 || voice.length > 0;

  const send = async () => {
    if (!canSend || sending) return;
    setSending(true);
    try {
      const rec = await v.create(
        schema.id,
        {
          who,
          text: text.trim(),
          date: todayISO(),
          time: timeNow(),
          photos,
          files,
          voice,
          needsReply: who === 'Supervisor',
        },
        `Message from ${who}`,
      );
      if (who === 'Me' && link) void live.send(rec);
      setText('');
      setPhotos([]);
      setFiles([]);
      setVoice([]);
    } catch (e) {
      toast(`Could not save the message: ${(e as Error).message}`, { kind: 'error' });
    } finally {
      setSending(false);
    }
  };

  let lastDay = '';
  return (
    <div className="chat-page">
      <LinkPanel joinFromLink={joinCode} />
      {!link && (
        <div className="banner info small">
          <div>
            While the live chat is off, write what your supervisor says here yourself, and use <strong>PDF</strong> on
            the section page to send the whole thread.
          </div>
        </div>
      )}

      <div className="chat">
        {messages.length === 0 && <p className="muted small">No messages yet. Write the first one below.</p>}
        {messages.map((m) => {
          const day = String(m.data.date ?? '');
          const newDay = day !== lastDay;
          lastDay = day;
          return (
            <div key={m.id}>
              {newDay && day && <div className="chat-day">{formatDate(day)}</div>}
              <Bubble
                rec={m}
                schema={schema}
                onEdit={() => setEditing(m)}
                live={!!link}
                peerName={link?.peerName ?? 'Supervisor'}
              />
            </div>
          );
        })}
        <div ref={bottom} />
      </div>

      <div className="composer card">
        <div className="row">
          {SPEAKERS.map((s) => (
            <button key={s} className={who === s ? 'primary small' : 'small'} onClick={() => setWho(s)}>
              {s === 'Me' ? '🙋 Me' : `👩‍🏫 ${link?.peerName ?? 'Supervisor'}`}
            </button>
          ))}
          <span className="small muted grow" style={{ textAlign: 'right' }}>
            {link
              ? who === 'Me'
                ? status.state === 'online'
                  ? 'goes to your supervisor'
                  : 'sent when you are back online'
                : 'written down by you, not sent'
              : `saved as ${who === 'Me' ? 'your' : 'their'} message`}
          </span>
        </div>
        <CorrectingText
          multiline
          rows={3}
          value={text}
          onChange={setText}
          placeholder={who === 'Me' ? 'Write your note or question…' : 'Write down what your supervisor said…'}
        />
        <Attachments
          photos={photos}
          files={files}
          voice={voice}
          setPhotos={setPhotos}
          setFiles={setFiles}
          setVoice={setVoice}
        />
        <div className="row">
          <button className="primary grow" onClick={send} disabled={!canSend || sending}>
            {sending ? 'Saving…' : link && who === 'Me' ? '➤ Send' : '➤ Add to the conversation'}
          </button>
          <a className="btn" href={href('s', schema.id)} title="All messages as a normal section">
            📄
          </a>
        </div>
      </div>

      {editing && <EditMessage rec={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function Bubble({
  rec,
  schema,
  onEdit,
  live: liveOn,
  peerName,
}: {
  rec: Rec;
  schema: SectionSchema;
  onEdit: () => void;
  live: boolean;
  peerName: string;
}) {
  const v = useVault();
  const mine = rec.data.who !== 'Supervisor';
  const photos = (rec.data.photos as FileRef[]) ?? [];
  const files = (rec.data.files as FileRef[]) ?? [];
  const voice = (rec.data.voice as FileRef[]) ?? [];

  const makeTask = async () => {
    const tasks = v.schema('meetings');
    if (!tasks) {
      toast('Add the “Meetings & tasks” section first.', { kind: 'error' });
      return;
    }
    const title = String(rec.data.text ?? '').split('\n')[0].slice(0, 80) || 'Follow up with supervisor';
    await v.create(
      tasks.id,
      { title, kind: 'Task', date: todayISO(), status: 'To do', notes: String(rec.data.text ?? ''), who: 'Supervisor' },
      'Task from the conversation',
    );
    toast('Added to your tasks.', { undo: true });
  };

  const remove = async () => {
    if (!window.confirm('Delete this message? (You can undo it.)')) return;
    if (liveOn && mine) await live.withdraw(rec);
    await v.remove(rec.id, 'Message deleted');
    toast('Deleted', { undo: true });
  };

  return (
    <div className={`bubble ${mine ? 'mine' : 'theirs'}`}>
      <div className="small muted spread">
        <span>
          {mine ? 'Me' : peerName} · {String(rec.data.time ?? '')}
          {liveOn && mine && <span className="sent"> {rec.data._sent ? '✓ sent' : '⏳ waiting'}</span>}
        </span>
        {rec.data.needsReply ? <span className="chip warn">needs a reply</span> : null}
      </div>
      {String(rec.data.text ?? '') && <p className="bubble-text">{String(rec.data.text)}</p>}
      {photos.length > 0 && <Photos value={photos} />}
      {files.length > 0 && <Files value={files} />}
      {voice.map((f) => (
        <VoiceNote key={f.fileId} fileRef={f} />
      ))}
      <div className="row bubble-actions">
        <button className="ghost small" onClick={onEdit}>
          ✏️ Edit
        </button>
        <button className="ghost small" onClick={makeTask}>
          ☑️ Make a task
        </button>
        <a className="ghost small btn" href={href('s', schema.id, 'r', rec.id)}>
          Open
        </a>
        <button className="ghost small" onClick={remove}>
          🗑
        </button>
      </div>
    </div>
  );
}

/** Playing a voice note (decrypted only while the app is open). */
export function VoiceNote({ fileRef }: { fileRef: FileRef }) {
  const url = useFileUrl(fileRef);
  if (!url) return <span className="small muted">🎤 {fileRef.name}</span>;
  return (
    <div className="voice-note">
      <audio controls src={url} preload="metadata" />
      <span className="small muted">
        🎤 {fileRef.name} · {formatBytes(fileRef.size)}
      </span>
    </div>
  );
}

/** Pictures, files and voice notes waiting to be added to a message. */
function Attachments({
  photos,
  files,
  voice,
  setPhotos,
  setFiles,
  setVoice,
}: {
  photos: FileRef[];
  files: FileRef[];
  voice: FileRef[];
  setPhotos: (v: FileRef[]) => void;
  setFiles: (v: FileRef[]) => void;
  setVoice: (v: FileRef[]) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [edit, setEdit] = useState<{ ref: FileRef; index: number } | null>(null);
  const [recorder] = useState(() => new VoiceRecorder());
  const [recordingFor, setRecordingFor] = useState(0);

  useEffect(() => {
    if (!recordingFor) return;
    const t = setInterval(() => setRecordingFor((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [recordingFor]);

  const addPhotos = async () => {
    const picked = await pickFile('image/*', true);
    if (!picked.length) return;
    setBusy(true);
    try {
      const refs: FileRef[] = [];
      for (const f of picked) {
        const { bytes, mime } = await shrinkImage(f);
        refs.push(await vault.putFile(bytes, f.name.replace(/\.(heic|heif|png|webp)$/i, '.jpg'), mime));
      }
      setPhotos([...photos, ...refs]);
    } catch (e) {
      toast(`Could not add the picture: ${(e as Error).message}`, { kind: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const addFiles = async () => {
    const picked = await pickFile('', true);
    if (!picked.length) return;
    setBusy(true);
    try {
      const refs: FileRef[] = [];
      for (const f of picked) refs.push(await vault.putFile(await f.arrayBuffer(), f.name, f.type || 'application/octet-stream'));
      setFiles([...files, ...refs]);
    } catch (e) {
      toast(`Could not add the file: ${(e as Error).message}`, { kind: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const startVoice = async () => {
    try {
      await recorder.start();
      setRecordingFor(1);
    } catch (e) {
      toast(`Could not use the microphone: ${(e as Error).message}`, { kind: 'error' });
    }
  };

  const stopVoice = async () => {
    try {
      const rec = await recorder.stop();
      setRecordingFor(0);
      const ref = await vault.putFile(rec.bytes, voiceFileName(rec.mime), rec.mime || 'audio/webm');
      setVoice([...voice, { ...ref, name: `${ref.name} (${clockTime(rec.seconds)})` }]);
    } catch (e) {
      setRecordingFor(0);
      toast(`Could not save the voice note: ${(e as Error).message}`, { kind: 'error' });
    }
  };

  return (
    <div className="attach">
      {photos.length > 0 && (
        <div className="photos">
          {photos.map((f, i) => (
            <div key={f.fileId} className="attach-photo">
              <Photos value={[f]} onChange={() => setPhotos(photos.filter((_, j) => j !== i))} editable={false} />
              <div className="row">
                <button className="ghost small" onClick={() => setEdit({ ref: f, index: i })}>
                  ✏️ Edit picture
                </button>
                <button className="ghost small" onClick={() => setPhotos(photos.filter((_, j) => j !== i))}>
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      {files.length > 0 && <Files value={files} onChange={setFiles} editable={false} />}
      {files.length > 0 && (
        <button className="ghost small" onClick={() => setFiles([])}>
          Remove files
        </button>
      )}
      {voice.map((f, i) => (
        <div key={f.fileId} className="row">
          <VoiceNote fileRef={f} />
          <button className="ghost small" onClick={() => setVoice(voice.filter((_, j) => j !== i))}>
            Remove
          </button>
        </div>
      ))}
      <div className="row" style={{ flexWrap: 'wrap' }}>
        <button className="small" onClick={addPhotos} disabled={busy}>
          📷 Picture
        </button>
        <button className="small" onClick={addFiles} disabled={busy}>
          📎 File
        </button>
        {canRecord() &&
          (recordingFor ? (
            <>
              <button className="small danger" onClick={stopVoice}>
                ⏹ Stop ({clockTime(recordingFor)})
              </button>
              <button
                className="ghost small"
                onClick={() => {
                  recorder.cancel();
                  setRecordingFor(0);
                }}
              >
                Cancel
              </button>
            </>
          ) : (
            <button className="small" onClick={startVoice}>
              🎤 Voice note
            </button>
          ))}
      </div>
      {edit && (
        <ImageEditor
          fileRef={edit.ref}
          onClose={() => setEdit(null)}
          onDone={(ref) => {
            setPhotos(photos.map((p, j) => (j === edit.index ? ref : p)));
            setEdit(null);
          }}
        />
      )}
    </div>
  );
}

/** Changing a message after it was added. */
function EditMessage({ rec, onClose }: { rec: Rec; onClose: () => void }) {
  const v = useVault();
  const [text, setText] = useState(String(rec.data.text ?? ''));
  const [who, setWho] = useState<Speaker>((rec.data.who as Speaker) ?? 'Me');
  const [needsReply, setNeedsReply] = useState(!!rec.data.needsReply);
  const [photos, setPhotos] = useState<FileRef[]>((rec.data.photos as FileRef[]) ?? []);
  const [edit, setEdit] = useState<{ ref: FileRef; index: number } | null>(null);

  const { link } = useLive();
  const save = async () => {
    await v.update(rec, { ...rec.data, text, who, needsReply, photos }, 'Message edited');
    const now = v.get(rec.id);
    // With the live chat on, my own messages are corrected on the other side too.
    if (link && now && !now.data._in) {
      const shared = !!now.data._sent || now.createdAt >= link.createdAt;
      if (who === 'Me' && shared) void live.send(now);
      if (who !== 'Me' && now.data._sent) void live.withdraw(now);
    }
    toast('Message changed', { undo: true });
    onClose();
  };

  return (
    <Modal onClose={onClose}>
      <h2>Edit message</h2>
      <div className="row">
        {SPEAKERS.map((s) => (
          <button key={s} className={who === s ? 'primary small' : 'small'} onClick={() => setWho(s)}>
            {s}
          </button>
        ))}
      </div>
      <label className="field">
        <span className="lbl">Message</span>
        <CorrectingText multiline rows={5} value={text} onChange={setText} />
      </label>
      {photos.length > 0 && (
        <div className="photos">
          {photos.map((f, i) => (
            <div key={f.fileId} className="attach-photo">
              <Photos value={[f]} />
              <button className="ghost small" onClick={() => setEdit({ ref: f, index: i })}>
                ✏️ Edit picture
              </button>
            </div>
          ))}
        </div>
      )}
      <label className="check">
        <input type="checkbox" checked={needsReply} onChange={(e) => setNeedsReply(e.target.checked)} />
        <span>Needs a reply</span>
      </label>
      <div className="row">
        <button className="primary" onClick={save}>
          Save
        </button>
        <button onClick={onClose}>Cancel</button>
      </div>
      {edit && (
        <ImageEditor
          fileRef={edit.ref}
          onClose={() => setEdit(null)}
          onDone={(ref) => {
            setPhotos(photos.map((p, j) => (j === edit.index ? ref : p)));
            setEdit(null);
          }}
        />
      )}
    </Modal>
  );
}
