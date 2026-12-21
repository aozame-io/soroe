# web-catalog

Bun だけで動く、軽くて速い UI コンポーネントのカタログ。Storybook の代わりに使える。

- **CSF3 互換**: `Meta` / `StoryObj` / `args` / `argTypes` / `decorators` / `loaders` / `play` / `parameters` / `tags` をそのまま書ける。ストーリーの ID も Storybook と同じ規則なので、URL（`?path=/story/<id>`）も揃う
- **Bun ネイティブ**: dev サーバーは `Bun.serve` の HTML ルート（HMR とエラーオーバーレイつき）、ビルドは `Bun.build`、ストーリーの一覧は `Bun.Transpiler.scan` で実行せずに読む。Markdown は Bun 組み込みのパーサー（`Bun.markdown`）
- **レンダラー**: React 18/19、Preact、Vue 3（単一ファイルコンポーネント）、Svelte 5（runes）、Lit、hono/jsx（`hono/jsx/dom`）、フレームワークなし（HTML 文字列・DOM・Web Components・mount 関数）。自作もできる
- **依存ゼロの実行時**: manager の画面はフレームワークを使わず、配る JS は manager と preview だけ
- **入れても依存が増えない**: `web-catalog/test` が使う Testing Library・Vitest の expect / spy・chai と、A11y の axe-core は、Storybook の `storybook/test` と同じくパッケージの中に同梱してある（`vendor/`。npm で入れたときの node_modules が約 13 MB・35 パッケージ減る）

例（React・15 ストーリー）の静的ビルドは、4 コアのクラウド環境で約 55〜65 ms（`web-catalog build` が表示する値、5 回の中央値付近。マシンで変わる）。出力は約 980 KB で、うち約 680 KB は a11y チェック用の axe-core。これは別ファイルに分かれていて、チェックが動くときだけ読み込まれる（`parameters.a11y.test: 'off'` なら読まない）。

## 使い方

```sh
bun add -d web-catalog
bunx web-catalog init     # 設定・preview・例のストーリーを作る
bunx web-catalog dev      # http://localhost:6006
bunx web-catalog build    # catalog-static/ に静的なカタログを出す
bunx web-catalog preview  # ビルドしたものを配信して確かめる
bunx web-catalog test     # 全ストーリーをヘッドレス Chrome で描画し、play と a11y を確かめる
bunx web-catalog test --visual  # さらに全ストーリーを撮って基準画像と比べる（ビジュアルリグレッション）
```

| コマンド            | 内容                                                                                                   |
| ------------------- | ------------------------------------------------------------------------------------------------------ |
| `dev`               | dev サーバー。ストーリーの追加・削除・変更をすぐ反映する（既定のコマンド）                             |
| `build`             | どこにでも置ける静的なカタログを出す（ストーリーごとに遅延読み込み）                                   |
| `preview`           | `build` の出力をそのまま配信する                                                                       |
| `test [文字]`       | 全ストーリーを描画して play・a11y を確かめ、失敗があれば終了コード 1（文字を渡すと id / title で絞る） |
| `index`             | ストーリーの一覧（`index.json`）を出力する                                                             |
| `init`              | 設定ファイル・preview・例のストーリーを作る                                                            |
| `init addon [名前]` | `addons/<名前>/` にアドオンのひな形を作る（[docs/ADDONS.md](docs/ADDONS.md)）                          |

オプション: `--cwd <dir>`、`-p, --port <n>`、`--host <host>`、`-o, --out <dir>`、`--renderer <react|preact|vue|svelte|lit|hono|vanilla|パス>`、`--open`、`--browser <Chrome のパス>`（`test` 用。省くと `BUN_CHROME_PATH` か自動検出）

`test` の見た目のオプション: `--visual`（撮って比べる）、`-u, --update`（基準画像を撮り直す）、`--snapshots <dir>`（基準画像の置き場をそのまま指定）、`--report <dir>`（レポートの置き場）、`--missing <write|fail|skip>`（基準画像が無いとき。既定は CI で fail、それ以外は write）

### `build` の出力

```text
catalog-static/
├── index.html            manager の画面
├── iframe.html           preview（ストーリーを描く iframe）
├── index.json            ストーリーの一覧（Storybook と同じ v5 形式。composition の refs からも読める）
└── assets/               ここはすべてファイル名に内容のハッシュがつく
    ├── manager-<hash>.js / .css
    ├── iframe-<hash>.js / .css           preview の本体と、preview の CSS をまとめた 1 枚
    ├── Button.stories-<hash>.js / .css   ストーリーのファイルごとに分割（開いたときに読む）
    └── axe-<hash>.js                     a11y チェックを動かしたときだけ読む
```

