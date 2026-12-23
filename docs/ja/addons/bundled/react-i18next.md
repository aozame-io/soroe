# react-i18next

react-i18next アドオンは React のストーリーを、プロジェクトの i18next インスタンスの `I18nextProvider` で包み、
ツールバーの**ロケール**メニューで言語を切り替えます。コミュニティ製アドオン `storybook-react-i18next` と働きも設定も
同じで、`addons` に `storybook-react-i18next` と書いて使うこともできます。プロジェクトに `i18next` と `react-i18next` が必要です。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['@soroe/soroe/addons/react-i18next'] });
```

カタログ用の i18next は専用のファイルで設定します。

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

次に、プレビューの `parameters.i18n` にそのインスタンスを、`initialGlobals` にロケールを渡します
（`locale` は最初のロケール、`locales` は各 id とメニューのラベルの対応です）。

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

コンポーネントではアプリと同じように `useTranslation()` を使います。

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

このアドオンは [i18n アドオン](./i18n.md)を含むので、`<html lang dir>` はロケールに従い、ストーリーで
`parameters.locale` を設定できます。`addons` に両方のアドオンを並べて書かないでください。
ドキュメントページでは、ストーリーごとに、その言語に切り替えたインスタンスのコピーが渡ります。CSF Next では、
`@soroe/soroe/addons/react-i18next` から `i18nAddon` をインポートし、`definePreview` に
`addons: [i18nAddon()]` として登録します。

<!-- translated from: 518873720e6d -->
