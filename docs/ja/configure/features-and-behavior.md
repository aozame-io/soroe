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

1. ユーザーが設定メニューの**言語**で、カタログの画面の言語として選んだもの
2. `addons.setConfig()` の `locale`
3. ブラウザの言語。対応していない言語なら英語

```ts file=.soroe/manager.ts project=locale
import { addons } from '@soroe/soroe/manager';

addons.setConfig({ locale: 'ja' });
```

ドキュメントページに自動で入る見出しと表も、同じ言語になります。ストーリーの名前、自分で書いた文章、
アクセシビリティのチェック結果、CLI のメッセージは翻訳されません。

同じページで、コンポーネントの言語も UI とは別に選べます（0.1.0-alpha.3 より後に追加）。選択肢は、プロジェクトに
登録されている言語です。[`globalTypes`](../essentials/toolbars-and-globals.md) にある `locale` のツールバーメニューの項目か、
[i18n アドオン](../addons/bundled/i18n.md)のロケールが並びます。ツールバーのメニューと同じく `locale` グローバルを変え、
選んだ言語は次に開いたときもブラウザに残ります。`globals=` にロケールを書いたリンクと、自分でロケールを決めている
ストーリーは、この設定より優先されます。

ユーザーが選ぶまで、コンポーネントはプロジェクトの既定の言語で表示されます。最初からブラウザの言語で表示するには、
`componentLocale` を設定します（0.1.0-alpha.4 より後に追加）。

```ts file=.soroe/manager.ts project=component-locale
import { addons } from '@soroe/soroe/manager';

addons.setConfig({ componentLocale: 'browser' });
```

初めて開いたときに、登録されている言語のうちブラウザの言語に最も近いものを使います。たとえばブラウザが `en-GB` で、
登録が `en-US` だけなら `en-US` になります。ただし、繁体字中国語の人に簡体字中国語は出しません。近い言語が無ければ、
プロジェクトの既定の言語のままです。設定ページには**自動**が加わります。リンクには必ず言語が入るので、
誰が開いても同じ表示になります。テストとスクリーンショットは、カタログの画面を通さずにストーリーを開くので、言語は
変わりません。play 関数で特定の言語の文字を探すストーリーには、`globals: { locale: 'en' }` のように言語を指定して
ください。カタログでは、見ている人の言語でも play 関数が動くためです。

**Storybook との違い**: Storybook の UI は英語だけで、コンポーネント用の設定もありません。

## テーマ {#theme}

_0.1.0-alpha.3 より後に追加_

設定メニューには**テーマ**のページもあり、UI とコンポーネントを別々に選べます。

- **カタログの画面のテーマ**: ライト、ダーク、自動。自動では `addons.setConfig()` の `theme`（[テーマ](./theming.md)）を使い、
  無ければ OS の設定に従います。用意したテーマと違うモードをユーザーが選ぶと、ブランドと書体はそのままで、色は組み込みの
  ものになります。
- **コンポーネントのテーマ**: `globalTypes` にある `theme` のツールバーメニューの項目か、
  [themes アドオン](../essentials/themes.md)のテーマ。働き方は、上のコンポーネントの言語と同じです。
- **コンポーネントのライト / ダーク**: [dark-mode アドオン](../addons/bundled/dark-mode.md)があるとき、ストーリーだけの
  モードを選べます。

**Storybook との違い**: Storybook にこのページはありません。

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

<!-- translated from: 63936c21fb8f -->
