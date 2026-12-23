import { useEffect, useMemo, useRef, useState } from 'react';
import { formatDate, todayISO } from '../core/records';
import type { FileRef, Rec, SectionSchema } from '../core/types';
import { CorrectingText } from '../ui/autocorrect';
import { Empty, explainError, Modal } from '../ui/components';
import { Files, Photos, useFileUrl } from '../ui/fields';
import { formatBytes, nameForMime, pickFile, shrinkImage } from '../ui/files';
import { ImageEditor } from '../ui/ImageEditor';
import { canRecord, clockTime, VoiceRecorder, voiceFileName } from '../ui/recorder';
import { href, useRoute } from '../ui/router';
import { toast, useVault, vault } from '../ui/store';
import {
  FILTERS,
  hasAttachment,
  initialsOf,
  KIND_CHIP,
  KINDS,
  matchesChat,
  messageSummary,
  parentOf,
  type ChatFilter,
  type Kind,
} from '../core/conversation';
import { live, useLive } from '../net/live';
import { LinkPanel } from './SupervisorLink';
import { MessageFileCard } from '../ui/MessageFileCard';
import { useRemembered } from '../core/remember';

const SPEAKERS = ['Me', 'Supervisor'] as const;
type Speaker = (typeof SPEAKERS)[number];

/**
 * The little round avatar. No faces and no figures: a person's name is the
 * only thing the app knows about them, and a picked emoji would be a guess
 * about who they are. Initials say who wrote the message and nothing else.
 */
