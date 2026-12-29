# アドオン API

## マネージャー {#manager}

`@soroe/soroe/manager` からインポートします（Storybook では `storybook/manager-api`）。

### 登録 {#registering}

- `addons.register(id, (api) => { … })` は UI の起動時に 1 回だけ実行されます。要素はこの中で追加します。
- `addons.add(id, element)` はパネル・ツール・ページを追加します（[アドオンの種類](./addon-types.md)）。
- `addons.setConfig(options)` は UI を設定します（[機能と動作](../configure/features-and-behavior.md)）。
- `addons.getChannel()` はイベントチャンネルを返します。

### フック {#hooks}

フックは React と同じく、大文字で始まる関数の中で、毎回同じ順序で呼びます。

| フック                                                      | 返すもの                                                                |
| ----------------------------------------------------------- | ----------------------------------------------------------------------- |
| `useStorybookApi()`                                         | 下の API                                                                |
| `useStorybookState()`                                       | `storyId`、`viewMode`、`path` など                                      |
| `useParameter(key, defaultValue)`                           | 選択中のストーリーの `parameters[key]`                                  |
| `useGlobals()`                                              | `[globals, updateGlobals, storyGlobals, userGlobals]`                   |
| `useGlobalTypes()`、`useArgTypes()`                         | globalTypes と、ストーリーの argTypes                                   |
| `useArgs()`                                                 | `[args, updateArgs, resetArgs, initialArgs]`                            |
| `useAddonState(id, initial)`、`useSharedState(id, initial)` | `[state, setState]`。マネージャーとプレビューで共有されます             |
| `useChannel({ event: handler })`                            | `emit`。購読は呼び出し箇所ごとに 1 つで、常に最新のハンドラーを呼びます |

### API {#api}

`register` に渡され、`useStorybookApi()` が返す `api` には、次のメソッドがあります。

- **ストーリー**: `getCurrentStoryData`、`getCurrentParameter`、`getData`、`selectStory(idOrTitle, name?)`、
  `navigate(path)`
- **URL**: `getUrlState`、`getQueryParam`
- **args と globals**: `getGlobals`、`getStoryGlobals`、`getUserGlobals`、`getGlobalTypes`、
  `updateGlobals`、`updateStoryArgs`、`resetStoryArgs`
- **イベント**: `emit`、`on`（購読を解除する関数を返す）、`off`、`once`、`getChannel`
- **状態とショートカット**: `getAddonState`、`setAddonState`、`setAddonShortcut`（`showInMenu: true` にすると
  サイドバーのメニューにも出ます。ユーザーはショートカットのページで割り当てを変えられます）、`getShortcutKeys`
- **設定ページとエディター**: `changeSettingsTab('about' | 'shortcuts')`、`closeSettings`、
  `openInEditor({ file, line?, column? })`（開発サーバーのみ）
- **レイアウト**: `togglePanel`、`togglePanelPosition`、`toggleNav`、`toggleToolbar`、`toggleFullscreen`、
  `getSelectedPanel`、`setSelectedPanel`
- **通知**: `addNotification`、`clearNotification`

