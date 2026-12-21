# web-catalog

Bun だけで動く、軽くて速い UI コンポーネントのカタログ。Storybook の代わりに使える。

- **CSF3 互換**: `Meta` / `StoryObj` / `args` / `argTypes` / `decorators` / `loaders` / `play` / `parameters` / `tags` をそのまま書ける。ストーリーの ID も Storybook と同じ規則なので、URL（`?path=/story/<id>`）も揃う
- **Bun ネイティブ**: dev サーバーは `Bun.serve` の HTML ルート（HMR とエラーオーバーレイつき）、ビルドは `Bun.build`、ストーリーの一覧は `Bun.Transpiler.scan` で実行せずに読む。Markdown は Bun 組み込みのパーサー（`Bun.markdown`）
- **レンダラー**: React 18/19、hono/jsx（`hono/jsx/dom`）、フレームワークなし（HTML 文字列・DOM・Web Components・mount 関数）。自作もできる
- **依存ゼロの実行時**: manager の画面はフレームワークを使わず、配る JS は manager と preview だけ

例（React・15 ストーリー）の静的ビルドは、4 コアのクラウド環境で約 55〜65 ms（`web-catalog build` が表示する値、5 回の中央値付近。マシンで変わる）。出力は約 980 KB で、うち約 680 KB は a11y チェック用の axe-core。これは別ファイルに分かれていて、チェックが動くときだけ読み込まれる（`parameters.a11y.test: 'off'` なら読まない）。

## 使い方

```sh
bun add -d web-catalog
bunx web-catalog init     # 設定・preview・例のストーリーを作る
bunx web-catalog dev      # http://localhost:6006
bunx web-catalog build    # catalog-static/ に静的なカタログを出す
bunx web-catalog preview  # ビルドしたものを配信して確かめる
bunx web-catalog test     # 全ストーリーをヘッドレス Chrome で描画し、play と a11y を確かめる
```

| コマンド      | 内容                                                                                                   |
| ------------- | ------------------------------------------------------------------------------------------------------ |
| `dev`         | dev サーバー。ストーリーの追加・削除・変更をすぐ反映する（既定のコマンド）                             |
| `build`       | どこにでも置ける静的なカタログを出す（ストーリーごとに遅延読み込み）                                   |
| `preview`     | `build` の出力をそのまま配信する                                                                       |
| `test [文字]` | 全ストーリーを描画して play・a11y を確かめ、失敗があれば終了コード 1（文字を渡すと id / title で絞る） |
| `index`       | ストーリーの一覧（`index.json`）を出力する                                                             |
| `init`        | 設定ファイル・preview・例のストーリーを作る                                                            |

オプション: `--cwd <dir>`、`-p, --port <n>`、`--host <host>`、`-o, --out <dir>`、`--renderer <react|vanilla|hono|パス>`、`--open`、`--browser <Chrome のパス>`（`test` 用。省くと `BUN_CHROME_PATH` か自動検出）

## ストーリーを書く

```tsx
// src/components/Button.stories.tsx
import { fn, type Meta, type StoryObj } from 'web-catalog';

import { Button } from './Button';

/** 説明は JSDoc に Markdown で書くと Docs ページに出る。 */
const meta = {
  title: 'Components/Button',
  component: Button,
  args: { label: 'Button', onClick: fn() },
  argTypes: { variant: { options: ['primary', 'secondary'], control: 'inline-radio' } },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { variant: 'primary' } };
```

- `title` を省くとファイルのパスから付く（`src/` は外す。`titlePrefix` で変えられる）
- 関数の arg（`fn()` など）の呼び出しは Actions パネルに出る。値の無い arg も `parameters.actions.argTypesRegex`（例: `'^on[A-Z].*'`）で記録できる
- Docs ページは自動で作る（`tags: ['!autodocs']` で止める）。`*.docs.md` と `docs/**/*.md` は単独の Markdown ページになる
- `argTypes.x.if`（例: `{ arg: 'variant', neq: 'ghost' }`、`{ global: 'theme', eq: 'dark' }`）で Controls の行を出し分ける。`argTypes.x.mapping`（例: `{ star: <StarIcon /> }`）で選んだキーを実際の値に置き換えて渡す
- `globals`（meta・story）でツールバーの値を固定できる（例: `globals: { theme: 'dark' }`）。固定した項目はツールバーでロックされる
- `beforeEach`（preview・meta・story の順）で描画の前に準備できる。返した関数は次の描画の前に逆順で呼ぶ

### play 関数

```tsx
import { assert, find, type, waitFor } from 'web-catalog';

export const Typing: Story = {
  play: async ({ canvasElement, step }) => {
    await step('入力する', async () => {
      await type(find(canvasElement, 'input', HTMLInputElement), 'hello');
    });
    await step('数が出る', async () => {
      await waitFor(() => assert(canvasElement.textContent.includes('5/10'), '数が出ていない'));
    });
  },
};
```

結果は Interactions パネルに段ごとに出る。

### hono/jsx

