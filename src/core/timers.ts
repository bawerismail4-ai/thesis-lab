// Bench timers.
//
// Several can run at once — one per step, or as many as the bench needs. The
// important part is that a timer is kept as the clock time it ends at, not as
// a number counted down by the screen. The phone can lock, the app can be
// closed, the tab can be thrown out of memory: when it comes back the timer is
// still right, because it is worked out again from the clock.
//
// Timers live in the vault like everything else, so their names are encrypted.
// A separate, nameless list of end times is kept in plain storage, so that an
// alarm can still go off, and the lock screen can say "a timer has finished",
// without anything readable being written down unencrypted.

import { newId } from './id';
import type { Rec } from './types';

/** Collection the timers live in. */
export const COL_TIMER = '_timer';
/** Plain-storage key for the nameless end times. */
export const TIMER_ALARM_KEY = 'thesis-lab-timer-ends';

/** Where a timer was started from, so the step can be reached from the alarm. */
export interface TimerFrom {
  /** The section the record belongs to. */
  col: string;
  /** The record (the procedure, the batch). */
  recId: string;
  /** Which step of it, counting from 0. */
  step?: number;
  /** The step's own words, so the timer can say what it is for. */
  stepText?: string;
}

export interface Timer {
  id: string;
  /** What it is for, e.g. “F3 — hold at 34 °C”. */
  label: string;
  /** How long it was set for, in seconds. */
  seconds: number;
  /** When it was started (ms since 1970). */
  startedAt: number;
  /** The clock time it goes off at (ms). Everything is worked out from this. */
  endsAt: number;
  /** While paused: how many ms were left at the moment it was paused. */
  pausedLeft?: number;
  /** Ticked once the alarm has been seen, so it stops ringing. */
  seen?: boolean;
  from?: TimerFrom;
}

export type TimerState = 'running' | 'paused' | 'done';

/** Is it counting down, stopped, or finished? */
export function timerState(t: Timer, now = Date.now()): TimerState {
  if (t.pausedLeft != null) return 'paused';
  return t.endsAt <= now ? 'done' : 'running';
}

/** Milliseconds left; 0 once it has finished. Negative time is never returned. */
export function msLeft(t: Timer, now = Date.now()): number {
  if (t.pausedLeft != null) return Math.max(0, t.pausedLeft);
  return Math.max(0, t.endsAt - now);
}

/** How long ago it went off, in milliseconds; 0 while it is still running. */
export function msOverdue(t: Timer, now = Date.now()): number {
  if (t.pausedLeft != null) return 0;
  return Math.max(0, now - t.endsAt);
}

/** How much of it has gone, 0…1, for the ring around the number. */
export function fraction(t: Timer, now = Date.now()): number {
  const total = t.seconds * 1000;
  if (total <= 0) return 1;
  return Math.min(1, Math.max(0, 1 - msLeft(t, now) / total));
}

/** A timer that has finished and has not been noticed yet. */
export function ringing(t: Timer, now = Date.now()): boolean {
  return timerState(t, now) === 'done' && !t.seen;
}

export function startTimer(label: string, seconds: number, from?: TimerFrom, now = Date.now()): Timer {
  const s = Math.max(1, Math.round(seconds));
  return { id: newId(), label: label.trim() || 'Timer', seconds: s, startedAt: now, endsAt: now + s * 1000, from };
}

export function pauseTimer(t: Timer, now = Date.now()): Timer {
  if (t.pausedLeft != null) return t;
  return { ...t, pausedLeft: Math.max(0, t.endsAt - now) };
}

export function resumeTimer(t: Timer, now = Date.now()): Timer {
  if (t.pausedLeft == null) return t;
  const { pausedLeft, ...rest } = t;
  return { ...rest, endsAt: now + pausedLeft };
}

/** Add (or take away) time while it runs — the “+1 min” button. */
export function addSeconds(t: Timer, seconds: number, now = Date.now()): Timer {
  const ms = Math.round(seconds * 1000);
  if (t.pausedLeft != null) return { ...t, pausedLeft: Math.max(0, t.pausedLeft + ms), seconds: Math.max(1, t.seconds + seconds) };
  const endsAt = Math.max(now, t.endsAt + ms);
  return { ...t, endsAt, seconds: Math.max(1, t.seconds + seconds), seen: endsAt > now ? false : t.seen };
}

/** Start it again from the beginning, for the next replicate. */
export function restartTimer(t: Timer, now = Date.now()): Timer {
  const { pausedLeft, ...rest } = t;
  return { ...rest, startedAt: now, endsAt: now + t.seconds * 1000, seen: false };
}

/**
 * Reads a length of time written in any of the ways it comes to mind at the
 * bench: “90”, “90 s”, “5 min”, “1:30”, “1 h 30”, “2h”, “1.5 min”.
 * Returns seconds, or null when it cannot be read.
 */
export function parseDuration(text: string): number | null {
  const s = String(text ?? '').trim().toLowerCase().replace(/,/g, '.');
  if (!s) return null;

  // 1:30 (min:sec) or 1:02:30 (h:min:sec)
  const clock = s.match(/^(\d+):([0-5]?\d)(?::([0-5]?\d))?$/);
  if (clock) {
    const a = Number(clock[1]);
    const b = Number(clock[2]);
    const c = clock[3] != null ? Number(clock[3]) : null;
    return c == null ? a * 60 + b : a * 3600 + b * 60 + c;
  }

  // 1 h 30 m 20 s, 5 min, 2h, 90 sec — any of the parts, in order.
  const re = /(\d+(?:\.\d+)?)\s*(h(?:ours?|rs?)?|m(?:in(?:ute)?s?)?|s(?:ec(?:ond)?s?)?)/g;
  let total = 0;
  let found = false;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    const n = Number(m[1]);
    if (!Number.isFinite(n)) continue;
    found = true;
    total += m[2].startsWith('h') ? n * 3600 : m[2].startsWith('m') ? n * 60 : n;
  }
  if (found) {
    // Reject leftovers like "5 min of water" only when something unreadable
    // sits before the first number.
    return Math.round(total);
  }

  // A bare number is read as minutes, which is what people mean at a bench.
  const bare = s.match(/^(\d+(?:\.\d+)?)$/);
  if (bare) return Math.round(Number(bare[1]) * 60);
  return null;
}