```ts file=addons/shortcut/manager.ts
import { addons } from '@soroe/soroe/manager';

addons.register('acme/shortcut', (api) => {
  void api.setAddonShortcut('acme/shortcut', {
    label: 'Log the current story',
    defaultShortcut: ['L'],
    actionName: 'log',
    showInMenu: true,
    action: () => {
      console.log(api.getCurrentStoryData()?.id);
    },
  });
});
```

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['./addons/shortcut'] });
```

### ステータス {#statuses}

Storybook と同じく、アドオンはストーリーにステータスを付けられます。サイドバーでは、ステータスのあるストーリーに
アイコンが付き、そのコンポーネントとグループの行には、その下にある項目のうち最も重いステータスが出ます。エラーと警告は行の色も
変わります。`experimental_getStatusStore(typeId)` は 1 つの type id のストアを返します（アドオンの id を使ってください）。
ストアには `set`、`unset(storyIds?)`、`getAll`、`onAllStatusChange`、`onSelect` があります。別の type id の
ステータスを設定すると例外になります。`render` 関数の中では、ステータスを `experimental_useStatusStore(selector?)` で読めます。
`internal_fullStatusStore` には、すべての type id のステータスが入っています。プレビューにも同じストアがあり、
`@soroe/soroe/preview-api` の `experimental_getStatusStore` で使えます。開発サーバーでも、
`@soroe/soroe/core-server` から、[アドオンのサーバー側の部分](./writing-presets.md#running-in-the-dev-server)で使えます。
UI、プレビュー、開発サーバーのどこで変更しても、ほかの場所に伝わります。

ステータスの値は、`status-value:` に `pending`、`success`、`new`、`modified`、`affected`、`reviewing`、`warning`、`error`、
`unknown` のどれかを続けたものです。フィルターパネルに出る項目は次のとおりです。`storybook/change-detection` 型のステータスがある間は
`new`・`modified`・`related`（`affected`）が出ます。`reviewing` のストーリーがある間は `reviewing` も出ます。
`api.addStatusFilters(values, excluded)`、`removeStatusFilters`、`setAllStatusFilters`、`resetStatusFilters` で
フィルターを変えられます。URL には `statuses=new;!related` の形で残ります。

エラーか警告のあるストーリーがある間、開発サーバーのサイドバーの下にバーが出て、エラーと警告それぞれのボタンが並びます。
ボタンは件数を示し、押すと、そのステータスのストーリーだけを表示します。最後のボタンは `api.clearStatuses()` と同じく
ステータスを消します。変更検出とレビューのステータスは残ります。

```ts file=addons/lint-status/manager.ts
import { addons, experimental_getStatusStore } from '@soroe/soroe/manager';

addons.register('acme/lint', () => {
  experimental_getStatusStore('acme/lint').set([
    {
      storyId: 'button--primary',
      typeId: 'acme/lint',
      value: 'status-value:warning',
      title: 'Lint',
      description: 'Two lint warnings',
    },
  ]);
});
```

### 検索 {#search}

_0.1.0-beta.2 より後に追加（[新着情報](../whats-new.md)）。_

`experimental_setSearchSource(source)` は、[検索の窓](../get-started/browse-stories.md#search-in-docs-and-descriptions)に、アドオン独自の結果の欄を
足します。Storybook にはない関数です。登録できるのは 1 つで、あとから呼ぶと置き換わります。検索で使うファイルはアドオンのプリセットの
[`experimental_searchFiles`](./writing-presets.md#adding-files-for-the-search) で作ります。

```ts file=addons/synonyms/manager.ts
import { experimental_setSearchSource, type SearchFinding } from '@soroe/soroe/manager';

const SYNONYMS = new Map([
  ['modal', 'dialog'],
  ['dropdown', 'select'],
]);

let components: Promise<SearchFinding[]> | undefined;
async function load(): Promise<SearchFinding[]> {
  const response = await fetch('./soroe-search/synonyms.json');
  return response.json();
}

