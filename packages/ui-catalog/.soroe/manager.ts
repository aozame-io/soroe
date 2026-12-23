import { addons } from '@soroe/soroe/manager';

import { languageOf } from '../stories/language';
import { NAMES } from '../texts/labels';
import { browserLanguage } from '../texts/locales';
import { TITLES } from '../texts/titles';

/** The language of the last visit, for a reader who chose another one than the browser's. */
const KEY = 'soroe-ui-catalog-language';

let globals = (): Record<string, unknown> => ({});

function remembered(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    // A browser that keeps nothing
    return null;
  }
}

let last = remembered();

/**
 * The language of the sidebar. The components' language is known when the canvas has loaded (a link
 * that names one says it at once): until then it is the one the catalog is about to choose, so that
 * the sidebar is not in English for a moment.
 */
function language(): string {
  if (typeof globals()['locale'] !== 'string') return last ?? browserLanguage(navigator.languages);
  const known = languageOf(globals());
  if (known !== last) {
    last = known;
    try {
      localStorage.setItem(KEY, known);
    } catch {
      // A browser that keeps nothing
    }
  }
  return known;
}

addons.setConfig({
  // A first visit shows the components in the reader's language: the samples are translated too
  componentLocale: 'browser',
  sidebar: {
    renderLabel: ({ name, type }) => {
      const words = type === 'story' || type === 'docs' ? NAMES : TITLES;
      const now = language();
      // A page alone, such as "Tokens", has the title as its name
      return words[now]?.[name] ?? TITLES[now]?.[name];
    },
  },
});
addons.register('ui-catalog/labels', (api) => {
  globals = () => api.getGlobals();
});
