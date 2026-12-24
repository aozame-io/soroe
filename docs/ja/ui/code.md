# コードと変更点

`@soroe/code` は、コードを Soroe UI の見た目で表示します。言語ごとに色を分け、行番号を付けます。2 つの文章のどこが変わったかも表示できます。独立したパッケージなので、コードを出さないアプリには何も増えません。

> `@soroe/code` はまだ npm にありません。名前を登録したあとの最初の版から入ります。それまではリポジトリの `packages/code` にあります。

```sh
bun add @soroe/code @soroe/ui
```

```tsx file=src/Source.tsx live=330
import { CodeViewer } from '@soroe/code/react';

const text = `type Item = { price: number; count: number };

/** The sum of a basket, in the smallest unit of the currency. */
export function sumOf(items: readonly Item[]): number {
  let sum = 0;
  for (const { price, count } of items) sum += price * count;
  return sum;
}
`;

export default function Source() {
  return <CodeViewer name="src/price.ts" text={text} marked={[6]} />;
}
```

Preact では `@soroe/code/preact`、hono/jsx では `@soroe/code/hono` から読み込みます。色と大きさは Soroe UI のトークンなので、ページにはアプリの [`UiProvider`](./install.md) が要ります。

- **読み込むのは表示する言語だけです。** 言語は `name` の拡張子か `language` で決まり、その言語のコードが初めて出たときに取ってきます。届くまでと、つながらないときは 1 色で表示します
- **長いファイルでも軽く動きます。** 1 行ずつ描くのは、表示している範囲に近づいた行だけです。ほかの行もブラウザーの検索で見つかります。20 万文字を超えるコードには色を付けません。読むあいだページが止まるためです
- **だれが書いた文章でも安全に出せます。** コードを HTML としてブラウザーに読ませることはありません
- **コピーに入るのはコードだけです。** 行番号は文字として入っていないので、読み上げソフトも読みません

高さはコードに合わせて伸びます。`className` で高さを決められます。`fill` を付けると、入れた箱と同じ高さになります。どちらの場合も中でスクロールします。`marked` は行に印を付け、`line` はその行までスクロールします。ファイルの途中だけを出すときは、最初の行の番号を `startLine` に渡します。

<!-- props: CodeViewerProps -->

## 変更点 {#changes}

`DiffViewer` は 2 つの文章を比べます。1 列で見るか左右に並べて見るかは、使う人が選べます。幅が 640 ピクセルより狭い場所では、いつも 1 列です。

```tsx file=src/Change.tsx live=360
import { DiffViewer } from '@soroe/code/react';

const before = `export function sumOf(items) {
  let sum = 0;
  for (const { price } of items) sum += price;
  return sum;
}
`;
const after = `export function sumOf(items) {
  let sum = 0;
  // One line of a basket can hold several of the same thing
  for (const { price, count } of items) sum += price * count;
  return sum;
}
`;

export default function Change() {
  return <DiffViewer name="src/price.js" before={before} after={after} />;
}
```

- 変わっていない行は折りたたみます。変更の前後 3 行ずつは残します。残す行の数は `context` で決めます
- 行の中で変わった語に印を付けます。まったく別の行になったときは印を付けません
- 色と同じことを `+` と `−` の記号でも示します。読み上げソフトは行の前に「追加」「削除」と読みます
- 左右に並べているときは、選び始めた側の行だけをコピーします
- 追加と削除が合わせて 5,000 行を超えると、全体が入れ替わったように表示することがあります。残った行を探すあいだページが止まるためです

### git の出力 {#patch}

2 つの文章の代わりに、`git diff` や `diff -u` の出力を `patch` に渡せます。複数のファイルが入っていてもかまいません。新しいファイル、削除したファイル、名前を変えたファイルも読みます。パッチには変更と変更のあいだの行が入っていないので、そこは開けません。代わりに、それぞれの部分が何行目からかを表示します。パッチではない文章はそのまま表示します。

```tsx file=src/Patch.tsx live=300
import { DiffViewer } from '@soroe/code/react';

const patch = `diff --git a/config.json b/config.json
--- a/config.json
+++ b/config.json
@@ -8,3 +8,3 @@
   "name": "tea-shop",
-  "currency": "USD",
+  "currency": "JPY",
   "open": true
diff --git a/notes/old.txt b/notes/new.txt
similarity index 100%
rename from notes/old.txt
rename to notes/new.txt
`;

export default function Patch() {
  return <DiffViewer patch={patch} />;
}
```

<!-- props: DiffViewerProps -->

## チャットと Markdown の中で {#markdown}

[`Markdown`](./markdown.md) はコードのブロックを 1 色で描きます。`code` を使うと、ブロックをビューアーに渡せます。アシスタントの返事などに使えます。

```tsx file=src/Answer.tsx live=260
import { CodeViewer } from '@soroe/code/react';
import { Markdown } from '@soroe/markdown/react';

const answer = `Add the \`count\` of each item:

\`\`\`ts
const sum = items.reduce((all, { price, count }) => all + price * count, 0);
\`\`\``;

const drawCode = (text: string, language?: string) => (
  <CodeViewer text={text} language={language} lineNumbers={false} />
);

