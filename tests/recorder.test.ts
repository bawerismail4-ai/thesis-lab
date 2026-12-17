import { describe, expect, it } from 'vitest';
import { clockTime, voiceFileName } from '../src/ui/recorder';

describe('voice notes', () => {
  it('shows the length as minutes and seconds', () => {
    expect(clockTime(0)).toBe('0:00');
    expect(clockTime(9.4)).toBe('0:09');
    expect(clockTime(75)).toBe('1:15');
  });
  it('names the file after the moment it was recorded', () => {
    const at = new Date(2026, 2, 7, 9, 5, 3);
    expect(voiceFileName('audio/webm;codecs=opus', at)).toBe('voice-2026-03-07_090503.webm');
    expect(voiceFileName('audio/mp4', at)).toBe('voice-2026-03-07_090503.m4a');
  });
});
