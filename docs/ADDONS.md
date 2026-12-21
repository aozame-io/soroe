# アドオン API

Storybook のアドオンと**同じ書き方・同じ名前**で、パネル・ツールバーの道具・ショートカット・ページ（manager 側）と、
decorators・parameters・globals・フック（preview 側）を足せる。違いは基本的に 1 つだけで、
**`render` が React 要素ではなく DOM を返す**（画面をフレームワークなしにしているため）。

組み込みの Controls・Actions・Interactions・Accessibility・Code のパネルと、ズーム・背景・アウトライン・
ビューポートの道具も、同じ仕組みで登録している（`src/client/manager/essentials.ts`）。

| Storybook                                    | web-catalog                                     |
| -------------------------------------------- | ----------------------------------------------- |
| `storybook/manager-api`                      | `web-catalog/manager`                           |
| `storybook/preview-api`                      | `web-catalog/preview-api`                       |
| `storybook/internal/core-events`             | `web-catalog/core-events`                       |
| `storybook/theming`                          | `web-catalog/theming`                           |
| `.storybook/main.ts` の `addons`・`features` | `web-catalog.config.ts` の `addons`・`features` |
| `.storybook/manager.ts`                      | `.web-catalog/manager.ts`                       |

## 登録（`web-catalog.config.ts`）

```ts
import { defineConfig } from 'web-catalog';

export default defineConfig({
  addons: [
    'web-catalog/addons/themes', // 同梱のアドオン
    'acme-addon-notes', // パッケージ名
    './addons/tokens', // ローカルのフォルダ
    './addons/legacy/preset.ts', // プリセットのファイル
    { name: 'acme-addon-flags', options: { strict: true } }, // オプション付き（プリセットに渡る）
  ],
  features: { measure: false, outline: false }, // 組み込みを切る
});
```

名前の読み方は Storybook の main.ts と同じ:

1. `<名前>/preset` があればプリセットとして読む。`managerEntries(entries, options)` と
   `previewAnnotations(entries, options)` が返すモジュールを manager / preview に入れる
2. 無ければ `<名前>/manager` と `<名前>/preview` のうち、あるものを入れる（package.json の `exports`、
   またはフォルダの中の `manager.ts` / `preview.ts`）
3. どれも無ければエラー（`Could not resolve addon …`）

```ts
// addons/legacy/preset.ts（プリセットの例）
export const managerEntries = (entries: string[] = []) => [...entries, './manager.ts'];
export const previewAnnotations = (entries: string[] = [], options: { strict?: boolean }) => [
  ...entries,
  options.strict ? './preview-strict.ts' : './preview.ts',
];
```

- 並びは「組み込み → `addons` の順」。preview の decorators はこの順に重なり、利用者の preview ファイルが一番外側
- 設定ファイルを変えると dev サーバーは入口を作り直す。manager 側のアドオンのコードは HMR しないので、
  変えたら画面を読み直す

### `features`

Storybook と同じキーで組み込み機能を切る: `actions` `backgrounds` `controls` `interactions` `measure`
`outline` `toolbars` `viewport`。themes・pseudo-states・links・design・msw・i18n は `addons` に書いたときだけ入る
（Storybook でも別パッケージなので）。

## manager 側（`web-catalog/manager`）

```ts
// addons/notes/manager.ts
import { addons, h, types, useParameter } from 'web-catalog/manager';

const ADDON_ID = 'acme/notes';

function NotesPanel(): HTMLElement {
  const notes = useParameter('notes', 'No notes');
  return h('div', { class: 'notes' }, notes);
}

addons.register(ADDON_ID, (api) => {
  addons.add(`${ADDON_ID}/panel`, {
    type: types.PANEL,
    title: 'Notes',
    paramKey: 'notes', // parameters.notes.disable が真のストーリーでは隠れる
    match: ({ viewMode }) => viewMode === 'story',
    render: () => NotesPanel(),
  });
  void api.setAddonShortcut(ADDON_ID, {
    label: 'Log notes [N]',
    defaultShortcut: ['N'],
    actionName: 'log',
    action: () => console.log(api.getCurrentParameter('notes')),
  });
});
```

