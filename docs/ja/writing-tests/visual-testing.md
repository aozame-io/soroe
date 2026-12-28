# ビジュアルテスト

ビジュアルテストは、レイアウトの崩れ、間違った色、消えたアイコンなど、機能のテストでは見つからない見た目の変化に
気づくためのものです。`soroe test --visual` は、play 関数とアクセシビリティ検査の後に、すべてのストーリーのスクリーンショットを撮り、
承認済みの基準画像とピクセル単位で比べます。すべて自分のマシンか自分の CI で動き、外部サービスも追加の依存パッケージも要りません
（PNG の読み書きと画像の比較は組み込み済みです）。

```sh
bunx soroe test --visual   # compare; a missing baseline is created locally and fails on CI
bunx soroe test -u         # accept the current look: rewrite the baselines, then commit them
```

ストーリーはブラウザーの複数のページで同時に実行します。ページの数は、Storybook の test-runner と同じく CPU 数 − 1（CPU が 2 つなら 2）で、
`--maxWorkers <n>` で変えられます。

## 基準画像 {#baselines}

基準画像は `__visual__/<platform>/<story id>.png` に置かれます。フォントとアンチエイリアスは OS によって違うので、プラット
フォームごとにフォルダが分かれます。CI と同じ OS で作った基準画像をコミットしてください。フォルダは `soroe.config.ts` の
`visual.dir` で変えられ、1 回の実行だけ別の場所を使うには `--snapshots <dir>` を指定します。

基準画像がまだ無いストーリーの扱いは、`--missing` で `write`（作る）、`fail`、`skip` から選びます。既定は、CI（環境変数 `CI` がある
とき）では `fail`、それ以外では `write` です。

どのストーリーからも作られなくなった基準画像（名前を変えたストーリー、削除したモード）は、すべてのストーリーを実行したときに
`obsolete` として一覧に出ます。`-u` で削除します。

## 結果を読む {#reading-the-results}

違いがあると、`catalog-visual-report/index.html` に、基準画像、新しいスクリーンショット、差分が並びます。機械で読める
`report.json` も一緒に出ます。差分では、変わったピクセルが赤、無視したアンチエイリアスのピクセルが黄、無視した領域が青です。
変わった範囲が小さいときは、その範囲を拡大した画像も並びます。「Slide between baseline and actual」を開くと 2 枚の画像が重なり、
境目をドラッグして見比べられます。GitHub Actions では、違いの表がジョブのサマリーにも出ます。フォルダは `--report` か `visual.reportDir` で変えられます。

## 撮影する範囲 {#what-is-captured}

- ストーリーの内容と、その周り 16 ピクセルを撮ります。`layout: 'fullscreen'` のストーリーはビューポート全体を撮ります。中央に
  置いた小さなボタンが、広い余白に埋もれることはありません。`cropToViewport: true` にすると、ビューポートをそのまま撮ります。
- ダイアログやメニューのように、ストーリーが自分の要素の外（`<body>`）に出すもの（ポータル）も撮ります。
- 撮影の前に、アニメーションとトランジションを終わらせ、テキストカーソルを隠し、フォントと画像の読み込みを待ちます。
- 見えている要素に `aria-busy="true"` が付いている間はストーリーがまだ読み込み中なので、最大 1 秒まで待ってから撮ります。読み込み中の
  表示をわざと見せるストーリーも、基準画像ができたあとは待ちません。もっと時間のかかるデータには `delay` を設定します。
- 基準画像とバイト単位で同じなら、その場で合格です。違えば、続けて 2 枚が同じになるまで撮り直すので、遅れて届いたリクエストや
  JavaScript のアニメーションで結果が変わることはありません。いつまでも変化が止まらないページは、その旨の説明付きで失敗します。
- アンチエイリアスのピクセル（文字や図形のなめらかな縁。サブピクセル単位の変化でも変わる）は、違いとして数えません。
  `diffIncludeAntiAliasing: true` にすると数えます。
- ブラウザーの色の混ぜ方は毎回まったく同じではないので、色のわずかな違い（`threshold`、0.1）は許します。ただし、ブランド色が
  少しずれたボタンのように、わずかな変化が 100 ピクセル以上の面に広がっていれば、違いとして数えます。`threshold` を自分で指定すると、
  この 2 つ目の検査は行いません。