- preview は `Bun.build` の HTML バンドル（dev サーバーと同じ道）で作る。JS・CSS とも minify・ツリーシェイキング・コード分割つき
- 同じソースからは同じファイル名になる。中身が変わればハッシュが変わるので、`assets/` は配信側で `Cache-Control: public, max-age=31536000, immutable` にしてよい。`index.html`・`iframe.html`・`index.json` は毎回確かめさせる（`no-cache`）。`web-catalog preview` はこのとおりに返す
- `previewHead` はバンドルせず、書いたとおりに `iframe.html` の `<head>` の最後に入れる（`staticDirs` の `/fonts.css` なども書ける。dev サーバーでも同じ）
- ソースマップは出さない（Storybook の既定と同じ）。gzip / brotli は配信側に任せる

### npm / pnpm / yarn で入れる

手元に bun が無くても動く。`web-catalog` コマンドは Node で動く小さな起動シムで、bun を見つけて本体をその bun で動かす。bun がどこにも無ければ、初回に 1 回だけ OS・CPU に合う bun の実行ファイル（npm の `@oven/bun-<OS>-<CPU>`）を `npm pack` で取ってきて、手元のキャッシュに置く。

bun の実行ファイル（圧縮して約 80 MB）は任意（optional）の peer 依存として package.json に版だけ書いてあり、どのパッケージマネージャーも自動では入れない。ふつうの依存にすると、bun がもう居る人（bun install・setup-bun 済みの CI）も含めて全員が毎回落とすことになるため。取ってくる版と sha512 はパッケージに固定してあり（`bin/bunDist.json`）、合わなければ使わずに止まる。

```sh
npm i -D web-catalog    && npx web-catalog dev
pnpm add -D web-catalog && pnpm exec web-catalog dev
yarn add -D web-catalog && yarn web-catalog dev
```

- 使う bun の順番: 環境変数 `WEB_CATALOG_BUN`（パス）→ bun で起動されたならその bun → PATH の bun（`engines.bun` 以上のとき）→ 自分で依存に入れた `@oven/bun-*` → 自分で入れた `bun` パッケージ → キャッシュに取ってきた bun（無ければ取ってくる）。`WEB_CATALOG_DEBUG=1` でどれを使ったかを出す
- キャッシュの場所: `WEB_CATALOG_CACHE_DIR`、無ければ `~/.cache/web-catalog`（`XDG_CACHE_HOME`）・`~/Library/Caches/web-catalog`（macOS）・`%LOCALAPPDATA%\web-catalog`（Windows）。取ってくるのは npm なので、`.npmrc` のレジストリ・プロキシ・認証がそのまま効く
- ネットワークに出られない環境では、bun を PATH に置くか、`npm i -D @oven/bun-<OS>-<CPU>@<bun の版>` で依存に入れておく
- ライフサイクルスクリプト（postinstall）は無いので、pnpm でビルドの承認を求められることはない。自分で `bun` パッケージも入れていて pnpm にそのビルドを止められた場合は、`pnpm approve-builds`（または `--allow-build=bun`）で許可する
- bun が見つからず取ってこられもしないときは、当てはまる原因（取得の失敗・古い bun・止められた postinstall・未対応の OS / CPU）と直し方を出して終了する
- Yarn 2 以降の Plug'n'Play では動かない（bun が zip の中を読めない）。`.yarnrc.yml` に `nodeLinker: node-modules` を書く

### CI で使う

CI でいちばん時間を食うのは bun の実行ファイルの取得（ビルドそのものは小さなカタログで 0.3 秒ほど）。次のどちらかにすると、2 回目以降は何も落とさない。

```yaml
# 1. bun を用意する（いちばん速い。web-catalog は PATH の bun をそのまま使う）
- uses: oven-sh/setup-bun@v2
  with: { bun-version: 1.5.0 }
- run: bun install --frozen-lockfile # npm ci / pnpm install でもよい
- run: bunx web-catalog build

# 2. Node だけの CI なら、取ってきた bun の置き場所をキャッシュする
- uses: actions/cache@v4
  with:
    path: ~/.cache/web-catalog
    key: web-catalog-bun-${{ runner.os }}-${{ runner.arch }}-${{ hashFiles('package-lock.json') }}
    restore-keys: web-catalog-bun-${{ runner.os }}-${{ runner.arch }}-
- run: npm ci
- run: npx web-catalog build
```

`web-catalog test` は Chrome を使う。GitHub Actions の ubuntu / macOS / Windows のランナーには Chrome が最初から入っていて Bun が自動で見つけるので、ブラウザーを落とす段は要らない（Playwright の `install` も不要）。別の Chrome を使うなら `BUN_CHROME_PATH` か `--browser`。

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

