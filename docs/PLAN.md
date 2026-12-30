# 計画と設計の判断

Storybook の軽い代わりを Bun だけで作る。ここには「何を作るか」「なぜその形にしたか」「次に何をするか」を残す。

## ゴール

- 既存の Storybook のストーリー（CSF3）が、ほぼ書き換えずに動く
- 起動とビルドが速い（dev の起動は数十 ms、例の静的ビルドは 4 コア環境で約 60 ms）
- 依存が少ない。実行時に要るのは Bun と、使うフレームワーク（React・Preact・Vue・Svelte・Lit・hono のどれか）だけ
- Bun の新しい機能を、使える所では使う

## 全体の形

```text
soroe dev / build
  ├─ indexer     ストーリーのファイルを実行せずに読み、index.json を作る
  │                Bun.Glob で探し、Bun.Transpiler.scan で export を取り、meta は文字列として読む
  │                JSDoc と *.docs.md は Bun.markdown（組み込みのパーサー、GFM のタグフィルタ）で HTML に
  │                *.mdx は <Meta> と import を文字列で読む（変換はしない）
  ├─ mdx         .mdx があるときだけ MDX アドオン（satteri / @mdx-js/mdx）で JS に変換して一時フォルダに置く
  ├─ builder     preview の入口（レンダラー・preview・各ストーリーへの動的 import）を生成して Bun.build
  ├─ server      Bun.serve の HTML ルートに preview を載せる（Bun が束ね・HMR・エラーオーバーレイを持つ）
  │                こちらは index を作り直して WebSocket で manager に知らせるだけ
  ├─ static      manager・preview・index.json・CSS を 1 つのフォルダに出す（ストーリーごとに分割）
  └─ runner      静的ビルドを Bun.WebView（Chrome）で開き、全ストーリーを描画・play・a11y で確かめる

ブラウザ
  manager（親の画面、同梱の Preact） ⇄ postMessage（同じ origin だけ） ⇄ preview（iframe）
  preview: ストーリーの合成（args・loaders・beforeEach・decorators）→ レンダラーで描画 → play → axe
```

## 決めたこと