### `types`

| 型                        | 場所                                    | 必須                              |
| ------------------------- | --------------------------------------- | --------------------------------- |
| `types.PANEL`             | 下（または右）のパネルのタブ            | `title`（文字列か関数）、`render` |
| `types.TOOL`              | ツールバーの左側                        | `title`、`render`                 |
| `types.TOOLEXTRA`         | ツールバーの右側                        | `title`、`render`                 |
| `types.experimental_PAGE` | 画面全体を使うページ（`/<url>` で開く） | `url`、`title`、`render`          |

共通: `match({ storyId, viewMode, path })`、`paramKey`、`disabled`（`parameters` を受け取る関数でも可）。

### render と hooks

`render` は状態（選択中のストーリー・args・globals など）が変わるたびに呼び直される。DOM を返すと
その場所の中身を置き換える。React のような差分更新はしないので、入力欄のように状態を持つ要素は
`render` の外で作った要素を持っておいて返す（同じ要素を返せば作り直さない）。

**フックは関数名を大文字で始めた関数の中で呼ぶ**（`render: () => NotesPanel()`）。React と同じ決まりで、
lint の rules-of-hooks もそのまま通る。

| フック                                          | 返すもの                                                       |
| ----------------------------------------------- | -------------------------------------------------------------- |
| `useStorybookApi()`                             | 下の API                                                       |
| `useStorybookState()`                           | `storyId`・`viewMode`・`path` など                             |
| `useParameter(key, default)`                    | 選択中のストーリーの `parameters[key]`                         |
| `useGlobals()`                                  | `[globals, updateGlobals, storyGlobals, userGlobals]`          |
| `useGlobalTypes()` / `useArgTypes()`            | globalTypes / argTypes                                         |
| `useArgs()`                                     | `[args, updateArgs, resetArgs, initialArgs]`                   |
| `useAddonState(id, initial)` / `useSharedState` | アドオンの状態（manager / preview で共有）                     |
| `useChannel({ event: handler })`                | `emit`。購読は呼び出し位置ごとに 1 つで、最新の handler を呼ぶ |

### API（`register` の引数と `useStorybookApi()`）

Storybook の API のうち、DOM の画面で意味のあるもの:

- ストーリー: `getCurrentStoryData` `getCurrentParameter` `getData` `selectStory(idOrTitle, name?)` `navigate(path)`
- URL: `getUrlState` `getQueryParam`
- globals / args: `getGlobals` `getStoryGlobals` `getUserGlobals` `getGlobalTypes` `updateGlobals` `updateStoryArgs` `resetStoryArgs`
- チャンネル: `emit` `on`（解除関数を返す）`off` `once` `getChannel`
- 状態・ショートカット: `getAddonState` `setAddonState` `setAddonShortcut`（`showInMenu: true` でサイドバーのメニューにも出る。ショートカットのページで変えられる） `getShortcutKeys`
- 設定のページ・エディタ: `changeSettingsTab('about' | 'shortcuts')` `closeSettings` `openInEditor({ file, line?, column? })`（dev サーバーだけ）
- レイアウト: `togglePanel` `togglePanelPosition` `toggleNav` `toggleToolbar` `toggleFullscreen` `getSelectedPanel` `setSelectedPanel`
- 通知: `addNotification` `clearNotification`

### 部品

`h(tag, attrs, ...children)` で DOM を組む。ツールバー用に `toolButton`・`toolSelect`・`toolMenu`
（チェックボックスの一覧）・`toolSeparator`・`icon` を出している。好きなフレームワークで描きたいときは、
要素を作って `render` から返し、その中に自分でマウントする。

## preview 側（`web-catalog/preview-api`）

preview のモジュールは Storybook と同じく **preview ファイルと同じ注釈を export する**（名前付き export でも、
`definePreviewAddon` の default export でもよい）。利用者の preview より先に合わさる。

