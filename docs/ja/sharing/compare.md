# 変更前後の比較

_0.0.3 より後に追加（[新着情報](../whats-new.md)）。_

デザインレビューのために、変更前のストーリーを今のストーリーと見比べられます。画像ではなくどちらも本物のストーリーなので、
クリックや入力をしたり、大きさを変えたりできます。変更前の同じカタログ（たとえば main ブランチをビルドしたもの）の
アドレスを指定します。

![スライダーで比べているバナー。左が変更前、右が変更後で、上に表示の切り替えボタンがある](../../images/ja/compare.webp)

<video src="../../images/ja/compare.mp4" controls muted loop playsinline preload="metadata" aria-label="バナーの上でスライダーを動かし、「並べる」と「差分」に切り替える動画"></video>

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  compare: { url: 'https://design.example.com/main', title: 'main' },
});
```

`compare: 'https://…'` とも書けます。`title` が無ければ、画面には「変更前」と出ます。設定すると、すべてのストーリーの
ツールバーに**変更前後を比較**ボタンが出ます。

## 3 つの見方 {#the-three-views}

![同じバナーを並べて表示したところ。左が変更前、右が変更後](../../images/ja/compare-side-by-side.webp)

- **スライダー**: 2 つを重ねて表示します。線をドラッグするか、線にフォーカスして矢印キーで動かします（Shift で大きく、
  Home と End で端まで）。**変更前**か**変更後**をクリックすると、そちらだけを表示します。
- **並べる**: どちらもキャンバス全体と同じ幅で描画し、半分の大きさに縮めて表示します。そのため、レスポンシブなレイアウトは
  比較していないときと同じに見えます。小さなコンポーネントは拡大するか、小さいビューポートを選んでください。2 つ並べて
  収まる大きさなら縮めません。
- **差分**: 同じところは黒くなります。少しずれただけでも、そこから後ろがすべて明るく表示されます。変化の大きさを判断するためではなく、
  変化が始まる場所を探すのに使ってください。

変更前のほうにも、同じ args、globals（テーマやロケールなど）、ビューポート、拡大率が適用され、スクロールも一緒に動きます。
アドレスに `compare=slider`、`compare=side`、`compare=diff` を付けるとその見方で開くので、**リンクをコピー**を使えば、
見ているとおりの画面をレビューする人に渡せます。

## 過去のいくつかの時点と比べる {#several-points-in-the-past}

_0.0.5 より後に追加（[新着情報](../whats-new.md)）。_

あるリリースやコミットから何が変わったかを見るには、`compare` にリストを書きます。項目 1 つが過去のカタログ 1 つです。

```ts file=soroe.config.ts project=points
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  compare: [
    { url: 'https://design.example.com/main', title: 'main' },
    { url: 'https://design.example.com/v2.0', title: 'v2.0' },
    { url: 'https://design.example.com/v1.0', title: 'v1.0' },
  ],
});
```

比較は最初の項目で開きます。**変更前**の隣のリストでほかの時点に切り替えられます。見方、args、スクロールの位置は
そのままです。選んだ時点はアドレスの `compareWith=` に入るので、コピーしたリンクは同じ時点で開きます。アドレスに入る名前は
タイトルから作られ、`v2.0` は `compareWith=v2-0` になります。

コマンドラインでは `--compare` を繰り返し、アドレスの前にタイトルを書きます。

```sh
bunx soroe build -o review --compare main=./main --compare v2.0=./v2.0
```

最初の `=` の前がタイトルになります。ただし `/`・`:`・`?`・`#` のどれかを含むときはタイトルになりません。`=` を含む相対アドレスは
`./` で始めてください。

カタログは選ばれたときに初めて読み込まれます。

### それぞれの時点から変わったストーリー {#what-changed-since-each-point}

