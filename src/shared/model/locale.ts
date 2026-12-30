/** The languages of the catalog UI. The words are in src/ui/locales. */
export const LOCALES = ['en', 'ja', 'zh-CN'] as const;

export type Locale = (typeof LOCALES)[number];