- `title` を省くと Storybook と同じくファイルのパスから付く（`stories` の glob のワイルドカードより前のフォルダは外す。`{ directory, files, titlePrefix }` の形で接頭辞を付けられる）
- 関数の arg（`fn()` など）の呼び出しは Actions パネルに出る。値の無い arg も `parameters.actions.argTypesRegex`（例: `'^on[A-Z].*'`）で記録できる
- Controls パネルは Storybook と同じく、既定では名前とコントロールだけを出す。`parameters.controls` の `expanded: true`（説明と既定値も出す）・`sort`（`'alpha'` / `'requiredFirst'`）・`include` / `exclude`（名前の配列か RegExp）・`matchers`（例: `{ color: /(background|color)$/i, date: /Date$/ }`）・`presetColors`・`disable` が使える。Docs の表は `parameters.docs.argTypes` の `include` / `exclude` / `sort`
- meta の `subcomponents` は Docs の表にタブで並ぶ。docgen は無いので、表の中身は `parameters.docs.extractArgTypes(component)` が返す argTypes から作る
- Docs ページは Storybook と同じく `tags: ['autodocs']` を付けたコンポーネントにだけ作る（meta・story か、preview の `tags` で全部に。`'!autodocs'` で外す）。`*.docs.md` と `docs/**/*.md` は単独の Markdown ページになる
- Docs ページには Storybook と同じく、テスト・`mount` を使うストーリー・`parameters.docs.disable`・`tags.hideFromAutodocs` のタグが付いたものを出さない。どれかに `autodocs` が付いていれば、それが付いたストーリーだけを出す
- サイドバーには `dev` タグのあるものだけが出る（`'!dev'` で隠す）。検索欄の横のボタンでタグの絞り込み（含める / 除く）ができ、選択は URL の `tags=` に残る。設定の `tags` で既定の選択や隠し方を決められる

```ts
export default defineConfig({
  tags: {
    experimental: { defaultFilterSelection: 'exclude' }, // 最初は除いておく
    internal: { hideFromSidebar: true, hideFromAutodocs: true },
  },
});
```

- `argTypes.x.if`（例: `{ arg: 'variant', neq: 'ghost' }`、`{ global: 'theme', eq: 'dark' }`）で Controls の行を出し分ける。`argTypes.x.mapping`（例: `{ star: <StarIcon /> }`）で選んだキーを実際の値に置き換えて渡す
- `globals`（meta・story）でツールバーの値を固定できる（例: `globals: { theme: 'dark' }`）。固定した項目はツールバーでロックされる
- `beforeEach`（preview・meta・story の順）で描画の前に準備できる。返した関数は次の描画の前に逆順で呼ぶ
- `afterEach`（story・meta・preview の順）は play の後に走る。play が無くても描画の後に走る。中の `expect` も Interactions に並び、失敗するとストーリーが失敗になる
- preview の `beforeAll` は最初のストーリーを描く前に 1 回だけ走る（`web-catalog/vitest`・`web-catalog/bun-test` でも preview ごとに 1 回）
- play の引数から `mount` を取り出すと、play が `await mount()` を呼ぶまで描画しない（描画の前に args やモックを整えられる）。`mount(<Other />)` はストーリーの代わりに渡したものを decorators の中で描く。meta の `play` は play の無いストーリーに使われ、play のあるストーリーには `play-fn` タグが付く

### play 関数

Storybook の `storybook/test` と同じ道具が `web-catalog/test` から同じ名前で使える（中身も同じ testing-library・Vitest の expect/spy）。

```tsx
import { expect, fn } from 'web-catalog/test';

export const ValidSubmit: Story = {
  args: { onSubmit: fn() },
  play: async ({ args, canvas, userEvent, step }) => {
    await step('入力する', async () => {
      await userEvent.type(canvas.getByLabelText('Email'), 'ada@example.com');
      await userEvent.click(canvas.getByRole('button', { name: 'Continue' }));
    });
    await expect(args.onSubmit).toHaveBeenCalled();
  },
};
```

- `expect`・`userEvent`・`within`・`screen`・`fireEvent`・`waitFor`・`find*`・`fn`・`spyOn`・`mocked` などがある。呼び出しは Interactions パネルに 1 行ずつ出る
- Storybook と同じく `expect(...)` と `fireEvent` も `await` する。ふだんは同期で終わるが、ステップ実行でその手前に止まるときは Promise を返して待つため
- play の引数の `canvas`（`within(canvasElement)`）と `userEvent`（`userEvent.setup()`）も Storybook と同じ
- 描画の前にモックを戻す（既定は `restoreAllMocks`。`parameters.test.mockReset` / `clearMocks` / `restoreMocks: false` で変えられる）
- 前からの `find` / `type` / `waitFor` / `assert` / `sleep`（`web-catalog` から）も互換のため残している

結果は Interactions パネルに段ごとに出る（ステップ実行もできる。下の「manager の画面」を参照）。

