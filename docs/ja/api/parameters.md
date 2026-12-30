# Parameters

Soroe と同梱アドオンが読むすべての parameters です。プレビュー、meta、ストーリーの順に深くマージされます
（[Parameters](../writing-stories/parameters.md)）。

| parameter                                                | 値                                                                                           | ページ                                                                                                    |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `layout`                                                 | `'padded'`（既定）、`'centered'`、`'fullscreen'`                                             | [ストーリーのレイアウト](../configure/story-layout.md)                                                    |
| `htmlLang`                                               | `'de'` のような言語タグ。ストーリーの `lang` になる                                          | [言語](#language)                                                                                         |
| `docs.lang`                                              | 言語タグ。ドキュメントページの説明文の `lang` になる                                         | [言語](#language)                                                                                         |
| `docs.canvas.withToolbar`                                | `true` で、ドキュメントページのストーリーの上に拡大・縮小と描き直しのボタンを出す            | [Doc blocks](../writing-docs/doc-blocks.md)                                                               |
| `actions.argTypesRegex`                                  | 文字列で書いた正規表現                                                                       | [アクション](../essentials/actions.md)                                                                    |
| `actions.expandLevel`                                    | 記録した呼び出しを最初に何段目まで開いておくか（既定 `1`）                                   | [アクション](../essentials/actions.md#opening-the-arguments)                                              |
| `backgrounds.options`                                    | `{ [id]: { name, value } }`                                                                  | [Backgrounds](../essentials/backgrounds.md)                                                               |
| `backgrounds.grid`                                       | `{ cellSize?, cellAmount?, opacity?, offsetX?, offsetY?, disable? }`                         | [Backgrounds](../essentials/backgrounds.md)                                                               |
| `backgrounds.disable`                                    | `true` でツールを消す                                                                        | [Backgrounds](../essentials/backgrounds.md)                                                               |
| `viewport.options`                                       | `{ [id]: { name, styles: { width, height }, type, group, device } }`                         | [ビューポート](../essentials/viewport.md)                                                                 |
| `viewport.disable`                                       | `true` でツールを消す                                                                        | [ビューポート](../essentials/viewport.md)                                                                 |
| `controls`                                               | `{ expanded, sort, include, exclude, matchers, … }`                                          | [コントロール](../essentials/controls.md#configuring-the-panel)                                           |
| `highlight.disable`                                      | `true` でハイライトを無効にする                                                              | [Highlight](../essentials/highlight.md)                                                                   |
| `a11y.test`                                              | `'todo'`（既定）、`'error'`、`'off'`                                                         | [アクセシビリティテスト](../writing-tests/accessibility-testing.md)                                       |
| `a11y.rules`                                             | `{ [ruleId]: { enabled } }`                                                                  | [アクセシビリティテスト](../writing-tests/accessibility-testing.md)                                       |
| `a11y.config`、`a11y.options`、`a11y.context`            | axe-core に渡す設定、実行時のオプション、検査する範囲                                        | [アクセシビリティテスト](../writing-tests/accessibility-testing.md)                                       |
| `a11y.disable`                                           | `true` で検査を飛ばす                                                                        | [アクセシビリティテスト](../writing-tests/accessibility-testing.md)                                       |
| `test.mockReset`、`test.clearMocks`、`test.restoreMocks` | 各ストーリーの前にスパイをどうリセットするか                                                 | [インタラクションテスト](../writing-tests/interaction-testing.md#mocks-between-stories)                   |
| `test.dangerouslyIgnoreUnhandledErrors`                  | `true`: `play` の間に処理されなかったエラーでストーリーを失敗にしない                        | [インタラクションテスト](../writing-tests/interaction-testing.md#unhandled-errors)                        |
| `docs.description.component`、`docs.description.story`   | Markdown                                                                                     | [Autodocs](../writing-docs/autodocs.md)                                                                   |
| `docs.source`                                            | `{ code, type, transform, language, format, dark }`                                          | [コードパネル](../writing-docs/code-panel.md)                                                             |
| `docs.canvas.sourceState`                                | `'shown'`、`'hidden'`、`'none'`                                                              | [Autodocs](../writing-docs/autodocs.md)                                                                   |
| `docs.story`                                             | `{ inline, height }`                                                                         | [Autodocs](../writing-docs/autodocs.md#customizing-the-page)                                              |
| `docs.codePanel`                                         | `false` でコードタブを隠す                                                                   | [コードパネル](../writing-docs/code-panel.md#hiding-the-tab)                                              |
| `docs.theme`                                             | `@soroe/soroe/theming` のテーマ                                                              | [テーマ](../configure/theming.md)                                                                         |
| `docs.disable`                                           | `true` でドキュメントページからストーリーを外す                                              | [Autodocs](../writing-docs/autodocs.md)                                                                   |
| `docs.controls`                                          | args の表の `{ include, exclude, sort }`                                                     | [Autodocs](../writing-docs/autodocs.md#args-table)                                                        |
| `docs.argTypes`                                          | `<ArgTypes>` ブロックの `{ include, exclude, sort }`                                         | [ドキュメントブロック](../writing-docs/doc-blocks.md)                                                     |
| `docs.extractArgTypes`                                   | docgen を置き換える `(component) => argTypes`                                                | [サブコンポーネント](../writing-stories/stories-for-multiple-components.md#subcomponents)                 |
| `docs.page`、`docs.container`、`docs.components`         | React で書いた自前のページのテンプレート・コンテナー・コンポーネント（互換プラグインが要る） | [ドキュメントブロック](../writing-docs/doc-blocks.md#your-own-blocks-in-react)                            |
| `docs.subtitle`                                          | ドキュメントページのタイトルの下に出す文                                                     | [ドキュメントブロック](../writing-docs/doc-blocks.md)                                                     |
| `componentSubtitle`                                      | `docs.subtitle` と同じ文。Storybook の古い名前で、両方あるときはこちらを使う                 | [ドキュメントブロック](../writing-docs/doc-blocks.md)                                                     |
| `docs.toc`                                               | `true` か `{ headingSelector, title, … }`。ページの横に目次を出す                            | [ドキュメントブロック](../writing-docs/doc-blocks.md)                                                     |
| `docs.translate`                                         | `(text, context) => string \| undefined`。タイトル、名前、説明を、選んだ言語で表示する       | [Autodocs](../writing-docs/autodocs.md#in-more-than-one-language)                                         |
| `visual`                                                 | `{ modes, viewports, mask, ignoreSelectors, delay, threshold, maxDiffPixels, … }`            | [ビジュアルテスト](../writing-tests/visual-testing.md)                                                    |
| `chromatic`                                              | `visual` より低い優先度で読む（`modes`、`diffThreshold`、`disableSnapshot` など）            | [ビジュアルテスト](../writing-tests/visual-testing.md#coming-from-chromatic)                              |
| `msw`                                                    | `{ handlers }` か配列（msw アドオン）                                                        | [ネットワークリクエストのモック](../writing-stories/mocking-data-and-modules/mocking-network-requests.md) |
| `i18n`                                                   | `{ locales, defaultLocale, dir }`                                                            | [ロケール](../addons/bundled/i18n.md)                                                                     |
| `locale`                                                 | ストーリーを開いたときにカタログが切り替えるロケール                                         | [ロケール](../addons/bundled/i18n.md)                                                                     |
| `themes`                                                 | `{ themeOverride, disable }`                                                                 | [Themes](../essentials/themes.md)                                                                         |
| `pseudo`                                                 | `{ hover, focus, …, rootSelector }`                                                          | [疑似状態](../addons/bundled/pseudo-states.md)                                                            |
| `design`                                                 | `{ type, url, name, accessToken }` か配列                                                    | [デザイン](../addons/bundled/design.md)                                                                   |
| `darkMode`                                               | `{ current, dark, light, darkClass, lightClass, classTarget, stylePreview }`                 | [ダークモード](../addons/bundled/dark-mode.md)                                                            |
| `reactRouter`                                            | `{ routing, location, navigationHistory, hydrationData, future, fallback, disable }`         | [React Router](../addons/bundled/react-router.md#parameters)                                              |
| `devtools.disable`                                       | `true` で DevTools のツールとパネルを隠す                                                    | [DevTools](../addons/bundled/devtools.md)                                                                 |
| `nextjs`                                                 | `{ appDirectory, navigation, router, image }`                                                | [Next.js](../get-started/frameworks/nextjs.md)                                                            |
| `nuxt`                                                   | `{ route, fetch, state, cookies, runtimeConfig, appConfig }`                                 | [Nuxt](../get-started/frameworks/nuxt.md)                                                                 |
| `tanstack.router`                                        | ストーリーを表示するルートと、その params やローダーのデータ                                 | [TanStack Router と Start](../get-started/frameworks/tanstack-react.md)                                   |

## 言語 {#language}

ストーリーのページは英語（`<html lang="en">`）として印が付いています。ストーリーがほかの言語の文字を表示するときは、`parameters.htmlLang` で
その言語を書きます。スクリーンリーダーが正しく読み上げ、ブラウザーもその言語のフォントと改行の規則を選びます。Storybook と同じく、
ストーリーのルート要素と、ドキュメントページの各ストーリーの `lang` 属性になります。

`parameters.docs.lang` は、コンポーネントについて書いた文章の言語です。ドキュメントページのコンポーネント、ストーリー、args の説明文に
`lang` が付きます。Soroe が足す言葉は、UI の言語のままです。

```tsx file=src/components/Greeting.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  component: Button,
  // The descriptions of this component are written in Japanese
  parameters: { docs: { lang: 'ja' } },
} satisfies Meta<typeof Button>;
export default meta;

export const German: StoryObj<typeof meta> = {
  args: { label: 'Speichern' },
  parameters: { htmlLang: 'de' },
};
```

<!-- translated from: c41caae739b4 -->
