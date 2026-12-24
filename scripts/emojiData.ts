/**
 * Writes the data of the emoji picker of Soroe UI (packages/ui/jsx/lib/emojiData/): `mise run ui:emoji`.
 * Run it again when Unicode adds emoji: change the two versions below, and read the diff.
 *
 * Where the data comes from, both from the Unicode Consortium under the Unicode License v3
 * (packages/ui/jsx/lib/emojiData/LICENSE-UNICODE.txt):
 * - the list, its order, the groups and the version of each emoji: `emoji-test.txt` of UTS #51;
 * - the names and the search words in English, Japanese and Chinese: the annotations of CLDR.
 *
 * What it writes is its own format, made for a small download: see `emojiList.ts` beside the data.
 */
import { join } from 'node:path';

const EMOJI = '17.0';
const CLDR = '49.0.0';
const LIST = `https://raw.githubusercontent.com/unicode-org/unicodetools/main/unicodetools/data/emoji/${EMOJI}/emoji-test.txt`;
const cldr = (kind: 'annotations' | 'annotationsDerived', language: string): string =>
  `https://raw.githubusercontent.com/unicode-org/cldr-json/${CLDR}/cldr-json/cldr-${
    kind === 'annotations' ? 'annotations-full' : 'annotations-derived-full'
  }/${kind}/${language}/annotations.json`;

const OUT = join(import.meta.dir, '../packages/ui/jsx/lib/emojiData');
/** The file of each language, by the language of CLDR. */
const LANGUAGES = { en: 'en', ja: 'ja', zh: 'zh' } as const;
/** In the order of emoji-test.txt. `Component` (skin tones, hair) is not a group to choose from. */
const GROUPS: Record<string, string> = {
  'Smileys & Emotion': 'smileys',
  'People & Body': 'people',
  'Animals & Nature': 'animals',
  'Food & Drink': 'food',
  'Travel & Places': 'travel',
  Activities: 'activities',
  Objects: 'objects',
  Symbols: 'symbols',
  Flags: 'flags',
};

const VS16 = '\u{FE0F}';
const ZWJ = '\u{200D}';
const TONES = ['\u{1F3FB}', '\u{1F3FC}', '\u{1F3FD}', '\u{1F3FE}', '\u{1F3FF}'];
const TONE = /[\u{1F3FB}-\u{1F3FF}]/gu;
/** Where a skin tone goes in an emoji that takes one. No emoji has it. */
const PLACE = '~';

type Listed = { emoji: string; group: string; version: string };