```ts
// addons/notes/preview.ts
import { useChannel, useEffect, useParameter } from 'web-catalog/preview-api';

export const decorators = [
  (Story) => {
    const notes = useParameter('notes', '');
    const emit = useChannel({ 'acme/notes/highlight': (selector: string) => highlight(selector) });
    useEffect(() => emit('acme/notes/rendered', notes), [notes]);
    return Story();
  },
];
export const parameters = { notes: '' };
export const initialGlobals = { notesVisible: true };
```

- フック: `useArgs` `useGlobals` `useParameter` `useStoryContext` `useChannel` `useEffect` `useMemo`
  `useCallback` `useRef` `useState` `useReducer`（decorator と render の中で使える。Storybook と同じ）
- チャンネル: `addons.getChannel()`（`emit` / `on` / `off` / `once`）。`emit` は manager と preview の両方に届く
- 中身は構造化複製できる値だけ（関数・DOM は manager に渡らない）
- 単体テスト（`composeStories`）でも効かせるときは `setProjectAnnotations([addonPreview, preview])`

`onStoryRendered` / `onStoryFinished` / `onStoryCleanup` / `onDocsRendered` と `definePreviewAddon({ setup(api) })`
も残している（こちら独自。Storybook では `STORY_RENDERED` などのイベントを `addons.getChannel().on()` で聞く。
新しく書くならイベントの方を勧める）。

## イベント（`web-catalog/core-events`）

Storybook と同じ名前・同じ値: `STORY_CHANGED` `STORY_PREPARED` `STORY_RENDERED` `STORY_FINISHED`
`STORY_ERRORED` `DOCS_RENDERED` `STORY_ARGS_UPDATED` `GLOBALS_UPDATED` `UPDATE_STORY_ARGS` `RESET_STORY_ARGS`
`UPDATE_GLOBALS` `FORCE_RE_RENDER` `FORCE_REMOUNT` `SELECT_STORY` `SHARED_STATE_CHANGED` `SHARED_STATE_SET`。

自分のイベントはアドオンの id を前につける（`acme/notes/highlight`）。

## カタログ画面の設定とテーマ（`.web-catalog/manager.ts`）

Storybook の `.storybook/manager.ts` に当たる。あれば manager の束に入り、画面が立ち上がる前に動く
（場所は設定の `manager` で変えられる）。

```ts
import { addons } from 'web-catalog/manager';
import { create } from 'web-catalog/theming';

addons.setConfig({
  theme: create({ base: 'dark', brandTitle: 'Acme UI', brandUrl: 'https://example.com' }),
  selectedPanel: 'controls',
  panelPosition: 'right',
  toolbar: { zoom: { hidden: true }, 'storybook/outline': { hidden: true } },
  sidebar: { showRoots: true, collapsedRoots: ['guides'] },
});
```

`setConfig` の項目（名前は Storybook と同じ）: `theme` `selectedPanel` `enableShortcuts` `showToolbar` `showNav`
`showPanel` `panelPosition` `toolbar.<id>.hidden` `navSize` `bottomPanelHeight` `rightPanelWidth`
`sidebar.{showRoots, collapsedRoots, renderLabel}`。`showNav` などは利用者が画面で変えた値があればそちらが勝つ。

ツールバーの id: `sidebar` `remount` `fullscreen` `eject` `copy` `addons` `renderTime` `zoom`
`storybook/background` `storybook/outline` `storybook/viewport` `storybook/measure-addon/tool` など。

- **テーマを指定しなければ OS のライト / ダークに従う**（Storybook の既定 `themes.normal` と同じ）
- `create({ base, … })` の変数名は Storybook と同じ（`colorPrimary` `appBg` `barBg` `brandTitle` `brandImage` …）。
  `themes.light` / `themes.dark` / `themes.normal` もある。配色はこのプロジェクト独自のもの
- docs ページの既定はライト。`parameters.docs.theme = themes.dark` で変える（Storybook と同じ）

## 同梱のアドオン