### CSF Factories（`definePreview`）

Storybook の CSF 4 と同じ書き方もできる。preview を `definePreview` で作り、`preview.meta()` → `meta.story()` で
ストーリーを作る（default export は要らない）。型は部品の props と preview から付く。

```ts
// .web-catalog/preview.ts
import { definePreview } from 'web-catalog';

export default definePreview({ parameters: { layout: 'centered' } });
```

```ts
// Button.stories.ts
import { expect } from 'web-catalog/test';

import preview from '../.web-catalog/preview';
import { Button } from './Button';

const meta = preview.meta({ component: Button, args: { label: 'Save' } });

export const Primary = meta.story({ args: { primary: true } });
export const Large = Primary.extend({ args: { size: 'large' } }); // Primary の args などを引き継ぐ

// .test() はストーリーの下にテストとして並ぶ（サイドバー・web-catalog test・vitest / bun test）
Primary.test('renders the label', async ({ canvas }) => {
  await expect(canvas.getByRole('button')).toHaveTextContent('Save');
});
```

- `definePreview({ addons: [...] })` にアドオンの preview を渡すと、その注釈が先に合成される
- `.extend()` の混ぜ方は Storybook と同じ（args は浅く、parameters は深く（配列は置き換え）、decorators・tags などはつなぐ）
- `.test()` は index に `<story id>:<名前>`・`subtype: 'test'`・タグ `test-fn` で入り、Docs には出ない
- `<Story>.composed` で合成後の args・parameters などを読める。`<Story>.run()` はまだ無い（ポータブルストーリーは `composeStories` を使う）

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

Storybook の Vue と同じく `vue` は完全ビルド（実行時のテンプレートコンパイラ入り）に解決するので、`{ components, setup, template: '...' }` を返すストーリーや、`template: '<div class="wrap"><story /></div>'` のデコレーターもそのまま書ける。

```ts
export const WithTemplate = {
  render: (args) => ({
    components: { AppButton },
    setup: () => ({ args }),
    template: '<AppButton v-bind="args" />',
  }),
  decorators: [() => ({ template: '<div style="padding: 8px"><story /></div>' })],
};
```

### Svelte 5

`renderer: 'svelte'`。`.svelte` と `.svelte.ts`（runes のモジュール）は Bun のプラグインで変換する:

```toml
[serve.static]
plugins = ["web-catalog/plugins/svelte"]
```

ストーリーは `component` に args を渡すか、`render` で `{ Component, props }`（Storybook の Svelte と同じ形）を返す。args は反応する props として渡すので、Controls で変えても部品の状態は残る。デコレーターも `{ Component, props }` を返せて、その部品にはストーリーが `children` として渡る（`{@render children()}` で置く）。

### Lit

`renderer: 'lit'`。`render` は `html` のテンプレートを返す。`component` にタグ名（`'tag-input'`）を書くと、args をプロパティとして渡し、`onChange` のような関数は `change` イベントで受ける。変わった args だけを書き込むので、要素が自分で持っている状態は残る。

> **bunfig.toml のプラグインについて**: Bun の dev サーバーはプラグインを起動時の bunfig からしか読まない。`web-catalog dev` はプロジェクトの `bunfig.toml` に自前の dev 用プラグインを足した bunfig を生成し、プロジェクトのフォルダで自分を起動し直す（`--cwd` で別のフォルダを指しても効く）。`startDevServer()` を直接呼ぶときは、プロジェクトのフォルダで起動すること（違えば警告を出す）。

### Next.js・Astro・Nuxt・SvelteKit

メタフレームワークのプロジェクトは、設定のプリセットと bunfig.toml のプラグインを 1 つずつ足す。`next/link`・`next/navigation`・`$app/navigation`・`useFetch` などはモックに差し替わり、呼び出しは Actions に出る。`.astro` は Astro の Container API でサーバー側で描く。

```ts
// web-catalog.config.ts
import { defineConfig } from 'web-catalog';
import { nextjs } from 'web-catalog/nextjs'; // astro / nuxt / sveltekit も同じ形

export default defineConfig({ ...nextjs(), title: 'Acme Store' });
```

```toml
# bunfig.toml
[serve.static]
plugins = ["web-catalog/nextjs/plugin"]
```

