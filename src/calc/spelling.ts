// Automatic correction, done entirely on the device: a list of common
// mistypings (English and pharmaceutics terms) plus a few tidy-up rules.
// It is a dictionary, not a grammar checker: it never rewrites your meaning.

/** Mistyping -> correct word. Lower-case keys; capitalisation is kept. */
export const TYPOS: Record<string, string> = {
  // everyday English
  abou: 'about', accomodate: 'accommodate', acheive: 'achieve', acheived: 'achieved', acn: 'can',
  adn: 'and', agian: 'again', allready: 'already', alot: 'a lot', alredy: 'already',
  anaylsis: 'analysis', aproximately: 'approximately', aquired: 'acquired',
  arguement: 'argument', assesment: 'assessment', avaliable: 'available', basicly: 'basically',
  becuase: 'because', befor: 'before', begining: 'beginning', beleive: 'believe', betwen: 'between',
  calender: 'calendar', cant: "can't", carefull: 'careful', catagory: 'category', cauesd: 'caused',
  comit: 'commit', commited: 'committed', comparision: 'comparison', completly: 'completely',
  conclusin: 'conclusion', consistant: 'consistent', continous: 'continuous', convinient: 'convenient',
  defferent: 'different', definately: 'definitely', dependant: 'dependent', desicion: 'decision',
  diferent: 'different', diffrent: 'different', dificult: 'difficult', dont: "don't", durring: 'during',
  efect: 'effect', enviroment: 'environment', equiment: 'equipment', equipement: 'equipment',
  especialy: 'especially', evalutation: 'evaluation', exmaple: 'example', experiement: 'experiment',
  experiemnt: 'experiment', experment: 'experiment', explaination: 'explanation', finaly: 'finally',
  folowing: 'following', foward: 'forward', fro: 'for', futher: 'further', goverment: 'government',
  grat: 'great', happend: 'happened', hte: 'the', howver: 'however',
  immediatly: 'immediately', incase: 'in case', independant: 'independent', inital: 'initial',
  interpretaion: 'interpretation', irrelevent: 'irrelevant', isnt: "isn't", knowlege: 'knowledge',
  labratory: 'laboratory', laborator: 'laboratory', lenght: 'length', liek: 'like', littel: 'little',
  maintanance: 'maintenance', managment: 'management', measurment: 'measurement', mesurement: 'measurement',
  neccessary: 'necessary', necesary: 'necessary', noticable: 'noticeable', ocasion: 'occasion',
  occured: 'occurred', occurence: 'occurrence', ofcourse: 'of course', ofthe: 'of the', opinon: 'opinion',
  oppurtunity: 'opportunity', paralel: 'parallel', particulary: 'particularly', perfom: 'perform',
  performence: 'performance', perhasp: 'perhaps', persue: 'pursue', posible: 'possible', possable: 'possible',
  preffered: 'preferred', preperation: 'preparation', probaly: 'probably', proccess: 'process',
  procede: 'proceed', proces: 'process', prosedure: 'procedure', proceedure: 'procedure',
  recieve: 'receive', recieved: 'received', recomend: 'recommend', recomended: 'recommended',
  refered: 'referred', relevent: 'relevant', reponse: 'response', reserch: 'research', resluts: 'results',
  reults: 'results', resutls: 'results', seperate: 'separate', seperated: 'separated', seperately: 'separately',
  sepration: 'separation', shoud: 'should', similiar: 'similar', simmilar: 'similar', sould: 'should', succesful: 'successful', successfull: 'successful', sucess: 'success',
  sugest: 'suggest', supose: 'suppose', suprising: 'surprising', temperture: 'temperature',
  temprature: 'temperature', tempreture: 'temperature', tendancy: 'tendency', teh: 'the', tehn: 'then',
  thier: 'their', threshhold: 'threshold', tihs: 'this', tommorow: 'tomorrow', tommorrow: 'tomorrow',
  truely: 'truly', unitl: 'until', untill: 'until', usefull: 'useful', usualy: 'usually',
  verfy: 'verify', wasnt: "wasn't", wether: 'whether', wich: 'which', whith: 'with', wiht: 'with',
  wont: "won't", worls: 'world', woudl: 'would', writen: 'written', yeild: 'yield', yeilds: 'yields',

  // pharmaceutics and this thesis
  absorbtion: 'absorption', acidc: 'acidic', agonsit: 'agonist', agonsits: 'agonists',
  apparant: 'apparent', aquous: 'aqueous', asay: 'assay', bioavailibility: 'bioavailability', calibaration: 'calibration', carbapol: 'carbopol',
  carbopool: 'carbopol', cellulouse: 'cellulose', chitosin: 'chitosan',
  chitozan: 'chitosan', cummulative: 'cumulative', cumalative: 'cumulative', dialisys: 'dialysis',
  diffussion: 'diffusion', disolution: 'dissolution', dissolutiom: 'dissolution', dissoultion: 'dissolution',
  excepient: 'excipient', excipeint: 'excipient', exipient: 'excipient', formualtion: 'formulation',
  formulaton: 'formulation', fromulation: 'formulation', gellation: 'gelation', homogenous: 'homogeneous', hidrogel: 'hydrogel', hygroscopc: 'hygroscopic',
  intranasl: 'intranasal', instranasal: 'intranasal', kinetcs: 'kinetics', kientics: 'kinetics',
  mucoadhesvie: 'mucoadhesive', mucoadhessive: 'mucoadhesive', mucoadesive: 'mucoadhesive', nasl: 'nasal', opthalmic: 'ophthalmic',
  permeabilty: 'permeability', permeatoin: 'permeation', permation: 'permeation',
  pharmacutical: 'pharmaceutical', pharmaceutcal: 'pharmaceutical', poloxomer: 'poloxamer',
  poloxamar: 'poloxamer', ploxamer: 'poloxamer', polimer: 'polymer', polymar: 'polymer',
  gelan: 'gellan', gellen: 'gellan', gellann: 'gellan', deacetylted: 'deacetylated',
  maltopyranosid: 'maltopyranoside', maltopyranocide: 'maltopyranoside', maltosid: 'maltoside',
  manitol: 'mannitol', mannitole: 'mannitol', sumatryptan: 'sumatriptan', sumitriptan: 'sumatriptan',
  mucoadhesian: 'mucoadhesion', ciliotoxicty: 'ciliotoxicity', deposistion: 'deposition',
  precipitaion: 'precipitation', preformulaton: 'preformulation', rehological: 'rheological',
  reological: 'rheological', rehology: 'rheology', sonicaton: 'sonication', soluablity: 'solubility',
  solublity: 'solubility', stabilty: 'stability', surfactent: 'surfactant',
  syringability: 'syringeability', thermoreversable: 'thermoreversible', thixotropc: 'thixotropic',
  tonicty: 'tonicity', viscocity: 'viscosity', viscosty: 'viscosity',
  vicosity: 'viscosity',
};