function Avatar({ name, mine }: { name: string; mine?: boolean }) {
  return (
    <span className={`avatar ${mine ? 'mine' : 'theirs'}`} aria-hidden="true">
      {initialsOf(name)}
    </span>
  );
}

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
  const [kind, setKind] = useState<Kind>('Message');
  const [replyTo, setReplyTo] = useState<Rec | null>(null);
  const [topics, setTopics] = useState('');
  const [showTopics, setShowTopics] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filter, setFilter] = useRemembered<ChatFilter>('supervisor.filter', 'all', {
    // Taken from the list the buttons are built from, not written out again:
    // a hand-copied list goes stale the moment a filter is added, and the
    // symptom is a filter that silently refuses to be remembered.
    valid: (k) => FILTERS.some((f) => f.id === k),
  });
  const [query, setQuery] = useState('');
  const [topicPick, setTopicPick] = useState('');
  const [found, setFound] = useState('');
  const bottom = useRef<HTMLDivElement | null>(null);
  const composer = useRef<HTMLDivElement | null>(null);

  const messages = useMemo(() => {
    if (!schema) return [];
    return [...v.list(schema.id)].sort((a, b) => {
      const key = (r: Rec) => `${String(r.data.date ?? '')} ${String(r.data.time ?? '')}`;
      return key(a).localeCompare(key(b)) || a.createdAt - b.createdAt;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schema, v, v.getVersion()]);

  const shown = useMemo(() => messages.filter((m) => matchesChat(m, filter, query, topicPick)), [messages, filter, query, topicPick]);
  const allTopics = useMemo(() => {
    const seen = new Map<string, number>();
    for (const m of messages) {
      for (const t of Array.isArray(m.data.topic) ? (m.data.topic as string[]) : []) {
        const key = t.trim();
        if (key) seen.set(key, (seen.get(key) ?? 0) + 1);
      }
    }
    return [...seen.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [messages]);
  const counts = useMemo(
    () => ({
      reply: messages.filter((m) => m.data.needsReply === true).length,
      starred: messages.filter((m) => m.data.starred === true).length,
      decisions: messages.filter((m) => m.data.kind === 'Decision').length,
      questions: messages.filter((m) => m.data.kind === 'Question').length,
      attachments: messages.filter(hasAttachment).length,
      all: messages.length,
    }),
    [messages],
  );
  const filtering = filter !== 'all' || query.trim() !== '' || topicPick !== '';

  useEffect(() => {
    if (!filtering) bottom.current?.scrollIntoView({ block: 'end' });
  }, [messages.length, filtering]);

  /** Scroll to the message a reply answers and flash it. */
  const jumpTo = (id: string) => {
    setFilter('all');
    setQuery('');
    setTopicPick('');
    setFound(id);
    setTimeout(() => {
      document.getElementById(`msg-${id}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }, 30);
    setTimeout(() => setFound(''), 2600);
  };

  useEffect(() => {
    // Make sure the live chat knows which section the messages live in.
    if (schema) void live.load(vault, schema.id);
  }, [schema]);

  useEffect(() => {
    // The box you write in is stuck to the bottom of the screen, and so is the
    // little message that pops up after an action. Measure the box and lift
    // the pop-up above it, so it can never sit on top of the Send button.
    const el = composer.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const set = () => document.documentElement.style.setProperty('--composer-h', `${el.offsetHeight}px`);
    set();
    const watch = new ResizeObserver(set);
    watch.observe(el);
    return () => {
      watch.disconnect();
      document.documentElement.style.removeProperty('--composer-h');
    };
  }, [schema]);

  if (!schema) {
    return (
      <Empty>
        The conversation section is not added yet.
        <br />
        <span className="small">
          Open <a href="#/sections">Add / edit sections</a> → <strong>+ Add a ready-made section</strong> →{' '}
          <strong>Supervisor</strong>.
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
          kind,
          topic: topics
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean),
          replyTo: replyTo?.id ?? '',
          // A question from either side is waiting for an answer; so is
          // anything the supervisor writes.
          needsReply: who === 'Supervisor' || kind === 'Question',
        },
        `Message from ${who}`,
      );
      if (who === 'Me' && link) void live.send(rec);
      setText('');
      setPhotos([]);
      setFiles([]);
      setVoice([]);
      setKind('Message');
      setReplyTo(null);
      setTopics('');
    } catch (e) {
      toast(explainError(e, 'save this message'), { kind: 'error' });
    } finally {
      setSending(false);
    }
  };

  const peerName = link?.peerName ?? 'Supervisor';
  let lastDay = '';
  return (
    <div className="chat-page">
      <LinkPanel joinFromLink={joinCode} />
      <MessageFileCard col={schema.id} />
      {!link && (
        <div className="banner info small">
          <div>
            While the live chat is off, write what your supervisor says here yourself, send the whole thread as a{' '}
            <strong>PDF</strong>, or use the <strong>message file</strong> above – it is locked in the same way and
            you send it yourself, with no server in the middle.
          </div>
        </div>
      )}

      <div className="chat-head card">
        <div className="row">
          <Avatar name={peerName} />
          <div className="grow">
            <strong>{peerName}</strong>
            <div className="small muted">
              {link
                ? status.state === 'online'
                  ? 'Live \u00b7 messages go straight across'
                  : 'Offline \u00b7 what you write is sent when you are back'
                : 'Not linked \u00b7 kept on this device only'}
            </div>
          </div>
          <a className="btn ghost small" href={href('s', schema.id)} title="All messages as a normal section">
            📄 List
          </a>
        </div>
        <details
          className="chat-filters"
          open={filtersOpen || filtering}
          onToggle={(e) => setFiltersOpen(e.currentTarget.open)}
        >
          <summary className="small">Search, filter and topics</summary>
        <input
          type="search"
          aria-label="Search the conversation"
          placeholder="Search the conversation…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="chips">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              className={`chip ${filter === f.id ? 'on' : ''}`}
              aria-pressed={filter === f.id}
              onClick={() => setFilter(f.id)}
            >
              {f.label}
              {f.id !== 'all' && counts[f.id] > 0 ? ` ${counts[f.id]}` : ''}
            </button>
          ))}
        </div>
        {allTopics.length > 0 && (
          <div className="chips">
            {allTopics.map(([t, n]) => (
              <button
                key={t}
                className={`chip ${topicPick === t ? 'on' : ''}`}
                aria-pressed={topicPick === t}
                onClick={() => setTopicPick(topicPick === t ? '' : t)}
              >
                #{t} {n}
              </button>
            ))}
          </div>
        )}
        </details>
        {filtering && (
          <p className="small muted">
            {shown.length} of {messages.length} messages shown ·{' '}
            <button
              className="ghost small"
              onClick={() => {
                setFilter('all');
                setQuery('');
                setTopicPick('');
              }}
            >
              Show everything
            </button>
          </p>
        )}
      </div>

      <div className="chat">
        {messages.length === 0 && <p className="muted small">No messages yet. Write the first one below.</p>}
        {messages.length > 0 && shown.length === 0 && (
          <p className="muted small">Nothing matches that. Try another word, or press “Show everything”.</p>
        )}
        {shown.map((m) => {
          const day = String(m.data.date ?? '');
          const newDay = day !== lastDay;
          lastDay = day;
          return (
            <div key={m.id}>
              {newDay && day && <div className="chat-day">{formatDate(day)}</div>}
              <Bubble
                rec={m}
                schema={schema}
                parent={parentOf(m, messages)}
                found={found === m.id}
                onEdit={() => setEditing(m)}
                onReply={() => {
                  setReplyTo(m);
                  setWho(m.data.who === 'Supervisor' ? 'Me' : who);
                }}
                onJump={jumpTo}
                live={!!link}
                peerName={peerName}
              />
            </div>
          );
        })}
        <div ref={bottom} />
      </div>

      <div className="composer card" ref={composer}>
        <div className="row">
          {SPEAKERS.map((s) => (
            <button
              key={s}
              className={who === s ? 'primary small' : 'small'}
              aria-pressed={who === s}
              onClick={() => setWho(s)}
            >
              {s === 'Me' ? 'Me' : peerName}
            </button>
          ))}
          <select
            aria-label="What this message is"
            className="small"
            style={{ width: 'auto' }}
            value={kind}
            onChange={(e) => setKind(e.target.value as Kind)}
          >
            {KINDS.map((k) => (
              <option key={k} value={k}>
                {k === 'Message' ? 'Just a message' : k}
              </option>
            ))}
          </select>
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
        {replyTo && (
          <div className="quote reply-to">
            <span className="small muted">
              Replying to {replyTo.data.who === 'Supervisor' ? peerName : 'Me'}: {messageSummary(replyTo)}
            </span>
            <button className="ghost small" aria-label="Do not reply to that message" onClick={() => setReplyTo(null)}>
              ✕
            </button>
          </div>
        )}
        <CorrectingText
          multiline
          rows={2}
          value={text}
          onChange={setText}
          placeholder={
            kind === 'Question'
              ? 'What do you want to ask?…'
              : kind === 'Decision'
                ? 'What was decided, and why…'
                : kind === 'Action'
                  ? 'What has to be done, and by when…'
                  : who === 'Me'
                    ? 'Write your note or question…'
                    : 'Write down what your supervisor said…'
          }
        />
        {(showTopics || topics) && (
          <>
            <input
              type="text"
              aria-label="Topics"
              placeholder="Topics, separated by commas"
              value={topics}
              onChange={(e) => setTopics(e.target.value)}
              list="chat-topics"
            />
            <datalist id="chat-topics">
              {allTopics.map(([t]) => (
                <option key={t} value={t} />
              ))}
            </datalist>
          </>
        )}
        <Attachments
          photos={photos}
          files={files}
          voice={voice}
          setPhotos={setPhotos}
          setFiles={setFiles}
          setVoice={setVoice}
        />
        <div className="row">
          <button
            className={showTopics || topics ? 'small primary' : 'small'}
            aria-pressed={showTopics || !!topics}
            onClick={() => setShowTopics(!showTopics)}
            title="Give this message a topic, so you can find it again"
          >
            # Topic
          </button>
          <button className="primary grow" onClick={send} disabled={!canSend || sending}>
            {sending ? 'Saving…' : link && who === 'Me' ? '➤ Send' : '➤ Add to the conversation'}
          </button>
        </div>
      </div>

      {editing && <EditMessage rec={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function Bubble({
  rec,
  schema,
  parent,
  found,
  onEdit,
  onReply,
  onJump,
  live: liveOn,
  peerName,
}: {
  rec: Rec;
  schema: SectionSchema;
  parent?: Rec;
  found?: boolean;
  onEdit: () => void;
  onReply: () => void;
  onJump: (id: string) => void;
  live: boolean;
  peerName: string;
}) {
  const v = useVault();
  const [menu, setMenu] = useState(false);
  const mine = rec.data.who !== 'Supervisor';
  const kind = String(rec.data.kind ?? 'Message');
  const starred = rec.data.starred === true;
  const topics = Array.isArray(rec.data.topic) ? (rec.data.topic as string[]) : [];

  const star = async () => {
    // The star is a private marker, so it is never sent to the other person.
    await v.update(rec, { ...rec.data, starred: !starred }, starred ? 'Star taken off' : 'Message starred');
  };

  const answered = async () => {
    await v.update(rec, { ...rec.data, needsReply: false }, 'Marked as answered');
    toast('Marked as answered', { undo: true });
  };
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
    <div className={`bubble-row ${mine ? 'mine' : 'theirs'}`} id={`msg-${rec.id}`}>
      <Avatar name={mine ? 'Me' : peerName} mine={mine} />
      <div className={`bubble ${mine ? 'mine' : 'theirs'}${found ? ' found' : ''}`}>
        <div className="small muted spread">
          <span>
            {mine ? 'Me' : peerName} · {String(rec.data.time ?? '')}
            {liveOn && mine && <span className="sent"> {rec.data._sent ? '✓ sent' : '⏳ waiting'}</span>}
          </span>
          <span className="row" style={{ gap: '0.3rem' }}>
            {KIND_CHIP[kind] ? <span className="chip">{KIND_CHIP[kind]}</span> : null}
            {rec.data.needsReply ? (
              <button className="chip warn" onClick={answered} title="Mark as answered">
                needs a reply ✓
              </button>
            ) : null}
          </span>
        </div>
        {parent && (
          <button className="quote" onClick={() => onJump(parent.id)} title="Go to the message this answers">
            <span className="small muted">{parent.data.who === 'Supervisor' ? peerName : 'Me'}</span>
            <span className="small">{messageSummary(parent)}</span>
          </button>
        )}
        {String(rec.data.text ?? '') && <p className="bubble-text">{String(rec.data.text)}</p>}
        {photos.length > 0 && <Photos value={photos} />}
        {files.length > 0 && <Files value={files} />}
        {voice.map((f) => (
          <VoiceNote key={f.fileId} fileRef={f} />
        ))}
        {topics.length > 0 && (
          <div className="chips">
            {topics.map((t) => (
              <span key={t} className="chip">
                #{t}
              </span>
            ))}
          </div>
        )}
        <div className="row bubble-actions">
          <button className="ghost small" onClick={onReply}>
            ↩ Reply
          </button>
          <button
            className="ghost small"
            onClick={star}
            aria-pressed={starred}
            aria-label={starred ? 'Take the star off this message' : 'Star this message'}
          >
            {starred ? '★' : '☆'}
          </button>
          <button className="ghost small" aria-label="More for this message" onClick={() => setMenu(true)}>
            ⋯
          </button>
        </div>
      </div>
      {menu && (
        <Modal onClose={() => setMenu(false)}>
          <h2>This message</h2>
          <p className="small muted">{messageSummary(rec)}</p>
          <div className="menu">
            <button
              onClick={() => {
                setMenu(false);
                onEdit();
              }}
            >
              Edit it
            </button>
            <button
              onClick={() => {
                setMenu(false);
                void makeTask();
              }}
            >
              ☑️ Make a task from it
            </button>
            <a className="btn" href={href('s', schema.id, 'r', rec.id)} onClick={() => setMenu(false)}>
              📄 Open it as a record
            </a>
            <button
              className="danger"
              onClick={() => {
                setMenu(false);
                void remove();
              }}
            >
              Delete it
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

/** Playing a voice note (decrypted only while the app is open). */
export function VoiceNote({ fileRef }: { fileRef: FileRef }) {
  const url = useFileUrl(fileRef);
  if (!url) return <span className="small muted">{fileRef.name}</span>;
  return (
    <div className="voice-note">
      <audio controls src={url} preload="metadata" />
      <span className="small muted">
        {fileRef.name} · {formatBytes(fileRef.size)}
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
        refs.push(await vault.putFile(bytes, nameForMime(f.name, mime), mime));
      }
      setPhotos([...photos, ...refs]);
    } catch (e) {
      toast(explainError(e, 'add the picture'), { kind: 'error' });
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
      toast(explainError(e, 'add the file'), { kind: 'error' });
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
      toast(explainError(e, 'save the voice note'), { kind: 'error' });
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
                  Edit picture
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
          Picture
        </button>
        <button className="small" onClick={addFiles} disabled={busy}>
          📎 File
        </button>
        {canRecord() &&
          (recordingFor ? (
            <>
              <button className="small danger" onClick={stopVoice}>
                Stop ({clockTime(recordingFor)})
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
              Voice note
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
  const [kind, setKind] = useState<Kind>((rec.data.kind as Kind) ?? 'Message');
  const [needsReply, setNeedsReply] = useState(!!rec.data.needsReply);
  const [photos, setPhotos] = useState<FileRef[]>((rec.data.photos as FileRef[]) ?? []);
  const [edit, setEdit] = useState<{ ref: FileRef; index: number } | null>(null);

  const { link } = useLive();
  const save = async () => {
    await v.update(rec, { ...rec.data, text, who, kind, needsReply, photos }, 'Message edited');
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
        <select aria-label="What this message is" style={{ width: 'auto' }} value={kind} onChange={(e) => setKind(e.target.value as Kind)}>
          {KINDS.map((k) => (
            <option key={k} value={k}>
              {k === 'Message' ? 'Just a message' : k}
            </option>
          ))}
        </select>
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
                Edit picture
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