const get = async (url: string): Promise<string> => {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${String(response.status)} ${url}`);
  return response.text();
};

function listOf(text: string): Listed[] {
  const all: Listed[] = [];
  let group = '';
  for (const line of text.split('\n')) {
    const heading = /^# group: (?<name>.+)$/u.exec(line)?.groups?.['name'];
    if (heading !== undefined) group = heading;
    const found = /^[0-9A-F ]+; fully-qualified\s+# (?<emoji>\S+) E(?<version>[\d.]+) /u.exec(
      line,
    )?.groups;
    if (found === undefined || !(group in GROUPS)) continue;
    all.push({ emoji: found['emoji'] ?? '', group, version: found['version'] ?? '' });
  }
  return all;
}

const bare = (emoji: string): string => emoji.replaceAll(VS16, '');

type Entry = Listed & {
  /** With `~` where the tone goes, for an emoji that takes one. */
  template: string;
  /** What stands in the places without a tone: nothing, or the sign that asks for the picture. */
  plain: '' | typeof VS16;
  toneVersion: string | undefined;
};

/** The emoji to choose from: one for all skin tones of it. Mixed tones of two people are left out. */
function entriesOf(listed: Listed[]): Entry[] {
  const toned = new Map<string, Listed[]>();
  const plain: Listed[] = [];
  for (const item of listed) {
    const tones = item.emoji.match(TONE);
    if (tones === null) plain.push(item);
    else if (new Set(tones).size === 1) {
      const key = bare(item.emoji.replaceAll(TONE, ''));
      toned.set(key, [...(toned.get(key) ?? []), item]);
    }
  }
  return plain.map((item) => {
    const variants = toned.get(bare(item.emoji));
    const { emoji, group, version } = item;
    if (variants === undefined)
      return { emoji, group, version, template: emoji, plain: '', toneVersion: undefined };
    if (variants.length !== TONES.length) throw new Error(`not five tones: ${item.emoji}`);
    const template = (variants[0]?.emoji ?? '').replaceAll(TONE, PLACE);
    const fill = (['', VS16] as const).find(
      (with_) => template.replaceAll(PLACE, with_) === item.emoji,
    );
    if (fill === undefined) throw new Error(`no rule for the tones of ${item.emoji}`);
    for (const [i, tone] of TONES.entries())
      if (template.replaceAll(PLACE, tone) !== variants[i]?.emoji)
        throw new Error(`tones out of order: ${item.emoji}`);
    return { emoji, group, version, template, plain: fill, toneVersion: variants[0]?.version };
  });
}

/** A letter for each version, oldest first: `a` is the oldest. */
const lettersOf = (versions: string[]): Map<string, string> =>
  new Map(
    [...new Set(versions)]
      .toSorted((a, b) => Number(a) - Number(b))
      .map((version, i) => [version, String.fromCodePoint(97 + i)]),
  );

type Annotations = Record<string, { default?: string[]; tts?: string[] }>;

async function annotations(language: string): Promise<Annotations> {
  const [own, derived] = await Promise.all(
    (['annotations', 'annotationsDerived'] as const).map(async (kind) => {
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- CLDR の JSON（形は版で決まっている。無ければ下で落とす）
      const { [kind]: file } = JSON.parse(await get(cldr(kind, language))) as Partial<
        Record<typeof kind, { annotations: Annotations }>
      >;
      if (file === undefined) throw new Error(`no ${kind} in ${language}`);
      return file.annotations;
    }),
  );
  return { ...derived, ...own };
}

/** One line for each emoji, in the order of the list: the name, then the search words. */
function namesOf(entries: Entry[], all: Annotations, language: string): string {
  return entries
    .map(({ emoji }) => {
      const found = all[emoji] ?? all[bare(emoji)];
      const name = found?.tts?.[0];
      if (name === undefined) throw new Error(`no name in ${language}: ${emoji}`);
      const words = (found?.default ?? []).filter((word) => word !== name);
      if ([name, ...words].some((word) => /[|\n]/u.test(word)))
        throw new Error(`a separator in the words of ${emoji}`);
      return [name, ...words].join('|');
    })
    .join('\n');
}

const isSingle = (emoji: string): boolean =>
  bare(emoji) === String.fromCodePoint(emoji.codePointAt(0) ?? 0);

/** Devices in use have all emoji up to here (2017). */
const EVERYWHERE = 5;

/** One emoji of each later version that shows whether a device has it: a single character where there is one. */
function probesOf(entries: Entry[], letters: Map<string, string>): string {
  return [...letters]
    .filter(([version]) => Number(version) > EVERYWHERE)
    .map(([version, letter]) => {
      const ofVersion = entries.filter(
        (entry) => entry.version === version && entry.group !== 'Flags',
      );
      const probe = ofVersion.find((entry) => isSingle(entry.emoji)) ?? ofVersion[0];
      if (probe === undefined) throw new Error(`nothing to try for ${version}`);
      return `${letter}${probe.emoji}`;
    })
    .join(' ');
}

const header = (what: string): string =>
  `/**\n * ${what}\n * Written by scripts/emojiData.ts from Unicode data (emoji ${EMOJI}, CLDR ${CLDR}): do not edit.\n * © Unicode, Inc. Unicode License v3: ./LICENSE-UNICODE.txt\n */\n`;

const listed = listOf(await get(LIST));
const entries = entriesOf(listed);
const letters = lettersOf(
  entries.flatMap((entry) => [entry.version, entry.toneVersion ?? entry.version]),
);
const letter = (version: string): string => letters.get(version) ?? '';

/** `<version><tones><emoji>`: tones is `-` for none, else the version of the toned ones, in capitals where the plain one has the picture sign. */
const written = (entry: Entry): string => {
  const tone =
    entry.toneVersion === undefined
      ? '-'
      : entry.plain === ''
        ? letter(entry.toneVersion)
        : letter(entry.toneVersion).toUpperCase();
  return `${letter(entry.version)}${tone}${entry.template}`;
};

const groups = Object.entries(GROUPS).map(
  ([name, id]) =>
    `  ${id}: ${JSON.stringify(
      entries
        .filter((entry) => entry.group === name)
        .map(written)
        .join(' '),
    )},`,
);
await Bun.write(
  join(OUT, 'list.ts'),
  `${header('The emoji of the picker, by group, in the order of Unicode. How to read it: ../emojiList.ts.')}export const VERSIONS = ${JSON.stringify([...letters.keys()].join(' '))};\nexport const PROBES = ${JSON.stringify(probesOf(entries, letters))};\nexport const GROUPS = {\n${groups.join('\n')}\n};\n`,
);

await Promise.all(
  Object.entries(LANGUAGES).map(async ([file, language]) => {
    const names = namesOf(entries, await annotations(language), language);
    await Bun.write(
      join(OUT, `${file}.ts`),
      `${header(`The names and the search words of the emoji in \`${language}\`, a line for each in the order of ./list.ts.`)}export const NAMES = ${JSON.stringify(names)};\n`,
    );
  }),
);

// As the formatter writes them, so that a run without a change in the data changes no file
await Bun.$`bun fmt --no-script ${OUT}`.quiet();

const count = (text: string): number => text.split(ZWJ).length - 1;
console.log(
  `${String(entries.length)} emoji (${String(entries.filter((e) => e.toneVersion !== undefined).length)} with skin tones, ${String(entries.filter((e) => count(e.emoji) > 0).length)} joined), versions ${[...letters.keys()].join(' ')}`,
);