```ts
// web-catalog.config.ts
export default defineConfig({ renderer: 'hono' });
```

tsconfig の `jsxImportSource` を `hono/jsx/dom` にするか、ファイルの先頭に `/** @jsxImportSource hono/jsx/dom */` を書く。

## 設定

`web-catalog.config.ts`（省略可）:

```ts
import { defineConfig } from 'web-catalog';

export default defineConfig({
  title: 'Acme UI',
  stories: ['src/**/*.stories.{ts,tsx}'],
  docs: ['src/**/*.docs.md', 'src/**/*.mdx', 'docs/**/*.{md,mdx}'],
  // サイドバーの並び（Storybook の options.storySort と同じ書き方。関数も可）
  storySort: { order: ['Introduction', 'Components', ['Button', '*'], '*'] },
  renderer: 'react', // 'react' | 'vanilla' | 'hono' | レンダラーのモジュールのパス
  staticDir: 'public',
  outDir: 'catalog-static',
  port: 6006,
  // アドオン（docs/ADDONS.md）。themes などは使うものだけ足す（Storybook と同じ opt-in）
  addons: ['web-catalog/addons/themes', './addons/notes/index.ts'],
  // 組み込み機能を切る（Storybook の main.ts の features と同じ名前）
  features: { measure: false },
});
```

全体の decorators・parameters・globalTypes・CSS は `.web-catalog/preview.ts(x)`（Storybook の `.storybook/preview.ts` に当たる）に書く。`renderer` を省くと依存から推測する（react → hono → vanilla の順）。

## テストランナーと a11y

`web-catalog test` は静的ビルドを `Bun.WebView`（Chrome）で開いて、ストーリーを 1 つずつ描画し、`play` と axe-core のチェックを回す。CI でもそのまま使える（Chrome が要る）。

```ts
export const Experimental: Story = { tags: ['!test'] }; // テストから外す

// .web-catalog/preview.ts
parameters: {
  a11y: {
    test: 'error', // 'todo'（既定）は報告だけ、'error' は test で落とす、'off' はチェックしない
    rules: { 'color-contrast': { enabled: false } },
  },
},
```

違反は画面の Accessibility タブにも出る。axe-core はチェックが動くときだけ読み込む。

## MDX の docs ページ

`.mdx` を置くと docs ページになる（Storybook の MDX と同じ書き方）。MDX の変換には `@mdx-js/mdx` が要る（`bun add -d @mdx-js/mdx`）。`.mdx` が無いプロジェクトでは読み込まない。

```mdx
import { ArgTypes, Canvas, Meta, Primary, Stories, Title } from 'web-catalog/blocks';

import * as ButtonStories from './Button.stories';

<Meta of={ButtonStories} />

<Title />

<Primary />

## 危ない操作

<Canvas of={ButtonStories.Danger} />

<ArgTypes of={ButtonStories} />

<Stories />
```

- `<Meta of={...} />` を書くと、そのコンポーネントの自動の Docs ページと入れ替わる。`<Meta title="Guides/Intro" />` なら単独のページになる
- ブロック: `Meta`・`Title`・`Subtitle`・`Description`・`Primary`・`Canvas`・`Story`・`Stories`・`ArgTypes`・`Controls`（表だけ）・`Source`
- 自分のコンポーネント（React / hono）もそのまま書ける。ただし子要素はマークダウン（DOM）になるので、子を受け取るコンポーネントは props で渡す
- dev では保存するとそのページだけ変換し直して再描画する

## API のモック（MSW 互換）

依存なしで `fetch` と `XMLHttpRequest`（axios など）を差し替える。書き方は MSW と同じ。Service Worker は使わない。

```tsx
import { delay, graphql, http, HttpResponse } from 'web-catalog/msw';

export const Default: Story = {
  parameters: {
    msw: {
      // 名前つきのまとまりにすると、ストーリー側で 1 つだけ差し替えたり null で消したりできる
      handlers: {
        user: [http.get('/api/users/:id', ({ params }) => HttpResponse.json({ id: params['id'] }))],
        posts: [graphql.query('Posts', () => HttpResponse.json({ data: { posts: [] } }))],
      },
      onUnhandledRequest: 'warn', // 'bypass'（既定）| 'warn' | 'error'
    },
  },
};
export const Loading: Story = {
  parameters: {
    msw: {
      handlers: {
        user: [
          http.get('/api/users/:id', async () => {
            await delay('infinite');
            return HttpResponse.json({});
          }),
        ],
      },
    },
  },
};
```

- `http.get/post/put/patch/delete/head/options/all`（`:param`・`*`・正規表現・絶対 URL）、`graphql.query/mutation/operation`、`HttpResponse.json/text/html/xml/error`、`delay`、`passthrough`、`{ once: true }`
- handler はストーリーの loaders より前に効くので、loaders の中の fetch もモックされる
- 設定の `addons` に `'web-catalog/addons/msw'` を書くと有効になる（Storybook の msw-storybook-addon と同じく opt-in）。受けたリクエストは **Network** パネルに出る