| 登録名                             | 中身                                                                                                                     |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| （組み込み、`features.measure`）   | 道具（定規）と `M`。`measureEnabled` の global が真のあいだ、ホバーした要素の箱を色で出す                                |
| `web-catalog/addons/pseudo-states` | 道具（:hover などのチェック）と `parameters.pseudo`（`{ hover: true }`、`{ focus: ['#email'] }`、`rootSelector`）        |
| `web-catalog/addons/themes`        | `withThemeByClassName` / `withThemeByDataAttribute` / `withThemeFromJSXProvider` のテーマを道具で切り替える              |
| `web-catalog/addons/links`         | `linkTo` / `hrefTo`、`data-sb-kind` / `data-sb-story`（`data-wc-*` も可）                                                |
| `web-catalog/addons/design`        | `parameters.design = { type: 'figma' \| 'figspec' \| 'iframe' \| 'image' \| 'link', url }`（配列も可）を Design パネルに |
| `web-catalog/addons/msw`           | `parameters.msw` の handler で fetch / XHR に答える（`web-catalog/msw`）。受けたリクエストを Network パネルに            |
| `web-catalog/addons/i18n`          | `parameters.i18n.locales` から Locale の道具を出し、`globals.locale` に合わせて `<html lang dir>` を変える               |

### design の `figspec`

Figma の API から画像を取って出す。`accessToken` は parameters に書く:

```ts
parameters: { design: { type: 'figspec', url: 'https://www.figma.com/design/<key>/…?node-id=1-2', accessToken: '…' } }
```

**トークンはビルドした JS にそのまま入る**。公開するカタログには、読み取り専用で期限付きのトークンを使うか、
`type: 'figma'`（埋め込み、トークン不要）にする。

### themes

```ts
import { withThemeByDataAttribute } from 'web-catalog/addons/themes';

export const decorators = [
  withThemeByDataAttribute({ themes: { light: 'light', dark: 'dark' }, defaultTheme: 'light' }),
];
```

ストーリーごとに `parameters.themes = { themeOverride: 'dark' }` や `{ disable: true }`。

### pseudo-states のしくみ

同じ origin のスタイルシートを読み、疑似クラスを使うルールの横に「クラスで効く写し」を足す
（`.btn:hover` → `.btn.pseudo-hover, .pseudo-hover-all .btn`）。`:not(:hover)` のような否定と、
Shadow DOM の中のスタイルは書き換えない。

## アドオンを作る

```sh
bunx web-catalog init addon my-addon   # addons/my-addon/ に constants.ts・manager.ts・preview.ts
```

Storybook の addon-kit と同じ中身（ツールバーのトグル → global、パラメーターと preview からのイベントを
出すパネル、preview の decorator）が、lint（rules-of-hooks 込み）と型検査を通る形で出てくる。
`web-catalog.config.ts` の `addons` に `'./addons/my-addon'` を足せば動く。
動く見本は `examples/vanilla/addons/outline-count`（`init addon outline-count` の出力そのまま。テストで一致を確かめている）。

### パッケージにする

```jsonc
// package.json
{
  "name": "acme-addon-notes",
  "type": "module",
  "exports": { "./manager": "./src/manager.ts", "./preview": "./src/preview.ts" },
  "peerDependencies": { "web-catalog": "*" },
}
```

`./preset` を出せばオプション（`{ name, options }`）を受け取って読み込むファイルを変えられる。
TypeScript のまま出してよい（Bun がそのまま束ねる）。

### Storybook 版と両方で動かしたいとき

- **preview 側はそのまま共有できる**。decorators・parameters・globals・`useArgs` などのフック・
  `addons.getChannel()`・イベント名が同じなので、import 先（`storybook/preview-api` ↔ `web-catalog/preview-api`）
  だけを差し替える。ビルド時の別名か、`./preview` を 2 つの小さな入口に分ける
- **manager 側は「登録」と「描画」を分ける**。`addons.register` / `addons.add` / フック / API の呼び方は同じなので、
  状態とイベントの扱い（hooks の部分）は共通にできる。描画だけ React 版（JSX）と DOM 版（`h`）を書き分ける
