import { describe, it, expect } from 'vitest';
import {
  addSeconds,
  alarmEnds,
  durationWords,
  finishedWhileAway,
  formatLeft,
  fraction,
  msLeft,
  msOverdue,
  nextDueIn,
  parseDuration,
  pauseTimer,
  restartTimer,
  resumeTimer,
  ringing,
  sortTimers,
  startTimer,
  timerFromRec,
  timerState,
  timerToRec,
  timesInText,
} from '../src/core/timers';

const T0 = 1_700_000_000_000;

describe('reading a length of time the way it is said at the bench', () => {
  it('reads minutes and seconds written with a colon', () => {
    expect(parseDuration('1:30')).toBe(90);
    expect(parseDuration('0:45')).toBe(45);
    expect(parseDuration('1:02:30')).toBe(3750);
  });

  it('reads it written with units', () => {
    expect(parseDuration('5 min')).toBe(300);
    expect(parseDuration('2h')).toBe(7200);
    expect(parseDuration('90 s')).toBe(90);
    expect(parseDuration('1 h 30 min')).toBe(5400);
    expect(parseDuration('1.5 min')).toBe(90);
  });

  it('reads a bare number as minutes, which is what is meant', () => {
    expect(parseDuration('20')).toBe(1200);
  });

  it('says so when it cannot be read', () => {
    expect(parseDuration('')).toBeNull();
    expect(parseDuration('soon')).toBeNull();
  });
});

describe('what is left', () => {
  it('counts down by the clock, not by the screen', () => {
    const t = startTimer('Hold at 34 °C', 600, undefined, T0);
    expect(msLeft(t, T0)).toBe(600_000);
    expect(msLeft(t, T0 + 60_000)).toBe(540_000);
    // The phone was locked for an hour: the timer is still right.
    expect(msLeft(t, T0 + 3_600_000)).toBe(0);
    expect(timerState(t, T0 + 3_600_000)).toBe('done');
  });

  it('never shows negative time, but does say how late it is', () => {
    const t = startTimer('x', 60, undefined, T0);
    expect(msLeft(t, T0 + 120_000)).toBe(0);
    expect(msOverdue(t, T0 + 120_000)).toBe(60_000);
    expect(msOverdue(t, T0 + 30_000)).toBe(0);
  });

  it('works out how much of it has gone', () => {
    const t = startTimer('x', 100, undefined, T0);
    expect(fraction(t, T0)).toBe(0);
    expect(fraction(t, T0 + 50_000)).toBeCloseTo(0.5, 6);
    expect(fraction(t, T0 + 200_000)).toBe(1);
  });
});

describe('pausing and changing a running timer', () => {
  it('holds the time left while paused, however long the pause', () => {
    const t = pauseTimer(startTimer('x', 600, undefined, T0), T0 + 100_000);
    expect(timerState(t, T0 + 1_000_000)).toBe('paused');
    expect(msLeft(t, T0 + 1_000_000)).toBe(500_000);
  });

  it('starts counting again from where it stopped', () => {
    const paused = pauseTimer(startTimer('x', 600, undefined, T0), T0 + 100_000);
    const back = resumeTimer(paused, T0 + 900_000);
    expect(back.pausedLeft).toBeUndefined();
    expect(msLeft(back, T0 + 900_000)).toBe(500_000);
    expect(back.endsAt).toBe(T0 + 1_400_000);
  });

  it('adds a minute to one that is running', () => {
    const t = addSeconds(startTimer('x', 60, undefined, T0), 60, T0 + 10_000);
    expect(msLeft(t, T0 + 10_000)).toBe(110_000);
    expect(t.seconds).toBe(120);
  });

  it('adds a minute to one that has already gone off, and it rings again', () => {
    const done = startTimer('x', 60, undefined, T0);
    const more = addSeconds(done, 60, T0 + 70_000);
    expect(timerState(more, T0 + 70_000)).toBe('running');
    expect(more.seen).toBe(false);
  });

  it('adds time to a paused one without starting it again', () => {
    const paused = pauseTimer(startTimer('x', 600, undefined, T0), T0 + 100_000);
    const more = addSeconds(paused, 60, T0 + 200_000);
    expect(timerState(more, T0 + 200_000)).toBe('paused');
    expect(msLeft(more, T0 + 200_000)).toBe(560_000);
  });

  it('starts again from the beginning for the next replicate', () => {
    const t = restartTimer({ ...startTimer('x', 600, undefined, T0), seen: true }, T0 + 900_000);
    expect(msLeft(t, T0 + 900_000)).toBe(600_000);
    expect(t.seen).toBe(false);
  });
});

