# 新着情報

このドキュメントは現在のソースを説明しているので、npm のバージョンより進んでいることがあります。
「0.1.1 より後に追加」のように、0.2.0 より前のバージョンの名前で書いてある機能は、すべて 0.2.0 に入っています。
普通に入れると 0.2.0 になります。

```sh
bun add -d @soroe/soroe
```

使っているバージョンと、npm にあるバージョンは次のコマンドで確かめられます。

```sh
bunx soroe --version
bun info @soroe/soroe dist-tags
```

リリース済みのバージョンのドキュメントはそのタグで読めます（[0.2.0 のドキュメント](https://github.com/aozame-io/soroe/tree/v0.2.0/docs)）。
各リリースの内容は [GitHub Releases](https://github.com/aozame-io/soroe/releases) にあります。

## 0.2.0 {#020}

0.1.1 から更新するときは、先に次の 3 つを確かめてください。プロジェクトの書き直しが要ることがあります。

- **`@soroe/soroe` から直接テスト用のヘルパーをインポートしているストーリーは、書き直しが必要です。** この古いヘルパーはなくなりました。代わりに、
  次のものを [`@soroe/soroe/test`](./writing-tests/interaction-testing.md) からインポートしてください。

  | これまで        | これから                                                           |
  | --------------- | ------------------------------------------------------------------ |
  | `fn`、`waitFor` | 同じ名前                                                           |
  | `mocked`        | 同じ名前。モックではない関数を渡しても、エラーを投げなくなりました |
  | `isMock`        | `isMockFunction`                                                   |
  | `find`          | `within(canvasElement).getByRole()` などのクエリ                   |
  | `type`          | `userEvent.type()`                                                 |
  | `assert`        | `expect`                                                           |
  | `sleep`         | `waitFor`（必要な間だけ待ちます）                                  |

- **カタログにストーリーが 1 つも無いと、`soroe test` は失敗し、コード 1 で終了するようになりました。** これまでは、
  [`stories`](./writing-stories/index.md) の書き間違いが原因でも成功していました。更新したあとに CI が失敗したら、設定の `stories` を
  確かめてください。まだストーリーの無いパッケージでは `soroe test --passWithNoTests` を実行してください
- **必須の props を渡し忘れたストーリーが、Storybook の型と同じように型エラーになりました。** 対象は、`satisfies Meta<…>` で書いた
  meta の `StoryObj<typeof meta>` と、`meta.story()` です。ストーリーの動きは変わりません。更新したあとに `tsc` が失敗したら、その props を
  ストーリーの `args` に書くか、すべてのストーリーに共通なら meta の `args` に書いてください。`render` が args を読まないストーリーには
  `StoryObj<typeof Button>` を使えます（[TypeScript](./writing-stories/typescript.md#typing-csf-3-stories)）。Vue のプロジェクトでは、
  `Meta<typeof Component>` の args を、これまで照合していなかった props と照合するようになりました

次の機能を追加しました。

- [設定](./api/main-config.md)に Soroe に無いオプションがあると、``titel is not an option: did you mean `title`?`` のように警告します
- `stories` のグロブに合うファイルが 1 つも無いと、`soroe dev`・`build`・`test` が警告します
- `@soroe/soroe/vue` からも、Svelte や Angular と同じように [`definePreview`](./writing-stories/csf-factories.md) をインポートできます

次の動作が変わりました。

- 公開したカタログで、ストーリーを表示するまでに読み込む量が減りました。`@soroe/soroe/test` から `fn` などのスパイだけをインポートしている
  ストーリーファイルは、Testing Library と `expect` を読み込まなくなり、gzip で約 120 KB 減ります。ほかのものも使うストーリーファイルでは
  約 10 KB 減ります
- Vite も MSW 3 も無いプロジェクトで、`npm install` が速くなりました。キャッシュなしの計測では、React だけのプロジェクトで約 10 秒が約 6 秒に、
  MSW 2 があるプロジェクトで約 12 秒が約 8 秒になりました。npm が TanStack Start と MSW のパッケージの情報を取りに行かなくなったためです
- 1.167.16 より古い [TanStack Start](./get-started/frameworks/tanstack-react.md#tanstack-start) や、2.8 より古い
  [MSW](./writing-stories/mocking-data-and-modules/mocking-network-requests.md) があっても、npm はインストールを止めなくなりました。代わりに、
  カタログでそれらを使っていると `soroe dev`、`soroe build`、`soroe test` が警告を出します

次の不具合を直しました。

- 構文エラーのあるストーリーファイルが 1 つでもあると `soroe dev` が起動せず、どのファイルが原因かも表示しませんでした。
  今はほかのストーリーを表示し、サイドバーとターミナルにファイル名と行・列を表示します
- 正しいストーリーが型エラーになることがありました。コンポーネントの props に無い args を足したとき（`Meta<ButtonProps & { note: string }>`）と、
  クラスコンポーネントを使ったとき、Svelte で `Meta<typeof Component>` を使ったときです
- Storybook 11 で新しく作ったプロジェクトで[両方を並べて使う](./migration.md#6-run-both-side-by-side)と、プレビューにあるフレームワークの
  パッケージの `definePreview` と、`addonA11y()`、`addonDocs()` でビルドが止まっていました
- `stories` に MDX のページも書いてあると、[Vitest と `bun test`](./writing-tests/integrations/vitest.md) が失敗していました。
  今は MDX のページをテストの対象から外します
- `soroe init` が Next.js と Astro のプロジェクトに書く設定が型エラーになり、`next build` が止まっていました

## 0.1.1 {#011}

0.1.0 から、次の機能を追加しました。

- ブラウザーが保存領域を使わせない [sandbox 付きの iframe](./sharing/embed.md#in-a-sandboxed-iframe)（`allow-same-origin` が無いもの）でも、
  ストーリーを表示できます。以前は、MSW アドオンを使うカタログのすべてのストーリーがエラーになりました

次の動作が変わりました。

- 大きなカタログのサイドバーが速くなりました。ストーリーが約 3,000 件のカタログでは、絞り込みにかかる時間が約 300 ミリ秒から
  約 60 ミリ秒になりました。開いている行が 2,000 を超えると、見えている所の近くの行だけをページに置くので、ブラウザーのページ内検索
  （`Ctrl F`）ではほかの行が見つかりません。サイドバーの絞り込みと検索（`⌘ K` / `Ctrl K`）では、すべての行が見つかります
- 最初に読み込むスクリプトが減りました。ドキュメントページ、検査、計測、強調表示の部品は、初めて使うときに読み込みます
- `soroe dev --https` は `--ssl-cert` で渡した証明書を確かめてから、プレビューを読み込みます。証明書の期限が切れているとプレビューは開かず、
  新しく作り直すように伝えるエラーが出ます
- ダークの画面を印刷すると、ライトの色で印刷されます
- [レビュー](./ai/tools.md#reviewing-a-change)のカードは、コンポーネントとストーリーの名前を 2 行で表示します。名前を押してもストーリーが開きます

次の不具合を直しました。

- [コードタブ](./writing-docs/code-panel.md#editing-the-code)で書きかけのコードがエラーになると、入力したコードには無い位置を示していた。
  コードを空にしたときもエラーが出ていた。今は何も表示しない
- [要素パネル](./addons/bundled/devtools.md#change-styles-and-html)でプロパティを追加しているときに <kbd>Esc</kbd> を押しても、
  そのプロパティが追加されていた。HTML の選んだ行で <kbd>Enter</kbd> を押しても、書き始められなかった
- ツールバーのメニューが、ボタンを押している間にツールバーの表示が変わると、開いてすぐに閉じていた

## 0.1.0 {#010}

0.1.0-alpha.8 から [0.1.0-rc.1](#010-rc1) までのプレリリースで増えたもの（下の一覧）が、すべて既定のバージョンに入りました。
0.0.5 から増えた主な機能は次のとおりです。

- [比較モード](./sharing/compare.md)で、ストーリーとドキュメントページの変更前と変更後を見比べられます。一覧には変わったものだけが並びます
- [要素パネル](./addons/bundled/devtools.md#change-styles-and-html)で、ストーリーの HTML と CSS を見て、その場で書き換えられます
- [コードタブ](./writing-docs/code-panel.md#editing-the-code)のストーリーのコードと、コントロールの
  [`onClick` などの関数](./essentials/controls.md#writing-javascript-for-a-function)を、ブラウザーで書き換えられます
- [検索](./get-started/browse-stories.md#search-in-docs-and-descriptions)が専用のウィンドウで開き、選んだ結果のプレビューが横に出ます
- [すべてのコンポーネントが並ぶページ](./get-started/browse-stories.md#see-components-side-by-side)を、名前で絞り込んだり、リストで表示したりできます
- [書き出し](./addons/bundled/export.md)のアドオンで、ストーリーやドキュメントページを PNG・WebP・SVG・PDF で、カタログを 1 つの ZIP で保存できます
- [ストーリーへのリンク](./sharing/links.md)を Slack・Discord・X に貼ると、題と画像が出ます
- [`gotoStory`](./writing-tests/integrations/stories-in-end-to-end-tests.md) で、自分の Playwright のテストからストーリーを開けます
- [テーマ](./configure/theming.md#sizes)で、大きさ、アイコン、ライトとダークの組を決められます
- 大きなプロジェクトの [Angular](./get-started/frameworks/angular.md) のカタログをビルドできるようになりました。
  [Astro](./get-started/frameworks/astro.md#what-is-read-from-the-site) では、サイトの設定をより多く読みます

0.0.5 から更新すると、次の動作が変わります。

- [ダークモードアドオン](./addons/bundled/dark-mode.md)のボタンは、コンポーネントとドキュメントページだけを切り替えます。カタログの画面のライトとダークは、
  設定の[テーマのページ](./configure/features-and-behavior.md#theme)で選びます。`stylePreview` も `useDarkMode()` も使っていないカタログでは、これまでどおりカタログの画面を切り替えます
- `soroe test` は、OS の設定にかかわらず `prefers-color-scheme: light` で撮影し、アニメーションが終わるまで待ちます。更新して見た目のテストに
  差分が出たら、[`prefersColorScheme`](./writing-tests/visual-testing.md) を設定するか、新しい画像を承認してください
- `soroe test --coverage` が `lcov.info` に書くパスは、プロジェクトからの相対パスになりました
- `soroe preview` は、`localhost`、アドレス、`--host` の名前、[許可したホスト](./api/main-config.md#security)だけに応答します。Docker Compose の
  サービス名など、ほかの名前で開いている場合は、その名前を `core.allowedHosts` に足してください
- コントロールの下の「ストーリーを更新」「新しいストーリーを作成」と、デザインパネルでデザインをストーリーに重ねる機能は、なくなりました
- カタログの文字、アイコン、ボタンが大きくなり、ライトの背景は青みのある薄い灰色になりました。大きさは[テーマ](./configure/theming.md#sizes)で、
  背景は設定で変えられます

## 0.1.0-rc.1 {#010-rc1}

0.1.0-beta.4 から、次の機能を追加しました。

- devtools アドオンの[要素パネル](./addons/bundled/devtools.md#inspect)で、HTML、効いている CSS の表、すべての CSS のルールを自由に
  組み合わせて、横にも縦にも並べられます。HTML は行の中で直接書き換えられます。ポインターの横に出る説明は、出すタイミングを選べ、出さないこともできます。コントロールで
  変えた設定も、ほかの変更と一緒に一覧に出ます
- [`@soroe/soroe/ui`](./addons/addons-api.md#building-ui) の `table` に `compact: true` を渡すと、行の高さが低くなります

次の動作が変わりました。

- `soroe preview` が応答する相手を `localhost`、アドレス、`--host` に渡した名前、[許可したホスト](./api/main-config.md#security)に
  限りました。`index.json` やマニフェストを読めるのも、これらのページだけです。以前は、開いているどの Web サイトからも読めました。
  Docker Compose のサービス名やリバースプロキシなど、ほかの名前で開いている場合は、その名前を `--host` に渡すか
  `core.allowedHosts` に足してください
- ドキュメントのサイトを、カタログと同じ部品と色で作り直しました

次の不具合を直しました。

- [コントロール](./essentials/controls.md)で、値の無い色が黒に見えていた。いまは市松模様で表示する
- 検索のウィンドウを閉じた直後に `⌘ K`（`Ctrl K`）を押しても、ウィンドウが開かなかった
- devtools アドオンの[検査](./addons/bundled/devtools.md#inspect)が、パネルを最後に選んだ場所で開かなかった。オンにするとパネルが
  右に移り、オフにすると下に戻っていた
- Firefox で[すべてのコンポーネントが並ぶページ](./get-started/browse-stories.md#see-components-side-by-side)を開くと、画面の表示が止まり、
  クリックしても何も変わらなくなることがあった
- [MCP サーバー](./ai/mcp.md)は、20 件を超えるメッセージをまとめたリクエストを拒否するようになりました。以前は
  1 つのリクエストだけで、サーバーに長い処理をさせられました

## 0.1.0-beta.4 {#010-beta4}

0.1.0-beta.3 から、次の機能を追加しました。

- [`@soroe/soroe/ui`](./addons/addons-api.md#building-ui) に、表、タブ、折りたたみ、アイコンだけのボタン、ボタンの形のリンク、ファイルの入力欄、
  キーの表示を追加しました

次の動作が変わりました。

- `@soroe/soroe/ui` の `button` に渡す `tone: 'primary'` は `emphasis: 'strong'` に、`quiet` は `emphasis: 'quiet'` に変わりました。赤く塗ったボタンには
  `tone: 'danger'` と `emphasis: 'strong'` の両方を渡します
- [コントロール](./essentials/controls.md)のチェックボックス、ラジオボタン、色見本が大きくなり、props とコントロールの表の見出しがすっきりしました

次の不具合を直しました。

- `@types/bun` を入れずに `@soroe/soroe/vitest` をインポートするプロジェクトで `skipLibCheck` を無効にすると、`tsc` が
  「Cannot find module 'bun'」のエラーになっていた
- すべてのコンポーネントが並ぶページ、レビュー、設定のどれかを最初に開くと、[ダークモードアドオン](./addons/bundled/dark-mode.md)に渡した
  `light` と `dark` のテーマにならなかった
- ダークモードアドオンを使うと、[`.soroe/manager.ts` に渡したライトとダークのテーマ](./configure/theming.md#a-light-and-a-dark-theme)が既定のテーマに
  戻っていた。今は最初の表示からそのテーマになる

## 0.1.0-beta.3 {#010-beta3}

0.1.0-beta.2 から、次の機能を追加しました。

- [コードタブ](./writing-docs/code-panel.md#editing-the-code)でコードを書き換えると、ストーリーの表示に反映されます。**編集前に戻す**で元のコードに
  戻せます。ファイルには保存されず、リンクにもコードは含まれません
- コントロールパネルで、`onClick` などの[関数の JavaScript](./essentials/controls.md#writing-javascript-for-a-function) を書いて、
  その場で動かせます。コードには色が付き、Tab で空白が 2 つ入り、ボタンで元に戻せます。書いたコードはリンクに入りません
- devtools アドオンの[検査](./addons/bundled/devtools.md#change-styles-and-html)で右側にパネルが開き、ストーリーの HTML と要素の CSS を
  表示します。どちらもその場で書き換えられ、CSS のプロパティも追加できます。変更はすぐにストーリーに反映されます。ツールバーの
  **編集中**から変更の前後を見比べられ、**クリア**で元に戻せます。ファイルは書き換えません
- [すべてのコンポーネントが並ぶページ](./get-started/browse-stories.md#see-components-side-by-side)を、リストでも表示できます。1 行に
  1 つずつ、小さなプレビュー、名前、グループが並びます。プレビューの大きさは**小**、**中**、**大**から選べます
- ビューポートのメニューで端末を選ぶと、[ブラウザーもその端末だと名乗ります](./essentials/viewport.md#what-the-browser-says-it-is)。
  `navigator.userAgent` などの値と、タッチを調べる `matchMedia()` の答えが変わります。自分で書いた選択肢も、`device` を付ければ
  同じように名乗ります。大きさだけの選択肢の動作は変わりません
- アドオンが独自の検索結果を検索の窓に足せるようになりました。使うファイルをプリセットの
  [`experimental_searchFiles`](./addons/writing-presets.md#adding-files-for-the-search) で作り、結果を
  [`experimental_setSearchSource`](./addons/addons-api.md#search) で表示します
- [比較モード](./sharing/compare.md#docs-pages)で、コンポーネントのドキュメントページも変更前と比べられます。見方はストーリーと同じ
  スライダー、並べる、差分です。`--review` を付けてビルドすると、説明、props、ストーリーのコードの**変わった行**も見られます
- [ブラウザーのタブのアイコン](./configure/images-and-assets.md#the-browser-tabs-icon)を、プロジェクトのものにできます。`public/` などの
  静的フォルダに `favicon.svg` か `favicon.ico` があれば、Storybook と同じようにそれを使います。新しい設定の `favicon` でも指定できます。
  どちらもなければ、正方形の `brandImage` を使います
- `@soroe/soroe/ui` から、Soroe の画面と同じボタン、入力欄、バッジなどの部品を読み込んで、
  [アドオンのパネルやページ](./addons/addons-api.md#building-ui)に使えます
- [`parameters.docs.translate`](./writing-docs/autodocs.md#in-more-than-one-language) で、args の分類名（`category`）も翻訳できます
- ドキュメントのサイトで、**ページをコピー**を押すと、ページを AI アシスタントに渡す Markdown としてコピーできます。日本語と中国語のページにも
  Markdown と `llms.txt` があり、検索では意味の近いページも見つかります

次の動作が変わりました。

- カタログの画面の文字、アイコン、ボタンが大きくなりました。本文は 14 ピクセルから 16 ピクセルに、いちばん小さい文字は 12 ピクセルから
  14 ピクセルになっています。テーマの [`fontSize` と `controlHeight`](./configure/theming.md#sizes) で変えられます。
  テーマに値を書いているカタログでは、その値のままです
- サイドバーの上のマークがブラウザーのタブに出る Soroe のアイコンと同じ絵になりました。どのテーマでも紫の地に白です。
  `brandImage` でロゴを決めているカタログは変わりません
- `soroe init` が作る設定に [`storySort`](./configure/sidebar-and-urls.md#order) が入ります。案内のページ、コンポーネント、画面の順に
  並びます。すでにある設定ファイルは書き換えません
- [検索](./get-started/browse-stories.md#search-in-docs-and-descriptions)が専用の窓で開くようになりました。`⌘ K` / `Ctrl K` か、
  サイドバーの上のボタンで開きます。結果は**もっと見る**を押さなくても 1 つの一覧に並び、選んだもののプレビューが隣に出ます。
  サイドバーの欄はコンポーネントの絞り込みだけに使います
- [`soroe build --review`](./sharing/compare.md#the-stories-that-changed) で変わったストーリーを並べる専用のページをなくしました。代わりに
  [すべてのコンポーネントが並ぶページ](./get-started/browse-stories.md#see-components-side-by-side)を**変わったものだけ**に絞れます。
  コンポーネントには新規・変更・関連の印が付きます。`?path=/review/` へのリンクを開くと、絞った状態のこのページが表示されます
- 表示中のストーリーが変わっていないときに**比較モード**を押すと、最初に変わったストーリーが開きます。以前は一覧が開いていました
- [キャンバスより大きいビューポート](./essentials/viewport.md#fit-into-the-canvas)は、全体が見えるように縮めて表示します。端末の枠が
  無いときも同じです。拡大と縮小のボタンでは、その倍率から変えられます
- ツールバーに倍率が % で出ます。100% より大きいときは拡大のボタンに、小さいときは縮小のボタンに色が付きます

次の不具合を直しました。

- [Angular](./get-started/frameworks/angular.md) のプロジェクトで、型を値と同じ書き方でインポートするコンポーネントや、パッケージの型を
  エクスポートするファイルがあると、`soroe build` が止まっていた。コンストラクターで注入するサービスは、デコレーターのメタデータが
  なくても動くようになった
- Angular で、[`angular.json` の設定](./get-started/frameworks/angular.md#workspace-settings)を最初のアプリケーションから読んでいた。
  いまは Storybook のあるプロジェクトから読み、`polyfills` に書いたファイルも読み込む
- `.stories.ts` に `<T>(value: T) => value` のようなジェネリックのアロー関数があると、「Unexpected const」でビルドが止まっていた
- 1.68 より前の Sass で、パッケージのスタイルシートを読み込むと失敗していた
- Sass と Less の `url()` で、パッケージのファイル（`~pkg/a.woff2`）と、`url()` を書いたパーシャルの隣のファイルが見つからなかった
- preview ファイルに `export const tags = ['autodocs']` と書いても、ドキュメントページが作られなかった
- ストーリーファイルからエクスポートしたクラスと enum が、ストーリーとして並んでいた
- `soroe dev` で、最初のページのファイルをまとめるのに 10 秒より長くかかると接続が切れ、キャンバスが空のままになっていた
- `parameters.fileName` に、Storybook と同じようにストーリーファイルのパスが入っていなかった
- Angular で、公開用のカタログに開発用の検査（`ngDevMode`）が残っていた。`moduleMetadata` で `RouterModule.forRoot()` を読み込むものなど、
  Storybook では表示できるストーリーの一部が止まっていた
- Angular で、ルーターが最初のページを表示する前に `play` が始まることがあった
- zone.js を使う Angular のプロジェクトで、コンポーネントが `await` のあとに変えた値が画面に反映されなかった
- サイドバーで、変わったストーリーの印がテストを開く矢印に重なっていた
- サイドバーを狭めると、カタログのアイコンが名前に押されて縮んでいた。いまはアイコンの大きさを保ち、名前を隠す
- [レビュー](./ai/tools.md#reviewing-a-change)の小さなプレビューに、カタログで選んだ言語とテーマが反映されていなかった
- 狭い画面でレビューのストーリーを開くと、下のバーに出るストーリーの名前が途中で切れていた
- [MSW](./writing-stories/mocking-data-and-modules/mocking-network-requests.md) を使うカタログを読み込み直すと、ストーリーが表示されないままになることが
  あった。読み込み直したあとに最初のストーリーが出るまでの時間も、最大で約 1 秒短くなった
- カタログを開くと、最初のストーリーが出る直前に、キャンバスが一瞬だけ青白く見えることがあった。ダークで特に目立っていた。
  読み込み中のキャンバスが青みのある灰色から白に変わって見えることもなくなった。`layout: 'fullscreen'` のストーリーは白で、
  前に開いたことのあるストーリーはそのストーリーの背景の色で始まる
- `(typeof SIZES)[number]` や `keyof typeof tones` のように定数から作った型の props が、
  [コントロール](./essentials/controls.md#inferred-controls)で選択式にならず、文字の入力欄になっていた
- ドキュメントページの props の表のタブを、矢印キーで切り替えられなかった
- `@soroe/soroe/nextjs` や `@soroe/soroe/vitest` をインポートするプロジェクトで `skipLibCheck` を無効にすると、`tsc` が
  「Cannot find module 'valibot'」のエラーになっていた

## 0.1.0-beta.2 {#010-beta2}

0.1.0-beta.1 から、次の動作が変わりました。

- ライトのカタログの画面と、コンポーネントの後ろの背景が、白から青みのある薄い灰色になりました。設定の
  [テーマのページ](./configure/features-and-behavior.md#theme)の**明るい背景**で、どちらも白に戻せます。自分で決めた背景はそのままです
- [変更前後の比較](./sharing/compare.md)が、通常の表示とは別のモードになりました。サイドバーの上の**比較モード**で切り替えます。
  変わったストーリーの一覧と絞り込みは、比較モードのときだけ出ます
- 変わったストーリーだけを見るかどうかは、検索欄の下の**すべて**と**変わったものだけ**で切り替えます。これまでのボタンは押すと名前が
  「表示」から「表示中」に変わり、今どちらなのかが分かりにくいものでした
- 比較の**変更前**と**変更後**を、見方の切り替えと同じ並びに置きました。今の見方に必ず印が付きます
- 比較中のストーリーの上に出るバーから、「7 / 15」のような番号と進み具合の線を外しました。どこまで確認したかは記録していないのに、
  記録しているように見えたためです
- [変わったストーリーの一覧](./sharing/compare.md#the-stories-that-changed)は、ストーリーがインポートしている名前までたどります。
  `components/index.ts` のような 1 つの入口からコンポーネントを読み込むライブラリで、1 つを変えただけでほかのコンポーネントのストーリーまで
  並ぶことがなくなりました。変わったコンポーネント自身のストーリーが先に並び、コメント、型、整形だけの変更では何も並びません。
  `soroe dev` のサイドバーの印と `stories changed` ツールも同じです
- `soroe dev` と `soroe build` は、[設定の使えない値](./api/main-config.md)を、ファイル・項目・理由を添えて警告に出します。これまでは
  警告なしに無視していました。500 文字より長いタイトルは切り詰めます
- ストーリーとドキュメントページは、タイトルと名前が 500 文字まで、説明が 20,000 文字までになりました。長いものは切り詰め、
  `soroe dev` と `soroe build` がファイルとエクスポートの名前を警告に出します。ID とリンクは変わりません
- [すべてのコンポーネントが並ぶページ](./get-started/browse-stories.md#see-components-side-by-side)は、名前で絞り込めるようになりました。
  グループは 1 つずつでも、まとめてでも開閉できます。サイドバーのボタンをもう一度押すと、元のストーリーに戻ります
- `env`、`define`、設定の一覧に合わない値が 1 つあっても、ほかの値は有効なままです
- `--port` は 0 から 65535 までの整数だけを受け付けます。値の要るオプションに空の値を渡すとエラーになります
- [AI エージェント向けのツール](./ai/tools.md)はすべての引数を検査し、合わない箇所とその理由を返します。これまでは `stories` に
  ストーリーを特定できない項目があると、その項目を無視していました
- `soroeTest()` のオプションと、Next.js のプリセットが読む `next.config` の値も、使えないものは警告に出します
- パソコンではウィンドウをどれだけ狭めても、[サイドバーが左に残ります](./get-started/browse-stories.md#phones-and-tablets)。画面の下のバーが出るのは、
  スマートフォンとタブレットだけになりました
- [dark-mode アドオン](./addons/bundled/dark-mode.md)のツールバーのボタンは、コンポーネントとドキュメントページだけを切り替えます。
  カタログの画面のライトとダークは、設定の[テーマのページ](./configure/features-and-behavior.md#theme)で選びます。`stylePreview` も
  `useDarkMode()` も使っていないカタログでは、これまでどおりカタログの画面を切り替えます
- ツールバーの[ビューポート](./essentials/viewport.md)のボタンはアイコンだけになりました。サイズを選んでいるあいだはボタンに色が付き、
  マウスを重ねると名前とサイズが出ます

次の機能を追加しました。

- [ドキュメントページの比較](./sharing/compare.md#the-stories-that-changed)。`soroe build --review` の一覧に、変わった MDX と Markdown の
  ページも並びます。比較モードで開くと、変わった行をプルリクエストの画面のように **+** と **−** で表示します

次の機能を外しました。

- `soroe figma pull` と、[デザインパネル](./addons/bundled/design.md)でデザインをストーリーに重ねるスイッチ。デザインは
  これまでどおりストーリーの隣に表示できます。`figspec` のデザインには `accessToken` が必要です
- [変わったストーリーの一覧](./sharing/compare.md#the-stories-that-changed)で、開いたストーリーに付いていた「確認済み」の印と、
  その件数。印は 1 つのブラウザーにしか残らず、どこまでレビューしたかをほかの人には伝えられませんでした

次の不具合を直しました。

- 別のストーリーやドキュメントページを開くたびに、空のキャンバスや、ストーリーがまだ入っていないドキュメントページが一瞬見えて
  いた。いまは次の画面を描き終えるまで前の画面を残し、ツールバーとパネルも一緒に切り替える。回線が遅いときも同じ。ページ内の
  View Transitions に対応していないブラウザー（144 より前の Firefox など）では、途中の画面が見えることがある
- `soroe dev` のサイドバーで変わったストーリーに付く印と `stories changed` ツールに、スタイルシートの変更が反映されていなかった
- 狭い画面で、比較の[「差分」](./sharing/compare.md)の説明文がボタンの横の細い列に入り、6 行まで折り返していた。いまはボタンの
  下に出る
- `soroe tools inspect` に `--viewport 375` のように幅だけを指定すると、その値を無視してデフォルトのサイズを使っていた
- **アクション**タブの数字が行の数だったため、ボタンを 6 回押しても 1 のままになることがあった。いまはパネルの中の数字と同じ、
  [呼び出しの回数](./essentials/actions.md)が出る
- サイドバーの一覧をスクロールしても、表示中のストーリーの位置に戻されることがあった。カタログを開いて数秒のうちにスクロールバーで
  動かしたときと、すべてのコンポーネントが並ぶページなどから戻ったときに起きていた。検索のあとは一番上に戻っていた。今はスクロールした位置に
  とどまる

## 0.1.0-beta.1 {#010-beta1}

0.1.0-alpha.10 から、次の動作が変わりました。

- `soroe test` は OS のダークモードに従わなくなりました。[`prefersColorScheme`](./writing-tests/visual-testing.md) を設定しないかぎり、
  `prefers-color-scheme: light` でストーリーを検査し、撮影します

次の機能を外しました。

- コントロールの下に出ていた、値をストーリーのファイルに書き込むバー（「ストーリーを更新」「新しいストーリーを作成」）。
  カタログの画面からストーリーのファイルが書き換わることはなくなりました。値を残すときは、ストーリーの `args` に書きます。
  「すべてのコントロールをリセット」は、これまでどおり表の上にあります。`parameters.controls.disableSaveFromUI` は
  効果がなくなったので、消してかまいません

次の不具合を直しました。

- 0.0.5 向けに書いたアドオン（`soroe init addon` で作ったものなど）のボタンが、ツールバーに出なかった。`toolMenu` の `footer` も出なかった
- `soroe dev` が、ほかの Web サイトから [`server.proxy`](./configure/vite.md) の転送先への WebSocket 接続を受け付けていた。クライアントの `Origin`・Cookie・
  サブプロトコルは転送先に渡らず、設定の `headers`・`changeOrigin`・`secure` も WebSocket では使われていなかった
- プロジェクトをシンボリックリンク経由で開くと、`soroe test --coverage` の結果から抜けるファイルがあった。失敗したストーリーの
  エラーの場所も、プロジェクトからの相対パスではなく長いパスで表示されていた
- 長いコードのあるドキュメントページを [PNG や WebP で保存する](./addons/bundled/export.md)と、ページが数分のあいだ固まっていた。
  数秒から十数秒で保存できるようにした

## 0.1.0-alpha.10 {#010-alpha10}

0.1.0-alpha.9 から、次のものが増えました。

- アドオンから [`walkPlay`](./addons/addons-api.md#preview) を呼ぶと、play 関数が最後まで動いたかと、動かなかったときの理由が分かります
- アドオンから、[iframe の中のストーリーに別の args を渡せます](./addons/addons-api.md#args-of-a-story-frame)。後から変えることもできます
- アドオンのプリセットのどの関数にも、[プロジェクトのフォルダ](./addons/writing-presets.md#the-project-folder)が `root` として渡ります
- [URL の args](./writing-stories/args.md#args-in-the-url) に、日本語などどの言語の文字も使えます（`label:カートに入れる` など）。ストーリーへのリンクにも残ります
- iframe の中のストーリーが、[埋め込んだページに大きさを伝えます](./sharing/embed.md#fit-the-iframe-to-the-story)。iframe をストーリーの大きさに合わせられます

次の書き方が変わりました。

- アドオンから [`toolButton` と `toolMenu`](./addons/addons-api.md#building-ui) を呼ぶとき、引数をオブジェクト 1 つで渡します。`toolButton('copy', 'Copy', onClick)` は
  `toolButton({ icon: 'copy', label: 'Copy', onClick })` と書きます。`toolMenu` の `footer` に渡していた要素は、オブジェクトの次の引数に渡します

次の不具合を直しました。

- args にファイルのバイト列があると、ドキュメントページが固まって動かなくなっていた。とても長いコードのストーリーでは「コードを表示」が出なかった。
  バイト列は短く書き、コードは先頭の 10 万文字だけに色を付けるようにした
- ツールの多いカタログが、ウィンドウの幅によっては固まって動かなくなっていた
- スクロールしたページを PNG や WebP で保存すると、開いているダイアログや、ドキュメントページの目次のように画面に留まる部分が、
  スクロールする前の位置に写っていた
- TypeScript 7 だけを入れたプロジェクトで、パッケージの型を props に使う Vue のコンポーネントが、原因の分からないエラーで止まっていた。
  [何を入れればよいか](./get-started/frameworks/vue.md)がエラーに出るようにした
- フレームを使うストーリーが 1 つもなくなっても、`soroe figma pull` が前に保存したフレームを残していた

## 0.1.0-alpha.9 {#010-alpha9}

0.1.0-alpha.8 から、カタログに次のものが増えました。

- [ストーリーへのリンク](./sharing/links.md)を Slack・Discord・X に貼ると、ストーリーの題と画像が出ます。設定に `share` を書くと使えます
- `@soroe/soroe/playwright` の [`gotoStory`](./writing-tests/integrations/stories-in-end-to-end-tests.md) で、自分の Playwright のテストから
  ストーリーを開けます。WebKit と Firefox でも動きます

0.1.0-alpha.8 から、[Soroe UI](https://aozame-io.github.io/najimu/ja/) に次のものが増えました。

- [`DragArea`](https://aozame-io.github.io/najimu/ja/components/drag-and-drop) で、自分の要素をドラッグや矢印キーで動かせます。1 つの一覧の中、一覧から一覧、ツリーの中で使えます。
  フレームワークなしで使うときは `@soroe/ui/drag` を使います
- [`Guide` と `GuideTips`](https://aozame-io.github.io/najimu/ja/components/guides) で、操作のしかたを画面の上で教えられます。
  [`GuideEditor`](https://aozame-io.github.io/najimu/ja/components/guides#make-guides-on-the-screen) を使うと、コードを書かない人もガイドを作れます
- [`CsvViewer`・`JsonViewer`・`SheetView`](https://aozame-io.github.io/najimu/ja/components/viewers) で、CSV と JSON のファイルや数十万行の表を見せられます。
  [`FontViewer`](https://aozame-io.github.io/najimu/ja/components/fonts) はフォントのファイルを見せます。[`FilePreview`](https://aozame-io.github.io/najimu/ja/components/files#with-viewers) からもこれらのビューアーで開けます
- [ファイルにコメント](https://aozame-io.github.io/najimu/ja/components/comments)を付けられます。上のビューアーではセルや値に付けられ、自作のビューアーには `CommentArea` を使います。
  ファイルが新しくなっても、コメントは元の場所を探して付き直します
- [`QrCode` と `Barcode`](https://aozame-io.github.io/najimu/ja/components/codes) で QR コードとバーコードを作り、[`CodeScanner`](https://aozame-io.github.io/najimu/ja/components/camera#read-a-code) で読み取れます。
  [`PhotoCamera`](https://aozame-io.github.io/najimu/ja/components/camera) は写真を撮ります
- [`TiltCard`・`PaymentCard`・`MemberCard`・`Ticket`](https://aozame-io.github.io/najimu/ja/components/cards) は、手で回せる 3D のカードです
- [`DeviceFrame`](https://aozame-io.github.io/najimu/ja/components/devices) で、画像やアプリの一部をスマートフォン・タブレット・ノートパソコン・モニターの枠に入れられます
- リンクのプレビューのために [`LinkCard`・`ShareTags`・`ShareImage`](https://aozame-io.github.io/najimu/ja/components/links) を足しました。アプリの中のカードと、ほかのサイトに伝える
  ページの情報を作れます
- [`CodeRunner`](https://aozame-io.github.io/najimu/ja/components/code-runner) で、文字で渡した JavaScript をアプリから切り離して動かせます
- [`InstallSteps`](https://aozame-io.github.io/najimu/ja/installable) で、Web アプリを iPhone のホーム画面や Mac の Dock に追加する手順を見せられます
- [`CopyButton`](https://aozame-io.github.io/najimu/ja/components/buttons) で画像もコピーできます。[`LocationButton`](https://aozame-io.github.io/najimu/ja/components/location) で現在地を取れます

次の動作が変わりました。

- `Board`・`Dashboard`・`SortableList` では、つかんだものがポインターに付いて動き、ほかのものが場所を空けます。前は元の場所に残り、
  入る所に線が出ていました
- `FileBrowser` は、ファイルをドラッグしたまま端に近づけるとスクロールします

## 0.1.0-alpha.8 {#010-alpha8}

0.0.5 から、カタログに次のものが増えました。

- [書き出し](./addons/bundled/export.md)のアドオンが増えました。ストーリーやドキュメントページを PNG・WebP・SVG・PDF で、
  ビルドしたカタログを 1 つの ZIP で保存できます
- `soroe figma pull` で、ストーリーに書いた Figma のフレームを保存できます。デザインパネルはトークンなしでそのフレームを出します（[0.1.0-beta.2](#010-beta2) で外しました）
- [比較](./sharing/compare.md#several-points-in-the-past)の相手に、ブランチや前のリリースなど、過去の時点をいくつも選べます。
  変更のあったストーリーの一覧も時点ごとに出ます
- テーマで、文字・余白・角丸の[大きさ](./configure/theming.md#sizes)、[アイコンのスタイル](./configure/theming.md#icons)、
  [ライトとダークの組](./configure/theming.md#a-light-and-a-dark-theme)を決められます。[テーマの例を 10 個](./examples.md#themes-for-the-catalog-ui)足しました
- [書き込み](./addons/bundled/draw.md)を、比較の画面、コンポーネントを並べるページ、ツールバーのないページでも使えます
- [Astro](./get-started/frameworks/astro.md#what-is-read-from-the-site) で、Vue と Svelte のアイランド、`<style lang="scss">`、
  `astro.config` の `vite` に書いたプラグインなどの設定、グローバルのスタイルシートを使えます。保存するとストーリーが変わります
- [Next.js](./get-started/frameworks/nextjs.md#mdx-in-components) で、`@next/mdx` と同じようにコンポーネントから `.mdx` を import できます。
  プレビューやストーリーが import した `.mdx`（`docs.page` のテンプレートなど）もコンパイルします
- カタログが何を待っているかを画面に出します。ストーリーを読み込めないときは **Try again** ボタンが出ます
- `soroe` のコマンドやオプションを間違えると、正しい名前を答えます。`soroe --help` の先頭にはコーディングエージェント向けの
  早見があります。ドキュメントサイトには `llms.txt` を置きました

0.0.5 から、[Soroe UI](https://aozame-io.github.io/najimu/ja/) に次のものが増えました。

- チャット: [少しずつ届くメッセージ](https://aozame-io.github.io/najimu/ja/components/chat)、[アシスタントの考えた内容・ツール・出典](https://aozame-io.github.io/najimu/ja/components/assistant)、
  [会話の一覧・リアクション・返信・メンション](https://aozame-io.github.io/najimu/ja/components/messaging)、[録音](https://aozame-io.github.io/najimu/ja/components/recorder)、
  [声での会話](https://aozame-io.github.io/najimu/ja/components/voice)、[絵文字ピッカー](https://aozame-io.github.io/najimu/ja/components/emoji)
- データ: [`Board`](https://aozame-io.github.io/najimu/ja/components/data#cards-in-columns)、[`DataGrid`](https://aozame-io.github.io/najimu/ja/components/data#a-table-to-edit)、
  予定を動かして長さも変えられる [`Schedule`](https://aozame-io.github.io/najimu/ja/components/dates#a-schedule)、[`Dashboard`](https://aozame-io.github.io/najimu/ja/components/dashboards)、
  [`FileBrowser`](https://aozame-io.github.io/najimu/ja/components/files)。`DataTable` は自分で[並べ替えと絞り込み](https://aozame-io.github.io/najimu/ja/components/data#sorting-and-filtering)をします
- 画像と音: [画像・ギャラリー・カルーセル・動画](https://aozame-io.github.io/najimu/ja/components/media)、[音楽プレイヤー](https://aozame-io.github.io/najimu/ja/components/music)、
  [自作のプレイヤーに使う `useMedia`](https://aozame-io.github.io/najimu/ja/components/playback)、[切り抜きとプロフィール画像](https://aozame-io.github.io/najimu/ja/components/cropping)
- 道具: [カラーピッカーとパレットのパーツ](https://aozame-io.github.io/najimu/ja/components/colors)、[時計とタイマー](https://aozame-io.github.io/najimu/ja/components/time)、
  [電卓](https://aozame-io.github.io/najimu/ja/components/calculator)、[画面内キーボード](https://aozame-io.github.io/najimu/ja/components/keyboard)、別のページを見せて通信もできる
  [`Frame`](https://aozame-io.github.io/najimu/ja/components/frames)
- ページ: [行の終わり側のサイドパネルと、アイコンだけに畳めるナビゲーション](https://aozame-io.github.io/najimu/ja/components/layout#the-page-around-an-app)、
  [エラー画面](https://aozame-io.github.io/najimu/ja/components/feedback#a-page-that-cannot-be-shown)、[ダウンロードの進み具合](https://aozame-io.github.io/najimu/ja/components/feedback#downloads)、
  [ページを移る間の線](https://aozame-io.github.io/najimu/ja/components/feedback#between-pages)
- スマホ: [下から出るシート、画面の下のタブバー、行の後ろの操作](https://aozame-io.github.io/najimu/ja/phones)
- サーバーから取った内容を出す部品はどれも、[読み込み中・エラー・やり直しを同じ props](https://aozame-io.github.io/najimu/ja/components/feedback#loading-and-failing-inside-a-component) で受け取ります
- [コピーして使う画面](https://aozame-io.github.io/najimu/ja/screens/)に、ログイン、設定、アカウントのメール 15 通を足しました
- [アイコン](https://aozame-io.github.io/najimu/ja/icons#styles)を、ソリッド、2 トーン、シャープにできます。アプリ全体でも 1 つずつでも選べます
- [ビルドしないページと Claude のアーティファクト](https://aozame-io.github.io/najimu/ja/artifacts)で使えます。書体は `@soroe/ui/fonts.css` で配ります

次の動作が変わりました。

- カタログのツールバーは道具を種類ごとに区切って並べます
- `afterEach` とアクセシビリティの検査は Storybook と同じく[アニメーションが終わるまで待ちます](./writing-tests/interaction-testing.md)
- `soroe test --coverage` が書く `lcov.info` のパスは Vitest と同じくプロジェクトからの相対パスになりました
- Soroe UI は指で操作する画面で大きくなります。ボタンを押しやすくし、入力欄の文字は iPhone が拡大しない 16px にしました
- Soroe UI は、開く・閉じる・場所が変わるときに[動きます](https://aozame-io.github.io/najimu/ja/theming#motion)。OS で動きを減らす設定にしている人には動きません。
  閉じたダイアログとトーストは 0.15 秒のあいだページに残るので、テストでは消えるのを待ってください

次の不具合を直しました。

- MSW を使うカタログをすぐに開き直すと、ストーリーが描かれないままになることがあった
- プロジェクトのフォルダがリンクだと、`soroe test --changed` が変更のあったストーリーを見つけなかった
- play 関数が通ったストーリーを、`soroe test` が「何も描かれなかった」と報告することがあった
- `soroe init` が Astro のプロジェクトに `@astrojs/compiler` を足していなかった
- Next.js で、非同期のサーバーコンポーネントを保存しても、読み込み直すまで変わらなかった
- 保存と同時にツールバーを押すと、クリックが効かないことがあった
- 比較で、変更前の側の表示とスクロールが遅れていた
- ドキュメントページを印刷すると、目次が一緒に出たり、ストーリーが用紙の境目で切れたりしていた
- Soroe UI で、見出しの付いた `Disclosure` が開いているかを NVDA が読まなかった。トーストの閉じるボタンは 2 回読まれていた

## 0.0.5 {#005}

プレリリースの [0.1.0-alpha.7](#010-alpha7) で増えたもの（下の一覧）が、すべて既定のバージョンに入りました。Windows で動き、
[Angular](./get-started/frameworks/angular.md) と Soroe UI の新しい部品も入っています。

アプリで Soroe UI の 0.0.4 を使っている場合は、名前の変わった props があります。[0.1.0-alpha.7](#010-alpha7) の
「次の動作が変わりました」を見てください。

0.1.0-alpha.7 から次のものが増えました。

- [コンポーネントを並べるページ](./get-started/browse-stories.md#see-components-side-by-side)も、Rendering メニューの[ブラウザーのズーム](./addons/bundled/devtools.md#text-size-and-browser-zoom)に従います。文字の大きさには
  前から従っていました
- ガイドで機能の画面を見られます。スクリーンショットを英語・日本語・中国語で 42 枚、短い動画を 6 本足しました

次の動作が変わりました。

- ツールバーの[描画時間](./configure/features-and-behavior.md#render-time)は、カタログの設定でオンにしたときだけ出るようになりました

次の不具合を直しました。

- 名前に `#`・`?`・`%` のあるストーリーファイルを、ビルドしたカタログで読めなかった
- `argTypes` におかしな項目が 1 つあると、ほかの項目も消えていた。`options` がリストでないと、コントロールパネルが壊れていた
- default export の無いストーリーファイルがエラーにならなかった（Storybook と同じにしました）。インデックスの構文エラーには
  行と列が出ます
- CLI のオプションを間違えると、スタックトレースが出ていた。1 行で伝えます
- アドオンパネルが選んだタブのタブパネルとしてスクリーンリーダーに伝わっていなかった
- dev サーバーを起動し直すと、開いたままのページに次の保存が届かなかった。ページが自分で読み込み直します
- サイドバーのメニューがストーリーを押しても閉じなかった
- カタログを開いた瞬間に、サイドバーが一瞬「ストーリーが見つかりません」と出していた

## 0.1.0-alpha.7 {#010-alpha7}

0.0.4 から次のものが増えました。

- [Angular](./get-started/frameworks/angular.md) に対応しました。Angular のコンポーネントのストーリーを、引数の表、デコレーター、
  ワークスペースの設定と一緒に使えます
- Windows で `soroe build`・`dev`・`test` が動きます。`soroe test --changed` も Windows で変更のあったストーリーを見つけます
- [コントロールのオブジェクトと配列](./essentials/controls.md)が、Storybook と同じ木の形になりました。値をその場で書き換え、
  項目を足したり消したりできます。JSON の文字に切り替えることもできます
- アクションパネルで、[呼び出しの引数を木の形で開けます](./essentials/actions.md#opening-the-arguments)。開く深さは
  `parameters.actions.expandLevel` で決めます
- サイドバーの検索欄が空のとき、[最近開いた項目](./get-started/browse-stories.md)が並びます
- 読み込めなかった [`refs` のカタログ](./sharing/composition.md)がサイドバーのツリーの下に出ます。**Try again** ボタンも付きます
- [`<Canvas withToolbar>`](./writing-docs/doc-blocks.md) に、ストーリーを最初から描き直すボタンが付きました
- Soroe UI に部品が 17 個増えました。[`ButtonGroup`](https://aozame-io.github.io/najimu/ja/components/buttons#buttons-that-belong-together)、
  [`ChoiceCard`](https://aozame-io.github.io/najimu/ja/components/choosing#choices-as-cards)、[`TreeSelect`](https://aozame-io.github.io/najimu/ja/components/choosing#one-out-of-a-tree)、
  [`Rating`](https://aozame-io.github.io/najimu/ja/components/choosing#a-rating)、[`TimeSelect` と `MonthSelect`](https://aozame-io.github.io/najimu/ja/components/dates#a-time-or-a-month-from-a-list)、
  [`AvatarGroup`](https://aozame-io.github.io/najimu/ja/components/data#several-people)、[`Stat`](https://aozame-io.github.io/najimu/ja/components/data#numbers-that-matter)、
  [`Timeline` と `RelativeTime`](https://aozame-io.github.io/najimu/ja/components/data#what-happened-and-when)、[`Highlight`](https://aozame-io.github.io/najimu/ja/components/data#words-that-were-searched-for)、
  [`ProgressCircle`](https://aozame-io.github.io/najimu/ja/components/feedback#progress-as-a-ring)、[`Splitter`](https://aozame-io.github.io/najimu/ja/components/layout#two-parts-with-a-line-to-drag)、
  [`AspectRatio`](https://aozame-io.github.io/najimu/ja/components/layout#a-box-that-keeps-its-shape)、[`ContextMenu`](https://aozame-io.github.io/najimu/ja/components/overlays#the-same-actions-on-a-right-click)、
  [`HoverCard`](https://aozame-io.github.io/najimu/ja/components/overlays#a-card-below-a-link)、[`InlineEdit`](https://aozame-io.github.io/najimu/ja/components/text-fields#text-that-is-changed-where-it-stands)です
- Soroe UI の props が増えました。[`TextField` の中のアイコンや単位](https://aozame-io.github.io/najimu/ja/components/text-fields#an-icon-or-a-unit-in-the-field)、
  [`Card` の各部](https://aozame-io.github.io/najimu/ja/components/layout#the-parts-of-a-card)、`Notice` のタイトルと閉じるボタン、`Avatar` の大きさ、
  `Breadcrumbs` の `max`、`Progress` の `text`、`Skeleton` の `shape`、`Tabs` の項目の `disabled` です

次の動作が変わりました。

- Soroe UI で、同じものを同じ名前で呼ぶようにしました。`ListBox` は `onChange` の代わりに `onSelect` を、`ToolSelect` は
  `showLabel` の代わりに `labelled` を、`ToolButton` は `active` の代わりに `pressed` を受け取ります。`MenuCheckbox` は
  無くなりました。`MenuItem` に `checked` を付けてください
- [Lit](./get-started/frameworks/lit.md) のテンプレートを、Storybook と同じく `<div id="root-inner">` の中に描きます
- パッケージのファイルが約 320 個減りました。使う側のコードが読まない型の宣言を入れなくなったためです
- Vite の設定に `vite-plugin-dts` があっても、ビルドがプロジェクト全体の型検査をしなくなりました

次の不具合を直しました。

- Vue と Svelte で、コントロールを変えるとコンポーネントの中の状態が消えていた
- ビルドしたカタログで、ストーリーのコードにコンポーネントの名前が正しく出なかった
- Vue の `<style module>` と、Nuxt の `.client.vue`・`.server.vue` を読めなかった
- Next.js で、設定していない `process.env.X` が `undefined` にならなかった。フォルダの下で配信したカタログでは
  [`<Image src="/logo.svg" />`](./get-started/frameworks/nextjs.md) も読めなかった
- Next.js、TanStack、Nuxt、SvelteKit のレンダラーで、元にしているレンダラーの働きの一部が抜けていた
- 読むと例外を投げる引数があると、アクションの記録がコンポーネントを壊していた
- hono/jsx で、エラーの横に前のストーリーが残っていた。Astro では、1 つのストーリーが失敗するとビルドが止まっていた
- Soroe UI で、日付の欄とカレンダーが外から変えた値に従わなかった。hono/jsx で日付を打ち直せなかった。`TimeField` が
  ハイドレーションのエラーを出していた。内側の `UiProvider` が自分の言語の言葉を使わなかった。開いた `Dialog` の後ろが
  スクロールしていた
- [ピン留めのメモ](./addons/bundled/pin-notes.md)で、同じ要素に付けた 2 つ目のピンが 1 つ目に重なっていた
- 名前に空白や引用符のあるフォルダのプロジェクトをビルドできなかった
- プロセスマネージャーのように `soroe` の起動役だけにシグナルを送ると、dev サーバーが残っていた
- 長いサイドバーの下のほうにあるストーリーへのリンクを開くと、その行が見えなかった
- `null` や `undefined` を投げるストーリーがすぐ失敗せずにタイムアウトしていた
- MDX のページのコード例が Vite のエイリアスで import していると、ビルドが失敗していた

## 0.0.4 {#004}

プレリリースの [0.1.0-alpha.4](#010-alpha4)、[0.1.0-alpha.5](#010-alpha5)、[0.1.0-alpha.6](#010-alpha6) で増えたもの
（下の一覧）が、すべて既定のバージョンに入りました。[Soroe UI](https://aozame-io.github.io/najimu/ja/) と[アイコン](https://aozame-io.github.io/najimu/ja/icons)も入っているので、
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
- デザインをストーリーに重ねる機能。画像や Figma のフレームを、透かすか差分にして、
  コンポーネントに重ねられます（[0.1.0-beta.2](#010-beta2) で外しました）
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
- Soroe UI に、[アプリを囲むページ](https://aozame-io.github.io/najimu/ja/components/layout#the-page-around-an-app)、
  [どこからでも出せるトースト](https://aozame-io.github.io/najimu/ja/components/feedback#a-message-that-goes-away)、
  [自分のルーターを通るリンク](https://aozame-io.github.io/najimu/ja/components/navigation)、`busy` のボタン、フォームの全部のコントロールの `name` が増えました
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
- Soroe UI の [`Tree`](https://aozame-io.github.io/najimu/ja/components/data) で、行の中身を自分で描けて、何千もの項目も出せます
- ストーリーが途中で描き直されても（`useArgs` で自分の args を変えたときなど）、`soroe test` は [play 関数](./writing-stories/play-function.md)を
  最後まで実行します。以前は残りが飛ばされて、合格になっていました
- [ビジュアルテスト](./writing-tests/visual-testing.md#what-is-captured)が、`<body>` に出るダイアログ・メニュー・トーストも撮ります
- [ドキュメントページ](./writing-docs/autodocs.md)が、カタログ UI のライト / ダークに合わせて変わります。UI に合わせるストーリーの後ろの
  ページも同じです。ダークのとき、読み込み中に白く光ることもなくなりました
- 背景ツールの灰色の名前が「明るい灰色」「濃い灰色」になり、[ダークモード](./addons/bundled/dark-mode.md)と見分けやすくなりました
- [Soroe UI の見た目を自分のものにする](https://aozame-io.github.io/najimu/ja/theming#your-own-colors)。色・角の丸み・大きさ・書体を `UiProvider` の `tokens` で渡し、
  [部品 1 つだけ](https://aozame-io.github.io/najimu/ja/theming#change-one-component)なら `size` と `accent` で変えます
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
- [Soroe UI](https://aozame-io.github.io/najimu/ja/)。Soroe 自身の画面を作っている部品を、React、Preact、hono/jsx のアプリで使えます。
  パッケージは `@soroe/ui` です
- 同じ 3 つのフレームワークで使える[アイコン](https://aozame-io.github.io/najimu/ja/icons)。1 つずつ部品になっています。パッケージは `@soroe/icons` です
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

- コントロールパネルの値を保存する: ストーリーファイルに書き込むか、新しいストーリーを作る
  （[0.1.0-beta.1](#010-beta1) で外しました）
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

<!-- translated from: 502badf3e99b -->
