import type { MapShape } from './geo/data';

/** The few words the map says itself, in English, Japanese and Chinese. */
export type MapWords = {
  table: string;
  country: string;
  value: string;
  category: string;
  noData: string;
  zoomIn: string;
  zoomOut: string;
  reset: string;
};

const ENGLISH: MapWords = {
  table: 'Data table',
  country: 'Country',
  value: 'Value',
  category: 'Category',
  noData: 'No data',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  reset: 'Show all',
};

const WORDS: Record<string, MapWords> = {
  en: ENGLISH,
  ja: {
    table: 'データの表',
    country: '国',
    value: '値',
    category: '種類',
    noData: 'データなし',
    zoomIn: '拡大',
    zoomOut: '縮小',
    reset: '全体を表示',
  },
  zh: {
    table: '数据表',
    country: '国家',
    value: '数值',
    category: '类别',
    noData: '无数据',
    zoomIn: '放大',
    zoomOut: '缩小',
    reset: '显示全部',
  },
};

/** The words in the language of `locale`; English where the language is not known. */
export const wordsOf = (locale: string): MapWords =>
  WORDS[locale.split('-')[0]?.toLowerCase() ?? ''] ?? ENGLISH;

/** The text for the language of `locale`, of texts by language. */
export const textIn = (
  locale: string,
  texts: Readonly<Record<string, string>> | undefined,
): string | undefined => texts?.[locale.split('-')[0]?.toLowerCase() ?? ''];

/** What a function that names shapes needs to know of one. */
type Named = {
  id: string;
  name?: string | undefined;
  names?: MapShape['names'] | undefined;
};

/**
 * A function that names a shape: the name you gave, the name of the country in the language of
 * `locale` (`Intl.DisplayNames`: the map of the world carries no list of names), the name its data
 * has in that language or in English, or its code.
 */
export function namerOf(
  locale: string,
  names: Readonly<Record<string, string>> | undefined,
): (shape: Named) => string {
  let regions: Intl.DisplayNames | null = null;
  try {
    regions = new Intl.DisplayNames(locale, { type: 'region', fallback: 'none' });
  } catch {
    // An engine without the names of countries: the names of the data are used
  }
  return ({ id, name, names: own }) => {
    const given = names?.[id];
    if (given !== undefined) return given;
    const known = /^[A-Z]{2}$/u.test(id) ? regions?.of(id) : undefined;
    return known ?? textIn(locale, own) ?? name ?? id;
  };
}
