import { describe, expect, it } from 'vitest';
import { codeFromText, deriveKeys, inviteUrl, isCode, newCode, prettyCode, tidyCode } from '../src/net/link';

const hex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');

describe('pairing link', () => {
  it('makes a long random code', () => {
    const a = newCode();
    const b = newCode();
    expect(a).toHaveLength(26);
    expect(a).not.toBe(b);
    expect(isCode(a)).toBe(true);
    expect(isCode('short')).toBe(false);
  });

  it('reads a code back out of the link', () => {
    const code = newCode();
    const url = inviteUrl(code, 'https://example.org/thesis-lab/');
    expect(url).toContain('#/supervisor?join=');
    expect(codeFromText(url)).toBe(code);
    expect(codeFromText(prettyCode(code))).toBe(code);
    expect(codeFromText('  ' + code.toUpperCase() + ' ')).toBe(code);
    expect(codeFromText('hello')).toBeNull();
  });

  it('forgives look-alike characters', () => {
    expect(tidyCode('ab-cd O I L')).toBe('abcd011');
  });

  it('gives the same room and key for the same code only', async () => {
    const code = newCode();
    const one = await deriveKeys(code);
    const two = await deriveKeys(code);
    const other = await deriveKeys(newCode());
    expect(one.room).toBe(two.room);
    expect(one.room).not.toBe(other.room);
    expect(hex(one.seed)).toBe(hex(two.seed));
    expect(hex(one.seed)).not.toBe(hex(other.seed));
    expect(one.room.startsWith('tl1')).toBe(true);
  });

  it('does not use the code itself as the key or the room name', async () => {
    const code = newCode();
    const keys = await deriveKeys(code);
    expect(keys.room).not.toContain(code);
    expect(hex(keys.seed)).not.toContain(code);
  });
});
