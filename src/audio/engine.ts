/**
 * The part that makes a sound.
 *
 * It takes the notes compose.ts works out and plays them through the Web
 * Audio graph. Everything here is about one thing: that it should be clean.
 *
 * WHAT MAKES BACKGROUND MUSIC SOUND BAD, AND WHAT IS DONE ABOUT IT
 *
 * Clicks. A note that starts or stops at full volume steps the waveform, and
 * a step is a click. Every single gain change in this file is a ramp - never
 * an assignment - and every note fades in and out, the longest over several
 * seconds. Stopping the music is a ramp too, not a stop.
 *
 * Distortion. Six quiet notes still add up, and once the sum passes one, the
 * browser clips it, which is the harsh crackle you hear in bad web audio.
 * There is a compressor across the output acting as a limiter, the master
 * sits well below full, and the number of notes that may sound at once is
 * capped.
 *
 * Harshness. A plain sawtooth through a laptop speaker at two in the morning
 * is unbearable. Every voice is a sine or a triangle through a low-pass
 * filter, so there is very little above about two kilohertz.
 *
 * Drift and stall. The browser's timer is not accurate enough to schedule
 * music with, and it stops being called at all when the tab is in the
 * background. So the timer is used only to ask "what is due in the next
 * second?", and the audio clock, which is exact, is what the notes are
 * scheduled against. Because the composer is stateless, a tab that was
 * frozen for ten minutes picks up at the right place rather than playing ten
 * minutes of backlog at once.
 *
 * Leaks. A note that is finished has to be disconnected, or an hour of music
 * leaves thousands of dead nodes attached to the graph and the page slowly
 * dies. Every voice schedules its own cleanup.
 */

import { notesBetween, type Note, type Piece, type VoiceName } from './compose';

/** How far ahead notes are handed to the audio clock. */
const LOOKAHEAD = 1.2;
/** How often we look. Well under the lookahead, so a missed tick is harmless. */
const TICK_MS = 250;
/** The most voices that may sound at once, whatever the piece asks for. */
const MAX_VOICES = 12;
/**
 * The master level at the top of the volume slider.
 *
 * This was 0.5, and with it the music was INAUDIBLE. The first version of
 * this file reasoned its way to a number: background music should be quiet,
 * so halve it; a note is one of several, so keep its gain low; leave plenty
 * of headroom. Each step was defensible and the product of all of them was
 * a peak of 0.04 of full scale - about a fifteenth of normal - which on a
 * phone speaker is nothing at all.
 *
 * What made it worse was how it was checked. The sound was measured at
 * twelve voices all at maximum, which is the loudest the player will ever
 * permit, and that measurement said there was no clipping. True, and beside
 * the point: the pieces never go near it. Headroom was measured and reported
 * as loudness.
 *
 * It is now 1.0, the volume slider is what sets the level, and the figure
 * below the slider is measured from the real output rather than reasoned
 * about. The limiter still stops anything clipping.
 */
export const MASTER_CEILING = 1;
/** How long the music takes to fade in and out. */
const FADE = 0.45;

type Ctor = typeof AudioContext;

function audioContextCtor(): Ctor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { AudioContext?: Ctor; webkitAudioContext?: Ctor };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

/** Whether this browser can make sound at all. */
export function audioAvailable(): boolean {
  return audioContextCtor() !== null;
}

/**
 * A short burst of noise that decays, used as the tail of a room. Made here
 * rather than loaded, like everything else.
 */
function makeImpulse(ctx: AudioContext, seconds = 1.9): AudioBuffer {
  const n = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const data = buf.getChannelData(c);
    for (let i = 0; i < n; i++) {
      // Noise under an exponential decay. The power of 2.5 is what makes it
      // a soft room rather than a stairwell.
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.5);
    }
  }
  return buf;
}

interface VoiceShape {
  attack: number;
  release: number;
  cutoff: number;
  /** Partials, as multiples of the note, each with its own share. */
  partials: { mult: number; level: number; type: OscillatorType; detune?: number }[];
  /** How much goes to the reverb. */
  send: number;
}

