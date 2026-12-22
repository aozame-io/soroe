# react-i18next

react-i18next 插件把 React 故事放入使用你项目的 i18next 实例的 `I18nextProvider` 中，并通过工具栏的**区域设置**菜单切换其语言。它的作用与社区插件
`storybook-react-i18next` 相同，设置也相同，并且可以用那个名称列出。你的项目中需要有 `i18next` 和 `react-i18next`。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['@soroe/soroe/addons/react-i18next'] });
```

在单独的文件中为目录设置 i18next：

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

然后在预览中通过 `parameters.i18n` 传入该实例，并在 `initialGlobals` 中写入区域设置（`locale` 是最初的区域设置，`locales` 将每个 id 映射到菜单中的
标签）：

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

组件像在应用中一样使用 `useTranslation()`：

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

该插件包含 [i18n 插件](./i18n.md)，因此 `<html lang dir>` 会跟随区域设置，故事也可以设置 `parameters.locale`；请不要同时列出两者。在文档页面中，每个故事都会得到该实例的一个副本，并使用各自的语言。使用 CSF Next 时，请在
`definePreview` 中以 `addons: [i18nAddon()]` 注册，其中 `i18nAddon` 从 `@soroe/soroe/addons/react-i18next` 导入。

<!-- translated from: 518873720e6d -->
