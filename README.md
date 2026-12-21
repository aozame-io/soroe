# web-catalog

Bun だけで動く、軽くて速い UI コンポーネントのカタログ。Storybook の代わりに使える。

- **CSF3 互換**: `Meta` / `StoryObj` / `args` / `argTypes` / `decorators` / `loaders` / `play` / `parameters` / `tags` をそのまま書ける。ストーリーの ID も Storybook と同じ規則なので、URL（`?path=/story/<id>`）も揃う
- **Bun ネイティブ**: dev サーバーは `Bun.serve` の HTML ルート（HMR とエラーオーバーレイつき）、ビルドは `Bun.build`、ストーリーの一覧は `Bun.Transpiler.scan` で実行せずに読む。Markdown は Bun 組み込みのパーサー（`Bun.markdown`）
- **レンダラー**: React 18/19、Preact、Vue 3（単一ファイルコンポーネント）、Svelte 5（runes）、Lit、hono/jsx（`hono/jsx/dom`）、フレームワークなし（HTML 文字列・DOM・Web Components・mount 関数）。自作もできる
- **依存ゼロの実行時**: manager の画面はフレームワークを使わず、配る JS は manager と preview だけ

例（React・15 ストーリー）の静的ビルドは、4 コアのクラウド環境で約 55〜65 ms（`web-catalog build` が表示する値、5 回の中央値付近。マシンで変わる）。出力は約 980 KB で、うち約 680 KB は a11y チェック用の axe-core。これは別ファイルに分かれていて、チェックが動くときだけ読み込まれる（`parameters.a11y.test: 'off'` なら読まない）。

## 使い方

```sh
bun add -d web-catalog
bunx web-catalog init     # 設定・preview・例のストーリーを作る
bunx web-catalog dev      # http://localhost:6006
bunx web-catalog build    # catalog-static/ に静的なカタログを出す
bunx web-catalog preview  # ビルドしたものを配信して確かめる
```

| コマンド  | 内容                                                                       |
| --------- | -------------------------------------------------------------------------- |
| `dev`     | dev サーバー。ストーリーの追加・削除・変更をすぐ反映する（既定のコマンド） |
| `build`   | どこにでも置ける静的なカタログを出す（ストーリーごとに遅延読み込み）       |
| `preview` | `build` の出力をそのまま配信する                                           |
| `index`   | ストーリーの一覧（`index.json`）を出力する                                 |
| `init`    | 設定ファイル・preview・例のストーリーを作る                                |

オプション: `--cwd <dir>`、`-p, --port <n>`、`--host <host>`、`-o, --out <dir>`、`--renderer <react|preact|vue|svelte|lit|hono|vanilla|パス>`、`--open`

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

### Preact

`renderer: 'preact'`。tsconfig の `jsxImportSource` を `preact` にする。hooks の状態は args を変えても残る。

### Vue 3

`renderer: 'vue'`。`.vue` は Bun のプラグインで変換するので、プロジェクトの `bunfig.toml` に書く（dev サーバーも `build` もここを読む）:

```toml
[serve.static]
plugins = ["web-catalog/plugins/vue"]
```

`<script setup>`・`<script lang="ts">`・Options API・`<style scoped>` が使える（`<style lang="scss">` などは未対応）。ストーリーは `component` に args を渡すか、`render` で `h()` の VNode か部品を返す。`default` という arg はデフォルトスロットに入る。

```ts
import { h } from 'vue';

import AppButton from './AppButton.vue';

export default { component: AppButton, args: { variant: 'primary', default: 'Save' } };
export const Toolbar = { render: (args) => h('div', [h(AppButton, args, () => 'OK')]) };
```

`template: '...'` の文字列を実行時にコンパイルする書き方は、Vue の実行時コンパイラを入れていないので使えない。

### Svelte 5

`renderer: 'svelte'`。`.svelte` と `.svelte.ts`（runes のモジュール）は Bun のプラグインで変換する:

```toml
[serve.static]
plugins = ["web-catalog/plugins/svelte"]
```

ストーリーは `component` に args を渡すか、`render` で `{ Component, props }`（Storybook の Svelte と同じ形）を返す。args は反応する props として渡すので、Controls で変えても部品の状態は残る。

### Lit

`renderer: 'lit'`。`render` は `html` のテンプレートを返す。`component` にタグ名（`'tag-input'`）を書くと、args をプロパティとして渡し、`onChange` のような関数は `change` イベントで受ける。変わった args だけを書き込むので、要素が自分で持っている状態は残る。

> **bunfig.toml のプラグインについて**: Bun の dev サーバーは「起動したディレクトリ」の `bunfig.toml` を読む。`--cwd` で別のディレクトリを指すとプラグインが効かない（そのときは警告を出す）。プロジェクトのディレクトリで `web-catalog dev` を起動すること。

## 設定

`web-catalog.config.ts`（省略可）:

```ts
import { defineConfig } from 'web-catalog';

export default defineConfig({
  title: 'Acme UI',
  stories: ['src/**/*.stories.{ts,tsx}'],
  docs: ['src/**/*.docs.md', 'docs/**/*.md'],
  renderer: 'react', // 'react' | 'preact' | 'vue' | 'svelte' | 'lit' | 'hono' | 'vanilla' | レンダラーのモジュールのパス
  staticDir: 'public',
  outDir: 'catalog-static',
  port: 6006,
});
```

全体の decorators・parameters・globalTypes・CSS は `.web-catalog/preview.ts(x)`（Storybook の `.storybook/preview.ts` に当たる）に書く。`renderer` を省くと依存から推測する（react → preact → vue → svelte → lit → hono → vanilla の順）。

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
- ツールバー: ズーム・背景・グリッド・アウトライン・ビューポート（回転つき）・globalTypes・全画面 `F`・新しいタブで開く・リンクのコピー・テーマ
- パネル（`A` で開閉）: Controls（型から推測、`table.category` でまとまる）・Actions・Interactions・Code
- 変えた args と globals は URL に残る（そのまま共有できる）

## 開発

入口はすべて `mise run <タスク>`（`mise tasks` で一覧）。クローン直後は `mise install` の 1 回でツールと依存が揃う。

```sh
mise run dev          # 例（React）のカタログ。dev:preact / dev:vue / dev:svelte / dev:lit / dev:hono / dev:vanilla もある
mise run check        # CI と同じ検査をまとめて回す
mise run fmt          # 整形と自動修正
```

検査の中身: 整形（`bun fmt`・tombi・shfmt）、lint（`bun lint --type-aware`・Stylelint・tombi・shellcheck・zizmor）、型（`bun check`）、依存（syncpack・`bun dedupe`・knip）、テスト（`bun test --coverage`）、鍵（gitleaks）、脆弱性（osv-scanner）。husky の pre-commit / pre-push でも速いものだけ回る。

計画と設計の判断は [docs/PLAN.md](docs/PLAN.md)。