/** Words whose capitalisation must never be changed. */
const KEEP_CASE = new Set([
  'pH', 'mL', 'mg', 'µg', 'kg', 'mPa', 'cP', 'nm', 'rpm', 'mm', 'cm', 'mmHg', 'mOsm',
  'HPMC', 'PBS', 'SNF', 'UV', 'HPLC', 'DSC', 'FTIR', 'XRD', 'SEM', 'API', 'BBD', 'CCD',
  'w/w', 'w/v', 'v/v', 'mg/mL', 'µg/mL', 'r2', 'n', 'pKa', 'logP', 'in', 'ex',
]);

/** Links, file names and DOIs: left exactly as typed. */
const KEEP_WHOLE = /^(https?:\/\/|www\.|doi:|10\.\d{4})|\.(pdf|docx?|xlsx?|pptx?|png|jpe?g|gif|csv|tsv|txt|zip|com|org|net|edu|gov|io|co)\b/i;

/** Words that normally end in a dot without ending the sentence. */
const ABBREVIATIONS = new Set(['etc', 'vs', 'approx', 'fig', 'figs', 'tab', 'eq', 'al', 'dr', 'mr', 'mrs', 'ms', 'prof', 'no', 'vol', 'pp', 'min', 'max', 'ca', 'cf', 'wt']);

export interface CorrectOptions {
  /** Extra corrections of your own: mistyping -> word. */
  custom?: Record<string, string>;
  /** Fix spacing and capital letters as well as spelling. Default true. */
  tidy?: boolean;
}

const matchCase = (replacement: string, original: string): string => {
  if (original === original.toUpperCase() && original.length > 1) return replacement.toUpperCase();
  if (original[0] === original[0].toUpperCase()) return replacement[0].toUpperCase() + replacement.slice(1);
  return replacement;
};

