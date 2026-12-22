import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

import { ar, en, ja, zh } from '../src/lib/messages';

const i18n = createInstance();

void i18n.use(initReactI18next).init({
  lng: 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  react: { useSuspense: false },
  resources: {
    en: { translation: en },
    ja: { translation: ja },
    'zh-CN': { translation: zh },
    ar: { translation: ar },
  },
});

export default i18n;
