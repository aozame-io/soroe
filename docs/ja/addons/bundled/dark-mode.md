# ダークモード

dark-mode アドオンは、コンポーネントとドキュメントページをライトとダークで切り替えるボタンをツールバーに追加し、
選択を記憶します。サイドバー、ツールバー、パネルは変わりません。parameters は、コミュニティ製アドオン `storybook-dark-mode`（とそのフォーク
`@vueless/storybook-dark-mode`）と同じものを読みます。

![ライトのカタログの中で、ダークモードで表示したプロジェクトのページ。ツールバーの月のボタンが太陽に変わっている](../../../images/ja/dark-mode.webp)

カタログの UI のライトとダークは、[設定ページ](../../configure/features-and-behavior.md#theme)で選びます。選んでいなければ OS の設定に従います。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['@soroe/soroe/addons/dark-mode'] });
```

```ts file=.soroe/preview.ts
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  parameters: {
    darkMode: {
      // Mode on the first visit (default: the OS setting)
      current: 'light',
      // Changes to the UI's dark theme
      dark: { appBg: '#101114' },
      // Also put the `dark` / `light` class on the canvas's <html>
      stylePreview: true,
      classTarget: 'html',
    },
  },
};

export default preview;
```

UI のモードは、ユーザーが設定ページで選んだもの、`current`、OS の設定（変わったらそれに従う）の順で決まります。
ストーリーとドキュメントページは、ユーザーがボタンを押すまで UI と同じモードです。押して選んだモードは、設定ページの
**コンポーネントのライト / ダーク**にも表示されます。そこで**カタログの画面と同じ**を選ぶと、UI と同じモードに戻ります。
選択は `localStorage` に保存されます。

`parameters.darkMode` のテーマはキャンバスと一緒に読み込まれるので、カタログを初めて開いたときに既定のテーマが一瞬見えます。
これを防ぐには、2 つのテーマを [`.soroe/manager.ts`](../../configure/theming.md#a-light-and-a-dark-theme) に渡します。
そのテーマは、ここの `dark` と `light` より優先されます。

ドキュメントページは、そのモードに渡したテーマの色になります。`stylePreview` か `useDarkMode()` を使うストーリーでは、
スタイルで背景色を付けていなければ、ストーリーの後ろのページも同じモードになります。

ボタンでコンポーネントを切り替えるには、`stylePreview` を設定するか `useDarkMode()` を使います。どちらも使っていないカタログでは、
最初のストーリーを開いたあと、ボタンはカタログの UI とドキュメントページを切り替えます。それまではドキュメントページだけを切り替えます。

**`storybook-dark-mode` との違い**: `storybook-dark-mode` のボタンは、いつも UI とストーリーを一緒に切り替えます。

| `parameters.darkMode`     | 働き                                                                                        |
| ------------------------- | ------------------------------------------------------------------------------------------- |
| `current`                 | 初めて開いたときのモード。`'light'` か `'dark'`                                             |
| `dark`、`light`           | UI のダーク／ライトテーマに上書きで重ねるテーマ変数（[テーマ](../../configure/theming.md)） |
| `darkClass`、`lightClass` | 各モードのクラス名（文字列かリスト）。既定は `dark` / `light`                               |
| `classTarget`             | UI とキャンバスでクラスを付ける要素のセレクター。既定は `body`                              |
| `stylePreview`            | キャンバス内の `classTarget` にもクラスを付ける                                             |

## ストーリーでモードを使う {#use-the-mode-in-stories}

`useDarkMode()` はストーリーをダークで表示するかどうかを返し、切り替わるとストーリーを描画し直します。
デコレーターと render 関数では、`@soroe/soroe/addons/dark-mode` からインポートします。

```ts file=src/withMode.ts
import type { Decorator } from '@soroe/soroe';
import { useDarkMode } from '@soroe/soroe/addons/dark-mode';

export const withMode: Decorator = (Story) => {
  document.documentElement.dataset['mode'] = useDarkMode() ? 'dark' : 'light';
  return Story();
};
```

React コンポーネントの中では、`@soroe/soroe/addons/dark-mode/react` の React フックを使います。

```tsx file=src/ThemeWrapper.tsx
import { useDarkMode } from '@soroe/soroe/addons/dark-mode/react';
import type { ReactNode } from 'react';

export function ThemeWrapper({ children }: { children: ReactNode }) {
  return <div className={useDarkMode() ? 'theme-dark' : 'theme-light'}>{children}</div>;
}
```

アドオンは、ストーリーのモードを適用するたびにチャンネルへ `DARK_MODE`（ダークなら `true`）を送ります。ストーリーが
`UPDATE_DARK_MODE` を送ると、UI とストーリーのモードが切り替わります（`'light'`、`'dark'`、または何も渡さなければ反転）。どちらの名前も
`DARK_MODE_EVENT_NAME` と `UPDATE_DARK_MODE_EVENT_NAME` としてエクスポートされています。

<!-- translated from: 56057177f506 -->
