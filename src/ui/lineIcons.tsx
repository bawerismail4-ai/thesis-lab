/**
 * A drawn icon set for the sections.
 *
 * The emoji the app shipped with are drawn by the operating system: they are
 * coloured, cartoonish, and different on every device. Initials were tried in
 * their place and were worse - two letters in a box say nothing about what a
 * section holds, and a menu of them reads like a filing cabinet.
 *
 * So these are drawn here: one stroke weight, no colour of their own, taking
 * whatever the palette gives them. They say what the section is about without
 * shouting, which is the thing neither emoji nor initials managed.
 *
 * HOW A SECTION GETS ONE
 *
 * The student can invent, rename and delete sections without touching any
 * code, so there is no table of section names to look an icon up in. Instead
 * each section is matched in three passes:
 *
 *   1. By the emoji it already carries. These were chosen to mean something -
 *      a thermometer for gelation temperature, a nose for nasal deposition -
 *      so they are the most reliable signal there is, including for a section
 *      the student made themselves and picked an emoji for.
 *   2. By words in its name, for a section whose emoji is unknown.
 *   3. Failing both, a plain document mark, which says "a section" and does
 *      not pretend to know more.
 *
 * All of them are stroked paths on a 24-unit grid. Nothing is filled, so they
 * stay legible at the size a menu uses and on a dark background.
 */

export type LineIconName =
  | 'flask' | 'beaker' | 'vial' | 'droplet' | 'thermometer' | 'microscope'
  | 'chartLine' | 'chartBar' | 'document' | 'book' | 'clipboard' | 'clock'
  | 'shield' | 'nose' | 'paw' | 'balance' | 'grid' | 'camera' | 'pen'
  | 'calculator' | 'chat' | 'checklist' | 'spray' | 'box' | 'target' | 'wave'
  | 'dish' | 'lens' | 'flow' | 'calendar' | 'layers' | 'molecule' | 'people'
  | 'image' | 'inbox' | 'gauge' | 'dot';

