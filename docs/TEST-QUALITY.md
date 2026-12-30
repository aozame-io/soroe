# テストの質の点検

カバレッジ 90% は「その行が動いた」ことしか言わない。結果を本当に確かめているか（壊したら落ちるか）を、
わざと小さなバグを入れて調べている。直したものは、それぞれの節と同じ PR に入っている。

- [7 回目（2026-12-30、6 回目より後に入った機能と Firefox）](#7-回目2026-12-306-回目より後に入った機能と-firefox): 要素パネル・コードの編集・比較・検索・公開のスクリプトと、時々落ちる試験
- [6 回目（2026-12-23、5 回目より後に入った機能と CI）](#6-回目2026-12-235-回目より後に入った機能と-ci): 新しい 80 ファイルと、CI のログ・飛ばす条件・npm の包み
- [5 回目（2026-12-22、アドオン）](#5-回目2026-12-22アドオン): 組み込みと別パッケージのアドオン全部。ブラウザでも触った
- [4 回目（2026-12-22、packages/ui に後から足した部品）](#4-回目2026-12-22packagesui-に後から足した部品): 全 72 種類がそろった時点
- [3 回目（2026-12-22、Preact の画面と packages/ui）](#3-回目2026-12-22preact-の画面と-packagesui): 書き直した画面と、デザインシステムの部品
- [2 回目（2026-12-22）](#2-回目2026-12-22): 1 回目より後に増えた 60 ファイル
- [1 回目（2026-12-21）](#1-回目2026-12-21): 主要な 24 ファイルと、E2E・全ストーリー試験

## 7 回目（2026-12-30、6 回目より後に入った機能と Firefox）

### 7 回目のまとめ

- 6 回目より後に入った機能（要素パネル・コードタブの編集・比較・検索の窓・意味で探すアドオン・公開のスクリプト・
  `soroe preview` が応答する相手の制限など）の 83 ファイルに、わざとバグを入れた。**868/1,142（76%）**。
- **製品のバグを 5 つ見つけて直した。** 2 つはブラウザで触って、2 つは気づかれなかった変異のまわりを読んで、1 つは CI で時々
  落ちた試験を追って見つけた。
- **`scripts/release/releasePackages.ts` には試験が 1 つも無かった**（0/14）。npm に出ている版を読み、足りないものだけを出すと決める所で、
  間違えると公開が途中で止まる。
- Firefox で画面が固まる不具合（PR 652 で直した）は、毎日の実行でしか見つからなかった。**Firefox でだけ落ちた試験を、PR でも回す**
  ようにした。

### 7 回目に見つけたバグ

- コードタブ: 1 行のコードが途中で終わっていると、「2 行目」のエラーと出た。Soroe が後ろに足した部分の位置だった
- コードタブ: 欄を空にすると、`Unexpected token ')'` という、書いていない文字のエラーが出た
- 要素パネル: プロパティを足す途中に Esc を押すと、書きかけの値が画面に反映されて残った。欄が消えるときの `blur` が追加の合図になっていた
- 要素パネル: 選んだ行で Enter を押しても書き始められなかった。ツリーが先に Enter を受け取り、その先のコードは一度も動いていなかった
- ツールバー: メニューのボタンを押している間にツールバーが描き直されると、開いた直後に閉じた。押し終わるのを待って入れ替える
  新しいメニューが、押す前の「閉じた」状態で作られていた。Firefox の E2E（`addonDevtools.spec.ts`「文字を大きくする」）が CI で
  1 回落ちたのも、これが原因と見ている（その回のログに描き直しの記録は無い）。Chromium でも同じ順に起こすと必ず起きた

### 7 回目に直した、時々落ちる試験

- `tests/compat/compatUi.test.ts`「styled, css, keyframes…」: 20 ミリ秒だけ待って見ていた。出るまで待つ
- `tests/addons/slides/addonSlidesPreview.test.ts`: スライドの読み込みを待たずに見ていた
- `tests/addons/devtools/devtoolsInspect.test.ts`「the description waits…」: 本物の時計で待つ長さを測っていた。時計を差し替えた
- 1 つ目は CI で落ちた回のログから原因を読んだ。手元では再現できていない

### 7 回目の測り方

- `mutate.ts` は、`import('../../src/…')` やパスの文字列で読むだけの試験を「import していない」と数えていた。
  読んでいるファイルとして数えるように直した（6 回目に「道具の側の限界」と書いたもの）。
- 1 ファイルにつき 14 個。6 回目までの 25 個より粗いので、率はそのまま比べられない。
- Firefox で選んだ 4 本が PR 652 の不具合を見つけることは、直しを外して確かめた（4 本とも落ちる。戻すと 4 本とも通る）。
- ブラウザでは、要素パネルとコードタブを同時に使う、Controls で変えてから戻す、作り直す、読み直す、比較に切り替える、を試した。
  Firefox では、要素パネル・コードタブ・比較・検索・書き出しの E2E を回し、29 本が通った。

### 7 回目に試験を足したファイル

| ファイル                                         | 前    | 後    | 足した試験                                                         |
| ------------------------------------------------ | ----- | ----- | ------------------------------------------------------------------ |
| `scripts/release/releasePackages.ts`             | 0/14  | 55/60 | npm の応答ごとに出すもの・待つもの・止まるもの                     |
| `src/ui/addons/devtools/elements/bar.tsx`        | 4/14  | 12/14 | 選ぶ言葉と届く値、狭いときの名前                                   |
| `src/ui/addons/devtools/elements/codeField.tsx`  | 6/14  | 12/14 | 候補の一覧、日本語の変換中のキー、カタログのショートカットとの区別 |
| `src/ui/addons/devtools/elements/panes.tsx`      | 4/14  | 11/14 | 3 つ並べたときの境の向き                                           |
| `src/ui/addons/devtools/elements/follow.ts`      | 7/14  | 13/14 | 何の変化を聞くか、やめたら聞かないこと                             |
| `src/ui/addons/devtools/elements/frame.ts`       | 9/14  | 13/14 | 枠の位置と、離れたあとに残らないこと                               |
| `src/ui/addons/devtools/elements/manager.ts`     | 8/14  | 12/14 | 別の要素を選んだときの欄、変更が 1 つ残ったときの差分              |
| `src/ui/addons/devtools/elements/valueField.tsx` | 9/14  | 12/14 | Esc で戻る値、書きかけで離れたときの値                             |
| `src/ui/manager/review/compareTold.ts`           | 9/14  | 13/14 | もう片方の画面に、変わった分だけを伝えること                       |
| `src/ui/manager/review/changes.ts`               | 9/14  | 12/14 | ストーリーごとの変わり方の印                                       |
| `src/ui/manager/search/searchRows.ts`            | 10/14 | 13/14 | 名前の並び順（同じ名前、前が同じ、途中にある、グループ）           |
| `packages/addon-semantic-search/src/embedAll.ts` | 10/14 | 13/14 | worker が失敗したら、ビルドを待たせずに止めること                  |

`releasePackages.ts` の後だけは、変異を 60 個に増やして測った。残りは、同じ動きになる変異と見た目の値が多い。

### 7 回目に残したもの

- 版を上げる PR では Safari のエンジンの全部が回るが、Firefox の全部は回らない（毎日の実行が見る）。
- プロセスを起こす試験の多いファイル（`serveStatic`・`reportStyle`）は、15 分で測り終わらなかった。
- 手元で負荷を強くかけると、時間の上限で落ちる試験が 3〜5 本ある（パッケージを入れる試験など）。CI では落ちていない。
- 比較のスライダーの上では、要素パネルの「検査」で要素を選べない。スライダーがポインターを受け取るため。

## 6 回目（2026-12-23、5 回目より後に入った機能と CI）

### 6 回目のまとめ

- 5 回目より後に入った機能（画面遷移図・ピン留めのメモ・デザインの重ね表示・描き込み・部品の一覧・文字の大きさ・
  モードごとの試験・MCP など）の 80 ファイルに、わざとバグを入れた。**1,425/1,843（77%）**。
- 試験そのものより、**試験の回し方に穴があった。** CI が緑でも見えていなかったものが 4 つある（次の節）。
- **製品のバグを 2 つ見つけた。** 1 つはブラウザで触って、もう 1 つは CI に足した検査が最初の 1 回で見つけた。
  変異で見つけたバグは、今回も無い。

### 6 回目に見つけた、CI の穴

- **Safari のエンジン（WebKit）の E2E が、39 回中 7 回、再試行で通っていた。** `retries: 2` なので緑のまま。
  成功したジョブのログにある `N flaky` を数えて見つけた（Chromium は 39 回中 0 回）。どちらも製品ではなく試験の側で、
  途中の画面を 1 回だけ見ていた。
  - `keyboard.spec.ts`「フォーカスの輪が窓の中に見える」: WebKit は、フォーカスした要素を見える所まで送るのを少し後に回す
  - `phone.spec.ts`「指で押せる大きさ」: ツールバーが道具を「…」へ移すために並べ直している途中の形を見ていた
  - 直した後、WebKit で 60 回中 0 回
- **PR で E2E を飛ばす条件が、E2E が動かすコードまで外していた**（`src/server/tools`・`src/server/manifest`・`src/server/coverage`・
  `src/server/skills`・`src/compile/frameworks` の共通部分・Preact のレンダラー）。飛ばしたジョブは必須チェックを通る。
  `tests/repo/ciPaths.test.ts` が、外した場所を外のファイルが import していないかを見張る。
- **カバレッジの下限が、`packages/` の TypeScript を見ていなかった**（約 140 ファイル）。見るようにした。90% 未満は無かった。
- **`mise run test:manifest-mcp` が、どのワークフローでも回っていなかった。** ストーリーの試験のジョブに足したら、
  最初の 1 回でバグを見つけた（次の節）。

### 6 回目に見つけたバグ

- マニフェストで、複数の型のどれかを取る props（`string | ((page: number) => string)`）の型が、Storybook の MCP
  ライブラリで `|` と空に読まれた。Soroe UI の `Pagination` が最初の 1 件。`value` は enum のメンバーにだけ書く
- 同じ要素にメモを 2 つ付けると、ピンがぴったり重なって 1 つに見えた。少しずつずらして並べる

### 6 回目の測り方

- `bench/mutation/mutate.ts` が main で動かなくなっていた（`exports` に条件つきの項目が入って落ちる）。`bench/` は
  型検査の外なので、誰も気づけなかった。直した。
- 動的に読まれるファイル（`packages/addon-baseline/src/manifest.ts`・`packages/addon-flow/src/preset.ts`）は
  「どの試験も import していない」と出て測れない。試験はあるので、道具の側の限界。
- npm の包みを、6 つとも pnpm で入れて動かした（`soroe init`・ESLint のルール・`soroe test`・`soroe build`）。動いた。
  CI の導入の試験（`tests/checks/install.ts`）が見ているのは、6 つのうち本体と MDX アドオンの 2 つ。

### 6 回目に試験を足したファイル

| ファイル                              | 前    | 後    | 足した試験                                                       |
| ------------------------------------- | ----- | ----- | ---------------------------------------------------------------- |
| `src/ui/preview/play/run.ts`          | 11/25 | 23/25 | step ごとの状態・深さ・時間、デバッガーが止まる所、やめた後      |
| `src/ui/addons/design/layOver.ts`     | 11/25 | 23/25 | 差の表示がページの地を塗ること、背景のあるページでは塗らないこと |
| `src/ui/addons/pinNotes/pins.ts`      | 11/23 | 23/25 | ピンの位置、窓の端での寄せ方、同じ要素の 2 つ目                  |
| `packages/addon-flow/src/layout.ts`   | 9/25  | 14/25 | ひし形から出る線の角度、ラベルの分の間、ラベルが線の上にあること |
| `packages/addon-flow/src/page.ts`     | 17/25 | 20/25 | シナリオを選ぶと、通らない画面と線だけが薄くなること             |
| `src/ui/addons/draw/laser.ts`         | 13/25 | 19/25 | 軌跡が古いほど細く薄いこと、動いていない点を足さないこと         |
| `src/ui/addons/draw/bar.ts`           | 17/25 | 25/25 | 道具 9 つの名前と、選んだ道具が preview に届くこと               |
| `src/ui/addons/devtools/sizeSteps.ts` | 16/25 | 22/25 | ブラウザごとの段、段に無い値を 100% の次に出すこと               |
| `src/server/runner/modeRuns.ts`       | 16/25 | 19/25 | ダークだけ・テーマだけ・スマホの幅だけで落ちるストーリー         |
| `src/server/runner/visualRunner.ts`   | 12/25 | 17/25 | スクリーンショット 1 枚ごとに出す行                              |

残した穴は、見た目の値（文字の幅の見積もり、線の曲がり）と、同じ動きになる変異が多い。

### 6 回目に残したもの

- ~~CI の E2E は `retries: 2` で、揺れを隠す~~。同じ PR で Playwright の `failOnFlakyTests` を入れた。やり直して通った試験が
  1 本でもあれば、その回は赤くなる。入れる前に、Chromium（532 本）と WebKit（276 本）を CI と同じ設定で 3 回ずつ回し、
  揺れは 0 本だった。
- CI の導入の試験を、6 つの包み全部に広げること。
- main の CI は、次の push が来ると前の回が取り消される（47 回中 12 回）。その回の結果は残らない。
- `部品/Tree › Thousands` が 15 秒の制限で 1 回落ちた（47 回中 1 回）。再現していない。
- `tests/frameworks/sveltekit/sveltekitDocs.test.ts` の 1 本は、何も確かめていない。
- 測っただけで試験を足していないもの: `preview/controller`・`draw/layer`・`draw/hands`・`preview/docs`・`imageDiff`・
  `manager/review` など。
- 触っていないもの: 本物の Safari と iPhone、画面を組み立てるアドオン、レビューのページ。

## 5 回目（2026-12-22、アドオン）

### 5 回目のまとめ

- 組み込みの機能（Controls・背景・計測・ハイライトなど）と、`src/ui/addons`・`packages/addon-*` のアドオンを全部、
  2 つの方法で調べた。わざと入れたバグに試験が気づくか（69 ファイル・1,502 体）と、ブラウザで本当に動くか
  （Chromium。ライトとダーク、英語・日本語・中国語、幅 390px と 1600px）。
- 最初は **1,092/1,502（73%）**。弱かった 25 ファイルに試験を足し、**313/549（57%） → 498/558（89%）** に上げた
  （直したコードの分だけ、体の数が少し変わっている）。
- **製品のバグを 7 つ見つけた。7 つとも、ブラウザで触って見つけたもの。** 試験は「組み立てた結果」を見ていて、
  「続けて使う」「2 つを同時に使う」「読み直す」を見ていなかった。

### 5 回目に見つけたバグ

- 擬似クラスのメニューが、1 つ選ぶたびに閉じた。`src/ui/addons/stayOpen.ts` にまとめて直した
- 要素の検査をオンにしたまま計測をオンにすると、2 つの表示が重なった
- React Router のパネルの URL が、画面を移った後に `/users/42??tab=about` になった（元のアドオンと同じ動きだったが、直した）
- デザインのパネルで、画像がパネルの幅に引き伸ばされた
- テーマのメニューが、ドキュメントのページに無かった（Storybook にはある）
- カタログを読み直すと、MSW のモックがときどき効かず、本物の通信に行った。前のページが Service Worker を外すのと、
  新しいページが同じものを受け取るのが重なると起きる。続けて読み直すと 30 回中 18 回、直した後は 40 回中 0 回
- 擬似クラスと表示環境のメニューが、窓の右にはみ出した。ツールバーの作り直し（PR 214）で直した

### 5 回目の測り方

- `bench/mutation/mutate.ts` が、`packages/addon-*` とその `exports` をたどれるようにした。
- E2E は点数に入っていない。`examples/react` に入っていないアドオンは、`e2e/fixtures/addons` のカタログに集め、
  `e2e/addonsBundled.spec.ts` で 1 つずつ、使う人の操作を通して見る。MSW は続けて 6 回読み直す。

### 5 回目に試験を足したファイル

| ファイル                                                      | 前    | 後    | 足した試験                                                    |
| ------------------------------------------------------------- | ----- | ----- | ------------------------------------------------------------- |
| `packages/ui/page/marks.ts`                                   | 7/25  | 24/25 | 測った線・面・数字の位置、画面の端での寄せ方                  |
| `packages/ui/page/scales.ts`                                  | 9/25  | 25/25 | 目盛りと数字の位置（スクロール中、縮小中）、ポインターの印    |
| `packages/ui/page/overlay.ts`                                 | 12/25 | 23/25 | margin・border・padding・中身の箱の位置、ラベルの置き場所     |
| `src/ui/addons/measure/preview.ts`                            | 9/23  | 19/23 | オン・オフ、docs ページでは出ないこと、読み込み中に切ったとき |
| `packages/ui/page/matchMedia.ts`                              | 9/25  | 23/25 | 知らせる相手とその時、外した後に何も残らないこと              |
| `packages/ui/page/inspect.ts`                                 | 10/25 | 21/25 | 吹き出しの 1 行ずつ、変数が多いとき                           |
| `packages/ui/page/pointer.ts`                                 | 10/25 | 23/25 | 文字の上と横での色、ストーリーにクリックが届かないこと        |
| `src/ui/addons/pseudoStates/preview.ts`                       | 13/25 | 21/25 | 効く要素、後から描かれた要素、終わった後の片付け              |
| `src/ui/addons/design/manager.ts`                             | 16/25 | 25/25 | 種類ごとの見せ方、同じデザインを読み直さないこと              |
| `src/ui/addons/themes/index.ts`                               | 17/25 | 22/25 | クラスと属性の付け外し                                        |
| `packages/addon-a11y/src/run.ts`                              | 17/25 | 24/25 | 調べる範囲（`context`）、`runOnly` と `config` の重なり       |
| `src/ui/preview/highlight/highlightMenu.ts`                   | 12/25 | 23/25 | メニューの位置・重なり・アイコン                              |
| `src/ui/preview/highlight/highlights.ts`                      | 16/25 | 23/25 | スクロールの追いかけ、後片付け                                |
| `src/ui/preview/highlight/highlightBoxes.ts`                  | 17/25 | 24/25 | 固定の要素とページの座標                                      |
| `src/ui/addons/reactRouter/components/StoryRouter.tsx`        | 8/18  | 13/18 | 最初の読み込み中の表示。残りは `future` の受け渡しなど        |
| `src/ui/addons/reactRouter/hooks/useRouteObjectsDecorator.ts` | 18/25 | 23/25 | 入れ子のルートと、後から読むルート                            |

点検の途中で main に入った `packages/addon-baseline` も測った（11 ファイル、208/263 = 79%）。弱かった `checkStory.ts` は
16/25 → 21/25、`lookup.ts` は 10/15 → 13/15 になった（`tests/addons/baseline/addonBaselineStory.test.ts`）。上のまとめの数には入れていない。

残した穴は、同じ動きになる変異（すでに空のものを片付ける、早い return）と、見た目の値が多い。

## 4 回目（2026-12-22、packages/ui に後から足した部品）

3 回目の後（PR 164 より後）に `packages/ui` に足した部品と、変えたファイルを測った（48 ファイル・959 体。PR 180 まで。
全 72 種類の部品がそろった時点）。

- **673/959（70%） → 876/959（91%）。** 足した試験は `tests/uiStates`・`uiListStates`・`uiCalendars`・`uiMoves`・`uiInputs` の 5 ファイルと、
  `uiKeys` の追加分。
- 製品のバグは見つからなかった。弱かったのは動きよりも、クラスと ARIA で見せている状態（選んだ印、使えない印、必須、誤り）と、
  部品が取らずに残すキー（ショートカット、外のダイアログの Escape）。
- 点数は PR 180 が入った時点のコードのもの。その後に PR 185 が日付の欄を作り直した（`partsField` など）。そちらはまだ測っていない。
- 残した穴は、同じ動きになる変異（既定値を空にする、`<` と `<=` で結果が同じ）、アイコンの名前（型検査が止める）、
  SVG の寸法（`viewBox` や `100%`）がほとんど。絵の見た目は本物の Chrome の試験（`packages/ui/tests`）で見る。それは点数に入っていない。

| ファイル（`packages/ui/jsx/lib/`） | 前    | 後    | 足した試験                                                                       |
| ---------------------------------- | ----- | ----- | -------------------------------------------------------------------------------- |
| `options.tsx`                      | 11/25 | 25/25 | キーのある項目・選んだ項目・使えない項目の見分け、グループ、見える所まで送ること |
| `month.tsx`                        | 15/25 | 25/25 | 今日の印、月を送るボタンが止まる所、ブラウザのショートカットを取らないこと       |
| `datePicker.tsx`                   | 10/25 | 21/25 | 欄の状態（必須・誤り・使えない）、選ぶと閉じること                               |
| `calendar.tsx`                     | 18/25 | 24/25 | 期間の両端の印、2 日目を選ぶ間の見せ方、同じ日を 2 回選んだとき                  |
| `slider.tsx`                       | 12/25 | 22/25 | 塗る幅、両端が重なったときに戻せること                                           |
| `tree.tsx`                         | 15/25 | 24/25 | 選んだ項目と開いた項目の印、開けない項目を開かないこと                           |
| `richSelect.tsx`                   | 15/25 | 24/25 | Escape が一覧だけを閉じ、外のダイアログに届かないこと                            |
| `input.ts`                         | 13/24 | 22/24 | 同じ値を入れ直しても、書きかけの日付が消えないこと                               |
| `command.tsx`                      | 13/25 | 21/25 | 見つからないとき、開き直すと先頭に戻ること、日本語入力の Enter                   |
| `reorder.ts`                       | 16/25 | 24/25 | Escape とブラウザの中断で、ドラッグをやめること                                  |
| `sortableList.tsx`                 | 18/25 | 25/25 | 真ん中を越えたら入れ替わること、フォーカスの行き先                               |
| `dataTable.tsx`                    | 18/25 | 25/25 | 「すべて選ぶ」の半分の印、並べ替えの矢印、数字の列                               |
| `listNav.ts`                       | 20/25 | 25/25 | 文字で探すときに一周すること                                                     |
| `listBox.tsx`                      | 18/25 | 24/25 | 取るキーと残すキー、フォーカスしたときの始まり                                   |
| `pagination.tsx`                   | 18/25 | 24/25 | 最初と最後のページ、新しいタブで開く操作を取らないこと                           |
| `dropZone.tsx`                     | 18/25 | 24/25 | 落とした後の見た目、同じファイルを選び直せること                                 |
| `data.tsx`                         | 15/22 | 21/22 | コピーした印と、それが消えること                                                 |

## 3 回目（2026-12-22、Preact の画面と packages/ui）

### 3 回目のまとめ

- Soroe の画面を Preact で書き直し、部品を `packages/ui` に移した後に測った（66 ファイル・1,036 体。PR 164 が入った時点のコード）。

| 範囲                                         | ファイル | 前             | 後             |
| -------------------------------------------- | -------- | -------------- | -------------- |
| 画面（`src/ui/manager` の JSX と、その土台） | 33       | 425/644（66%） | 532/646（82%） |
| 部品（`packages/ui` の `jsx` と `src`）      | 33       | 244/392（62%） | 359/392（92%） |

- **製品のバグを 1 つ見つけて直した。** 設定画面の「Documentation」が、npm に無い名前（`soroe`）のページを指していた。
  リンク先を空にしても試験が落ちなかったことで気づいた。今はドキュメントのサイトを開く。
- 部品のうち `Stack`・`Table`・`Card` はどの試験も描いておらず、`Menu` と `Icon` は本物の Chrome の試験
  （`packages/ui/tests/jsx.test.ts`）でしか描いていなかった。
- 残った穴の多くは、アイコンの名前と大きさを空にしたもの（名前は型検査が止める）と、既定値を空にしても同じ見た目になるもの。

### 3 回目の測り方

- `bench/mutation/mutate.ts` が `packages/ui` と、package.json の `imports`（`#ui/jsx` など）をたどれるようにした。
  前は `#ui` から先が見えず、使っている画面の試験が選ばれなかった。
- `packages/ui/tests/jsx.test.ts` は部品をその場でコンパイルして開くので、どのファイルを読むかを import からたどれない。
  点数には入っていない。
- `src/ui/manager/sidebar/sidebarDraw.tsx` は入れていない。終わらない繰り返しになる変異があり、時間内に測り終えられなかった。

### 3 回目に試験を足したファイル

画面ごと起動する試験では入りにくい状態は、部品だけを描いて確かめる（`tests/support/stage.ts`）。

| ファイル                                   | 前    | 後    | 足した試験                                                              |
| ------------------------------------------ | ----- | ----- | ----------------------------------------------------------------------- |
| `src/ui/manager/toolbar/toolbar.tsx`       | 7/25  | 17/25 | 設定で隠すこと、docs ページに出さないもの、投げた道具を飛ばすこと       |
| `src/ui/manager/slot.ts`                   | 14/25 | 23/25 | Preact の描画とアドオンのノードの入れ替わり（後片付け、状態を残すこと） |
| `src/ui/manager/ui.ts`                     | 7/18  | 20/20 | ブランドの画像とリンク、トーストの時間                                  |
| `src/ui/manager/sidebar/sidebarMenu.tsx`   | 10/25 | 18/25 | ショートカットの表示、区切り線、`enableShortcuts: false`                |
| `src/ui/manager/settings/settingsPage.tsx` | 10/24 | 18/24 | 選んである言語、「自動」に戻すこと、Documentation のリンク先            |
| `src/ui/manager/testing/testBar.tsx`       | 13/25 | 21/25 | 実行中・開閉・999 件超えの表示                                          |
| `src/ui/manager/testing/testView.tsx`      | 16/25 | 23/25 | クラッシュ・見張り中・行のメニューでの違い                              |
| `src/ui/manager/review/reviewPage.tsx`     | 18/25 | 23/25 | 一覧に無いストーリー                                                    |
| `packages/ui/jsx/lib/menuButton.tsx`       | 0/13  | 12/13 | 名前、開くボタン、そろえる側                                            |
| `packages/ui/jsx/lib/stack.tsx`            | 0/11  | 7/11  | 向き・間・位置                                                          |
| `packages/ui/jsx/button.tsx`               | 7/21  | 17/21 | 色、ダイアログを開く・閉じる、新しいタブのリンク                        |
| `packages/ui/jsx/toolbar.tsx`              | 12/22 | 22/22 | 押された状態、使えない状態                                              |
| `packages/ui/jsx/toolSelect.tsx`           | 14/25 | 24/25 | 名前と値、開くキー                                                      |
| `packages/ui/jsx/menu.tsx`                 | 17/25 | 24/25 | 項目の役割、チェックの印、Escape                                        |
| `packages/ui/jsx/tabs.tsx`                 | 18/25 | 25/25 | 中身との結び付け                                                        |
| `packages/ui/src/toolbar.ts`               | 8/16  | 16/16 | アドオンが使う DOM 版（JSX 版と同じ約束）                               |
| `packages/ui/src/toolSelect.ts`            | 17/25 | 22/25 | 同上。残りは一覧の位置                                                  |

## 2 回目（2026-12-22）

### 2 回目のまとめ

- 1 回目の後の 1 日で増えたファイルのうち、論理の多い 60 ファイルを測った。**1,493 体のうち 1,128 体（76%）を検出。**
  1 回目の主要ファイル（80%）より少し低い。
- 弱かった 18 ファイルに試験を足して同じ変異を当て直し、**282/443（64%）→ 368/443（83%）** に上がった（下の表）。
- **製品のバグは見つからなかった。** 見つかったのは試験の穴だけ。
- 残った穴は、結果が変わらない変更か、文言・見た目の値か、ほかの試験（`mise run test:nuxt` の本物の Nuxt など）が見ているところが大半。

### 測り方で変えたこと

- **変えた行を実際に通る試験だけを回す。** 最初に試験ファイルを 1 つずつカバレッジ付きで回し、行ごとに「どの試験が通るか」を覚える。
  前は、そのファイルを読む試験を全部回していた。別のプロセス（CLI・Chrome）を起こす試験は、カバレッジに出ないので最後に必ず回す。
- 並べて回すときは、チェックアウトの写しを作り、`unshare -n` でネットワークを分ける（ポートがぶつからない）。
  `git worktree` は、場所に頼る試験が落ちるので使えない。

### 試験を足したファイル

| ファイル                               | 前    | 後    | 足した試験                                                                                                  |
| -------------------------------------- | ----- | ----- | ----------------------------------------------------------------------------------------------------------- |
| `src/compile/styles/postcssConfig.ts`  | 17/25 | 23/25 | ワークスペースの根で探すのを止めること、`true` / `false` / 名前付き export の設定、プラグインが持つ PostCSS |
| `src/compile/styles/resolve.ts`        | 14/25 | 20/25 | フレームワークと tsconfig の別名、`.import.sass` / `.css` の順                                              |
| `src/compile/styles/sass.ts`           | 14/25 | 18/25 | `.css` は CSS として読むこと、`sass-embedded` を先に使うこと                                                |
| `src/story/run/portable.ts`            | 20/25 | 23/25 | 前の `run()` の呼び出しの記録を忘れること、要素を渡さない描画                                               |
| `src/server/manifest/documented.ts`    | 13/25 | 19/25 | Vue の `<script setup>` の説明とスニペット                                                                  |
| `src/ui/manager/testResults.ts`        | 13/25 | 25/25 | 結果ごとの印・件数・言葉、押したときに開くストーリーとパネル、カバレッジの円                                |
| `src/ui/manager/testing/testWidget.ts` | 18/25 | 22/25 | 実行中の印、絞り込みが終わる条件、a11y のエラーの読み上げ                                                   |
| `src/ui/manager/sidebar/rowMenu.ts`    | 14/25 | 16/25 | 矢印キーを取るのは開いている間だけ。残りはキー操作の細部                                                    |
| `src/ui/addons/tagBadges/badge.ts`     | 13/25 | 19/25 | 吹き出しの位置、ボタンになる条件、短い表示。残りは見た目の値                                                |
| `src/server/dev/changeDetection.ts`    | 18/25 | 20/25 | 走査中に来た変更はもう 1 回だけ走査すること、閉じた後は送らないこと                                         |
| `src/server/testWidget/controller.ts`  | 16/25 | 22/25 | 見張り中・一部だけの実行・取り消しでのカバレッジの扱い                                                      |
| `src/compile/docgen/svelteSource.ts`   | 16/25 | 22/25 | 既定値、推論した型、`@typedef`                                                                              |
| `src/story/svelteCsf/runtime.ts`       | 16/25 | 20/25 | 前の値に戻った状態も送ること、説明と parameters の合成                                                      |
| `src/server/status/serverChannel.ts`   | 19/25 | 21/25 | テスト画面のメッセージがサーバーに届くこと                                                                  |
| `src/compile/indexer/csfIndexer.ts`    | 20/25 | 22/25 | `.test()` の項目のタグと親                                                                                  |
| `src/server/coverage/html.ts`          | 8/18  | 17/18 | 行ごとの番号・回数・色、古いページを消すこと                                                                |
| `src/server/tools/inspect.ts`          | 17/25 | 18/25 | globals を渡すこと。残りは文言と後片付け                                                                    |

### 試験を足さなかったところ

| ファイル                                                                     | 検出      | 理由                                                                              |
| ---------------------------------------------------------------------------- | --------- | --------------------------------------------------------------------------------- |
| `src/compile/frameworks/nuxt/projectPlugin.ts`                               | 12/25     | 本物の Nuxt で回す `mise run test:nuxt`（CI）が通る道で、ユニットの点数には出ない |
| `src/compile/frameworks/nuxt/project.ts`                                     | 16/25     | 同上。残りは読み直しの間隔（20 ms）など                                           |
| `src/compile/docgen/classMembers.ts` / `customElement.ts` / `cemArgTypes.ts` | 17〜18/25 | 省けるはずの早い return と、書き方の違いの細部                                    |
| `src/server/project/graph.ts`                                                | 18/25     | 拡張子の一覧とキャッシュ                                                          |
| `src/compile/styles/compile.ts`                                              | 18/25     | キャッシュと警告のログ                                                            |
| `src/compile/frameworks/nextjs/nextConfig.ts` / `src/server/dev/devPages.ts` | 19/25     | 失敗したときの伝え方、HTTPS の中継                                                |

そのほかのファイルは 72〜96%（18〜24/25）だった。

## 1 回目（2026-12-21）

ユニットテスト（`bun test`）と E2E（Playwright、`examples/apps` の全ストーリー試験）について調べた。

### 1 回目のまとめ

- **ユニットテストは概ねしっかりしている。** 975 本・`expect` 3,347 回、`skip` / `only` / `todo` は無い
  （`--https` の 1 本だけ openssl が無い環境で `skipIf`）。expect を 1 回も呼ばない試験は、ストーリーを描画するだけの 6 本と
  ESLint の RuleTester（node:assert で判定）だけ。スナップショットに頼った試験も無い。
- **ミューテーション試験（わざと埋めた小さなバグを試験が見つけるか）では、主要 24 ファイル・561 体のうち 446 体（80%）を検出。**
  弱かったのは設定の読み取り（`tagsOptions` 50%、`config` の既定値と renderer の自動判別）、`storySort`（65%）、
  画像比較 `imageDiff`（52%）。前の 3 つと PNG・`argTypes.if` は試験を足して直した。
- **E2E の判定は具体的**（URL・クラス・テキスト・CSS まで見ている）。弱い判定 3 か所と、**負荷が高いと揺れる試験 1 本**
  （ビルド側で 9 回に 1 回ほど落ちた）を直した。CI は `retries: 2` なので、この揺れは今まで隠れていた。
- **`examples/apps`（7 フレームワークの全ストーリー試験）では、a11y の検査が実は 1 つも走っていなかった。**
  a11y を `@soroe/addon-a11y` に分けたとき（PR 64）、この 7 つの設定にアドオンが入っていなかったため。
  アドオンを足し、`a11y.test: 'error'` にした（今は違反 0 件。1 フレームワーク 0.5 秒ほど増える）。

### やり方

#### ユニットテスト

- 静的な洗い出し: `skip` / `only` / `todo` / 固定の `sleep`、`toBeDefined()` などゆるい判定の数、expect を呼ばない試験
  （`bun test --reporter=junit` の `assertions="0"`）。
- ミューテーション: [bench/mutation/](../bench/mutation/mutate.ts)。ファイルごとに演算子や真偽値・条件・戻り値などを 1 か所だけ変え
  （乱数は種固定で 25 体まで）、そのファイルを（src 経由も含め）読む試験だけを `--bail` で回す。
  Stryker は bun test 用のランナーが無く、全試験（約 90 秒）を変異ごとに回すことになるので使わなかった。
  `tests/runner/runner.test.ts`（約 1 分）は runner 以外では外した。

```sh
bun bench/mutation/mutate.ts src/shared/csf/storySort.ts src/server/visual/png.ts   # 結果は bench/mutation/results/
```

「生き残った」変異は、試験の穴か、結果が変わらない変更（キャッシュの上限、速い道と遅い道が同じ答えになるなど）のどちらか。
点数より生き残りの中身を読む。

#### E2E

- spec 15 本を読み、判定の弱いところを探した。
- `--repeat-each 3` で全体（dev とビルド、507 本）を回して揺れを探した。直した後は 507 本すべて通過。
- `soroe test --cwd examples/apps/<各フレームワーク>` を回し、何を確かめているかを見た。

### ミューテーションの結果（直す前）

| ファイル                            | 検出     | 生き残りの主な中身                                                                                                        |
| ----------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------- |
| `src/shared/options/tagsOptions.ts` | 10/20    | 型の違う値を捨てる処理がまったく試されていなかった → **直した**                                                           |
| `src/server/visual/imageDiff.ts`    | 13/25    | 片方にしか無い領域（色が一致すると見逃す）→ **直した**。アンチエイリアス判定の細部、速い道                                |
| `src/server/build/builder.ts`       | 16/25    | `managerMode: 'react'` でのプラグインの選び分け、出力が無いときのエラー                                                   |
| `src/ui/preview/controller.ts`      | 16/25    | `runEffects`・beforeEach の片付けの保存（E2E では通る。ユニットでは見ていない）                                           |
| `src/shared/csf/storySort.ts`       | 13/20    | `*` の無い order、短いタイトルが先、親のストーリーと子コンポーネントの並び → **直した**                                   |
| `src/ui/manager/api.ts`             | 17/25    | `togglePanel` などの切り替え、`resetArgs` の引数、`once`                                                                  |
| `src/story/testing/spy.ts`          | 14/20    | 配列の引数への追加を見張る処理                                                                                            |
| `src/server/dev/server.ts`          | 18/25    | 空いているポートを「次の番号」から探すこと（試験は「大きい」しか見ていない）、監視から外すフォルダ                        |
| `src/story/run/csfFactories.ts`     | 19/25    | `.extend()` で args / globals がレコードでないとき                                                                        |
| `src/server/config/config.ts`       | 20/25    | `managerMode` の既定値、renderer の自動判別（vue など）、manager ファイルの候補 → **直した**                              |
| `src/compile/indexer/indexer.ts`    | 20/25    | ストーリーのソースの取り出し（`sources`）、`docs.defaultName` の細部                                                      |
| `src/story/run/compose.ts`          | 16/20    | `Untitled` の既定タイトル、`parameters.actions` がレコードでないとき                                                      |
| `src/shared/csf/argTypes.ts`        | 22/25    | `if: { eq }` が一致しない場合 → **直した**                                                                                |
| `src/server/visual/png.ts`          | 23/25    | Paeth フィルタの左上の画素（試験の画像が一次関数で、どの予測でも同じ値になっていた）→ **直した**                          |
| そのほか 10 ファイル                | 84〜100% | `csf`・`csfSource`・`mdx`・`storiesSpec`・`serialize`・`annotations`・`statusStore`・`refs`・`staticDirs`・`storyContext` |

直した後に同じ変異を当て直し、上で「直した」としたものはすべて落ちることを確かめた（`tagsOptions` は 6/6 など）。

### 直したもの

ユニットテスト

- `tests/build/configDefaults.test.ts`（新規）: 設定が何も無いときの既定値、package.json からの renderer 判別（6 種・devDependencies・
  React が preact/compat より先・react-dom が無ければ React ではない）、manager ファイルの 4 候補、
  `tags` と `stories` の読み取り（型の違う値を捨てる）。
- `tests/indexer/features.test.ts`: `storySort` に 4 本（`*` の無い order、前方一致のタイトル、親と子の並び、method の違い）、
  `argTypes.if` の `eq` / `neq` の不一致と、`false` に一致する場合。
- `tests/runner/png.test.ts`: フィルタの試験画像を一次関数でない値にした（Paeth の誤りが見えるように）。片方にしか無い領域を、
  黒や透明でも差分として数えること。
- `tests/frameworks/nextjs/nextjsMocks.test.ts`: `mise run check`（ほかのタスクと並んで回る）で 1 回、試験の後に React の scheduler が
  `window is not defined` を出して落ちた。happy-dom を外す前に React の残りの仕事を待つ（`compat*.test.ts` と同じ形）。
- `tests/docgen/docgenPackages.test.ts`: 1.1 秒の固定 `sleep` の後に「キューが空」と確かめていたのを、空になるまで待つ形に
  （キューは 1 秒後に動き出すので、遅い CI では 0.1 秒の余裕しか無かった）。

E2E

- `manager.spec.ts`「Enter で開き Escape で消す」: **揺れの原因**。Enter で開くストーリー（LoginForm / Invalid Submit）の play 関数が
  preview の入力欄に打ち込むので、検索欄に `fill` した直後にフォーカスを取られ、Escape が preview に届くことがあった。
  play の完了（Interactions タブの印が passed）を待ってから続けるようにした。直した後、3 回繰り返しで 0 件。
- `manager.spec.ts`「一致なしで空の表示」: 項目が 0 件であることしか見ていなかったので、`No stories match your search.` も確かめる。
- `addonA11y.spec.ts`「Jump to element」: 押した後を何も確かめていなかったので、要素が点滅する（強調の animation）ことを確かめる。
  続く「強調を消すと 0 件」は、点滅が 3.5 秒残るせいで既定の待ち（5 秒）ぎりぎりで通っていたので、待ちを 10 秒にした。
- `addonA11y.spec.ts`「タブを開くまで axe を読まない」: 描画が見えた直後に判定していて、少し遅れて読む不具合を見逃し得たので、
  通信が落ち着くまで待ってから確かめる。

全ストーリー試験（`mise run test:apps`）

- `examples/apps/*/soroe.config.ts` に `@soroe/addon-a11y`、`src/preview.*` に `a11y: { test: 'error' }`。
  ボタンのラベルを消すと `button-name` などで落ちることを確かめた。

### 残したもの（気づいたが、この PR では直していない）

- ~~`storySort` が Storybook と違うところ~~（数字の並び・`*` の後ろの入れ子・`configure` の既定・`includeNames`・`locales`）は
  次の PR で Storybook 11.0.7 の実装どおりに直した。
- **CI の E2E は `retries: 2`。** 揺れは通ってしまうので気づけない。Playwright の `failOnFlakyTests` か、
  レポートの flaky を定期的に見ることを検討する。
- `examples/apps/hono` の全ストーリー試験が 1 回だけ 1 件落ちた（設定を変えた直後の 1 回目）。その後 6 回は再現しなかった。
- ユニットで弱いまま残したもの: 上の表の `builder`（React 互換モードのプラグイン）、`client/manager/api`、`spy`、
  `server` のポート探し、`preview/controller`（E2E では動いているが、ユニットでは片付けや effect の呼び出しを見ていない）。
- 固定の `sleep` は他に `compat*.test.ts`（React の後片付けを待つ 100 ms）と `watchProject.test.ts`（30 / 100 ms）にある。
  今は揺れていないが、遅い環境で揺れたら最初に疑う所。
