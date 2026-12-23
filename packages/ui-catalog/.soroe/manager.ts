import { addons } from '@soroe/soroe/manager';

import { languageOf } from '../stories/language';
import { NAMES, TITLES } from '../texts/labels';

let globals = (): Record<string, unknown> => ({});

addons.setConfig({
  // A first visit shows the components in the reader's language: the samples are translated too
  componentLocale: 'browser',
  sidebar: {
    renderLabel: ({ name, type }) => {
      const words = type === 'story' || type === 'docs' ? NAMES : TITLES;
      const language = languageOf(globals());
      // A page alone, such as "Tokens", has the title as its name
      return words[language]?.[name] ?? TITLES[language]?.[name];
    },
  },
});
addons.register('ui-catalog/labels', (api) => {
  globals = () => api.getGlobals();
});
