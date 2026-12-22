# 機能と動作

カタログの UI は、`.soroe/manager.ts` の `addons.setConfig()` で設定します。オプション名は Storybook と同じです。

```ts file=.soroe/manager.ts
import { addons } from '@soroe/soroe/manager';

addons.setConfig({
  navSize: 320,
  bottomPanelHeight: 300,
  rightPanelWidth: 400,
  panelPosition: 'right',
  showNav: true,
  showPanel: true,
  showToolbar: true,
  enableShortcuts: true,
  selectedPanel: 'controls',
  toolbar: {
    zoom: { hidden: true },
  },
});
```

| オプション                            | 意味                                                                                      |
| ------------------------------------- | ----------------------------------------------------------------------------------------- |
| `navSize`                             | サイドバーの幅（ピクセル）。ユーザーがドラッグで変えるまで使われる                        |
| `bottomPanelHeight`                   | 下に置いたパネルの高さ                                                                    |
| `rightPanelWidth`                     | 右に置いたパネルの幅                                                                      |
| `panelPosition`                       | `'bottom'` か `'right'`                                                                   |
| `showNav`、`showPanel`、`showToolbar` | 最初に表示するかどうか。ユーザーが UI で選んだ状態が優先される                            |
| `enableShortcuts`                     | `false` でキーボードショートカットを無効にする                                            |
| `selectedPanel`                       | 最初に選択するパネルの id                                                                 |
| `toolbar.<id>.hidden`                 | ツールバーのツールを隠す                                                                  |
| `sidebar`                             | `showRoots`、`collapsedRoots`、`renderLabel`（[サイドバーと URL](./sidebar-and-urls.md)） |
| `theme`                               | UI のテーマ（[テーマ](./theming.md)）                                                     |
| `locale`                              | UI の言語。`'en'`、`'ja'`、`'zh-CN'`（下記）                                              |
| `layoutCustomisations`                | ストーリーごとにレイアウトを決める関数（下記）                                            |

ツールバーの id: `sidebar`、`compare`、`remount`、`zoom`、`storybook/background`、`storybook/outline`、
`storybook/viewport`、`storybook/measure-addon/tool`、`soroe/color-picker/tool`、`fullscreen`、`eject`、`copy`、`addons`、
`renderTime` と、アドオンのもの。

## 言語 {#language}

_0.0.2 より後に追加_

カタログの UI は、英語・日本語・簡体字中国語で表示できます。次の順に見て、最初に当てはまるものを使います。

1. ユーザーが設定メニューの**言語**で選んだ言語
2. `addons.setConfig()` の `locale`
3. ブラウザの言語。対応していない言語なら英語

```ts file=.soroe/manager.ts project=locale
import { addons } from '@soroe/soroe/manager';

addons.setConfig({ locale: 'ja' });
```

ドキュメントページに自動で入る見出しと表も、同じ言語になります。ストーリーの名前、自分で書いた文章、
アクセシビリティのチェック結果、CLI のメッセージは翻訳されません。コンポーネントのロケールを変えるには、
[i18n アドオン](../addons/bundled/i18n.md)を使ってください。

**Storybook との違い**: Storybook の UI は英語だけです。

## ストーリーごとのレイアウト {#per-story-layout}

`layoutCustomisations` は、現在の状態に応じて、サイドバー・ツールバー・パネルを表示するかどうかを決めます。
`undefined` を返すと、ユーザーが選んだ状態のままになります。

```ts file=.soroe/manager.ts project=custom
import { addons } from '@soroe/soroe/manager';

addons.setConfig({
  layoutCustomisations: {
    // No toolbar on docs pages
    showToolbar: (state, defaultValue) => (state.viewMode === 'docs' ? false : defaultValue),
  },
});
```

## 機能を無効にする {#turning-features-off}

組み込みのツールとパネルは、`soroe.config.ts` の `features` で無効にします（[基本機能](../essentials/index.md)）。

<!-- translated from: e790c04675f0 -->
