// The English dictionary used by "Check spelling". It lives in the app
// itself (public/dict), so checking works with no internet, and the words
// you add are kept in your encrypted vault.
import type { Vault } from '../core/vault';

type Speller = { correct: (w: string) => boolean; suggest: (w: string) => string[] };

let loading: Promise<Speller> | null = null;

/** Loads the dictionary once, the first time you check something. */
export function loadDictionary(): Promise<Speller> {
  if (!loading) {
    loading = (async () => {
      const base = new URL('.', document.baseURI).href;
      const [nspellMod, aff, dic] = await Promise.all([
        import('nspell'),
        fetch(base + 'dict/en.aff').then((r) => r.text()),
        fetch(base + 'dict/en.dic').then((r) => r.text()),
      ]);
      const nspell = (nspellMod as { default: (a: string, d: string) => Speller }).default;
      return nspell(aff, dic);
    })().catch((e) => {
      loading = null;
      throw e;
    });
  }
  return loading;
}

const WORDS_KEY = 'myWords';
const FIXES_KEY = 'myFixes';

/**
 * Early versions kept these two lists in the unencrypted settings table.
 * This moves them into the encrypted vault (and so into backups), once.
 */
export async function moveWordsIntoVault(v: Vault): Promise<void> {
  for (const key of [WORDS_KEY, FIXES_KEY]) {
    const old = await v.getMeta<unknown>(key);
    if (old === undefined) continue;
    if (v.getSecret(key) === undefined) await v.setSecret(key, old);
    await v.deleteMeta(key);
  }
}

/** Words you told the app to accept (stored encrypted). */
export async function myWords(v: Vault): Promise<string[]> {
  return v.getSecret<string[]>(WORDS_KEY) ?? [];
}

export async function addMyWord(v: Vault, word: string): Promise<void> {
  const list = await myWords(v);
  if (!list.includes(word)) await v.setSecret(WORDS_KEY, [...list, word]);
}

/** Your own corrections: mistyping -> word (stored encrypted). */
export async function myFixes(v: Vault): Promise<Record<string, string>> {
  return v.getSecret<Record<string, string>>(FIXES_KEY) ?? {};
}

export async function addMyFix(v: Vault, from: string, to: string): Promise<void> {
  const fixes = await myFixes(v);
  await v.setSecret(FIXES_KEY, { ...fixes, [from.toLowerCase()]: to });
}

export async function removeMyFix(v: Vault, from: string): Promise<void> {
  const fixes = { ...(await myFixes(v)) };
  delete fixes[from.toLowerCase()];
  await v.setSecret(FIXES_KEY, fixes);
}