experimental_setSearchSource({
  title: () => 'Synonyms',
  loading: () => 'Getting ready…',
  find: async (query) => {
    const meant = SYNONYMS.get(query.toLowerCase());
    if (meant === undefined) return [];
    components ??= load();
    return (await components).filter(({ name }) => name.toLowerCase().includes(meant));
  },
  isFirst: () => true,
});
```

- `title()` は欄の見出しです。`loading()` は、最初の結果が出るまで見出しの横に表示されます。
- `find(query)` は、プリセットの `parts` と同じ形の結果を、よく合うものから順に返します。入力が止まったときに呼ばれます。失敗すると
  この欄が消え、言葉での検索はそのまま使えます。
- `isFirst(query, titles)` は、言葉での検索結果より上に欄を置くかどうかを返します。`titles` は、その検索結果の先頭の数件の題名です。
  下に置いた欄は、言葉での検索結果が 5 件より少ないときだけ表示されます。
- `refresh()` は省略できます。開発サーバーでソースが変わったときに呼ばれます。

表示される結果は 5 件までです。

### UI を作る {#building-ui}

`render` 関数は DOM を返します。`h(tag, attributes, ...children)` で要素を作れます。`toolButton`、`toolSelect`（値の一覧を開くボタン）、
`toolMenu`（チェックボックスの一覧）、`toolSeparator`、`icon` は、組み込みのツールバーと同じ見た目になります。

- `toolButton({ icon, label, onClick, pressed, disabled })`: `label` はボタンの名前とツールチップになります。`pressed` は、オンとオフがある
  ツールにだけ渡します。
- `toolMenu({ icon, label, items, onToggle, disabled }, ...children)`: `children` はチェックボックスの下に入ります。

パネルやページの中身には、`@soroe/soroe/ui` の部品を使えます（_0.1.0-beta.2 より後に追加_）。Soroe 自身の画面と同じ部品で、
カタログのテーマに合わせて色が変わり、プレビューでも動きます。

- ボタンとリンク: `button`、`buttonLink`、`iconButton`、`tool`、`toolLink`
- 入力欄: `textField`、`textArea`、`selectField`、`fileField`、`switchField`、`choice` と `choices`（チェックボックスとラジオボタン）、
  `setInvalid`
- タブ: `tabList`、`tab`、`selectTab`
- 文字とデータ: `table`、`tableSection`、`disclosure`、`badge`、`kbd`、`muted`、`empty`、`errorBox`、`panelHeader`、`icon` と `drawing`

リンクの 2 つ、`iconButton`、`fileField`、タブ、`table`、`tableSection`、`disclosure`、`kbd` は、0.1.0-beta.3 より後に追加しました。
`button` に渡す `emphasis`（`strong` か `quiet`）、`tone: 'danger'`、`size`（`s` か `l`）も同じです。0.1.0-beta.3 では、`tone: 'primary'` と
`quiet` でした。部品はどれも要素を返すので、ほかの子要素と同じように `h` に渡せます。

```ts nocheck
import { button, textField } from '@soroe/soroe/ui';

const name = textField({ 'aria-label': 'Name' });
h('div', {}, name, button({ onClick: () => save(name.value) }, 'Save'));
```

フレームワークを使いたいときは、要素を作り、その中に自分でマウントします。

## プレビュー {#preview}

`@soroe/soroe/preview-api` からインポートします（Storybook では `storybook/preview-api`）。プレビューモジュールは、
プレビューファイルと同じアノテーションをエクスポートします。使えるのは、`decorators`、`parameters`、`globalTypes`、
`initialGlobals`、`loaders`、`beforeEach`、`afterEach`、`beforeAll`、`argTypes`、`tags` です。

- **フック**（デコレーターと render 関数で使用）: `useArgs`、`useGlobals`、`useParameter`、
  `useStoryContext`、`useChannel`、`useEffect`、`useMemo`、`useCallback`、`useRef`、`useState`、
  `useReducer`。
- **`makeDecorator({ name, parameterName, wrapper, skipIfNoParametersOrOptions })`** は Storybook と同じです。
  `withX` はそのままデコレーターになり（`parameters[parameterName]` を読み、`disable: true` なら飛ばします）、
  `withX(options)` はデコレーターを返します。
- **チャンネル**: `addons.getChannel()` に `emit`、`on`、`off`、`once` があります。イベントはマネージャーと
  プレビューの両方に届きます。ペイロードは構造化複製できるものに限ります（関数や DOM ノードは不可）。
- ポータブルストーリーでアドオンのプレビューを使うには、`setProjectAnnotations([addonPreview, preview])` に渡します。

`onStoryRendered`、`onStoryFinished`、`onStoryCleanup`、`onDocsRendered`、`definePreviewAddon({ setup })` もありますが、これらは
Soroe 独自のものです。チャンネルで `STORY_RENDERED` などのイベントを購読すれば同じことができ、Storybook でも動きます。
`onDocsRendered` には、ページのインデックスの項目とパラメーターが渡されます。`storyFrame(id)` も Soroe 独自で、現在の globals でストーリーを表示する iframe を返します。
`storyFrame(id, { until: 2 })` とすると、play 関数を 2 つ目のインタラクションの後で止めます。`storyFrame(id, { args })` では、[ストーリーに別の args を渡せます](#args-of-a-story-frame)。
`walkPlay(iframe, id, visit)` は、ページに置いた iframe の中でストーリーの play 関数を動かします。
最初のインタラクションの前と、1 つ終わるたびに `visit` を呼び、終わったインタラクションのラベル（`done`）とストーリーの `document` を渡します。
返す Promise の値で、どう終わったかが分かります（_0.1.0-alpha.9 より後_。それまでは値がありません）。

| `status`    | 意味                                                                                                                                                               |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `'passed'`  | play 関数が最後まで動いた                                                                                                                                          |
| `'failed'`  | ストーリーを描けなかったか、play 関数がエラーを投げた。`error` にそのメッセージが入る。インタラクションが失敗したときは、そのときのページも `visit` に渡す         |
| `'stopped'` | play 関数が終わる前に再生をやめた。`error` に理由が入る。iframe がページから外れたとき、ストーリーに時間がかかりすぎたとき、`visit` がエラーを投げたときにこうなる |

```ts nocheck
const end = await walkPlay(iframe, id, visit);
if (end.status !== 'passed') console.warn(end.error);
```

`loadStory(id)` も Soroe 独自で、あるストーリーを別のストーリーが自分の一部として描けるように読み込みます。結果には、そのストーリーの `component`、`args`、`argTypes`、`parameters` と、2 つの関数が入っています。
`prepare(context)` はそのストーリーのローダーと `beforeEach` を実行します。`render(changes, context, loaded)` は、args に `changes` を重ね、デコレーターを付けて描きます。
`createElement(type, props)` は、カタログ自身の JSX レンダラー（React、Preact、hono/jsx）で要素を作ります。ほかのレンダラーではエラーを投げます。

### ストーリーの iframe の args {#args-of-a-story-frame}

_0.1.0-alpha.9 より後に追加（[新着情報](../whats-new.md)）。_

`storyFrame(id, { args })` は、args の一部を置き換えてストーリーを表示します。後から変えるには `updateFrameArgs(iframe, changes)` を使います。
`resetFrameArgs(iframe, names?)` は、ストーリー自身の args に戻します。名前を渡すと、その args だけを戻します。

```ts nocheck
import { resetFrameArgs, storyFrame, updateFrameArgs } from '@soroe/soroe/preview-api';