/** Looks one word up in the correction lists. Returns null when it is fine. */
export function correctWord(word: string, opts: CorrectOptions = {}): string | null {
  const bare = word.replace(/^[^\p{L}']+|[^\p{L}']+$/gu, '');
  if (!bare || KEEP_CASE.has(bare)) return null;
  const key = bare.toLowerCase();
  const to = opts.custom?.[key] ?? TYPOS[key];
  if (!to || to.toLowerCase() === key) return null;
  return word.replace(bare, matchCase(to, bare));
}

/** Corrects every word in a piece of text, and tidies spacing and capitals. */
export function autocorrect(text: string, opts: CorrectOptions = {}): string {
  if (!text) return text;
  let out = text.replace(/[\p{L}'][\p{L}'-]*/gu, (w) => correctWord(w, opts) ?? w);
  if (opts.tidy === false) return out;

  out = out
    // "i think" -> "I think"
    .replace(/(^|[\s(])i(?=[\s,.!?;:)]|$)/g, (_m, p1) => `${p1}I`)
    // no space before punctuation
    .replace(/[ \t]+([,.;:!?])/g, '$1')
    // repeated spaces and repeated punctuation
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/([,;:!?]){2,}/g, '$1');

  // A missing space after punctuation, but never inside a link, a file name
  // or an abbreviation such as "e.g." or "et al."
  out = out
    .split(/(\s+)/)
    .map((tok) => (KEEP_WHOLE.test(tok) ? tok : spaceAfterPunctuation(tok)))
    .join('');

  // Capital letter at the start of each sentence (units such as pH, and
  // abbreviations such as "e.g.", are left alone).
  out = out.replace(
    /(^|\n[^\S\n]*|([\p{L}]+)([.!?])[^\S\n]+)(\p{Ll}[\p{L}']*)/gu,
    (m, lead: string, prevWord: string | undefined, _dot: string, word: string, offset: number) => {
      if (KEEP_CASE.has(word)) return m;
      if (prevWord && isAbbreviation(prevWord, out, offset + lead.indexOf(prevWord))) return m;
      return lead + word[0].toUpperCase() + word.slice(1);
    },
  );
  return out;
}

/** "etc.Then" -> "etc. Then", but "e.g.at" and "et al.reported" are left as typed. */
function spaceAfterPunctuation(token: string): string {
  return token
    .replace(/([,;:])(?=[\p{L}])/gu, '$1 ')
    .replace(/([\p{L}]+)([.!?])(?=[\p{L}])/gu, (m, word: string, dot: string, offset: number) =>
      isAbbreviation(word, token, offset) ? m : `${word}${dot} `,
    );
}

/** True for "etc.", "al." and for single letters of an initialism such as "e.g.". */
function isAbbreviation(word: string, text: string, at: number): boolean {
  if (ABBREVIATIONS.has(word.toLowerCase())) return true;
  if (word.length !== 1) return false;
  // "...e." before it, or ".g." after it: both mean an initialism.
  return /\p{L}\.$/u.test(text.slice(0, at)) || /^\.\p{L}\./u.test(text.slice(at + 1));
}

export function corrections(text: string, opts: CorrectOptions = {}): { from: string; to: string }[] {
  const out: { from: string; to: string }[] = [];
  for (const w of text.match(/[\p{L}'][\p{L}'-]*/gu) ?? []) {
    const fixed = correctWord(w, opts);
    if (fixed && fixed !== w) out.push({ from: w, to: fixed });
  }
  return out;
}

/** Words of a text with where they start, for the spelling check. */
export function words(text: string): { word: string; start: number }[] {
  const out: { word: string; start: number }[] = [];
  const re = /[\p{L}][\p{L}'’-]*/gu;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) out.push({ word: m[0], start: m.index });
  return out;
}

/** Words that a dictionary does not know. Numbers, units and codes are skipped. */
export function unknownWords(text: string, known: (w: string) => boolean): { word: string; start: number }[] {
  return words(text).filter(({ word }) => {
    if (word.length < 3) return false;
    if (KEEP_CASE.has(word)) return false;
    if (/\d/.test(word)) return false;
    if (word === word.toUpperCase()) return false; // abbreviations such as HPMC
    const plain = word.replace(/[’']s$/, '');
    return !known(plain) && !known(plain.toLowerCase());
  });
}

/** Replaces one word at a known position (used when you accept a suggestion). */
export function replaceAt(text: string, start: number, length: number, replacement: string): string {
  return text.slice(0, start) + replacement + text.slice(start + length);
}