const SHAPES: Record<VoiceName, VoiceShape> = {
  pad: {
    attack: 0.9,
    release: 3.2,
    cutoff: 900,
    partials: [
      { mult: 1, level: 0.6, type: 'sine' },
      { mult: 1, level: 0.3, type: 'triangle', detune: 6 },
      { mult: 2, level: 0.12, type: 'sine', detune: -4 },
    ],
    send: 0.5,
  },
  bell: {
    attack: 0.02,
    release: 3.6,
    cutoff: 2600,
    partials: [
      { mult: 1, level: 0.55, type: 'sine' },
      { mult: 2.01, level: 0.2, type: 'sine' },
      { mult: 3.02, level: 0.08, type: 'sine' },
    ],
    send: 0.65,
  },
  pluck: {
    attack: 0.008,
    release: 1.6,
    cutoff: 1800,
    partials: [
      { mult: 1, level: 0.6, type: 'triangle' },
      { mult: 2, level: 0.14, type: 'sine' },
    ],
    send: 0.4,
  },
  // A reed: breathy, slightly nasal, the family the ney and the duduk
  // belong to. It swells rather than starts, which is what carries a long
  // held note without it sitting there dead.
  reed: {
    attack: 0.55,
    release: 1.6,
    cutoff: 1500,
    partials: [
      { mult: 1, level: 0.5, type: 'triangle' },
      { mult: 2, level: 0.16, type: 'sine' },
      { mult: 3, level: 0.09, type: 'sine', detune: 4 },
      { mult: 1, level: 0.12, type: 'sine', detune: -5 },
    ],
    send: 0.5,
  },
  // A struck wooden bar, close to a marimba: a warm knock with a long
  // decay, so a slow line still has something to begin each note with.
  wood: {
    attack: 0.012,
    release: 2.4,
    cutoff: 2100,
    partials: [
      { mult: 1, level: 0.58, type: 'sine' },
      { mult: 4, level: 0.14, type: 'sine' },
      { mult: 9.2, level: 0.05, type: 'sine' },
    ],
    send: 0.45,
  },
  drone: {
    attack: 1.8,
    release: 4.5,
    cutoff: 520,
    partials: [
      { mult: 1, level: 0.6, type: 'sine' },
      { mult: 0.5, level: 0.35, type: 'sine' },
      { mult: 1, level: 0.15, type: 'triangle', detune: -7 },
    ],
    send: 0.35,
  },
};

