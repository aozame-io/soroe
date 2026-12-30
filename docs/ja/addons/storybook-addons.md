# Storybook のアドオン

既定のカタログ UI は React を含まないので、JavaScript が gzip で約 140 KB と小さく収まっています。Storybook 向けのアドオンのパッケージは、
UI の中で React コンポーネントを描画するので、**React 互換モード**が必要です。React 互換モードは、そうしたパッケージをそのまま使いたいときに
有効にします。

```ts nocheck
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  managerMode: 'react',
  addons: ['@storybook/addon-themes'],
});
```

アドオンのプレビュー側が `storybook/preview-api` などの Storybook のモジュールをインポートしているなら、互換プラグインを
`bunfig.toml` に追加します。

```toml
[serve.static]
plugins = ["@soroe/soroe/storybook-compat"]
```

プロジェクトに `react` と `react-dom` が必要です。UI とアドオンはプロジェクトの React を共有します。このモードの UI は
gzip で約 210 KB です。

## 用意されているもの {#what-is-provided}

アドオンがインポートする Storybook のモジュールは、Soroe の実装に置き換わります。

| Storybook のモジュール                                                              | 内容                                                                                                                                                                                                                                        |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `storybook/manager-api`（`@storybook/manager-api`）                                 | `addons`、`types` と React フック（`useStorybookApi`、`useStorybookState`、`useGlobals`、`useArgs` など）                                                                                                                                   |
| `storybook/theming`（`@storybook/theming`）                                         | `create`、`themes`、`convert`、`ensure` と、emotion を使わない `styled`、`css`、`keyframes`、`Global`、`ThemeProvider`、`useTheme`、`withTheme`、`jsx`（`css` プロップ付き）                                                                |
| `storybook/internal/components`（`@storybook/components`）                          | `Button`、`IconButton`、`ToggleButton`、`Select`、`AddonPanel`、`Badge`、`Placeholder`、`Separator`、`Spaced`、`Bar`、`ActionBar`、`TabsView`、`ScrollArea`、`Link`、`TooltipLinkList`、`WithTooltip`、`TabButton`、`H1`〜`H3`、`P`、`Code` |
| `storybook/internal/core-events`、`storybook/internal/csf`、`storybook/preview-api` | `@soroe/soroe/core-events`、CSF のヘルパー、`@soroe/soroe/preview-api`                                                                                                                                                                      |
| `storybook/test`（`@storybook/test`）                                               | `@soroe/soroe/test`。`storybook/test` をインポートしたままのストーリーも動きます                                                                                                                                                            |
| `storybook/actions`（`@storybook/addon-actions`）                                   | `@soroe/soroe/actions`                                                                                                                                                                                                                      |
| `storybook/internal/types`                                                          | 型のみ                                                                                                                                                                                                                                      |

`@storybook/icons` は、プロジェクトか、それに依存しているアドオンのものを使います。

`@storybook/addon-themes` 11.0.7、`@storybook/addon-designs` 13.0.0、`storybook-dark-mode` 5.0.0 で動作を確認しています。
`managerMode: 'react'` 無しで Storybook のモジュールをインポートすると、React 互換モードを勧めるメッセージを出してビルドが
止まります。

## 制限 {#limitations}

- emotion そのものは含みません。`styled` は、ネイティブの CSS ネストを使ったクラスを要素に付けます。
- `TooltipProvider` や `PopoverProvider` など上の表に無いコンポーネントと、このモードでのサイドバーの `renderLabel` は
  ありません。これらを使うアドオンは動きません。
- React 19 を前提にしています。ref は `forwardRef` ではなく props として渡されます。

<!-- translated from: 8d43c48caca0 -->
