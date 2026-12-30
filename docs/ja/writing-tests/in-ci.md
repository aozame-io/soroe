# CI でのテスト

`soroe test` はカタログ全体のテストランナーです。カタログをビルドしてヘッドレス Chrome で開き、ストーリーごとに、描画し、
play 関数と `.test()` を実行し、アクセシビリティ検査をします。ストーリーごとに 1 行を出力し、1 つでも失敗すればコード 1 で
終了します。

```sh
bunx soroe test             # every story
bunx soroe test button      # only stories whose id or title contains "button"
bunx soroe test --visual    # also compare screenshots (see Visual tests)
```

Chrome は `--browser <path>`、環境変数 `BUN_CHROME_PATH`、Bun の自動検出のどれかで見つけます。`!test` タグの付いた
ストーリーは飛ばします。

ストーリーはブラウザーの複数のページで同時に実行します。ページの既定の数は、Storybook の test-runner と同じく CPU 数 − 1 です（CPU が 2 つなら 2）。
`--maxWorkers <n>` で変えられます（`--maxWorkers 1` で 1 つずつ）。

テストするストーリーが 1 つも無いと、`soroe test` はコード 1 で終了します。`stories` を書き間違えたまま CI が成功するのを防ぐためです。
まだストーリーの無いパッケージでは `--passWithNoTests` を付けてください。`--shard` の一部や `--changed` で対象のストーリーが無いときは、
付けなくても成功します。

## GitHub Actions {#github-actions}

```yaml
name: UI tests
on: [push, pull_request]
jobs:
  stories:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: oven-sh/setup-bun@v2
        with: { bun-version: 1.5.0 }
      - run: bun install --frozen-lockfile
      - run: bunx soroe test
```

GitHub の Ubuntu ランナーには Chrome が入っています。ほかのイメージでは、Chrome か Chromium を入れて `BUN_CHROME_PATH` を
設定してください。

## 変更に関わるストーリーだけを試す {#only-what-changed}

大きなカタログでも、1 回の変更に関わるストーリーはたいてい一部だけです。`--changed` を付けると、そのストーリーだけを実行します。
`--visual` と一緒にも使えます。

```sh
bunx soroe test --changed               # stories that your uncommitted changes concern
bunx soroe test --changed origin/main   # also what the branch committed since it forked from main
```

変更したファイルを、直接か、コンポーネント・スタイルシート・画像を通して読み込んでいるストーリーが対象です。すべてのストーリーに影響しうる
変更なら、全部を実行します。設定ファイル、プレビューとそれが読み込むもの、ローカルのアドオン、`package.json` とロックファイル、
`tsconfig.json`、静的ファイルのフォルダのほか、コードではなくどのストーリーも読み込んでいないプロジェクト内のファイル（フォントや JSON など）が
当てはまります。理由になったファイルは出力に表示されます。

見つけられない変更が 2 つあります。実行時に組み立てたパスで読み込むファイルと、ほかのコンポーネントにも当たるグローバルなスタイルです。
そのため、プルリクエストでは `--changed` を使い、main ブランチではすべてのストーリーを試してください。

```yaml
name: UI tests
on:
  push: { branches: [main] }
  pull_request:
jobs:
  stories:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
        with: { fetch-depth: 0 } # the history, to compare with the base branch
      - uses: oven-sh/setup-bun@v2
        with: { bun-version: 1.5.0 }
      - run: bun install --frozen-lockfile
      - if: github.event_name == 'pull_request'
        run: bunx soroe test --changed "origin/$GITHUB_BASE_REF"
      - if: github.event_name == 'push'
        run: bunx soroe test
```

## 複数のマシンに分ける {#several-machines}

ストーリーが数千個あるカタログは、複数のマシンで同時に試せます。`--shard <part>/<parts>` はストーリーの一部だけを実行します。
Vitest や Storybook の test-runner にある同じ名前のフラグと同じです。

```yaml
jobs:
  stories:
    runs-on: ubuntu-latest
    strategy:
      matrix: { part: [1, 2, 3, 4] }
    steps:
      - uses: actions/checkout@v7
      - uses: oven-sh/setup-bun@v2
        with: { bun-version: 1.5.0 }
      - run: bun install --frozen-lockfile
      - run: bunx soroe test --shard ${{ matrix.part }}/4
```

どのストーリーもちょうど 1 つの部分に入り、部分ごとのストーリーの数の差は 1 個以内です。ストーリーは順番に 1 個ずつ配るので、
重いコンポーネントのストーリーはすべての部分に散らばります。絞り込みの文字列と `--changed` が先にストーリーを選び、選ばれたものを
部分に分けます。ストーリーが 1,260 個あると、19 秒の実行が 4 台のそれぞれで 6 秒になります。インストールとビルドはマシンごとに
行うので、数秒で試し終わるカタログは速くなりません。

それぞれの部分は自分のストーリーだけを報告します。`--visual` では、どのストーリーも使わない基準画像を報告しません。
`--coverage` に入るのは、その部分が実行した分だけです。

