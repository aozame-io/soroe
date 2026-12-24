import { useEffect, useMemo, useState } from '#jsx';

import { colorsOf, isLoaded, loadLanguage, type Line } from './colors';

/** Fetches a language. The answer changes when it is there, or when another language is asked for. */
export function useLanguage(language: string | undefined): string {
  const [loaded, setLoaded] = useState('');
  useEffect(() => {
    if (language === undefined || isLoaded(language)) return undefined;
    let isGone = false;
    const load = async (): Promise<void> => {
      try {
        await loadLanguage(language);
        if (!isGone) setLoaded(language);
      } catch {
        // No connection, or a build that lost the file: the text stays readable in one color
      }
    };
    void load();
    return () => {
      isGone = true;
    };
  }, [language]);
  const isThere = language !== undefined && (loaded === language || isLoaded(language));
  return isThere ? language : '';
}

/** The lines of a text in colors. Undefined until its language is there: the text shows plain meanwhile. */
export function useColors(text: string, language: string | undefined): readonly Line[] | undefined {
  const ready = useLanguage(language);
  return useMemo(() => colorsOf(text, ready), [text, ready]);
}