使い方・parameters・できないことは [docs/FRAMEWORKS.md](docs/FRAMEWORKS.md)。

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
  renderer: 'react', // 'react' | 'preact' | 'vue' | 'svelte' | 'lit' | 'hono' | 'vanilla' | レンダラーのモジュールのパス
  staticDirs: ['public'], // Storybook と同じ。{ from: './assets', to: '/assets' } も書ける（省くと public/ があればそれ）
  outDir: 'catalog-static',
  port: 6006,
  // アドオン（docs/ADDONS.md）。themes などは使うものだけ足す（Storybook と同じ opt-in）
  addons: ['web-catalog/addons/themes', './addons/notes/index.ts'],
  // 組み込み機能を切る（Storybook の main.ts の features と同じ名前）
  features: { measure: false },
});
```

全体の decorators・parameters・globalTypes・CSS は `.web-catalog/preview.ts(x)`（Storybook の `.storybook/preview.ts` に当たる）に書く。`renderer` を省くと依存から推測する（react → preact → vue → svelte → lit → hono → vanilla の順）。

## テストランナーと a11y

`web-catalog test` は静的ビルドを `Bun.WebView`（Chrome）で開いて、ストーリーを 1 つずつ描画し、`play` と axe-core のチェックを回す。CI でもそのまま使える（Chrome が要る）。

エラーが出なくても、画面に何も出なかったストーリー（`#storybook-root` に要素も文字も無く、`<body>` にポータルなども足されていない）は失敗にする。レンダラーが黙って何も描かない壊れ方を拾うため（Storybook のテストランナーはここを見ない）。わざと何も描かないストーリーは `!test` タグで外す。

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

違反は画面の Accessibility タブにも出る。axe-core はチェックが動くときだけ読み込む。タブの目のボタンで違反のある要素をストーリーの上に囲んで示し（クリックすると直し方のメニュー）、「Jump to element」でその要素までスクロールする。ツールバーの色覚フィルター（`globals.vision`: `blurred`・`reducedContrast`・`deuteranopia`・`protanopia`・`tritanopia`・`achromatopsia`・`grayscale` など）で、見え方の違いを試せる。

### Highlight

Storybook の `storybook/highlight` と同じイベントで、ストーリーの要素を囲める（`web-catalog/highlight`）。互換モードでは `storybook/highlight` の import もそのまま動く。

```ts
import { HIGHLIGHT, REMOVE_HIGHLIGHT, SCROLL_INTO_VIEW } from 'web-catalog/highlight';
import { addons } from 'web-catalog/preview-api';

const channel = addons.getChannel();
channel.emit(HIGHLIGHT, {
  id: 'my-addon/buttons',
  selectors: ['button'],
  styles: { outline: '2px solid orange' },
});
channel.emit(SCROLL_INTO_VIEW, '#submit');
channel.emit(REMOVE_HIGHLIGHT, 'my-addon/buttons');
```

`priority`・`hoverStyles`・`focusStyles`・`keyframes`・`menu`（`clickable` な項目は `HIGHLIGHT_MENU_CLICK` を送る）も Storybook と同じ。別のストーリーに移ると消える。`parameters.highlight.disable` で止め、設定の `features: { highlight: false }` で全体を切る。

## ビジュアルリグレッションテスト

`web-catalog test --visual` は、play と a11y のあとに各ストーリーを撮り、基準画像と画素で比べる。外部サービスは使わず、手元でも CI でも同じコマンドで回る。画像の読み書きと比較も自前（PNG の読み書きと YIQ の色差）なので、依存は増えない。

```sh
bunx web-catalog test --visual    # 比べる。基準画像が無いストーリーは、手元では基準を作り、CI では落とす
bunx web-catalog test -u          # 意図して見た目を変えたら、撮り直してコミットする
```

- 基準画像は `__visual__/<プラットフォーム>/<ストーリー id>.png`。OS ごとにフォントやアンチエイリアスが違うので、プラットフォームでフォルダを分ける（CI と同じ OS で撮ったものをコミットする）
- 差分があると、`catalog-visual-report/index.html` に基準・今回・差分（変わった画素を赤）を並べたレポートと `report.json` を出す。GitHub Actions の中ではジョブのサマリーにも表を足す
- 撮る範囲はストーリーの中身とその周り 16px（`fullscreen` のレイアウトは画面全体）。中央寄せの小さなボタンが大きな余白に埋もれない
- 撮る前に、アニメーションとトランジションを終わらせ、カーソルを隠し、フォントと画像の読み込みを待つ

```ts
// ストーリーごと（meta・preview にも書ける）。web-catalog.config の visual が既定値になる
parameters: {
  visual: {
    viewports: [375, { width: 1280, height: 800 }], // ビューポートごとに撮る（既定 1024×768）
    mask: ['.timestamp'],    // 毎回変わる所を塗りつぶす
    delay: 200,              // 準備ができたあとに待つ ms
    threshold: 0.1,          // 画素ごとの色の許容（0〜1）
    maxDiffPixels: 10,       // これだけの画素の違いは通す（maxDiffPixelRatio は割合で）
    disable: true,           // 撮らない（タグ '!visual' でも同じ）
  },
},
```