## ストーリーごとの設定 {#settings-per-story}

（ストーリー・meta・プレビューの）`parameters.visual` で、撮影を調整します。`soroe.config.ts` の `visual` オプションは同じキーで
プロジェクト全体の既定値を決めます。

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Button' },
  parameters: {
    visual: {
      // One screenshot per viewport (default 1024×768)
      viewports: [375, { width: 1280, height: 800 }],
      // Let colors differ this much, 0 to 1 (faint changes of whole areas pass too)
      threshold: 0.2,
      // Allow this many differing pixels (maxDiffPixelRatio for a share)
      maxDiffPixels: 10,
    },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { primary: true } };

export const WithClock: Story = {
  args: { label: new Date().toLocaleTimeString() },
  // Paint over parts that change on every run, and wait a little longer
  parameters: { visual: { mask: ['button'], delay: 200 } },
};

// Not captured (the "!visual" tag does the same)
export const Animated: Story = { parameters: { visual: { disable: true } } };
```

| キー                      | 意味                                                                                              |
| ------------------------- | ------------------------------------------------------------------------------------------------- |
| `modes`                   | モードごとに、その globals で 1 枚ずつ撮る（[モード](#modes)）                                    |
| `viewports`               | ビューポートごとに 1 枚ずつ撮る。指定できるのは、幅、`{ width, height }`、`'375x667'`             |
| `threshold`               | ピクセルごとの色の許容差。0（完全一致）から 1。既定 `0.1`（広い面の変化にはより厳しい）           |
| `maxDiffPixels`           | 違うピクセルがいくつまでなら合格とするか                                                          |
| `maxDiffPixelRatio`       | 違うピクセルの割合がどこまでなら合格とするか。0 から 1                                            |
| `diffIncludeAntiAliasing` | アンチエイリアスのピクセルも違いとして数える。既定 `false`                                        |
| `mask`                    | 撮影の前に塗りつぶす CSS セレクター                                                               |
| `ignoreSelectors`         | 比較から領域を外す CSS セレクター（画像には写る）                                                 |
| `delay`                   | 撮影の前に追加で待つミリ秒                                                                        |
| `cropToViewport`          | ストーリーの内容ではなく、ビューポートを撮る                                                      |
| `prefersColorScheme`      | `prefers-color-scheme` をエミュレートする: `'light'`（既定）か `'dark'`。モードごとにも指定できる |
| `prefersReducedMotion`    | `prefers-reduced-motion` をエミュレートする: `'reduce'` か `'no-preference'`                      |
| `forcedColors`            | `forced-colors` をエミュレートする: `'active'` か `'none'`                                        |
| `media`                   | CSS のメディアタイプをエミュレートする: `'print'` か `'screen'`                                   |
| `disable`                 | `true` で撮影を飛ばす（描画、play、アクセシビリティ検査は行う）                                   |

`prefersColorScheme`、`prefersReducedMotion`、`forcedColors`、`media` は、ストーリーの描画後、撮影の前に適用します。CSS には反映されますが、描画中に
`matchMedia` を読んだコードには反映されません。[モード](#modes)では描画の前に適用するので、どちらにも反映されます。

撮影と撮影の間でビューポートが変わっても、ストーリーの中の JavaScript が測ったレイアウトは計算し直されません。CSS のメディアクエリは
反映されます。

## モード {#modes}

モードはストーリーを描画する [globals](../essentials/toolbars-and-globals.md) の組（テーマ、ロケール、ビューポート）です。モード
ごとに専用のスクリーンショット `<story id>.<mode>.png` ができ、そのたびにストーリーを（ローダーと play 関数も含めて）描画し
直します。プレビューや meta に書いたモードは継承され、名前でマージされるので、ストーリーで `disable: true` として 1 つだけ外せます。

```tsx file=src/components/Button.stories.tsx project=modes
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Button' },
  parameters: {
    visual: {
      modes: {
        light: { theme: 'light' },
        dark: { theme: 'dark' },
        // viewport: a key of parameters.viewport.options, '375x667', a width or { width, height }
        'dark mobile': { theme: 'dark', viewport: 'mobile1' },
      },
    },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { primary: true } };

