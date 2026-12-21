# アドオン API

Storybook のアドオンに当たる仕組み。パネル・ツールバーの道具・ショートカット（manager 側）と、
decorators・parameters・globals・ストーリーの前後で動くフック（preview 側）を足せる。
組み込みの Controls・Actions・Interactions・Accessibility・Code のパネルと、ズーム・背景・グリッド・
アウトライン・ビューポートの道具も、同じ API で登録している（`src/client/manager/essentials.ts`）。

## 形

アドオンは 2 つの半分を持てる。どちらも無くてよい。

| 半分      | 動く場所                 | 書くもの                                                                      |
| --------- | ------------------------ | ----------------------------------------------------------------------------- |
| `manager` | カタログの画面（親）     | `register()` でパネル・道具・ショートカットを足す                             |
| `preview` | キャンバス（iframe）の中 | `PreviewAddon` を default export（preview ファイルと同じ注釈 + `setup(api)`） |

2 つの半分は `postMessage` の上のイベント（`emit` / `on`）で話す。イベント名はアドオンの id を
前につける（`msw/status`）。中身は構造化複製できる値だけ（関数・DOM は渡せない）。

```
web-catalog.config.ts の addons
  └─ dev / build が入口を生成して束ねる
       manager.js = 本体 + 各アドオンの manager（import した時点で register）→ boot()
       preview    = 本体 + 各アドオンの preview（default export を start() に渡す）
```

## 登録

```ts
// web-catalog.config.ts
import { defineConfig } from 'web-catalog';

export default defineConfig({
  addons: [
    'web-catalog-addon-msw', // 定義モジュール（パッケージ名かパス）
    './addons/notes/index.ts',
    { id: 'tokens', manager: './addons/tokens/manager.ts' }, // その場で書いた定義
  ],
  disableAddons: ['design'], // 組み込みを切る
});
```

定義モジュールは `defineAddon` を default export する。パスはモジュールの場所から読む（`./`・`file://`・
絶対パス・パッケージ名のどれでもよい）。

```ts
// addons/notes/index.ts
import { defineAddon } from 'web-catalog';

export default defineAddon({
  id: 'notes',
  manager: './manager.ts',
  preview: './preview.ts',
});
```

- 並びは「組み込み → `addons` の順」。preview の decorators はこの順に重なり、利用者の preview ファイルが一番外側
- 同じ id を書くと前のものを置き換える（組み込みの差し替えにも使える）
- 設定ファイルを変えると dev サーバーは manager と preview の入口を作り直す。manager 側のアドオンのコードを
  変えたときは画面の再読み込みが要る（manager は HMR しない）

## manager 側（`web-catalog/manager`）

```ts
import { h, register, toolButton } from 'web-catalog/manager';

register('notes', (api) => {
  api.addPanel({
    id: 'notes',
    title: 'Notes',
    match: (ctx) => typeof ctx.parameters['notes'] === 'string', // 無いストーリーではタブを出さない
    badge: () => undefined,
    render: (ctx) => h('p', null, String(ctx.parameters['notes'])),
  });
  api.addTool({
    id: 'notes/toggle',
    render: (ctx) =>
      toolButton('docs', 'Show notes', () => api.setGlobals({ notes: !ctx.globals['notes'] })),
  });
  api.addShortcut({ key: 'n', run: () => api.notify('n pressed') });
});
```

| API                                                                 | 説明                                                                                         |
| ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `addPanel({ id, title, render, … })`                                | パネルのタブ。`order`（組み込みは 10〜60、既定 100）、`match`、`badge`（数）、`status`（点） |
| `addTool({ id, render, … })`                                        | ツールバーの道具。`area: 'start' \| 'end'`、`order`、`match`                                 |
| `addShortcut({ key, run })`                                         | 入力中でなければ、キャンバスにフォーカスがあっても効く                                       |
| `getContext()`                                                      | 選択中のストーリー・args・argTypes・parameters・globals・globalTypes・viewMode               |
| `setGlobals` / `updateArgs` / `resetArgs` / `selectStory` / `rerun` | manager の操作                                                                               |
| `emit(event, payload)` / `on(event, fn)`                            | preview との間のイベント                                                                     |
| `onStoryChange(fn)`                                                 | 別のストーリー・docs を選んだあと                                                            |
| `refresh()`                                                         | 自分の状態が変わったときにツールバーとパネルを描き直す                                       |
| `store.get` / `store.set`                                           | localStorage（アドオンの id で名前空間を分ける）                                             |
| `notify(text)`                                                      | 画面下の短い通知                                                                             |

画面はフレームワークを使わない。パネルと道具は DOM を返す（`h` で組むか、受け取った要素に好きな
フレームワークを載せる）。`render(ctx, el)` が `undefined` を返したら「`el` は自分で更新した」と見なして
中身を置き換えない（入力中のフォーカスを保つため。Controls がこれを使う）。部品として `toolButton`・
`toolSelect`・`toolMenu`（チェックボックスの一覧）・`toolSeparator`・`icon` を出している。

