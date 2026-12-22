# react-i18next

The react-i18next addon puts React stories inside an `I18nextProvider` for your project's i18next
instance, and switches its language with the toolbar's **Locale** menu. It does what the community
addon `storybook-react-i18next` does, with the same settings, and lists under that name too. It needs
`i18next` and `react-i18next` in your project.

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['@soroe/soroe/addons/react-i18next'] });
```

Set up i18next for the catalog in a file of its own:

```ts file=.soroe/i18next.ts
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

void i18n.use(initReactI18next).init({
  lng: 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  react: { useSuspense: false },
  resources: {
    en: { translation: { greeting: 'Hello' } },
    ja: { translation: { greeting: 'こんにちは' } },
  },
});

export default i18n;
```

Then give the preview the instance in `parameters.i18n`, and the locales in `initialGlobals`
(`locale` is the first one, `locales` maps each id to the label of the menu):

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';

import i18n from './i18next';

const preview: Preview = {
  initialGlobals: {
    locale: 'en',
    locales: { en: 'English', ja: '日本語' },
  },
  parameters: { i18n },
};

export default preview;
```

Components use `useTranslation()` as in your app:

```tsx file=src/Hello.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';
import { useTranslation } from 'react-i18next';

function Hello() {
  const { t } = useTranslation();
  return <p>{t('greeting')}</p>;
}

const meta: Meta<typeof Hello> = { component: Hello };
export default meta;

export const Default: StoryObj<typeof meta> = {};
export const InJapanese: StoryObj<typeof meta> = { globals: { locale: 'ja' } };
```

The addon includes the [i18n addon](./i18n.md), so `<html lang dir>` follow the locale and a story
can set `parameters.locale`; don't list both. On docs pages, each story gets a copy of the instance
in its own language. With CSF Next, register it in `definePreview` as
`addons: [i18nAddon()]`, with `i18nAddon` imported from `@soroe/soroe/addons/react-i18next`.
