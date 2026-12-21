// "DRAFT \u2014 not validated by supervisor".
//
// A written procedure in a thesis is not a fact until somebody who knows the
// bench has read it. Until then it is a draft, however neatly it is typed, and
// saying so on the screen and in every report is the honest thing: a procedure
// that looks finished is a procedure somebody will follow.
//
// Two kinds of validation count here, and they are not the same thing, so the
// app never pretends they are:
//
//   signed    A supervisor signed it with their own key, offline. The app can
//             prove the signature and prove the text has not changed since.
//   recorded  You wrote down that your supervisor went through it with you,
//             on a date, by name. Nobody can check that but you. It still
//             matters \u2014 a dated record of who approved what is what a thesis
//             committee asks for \u2014 but it is your word, and it says so.
//
// Editing the procedure afterwards drops it back to draft in both cases,
// because what was approved is no longer what is written.
import { contentDigest, latestApproval, signState } from './signoff';
import type { Rec } from './types';

/** Where a recorded (unsigned) review is kept inside a record. */
export const REVIEW_KEY = '_review';

export interface RecordedReview {
  /** Who went through it. */
  reviewer: string;
  /** The day they did, as typed: an ISO date. */
  date: string;
  /** Anything worth saying. */
  note?: string;
  /** When it was written down here. */
  at: number;
  /** The text as it stood then, so an edit afterwards shows up. */
  digest: string;
}

export type ReviewLevel = 'draft' | 'recorded' | 'signed' | 'lapsed' | 'changes-needed';

export interface ReviewStanding {
  level: ReviewLevel;
  /** The badge, word for word. */
  badge: string;
  /** The line under it: who, when, and how far it can be trusted. */
  detail: string;
  reviewer?: string;
  /** The day of the review, as an ISO date where there is one. */
  date?: string;
  /** True while the badge should shout. */
  warn: boolean;
}

/**
 * The fingerprint of the procedure itself. contentDigest already leaves the
 * “reviewed” note out, so writing the note down does not make the review, or
 * a signature, read as out of date the moment it is recorded.
 */
export function procedureDigest(rec: Rec): string {
  return contentDigest(rec);
}

export function recordedReview(rec: Rec | undefined): RecordedReview | null {
  const r = (rec?.data as Record<string, unknown> | undefined)?.[REVIEW_KEY] as RecordedReview | undefined;
  return r && typeof r.reviewer === 'string' && typeof r.date === 'string' ? r : null;
}

export function withRecordedReview(rec: Rec, review: RecordedReview | null): Record<string, unknown> {
  const data = { ...(rec.data as Record<string, unknown>) };
  if (review) data[REVIEW_KEY] = review;
  else delete data[REVIEW_KEY];
  return data;
}

export function newRecordedReview(rec: Rec, reviewer: string, date: string, note = '', now = Date.now()): RecordedReview {
  return { reviewer: reviewer.trim(), date, note: note.trim() || undefined, at: now, digest: procedureDigest(rec) };
}

const dmy = (iso: string): string => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return `${Number(m[3])} ${months[Number(m[2]) - 1]} ${m[1]}`;
};

export const DRAFT_BADGE = 'DRAFT \u2014 not validated by supervisor';

/**
 * Where this procedure stands. One function, so the screen, the PDF and the
 * Word export can never disagree about it.
 */
export function reviewStanding(rec: Rec | undefined): ReviewStanding {
  if (!rec) return { level: 'draft', badge: DRAFT_BADGE, detail: '', warn: true };

  const signed = signState(rec);
  const approval = latestApproval(rec);
  if (signed === 'approved' && approval) {
    return {
      level: 'signed',
      badge: `Validated by ${approval.signer.name || 'your supervisor'}`,
      detail: `Signed with their own key on ${dmy(new Date(approval.at).toISOString().slice(0, 10))}. The app has checked the signature, and the text has not changed since.`,
      reviewer: approval.signer.name || undefined,
      date: new Date(approval.at).toISOString().slice(0, 10),
      warn: false,
    };
  }
  if (signed === 'changes-needed' && approval) {
    return {
      level: 'changes-needed',
      badge: 'CHANGES ASKED FOR by your supervisor',
      detail: `${approval.signer.name || 'Your supervisor'} read this on ${dmy(new Date(approval.at).toISOString().slice(0, 10))} and asked for changes${approval.comment ? `: ${approval.comment}` : '.'}`,
      reviewer: approval.signer.name || undefined,
      date: new Date(approval.at).toISOString().slice(0, 10),
      warn: true,
    };
  }
  if (signed === 'lapsed' && approval) {
    return {
      level: 'lapsed',
      badge: `${DRAFT_BADGE} (edited since it was signed)`,
      detail: `${approval.signer.name || 'Your supervisor'} signed this on ${dmy(new Date(approval.at).toISOString().slice(0, 10))}, but it has been edited since, so the signature no longer covers what is written. Ask them to sign it again.`,
      reviewer: approval.signer.name || undefined,
      date: new Date(approval.at).toISOString().slice(0, 10),
      warn: true,
    };
  }

  const note = recordedReview(rec);
  if (note) {
    const stale = note.digest !== procedureDigest(rec);
    if (stale) {
      return {
        level: 'lapsed',
        badge: `${DRAFT_BADGE} (edited since it was reviewed)`,
        detail: `You recorded that ${note.reviewer} went through this on ${dmy(note.date)}, but it has been edited since. Go through the changes with them again.`,
        reviewer: note.reviewer,
        date: note.date,
        warn: true,
      };
    }
    return {
      level: 'recorded',
      badge: `Reviewed by ${note.reviewer}`,
      detail: `You recorded that ${note.reviewer} went through this on ${dmy(note.date)}${note.note ? ` \u2014 ${note.note}` : ''}. This is your own record of it, not a signature the app can check; for that, ask for an offline sign-off.`,
      reviewer: note.reviewer,
      date: note.date,
      warn: false,
    };
  }

  return {
    level: 'draft',
    badge: DRAFT_BADGE,
    detail: 'Nobody has checked this yet. Do not follow it at the bench, and do not quote it in your thesis, until your supervisor has been through it.',
    warn: true,
  };
}

/** One short line for a list or a report column. */
export function reviewLine(rec: Rec | undefined): string {
  const s = reviewStanding(rec);
  return s.reviewer ? `${s.badge} (${s.date ? dmy(s.date) : ''})`.replace(' ()', '') : s.badge;
}

export { dmy as reviewDateText };
