// The bar under a new-passcode box, and the button that writes one for you.
//
// The bar does not reward typing symbols. It shows the estimate from
// core/passcode, which looks for the cheapest way to describe what you typed,
// and it says in words how long a serious attempt would take rather than
// calling it "strong".
import { DEFAULT_ITERATIONS } from '../core/crypto';
import { passcodeRule, strength, suggestPassphrase, type Strength } from '../core/passcode';

export { passcodeRule, strength, suggestPassphrase };

const LABELS: Record<Strength['score'], string> = {
  0: 'Far too easy to guess',
  1: 'Easy to guess',
  2: 'Fair',
  3: 'Good',
  4: 'Very hard to guess',
};

const TONES: Record<Strength['score'], string> = {
  0: 'danger',
  1: 'danger',
  2: 'warn',
  3: 'ok',
  4: 'ok',
};

export function PasscodeMeter({ value, rounds = DEFAULT_ITERATIONS }: { value: string; rounds?: number }) {
  if (!value) return null;
  const s = strength(value, rounds);
  const rule = passcodeRule(value);
  return (
    <div className="meter-wrap">
      <div className="meter" aria-hidden="true">
        <div className={`meter-fill s${s.score}`} style={{ width: `${((s.score + 1) / 5) * 100}%` }} />
      </div>
      <p className={`small meter-label ${TONES[s.score]}-text`} role="status">
        <strong>{LABELS[s.score]}.</strong> {s.verdict}
      </p>
      {!rule.ok && <p className="small meter-label">{rule.reason}</p>}
      {s.notes.length > 0 && (
        <ul className="small meter-notes">
          {s.notes.map((n, i) => (
            <li key={i}>{n}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** "Suggest a passphrase", and the explanation of why it is worth taking. */
export function SuggestPassphrase({ onPick }: { onPick: (phrase: string) => void }) {
  return (
    <div className="small muted" style={{ margin: '0.4rem 0 0.8rem' }}>
      <button type="button" className="small" onClick={() => onPick(suggestPassphrase(6))}>
        🎲 Suggest a passphrase
      </button>{' '}
      Six ordinary words with spaces between them. Easier to remember than a jumble of symbols, and far harder to
      guess. Write it down and keep the paper somewhere only you can get to.
    </div>
  );
}