export const LINE_ICONS: Record<LineIconName, React.ReactNode> = {
  flask: (
    <>
      <path d="M9.5 3v6.4L5.3 17.6A2 2 0 0 0 7.1 20.6h9.8a2 2 0 0 0 1.8-3L14.5 9.4V3" />
      <path d="M8.3 3h7.4" />
      <path d="M7.6 14.4h8.8" />
    </>
  ),
  beaker: (
    <>
      <path d="M7 4.2v13.4a2.6 2.6 0 0 0 2.6 2.6h4.8a2.6 2.6 0 0 0 2.6-2.6V4.2" />
      <path d="M5.6 4.2h12.8" />
      <path d="M7 12.6h10" />
      <path d="M7 16h10" />
    </>
  ),
  vial: (
    <>
      <path d="M10 3.2v14a2 2 0 0 0 4 0v-14" />
      <path d="M8.6 3.2h6.8" />
      <path d="M10 11.4h4" />
    </>
  ),
  droplet: <path d="M12 3.4c3.4 3.6 5.8 6.6 5.8 9.5a5.8 5.8 0 1 1-11.6 0c0-2.9 2.4-5.9 5.8-9.5z" />,
  thermometer: (
    <>
      <path d="M14 14.4V5.2a2 2 0 0 0-4 0v9.2a4.4 4.4 0 1 0 4 0z" />
      <path d="M12 9.6v5.6" />
    </>
  ),
  microscope: (
    <>
      <path d="M8.6 15.4l-1.4-2.2 5.2-3.3 1.4 2.2a3.1 3.1 0 0 1-5.2 3.3z" />
      <path d="M11.4 7.3l1.6-1 1.5 2.3" />
      <path d="M6.5 20.4h11" />
      <path d="M10.5 20.4c3.6-.6 5.8-2.6 6.2-5.6" />
    </>
  ),
  chartLine: (
    <>
      <path d="M4.4 4v15.6h15.2" />
      <path d="M7.4 16l3.6-4.8 3 2.6 3.6-6" />
    </>
  ),
  chartBar: (
    <>
      <path d="M4.4 4v15.6h15.2" />
      <path d="M8 19.6v-5.4" />
      <path d="M12 19.6v-9" />
      <path d="M16 19.6v-3.4" />
    </>
  ),
  document: (
    <>
      <path d="M14 3.4H7.4A1.6 1.6 0 0 0 5.8 5v14a1.6 1.6 0 0 0 1.6 1.6h9.2A1.6 1.6 0 0 0 18.2 19V7.6z" />
      <path d="M14 3.4v4.2h4.2" />
      <path d="M8.8 12.4h6.4" />
      <path d="M8.8 16h4.6" />
    </>
  ),
  book: (
    <>
      <path d="M4.6 5.2A2.4 2.4 0 0 1 7 4h5v15H7a2.4 2.4 0 0 0-2.4 1.2z" />
      <path d="M19.4 5.2A2.4 2.4 0 0 0 17 4h-5v15h5a2.4 2.4 0 0 1 2.4 1.2z" />
    </>
  ),
  clipboard: (
    <>
      <path d="M9 4.6H7.4A1.6 1.6 0 0 0 5.8 6.2V19a1.6 1.6 0 0 0 1.6 1.6h9.2A1.6 1.6 0 0 0 18.2 19V6.2a1.6 1.6 0 0 0-1.6-1.6H15" />
      <rect x="9" y="2.8" width="6" height="3.6" rx="1" />
      <path d="M8.8 12h6.4" />
      <path d="M8.8 15.6h4.4" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.2" />
      <path d="M12 7.2V12l3.2 2" />
    </>
  ),
  shield: <path d="M12 3.3l7 2.6v5.5c0 4.3-2.9 7.6-7 9.3-4.1-1.7-7-5-7-9.3V5.9z" />,
  nose: (
    <>
      <path d="M13.6 3.4v7.2c0 1.4.9 2.1 1.9 3 .8.8.6 2-.6 2.2l-1.5.3" />
      <path d="M13.4 16.1c0 2-1.4 3.3-3.6 3.3-2 0-3.6-1.3-3.6-3.2 0-1.4.7-2.2 1.4-3" />
      <path d="M9.4 16.3c.7 0 1.3.3 1.8.7" />
    </>
  ),
  paw: (
    <>
      <ellipse cx="8" cy="8.6" rx="1.7" ry="2.2" />
      <ellipse cx="12.6" cy="7.2" rx="1.7" ry="2.3" />
      <ellipse cx="17" cy="9.4" rx="1.6" ry="2" />
      <path d="M12.4 12.2c2.6 0 4.6 1.9 4.6 4 0 1.9-1.6 2.8-3.1 2.4l-1.5-.4a4 4 0 0 0-2 0l-1.5.4c-1.5.4-3.1-.5-3.1-2.4 0-2.1 2-4 4.6-4z" />
    </>
  ),
  balance: (
    <>
      <path d="M12 4.4v15.2" />
      <path d="M7 19.6h10" />
      <path d="M4.2 7.6h15.6" />
      <path d="M4.2 7.6l-2 5.2a3.2 3.2 0 0 0 6.4 0z" />
      <path d="M19.8 7.6l2 5.2a3.2 3.2 0 0 1-6.4 0z" />
    </>
  ),
  grid: (
    <>
      <rect x="4" y="4" width="7" height="7" rx="1.2" />
      <rect x="13" y="4" width="7" height="7" rx="1.2" />
      <rect x="4" y="13" width="7" height="7" rx="1.2" />
      <rect x="13" y="13" width="7" height="7" rx="1.2" />
    </>
  ),
  camera: (
    <>
      <path d="M4.4 8.6h3.1l1.4-2.2h6.2l1.4 2.2h3.1a1.4 1.4 0 0 1 1.4 1.4v8a1.4 1.4 0 0 1-1.4 1.4H4.4A1.4 1.4 0 0 1 3 18V10a1.4 1.4 0 0 1 1.4-1.4z" />
      <circle cx="12" cy="13.6" r="3.4" />
    </>
  ),
  pen: (
    <>
      <path d="M15.6 4.4l4 4-9.6 9.6-5 1 1-5z" />
      <path d="M13.6 6.4l4 4" />
    </>
  ),
  calculator: (
    <>
      <rect x="5.4" y="3" width="13.2" height="18" rx="2" />
      <path d="M8.4 7.2h7.2" />
      <path d="M8.8 12h.01" />
      <path d="M12 12h.01" />
      <path d="M15.2 12h.01" />
      <path d="M8.8 16.4h.01" />
      <path d="M12 16.4h.01" />
      <path d="M15.2 16.4h.01" />
    </>
  ),
  chat: (
    <>
      <path d="M20.2 12.6c0 3.9-3.7 7-8.2 7a9.4 9.4 0 0 1-2.6-.4L4.6 21l1.4-3.8a6.6 6.6 0 0 1-2.2-4.6c0-3.9 3.7-7 8.2-7s8.2 3.1 8.2 7z" />
      <path d="M8.8 12h.01" />
      <path d="M12 12h.01" />
      <path d="M15.2 12h.01" />
    </>
  ),
  checklist: (
    <>
      <path d="M4.2 6.4l1.6 1.6 2.6-2.8" />
      <path d="M4.2 13.2l1.6 1.6 2.6-2.8" />
      <path d="M4.2 20l1.6-1.6" />
      <path d="M11.4 6.6h8.4" />
      <path d="M11.4 13.4h8.4" />
      <path d="M11.4 19.4h8.4" />
    </>
  ),
  spray: (
    <>
      <path d="M8.6 8.6h5.2a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H8.6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z" />
      <path d="M9.6 8.6V5.4h3.2v3.2" />
      <path d="M17.6 5h.01" />
      <path d="M20.4 6.8h.01" />
      <path d="M17.8 9.2h.01" />
      <path d="M20.8 11h.01" />
    </>
  ),
  box: (
    <>
      <path d="M3.8 7.6L12 3.6l8.2 4v8.8L12 20.4l-8.2-4z" />
      <path d="M3.8 7.6L12 11.6l8.2-4" />
      <path d="M12 11.6v8.8" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="8.2" />
      <circle cx="12" cy="12" r="4.4" />
      <circle cx="12" cy="12" r="0.9" />
    </>
  ),
  wave: <path d="M3 13.4c2.2-5.4 4-5.4 6 0s3.8 5.4 6 0 3.8-5.4 6 0" />,
  dish: (
    <>
      <circle cx="12" cy="12" r="8.2" />
      <path d="M4.6 9.2h14.8" />
      <path d="M9.4 13.6h.01" />
      <path d="M13.4 15.6h.01" />
      <path d="M14.6 12h.01" />
    </>
  ),
  lens: (
    <>
      <circle cx="10.8" cy="10.8" r="6.2" />
      <path d="M15.4 15.4L20.4 20.4" />
      <path d="M8.4 10.8h4.8" />
    </>
  ),
  flow: (
    <>
      <path d="M3.4 18.4h4.2v-5h4.4v-5h4.4V4.6" />
      <path d="M19.6 7.4l-2.2-2.8-2.2 2.8" />
      <path d="M3.4 20.8h17.2" />
    </>
  ),
  calendar: (
    <>
      <rect x="4" y="5.4" width="16" height="15" rx="2" />
      <path d="M4 10h16" />
      <path d="M8.6 3.4v4" />
      <path d="M15.4 3.4v4" />
    </>
  ),
  layers: (
    <>
      <path d="M12 3.6l8.4 4.2L12 12 3.6 7.8z" />
      <path d="M3.6 12.2L12 16.4l8.4-4.2" />
      <path d="M3.6 16.4L12 20.6l8.4-4.2" />
    </>
  ),
  molecule: (
    <>
      <circle cx="6.4" cy="7.4" r="2.2" />
      <circle cx="17.4" cy="9" r="2.2" />
      <circle cx="11" cy="17.6" r="2.2" />
      <path d="M8.4 8.4l6.8 .4" />
      <path d="M16.4 11l-4.2 4.8" />
      <path d="M7.4 9.4l2.6 6.2" />
    </>
  ),
  people: (
    <>
      <circle cx="9" cy="8.4" r="3" />
      <path d="M3.6 20c0-3.2 2.4-5.4 5.4-5.4s5.4 2.2 5.4 5.4" />
      <path d="M16 6.2a3 3 0 0 1 0 5.8" />
      <path d="M17 14.9c2 .7 3.4 2.6 3.4 5.1" />
    </>
  ),
  image: (
    <>
      <rect x="3.6" y="5" width="16.8" height="14" rx="2" />
      <circle cx="9" cy="10" r="1.6" />
      <path d="M3.9 16.6l4.6-4.1 3.5 3 2.8-2.4 5 4.4" />
    </>
  ),
  inbox: (
    <>
      <path d="M3.8 13.4h4l1.4 2.6h5.6l1.4-2.6h4" />
      <path d="M5.4 5.2h13.2l1.6 8.2V18a2 2 0 0 1-2 2H5.8a2 2 0 0 1-2-2v-4.6z" />
    </>
  ),
  gauge: (
    <>
      <path d="M4 17a8.6 8.6 0 1 1 16 0" />
      <path d="M12 17l4.2-5" />
      <path d="M12 17h.01" />
    </>
  ),
  dot: (
    <>
      <circle cx="12" cy="12" r="7.6" />
      <path d="M12 8.6v6.8" />
      <path d="M8.6 12h6.8" />
    </>
  ),
};

