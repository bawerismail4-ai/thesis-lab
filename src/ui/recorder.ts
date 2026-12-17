// Voice notes: recorded by the browser on the device and stored encrypted
// like any other file. Nothing is sent anywhere.

export interface Recording {
  bytes: ArrayBuffer;
  mime: string;
  seconds: number;
}

export function canRecord(): boolean {
  return typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;
}

/** Picks a format this browser can actually record (iPhone uses mp4). */
export function recordingMime(): string {
  const options = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/aac', 'audio/ogg'];
  for (const m of options) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported?.(m)) return m;
  }
  return '';
}

export class VoiceRecorder {
  private recorder: MediaRecorder | null = null;
  private chunks: BlobPart[] = [];
  private stream: MediaStream | null = null;
  private startedAt = 0;

  get recording(): boolean {
    return this.recorder?.state === 'recording';
  }

  async start(): Promise<void> {
    if (!canRecord()) throw new Error('This browser cannot record sound');
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mime = recordingMime();
    this.recorder = new MediaRecorder(this.stream, mime ? { mimeType: mime } : undefined);
    this.chunks = [];
    this.recorder.ondataavailable = (e) => e.data.size && this.chunks.push(e.data);
    this.recorder.start();
    this.startedAt = Date.now();
  }

  /** Stops and gives back the sound. */
  stop(): Promise<Recording> {
    return new Promise((resolve, reject) => {
      const rec = this.recorder;
      if (!rec) return reject(new Error('Not recording'));
      rec.onstop = async () => {
        const blob = new Blob(this.chunks, { type: rec.mimeType || 'audio/webm' });
        this.cleanUp();
        resolve({ bytes: await blob.arrayBuffer(), mime: blob.type, seconds: (Date.now() - this.startedAt) / 1000 });
      };
      rec.onerror = () => {
        this.cleanUp();
        reject(new Error('Recording failed'));
      };
      rec.stop();
    });
  }

  /** Throws the recording away. */
  cancel(): void {
    try {
      this.recorder?.stop();
    } catch {
      // already stopped
    }
    this.cleanUp();
  }

  private cleanUp() {
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.recorder = null;
    this.chunks = [];
  }
}

export function clockTime(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** A name with the date in it, so voice notes are easy to find in a backup. */
export function voiceFileName(mime: string, at = new Date()): string {
  const ext = mime.includes('mp4') || mime.includes('aac') ? 'm4a' : mime.includes('ogg') ? 'ogg' : 'webm';
  const p = (n: number) => String(n).padStart(2, '0');
  return `voice-${at.getFullYear()}-${p(at.getMonth() + 1)}-${p(at.getDate())}_${p(at.getHours())}${p(at.getMinutes())}${p(at.getSeconds())}.${ext}`;
}
