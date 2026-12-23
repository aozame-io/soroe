# デコレーター

デコレーターは、余白、レイアウト、テーマやデータのプロバイダー、偽のルーターなどでストーリーを包みます。
ストーリー（描画できるコンポーネント）とストーリーのコンテキストを受け取り、ストーリーの代わりに描画するものを返す関数です。

## ストーリーを包む {#wrapping-a-story}

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Button' },
  decorators: [
    (Story) => (
      <div style={{ margin: '3em' }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
```

React、Preact、hono では `<Story />` を描画します。ほかのレンダラーでは `Story()` を呼び、レンダラーが扱えるもの（HTML の文字列、
`<story />` を持つ Vue のコンポーネント、Svelte の `{ Component, props }`）を返します。
[フレームワークのページ](../get-started/frameworks/index.md)を見てください。

## コンテキストを使う {#using-the-context}

第 2 引数はストーリーのコンテキストで、`args`、`globals`、`parameters`、`title`、`name`、`viewMode` などを持ちます。よくある
使い方はツールバーの globals によるテーマの切り替えです。

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  globalTypes: {
    theme: {
      description: 'Color theme',
      defaultValue: 'light',
      toolbar: { title: 'Theme', items: ['light', 'dark'] },
    },
  },
  decorators: [
    (Story, { globals }) => (
      <div data-theme={globals['theme'] === 'dark' ? 'dark' : 'light'}>
        <Story />
      </div>
    ),
  ],
};

export default preview;
```

`Story` には更新した args も渡せます。ストーリーの受け取る値をデコレーターで変えたいときに使います。React では
`<Story args={{ ...context.args, disabled: true }} />`、それ以外では `Story({ args: { disabled: true } })` と書きます。

## プロバイダー {#providers}

React のコンテキスト（テーマのプロバイダー、クエリクライアント、ストア）を読むコンポーネントは、そのプロバイダーで囲む必要が
あります。デコレーターに書いてください。次の例のように meta に書けばファイルのストーリーに、プレビューファイルに書けば
すべてのストーリーに適用されます。

```tsx file=src/theme.tsx project=provider
import { createContext, useContext, type ReactNode } from 'react';

const ThemeContext = createContext<'light' | 'dark'>('light');

export function ThemeProvider({
  theme,
  children,
}: {
  theme: 'light' | 'dark';
  children: ReactNode;
}) {
  return <ThemeContext value={theme}>{children}</ThemeContext>;
}

export const useTheme = () => useContext(ThemeContext);
```

```tsx file=src/components/ThemedLabel.stories.tsx project=provider
import type { Meta, StoryObj } from '@soroe/soroe';

import { ThemeProvider, useTheme } from '../theme';

function ThemedLabel() {
  return <span>Current theme: {useTheme()}</span>;
}

const meta = {
  component: ThemedLabel,
  decorators: [
    (Story) => (
      <ThemeProvider theme="dark">
        <Story />
      </ThemeProvider>
    ),
  ],
} satisfies Meta<typeof ThemedLabel>;

export default meta;
export const Dark: StoryObj<typeof meta> = {};
```

複数のテーマをツールバーで切り替えるには、themes アドオンに用意されたデコレーターを使えます
（[Themes](../essentials/themes.md)）。

## 順序 {#order}

デコレーターは内側から外側へ適用されます。まずストーリー自身のデコレーターが包み、続いて meta、プレビュー、
アドオンのデコレーターの順に包みます。つまり、自分で書くデコレーターの中では、プレビューのものが一番外側になります。

## デコレーターでのフック {#hooks-in-decorators}

デコレーターでは、フレームワークのフックを使えます（React では、デコレーターはコンポーネントとして描画されます）。
`useArgs`、`useGlobals`、`useParameter`、`useEffect`、`useChannel` など、フレームワークに依存しないフックは、
`@soroe/soroe/preview-api` にあります（[アドオン API](../addons/addons-api.md#preview)）。

<!-- translated from: f5e5e5664d01 -->
