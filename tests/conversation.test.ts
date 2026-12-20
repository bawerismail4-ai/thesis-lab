import { describe, expect, it } from 'vitest';
import { hasAttachment, initialsOf, matchesChat, messageSummary, parentOf } from '../src/core/conversation';
import type { FileRef, Rec } from '../src/core/types';

const file = (name: string): FileRef => ({ fileId: name, name, mime: 'image/png', size: 10 });

let n = 0;
function msg(data: Rec['data']): Rec {
  n += 1;
  return { id: `m${n}`, col: 'supervisor', createdAt: n, updatedAt: n, data: { who: 'Me', ...data } };
}

describe('initials for the avatar', () => {
  it('takes the first and last word, never a face or a figure', () => {
    expect(initialsOf('Ana Reyes')).toBe('AR');
    expect(initialsOf('dr ana maria reyes')).toBe('DR');
    expect(initialsOf('Supervisor')).toBe('SU');
    expect(initialsOf('  ')).toBe('?');
  });
});

describe('a message in one line', () => {
  it('uses the text, cut short if it is long', () => {
    expect(messageSummary(msg({ text: 'Try 0.4 % gellan next' }))).toBe('Try 0.4 % gellan next');
    const long = messageSummary(msg({ text: 'x'.repeat(200) }));
    expect(long).toHaveLength(89);
    expect(long.endsWith('\u2026')).toBe(true);
    expect(messageSummary(msg({ text: ' two\n\nlines ' }))).toBe('two lines');
  });

  it('says what the attachment is when there are no words', () => {
    expect(messageSummary(msg({ text: '', photos: [file('gel.png'), file('two.png')] }))).toBe('2 pictures');
    expect(messageSummary(msg({ text: '', files: [file('protocol.pdf')] }))).toBe('protocol.pdf');
    expect(messageSummary(msg({ text: '', voice: [file('note.webm')] }))).toBe('a voice note');
    expect(messageSummary(msg({ text: '' }))).toBe('a message');
    expect(messageSummary(undefined)).toBe('');
  });
});

describe('searching and filtering the conversation', () => {
  const question = msg({ text: 'Which buffer for the release study?', kind: 'Question', needsReply: true, topic: ['release'] });
  const decision = msg({ text: 'We will use simulated nasal fluid', kind: 'Decision', topic: ['release', 'SNF'] });
  const starred = msg({ text: 'Rheometer is booked for Tuesday', starred: true });
  const picture = msg({ text: '', photos: [file('gel.png')] });
  const all = [question, decision, starred, picture];
  const keep = (f: Parameters<typeof matchesChat>[1], q = '', t = '') => all.filter((m) => matchesChat(m, f, q, t));

  it('shows everything by default', () => {
    expect(keep('all')).toHaveLength(4);
  });

  it('picks out what is waiting, starred, decided or asked', () => {
    expect(keep('reply')).toEqual([question]);
    expect(keep('starred')).toEqual([starred]);
    expect(keep('decisions')).toEqual([decision]);
    expect(keep('questions')).toEqual([question]);
  });

  it('picks out the messages that carry something', () => {
    expect(keep('attachments')).toEqual([picture]);
    expect(hasAttachment(picture)).toBe(true);
    expect(hasAttachment(decision)).toBe(false);
  });

  it('searches the words, the topics and the file names', () => {
    expect(keep('all', 'buffer')).toEqual([question]);
    expect(keep('all', 'SNF')).toEqual([decision]);
    expect(keep('all', 'gel.png')).toEqual([picture]);
    expect(keep('all', 'rheometer')).toEqual([starred]); // case does not matter
    expect(keep('all', 'nothing here')).toEqual([]);
  });

  it('narrows to one topic, and combines with the filter', () => {
    expect(keep('all', '', 'release')).toEqual([question, decision]);
    expect(keep('decisions', '', 'release')).toEqual([decision]);
    expect(keep('decisions', '', 'SNF')).toEqual([decision]);
    expect(keep('reply', '', 'SNF')).toEqual([]);
  });
});

describe('finding the message a reply answers', () => {
  it('follows the record id when both are on this device', () => {
    const first = msg({ text: 'Which buffer?' });
    const answer = msg({ text: 'Simulated nasal fluid', replyTo: first.id });
    expect(parentOf(answer, [first, answer])).toBe(first);
  });

  it('follows the conversation id for a message that came over the chat', () => {
    const first = msg({ text: 'Which buffer?', _mid: 'abc' });
    const answer = msg({ text: 'Simulated nasal fluid', replyTo: '', _replyToMid: 'abc' });
    expect(parentOf(answer, [first, answer])).toBe(first);
  });

  it('gives nothing when the message it answers is not here', () => {
    const answer = msg({ text: 'Simulated nasal fluid', replyTo: 'gone', _replyToMid: 'also-gone' });
    expect(parentOf(answer, [answer])).toBeUndefined();
    expect(parentOf(msg({ text: 'plain' }), [])).toBeUndefined();
  });
});