export default function Answer() {
  return <Markdown text={answer} code={drawCode} />;
}
```

渡す関数はこの例のように部品の外に置きます。描くたびに新しい関数を渡すと、`Markdown` が文章の全体を毎回描き直します。

## ファイルのプレビューで {#files}

`codeFiles` は、コードとただのテキストのファイルを [`FilePreview`](./components/files.md) で開きます。`.diff` と `.patch` は変更点として表示します。同じ種類のファイルを開くビューアーがほかにもあるときは、そちらを `viewers` の先に書きます。

```tsx file=src/Files.tsx
import { codeFiles } from '@soroe/code/react';
import { FilePreview, type FileItem } from '@soroe/ui/react';

type Props = { files: FileItem[]; open: string | undefined; onOpen: (id?: string) => void };

export default function Files({ files, open, onOpen }: Props) {
  return (
    <FilePreview
      items={files}
      current={open}
      onCurrent={onOpen}
      viewers={[codeFiles]}
      source={(file) => `/files/${file.id}`}
    />
  );
}
```

## コメント {#comments}

どちらのビューアーでも、`comments` を渡すと、レビューのときのように行にコメントを付けられます。コメントを保存するのはアプリです。`comments` に入れるものと、それぞれの関数の役割は[ファイルへのコメント](./components/comments.md)にあります。

```tsx file=src/Review.tsx live=460
import { DiffViewer, type DiffPlace } from '@soroe/code/react';
import type { CommentThread } from '@soroe/ui/react';
import { useState } from 'react';

const before = 'const sum = price;\nshow(sum);\n';
const after = 'const sum = price * count;\nshow(sum);\n';

const first: CommentThread<DiffPlace> = {
  id: '1',
  place: {
    side: 'after',
    line: 1,
    file: 'price.js',
    quote: { text: 'const sum = price * count;' },
  },
  entries: [{ id: '1', name: 'Ada', text: 'Can the count be 0?' }],
};

export default function Review() {
  const [threads, setThreads] = useState([first]);
  const onAdd = (text: string, place: DiffPlace) => {
    const id = crypto.randomUUID();
    setThreads([...threads, { id, place, entries: [{ id, name: 'You', mine: true, text }] }]);
  };
  return (
    <div style={{ height: 420 }}>
      <DiffViewer {...{ before, after }} name="price.js" comments={{ threads, onAdd }} fill />
    </div>
  );
}
```

- コメントするには、コードを選んで横に出るボタンを押すか、一覧のプラスを押してから行を押します。コメントは行の単位で付きます。キーボードでは、プラスを押したあと上下の矢印キーで行を選びます
- 場所は `CodeViewer` では `{ line, quote }`、`DiffViewer` では `{ side, line, file, quote }` です。名前のないファイルには `file` が付きません。`quote` に行の文字が入っているので、ファイルが新しくなってもコメントは同じ行に付いていきます。その行がなくなると、コメントは一覧に残り、場所がなくなったことを一覧に表示します。空の行には `quote` がないので、同じ番号の行に残ります
- 変更点の表示では、解決していないコメントがある行は折りたたまずに表示します
- 一覧がコードの横でスクロールするように、ビューアーの高さを決めておきます
- `bar={false}` のときは一覧を開くボタンがありません。印を押すか新しいコメントを書き始めると、一覧が開きます

`FilePreview` で開くファイルには、`codeFiles` の `view` を自分のものに替えて使います: `{ ...codeFiles, view: (text, file) => <CodeViewer text={text} name={file.name} comments={comments} fill /> }`

## 行の横に置くもの {#gutter}

`gutter` を使うと行番号の前に印や小さいボタンなどを置けます。呼ばれるときに、行の場所を受け取ります。`CodeViewer` では `{ line }`、`DiffViewer` では `{ side, line, file }` です。`side` は `before` か `after` です。変わっていない行は両方の文章にありますが、場所は変更後の側になります。場所はただのデータなので、保存できます。

## 言語 {#languages}

シェル、C、C++、C#、CSS、Dart、Dockerfile、Elixir、Go、GraphQL、Haskell、HTML と XML、Java、JavaScript、JSON、Kotlin、Less、Lua、Makefile、Markdown、Objective-C、Perl、PHP、PowerShell、Python、R、Ruby、Rust、Scala、SCSS、SQL、Swift、TOML と INI、TypeScript、YAML、パッチに色を付けます。JSX は JavaScript と TypeScript の一部として読みます。Vue、Svelte、Astro のファイルは HTML として読みます。

`languageOf` は、ファイル名や `tsx` のような語から言語を返します。`undefined` のときは色が付きません。

## サーバーで描く hono/jsx {#honojsx-on-a-server}

CSS をまとめるバンドラーを使わずに、hono/jsx がサーバーで描くページでは、`UiProvider` の中に `<CodeStyles />` を 1 回置きます。ほかの場合はビューアーを読み込めばスタイルも付いてきて、`CodeStyles` は何も描きません。ビルドがまったく無いページでは、`@soroe/ui/styles.css` のあとに `@soroe/code/styles.css` をリンクします。サーバーが書く HTML ではコードは 1 色です。色はブラウザーで付きます。

<!-- props: CodeStylesProps -->

## 中に入っているもの {#what-is-inside}

言語を読むのは [highlight.js](https://highlightjs.org)（BSD-3-Clause）、文章を比べるのは [jsdiff](https://github.com/kpdecker/jsdiff)（BSD-3-Clause）です。どちらもパッケージの中に入っているので、ほかに入れるものはありません。

<!-- translated from: 332200edc4e8 -->