/**
 * The emoji a section carries, read as a meaning.
 *
 * This is the first pass because it is the most reliable: whoever chose a
 * thermometer for the gelation temperature was saying what that section is,
 * and the same is true of an emoji the student picks for a section of their
 * own.
 */
const BY_EMOJI: Record<string, LineIconName> = {
  '\u{1F9EA}': 'flask', '\u{2697}': 'flask', '\u{1F9F4}': 'beaker', '\u{1FAD9}': 'vial',
  '\u{1F4A7}': 'droplet', '\u{1F321}': 'thermometer', '\u{1F52C}': 'microscope',
  '\u{1F4C9}': 'chartLine', '\u{1F4C8}': 'chartLine', '\u{1F4CA}': 'chartBar',
  '\u{1F4DD}': 'document', '\u{1F4C4}': 'document', '\u{1F9FE}': 'document',
  '\u{1F4D3}': 'book', '\u{1F4DA}': 'book', '\u{1F4D6}': 'book', '\u{1F4D2}': 'book',
  '\u{1F4CB}': 'clipboard', '\u{23F1}': 'clock', '\u{23F3}': 'clock', '\u{1F552}': 'clock',
  '\u{1F6E1}': 'shield', '\u{1F9EF}': 'shield', '\u{1F443}': 'nose', '\u{1F400}': 'paw',
  '\u{1F42D}': 'paw', '\u{2696}': 'balance', '\u{1F9E9}': 'grid', '\u{1F4F7}': 'camera',
  '\u{270D}': 'pen', '\u{270F}': 'pen', '\u{1F9EE}': 'calculator', '\u{1F4AC}': 'chat',
  '\u{2705}': 'checklist', '\u{1F4A8}': 'spray', '\u{1F4E6}': 'box', '\u{1F9F4}2': 'box',
  '\u{1F3AF}': 'target', '\u{1F30A}': 'wave', '\u{1F36F}': 'wave', '\u{1F9EB}': 'dish',
  '\u{1F50E}': 'lens', '\u{1F50D}': 'lens', '\u{1F6A6}': 'flow', '\u{1F504}': 'flow',
  '\u{1F4C5}': 'calendar', '\u{1F4C6}': 'calendar', '\u{1F9CA}': 'layers',
  '\u{1F48A}': 'molecule', '\u{1F9EC}': 'molecule', '\u{1F465}': 'people',
  '\u{1F5BC}': 'image', '\u{1F4E5}': 'inbox', '\u{1F4C2}': 'inbox', '\u{1F4C1}': 'inbox',
  '\u{1FAD9}2': 'vial', '\u{1F9F7}': 'layers', '\u{1F9C2}': 'molecule', '\u{1F95A}': 'dish',
  '\u{1F441}': 'lens', '\u{1F3E0}': 'gauge', '\u{1F4BE}': 'box', '\u{1F511}': 'shield',
  '\u{1F512}': 'shield', '\u{1F9F0}': 'box', '\u{1FAC0}': 'molecule', '\u{1F9F7}2': 'layers',
  '\u{1F4F1}': 'gauge', '\u{2699}': 'gauge',
};