## preview 側（`web-catalog/preview-api`）

```ts
import { definePreviewAddon } from 'web-catalog';

export default definePreviewAddon({
  // preview ファイルと同じ注釈。利用者の preview より先に合わさる
  parameters: { notes: { enabled: true } },
  globalTypes: { locale: { toolbar: { items: ['en', 'ja'] } } },
  initialGlobals: { locale: 'en' },
  decorators: [(Story) => Story()],
  loaders: [async () => ({ user: await fetchUser() })],
  beforeEach: [() => () => cleanup()],
  // キャンバスの起動時に 1 回
  setup(api) {
    api.on('notes/highlight', (selector) => highlight(String(selector)));
    api.onStoryRendered((ctx) => api.emit('notes/rendered', ctx.id));
  },
});
```

| API                                                  | いつ                                                                |
| ---------------------------------------------------- | ------------------------------------------------------------------- |
| `onStoryRendered(fn)`                                | 描画のあと、`play` の前（返した Promise を待ってから play）         |
| `onStoryFinished(fn)`                                | `play` のあと（play が無ければ描画のすぐあと）。a11y の検査はこの後 |
| `onStoryCleanup(fn)`                                 | 別のストーリーに移る前・片付ける前                                  |
| `onDocsRendered(fn)`                                 | docs ページを描いたあと                                             |
| `emit` / `on`                                        | manager との間のイベント                                            |
| `navigate({ storyId } \| { title, name })`           | manager で別のストーリーを開く                                      |
| `rerender()` / `currentContext()` / `indexEntries()` | 再描画・いまの context・index の一覧                                |

フックの失敗はコンソールに出すだけで、ストーリーは落とさない。`emit` などは `setup` の外（decorator の中など）
からも `import { emit } from 'web-catalog/preview-api'` で使える。

単体テスト（`composeStories`）でアドオンの注釈も効かせるときは、カタログと同じ順に並べて渡す:
`setProjectAnnotations([addonPreview, preview])`。

## 組み込みのアドオン

| id              | 中身                                                                                                                                   |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `measure`       | 道具（定規）と `M`。`measureEnabled` の global が真のあいだ、ホバーした要素の margin・border・padding・中身を色で出す                  |
| `pseudo-states` | 道具（:hover などのチェック）と `parameters.pseudo`。`{ hover: true }` で全体、`{ focus: ['#email'] }` で要素だけ。`rootSelector` も可 |
| `themes`        | `web-catalog/addons/themes` の decorator が出すテーマを道具で切り替える（`theme` の global）                                           |
| `links`         | `web-catalog/addons/links` の `linkTo` / `hrefTo`、`data-wc-title` / `data-wc-story`（`data-sb-*` も可）                               |
| `design`        | `parameters.design = { type: 'figma' \| 'iframe' \| 'image' \| 'link', url, name? }`（配列も可）を Design パネルに出す                 |
| `msw`           | `parameters.msw` の handler で fetch / XHR に答える（`web-catalog/msw`）。受けたリクエストを Network パネルに出す                      |
| `i18n`          | `parameters.i18n.locales` から Locale の道具を出し、`globals.locale` に合わせて `<html lang dir>` を変える                             |

### themes

```ts
import { withThemeByClassName, withThemeByDataAttribute } from 'web-catalog/addons/themes';
import { withThemeFromJSXProvider } from 'web-catalog/addons/themes/react';

decorators: [
  withThemeByDataAttribute({ themes: { light: 'light', dark: 'dark' }, defaultTheme: 'light' }),
  // withThemeByClassName({ themes: { light: '', dark: 'dark' }, parentSelector: 'body' }),
  // withThemeFromJSXProvider({ themes: { light, dark }, Provider: ThemeProvider, GlobalStyles }),
];
```

ストーリーごとに `parameters.themes = { themeOverride: 'dark' }`（固定）や `{ disable: true }`。
`globalTypes` に `theme` を書くと同じ global を 2 つの道具が触るので、どちらか片方にする。

### pseudo-states のしくみ

同じ origin のスタイルシートを読み、疑似クラスを使うルールの横に「クラスで効く写し」を足す
（`.btn:hover` → `.btn.pseudo-hover, .pseudo-hover-all .btn`）。そのうえで対象の要素か根に
クラスを付ける。`:not(:hover)` のような否定と、Shadow DOM の中のスタイルは書き換えない。

## Storybook との違い

- アドオンは React ではなく DOM を返す（manager をフレームワークなしにしているため）
- `addons.getChannel()` の代わりに `emit` / `on`。`useGlobals` などのフックは無く、`getContext()` と `setGlobals()`
- プリセット（main.ts の `managerEntries` / `previewAnnotations`）は `defineAddon` の `manager` / `preview` に当たる
- 組み込みの essentials は切れない（Controls などは画面の一部として扱う）。measure など上の 7 つは `disableAddons` で切れる