[変わったストーリーの一覧](#the-stories-that-changed)も選んだ時点に合わせて変わります。それぞれのカタログがどの git の ref から
ビルドされたかを、設定の `ref` で指定します。`--compare` と同じ順に `--review` を 1 つずつ書いても指定できます。

```ts file=soroe.config.ts project=refs
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  compare: [
    { url: './main', title: 'main' },
    { url: './v2.0', title: 'v2.0', ref: 'v2.0' },
  ],
});
```

この設定で `soroe build --review origin/main` を実行すると、ref のあるカタログごとに一覧が 1 つ書き出されます。1 つ目は
`origin/main` から、2 つ目は `v2.0` から変わったストーリーの一覧です。レビューのページには比較と同じ時点のリストが出ます。
サイドバーは選んだ時点のストーリーに印を付け、ページから開いたストーリーはその時点と比べられます。ref の無いカタログを選ぶと、
一覧が無いことがページに出ます。一覧には git の履歴が要るので、書き出すのは `--review` を付けたときだけです。

### すべてのリリースと比べる {#every-release}

どのリリースとも比べられるようにするには、リリースごとに専用のアドレスでカタログを 1 度だけ公開し、そのまま残しておきます。
手元のカタログが持つのはアドレスのリストだけなので、リリースが増えても大きくなりません。設定は TypeScript なので、
git のタグから新しい順にリストを作れます。

```ts file=soroe.config.ts project=releases
import { defineConfig } from '@soroe/soroe';

const tags = await Bun.$`git tag --list 'v*' --sort=-v:refname`.text();
const releases = tags.split('\n').filter((tag) => tag !== '');

export default defineConfig({
  compare: [
    { url: 'https://design.example.com/main', title: 'main' },
    ...releases.map((tag) => ({
      url: `https://design.example.com/${tag}`,
      title: tag,
      ref: tag,
    })),
  ],
});
```

新しいタグは、設定を変えなくても次のビルドでリストに入ります。ビルドにはタグが要ります。GitHub Actions では、
`actions/checkout` に `fetch-depth: 0` を付けて取得してください。

### 過去のカタログをビルドする {#building-the-catalogs-from-before}

過去のカタログを Soroe がビルドすることはありません。カタログごとに、そのコミットの依存関係が要るためです。リリースのたびに
カタログを公開しているなら、そのアドレスを `compare` に書けば、何もビルドせずに済みます。公開していないなら、ref ごとに
別のフォルダへ取り出して、そこでビルドします。ビルドは出力先のフォルダを空にするので、今のブランチを先にビルドします。

```sh
bunx soroe build -o review \
  --compare main=./main --review origin/main \
  --compare v2.0=./v2.0 --review v2.0
for ref in origin/main v2.0; do
  git worktree add "../at-${ref##*/}" "$ref"
  (cd "../at-${ref##*/}" && bun install && bunx soroe build -o "$OLDPWD/review/${ref##*/}")
