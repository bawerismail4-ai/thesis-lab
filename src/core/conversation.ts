// The parts of the supervisor conversation that are plain data work: what a
// message is, how it reads in one line, and which messages a search or a
// filter should show. Kept out of the page so they can be tested on their own.

import type { FileRef, Rec } from './types';

/** What a message is for. A plain message is the default and shows no chip. */
export const KINDS = ['Message', 'Question', 'Decision', 'Action'] as const;
export type Kind = (typeof KINDS)[number];

export const KIND_CHIP: Record<string, string> = {
  Question: '❓ Question',
  Decision: '✔ Decision',
  Action: '☑ Action',
};

/** Initials for the little round avatar, e.g. "Ana Reyes" -> "AR". */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '?';
  const letters = words.length === 1 ? words[0].slice(0, 2) : words[0][0] + words[words.length - 1][0];
  return letters.toUpperCase();
}

/** A one-line taste of a message, for the quote above a reply. */
export function messageSummary(rec: Rec | undefined): string {
  if (!rec) return '';
  const text = String(rec.data.text ?? '').replace(/\s+/g, ' ').trim();
  if (text) return text.length > 90 ? `${text.slice(0, 88)}\u2026` : text;
  const photos = (rec.data.photos as FileRef[]) ?? [];
  const files = (rec.data.files as FileRef[]) ?? [];
  const voice = (rec.data.voice as FileRef[]) ?? [];
  if (photos.length) return `${photos.length} picture${photos.length > 1 ? 's' : ''}`;
  if (files.length) return files[0].name;
  if (voice.length) return 'a voice note';
  return 'a message';
}

export type ChatFilter = 'all' | 'reply' | 'starred' | 'decisions' | 'questions' | 'attachments';

export const FILTERS: { id: ChatFilter; label: string }[] = [
  { id: 'all', label: 'Everything' },
  { id: 'reply', label: 'Needs a reply' },
  { id: 'questions', label: 'Questions' },
  { id: 'decisions', label: 'Decisions' },
  { id: 'starred', label: 'Starred' },
  { id: 'attachments', label: 'Pictures and files' },
];

export const hasAttachment = (r: Rec) =>
  ((r.data.photos as FileRef[]) ?? []).length > 0 ||
  ((r.data.files as FileRef[]) ?? []).length > 0 ||
  ((r.data.voice as FileRef[]) ?? []).length > 0;

/** Does this message match the filter, the search box and the chosen topic? */
export function matchesChat(r: Rec, filter: ChatFilter, query: string, topic: string): boolean {
  if (filter === 'reply' && r.data.needsReply !== true) return false;
  if (filter === 'starred' && r.data.starred !== true) return false;
  if (filter === 'decisions' && r.data.kind !== 'Decision') return false;
  if (filter === 'questions' && r.data.kind !== 'Question') return false;
  if (filter === 'attachments' && !hasAttachment(r)) return false;
  const topics = (Array.isArray(r.data.topic) ? (r.data.topic as string[]) : []).map((t) => t.toLowerCase());
  if (topic && !topics.includes(topic.toLowerCase())) return false;
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const names = [...((r.data.photos as FileRef[]) ?? []), ...((r.data.files as FileRef[]) ?? []), ...((r.data.voice as FileRef[]) ?? [])]
    .map((f) => f.name)
    .join(' ');
  return `${String(r.data.text ?? '')} ${topics.join(' ')} ${names}`.toLowerCase().includes(q);
}

/** The message a reply answers, found by record id or by conversation id. */
export function parentOf(rec: Rec, all: Rec[]): Rec | undefined {
  const id = String(rec.data.replyTo ?? '');
  if (id) {
    const direct = all.find((r) => r.id === id);
    if (direct) return direct;
  }
  const mid = String(rec.data._replyToMid ?? '');
  if (mid) return all.find((r) => String(r.data._mid ?? '') === mid || r.id === mid);
  return undefined;
}
