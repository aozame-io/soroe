/**
 * Reads the data of the emoji picker (./emojiData/, written by scripts/emojiData.ts) and searches it.
 *
 * The list is a line of entries with a space between them: `<version><tones><emoji>`. The version is
 * a letter (`a` is the oldest, in the order of `VERSIONS`). The tones are `-` for an emoji that takes no
 * skin tone, else the version of the toned ones; a capital says that the plain one has the sign that
 * asks for a picture (U+FE0F) where the tone goes. In the emoji, `~` is where the tone goes.
 * The names are a line for each emoji in the same order: the name, then the search words, with `|` between.
 */
import { fold, searchNamed } from './namedSearch';

export const EMOJI_GROUPS = [
  'smileys',
  'people',
  'animals',
  'food',
  'travel',
  'activities',
  'objects',
  'symbols',
  'flags',
] as const;
export type EmojiGroup = (typeof EMOJI_GROUPS)[number];

/** 0 is the emoji as it is; 1 to 5 go from light to dark, as in Unicode. */
export type EmojiTone = 0 | 1 | 2 | 3 | 4 | 5;
export const EMOJI_TONES: readonly EmojiTone[] = [0, 1, 2, 3, 4, 5];

export type Emoji = {
  /** Without a skin tone. */
  emoji: string;
  /** In the language of the picker. */
  name: string;
  group: EmojiGroup;
  /** The letter of the version of Unicode's emoji that brought it. */
  version: string;
  /** With `~` where a skin tone goes, and the version that brought the tones. */
  toned: { template: string; version: string } | undefined;
  /** What a search looks at: the names and the search words of every language read, folded. */
  words: readonly string[];
};

const PICTURE = '\u{FE0F}';
const PLACE = '~';
const TONE_SIGNS = ['\u{1F3FB}', '\u{1F3FC}', '\u{1F3FD}', '\u{1F3FE}', '\u{1F3FF}'];
const TONE_SIGN = /[\u{1F3FB}-\u{1F3FF}]/gu;

/**
 * The emoji of the list with their names. `names` has the text of each language, the one that is shown
 * first; the others only add words to search for.
 */
export function readEmoji(
  groups: Readonly<Record<EmojiGroup, string>>,
  names: readonly string[],
): Emoji[] {
  const lines = names.map((text) => text.split('\n'));
  let at = 0;
  return EMOJI_GROUPS.flatMap((group) =>
    groups[group].split(' ').map((entry): Emoji => {
      const version = entry.charAt(0);
      const tones = entry.charAt(1);
      const template = entry.slice(2);
      const said = lines.map((ofLanguage) => (ofLanguage[at] ?? '').split('|'));
      at += 1;
      const plain = tones === tones.toLowerCase() ? '' : PICTURE;
      return {
        emoji: template.replaceAll(PLACE, plain),
        name: said[0]?.[0] ?? '',
        group,
        version,
        toned: tones === '-' ? undefined : { template, version: tones.toLowerCase() },
        words: [...new Set(said.flat().map(fold))],
      };
    }),
  );
}

/** What a device draws: the versions it has (undefined: not known, so all), and whether it has flags. */
export type EmojiDrawn = { versions: ReadonlySet<string> | undefined; flags: boolean };
export const ALL_DRAWN: EmojiDrawn = { versions: undefined, flags: true };

const has = (drawn: EmojiDrawn, version: string, probed: string): boolean =>
  drawn.versions === undefined || !probed.includes(version) || drawn.versions.has(version);

/**
 * The emoji that a device draws as a picture, so that none shows as an empty box. `probed` has the
 * letters of the versions that were tried on the device; older ones are everywhere.
 */
export const drawnOnly = (all: readonly Emoji[], drawn: EmojiDrawn, probed: string): Emoji[] =>
  all.filter((item) => has(drawn, item.version, probed) && (drawn.flags || item.group !== 'flags'));

/** The emoji in a skin tone. One that takes none, or whose tones the device does not draw, stays as it is. */
export function inTone(item: Emoji, tone: EmojiTone, drawn: EmojiDrawn, probed: string): string {
  const sign = TONE_SIGNS[tone - 1];
  if (sign === undefined || item.toned === undefined) return item.emoji;
  if (!has(drawn, item.toned.version, probed)) return item.emoji;
  return item.toned.template.replaceAll(PLACE, sign);
}

/** The hand that shows a skin tone, on the buttons that choose one. */
export const handIn = (tone: EmojiTone): string => `\u{270B}${TONE_SIGNS[tone - 1] ?? ''}`;

/** Without skin tones and without the sign that asks for a picture: what two spellings of an emoji share. */
export const bareEmoji = (emoji: string): string =>
  emoji.replaceAll(TONE_SIGN, '').replaceAll(PICTURE, '');

/**
 * The emoji that fit all words of a search, the best first (./namedSearch.ts). An emoji that is typed
 * or pasted finds itself.
 */
export function searchEmoji(all: readonly Emoji[], query: string): Emoji[] {
  const pasted = bareEmoji(query.trim());
  return searchNamed(all, query, (item) => bareEmoji(item.emoji) === pasted);
}

/** The emoji of a list of the app (the ones used lately), in its order. What the device does not have is left out. */
export function emojiOf(all: readonly Emoji[], chosen: readonly string[]): Emoji[] {
  const byBare = new Map(all.map((item) => [bareEmoji(item.emoji), item]));
  const found = chosen.map((emoji) => byBare.get(bareEmoji(emoji)));
  return [...new Set(found.filter((item) => item !== undefined))];
}

/**
 * The list of the ones used lately after one more was chosen: new ones come first, and one that is
 * in the list keeps its place, so that nothing moves under the pointer.
 */
export function recentWith(recent: readonly string[], emoji: string, max: number): string[] {
  const bare = bareEmoji(emoji);
  if (recent.some((own) => bareEmoji(own) === bare)) return [...recent];
  return [emoji, ...recent].slice(0, max);
}
