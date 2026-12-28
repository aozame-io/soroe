# Themes

themes アドオンは、コンポーネントを描画するテーマの切り替えをツールバーに追加します。ライトとダークの 2 つならボタン、
それより多ければメニューになります。設定でアドオンを有効にし、プロジェクトのスタイルが
テーマを切り替える方法に合ったデコレーターを選びます。`dark` という名前のテーマを選んでいる間は、スタイルで背景色を付けていなければ、ストーリーの後ろの
ページもダークになります。

![ツールバーのテーマのメニュー。Indigo、Forest、Sunset が並び、下にプロジェクトのページがある](../../images/ja/themes.webp)

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['@soroe/soroe/addons/themes'] });
```

## クラス名か data 属性 {#class-names-or-data-attributes}

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';
import { withThemeByDataAttribute } from '@soroe/soroe/addons/themes';

const preview: Preview = {
  decorators: [
    // Sets data-theme="light" or "dark" on <html>
    withThemeByDataAttribute({ themes: { light: 'light', dark: 'dark' }, defaultTheme: 'light' }),
  ],
};

export default preview;
```

`withThemeByClassName({ themes: { light: '', dark: 'dark' }, defaultTheme: 'light' })` は、代わりに要素へクラス名を付けます
（Tailwind の `dark` クラスに便利です）。どちらも `parentSelector`（既定 `html`）を受け取り、data 属性のデコレーターは
`attributeName`（既定 `data-theme`）も受け取ります。

## テーマのプロバイダー {#theme-providers}

React のプロバイダーでテーマのオブジェクトを受け取る CSS-in-JS ライブラリでは、`@soroe/soroe/addons/themes/react` の
`withThemeFromJSXProvider` を使います。

```tsx file=.soroe/preview.tsx project=provider
import type { Preview } from '@soroe/soroe';
import { withThemeFromJSXProvider } from '@soroe/soroe/addons/themes/react';
import { createContext, type ReactNode } from 'react';

const light = { background: '#fff', text: '#111' };
const dark = { background: '#111', text: '#eee' };
const ThemeContext = createContext(light);

function ThemeProvider({ theme, children }: { theme: typeof light; children?: ReactNode }) {
  return <ThemeContext value={theme}>{children}</ThemeContext>;
}

const preview: Preview = {
  decorators: [
    withThemeFromJSXProvider({
      themes: { light, dark },
      defaultTheme: 'light',
      Provider: ThemeProvider,
    }),
  ],
};

export default preview;
```

```ts file=soroe.config.ts project=provider
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['@soroe/soroe/addons/themes'] });
```

ストーリーと並べて描画するコンポーネントを、`GlobalStyles` として渡すこともできます。

## ストーリーごとの設定 {#per-story}

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'Button' } } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const AlwaysDark: Story = { parameters: { themes: { themeOverride: 'dark' } } };
export const NoTheme: Story = { parameters: { themes: { disable: true } } };
```

テーマは[設定ページ](../configure/features-and-behavior.md#theme)でも選べます。そこで選ぶと、次に開いたときも残ります。

themes アドオンが変えるのは、コンポーネントの見た目です。カタログ自体の UI のテーマは[テーマ](../configure/theming.md)を
見てください。

<!-- translated from: 0551756ff3e4 -->
