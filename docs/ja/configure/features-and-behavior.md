# 機能と動作

カタログの UI は `.soroe/manager.ts` の `addons.setConfig()` で設定します。オプション名は Storybook と同じです。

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
| `toolbar.<id>.hidden`                 | ツールバーのツールを隠す。`renderTime` は `false` にするまで出ない（下記）                |
| `sidebar`                             | `showRoots`、`collapsedRoots`、`renderLabel`（[サイドバーと URL](./sidebar-and-urls.md)） |
| `theme`                               | UI のテーマ（[テーマ](./theming.md)）                                                     |
| `locale`                              | UI の言語。`'en'`、`'ja'`、`'zh-CN'`（下記）                                              |
| `componentLocale`                     | `'browser'` で、コンポーネントをブラウザーの言語で表示し始める（下記）                    |
| `layoutCustomisations`                | ストーリーごとにレイアウトを決める関数（下記）                                            |

ツールバーのツールの id は、左から順に次のとおりです。

| id                             | ツール                                                                                                        |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| `sidebar`                      | サイドバーを出し入れするボタン                                                                                |
| `zoom`                         | 拡大、縮小、元の倍率に戻す                                                                                    |
| `storybook/background`         | [背景](../essentials/backgrounds.md)とグリッド                                                                |
| `storybook/outline`            | [Outline](../essentials/measure-and-outline.md)                                                               |
| `storybook/viewport`           | [ビューポート](../essentials/viewport.md)                                                                     |
| `storybook/a11y/vision`        | 見え方のシミュレーター（[`@soroe/addon-a11y`](../writing-tests/accessibility-testing.md) を入れたとき）       |
| `storybook/measure-addon/tool` | [ルーラーと寸法](../essentials/measure-and-outline.md)                                                        |
| `soroe/color-picker/tool`      | [カラーピッカー](../essentials/color-picker.md)                                                               |
| `global:<名前>`                | 自分で定義した[グローバル](../essentials/toolbars-and-globals.md)のメニュー                                   |
| `renderTime`                   | [描画時間](#render-time)                                                                                      |
| `compare`                      | [変更前後の比較](../sharing/compare.md)                                                                       |
| `play`                         | インタラクションを実行する。[開いたときに実行](../writing-tests/interaction-testing.md)しない設定の間だけ出る |
| `remount`                      | ストーリーを再読み込みする                                                                                    |
| `fullscreen`                   | 全画面表示                                                                                                    |
| `eject`                        | キャンバスを新しいタブで開く                                                                                  |
| `copy`、`copy-markdown`        | リンクをコピーする。Markdown の形でコピーするボタンは、[`share`](../sharing/links.md) を設定したときに出る    |
| `open-in-editor`               | ファイルをエディターで開く（開発サーバー）                                                                    |
| `addons`                       | アドオンパネルを出し入れするボタン                                                                            |

アドオンのツールの id は、[追加するときに指定した](../addons/addon-types.md)ものです。

## 描画時間 {#render-time}

ツールバーに、ストーリーの描画にかかった時間をミリ秒で出せます。最初はオフで、次の設定でオンにします。

```ts file=.soroe/manager.ts project=render-time
import { addons } from '@soroe/soroe/manager';

addons.setConfig({ toolbar: { renderTime: { hidden: false } } });
```

ドキュメントページでは、中のストーリーも含めたページ全体の時間です。コードの読み込みの時間は含みません。

## 言語 {#language}

![サイドバーの歯車のメニュー。このツールについて、キーボードショートカット、言語、テーマと、レイアウトの切り替えが並んでいる](../../images/ja/settings-menu.webp)

カタログの UI は英語・日本語・簡体字中国語で表示できます。言語は、次の順に見て最初に当てはまるものを使います。

1. ユーザーが設定メニューの**言語**で、カタログの画面の言語として選んだもの
2. `addons.setConfig()` の `locale`
3. ブラウザーの言語。対応していない言語なら英語

```ts file=.soroe/manager.ts project=locale
import { addons } from '@soroe/soroe/manager';

addons.setConfig({ locale: 'ja' });
```

ドキュメントページに自動で入る見出しと表も、同じ言語になります。ストーリーの名前、自分で書いた文章、
アクセシビリティのチェック結果、CLI のメッセージは翻訳されません。

設定の同じページで、コンポーネントの言語も UI とは別に選べます。選択肢はプロジェクトに
登録されている言語です。[`globalTypes`](../essentials/toolbars-and-globals.md) にある `locale` のツールバーメニューの項目か、
[i18n アドオン](../addons/bundled/i18n.md)のロケールが並びます。ここで選ぶと、ツールバーのメニューと同じく globals の `locale` が変わり、
選んだ言語はブラウザーに保存されて次に開いたときも使われます。`globals=` にロケールを書いたリンクと、自分でロケールを決めている
ストーリーは、この設定より優先されます。

ユーザーが選ぶまで、コンポーネントはプロジェクトの既定の言語で表示されます。最初からブラウザーの言語で表示するには、
`componentLocale` を設定します。

```ts file=.soroe/manager.ts project=component-locale
import { addons } from '@soroe/soroe/manager';

addons.setConfig({ componentLocale: 'browser' });
```

初めて開いたときに、登録されている言語のうちブラウザーの言語に最も近いものを使います。たとえばブラウザーが `en-GB` で、
登録が `en-US` だけなら `en-US` になります。ただし、ブラウザーが繁体字中国語のときに簡体字中国語を使うことはありません。近い言語が無ければ、
プロジェクトの既定の言語のままです。設定ページの選択肢には**自動**が加わります。リンクには必ず言語が入るので、
誰が開いても同じ表示になります。テストとスクリーンショットは、カタログの画面を通さずにストーリーを開くので、言語は
変わりません。play 関数で特定の言語の文字を探すストーリーには、`globals: { locale: 'en' }` のように言語を指定して
ください。カタログでは、見ている人の言語でも play 関数が動くためです。

**Storybook との違い**: Storybook の UI は英語だけで、コンポーネント用の設定もありません。

## テーマ {#theme}

設定メニューには**テーマ**のページもあり、UI とコンポーネントを別々に選べます。

- **カタログの画面のテーマ**: ライト、ダーク、自動。自動では `addons.setConfig()` の `theme`（[テーマ](./theming.md)）を使い、
  無ければ OS の設定に従います。`theme` で用意したテーマと違うモードをユーザーが選ぶと、ブランドと書体はそのままで、色は組み込みの
  テーマのものになります。
- **明るい背景**: オフホワイト（既定。青みのある薄い灰色）か白。ライトのときのカタログの画面と、コンポーネントの後ろの
  背景に使います。コンポーネントの後ろは、ダークのときもこの色です。ページ自身の背景、
  [背景ツール](../essentials/backgrounds.md)、`theme` で決めた色があれば、そちらを優先します。
- **コンポーネントのテーマ**: `globalTypes` にある `theme` のツールバーメニューの項目か、
  [themes アドオン](../essentials/themes.md)のテーマ。選び方や優先順位は、上のコンポーネントの言語と同じです。
- **コンポーネントのライト / ダーク**: [dark-mode アドオン](../addons/bundled/dark-mode.md)があるとき、ストーリーとドキュメントページだけの
  モードを選べます。アドオンがツールバーに出すボタンでも切り替えられます。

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

<!-- translated from: febcb8efe36c -->