## モジュールのモック（`sb.mock` 相当）

コンポーネントのコードを変えずに、import しているモジュールを差し替える。束ねるときに import の行き先を変えるので、dev・build・`web-catalog test` のどれでも効く。

```ts
// .web-catalog/preview.ts — 呼び出しはビルド時に静的に読む（パスは文字列で書く）
import { sb } from 'web-catalog';
sb.mock(import('../src/lib/session')); // 関数をすべて spy（中身は undefined を返す）
sb.mock(import('../src/lib/api'), { spy: true }); // 本物を呼びつつ記録
```

```ts
// web-catalog.config.ts でも書ける
mocks: ['./src/lib/analytics.ts', { path: 'uuid', spy: true }],
```

- 同じ階層に `__mocks__/<名前>.ts`（パッケージなら `<root>/__mocks__/<パッケージ名>.ts`）があれば、そのファイルに差し替える
- ストーリーでは `mocked(getUser).mockReturnValue(...)` / `mockResolvedValue` などで振る舞いを決める（`beforeEach` で書くのがおすすめ）。描画のたびに初期状態へ戻る
- docs ページはストーリーを 1 つずつ順に描いて、それぞれのモックを効かせる。モックはページ全体で 1 つなので、あとから再描画で読み直す値は最後のストーリーのものになる
- dev サーバーは Bun の仕様で bunfig からしかバンドラーのプラグインを読まないので、モックがあると `web-catalog dev` は生成した bunfig で自分を起動し直す（手元の bunfig.toml の内容は引き継ぐ）

## ロケールの切り替え（i18n）

```ts
// preview
parameters: {
  i18n: { locales: { en: 'English', ja: '日本語', ar: 'العربية' }, defaultLocale: 'en' },
},
```

設定の `addons` に `'web-catalog/addons/i18n'` を書くと、ツールバーに Locale が出て、ストーリーは `globals.locale` で受け取る。キャンバスの `<html lang dir>` も合わせて変わる（`ar`・`he` などは `rtl`。`parameters.i18n.dir` で固定もできる）。`initialGlobals: { locale, locales }`（よくある i18n アドオンの書き方）も読む。

## ソースの表示

Code タブと docs の「Show code」は色付けと行番号つき。`parameters.docs.source` で変えられる（Storybook と同じキー）。

| キー            | 意味                                                                                  |
| --------------- | ------------------------------------------------------------------------------------- |
| `code`          | この文字列をそのまま出す                                                              |
| `type`          | `'code'`（書いたままのソース）・`'dynamic'`（いまの args から作る）・`'auto'`（既定） |
| `transform`     | `(code, context) => string`（非同期も可）で書き換える                                 |
| `language`      | 色付けと表示のラベル（既定 `tsx`）                                                    |
| `format: false` | 字下げをそろえない                                                                    |

MDX の `<Source code="..." language="css" />` も色付けする。

## 単体テストでストーリーを使う

```ts
import { composeStories } from 'web-catalog';
import { defaultRender } from 'web-catalog/react';

import * as stories from './Button.stories';

const { Primary } = composeStories(stories, { defaultRender });
Primary(); // React 要素
Primary.args; // 合成した args
```

## manager の画面

- サイドバー（検索 `/`、`j` / `k` で前後、`Alt + ↑↓`）
- ツールバー: ズーム・背景・グリッド・アウトライン・ビューポート（回転つき）・globalTypes・全画面 `F`・新しいタブで開く・リンクのコピー
- 画面のライト / ダークは OS に従う。`.web-catalog/manager.ts` の `addons.setConfig({ theme: create({ … }) })` で配色やロゴを変えられる（Storybook と同じ変数名。[docs/ADDONS.md](docs/ADDONS.md)）
- パネル（`A` で開閉）: Controls（型から推測、`table.category` でまとまる、`if` で出し分け）・Actions・Interactions・Accessibility・Code・Design
- 組み込みのアドオン: 計測（`M`）・疑似状態（:hover などを固定）・テーマ切り替え・ストーリー間のリンク・デザインの埋め込み。自作のアドオンも足せる（[docs/ADDONS.md](docs/ADDONS.md)）
- 変えた args と globals は URL に残る（そのまま共有できる）

## 開発

入口はすべて `mise run <タスク>`（`mise tasks` で一覧）。クローン直後は `mise install` の 1 回でツールと依存が揃う。

```sh
mise run dev          # 例（React）のカタログ。dev:vanilla / dev:hono もある
mise run check        # CI と同じ検査をまとめて回す
mise run fmt          # 整形と自動修正
```

検査の中身: 整形（`bun fmt`・tombi・shfmt）、lint（`bun lint --type-aware`・Stylelint・tombi・shellcheck・zizmor）、型（`bun check`）、依存（syncpack・`bun dedupe`・knip）、テスト（`bun test --coverage`）、鍵（gitleaks）、脆弱性（osv-scanner）。husky の pre-commit / pre-push でも速いものだけ回る。

計画と設計の判断は [docs/PLAN.md](docs/PLAN.md)。