| 項目                    | 決めたこと                                                                                                                                                                                                                                                                                          | 理由                                                                                                                                                                                                                                                                                                                              |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 実装の言語              | Bun（TypeScript）。Rust は使わない                                                                                                                                                                                                                                                                  | 重い所（束ね・変換・Markdown・ファイル監視）は Bun 自身が Zig/C++ でやっている。Rust にしても速くなる所が残らず、配布と開発が重くなる                                                                                                                                                                                             |
| Rust を入れる所         | 計測でボトルネックが出たら、インデクサだけを napi のモジュールにする                                                                                                                                                                                                                                | インデクサは純粋な関数（文字列 → エントリ）なので、差し替えが閉じる。いまは 15 ストーリーで数 ms                                                                                                                                                                                                                                  |
| ストーリーの形式        | CSF3 互換。ID の規則も Storybook と同じ                                                                                                                                                                                                                                                             | 移行の手間を最小にし、URL もそのまま使える                                                                                                                                                                                                                                                                                        |
| 一覧の作り方            | 実行せずに静的に読む                                                                                                                                                                                                                                                                                | 起動を速くし、壊れたファイルがあっても他は動く。動的な title などは実行時の値を使う。dev では中身が変わったファイルだけ読み直す（191 ファイルで約 100 ms → 約 5 ms）                                                                                                                                                              |
| dev の再読み込み        | Bun の HMR に任せる。生成する preview の入口が `import.meta.hot.accept` で全ストーリーを受け、dev ではストーリーのファイルも自分の更新を受ける（`src/compile/indexer/storyHot.ts`）。保存されたモジュールだけを差し替えて描き直す                                                                   | 自前で束ね直さないので速い。受けないと Bun はページごと読み直し、重い依存（Mantine の 1,263 ストーリーで JS 11 MB）を毎回落として実行し直す（保存→反映 約 890 ms → 約 40 ms）。Bun の accept は変わったファイル自身にしか効かず、部品（`Button.ts`・`.vue`・`.svelte`）が変わるとページごと読み直していた（約 230 ms → 約 35 ms） |
| manager の画面          | Preact（`vendor/` に同梱。利用者の依存や利用者の Preact とは別）                                                                                                                                                                                                                                    | 利用者のレンダラーと独立させ、配る JS を小さく保つ                                                                                                                                                                                                                                                                                |
| レンダラー              | React・Preact・Vue・Svelte・Lit・hono/jsx・vanilla と、自作の差し込み口（`RendererModule`）                                                                                                                                                                                                         | 主なフレームワークを一通り。どれも args を変えても部品の状態が残るように描き直す                                                                                                                                                                                                                                                  |
| .vue / .svelte          | Bun のバンドラープラグインで変換し、`bunfig.toml` の `[serve.static] plugins` に書く                                                                                                                                                                                                                | dev サーバー（`Bun.serve`）はプラグインを bunfig からしか受け取らない。`build` も同じ所を読めば設定が 1 か所で済む                                                                                                                                                                                                                |
| Solid                   | 今は入れない                                                                                                                                                                                                                                                                                        | Solid 2 の JSX 変換（babel-preset-solid）がまだ rc。安定したら Bun のプラグインとして足す                                                                                                                                                                                                                                         |
| play の道具             | `@soroe/soroe/test` から `storybook/test` と同じ名前で出す（testing-library の dom・user-event・jest-dom、Vitest の expect・spy）。前からの `find` / `type` などは互換のため残す                                                                                                                    | Storybook のストーリーをそのまま持ってこられる。呼び出しは Interactions に記録する。`expect` と `fireEvent` は Storybook の instrumenter と同じく、デバッガが手前で止めるときだけ Promise を返す（だから `await` する。`waitFor` の中では止めない）                                                                               |
| 型と lint               | 厳格な tsconfig と `bun lint --type-aware`。外から来る値は型ガードで絞る                                                                                                                                                                                                                            | ストーリーは利用者が書くもので、何が来るか分からない。`as` で信じずに確かめる                                                                                                                                                                                                                                                     |
| ビルドキャッシュ        | いまは入れない。大規模リポで計測して遅くなったら検討する                                                                                                                                                                                                                                            | 例の静的ビルドは約 60 ms、dev は Bun の HMR が差分だけを束ねる。キャッシュの無効化を誤るほうが害が大きい                                                                                                                                                                                                                          |
| ビジュアルテスト        | PNG の読み書きと比較を自前で持つ。基準画像は OS ごと。CI は PR の base と撮り比べて知らせる                                                                                                                                                                                                         | pngjs・pixelmatch が要らない。OS とフォントで画素が変わる。意図した変更でも差分は出るので、落とさず人が見る                                                                                                                                                                                                                       |
| レンダラーの置き場所    | 組み込みレンダラーはプロジェクトの cache にコピーして束ねる                                                                                                                                                                                                                                         | Soroe をリンクで入れる（workspaces・npm link）と、react / hono が Soroe 側から解決されて 2 つになり、hooks が壊れる。コピーならプロジェクトの 1 つに揃う                                                                                                                                                                          |
| Storybook との合わせ方  | 独自の機能や書き方は作らず、Storybook 9+ の仕様と挙動に合わせる（背景・ビューポートの parameters / globals の形、既定のショートカット、OS に従うライト / ダーク、Interactions のステップ実行）                                                                                                      | 移行する人が覚え直さずに済む。独自の機能は保守の重さに見合わない。ロゴ・ピンクの配色・名前は商標なので使わない                                                                                                                                                                                                                    |
| バージョン              | 0.0.1 から始め、一般公開までパッチ（0.0.x）だけを上げる。一般公開のときに 0.1.0 にする。その前に 0.1.0 のプレリリース（0.1.0-alpha.1 から）で試し、その間も 0.0.x は出せる                                                                                                                          | 公開前は互換を約束しない。マイナーを上げると「機能が安定した」と読まれるため                                                                                                                                                                                                                                                      |
| テストランナー          | `soroe test`。静的ビルドを `Bun.WebView`（Chrome）で開き、`__SOROE__.test(id)` を順に呼ぶ                                                                                                                                                                                                           | Playwright も Vitest も入れずに済む。preview の中で play と axe まで回すので、結果は Storybook の UI と同じ                                                                                                                                                                                                                       |
| a11y                    | axe-core を preview から動的 import。`parameters.a11y.test` は `todo`（既定）/ `error` / `off`                                                                                                                                                                                                      | 使わないカタログは axe（約 680 KB）を読まない。`error` にした所だけテストで落とす                                                                                                                                                                                                                                                 |
| メタフレームワーク      | Next.js・Astro・Nuxt・SvelteKit は「設定のプリセット + bunfig のプラグイン + レンダラーを包むもの」の同じ形で足す。フレームワーク本体は起動しない（Nuxt だけは、入っていれば設定と生成物を読むために `loadNuxt` する。Vite・Nitro は動かさない）                                                    | 部品をフレームワークの外で素早く描くのが目的。ルーターやデータ取得はモックにして、parameters で値を決め、呼び出しは Actions で見る                                                                                                                                                                                                |
| フレームワークのモック  | デコレーターではなくレンダラーを包んで `parameters.<名前>` を渡す                                                                                                                                                                                                                                   | アドオン API と独立させ、利用者のデコレーターの順番に左右されない                                                                                                                                                                                                                                                                 |
| .astro の描画           | サーバー（Astro の Container API）で HTML にし、`<soroe-astro>` が受け取る。静的ビルドは最初の args だけ前もって描く                                                                                                                                                                                | `.astro` はブラウザーでは動かない。hydration と `<script>` は再現しない（アイランドは部品のストーリーで確かめる）                                                                                                                                                                                                                 |
| CSS Modules             | dev だけプラグインで自前に変換する（`src/compile/styles/dev.ts`）                                                                                                                                                                                                                                   | Bun 1.5.0 の dev サーバーは HMR のときに CSS Modules の default import を落とす。Bun が直ったら外す                                                                                                                                                                                                                               |
| フレームワークを 1 つに | Next.js などのプラグインは、Soroe 自身のファイル（レンダラー・モック）が名前で読む react・vue・svelte などをプロジェクトから解決する                                                                                                                                                                | リンクで入れたとき、組み込みレンダラーのコピーだけでは next/link などのモックが Soroe 側の React を読んで 2 つになる。プラグインで解決し直せば、レンダラーもモックもまとめて揃う                                                                                                                                                  |
| Vitest 連携             | Vite のプラグイン（`@soroe/soroe/vitest`）が stories ファイルの末尾にテストの登録を足す。描画は `src/story/run/storyTest.ts` に寄せ、bun test（`@soroe/soroe/bun-test`）と共有                                                                                                                      | ファイルを書き換えずに Storybook の Vitest アドオンと同じ使い心地にできる。テストの枠組みに依存するのは `describe` / `test` だけ                                                                                                                                                                                                  |
| Composition             | 相手の `index.json` を manager で読み、id を `<ref>_<id>`・タイトルを ref の名前の下に入れて自分の index に混ぜる。キャンバスは相手の `iframe.html`                                                                                                                                                 | サイドバー・検索・キー操作・URL がそのまま使える。相手は別のアプリなので、パネル（postMessage）は相手のカタログに任せる                                                                                                                                                                                                           |
| MDX の変換              | 別パッケージの MDX アドオン（`@soroe/addon-mdx`、preset の `mdxCompiler`）に任せる。アドオンは satteri（Rust 製）で変換し、remark / rehype プラグインの指定があれば `@mdx-js/mdx`。結果は JS にして一時フォルダへ                                                                                   | 下の「MDX の計測」を参照                                                                                                                                                                                                                                                                                                          |
| CSS の前処理            | Sass・Less・Stylus と PostCSS は、プロジェクトに入っている本体と設定をそのまま使う（`src/compile/styles`）。使わないプロジェクトの CSS は Bun だけを通る。ほかは自前で持たない。プロジェクトの bunfig.toml `[serve.static] plugins` を dev も build も使う。Tailwind は公式の `bun-plugin-tailwind` | Bun で Tailwind を使う人は既にこの設定を持っている。dev サーバーはプラグインを起動時の bunfig からしか読まないので、dev はこの設定を引き継いだ bunfig を生成して起動し直す                                                                                                                                                        |
| MDX の描画              | 自前の小さな JSX ランタイムで DOM を直接作る。ブロックは DOM を返し、ストーリーはレンダラーで載せる                                                                                                                                                                                                 | React・hono・vanilla のどれでも同じ MDX が動く。利用者のコンポーネントもレンダラーで載せる                                                                                                                                                                                                                                        |

