/** The titles of componentList.ts in Japanese and Chinese. */
import { TITLES_JA } from './componentTitlesJa';
import { TITLES_ZH } from './componentTitlesZh';

export const COMPONENT_TITLES: Readonly<Record<'ja' | 'zh', Readonly<Record<string, string>>>> = {
  ja: TITLES_JA,
  zh: TITLES_ZH,
};
