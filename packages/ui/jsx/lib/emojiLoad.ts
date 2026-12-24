/**
 * Loads the data of the emoji picker when a picker first shows: an app that draws none never loads it,
 * and one that does loads the list and the names of one language (English as well for the search).
 */
import { readEmoji, type Emoji } from './emojiList';

/** The languages the names and search words come in. Any other locale gets English. */
export type EmojiLanguage = 'en' | 'ja' | 'zh';

export type EmojiSet = {
  all: readonly Emoji[];
  /** One emoji for each version that not every device has: `<letter><emoji>`, with spaces between. */
  probes: string;
  /** The letters of those versions. */
  probed: string;
};

const NAMES: Record<EmojiLanguage, () => Promise<{ NAMES: string }>> = {
  en: () => import('./emojiData/en'),
  ja: () => import('./emojiData/ja'),
  zh: () => import('./emojiData/zh'),
};

/** The language of the names for a locale: `ja-JP` is `ja`, `zh-Hant-TW` is `zh`. */
export function emojiLanguage(locale: string): EmojiLanguage {
  const language = locale.toLowerCase().split(/[-_]/u)[0] ?? '';
  return language === 'ja' || language === 'zh' ? language : 'en';
}

async function read(language: EmojiLanguage): Promise<EmojiSet> {
  const languages: EmojiLanguage[] = language === 'en' ? ['en'] : [language, 'en'];
  const [list, ...names] = await Promise.all([
    import('./emojiData/list'),
    ...languages.map((own) => NAMES[own]()),
  ]);
  return {
    all: readEmoji(
      list.GROUPS,
      names.map((own) => own.NAMES),
    ),
    probes: list.PROBES,
    probed: list.PROBES.split(' ')
      .map((probe) => probe.charAt(0))
      .join(''),
  };
}

const loaded = new Map<EmojiLanguage, Promise<EmojiSet>>();

/** A load that failed is tried again when it is asked for again. */
async function forget(language: EmojiLanguage, load: Promise<EmojiSet>): Promise<void> {
  try {
    await load;
  } catch {
    if (loaded.get(language) === load) loaded.delete(language);
  }
}

/** The emoji with their names in a language, loaded once. */
export function loadEmoji(language: EmojiLanguage): Promise<EmojiSet> {
  const before = loaded.get(language);
  if (before !== undefined) return before;
  const now = read(language);
  loaded.set(language, now);
  void forget(language, now);
  return now;
}