## MDX の計測と判断（2026-12、4 コアのクラウド環境、Bun 1.5.0）

最初は `@mdx-js/mdx` 3.1.1 だけだった。1 ページ数 ms だったが、読み込み（約 35 ms）と最初の 1 ページ（約 50 ms、JIT が温まる前）が build のたびにかかり、ページが増えると build 全体を支配した。Rust 製の MDX コンパイラーと同じ条件で比べた結果、`satteri` に切り替えた。

| 計ったもの（中央値）               | @mdx-js/mdx 3.1.1 | mdxjs-rs 1.0.4（napi を自前ビルド） | satteri 0.11.7 |
| ---------------------------------- | ----------------- | ----------------------------------- | -------------- |
| 読み込み + 最初の 1 ページ（2 KB） | 約 83 ms          | 約 4 ms                             | 約 13 ms       |
| 1 ページ（2 KB、温まった後）       | 3.4 ms            | 0.67 ms                             | 0.10 ms        |
| 大きいページ（57 KB）              | 91 ms             | 24 ms                               | 3.3 ms         |
| `build`：例 + MDX 200 ページ       | 1538 ms           | 378 ms                              | 217 ms         |
| `build`：例だけ（MDX 2 ページ）    | 193 ms            | 127 ms                              | 136 ms         |
| dev の起動（MDX 200 ページ）       | 1606 ms           | 321 ms                              | 165 ms         |