この中で動く JavaScript が測ったレイアウトは、ビューポートを切り替えても測り直されない（CSS のメディアクエリは効く）。

基準画像をコミットせずに PR ごとに比べるやり方もある。PR の base を別の作業ツリーに出し、そこで `test -u --snapshots <一時フォルダ>` で撮ってから、PR 側で `test --visual --snapshots <同じフォルダ> --missing skip` で比べる。同じマシンで両方を撮るので、OS やフォントの揺れが入らない。このリポジトリの CI はこのやり方（`scripts/visual-against-base.sh`）で、差分はジョブのサマリーと成果物 `visual-report` で見る。

## Tailwind CSS などのバンドラープラグイン

Tailwind CSS v4 は、Bun で使うときと同じ設定のまま動く。プロジェクトの `bunfig.toml` に公式の Bun プラグインを書き、preview で CSS を読むだけ。

```sh
bun add -d tailwindcss bun-plugin-tailwind
```

```toml
# bunfig.toml（プロジェクトの直下）
[serve.static]
plugins = ["bun-plugin-tailwind"]
```

```css
/* src/app.css */
@import 'tailwindcss';
```

```ts
// .web-catalog/preview.tsx
import '../src/app.css';
```

- dev（HMR つき）も `build` も同じ `[serve.static] plugins` を読む。ストーリーや MDX に書いたクラスはその場で CSS になる
- Bun の dev サーバーはプラグインを起動時の bunfig からしか読まないので、`web-catalog dev` はプロジェクトの bunfig.toml を引き継いだ bunfig を生成して、プロジェクトのフォルダで自分を起動し直す
- `dark:` を `data-theme` などで切り替えるなら `@custom-variant` を書く（例: [examples/tailwind](examples/tailwind)）
- 注意: `bun-plugin-tailwind` 0.1.2 は Tailwind の変換器を中に持っていて（4.1 系）、入れた `tailwindcss` の版ではなくそちらで変換する。新しい版で足されたユーティリティが出ないときはこれを疑う
- Tailwind v3（PostCSS）は扱わない

ほかのバンドラープラグイン（`BunPlugin` を default export するモジュール）も同じ所に書けば使える。

## MDX の docs ページ

`.mdx` を置くと docs ページになる（Storybook の MDX と同じ書き方）。MDX の変換には `satteri`（Rust 製、速い）か `@mdx-js/mdx` のどちらかが要る（`bun add -d satteri`）。両方あれば satteri を使う。`.mdx` が無いプロジェクトでは読み込まない。remark / rehype のプラグインは Storybook と同じ `mdxPluginOptions: { mdxCompileOptions: { remarkPlugins: [remarkGfm] } }` で渡せる（このときは `@mdx-js/mdx` で変換するので、そちらを入れる）。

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

## ストーリーを Vitest / bun test で回す

ストーリー 1 つが 1 つのテストになる（Storybook の Vitest アドオンに当たる）。描画 → `play` → `parameters.a11y.test: 'error'` なら axe のチェック、の順に回す。レンダラー・preview・`stories` の glob は `web-catalog.config.*` から読むので、カタログと同じ描画になる。`!test` のタグがついたストーリーは外れる。

**Vitest**（`bunx --bun vitest` で動かす。web-catalog は TypeScript のまま配っていて、設定を Bun で読むため）:

```ts
// vitest.config.ts
import { defineConfig } from 'vitest/config';
import { webCatalogTest } from 'web-catalog/vitest';

export default defineConfig({
  plugins: [webCatalogTest({ tags: { skip: ['wip'] } })],
  test: { environment: 'happy-dom' },
});
```

`test.include` はカタログの `stories` の glob になり、各ストーリーファイルの末尾にテストの登録が足される。結果は `src/Button.stories.tsx > Components/Button > Primary` のように出る。

**bun test**（Vitest を入れずに済む。DOM は happy-dom を preload する）:

```toml
# bunfig.toml
[test]
preload = ["./happydom.ts"] # import { GlobalRegistrator } from '@happy-dom/global-registrator'; GlobalRegistrator.register({ url: 'http://localhost:6006/' });
```

```ts
// stories.test.ts
import { testAllStories } from 'web-catalog/bun-test';

await testAllStories(); // カタログの全ストーリー。1 ファイルだけなら testStories(await import('./Button.stories'))
```

タグの絞り込みはどちらも `tags: { include, exclude, skip }`。a11y のチェックを止めるなら `a11y: false`。

bun test では、設定の `addons` の preview 側（msw-storybook-addon など）とモジュールのモック（`sb.mock` / `mocks`）もカタログと同じく効く。相対 URL の `fetch` をモックするなら、上のように happy-dom にページの URL を渡す。

## ほかのカタログを束ねる（composition）

別の web-catalog や Storybook の静的ビルドを、サイドバーにそのまま並べられる（Storybook の `refs` と同じ）。