const frame = storyFrame('button--primary', { args: { label: 'Send' } });
document.body.append(frame);

updateFrameArgs(frame, { label: 'Sent', disabled: true });
resetFrameArgs(frame, ['disabled']);
```

- iframe を読み込む前も含めて、いつでも呼べます。iframe が読み込み直されても、args は残ります。
- 渡した arg は、ストーリー自身の値と丸ごと入れ替わります。オブジェクトや配列の中身は混ざりません。`undefined` を渡すと、その arg は無くなります。
- 渡せるのは構造化複製できる値だけです。関数や要素を渡すとエラーになります。
- args を変えるとストーリーを描き直しますが、play 関数は動かしません。

## イベント {#events}

`@soroe/soroe/core-events` は、Storybook のイベント名を同じ値でエクスポートします。イベント名は、`STORY_CHANGED`、
`STORY_PREPARED`、`STORY_RENDERED`、`STORY_FINISHED`、`STORY_ERRORED`、`DOCS_RENDERED`、
`STORY_ARGS_UPDATED`、`GLOBALS_UPDATED`、`SET_GLOBALS`（プレビューの準備ができたときに 1 回、
`{ globals, globalTypes }` 付きで）、`UPDATE_STORY_ARGS`、`RESET_STORY_ARGS`、`UPDATE_GLOBALS`、
`FORCE_RE_RENDER`、`FORCE_REMOUNT`、`SELECT_STORY`、`SHARED_STATE_CHANGED`、`SHARED_STATE_SET` です。

自分のイベントにはアドオンの id を前に付けてください（`acme/notes/highlight`）。

## Storybook との違い {#differences-from-storybook}

- 既定の UI では、`render` は React 要素ではなく DOM を返し、フックは Soroe 独自の実装です。
  React のアドオンは[互換モード](./storybook-addons.md)で動かせます。
- マネージャーのフックでは `useState` でコンポーネントの状態を持てません。状態は `useAddonState` か自分の変数に
  置いてください。
- 内部 API のメソッド（`getElements`、`expandAll` など）と `storybook/internal/components` は、既定の UI では使えません。

<!-- translated from: 3f0f6dcff1e2 -->