- **satteri を既定にした。** 静的ビルドの 200 ページで、ブラウザーに出る中身が @mdx-js/mdx と全ページ同じだった。GFM と frontmatter は satteri では既定で有効なので切って渡す（Storybook も remark-gfm を足さなければ GFM なし）
- **@mdx-js/mdx は残す。** アドオンの任意の peer。remark / rehype のプラグインは satteri では使えない（独自のプラグイン API）ので、設定に Storybook と同じ `mdxPluginOptions.mdxCompileOptions` があるときは、satteri が入っていても @mdx-js/mdx で変換する
- **mdxjs-rs は使わない。** npm のパッケージが無く（OS 別のバイナリを自前で配ることになる）、2025-06 から更新が無い。今の serde と組むと、そのままではビルドできなかった
- **アドオンにした（ユーザー決定）。** Storybook の docs アドオンと同じく、MDX を使う人だけが `@soroe/addon-mdx` を入れる。Soroe 本体の依存はゼロのまま（MDX を使わない CI は 1 バイトも増えない）。アドオンの依存は satteri（OS 別のバイナリ 3.2〜4.3 MB）。アドオンが無いと `.mdx` は警告を出して外す（Storybook も docs アドオンが無ければ MDX を読まない）。プラグインの指定（`mdxPluginOptions`）は Storybook と同じくアドオンの options に書く。@mdx-js/mdx を入れるより軽い（npm・キャッシュ無し: 104 パッケージ・9.9 MB・約 2.9 秒 → 3 パッケージ・5.0 MB・約 1.0 秒）
- **入れる時間の参考（optionalDependencies で本体と一緒に入れる案を測ったとき）**: MDX が無いプロジェクトでも npm・pnpm・bun とも約 +0.27 秒・+5 MB かかった。アドオンにしたのはこれを MDX を使う人だけに寄せるため
- **satteri の注意点（供給網）。** 0.x で、npm の管理者は 1 人。アドオンの dependencies で `^0.12.0`（0.12 系だけ）にし、上げるときは比較をやり直す（0.12.0 では、リポジトリの Markdown・MDX を GFM あり・なしで変換した 814 通りの出力が 0.11.7 と同じで、変換だけの時間は 2 割ほど短かった）。壊れたら @mdx-js/mdx を入れれば戻れる。satteri は baseUrl を持たないので、相対 import はモジュールの頭（`function _createMdxContent` より前）だけ自前で絶対パスにする
- **Bun のプラグイン（`onLoad`）にしなかった理由**: `Bun.build` にはプラグインを渡せるが、dev サーバー（HTML ルートの束ね）はプラグインを bunfig.toml からしか読まない。利用者の bunfig を書き換えずに dev と build を同じ道にするため、先に JS へ変換してから束ねる形にした
- **一時フォルダに置く理由**: Bun の dev サーバーは node_modules の中を変わらないものとして扱い、`node_modules/.cache` に置くと HMR が効かない

## 本体から分けるものの判断（2026-12-21、Soroe 0.0.1 の tarball で計測）