/** 0:45, 4:59, 1:04:59 — always at least minutes and seconds. */
export function formatLeft(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const two = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${two(m)}:${two(s)}` : `${m}:${two(s)}`;
}

/** “5 min”, “1 h 30 min”, “1 min 30 s”, “45 s” — a length written in words. */
export function durationWords(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  if (s < 60) return `${s} s`;
  if (s < 3600) {
    const m = Math.floor(s / 60);
    const rest = s % 60;
    return rest === 0 ? `${m} min` : `${m} min ${rest} s`;
  }
  const h = Math.floor(s / 3600);
  const m = Math.round((s % 3600) / 60);
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

/**
 * Lengths of time mentioned in the words of a step, so the step can offer a
 * timer already set — “stir for 30 min”, “hold for 2 h”, “leave 90 s”.
 */
export function timesInText(text: string): { seconds: number; text: string }[] {
  const out: { seconds: number; text: string }[] = [];
  const seen = new Set<number>();
  const re = /(\d+(?:[.,]\d+)?)\s*(?:–|-|to)?\s*(?:(\d+(?:[.,]\d+)?)\s*)?(hours?|hrs?|h|minutes?|mins?|min|m|seconds?|secs?|s)\b/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(String(text ?? '')))) {
    const unit = m[3].toLowerCase();
    // "1 m" is ambiguous with metres; only take it when the word is spelled out.
    if (unit === 'm') continue;
    const per = unit.startsWith('h') ? 3600 : unit.startsWith('s') ? 1 : 60;
    // A range ("20–30 min") offers the longer end, which is the safer wait.
    const n = Number((m[2] ?? m[1]).replace(',', '.'));
    if (!Number.isFinite(n) || n <= 0) continue;
    const seconds = Math.round(n * per);
    if (seconds < 1 || seconds > 48 * 3600 || seen.has(seconds)) continue;
    seen.add(seconds);
    // Echo the unit the step used, so the button says what the step says.
    const short = per === 3600 ? 'h' : per === 60 ? 'min' : 's';
    out.push({ seconds, text: `${n} ${short}` });
  }
  return out.slice(0, 4);
}

/** Ringing first, then whatever goes off soonest; paused ones last. */
export function sortTimers(timers: Timer[], now = Date.now()): Timer[] {
  const rank = (t: Timer) => (ringing(t, now) ? 0 : timerState(t, now) === 'running' ? 1 : timerState(t, now) === 'paused' ? 2 : 3);
  return [...timers].sort((a, b) => rank(a) - rank(b) || msLeft(a, now) - msLeft(b, now) || a.startedAt - b.startedAt);
}

/** How long until the next one goes off, so the screen knows when to look again. */
export function nextDueIn(timers: Timer[], now = Date.now()): number | null {
  const running = timers.filter((t) => timerState(t, now) === 'running');
  if (!running.length) return null;
  return Math.min(...running.map((t) => msLeft(t, now)));
}

// ---------- storing them ----------

export function timerRecId(id: string) {
  return `timer:${id}`;
}

export function timerToRec(t: Timer, now = Date.now()): Rec {
  return {
    id: timerRecId(t.id),
    col: COL_TIMER,
    createdAt: t.startedAt,
    updatedAt: now,
    data: { value: t as unknown as Rec['data'][string] },
  };
}

export function timerFromRec(rec: Rec): Timer | null {
  const t = rec.data?.value as unknown as Timer | undefined;
  return t && typeof t === 'object' && typeof t.id === 'string' && typeof t.endsAt === 'number' ? t : null;
}

/**
 * The nameless list kept in plain storage: ids and end times only, never a
 * label. Enough to ring an alarm and to say on the lock screen that something
 * has finished, and not enough to tell anyone what the experiment was.
 */
export interface AlarmEnd {
  id: string;
  endsAt: number;
}

export function alarmEnds(timers: Timer[]): AlarmEnd[] {
  return timers.filter((t) => t.pausedLeft == null && !t.seen).map((t) => ({ id: t.id, endsAt: t.endsAt }));
}

export function writeAlarmEnds(timers: Timer[]) {
  try {
    const ends = alarmEnds(timers);
    if (ends.length) localStorage.setItem(TIMER_ALARM_KEY, JSON.stringify(ends));
    else localStorage.removeItem(TIMER_ALARM_KEY);
  } catch {
    // private mode or full storage: the timers still work while the app is open
  }
}

export function readAlarmEnds(): AlarmEnd[] {
  try {
    const raw = localStorage.getItem(TIMER_ALARM_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list.filter((e) => e && typeof e.endsAt === 'number') : [];
  } catch {
    return [];
  }
}

/** How many of the nameless end times have passed — what the lock screen shows. */
export function finishedWhileAway(now = Date.now(), ends = readAlarmEnds()): number {
  return ends.filter((e) => e.endsAt <= now).length;
}