describe('the alarm', () => {
  it('rings when it is done and has not been noticed', () => {
    const t = startTimer('x', 60, undefined, T0);
    expect(ringing(t, T0 + 30_000)).toBe(false);
    expect(ringing(t, T0 + 90_000)).toBe(true);
    expect(ringing({ ...t, seen: true }, T0 + 90_000)).toBe(false);
  });

  it('puts the ringing one first, then the one going off soonest', () => {
    const slow = startTimer('slow', 3600, undefined, T0);
    const soon = startTimer('soon', 120, undefined, T0);
    const gone = startTimer('gone', 10, undefined, T0);
    const held = pauseTimer(startTimer('held', 60, undefined, T0), T0);
    const order = sortTimers([slow, held, soon, gone], T0 + 20_000).map((t) => t.label);
    expect(order).toEqual(['gone', 'soon', 'slow', 'held']);
  });

  it('says when to look again, and nothing when none is running', () => {
    const a = startTimer('a', 600, undefined, T0);
    const b = startTimer('b', 60, undefined, T0);
    expect(nextDueIn([a, b], T0)).toBe(60_000);
    expect(nextDueIn([pauseTimer(a, T0)], T0)).toBeNull();
    expect(nextDueIn([], T0)).toBeNull();
  });
});

describe('what is written down unencrypted', () => {
  it('keeps end times only — never the name of the experiment', () => {
    const t = startTimer('F3 sumatriptan release — 34 °C', 600, undefined, T0);
    const ends = alarmEnds([t]);
    expect(ends).toEqual([{ id: t.id, endsAt: T0 + 600_000 }]);
    expect(JSON.stringify(ends)).not.toContain('sumatriptan');
  });

  it('leaves out paused ones and ones already noticed', () => {
    const paused = pauseTimer(startTimer('a', 600, undefined, T0), T0);
    const seen = { ...startTimer('b', 600, undefined, T0), seen: true };
    expect(alarmEnds([paused, seen])).toEqual([]);
  });

  it('counts how many went off while the app was away', () => {
    const ends = [
      { id: '1', endsAt: T0 - 1000 },
      { id: '2', endsAt: T0 + 1000 },
    ];
    expect(finishedWhileAway(T0, ends)).toBe(1);
    expect(finishedWhileAway(T0 + 5000, ends)).toBe(2);
  });
});

describe('showing a length of time', () => {
  it('writes the countdown', () => {
    expect(formatLeft(0)).toBe('0:00');
    expect(formatLeft(45_000)).toBe('0:45');
    expect(formatLeft(299_000)).toBe('4:59');
    expect(formatLeft(3_899_000)).toBe('1:04:59');
  });

  it('writes a length in words', () => {
    expect(durationWords(45)).toBe('45 s');
    expect(durationWords(300)).toBe('5 min');
    expect(durationWords(5400)).toBe('1 h 30 min');
    expect(durationWords(7200)).toBe('2 h');
  });
});

describe('finding the times written in a step', () => {
  it('offers a timer already set from the words of the step', () => {
    expect(timesInText('Stir for 30 min at 90 °C')).toEqual([{ seconds: 1800, text: '30 min' }]);
    expect(timesInText('Leave 90 seconds, then read')).toEqual([{ seconds: 90, text: '90 s' }]);
  });

  it('takes the longer end of a range, which is the safer wait', () => {
    expect(timesInText('Hydrate for 20–30 min')).toEqual([{ seconds: 1800, text: '30 min' }]);
  });

  it('does not mistake a length in metres for a length in minutes', () => {
    expect(timesInText('a 1 m length of tubing')).toEqual([]);
  });

  it('finds more than one, without repeating itself', () => {
    const found = timesInText('Stir 30 min, then stand 2 h, then stir 30 min again');
    expect(found).toEqual([
      { seconds: 1800, text: '30 min' },
      { seconds: 7200, text: '2 h' },
    ]);
  });
});

describe('keeping a timer in the vault', () => {
  it('goes there and comes back unchanged', () => {
    const t = startTimer('Hold', 600, { col: 'procedures', recId: 'r1', step: 2 }, T0);
    const back = timerFromRec(timerToRec(t, T0));
    expect(back).toEqual(t);
  });

  it('refuses something that is not a timer', () => {
    expect(timerFromRec({ id: 'x', col: '_timer', createdAt: 0, updatedAt: 0, data: {} })).toBeNull();
  });
});
