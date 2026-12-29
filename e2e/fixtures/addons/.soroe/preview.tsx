import type { Preview } from '@soroe/soroe';
import { withThemeByDataAttribute } from '@soroe/soroe/addons/themes';
import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

import '../src/theme.css';

const i18n = createInstance();
void i18n.use(initReactI18next).init({
  lng: 'en',
  fallbackLng: 'en',
  resources: {
    en: { translation: { hello: 'Hello' } },
    ja: { translation: { hello: 'こんにちは' } },
    ar: { translation: { hello: 'مرحبا' } },
  },
});

const preview: Preview = {
  parameters: { i18n, darkMode: { stylePreview: true, light: { brandTitle: 'Light addons' } } },
  initialGlobals: { locale: 'en', locales: { en: 'English', ja: '日本語', ar: 'العربية' } },
  decorators: [
    withThemeByDataAttribute({
      themes: { sea: 'sea', forest: 'forest', sand: 'sand' },
      defaultTheme: 'sea',
    }),
  ],
};

export default preview;