本体の tarball は gzip 946 KB・展開 4.4 MB。中身ごとの重さを測って、分けるのは a11y だけにした（ユーザー決定）。

| 中身                                                                                                                 | gzip          | 展開   | 判断                                                                                                             |
| -------------------------------------------------------------------------------------------------------------------- | ------------- | ------ | ---------------------------------------------------------------------------------------------------------------- |
| axe-core（a11y）                                                                                                     | 281 KB（30%） | 1.5 MB | **`@soroe/addon-a11y` に分けた。** 毎回のビルド出力にも約 680 KB 乗っていた。Storybook も a11y は別パッケージ    |
| テスト用ライブラリ（Testing Library・expect・userEvent など）                                                        | 173 KB（18%） | 1.3 MB | 本体に残す。Storybook も `storybook/test` を本体に持つ                                                           |
| フレームワーク対応ぜんぶ（React・Vue・Svelte・Lit・Preact・hono、Next.js・Nuxt・SvelteKit・Astro、React 系アドオン） | 86 KB（9%）   | 288 KB | 本体に残す。React などの本体は任意の peer で入らない。分けると CI で取りに行くパッケージが増えて逆に遅くなりうる |
| VRT（`test --visual`）                                                                                               | 17 KB（2%）   | 54 KB  | 本体に残す。依存なし。runner・preview・CLI に組み込まれていて、分けるにはプラグイン API が要る                   |

- フレームワーク分を抜いた tarball を `bun add` で入れ比べても 28 ms → 25 ms、node_modules 5.3 → 4.6 MB で、差は誤差。
- a11y を抜くと React の例のビルド出力は 2,051 KB → 1,372 KB。ビルド時間の差は 10 ms 前後（誤差）。
- 分けたパッケージも本体と同じ版で毎回一緒に出す（ユーザー決定）。

## アドオン API の判断

- **manager の部品は DOM で返す。** アドオンの作者に、同梱の Preact や React を前提にさせない。React などを使いたいアドオンは受け取った要素に自分で載せる
- **組み込みの Controls・Actions などもこの API で登録する。** 本体だけが使える裏口を作らないため。ただし状態（args・play の結果など）は本体の持ち物のまま読む
- **登録先は `globalThis` に置く。** アドオンが別の node_modules の Soroe を読んでも、同じ登録先に届く
- **manager はアドオンの組み合わせごとに束ねる**（1 プロセスで組み合わせごとにキャッシュ）。Bun.build で数十 ms なので、実行時に読み込む仕組みは作らない
- **preview 側は preview ファイルと同じ注釈 + `setup`。** 合わせ方は Storybook の composeConfigs と同じ（decorators などは連結、parameters は深いマージ）

## モックと i18n の判断

- **ネットワークのモックは MSW を入れずに fetch / XHR を差し替える。** Service Worker は配る場所（静的ビルドのパス）と登録の待ちが要り、iframe ごとの切り替えも遅い。書き方（`http` / `HttpResponse` / `graphql`）だけ MSW に合わせ、移行は import 先を変えるだけにする
- **handler はアドオンの loader で有効にする。** ストーリーの loaders より先に走るので、loaders の中の fetch もモックされる
- **モジュールのモックはバンドラーのプラグインで import の行き先を変える。** 実行時に差し替える方法（ESM の名前束縛は書き換えられない）は無い。`sb.mock` の呼び出しは Storybook と同じく静的に読む
- **dev は生成した bunfig で自分を起動し直す。** Bun の dev サーバー（HTML ルート）はプラグインを起動時の bunfig の `[serve.static]` からしか読まない。モックのプラグインとストーリーの HMR のプラグイン（`src/compile/indexer/storyHot.ts`）をプロジェクトのプラグインの前後に足す。起動し直す分（数十 ms）より、部品を保存するたびのページの読み直し（約 200 ms）を消すほうを取った
- **docs ページはストーリーを順に描く。** モックはページ全体で 1 つなので、並べて描くとストーリー同士のモックが混ざる。描画のあとに 1 タスク待って、マウント直後の fetch までは各ストーリーのモックで動かす
- **i18n は `globals.locale` に寄せる。** 翻訳ライブラリには依存せず、decorator で `globals.locale` を読めば i18next などにもつなげる。`lang` / `dir` はアドオンが合わせる

## できていること