export class Engine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private wet: GainNode | null = null;
  private meter: AnalyserNode | null = null;
  private frame: Float32Array<ArrayBuffer> | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  /** Where in the piece we have scheduled up to, in piece seconds. */
  private cursor = 0;
  /** The audio clock time that piece-second zero corresponds to. */
  private origin = 0;
  private current: Piece | null = null;
  private seed = 1;
  private live = 0;
  private volume = 0.35;
  private element: HTMLAudioElement | null = null;

  /** True while a built-in piece or a file of your own is sounding. */
  get playing(): boolean {
    return this.timer !== null || (this.element !== null && !this.element.paused);
  }

  get pieceId(): string | null {
    return this.current?.id ?? null;
  }

  /**
   * Make the audio graph. Must be called from something the person did -
   * a tap or a click - or the browser will refuse to let it make a sound,
   * and will do so silently.
   */
  private open(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const Ctor = audioContextCtor();
    if (!Ctor) return null;
    const ctx = new Ctor();
    const master = ctx.createGain();
    master.gain.value = 0;

    // The limiter. A high ratio and a low knee, sitting just below the
    // ceiling, so that a stack of notes is held rather than clipped.
    const limiter = ctx.createDynamicsCompressor();
    // Held back from -10 to -6: at -10 the limiter was working on ordinary
    // playing rather than only on a stack, which flattens the music and
    // costs level for no benefit.
    // A safety net, not part of the sound. At -6 dB it was catching the
    // ordinary level of the music rather than its peaks, squeezing the life
    // out of a line whose whole character is that it swells and falls away.
    // At -3 it only ever touches the loudest moments.
    limiter.threshold.value = -3;
    limiter.knee.value = 4;
    limiter.ratio.value = 6;
    limiter.attack.value = 0.004;
    limiter.release.value = 0.25;

    const verb = ctx.createConvolver();
    verb.buffer = makeImpulse(ctx);
    const wet = ctx.createGain();
    // Enough to carry across the joins between notes, not so much that a
  // slow line turns to fog. It was 0.9 over a texture that was already
  // overlapping, which is a large part of why it read as noise.
  wet.gain.value = 0.42;

    // A tap on the finished sound, so the screen can show that something is
    // actually coming out. Without it there is no way to tell music that is
    // playing too quietly from music that is not playing - which is exactly
    // the hole the first version fell into.
    const meter = ctx.createAnalyser();
    meter.fftSize = 1024;
    meter.smoothingTimeConstant = 0.5;

    wet.connect(verb);
    verb.connect(master);
    master.connect(limiter);
    limiter.connect(meter);
    limiter.connect(ctx.destination);

    this.ctx = ctx;
    this.master = master;
    this.wet = wet;
    this.meter = meter;
    this.frame = new Float32Array(new ArrayBuffer(meter.fftSize * 4));
    return ctx;
  }

  setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.element) this.element.volume = this.volume;
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    if (this.timer) {
      // A ramp, not an assignment: dragging a slider that assigns makes a
      // zipper noise, which is the most obvious bug in any audio code.
      this.master.gain.cancelScheduledValues(ctx.currentTime);
      this.master.gain.setValueAtTime(this.master.gain.value, ctx.currentTime);
      this.master.gain.linearRampToValueAtTime(
        this.volume * MASTER_CEILING,
        ctx.currentTime + 0.12,
      );
    }
  }

  /** Start a built-in piece. Returns false if this browser cannot play it. */
  async playPiece(p: Piece, seed = 1): Promise<boolean> {
    this.stopElement();
    const ctx = this.open();
    if (!ctx || !this.master) return false;
    // Browsers start the context suspended until a gesture resumes it.
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        return false;
      }
    }
    this.clearTimer();
    this.current = p;
    this.seed = seed;
    this.cursor = 0;
    this.origin = ctx.currentTime + 0.1;
    this.master.gain.cancelScheduledValues(ctx.currentTime);
    this.master.gain.setValueAtTime(0, ctx.currentTime);
    this.master.gain.linearRampToValueAtTime(this.volume * MASTER_CEILING, ctx.currentTime + FADE);
    this.pump();
    this.timer = setInterval(() => this.pump(), TICK_MS);
    return true;
  }

  /** Start one of your own files, from bytes already decrypted on the device. */
  async playFile(bytes: Uint8Array, type: string): Promise<boolean> {
    this.clearTimer();
    this.stopElement();
    if (typeof Audio === 'undefined' || typeof URL === 'undefined') return false;
    // An <audio> element rather than the Web Audio graph: it streams rather
    // than holding the whole decoded song in memory, and a long song decoded
    // into a buffer is tens of megabytes.
    const blob = new Blob([bytes as BlobPart], { type: type || 'audio/mpeg' });
    const url = URL.createObjectURL(blob);
    const el = new Audio(url);
    el.volume = this.volume;
    el.loop = false;
    this.element = el;
    this.current = null;
    try {
      await el.play();
      return true;
    } catch {
      this.stopElement();
      return false;
    }
  }

  /**
   * How loud the output is right now, 0 to 1, measured from the sound
   * itself. Returns null when there is nothing to measure - including while
   * one of your own files is playing, which goes out through the browser's
   * own player rather than through this graph.
   */
  level(): number | null {
    const m = this.meter;
    const buf = this.frame;
    if (!m || !buf || !this.timer) return null;
    m.getFloatTimeDomainData(buf);
    let peak = 0;
    for (let i = 0; i < buf.length; i++) {
      const x = Math.abs(buf[i]);
      if (x > peak) peak = x;
    }
    return Math.min(1, peak);
  }

  /** What is playing, if it is one of your own files. */
  get fileElement(): HTMLAudioElement | null {
    return this.element;
  }

  /** Fade out and stop. Safe to call when nothing is playing. */
  stop() {
    this.stopElement();
    const ctx = this.ctx;
    this.clearTimer();
    if (!ctx || !this.master) return;
    this.master.gain.cancelScheduledValues(ctx.currentTime);
    this.master.gain.setValueAtTime(this.master.gain.value, ctx.currentTime);
    this.master.gain.linearRampToValueAtTime(0, ctx.currentTime + FADE);
    this.current = null;
  }

  /** Let go of the audio hardware entirely. */
  async close() {
    this.stop();
    const ctx = this.ctx;
    this.ctx = null;
    this.master = null;
    this.wet = null;
    this.meter = null;
    this.frame = null;
    if (ctx) {
      // After the fade, or the last note is cut off mid-air.
      await new Promise((r) => setTimeout(r, FADE * 1000 + 80));
      try {
        await ctx.close();
      } catch {
        // Already closed, or the page is going away. Nothing to do.
      }
    }
  }

  private stopElement() {
    const el = this.element;
    this.element = null;
    if (!el) return;
    try {
      el.pause();
      if (el.src.startsWith('blob:')) URL.revokeObjectURL(el.src);
      el.removeAttribute('src');
      el.load();
    } catch {
      // The element is already gone. Nothing to do.
    }
  }

  private clearTimer() {
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
  }

  /** Hand the audio clock everything due in the next stretch. */
  private pump() {
    const ctx = this.ctx;
    const p = this.current;
    if (!ctx || !p || !this.master) return;

    const now = ctx.currentTime - this.origin;
    // If the tab was frozen, `now` has run far past the cursor. Skip
    // forward rather than scheduling the whole backlog at once, which would
    // play ten minutes of music in one second.
    if (now > this.cursor + LOOKAHEAD * 4) this.cursor = now;

    const until = now + LOOKAHEAD;
    if (until <= this.cursor) return;
    const notes = notesBetween(p, this.cursor, until, this.seed);
    this.cursor = until;
    for (const n of notes) this.schedule(n);
  }

  private schedule(n: Note) {
    const ctx = this.ctx;
    if (!ctx || !this.master || !this.wet) return;
    if (this.live >= MAX_VOICES) return;
    const when = this.origin + n.at;
    // Never behind the clock: a note scheduled in the past starts instantly
    // and at the wrong point in its envelope, which is a click.
    const start = Math.max(when, ctx.currentTime + 0.01);
    const shape = SHAPES[n.voice];

    const amp = ctx.createGain();
    amp.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = shape.cutoff;
    filter.Q.value = 0.6;
    const send = ctx.createGain();
    send.gain.value = shape.send;

    filter.connect(amp);
    amp.connect(this.master);
    amp.connect(send);
    send.connect(this.wet);

    const oscs: OscillatorNode[] = [];
    for (const part of shape.partials) {
      const o = ctx.createOscillator();
      o.type = part.type;
      o.frequency.value = n.freq * part.mult;
      if (part.detune) o.detune.value = part.detune;
      const g = ctx.createGain();
      g.gain.value = part.level;
      o.connect(g);
      g.connect(filter);
      oscs.push(o);
    }

    // The envelope. Attack, a held body, then a release that reaches zero
    // before the oscillators are stopped - so what stops is already silent.
    //
    // THE ATTACK AND THE RELEASE ARE SCALED TO FIT THE NOTE, and that is not
    // a detail. Before, the body was simply clamped at a fifth of a second,
    // so a note's real length was never less than its attack plus its
    // release however short it was asked to be - for a pad, four and a
    // third seconds, minimum, always. That is what made notes pile up on top
    // of each other no matter what the composer intended, and piles of
    // notes a step apart are the seconds that made the first version sound
    // awkward. A note now lasts as long as it was asked to last.
    const attack = Math.min(shape.attack, n.dur * 0.35);
    const release = Math.min(shape.release, n.dur * 0.55);
    const body = Math.max(0.03, n.dur - attack - release);
    const peak = Math.max(0.0001, n.gain);
    amp.gain.setValueAtTime(0.0001, start);
    amp.gain.linearRampToValueAtTime(peak, start + attack);
    amp.gain.setValueAtTime(peak, start + attack + body);
    // Exponential towards silence, which is how a note actually dies away,
    // then a short line to exactly zero, because an exponential never gets
    // there and a value left hanging is a slow leak of sound.
    amp.gain.exponentialRampToValueAtTime(
      0.0001,
      start + attack + body + release * 0.9,
    );
    amp.gain.linearRampToValueAtTime(0, start + attack + body + release);

    const end = start + attack + body + release + 0.05;
    this.live++;
    for (const o of oscs) {
      o.start(start);
      o.stop(end);
    }
    const last = oscs[oscs.length - 1];
    const done = () => {
      this.live = Math.max(0, this.live - 1);
      try {
        for (const o of oscs) o.disconnect();
        filter.disconnect();
        amp.disconnect();
        send.disconnect();
      } catch {
        // Already torn down - the context was closed under us.
      }
    };
    if (last) last.onended = done;
    else done();
  }
}