// Only the light and dark screenshots for this one
export const Secondary: Story = {
  parameters: { visual: { modes: { 'dark mobile': { disable: true } } } },
};
```

モードの `prefersColorScheme: 'dark'` は globals ではありません。ブラウザー自体がダークの配色を返すので、システムの設定に従う
コンポーネント（メディアクエリの `prefers-color-scheme` や `matchMedia`）を確かめられます。

モードはスクリーンショットを撮らないときも使います。`soroe test` は play 関数と
[アクセシビリティの検査](./accessibility-testing.md#dark-mode-themes-and-languages)をモードごとに実行します。

ストーリーにモードがあると、`viewports` は使われません。代わりに、モードに `viewport` を書いてください。ツールバーと同じく、
ストーリー自身の `globals` はモードのものより優先されます。

## データを固定する: `isVisualTest()` {#stable-data-isvisualtest}

`isVisualTest()` は、`soroe test --visual` がストーリーを描画している間 `true` になります。実行のたびに変わるデータを置き換えるのに
使います。

```ts file=src/clock.ts
import { isVisualTest } from '@soroe/soroe';

export const now = (): Date => (isVisualTest() ? new Date('2026-01-01T09:00:00Z') : new Date());
```

## Chromatic から移る {#coming-from-chromatic}

Chromatic 向けに書いたストーリーはそのまま使えます。`parameters.chromatic` も、`parameters.visual` より低い優先度で読みます。
`modes`、`delay`、`diffThreshold`（`threshold` と同じ）、`diffIncludeAntiAliasing`、`disableSnapshot`（`disable` と同じ）、
`ignoreSelectors`、`cropToViewport`、`prefersReducedMotion`、`forcedColors`、`media`、`viewports` は同じ意味です。`isChromatic()` は
`isVisualTest()` に、TurboSnap は [`--changed`](./in-ci.md#only-what-changed) に置き換えます。Soroe に対応するものが無いのは、
ホスティングされたレビューと承認の UI と、Chrome 以外のブラウザーです。Soroe では、基準画像をコミットすることが承認になります。

## ベースブランチと比べる {#comparing-against-the-base-branch-instead}

コミットした基準画像は、見た目を意図して変えるたびに更新が必要です。代わりに、同じマシンで各プルリクエストをベースブランチと
比べる方法もあります。ベースを 2 つ目の worktree にチェックアウトし、`test -u --snapshots <tmp>` で撮影してから、プルリクエスト側で
`test --visual --snapshots <tmp> --missing skip` を実行します。どちらのスクリーンショットも同じ OS とフォントで撮るので、実際の
変化だけが出ます。意図した変化も不具合と同じように見えるので、ジョブを失敗させるのではなく、違いを報告するだけにしてください。

同じことは手元のマシンでもできます。まだコミットしていない変更で見た目がどう変わったかを確かめられます。前もって撮っておくものは無く、
何もコミットしません。手順は次のとおりです。

```sh
git worktree add --detach /tmp/base HEAD
ln -s "$PWD/node_modules" /tmp/base/node_modules
(cd /tmp/base && bunx soroe test -u --snapshots /tmp/base-shots)
bunx soroe test --visual --snapshots /tmp/base-shots
git worktree remove --force /tmp/base
```

2 回目の実行は見た目が変わったストーリーを `changed`、最後のコミットに無いストーリーを `new` と表示します。画像は
[レポート](#reading-the-results)にあります。リポジトリのルートで実行してください。カタログがサブフォルダにあるときは、`/tmp/base` の
同じサブフォルダに `cd` し、そのフォルダの `node_modules` もリンクしてください。ブランチを比べるときは、`HEAD` の代わりにそのベース
（`origin/main`）を書いてください。

## どのマシンでも同じ画像にする {#same-pixels-on-every-machine}

OS や入っているフォントが違うと、スクリーンショットは少しずつ変わります。どのマシンでも一致する基準画像にするには、同じコンテナで作り、
同じコンテナで確かめます。たとえば、Chromium とフォントが入った公式の Playwright イメージを使います。

```sh
docker run --rm -v "$PWD":/work -w /work mcr.microsoft.com/playwright:v1.66.1-noble \
  sh -c 'npx soroe test --visual --browser "$(ls -d /ms-playwright/chromium-*/chrome-linux*/chrome | head -1)"'
```

<!-- translated from: f00b683cf9c1 -->