- CSF3 と CSF Factories（`definePreview` → `meta.story`、`.extend`・`.test`）: meta / story / args / argTypes / decorators / loaders / play / parameters / tags / includeStories / excludeStories / CSF2 の関数ストーリー
- Controls（型からの推測、`table.category`、リセット）、Actions、Interactions（段ごとの結果とステップ実行）、Code（ソースの断片）
- Docs ページ（自動）と Markdown の単独ページ、JSDoc の説明
- MDX の docs ページ（`@soroe/soroe/blocks` の Meta・Title・Subtitle・Description・Primary・Canvas・Story・Stories・ArgTypes・Controls・Source）。`<Meta of>` で自動の Docs と差し替え
- テストランナー（`soroe test`）、Accessibility タブ（axe-core）
- ビジュアルリグレッションテスト（`soroe test --visual`）: 基準画像・差分画像・HTML レポート・ジョブのサマリー、マスク・複数ビューポート・許容値。CI は PR の base と撮り比べる
- ビジュアルテストを他ツール（Chromatic・Playwright・Vitest・Argos・Lost Pixel・test-runner）と比べて足したもの: modes（Chromatic と同じ形。`parameters.chromatic` も読む）・アンチエイリアスの無視・2 枚続けて同じになるまで撮り直す・同じバイトなら即合格・ignoreSelectors・cropToViewport・media のエミュレーション・`isVisualTest()`・使われない基準画像の検出・複数タブで並列（`--max-workers`）。入れないもの: 外部サービスでの承認 UI、Chrome 以外のブラウザ
- meta / story の `globals`（ツールバーの値を固定）、beforeEach・afterEach・beforeAll・play の `mount`、argTypes の `if`（条件つき表示）と `mapping`、`storySort`、ストーリー単位の tags（`!test`）
- ツールバー: 背景とグリッド（`globals.backgrounds = { value, grid }`）・アウトライン・ビューポート（`globals.viewport = { value, isRotated }` と `parameters.viewport.options`）・ズーム・globalTypes
- アドオン API（[addons/](./addons/index.md)。Storybook の `addons.register` / `addons.add` / フックと同じ形）と、measure（組み込み）・pseudo-states・themes・links・design・i18n（`addons` に書いて入れる。MSW は msw-storybook-addon と同じ API の同梱アドオン）。devtools だけは Storybook に無い独自のアドオン（ブラウザの DevTools にある要素の検査・メディア特性のエミュレーション・Console をカタログの中に。ユーザーの希望による例外で、書いた人にだけ入る）
- モジュールのモック（`sb.mock` / `mocks`・`__mocks__`・automock・`mocked()`）、`fn()` の mockReturnValue / mockResolvedValue など
- ソースの表示: 色付け・行番号、`docs.source` の type / transform / language / format
- URL に args と globals を残す、Storybook 既定のキーボード操作、OS に従うライト / ダーク
- dev: HMR、index の作り直し、エラーの帯、設定ファイルの読み直し
- 静的ビルド、`preview` コマンド、`init` コマンド
- ポータブルストーリー（`composeStories`）で単体テストに使う
- Next.js・Astro・Nuxt・SvelteKit（モック・エイリアス・環境変数・CSS Modules・Tailwind v4）
- ストーリーを Vitest（`@soroe/soroe/vitest`）と bun test（`@soroe/soroe/bun-test`）のテストとして回す
- Composition（`refs`）: 別の Soroe / Storybook の静的ビルドをサイドバーに並べる

## Storybook との対応

Chromatic との連携は入れない（決定済み）。見た目の比較は自前で手元と CI で回す。最新版との細かい差は [STORYBOOK-PARITY.md](./STORYBOOK-PARITY.md) にまとめる。