- 定数（アドオン id・イベント名・パラメーターのキー・global のキー）は 1 つのファイルにまとめ、両方から読む
- Storybook 版でしか無い API（`storybook/internal/components` など）を使う部分は React 版の描画に閉じ込める

## React 互換モード（`managerMode: 'react'`）

既定のカタログ画面（manager）は React を含まない軽量版。Storybook 向けに React で書かれたアドオンの
パッケージをそのまま使いたいときだけ、設定で React 互換モードに切り替える。

```ts
// web-catalog.config.ts
export default defineConfig({
  managerMode: 'react', // 既定は 'light'（manager に React を入れない）
  addons: ['@storybook/addon-themes'],
});
```

```toml
# bunfig.toml（アドオンの preview 側が storybook/preview-api などを import するとき）
[serve.static]
plugins = ["web-catalog/storybook-compat"]
```

- プロジェクトに `react` と `react-dom` が要る。manager もアドオンもプロジェクトの同じ React を使う
- アドオンが import する Storybook のモジュールを、web-catalog の代わりの実装に差し替える

  | Storybook のモジュール                                                            | 中身                                                                                                                                                                                              |
  | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | `storybook/manager-api`（`@storybook/manager-api`）                               | `addons` `types` と React のフック（`useStorybookApi` `useStorybookState` `useGlobals` `useArgs` ほか）                                                                                           |
  | `storybook/theming`（`@storybook/theming`）                                       | `create` `themes` `convert` `ensure` と、emotion を使わない `styled` `css` `keyframes` `Global` `ThemeProvider` `useTheme` `withTheme`                                                            |
  | `storybook/internal/components`（`@storybook/components`）                        | `Button` `IconButton` `ToggleButton` `Select` `AddonPanel` `Badge` `Placeholder` `Separator` `Spaced` `Bar` `ScrollArea` `Link` `TooltipLinkList` `WithTooltip` `TabButton` `H1`〜`H3` `P` `Code` |
  | `storybook/internal/core-events` `storybook/internal/csf` `storybook/preview-api` | `web-catalog/core-events` / CSF の関数 / `web-catalog/preview-api`                                                                                                                                |
  | `storybook/internal/types`                                                        | 型だけ（中身は空）                                                                                                                                                                                |

- 動作を確かめたアドオン: `@storybook/addon-themes` 11.0.7、`storybook-dark-mode` 5.0.0
- 軽量版のまま Storybook のモジュールを import すると、`managerMode: 'react'` にするよう促すエラーでビルドが止まる
- 軽量版の manager は約 62 KB（React なし）、React 互換モードは約 293 KB

できないこと（必要になったら足す）:

- emotion そのものは入れていない。`styled` はネイティブの CSS ネストで書いたクラスを当てる
- サイドバーの `renderLabel`、`TooltipProvider` / `PopoverProvider` など、上の一覧に無い部品を使うアドオン
  （例: タグのバッジを出すアドオン）は動かない
- React 19 前提。`forwardRef` は使わず、`ref` は props で渡す

## Storybook との違い

- 軽量版の `render` は React 要素ではなく DOM を返す。React で書かれた Storybook のアドオンのパッケージは
  React 互換モード（上）で動かす
- フックは React ではなく自前の実装。決まり（呼ぶ順番を変えない、大文字の関数の中で呼ぶ）は同じだが、
  `useState` などで manager の部品を作ることはできない（状態は `useAddonState` か自分の変数で持つ）
- `types.TAB` は無い（ストーリーごとのタブは `experimental_PAGE` で代わりにする）
- API は上の一覧にあるものだけ（`getElements` `expandAll` などの内部向けは無い）
- 軽量版には `storybook/internal/components`（`IconButton` など）は無い。`toolButton` などで代わりにする（React 互換モードにはある）
- preview 側の `onStoryRendered` / `definePreviewAddon({ setup })` はこちら独自（イベントでも同じことができる）
