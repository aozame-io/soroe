# 新着情報

このドキュメントは現在のソースを説明しているので、npm のバージョンより進んでいることがあります。ページの中で
「0.0.2 より後に追加」「0.0.3 より後に追加」と書いてある節と、「0.1.0-alpha.1 より後に追加」から
「0.1.0-alpha.5 より後に追加」までの節の機能は、すべて 0.0.4 に入っています。普通に入れると 0.0.4 になります。

```sh
bun add -d @soroe/soroe
```

使っているバージョンと、npm にあるバージョンは次のコマンドで確かめられます。

```sh
bunx soroe --version
npm view @soroe/soroe dist-tags
```

リリース済みのバージョンのドキュメントはそのタグで読めます（[0.0.4 のドキュメント](https://github.com/aozame-io/soroe/tree/v0.0.4/docs)）。
各リリースの内容は [GitHub Releases](https://github.com/aozame-io/soroe/releases) にあります。

## 0.0.4 {#004}

プレリリースの [0.1.0-alpha.4](#010-alpha4)、[0.1.0-alpha.5](#010-alpha5)、[0.1.0-alpha.6](#010-alpha6) で増えたもの
（下の一覧）が、すべて既定のバージョンに入りました。[Soroe UI](./ui/index.md) と[アイコン](./ui/icons.md)も入っているので、
`@soroe/ui` と `@soroe/icons` は `@alpha` を付けずに入れられます。

0.0.3 を使っている場合は更新してください。0.0.3 の dev サーバーはどのホスト名にも応答し、ほかの Web サイトのページが
`index.json` とマニフェストを読めます。変わった点は [0.1.0-alpha.6](#010-alpha6) の「次の動作が変わりました」にあります。

0.1.0-alpha.6 から次のものが増えました。

- [`soroe test --shard 2/4`](./writing-tests/in-ci.md#several-machines) で、ストーリーを複数の CI マシンに分けて試せます
- [`core.crossOriginIsolated`](./api/main-config.md) を付けると、dev サーバーが COOP と COEP のヘッダーを送ります。
  `SharedArrayBuffer` を使うストーリー向けです

次の動作が変わりました。

- デザインシステムのような[パッケージのコンポーネントの docgen を、ビルドが残します](./writing-tests/in-ci.md#speed)。
  そうしたコンポーネントの多いカタログでは、2 回目からのビルドが 3 割ほど短くなります
- コントロールタブの数字がコントロールのある行の数になりました。Storybook と同じです

次の不具合を直しました。

- play 関数を取り消してもすぐに止まらず、play 関数が押したキーがカタログのショートカットとして働いていた
- ブラウザーの戻る・進むで、args が別のストーリーに移っていた
- range のコントロールが小数の初期値を正しい位置に出さなかった
- `refs` のカタログが応答しないと、自分のストーリーもなかなか出なかった
- `soroe init` の見本が Vue・Svelte・Astro・Lit・Preact・hono では描けなかった。必要なプラグインとプリセットも設定に書きます

[Baseline の確認](./writing-tests/baseline.md)、[画面遷移図](./writing-docs/screen-flows.md)、
[画面を組み立てる](./writing-stories/compose-screens.md)の 3 つのアドオンは、ソースにはありますが、まだ npm にはありません。

## 0.1.0-alpha.6 {#010-alpha6}

0.1.0-alpha.5 から次のものが増えました。

- [Vite を使うプロジェクト](./configure/vite.md)に対応しました。`soroe dev`・`build`・`test` が、プロジェクトの `vite.config.*` から
  エイリアス、`define`、`.env` ファイル、CSS の設定、プラグインを読みます。`viteFinal` は Storybook と同じように使えます
- フレームワークモードの [React Router](./get-started/frameworks/react-router.md) と、
  [TanStack Router・TanStack Start](./get-started/frameworks/tanstack-react.md)。ルートのモジュールがストーリーで動き、
  ストーリーごとにルーターが付きます
- [Node で動く Vitest](./configure/vite.md#vitest)。`@soroe/soroe/vitest` が、普通の `npx vitest` で使えます
- [コンポーネントを並べて見る](./get-started/browse-stories.md#see-components-side-by-side)ページ。全部のコンポーネントを実際に描画して並べ、
  ツールバーのテーマ、言語、背景、ビューポートに合わせて表示します
- [書き込み](./addons/bundled/draw.md)。画面を共有するレビューで、ストーリーやドキュメントページをポインターで指したり、
  ペン、図形、文字で書き込んだりできます。消しゴムと、元に戻す・やり直すもあります
- [ピン留めメモ](./addons/bundled/pin-notes.md)。要素を指して直したいことを書き、Markdown でコピーして、プルリクエストや
  AI エージェントに渡せます
- [デザインをストーリーに重ねる](./addons/bundled/design.md#laying-the-design-over-the-story)。画像や Figma のフレームを、
  透かすか差分にして、コンポーネントに重ねられます
- 表示環境メニューの[大きな文字とブラウザーのズーム](./addons/bundled/devtools.md#text-size-and-browser-zoom)。
  ブラウザーやスマートフォンで選べる段階で再現します
- `soroe test` が、ダークや別の言語などの[モードごと](./writing-tests/accessibility-testing.md#dark-mode-themes-and-languages)に、
  play 関数とアクセシビリティ検査を実行します
- `soroe test` が、play 関数の無いストーリーも[捕まえていないエラー](./writing-tests/interaction-testing.md#unhandled-errors)で
  不合格にします
- [ビジュアルテスト](./writing-tests/visual-testing.md#what-is-captured)が見えている要素の `aria-busy="true"` が消えるまで撮るのを待ちます。
  広い面の淡い色の変化も見つけます
- [複数の言語のドキュメントページ](./writing-docs/autodocs.md#in-more-than-one-language)。説明、タイトル、MDX のページが
  ツールバーの言語に合わせて変わります
- AI エージェント向けに、[ビルドしたカタログが MCP サーバーになり](./ai/mcp.md#a-built-catalog)、`docs show` にサブコンポーネントが出ます。
  [テストの結果](./ai/tools.md#testing-stories)には失敗したファイルと行、ストーリーのコンソール出力が付きます
- Soroe UI に、[アプリを囲むページ](./ui/components/layout.md#the-page-around-an-app)、
  [どこからでも出せるトースト](./ui/components/feedback.md#a-message-that-goes-away)、
  [自分のルーターを通るリンク](./ui/components/navigation.md)、`busy` のボタン、フォームの全部のコントロールの `name` が増えました
- アドオンが [`loadStory()` と `createElement()`](./addons/addons-api.md) で、ストーリーの中に別のストーリーを描けます
- サイドバーの検索に、入力を消すボタンが付きました
- [`soroe test --changed`](./writing-tests/in-ci.md#only-what-changed) で、変更に関わるストーリーだけをテストできます
- [ビジュアルテストのレポート](./writing-tests/visual-testing.md#reading-the-results)が、小さな変化を拡大して見せます。
  ベースラインと新しい画像を重ねて見比べるスライダーもあります
- パッケージが[型の宣言](./writing-stories/typescript.md#type-checking)を配るようになり、`tsconfig.json` に Soroe のための設定が要らなくなりました
- [コントロール](./essentials/controls.md)が Storybook 11.1 に近づきました。`control: 'file'`、値の無い arg の「Set boolean」などのボタン、
  時刻も選べる日付、`table.subcategory` と `table.readonly` が使えます
- [Doc Blocks](./writing-docs/doc-blocks.md) に、`<Canvas withToolbar>` と `<Source>` のオプションが増えました
- [Vue](./get-started/frameworks/vue.md) で、Pinia などのプラグインを入れる `setup()` と、arg から渡す名前付きスロットが使えます。
  引数の表には `defineModel`、スロット、`defineExpose` も出ます

次の動作が変わりました。

- dev サーバーが応答するのは、`localhost`、アドレス、`--host` で渡した名前だけです。ほかの名前には 403 を返すので、
  リバースプロキシの名前は [`core.allowedHosts`](./api/main-config.md#security) に書きます。`index.json` とマニフェストは
  ほかの Web サイトのページからは読めません
- 出力先のフォルダがプロジェクトを含むときや、ストーリーファイルが入っているとき（`-o .` や `-o src`）、`soroe build` は止まります
- `soroe test` が、[ストーリーの間でページを元に戻します](./writing-tests/interaction-testing.md#the-page-between-stories)。
  前のストーリーが `<body>`、ストレージ、スクロール位置に残したものは、次のストーリーに届きません
- `soroe test <文字>` は、当てはまるストーリーが無いと 1 で終わります。`soroe index` も、読めないストーリーファイルがあると 1 で終わります
- タグ、条件つきの args（`if`）、loader の順、`mapping` の扱いが、Storybook により近くなりました
- 自動のドキュメントページで、最初のストーリーの上の「Primary」見出しが無くなりました。Storybook と同じです

次の不具合を直しました。

- ビルドしたカタログで、引数の表とコードパネルに、コンポーネントの本当の名前が出なかった
- コントロールパネルが狭いと、引数の名前が途中で折り返していた
- プレビューを `definePreview({ tags: ['autodocs'] })` と書くと、コンポーネントのドキュメントページができなかった
- `soroe test --maxWorkers` に数値でない値を渡すと、ストーリーを 1 つも実行せずに成功していた。渡せるのは数値か、`50%` のような割合です
- `ライト` や `ダーク` のような名前のビジュアルテストのモードが、1 つのベースラインのファイルを共有していた。これらのモードのベースラインは、新しいファイル名になります
- ストーリーファイルのコメント、文字列、JSX の文字を、コードとして読んでいた（コメントの中の `export const` など）

## 0.1.0-alpha.5 {#010-alpha5}

0.1.0-alpha.4 から次のものが増えました。

- [プルリクエストで変わったストーリーを並べたページ](./sharing/compare.md#the-stories-that-changed)。`soroe build --review <ref>` で、
  ビルドしたカタログに付きます
- ビューポートで端末を選んでいる間は、サイズが変わりません。[変えたいとき](./essentials/viewport.md#any-size)は**自由なサイズ**を選びます
- [見ている人の言語でコンポーネントを表示する](./configure/features-and-behavior.md#language)。初めて開いたときの言語を、
  `componentLocale: 'browser'` で合わせます
- 横にスクロールしない[ツールバー](./get-started/browse-stories.md#toolbar)。入りきらないツールは 1 つのボタンの中に入り、
  ライトとダークは 1 回押すだけで切り替わります。ドキュメントのページにも、ストーリーと同じツールバーが出ます
- アドオンが `experimental_manifests` で、[ビルドに自分のデータを足せます](./addons/writing-presets.md#adding-manifests)。
  `stories` では、[自分のストーリーファイル](./addons/writing-presets.md)を足せます
- アドオンが `storyFrame()` と `walkPlay()` で、[ストーリーを別の枠に表示し](./addons/addons-api.md)、好きなインタラクションで止められます
- 何千ものストーリーが出る検索や、全部開いたサイドバーも、待たずに表示されます
- Soroe UI の [`Tree`](./ui/components/data.md) で、行の中身を自分で描けて、何千もの項目も出せます
- ストーリーが途中で描き直されても（`useArgs` で自分の args を変えたときなど）、`soroe test` は [play 関数](./writing-stories/play-function.md)を
  最後まで実行します。以前は残りが飛ばされて、合格になっていました
- [ビジュアルテスト](./writing-tests/visual-testing.md#what-is-captured)が、`<body>` に出るダイアログ・メニュー・トーストも撮ります
- [ドキュメントページ](./writing-docs/autodocs.md)が、カタログ UI のライト / ダークに合わせて変わります。UI に合わせるストーリーの後ろの
  ページも同じです。ダークのとき、読み込み中に白く光ることもなくなりました
- 背景ツールの灰色の名前が「明るい灰色」「濃い灰色」になり、[ダークモード](./addons/bundled/dark-mode.md)と見分けやすくなりました
- [Soroe UI の見た目を自分のものにする](./ui/theming.md#your-own-colors)。色・角の丸み・大きさ・書体を `UiProvider` の `tokens` で渡し、
  [部品 1 つだけ](./ui/theming.md#change-one-component)なら `size` と `accent` で変えます
- [インタラクションを自動で動かさない設定](./writing-tests/interaction-testing.md#choose-when-interactions-run)。
  インタラクションパネルのスイッチで切り替えます
- ストーリーの切り替えが速くなり、CPU コアが 2 つのマシンでは `soroe test` にかかる時間も短くなりました

次の不具合を直しました。

- 日本語のタイトルを付けたコンポーネントで、props とストーリーが[マニフェスト](./ai/manifests.md)と [MCP サーバー](./ai/mcp.md)から抜けていた
- 型引数に既定値がある props が、[props の表](./writing-docs/autodocs.md)に出なかった
- カタログを読み込み直すと、[MSW](./writing-stories/mocking-data-and-modules/mocking-network-requests.md) のモックが使われず、本物の通信が起きることがあった
- [テーマ](./essentials/themes.md)のメニューがドキュメントのページに無かった
- [擬似クラス](./addons/bundled/pseudo-states.md)のメニューが、1 つ選ぶたびに閉じていた

## 0.1.0-alpha.4 {#010-alpha4}

0.0.3 から次のものが増えました。

- [ドキュメントと説明の中の検索](./get-started/browse-stories.md#search-in-docs-and-descriptions)。サイドバーの検索で、MDX や
  Markdown の文章、コンポーネント、プロパティ、タグも見つかり、クリックするとその場所が開きます
- [Soroe UI](./ui/index.md)。Soroe 自身の画面を作っている部品を、React、Preact、hono/jsx のアプリで使えます。
  パッケージは `@soroe/ui` です
- 同じ 3 つのフレームワークで使える[アイコン](./ui/icons.md)。1 つずつ部品になっています。パッケージは `@soroe/icons` です
- [ストーリーを変更の前後で見比べる](./sharing/compare.md)機能。スライダー、並べる、差分の 3 つの見方があります
- [好きなビューポートのサイズ](./essentials/viewport.md#any-size): プレビューの端をドラッグするか、幅と高さを数値で入れる。
  縦横比も固定できる
- ビューポートのメニューに、スマートフォンからモニターまでの[実在の端末](./essentials/viewport.md#device-lists)
- [端末の枠](./essentials/viewport.md#device-frame): ストーリーをスマートフォン、タブレット、ノートパソコン、モニターにはめて見る
- [端末の角度](./essentials/viewport.md#angle): 枠を付けた端末を、ドラッグで好きな角度に変えて見る
- Measure の[ルーラー](./essentials/measure-and-outline.md#rulers)。ドラッグでの計測、2 つの要素の間の距離、ガイド線
- [カラーピッカー](./essentials/color-picker.md)。同じ色の CSS 変数とコントラストも出ます
- [スマートフォンとタブレット](./get-started/browse-stories.md#phones-and-tablets)で使いやすくなりました。画面の下のバーから
  サイドバーとアドオンパネルを開けて、タッチ画面ではボタンが大きくなります
- カタログの操作がすべて[キーボード](./get-started/browse-stories.md)だけでできます。サイドバーの矢印キーから、
  [ハイライトした要素](./essentials/highlight.md)のメニューまで
- MDX の[ほかのページへのリンク](./writing-docs/mdx.md#links-to-other-pages)。`?path=/docs/…` の形で書きます
- カタログの UI の新しい書体と、[好きなフォントへの変え方](./configure/theming.md#fonts)
- [`soroe build --check`](./api/cli.md#check-the-build)。ファイルを書き出さずに、カタログをビルドできるかだけを確かめます
- 設定ページで、[コンポーネントの言語とライト / ダーク](./configure/features-and-behavior.md#theme)を、カタログの UI とは別に選べます
- カタログの表示とビルドが速くなり、ストーリーが数千あっても検索が軽くなりました

次の不具合を直しました。

- 終わらないストーリーがあっても、`soroe test` が残りのストーリーを最後まで実行する

## 0.0.3 {#003}

プレリリースの [0.1.0-alpha.1](#010-alpha1)、[0.1.0-alpha.2](#010-alpha2)、[0.1.0-alpha.3](#010-alpha3) で増えたもの
（下の一覧）が、すべて既定のバージョンに入りました。

0.1.0-alpha.3 から次の不具合を直しました。

- `tsconfig.json` の `jsx` が `react` のプロジェクトや、`jsxFactory` を使うプロジェクトでも、ストーリーが描画される

## 0.1.0-alpha.3 {#010-alpha3}

0.1.0-alpha.2 から次のように変わりました。

### カタログの画面 {#the-catalogs-ui}

- 文字とアイコンが大きくなり、サイドバーが広くなった
- 背景やビューポートなど、ツールバーの一覧が 1 つずつのボタンになり、キーボードでも操作できる
- 狭いウィンドウでは、[サイドバーが閉じた状態で始まる](./get-started/browse-stories.md#sidebar)。開くボタンはいつも表示される
- 大きなカタログで、サイドバーの開閉と選択が速くなった。キーボードのフォーカスも外れない
- [グループの無いタイトル](./configure/sidebar-and-urls.md#roots)が、サイドバーの先頭に並ぶ
- 検索の対象がタイトルとストーリー名だけになり、タグには当たらない。`Forms/Button` と書いたままでも見つかる

### 直したもの {#fixed}

- [URL の args](./writing-stories/args.md#args-in-the-url) の型が変わらない。globals も、リンクに書いていない値がそのまま残る
- 消した args が、再マウントやファイルの保存で戻らない
- ロケールのメニューと [`parameters.pseudo`](./addons/bundled/pseudo-states.md) が、ドキュメントページでも効く
- `export const 通常` のように、export 名が ASCII でないストーリーの `name`、`tags`、`play` が効く
- index ファイル経由で import したコンポーネントの説明が、args の表に出る

## 0.1.0-alpha.2 {#010-alpha2}

0.1.0-alpha.1 から次のものが増えました。

- サイドバーの[テストウィジェット](./writing-tests/index.md#the-testing-widget)。すべてのストーリーのテストも 1 つの行だけのテストも
  実行でき、ウォッチモードとカバレッジにも対応する
- 開発サーバーの実行中に足したストーリーファイルを、再起動せずに開ける
- [Less と Stylus](./configure/styling-and-css.md#less-and-stylus)
- [Vue と Svelte のコンポーネント](./configure/styling-and-css.md#styles-in-vue-and-svelte-components)の
  `<style lang="scss">` など、ほかのスタイル言語
- 開発サーバーで、ストーリーのコンポーネントの中にあるコンポーネントと、Svelte のコンポーネントの `<style>` の編集がすぐに反映される
- Nuxt: [プロジェクト自身の `nuxt.config`](./get-started/frameworks/nuxt.md#your-projects-nuxt)。モジュール、レイヤー、自動インポートも使える
- [DevTools アドオン](./addons/bundled/devtools.md): ポインターを重ねた要素のスタイルとコントラスト、ダークモード、
  動きを減らす設定、印刷用のスタイル、アニメーションの減速、コンソールパネル
- [ドキュメントページのコントロール](./writing-docs/autodocs.md#args-table): 説明を読みながら、その場で最初のストーリーの args を
  変えられる。MDX の `<Controls>` ブロックでも使える
- アクセシビリティパネルの、[合格と要確認の一覧](./writing-tests/accessibility-testing.md#seeing-the-problem)
- ビューポートツールの[端末の一覧](./essentials/viewport.md#device-lists)
- 単体テストで使う [`Story.run()`](./api/portable-stories.md#running-a-story)。ローダーと、完全な play のコンテキストに対応する
- [非公開のカタログ](./sharing/composition.md#private-catalogs)。サイドバーにサインインのボタンが付く
- `storybook-addon-rtl` にあたる [RTL アドオン](./addons/bundled/rtl.md)

## 0.1.0-alpha.1 {#010-alpha1}

0.0.2 から次のものが増えました。

### カタログ {#in-the-catalog}

- [コントロールパネルの値を保存する](./essentials/controls.md#saving-changes-to-the-story-file): ストーリーファイルに書き込むか、
  新しいストーリーを作る
- git の差分から[変更したストーリーに付く印](./get-started/browse-stories.md#sidebar)と、
  [サイドバーの行のメニュー](./get-started/browse-stories.md#the-row-menu)
- パネルを右側へ移す・隠す、[アドオンパネルのボタン](./get-started/browse-stories.md#addon-panel)
- [`docs.story`](./writing-docs/autodocs.md#customizing-the-page) で、ドキュメントページのストーリーを専用の iframe に表示する。
  [`docs.codePanel`](./writing-docs/code-panel.md#hiding-the-tab) で、コードタブを隠す
- [日本語と簡体字中国語](./configure/features-and-behavior.md#language)の UI
- `storySort` が、Storybook 11 と[同じ規則](./configure/sidebar-and-urls.md)でサイドバーを並べる

### フレームワークとスタイル {#frameworks-and-styles}

- [Svelte で書いたストーリー](./get-started/frameworks/svelte.md#writing-stories-in-svelte)（`*.stories.svelte`）
- [Svelte のコンポーネントとカスタム要素](./writing-docs/autodocs.md#docgen)の args の表と、要素の
  [スロット・part・CSS プロパティを指す arg 名](./get-started/frameworks/lit.md#args)
- [Sass](./configure/styling-and-css.md#sass) と [PostCSS](./configure/styling-and-css.md#postcss)
- Next.js: [`next.config`](./get-started/frameworks/nextjs.md#nextconfig)、Styled JSX、ビルド時に取得する
  [Google Fonts](./get-started/frameworks/nextjs.md#fonts)
- SvelteKit 3 の `$app/env`、`$app/manifest`、`static/` のファイル（[SvelteKit](./get-started/frameworks/sveltekit.md)）
- React の [Strict モード](./get-started/frameworks/react.md#strict-mode)

### テスト {#testing}

- [テーマ・ロケール・ビューポートごとに Vitest を実行する](./writing-tests/integrations/vitest.md#once-per-theme-locale-or-viewport)
- [処理されなかったエラー](./writing-tests/interaction-testing.md#unhandled-errors)でストーリーが失敗する

### AI エージェント {#ai-agents}

- [`soroe tools`](./ai/tools.md)、[エージェントスキル](./ai/skills.md)、[MCP サーバー](./ai/mcp.md)

### 設定とアドオン {#configuration-and-addons}

- [`--config-dir`](./api/cli.md#a-config-folder) と [`--preview-only`](./api/cli.md#preview-only)
- [ストーリーインデクサー](./api/main-config.md#story-indexers)と、[`security`](./api/main-config.md#security) オプション
- [依存パッケージのカタログ](./sharing/composition.md#catalogs-of-your-dependencies)を自動で合成する
- 同梱の [MSW アドオン](./writing-stories/mocking-data-and-modules/mocking-network-requests.md)。0.0.2 では、
  [そのドキュメント](https://github.com/aozame-io/soroe/blob/v0.0.2/docs/writing-stories/mocking-data-and-modules/mocking-network-requests.md)の
  とおりに `msw-storybook-addon` を入れてください
- タグバッジの[ツールチップと MDX ブロック](./addons/bundled/tag-badges.md#tooltips)
- [開発サーバーで動くアドオンのコード](./addons/writing-presets.md#running-in-the-dev-server)

<!-- translated from: 9c3e4e3a6fab -->