/**
 * Words in a section's name, for one whose emoji says nothing.
 *
 * Order matters, and the first few are here because of what they did on
 * screen. A name is often two words where the SECOND is the specific one:
 * "Thesis progress" is a progress bar, not a thesis, and "Batch flow" is a
 * pipeline, not a batch. Put the general rules first and both of those come
 * out wrong, so the few words that describe a whole screen go above the words
 * that describe a subject.
 */
const BY_WORD: [RegExp, LineIconName][] = [
  [/progress|completion|dashboard|overview|\bstatus\b/i, 'gauge'],
  [/\bflow\b|\bgates?\b|pipeline|\bpass(es|ed|ing)?\b/i, 'flow'],
  [/nasal|nose|nostril|cast|deposit/i, 'nose'],
  [/in vivo|animal|\brats?\b|\bmouse\b|\bmice\b|pharmacokinet|plasma/i, 'paw'],
  [/temperature|thermal|dsc|calorimet/i, 'thermometer'],
  [/rheolog|viscos|shear|flow curve/i, 'wave'],
  [/microbio|sterilit|preservativ|\bplates?\b|colony|contamina/i, 'dish'],
  [/spray|actuat|droplet size|plume/i, 'spray'],
  [/release|permeat|dissolut|diffus|kinetic/i, 'chartLine'],
  [/statistic|anova|design|\bdoe\b|factorial|power|\bkey results?\b|\bsummary\b/i, 'chartBar'],
  [/weigh|balance|\bmass\b|gravimet/i, 'balance'],
  [/matrix|combination|screen/i, 'grid'],
  [/photo|picture|image|micrograph|\bsem\b/i, 'image'],
  [/calculat|convert|arithmet/i, 'calculator'],
  [/supervisor|meeting|chat|message|discussion/i, 'chat'],
  [/reference|citation|literature|librar|bibliograph/i, 'book'],
  [/notebook|journal|diary|\blog\b/i, 'book'],
  [/protocol|procedure|method|step|sop/i, 'clipboard'],
  [/task|checklist|verif|sign.?off|review|audit|\bcheck(ed|ing|s|list)?\b/i, 'checklist'],
  [/risk|safety|hazard|irritat|toxic|tolerab/i, 'shield'],
  [/target|criteri|quality|qbd|specification/i, 'target'],
  [/batch|formulation|trial|experiment/i, 'flask'],
  [/solubilit|dissolve|solution|hydrat|gellan/i, 'beaker'],
  [/\bph\b|buffer|osmolal|tonicit|droplet|water|moisture/i, 'droplet'],
  [/sample|aliquot|vial|tube/i, 'vial'],
  [/stabilit|storage|shelf|stage|layer/i, 'layers'],
  [/inventor|material|stock|supplier|reagent/i, 'box'],
  [/import|upload|intake|received/i, 'inbox'],
  [/calendar|today|schedule|\bplan\b|\bdays?\b/i, 'calendar'],
  [/drug|molecul|compound|chemic|structure|ftir|nmr|spectr/i, 'molecule'],
  [/character|identif|assay|purity|hplc|\buv\b|chromatograph|\bsearch\b|\bfind\b/i, 'lens'],
  [/microscop|observ|appearance|clarity|visual/i, 'microscope'],
  [/\btimes?\b|timer|duration|clock|\bhours?\b/i, 'clock'],
  [/writ|draft|chapter|thesis|manuscript|report/i, 'pen'],
  [/people|team|particip|subject|panel/i, 'people'],
  [/device|instrument|meter|monitor/i, 'gauge'],
  [/document|\bnotes?\b|\bforms?\b|\bsheets?\b/i, 'document'],
];

/** Strip the modifiers an emoji may carry, so a lookup matches. */
function bareEmoji(glyph: string): string {
  return glyph.replace(/[\uFE0E\uFE0F\u200D\u{1F3FB}-\u{1F3FF}]/gu, '').trim();
}

/** Which drawn icon stands for a section. */
export function lineIconFor(glyph: string | undefined, label: string): LineIconName {
  if (glyph) {
    const hit = BY_EMOJI[bareEmoji(glyph)];
    if (hit) return hit;
  }
  for (const [re, name] of BY_WORD) if (re.test(label)) return name;
  return 'document';
}