## ビルドできるかを確かめる {#check-the-build}

変更のたびに実行するのは、次のどれか 1 つで足ります。

| コマンド              | ビルドできるかを確かめる | ストーリーを実行する | Chrome | 残るファイル |
| --------------------- | ------------------------ | -------------------- | ------ | ------------ |
| `soroe test`          | はい                     | はい                 | 必要   | 無し         |
| `soroe build --check` | はい                     | いいえ               | 不要   | 無し         |
| `soroe build`         | はい                     | いいえ               | 不要   | カタログ     |

`soroe test` は、最初に同じビルドを一時フォルダで実行し、終わったら消します。カタログの UI とアドオンも含むので、
`--check` で失敗するカタログはテストでも失敗します。

変更のたびに `soroe test` を実行しない場合でも、カタログをビルドできることは確かめておきましょう。ブラウザーは要らず、
ファイルも残りません。

```yaml
name: Catalog
on: [push, pull_request]
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: oven-sh/setup-bun@v2
        with: { bun-version: 1.5.0 }
      - run: bun install --frozen-lockfile
      - run: bunx soroe build --check
```

ファイルを残すビルドは、[公開するとき](../sharing/publish.md#hosting)など、必要なときだけにします。
[この確認で見つかるものと見つからないもの](../api/cli.md#check-the-build)も参照してください。

## 速度 {#speed}

CI のジョブで一番時間がかかるのは、普通はカタログではなくツールのインストールです。小さなカタログの静的ビルドは 1 秒もかかりません。
インストールの時間を短くするには、次の 2 つの方法があります。

- 上の例のように `oven-sh/setup-bun` を使います。Soroe は `PATH` にある Bun で動きます。
- ジョブに Node.js しか無ければ、Soroe がダウンロードした Bun を置くフォルダをキャッシュします。

```yaml
- uses: actions/cache@v6
  with:
    path: ~/.cache/soroe
    key: soroe-bun-${{ runner.os }}-${{ runner.arch }}-${{ hashFiles('package-lock.json') }}
- run: npm ci
- run: npx soroe test
```

### Vue・Svelte・MDX のコンパイルキャッシュ {#vue-svelte-and-mdx-the-compile-cache}

Soroe は `.vue`、`.svelte`、`.mdx` ファイルのコンパイル結果を `node_modules/.cache/soroe/compile` に残し（Storybook の webpack
ビルダーも `node_modules/.cache` を同じように使います）、そのファイル、それが読んだファイル、ロックファイルが変わっていなければ
再利用します。Vue や Svelte のストーリーが 600 個あると、ビルド時間の大部分がコンパイルです。4 コアではキャッシュ無しで
3〜5 秒のビルドが 0.5〜1 秒になります。React、Preact、Lit、HTML、hono/jsx のカタログにはこの方法でコンパイルするものが無いので、
ビルド時間はキャッシュがあっても無くても同じです。例外は `next/font/google` を使う Next.js のカタログです。
[フォントのスタイルシート](../get-started/frameworks/nextjs.md#fonts)もここに残るので、取得し直さずに済みます。

React、Preact、hono/jsx のカタログでは、ストーリーがパッケージ（`node_modules` のデザインシステムなど）から import する
コンポーネントの docgen もここに残ります。残した結果を使う前に、Soroe は docgen が読んだファイルをすべて読み直し、探して
見つからなかったファイルをすべて探し直し、import を解決し直します。1 つでも前と違えば、そのコンポーネントを読み直します。
そのため、パッケージを更新しても、パッチを当てても、ワークスペースでビルドし直しても、残した結果が古くなることはありません。
デザインシステムのコンポーネントが 190 個あると、0.9 秒のビルドが 0.6 秒になります。最初のビルドは速くなりません。ファイルを
書き出す分だけ 5% ほど遅くなります。フォルダを残さない CI では毎回この分だけ遅くなるので、環境変数 `CI` があるときは、
すでにあるファイルは使い、書き出すのは `SOROE_COMPILE_CACHE=on` のときだけです。下のようにフォルダをキャッシュするときは、
ビルドのステップに設定してください。ストーリーがプロジェクト自身のコンポーネントを import するカタログには、残すものが
ありません。

コンパイル結果を次の CI の実行でも使うには、フォルダをキャッシュします。

```yaml
- uses: actions/cache@v6
  with:
    path: node_modules/.cache/soroe/compile
    key: soroe-compile-${{ github.sha }}
    restore-keys: soroe-compile-
- run: bunx soroe build
  env:
    SOROE_COMPILE_CACHE: 'on'
```

ビルドは使わなかった項目を取り除くので、フォルダの大きさは増え続けず、ビルド 1 回分に収まります。キャッシュ無しでビルドするには、
`SOROE_COMPILE_CACHE=off` を設定します。

## CI からカタログを公開する {#publishing-the-catalog-from-ci}

[公開](../sharing/publish.md)を見てください。

<!-- translated from: 73fb05dda6ce -->