done
bunx soroe preview -o review
```

どれもカタログ 1 つ分なので、アップロードするフォルダは時点 1 つにつきビルド 1 回分だけ大きくなります。タグの中身は
変わりません。CI ではタグのカタログをコミットをキーにしたキャッシュに置くと、ビルドし直すのは今のブランチと `main` だけに
なります。

### 古いバージョンで作ったカタログ {#catalogs-of-older-versions}

公開したカタログはビルドしたときのまま残るので、手元より古いバージョンの Soroe で作られていることがあります。
ビルドし直す必要はありません。0.0.1 以降のどのバージョンのカタログとも比べられます。Soroe を変更するたびに、
公開済みのバージョンでビルドしたカタログを相手に試験しています。

_0.1.0-beta.1 より後に追加（[新着情報](../whats-new.md)）。_ カタログは、どのバージョンで作られたかを `index.json` に記録します。
自分の変更とは別の理由で左右が違うかもしれないときは、ストーリーの上のバーに次のどちらかが出ます。

- **渡せなかった args がある。** 別のオリジンにあるカタログには、アドレスで args を渡します。アドレスでは `<` や `/` など
  一部の文字を渡せません。0.1.0-alpha.10 より前にビルドしたカタログは、日本語など ASCII 以外の文字も受け取りません。
  どの args でも比べられるようにするには、カタログを同じオリジンで配信してください。
- **相手のカタログのほうが新しい。** 手元の Soroe が知らないバージョンで作られています。

## プルリクエストで使う {#for-a-pull-request}

ベースブランチとプルリクエストを 1 つのフォルダにビルドし、プルリクエストのほうからベースブランチのほうを指します。`--compare` を使うと、設定を変えずに
アドレスを指定でき、`--review` を使うと[変わったストーリーの一覧](#the-stories-that-changed)が付きます。

```sh
bunx soroe build -o review --compare ./before --review origin/main
git worktree add ../base origin/main
(cd ../base && bun install && bunx soroe build -o "$OLDPWD/review/before")
bunx soroe preview -o review
```

プルリクエストのほうを先にビルドしてください。ビルドすると、出力先のフォルダが空になるためです。

`review/` を静的ホスティングに置けば共有できます。相対アドレスは、カタログ自身のページを起点に解決されます。

## 変わったストーリーの一覧 {#the-stories-that-changed}

_0.1.0-alpha.4 より後に追加（[新着情報](../whats-new.md)）。_

![「変わったストーリー」のページ。新しいストーリーの小さなプレビューが並び、その下に変更されたストーリーが続く](../../images/ja/review.webp)

`soroe build --review <ref>` を使うと、その git の ref から分かれたあとにブランチで変わったストーリーを並べたレビューページが
カタログの `?path=/review/` に付きます。プルリクエストからこのページにリンクしてください。

- **新規**、**変更**、**関連**のストーリーが縮小表示で並びます。「変更」に入るのは、変わった
  コンポーネント自身のストーリーです。それが無いときは、そのコンポーネントを直接使うストーリーが入ります。「関連」に入るのは、
  変わったコンポーネントをほかのものの中で使っているストーリーです。
- クリックすると、比べる相手のカタログがあれば、上の比較画面でストーリーが開きます。ストーリーの上に出るバーで、ほかのストーリーへ
  順に進めます。
- サイドバーでも同じストーリーに印が付き、新しいものと変更されたものだけに絞り込めます。

一覧は、指定した ref からファイルのどの部分が変わったかと、それぞれのストーリーが何を使っているか（スタイルシートも含む）から
作ります。ストーリーがインポートしている名前までたどるので、`components/index.ts` から `Button` だけを読み込むストーリーは、`Badge` が
変わっても並びません。コメント、型、整形だけの変更では、何も並びません。`customElements.define()` のようにファイルの読み込み時に動く処理が
変わったときは、そのファイルを読み込むすべてのストーリーが並びます。

並ぶのは、見た目が変わった**可能性がある**ストーリーです。変わったコンポーネントを使っていても、変わった部分が画面に出ていないことも
あります。実際に見た目が変わったストーリーを知るには、
[ベースブランチと比べるビジュアルテスト](../writing-tests/visual-testing.md#comparing-against-the-base-branch-instead)を実行します。

プレビューファイル、プレビューファイルが使っているもの、設定のどれかを変えると、すべてのストーリーが変わる可能性があります。このときは
カタログ全体を並べず、そのファイルの名前をページに出します。どのストーリーからもインポートされていないコンポーネントとスタイルシートが
変わったときも、名前を出します。

git には、ブランチが分かれたところまでの履歴が必要です。GitHub Actions では、`actions/checkout` に `fetch-depth: 0` を付けて
取得してください。履歴が無いと、ビルドがエラーで止まります。

## 制限 {#limits}

- [コンポジション](./composition.md)と同じく、相手のカタログは `index.json` へのクロスオリジンのリクエストを許可している
  必要があります。Soroe の開発サーバーと `soroe preview` は許可しています。
- 新しく追加したり名前を変えたりして相手のカタログに無いストーリーでは、そのことを知らせ、今のものだけを表示します。
  合成したカタログのストーリーとドキュメントページは比較できません。
- 関数のようにアドレスに書けない args は、変更前のほうでは元の値のままです。
- 上の `before` フォルダのように同じオリジンにあるカタログは、こちらのスクロールと同時に動きます。Soroe でビルドしたものなら、
  別のストーリーに移るときも読み込み直しません。別のオリジンにあるカタログは、ストーリーごとに読み込み直し、スクロールにも少し遅れて付いてきます。
  この場合に一緒にスクロールするには、両方のカタログが Soroe 0.0.4 以降のものである必要があります。それより古いバージョンや Storybook のビルドとは、
  別々にスクロールします。ストーリーの中にあるスクロール領域は、いつも別々に動きます。

<!-- translated from: daab5b1c24c2 -->