```ts
export default defineConfig({
  refs: {
    design: { title: 'Design system', url: 'https://design.example.com' },
    legacy: { title: 'Legacy', url: 'https://legacy.example.com/storybook', expanded: false },
    old: false, // 一時的に外す
  },
});
```

- 相手の `index.json`（Storybook 7 以降）か `stories.json`（Storybook 6）を読む。相手のサーバーが CORS を許している必要がある。web-catalog の dev サーバーと `preview` コマンドは `index.json` を他のオリジンにも返す
- ストーリーの id は `<ref>_<id>`（Storybook と同じ）なので、`?path=/story/design_button--primary` のリンクもそのまま使える
- キャンバスには相手の `iframe.html` を出す。Controls などのパネルは相手のカタログで使う（パネルからリンクで開ける）
- 読めなかった ref はサイドバーから外し、ブラウザのコンソールに警告を出す

## API のモック（MSW）

Storybook と同じく、本物の [MSW](https://mswjs.io/) と [msw-storybook-addon](https://github.com/mswjs/msw-storybook-addon) を使う。Storybook のプロジェクトの MSW の設定は、そのまま動く。

```sh
bun add -d msw msw-storybook-addon
bunx msw init public   # Service Worker（mockServiceWorker.js）を public/ に置く
```

```ts
// web-catalog.config.ts
export default defineConfig({
  staticDirs: ['public'], // mockServiceWorker.js を / で配る
  addons: ['msw-storybook-addon'],
});
```

```ts
// .web-catalog/preview.ts（CSF 3）
import { mswLoader } from 'msw-storybook-addon/csf3';

export default { loaders: [mswLoader()] };
```

```tsx
import { delay, http, HttpResponse } from 'msw';

export const Default: Story = {
  parameters: {
    msw: {
      handlers: {
        user: [http.get('/api/users/:id', ({ params }) => HttpResponse.json({ id: params['id'] }))],
      },
    },
  },
};
```

- CSF Next の `addonMsw()`（`msw-storybook-addon` の既定の export）は `storybook/internal/csf` を読むので、bunfig の `[serve.static] plugins` に `web-catalog/storybook-compat` を足す
- `bun test`（`web-catalog/bun-test`）の happy-dom には Service Worker が無い。Storybook の Vitest と同じく、`mswLoader(setup)` に `msw/node` の `setupServer` を渡すか、preload で `msw/browser` を差し替える（例: [examples/mswNode.ts](./examples/mswNode.ts)）
- 以前の `web-catalog/msw`・`web-catalog/addons/msw`（Service Worker を使わない独自の差し替えと Network パネル）は、Storybook に無いので外した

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
- dev サーバーは Bun の仕様で bunfig からしかバンドラーのプラグインを読まないので、`web-catalog dev` は生成した bunfig で自分を起動し直す（手元の bunfig.toml の内容は引き継ぐ）。モックのプラグインもそこに入る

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

- サイドバー（検索は `⌘K` / `Ctrl+K`）
- ツールバー: ズーム・背景とグリッド・アウトライン・ビューポート（回転つき）・globalTypes・全画面・新しいタブで開く・リンクのコピー
- パネル: Controls（型から推測、`table.category` でまとまる、`if` で出し分け）・Actions・Interactions・Accessibility・Code
- 画面のライト / ダークは OS に従う。`.web-catalog/manager.ts` の `addons.setConfig({ theme: create({ … }) })` で配色やロゴを変えられる（Storybook と同じ）
- アドオン: Storybook と同じ `addons.register` / `addons.add` / `useGlobals` などで書ける（[docs/ADDONS.md](docs/ADDONS.md)）。計測（`M`）は組み込み。疑似状態・テーマ切り替え・ストーリー間のリンク・デザインの埋め込みは `addons` に書いて入れる
- 変えた args と globals は URL に残る（そのまま共有できる）
- 埋め込み向けに、Storybook と同じ URL のパラメーターで開いたときの見た目を決められる: `full=1`（全画面）・`nav=0`（サイドバーを隠す）・`panel=0` / `right` / `bottom`・`addonPanel=<パネルの id>`・`shortcuts=false`。保存はされず、アドレスからも消える。それ以外のパラメーター（`?theme=dark` など）は URL に残り、preview の `iframe.html` にも付く
- `addons.setConfig({ layoutCustomisations: { showSidebar(state, defaultValue) { … } } })` でストーリーごとにサイドバー・ツールバー（`showToolbar`）・パネル（`showPanel`）を出し分けられる（Storybook と同じ。`undefined` を返すと利用者の選んだまま）
- ライト / ダークは Storybook と同じく OS の設定（`prefers-color-scheme`）に従う。切り替えボタンは無い

背景とビューポートは Storybook 9 と同じ形で書く（`.web-catalog/preview.ts` やストーリーの `parameters` / `globals`）:

```ts
parameters: {
  backgrounds: {
    options: { dark: { name: 'Dark', value: '#333' }, light: { name: 'Light', value: '#F7F9F2' } },
    grid: { cellSize: 20 }, // disable: true で消す
  },
  viewport: {
    options: { kindle: { name: 'Kindle', styles: { width: '600px', height: '963px' } } }, // 省略時は mobile1 / mobile2 / tablet / desktop
  },
},
// 初期値（preview の initialGlobals）や、ストーリーでの固定（globals）
globals: { backgrounds: { value: 'dark', grid: true }, viewport: { value: 'mobile1', isRotated: false } },
```

キーボード操作は Storybook の既定と同じ（macOS は ⌥ / ⌘、それ以外は Alt / Ctrl）:

| キー            | 操作                                         | キー              | 操作                       |
| --------------- | -------------------------------------------- | ----------------- | -------------------------- |
| `⌥ S`           | サイドバーの開閉                             | `⌥ ↑` / `⌥ ↓`     | 前 / 次のコンポーネント    |
| `⌥ A`           | パネルの開閉                                 | `⌥ ←` / `⌥ →`     | 前 / 次のストーリー        |
| `⌥ D`           | パネルを下 / 右に                            | `⌘ ⇧ ↑` / `⌘ ⇧ ↓` | ツリーを全部閉じる / 開く  |
| `⌥ T`           | ツールバーの表示                             | `⌥ R`             | ストーリーを再マウント     |
| `⌥ F`           | 全画面（`Esc` で戻る）                       | `⌥ ⇧ I`           | キャンバスを新しいタブで   |
| `⌘ K`           | 検索                                         | `⌥ ⇧ L`           | ストーリーのリンクをコピー |
| `1` / `2` / `3` | サイドバー / キャンバス / パネルへフォーカス | `⌥ ⇧ E`           | エディタで開く（dev だけ） |
| `⌘ ,`           | About のページ                               | `⌘ ⇧ ,`           | ショートカットのページ     |
| `F6` / `⇧ F6`   | サイドバー・キャンバス・パネルを順に移る     |                   |                            |

ブランドの横の歯車のメニューから About・Keyboard shortcuts のページ（`?path=/settings/about` / `?path=/settings/shortcuts`）とレイアウトの切り替えを開ける。ショートカットのページでは欄をクリックして新しいキーを押すと変えられる（`Backspace` で既定に戻す、ほかの操作と同じキーは受け付けない。localStorage に残る）。`F6` / `⇧ F6` は Storybook と同じく変えられない。

「エディタで開く」（ツールバーの鉛筆か `⌥ ⇧ E`）は dev サーバーだけで、ストーリーのファイルを `Bun.openInEditor` で開く。エディタは `$VISUAL` / `$EDITOR`、または bunfig.toml の `[debug] editor` で決まる（どれも無ければ PATH の VS Code・Cursor・Sublime Text など）。見つからないときは何もせずに終わらず、設定のしかたを通知で出す。

Interactions タブは Storybook と同じくステップ実行できる。⏮（最初へ）・◀（1 つ戻る）・▶（1 つ進む）・⏭（最後まで）、行のクリックでそこまで巻き戻す。戻るときはストーリーをマウントし直し、手前までの操作を流し直してから止まる。`step()` と `type` / `waitFor` / `sleep` が 1 つの操作として並ぶ（`step` の中の操作は字下げされる）。

## 開発

入口はすべて `mise run <タスク>`（`mise tasks` で一覧）。クローン直後は `mise install` の 1 回でツールと依存が揃う。

```sh
mise run dev          # 例（React）のカタログ。dev:preact / dev:vue / dev:svelte / dev:lit / dev:hono / dev:vanilla / dev:tailwind もある
mise run check        # CI と同じ検査をまとめて回す
mise run test:visual  # 例の見た目を手元の基準画像と比べる（変える前に test:visual:update）
mise run fmt          # 整形と自動修正
```

検査の中身: 整形（`bun fmt`・tombi・shfmt）、lint（`bun lint --type-aware`・Stylelint・tombi・shellcheck・zizmor）、型（`bun check`）、依存（syncpack・`bun dedupe`・knip）、テスト（`bun test --isolate --coverage`。`src/` のファイルごとに行・関数とも 90% 以上。画面側のコードも happy-dom の上で数え、どの試験からも読まれていないファイルは落とす）、鍵（gitleaks）、脆弱性（osv-scanner）。lefthook の pre-commit / pre-push でも速いものだけ回る（`lefthook.yml`）。

計画と設計の判断は [docs/PLAN.md](docs/PLAN.md)。