| Storybook の機能                                                                      | ここでは                                                                                                                                                                        |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CSF3 / CSF2、args・argTypes・decorators・loaders・parameters・tags                    | ある                                                                                                                                                                            |
| beforeEach・afterEach・beforeAll・mount、argTypes の if / mapping、storySort、globals | ある                                                                                                                                                                            |
| Controls・Actions・Interactions・ツールバー（背景・グリッド・ビューポート・globals）  | ある（背景・ビューポートは Storybook 9 の形、Interactions はステップ実行つき）                                                                                                  |
| 既定のキーボードショートカット                                                        | ある（about / shortcuts のページ、ショートカットの変更、F6 のランドマーク移動、エディタで開く も）                                                                              |
| URL の args / globals の書き方                                                        | ある（Storybook と同じ `key:value;` 形式。`!null`・`!hex()`・`!date()` なども）                                                                                                 |
| index.json                                                                            | ある（`v: 5`、story の `subtype`、docs の `storiesImports`、タグは既定の `dev`・`test`・`manifest` と preview の `tags` を足す。Docs ページは `autodocs` タグが付いたときだけ） |
| サイドバーの開閉                                                                      | ある（選んだストーリーを含むコンポーネントも閉じられる）                                                                                                                        |
| Autodocs、Markdown ページ、MDX ページとドキュメントブロック                           | ある（Controls ブロックで値を変えると、ページの上のストーリーを描き直す）                                                                                                       |
| test-runner、a11y アドオン                                                            | ある（`soroe test`、Accessibility タブ）                                                                                                                                        |
| ポータブルストーリー（composeStories）                                                | ある                                                                                                                                                                            |
| 静的ビルド・HMR                                                                       | ある                                                                                                                                                                            |
| Vitest アドオン（ストーリーを Vitest で回す）                                         | ある（`@soroe/soroe/vitest`。bun test 用に `@soroe/soroe/bun-test`）                                                                                                            |
| Composition（別の Storybook を束ねる）                                                | ある（`refs`。ref のストーリーではパネルを相手のカタログで使う）                                                                                                                |
| アドオン API、measure・pseudo-states・themes・links・design                           | ある（[addons/](./addons/index.md)。Storybook と同じ形で、render は DOM を返す）                                                                                                |
| MSW アドオン（`parameters.msw`）、`sb.mock` / automock、i18n のロケール切り替え       | ある（MSW は本物の msw と、msw-storybook-addon と同じ API の同梱アドオン）                                                                                                      |
| Next.js・Nuxt・SvelteKit などのフレームワーク（`@storybook/nextjs` など）             | ある（[get-started/frameworks/](./get-started/frameworks/index.md)）。Astro もある（Storybook には無い）                                                                        |
| Preact・Vue・Svelte・Lit・Angular のレンダラー                                        | ある（.vue / .svelte と Angular は Bun のプラグイン）                                                                                                                           |
| Solid などのレンダラー                                                                | 無い（`RendererModule` を書けば足せる）                                                                                                                                         |
| ビジュアルテスト（Chromatic の比較の部分）                                            | ある（`soroe test --visual`）                                                                                                                                                   |
| Chromatic との連携                                                                    | 入れない                                                                                                                                                                        |
| Tailwind CSS（Vite のプラグイン）                                                     | ある（v4。bunfig.toml の `bun-plugin-tailwind`）                                                                                                                                |

## 次にやること（優先順）

1. **E2E を CI に入れる**: いまは手元の Playwright で確かめている（Controls・Actions・play・Docs・MDX・HMR・状態の保持・7 つのレンダラー）。`soroe test` は CI で回している
2. **Solid のレンダラー**: Solid 2 の JSX 変換が安定したら、Vue・Svelte と同じくプラグインつきで足す
3. **大きなリポジトリでの計測**: ストーリーが数千のとき、インデクサが重ければ Rust（napi）に差し替える。MDX は上の計測の目安で mdxjs-rs に替える
4. **npm への公開**: `version` を上げて main に入れると GitHub Actions が公開する（[RELEASE.md](RELEASE.md)）。いまは TypeScript のまま Bun で動かす前提。Node でも使うなら束ねたものを出す
5. **0.1.0 で見せないアドオン**: スライド・画面遷移図・画面の組み立て・Baseline は npm に出していないので、ドキュメントとショーケースから外した
   （2026-12-28）。コードと試験は `packages/addon-*` に残してある。出すときは、ページ・画像・ショーケースの題材をコミット `70fb13a2` から戻す
6. **一旦外したデザインとの比較**: `soroe figma pull` と、デザインパネルの「ストーリーに重ねる」「差分」は、Figma でデザインを作らない
   いまは出番が少なく、本物の Figma でも試していないので外した（2026-12-28）。隣に並べて出す部分は残してある。戻すときは、コミット `89f702f6` から
   `src/figma/`・`src/ui/addons/design/`・その試験・`docs/addons/bundled/design.md` と訳を取り出し、Figma の本物のファイルで先に試す
