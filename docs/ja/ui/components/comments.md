# ファイルへのコメント {#comments-on-files}

ファイルを表示しているビューアーの中で、文章、場所、ページ全体にコメントを付けられます。ファイルの中には印が付き、横の一覧には返信も並びます。コメントを保存するのはアプリです。ビューアーはコメントを描き、使う人が何をしたかをアプリに伝えます。

## PDF ビューアーで使う {#in-the-pdf-viewer}

[`PdfViewer`](../pdf.md) にはコメントの機能が入っています。`comments` を渡すと使えます。

```tsx file=src/Report.tsx
import { PdfViewer, type PdfPlace } from '@soroe/pdf/react';
import type { CommentEntry, CommentThread } from '@soroe/ui/react';
import { useState } from 'react';

type Thread = CommentThread<PdfPlace>;

/** Here the app asks its server. This one only makes an id. */
const save = async (text: string): Promise<CommentEntry> =>
  Promise.resolve({ id: crypto.randomUUID(), name: 'You', mine: true, date: new Date(), text });

export default function Report() {
  const [threads, setThreads] = useState<Thread[]>([]);
  const change = (id: string, next: Partial<Thread>) =>
    setThreads((all) => all.map((one) => (one.id === id ? { ...one, ...next } : one)));
  return (
    <PdfViewer
      src="/files/report.pdf"
      label="Quarterly report"
      comments={{
        threads,
        onAdd: async (text, place) => {
          const entry = await save(text);
          setThreads((all) => [...all, { id: entry.id, place, entries: [entry] }]);
        },
        onReply: async (text, thread) =>
          change(thread.id, { entries: [...thread.entries, await save(text)] }),
        onResolve: (thread, resolved) => change(thread.id, { resolved }),
      }}
    />
  );
}
```

コメントを付けるには、文字を選んで横に出るボタンを押すか、一覧のプラスを押してから場所を押します。キーボードでは、プラスを押すと今いるページに付けるボタンが出ます。Ctrl か ⌘ と Enter で送信します。

[`CodeViewer` と `DiffViewer`](../code.md#comments) にも同じ `comments` を渡せます。コードの行と変更点の行にコメントが付きます。

## CSV と JSON のビューアーで使う {#in-the-viewers-for-csv-and-json}

[`CsvViewer`](./viewers.md) と [`JsonViewer`](./viewers.md#a-tree-of-json) にも、同じ `comments` を渡せます。違うのは場所の形だけです。

```tsx file=src/Prices.tsx
import { CsvViewer, type CommentThread, type CsvPlace } from '@soroe/ui/react';
import { useState } from 'react';

type Thread = CommentThread<CsvPlace>;

export default function Prices({ text }: { text: string }) {
  const [threads, setThreads] = useState<Thread[]>([]);
  const onAdd = (words: string, place: CsvPlace) => {
    const id = crypto.randomUUID();
    setThreads([
      ...threads,
      { id, place, entries: [{ id, name: 'You', mine: true, text: words }] },
    ]);
  };
  return <CsvViewer label="Prices" text={text} comments={{ threads, onAdd }} />;
}
```

- 表では、セルか見出しを選び、表の下の「コメント」を押します。`CsvPlace` の `row` はファイルの中の行の番号で、見出しは 0 行目です。`column` は 1 から数えます
- JSON では、値を選んでから付けます。`JsonPlace` は `path` に `$.items[0].price` のような道筋を持ちます。ファイル全体は `$` です
- 一覧のプラスを押すと、選んでいるものにコメントを付けます。何も選んでいなければ、どこに付けるかを尋ねます。表では、キーボードの矢印でセルに移って Enter を押しても決まります。どちらのビューアーでも、尋ねる文の横のボタンを押すと、選んでいるものに付きます
- 行を並べ替えても、コメントはセルに付いていきます。検索で隠れている行のコメントを一覧で選ぶと、検索が解けてその行が出ます
- 1 つのセルに複数のコメントが付いていても、印は 1 つです。一覧にはすべて出ます

[`FilePreview`](./files.md#with-viewers) で開くファイルでは、ビューアーを描く所で `comments` を渡します。例: `{ ...csvFiles, view: (text, file) => <CsvViewer text={text} label={file.name} comments={commentsOf(file)} /> }`

[Excel と Word のビューアー](../office.md#comments)と[フォントのビューアー](./fonts.md#comments)にも `comments` を渡せます。場所の形は、それぞれ別にあります。

## アプリが渡すもの {#what-the-app-gives}

`comments` には、`threads` と、使う人ができることごとの関数を渡します。省いた関数のボタンは出ません。`threads` だけなら、コメントは読むだけになります。

| `comments` の中 | 内容                                                                           |
| --------------- | ------------------------------------------------------------------------------ |
| `threads`       | コメント。それぞれに `place`（場所）と `entries`（コメントと、続く返信）がある |
| `onAdd`         | 場所にコメントが付いた。保存して、その `place` を持つスレッドを足す            |
| `onReply`       | スレッドに返信があった                                                         |
| `onResolve`     | スレッドが解決したか、未解決に戻った。`resolved` を変える                      |
| `onEdit`        | 自分の文章（`mine`）を書き換えた                                               |
| `onDelete`      | 自分の文章を、確認のうえで削除した                                             |
| `people`        | `@` でメンションできる人                                                       |
| `loading`       | コメントを読み込んでいる。届かなかったことは `error` と `onRetry` で伝える     |

- 関数は Promise を返せます。その間ボタンは待ちます。Promise が拒否されると、ビューアーは失敗を知らせ、書いた文章を残します。
- `place` はただのデータです。JSON で保存し、そのまま渡し直してください。
- `mine` で決まるのは、どのボタンを出すかだけです。コメントを変えたり削除したりしてよい人かどうかは、サーバーで確かめてください。
- 新しい `threads` を渡すと、ほかの人のコメントが加わります。書きかけの文章はそのまま残ります。

解決したコメントはファイルの中から消え、一覧の「解決済み」に残ります。

## 新しいファイルに替えたとき {#in-a-newer-file}

ファイルを新しいものに替えると、文章の位置が変わります。そこで、文章へのコメントには、その文章と前後 32 文字までを `place.quote` に入れて残します。ビューアーは、開いているファイルの中でその文章を探します。

- 前やうしろに文章が増えても、改行の位置が変わっても見つかります。PDF では、別のページに移った文章にもコメントが付いていきます。
- 同じ文章が何か所もあるときは、前後の文章も同じ所を選びます。
- 見た目が同じだけの別の場所にコメントを移すことはありません。文章が無くなったときや、短い言葉が違う文脈にしか残っていないときは、コメントを一覧に残し、付けた部分が今のファイルに無いことを表示します。

ページの上の 1 点に付けたコメントには、手がかりになる文章がありません。そこに今何があっても、同じページの同じ位置に残ります。[3D モデル](../model.md)の上の点も、そこにモデルの面があるあいだは同じ位置に残ります。

表と JSON では、セルや値の文字を手がかりにします。前後の文章に当たるのは、同じ行やオブジェクトの中で隣にあるものです。そのため、`0` に付けたコメントは、上に行が増えれば自分の行に付いていき、別の行の `0` に移ることはありません。見出しは見出しの中から、JSON の値は同じキーから探します。文字そのものが変わったときは、コメントを一覧に残し、付けた部分が無くなったことを表示します。空のセル、オブジェクト、リストには手がかりになる文字がないので、コメントは同じ行と列、または同じパスに残ります。

## 自分で作ったビューアーで使う {#in-a-viewer-of-your-own}

`CommentArea` でファイルを囲むと、一覧が出ます。選んでいるコメントと書きかけの場所は `useComments` が持ちます。`CommentToggle` は一覧を開くボタンで、`CommentPin` は場所の印です。何を場所とするかは自由に決められます。JSON にできるデータなら何でもよく、この例では行の番号です。

```tsx file=src/Notes.tsx live=420
import {
  CommentArea,
  CommentPin,
  CommentToggle,
  useComments,
  type CommentPlace,
  type CommentThread,
} from '@soroe/ui/react';
import { useState } from 'react';

type Line = CommentPlace & { line: number };

const LINES = ['The door is 90 cm wide.', 'The roof is red.', 'There are two windows.'];

export default function Notes() {
  const [threads, setThreads] = useState<CommentThread<Line>[]>([
    { id: 'roof', place: { line: 2 }, entries: [{ id: '1', name: 'Ada', text: 'Not blue?' }] },
  ]);
  const state = useComments<Line>();
  const comments = {
    threads,
    onAdd: (text: string, place: Line) => {
      const id = crypto.randomUUID();
      setThreads([...threads, { id, place, entries: [{ id, name: 'You', mine: true, text }] }]);
    },
  };
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 380 }}>
      <CommentToggle comments={comments} state={state} />
      <CommentArea
        comments={comments}
        state={state}
        placeLabel={({ line }) => `Line ${line}`}
        orderOf={({ place }) => place.line}
        onShow={() => undefined}
        onNew={() => state.pick(true)}
        pickHint="Press a line."
        whole={{ label: 'Comment on line 1', place: { line: 1 } }}
      >
        <ol>
          {LINES.map((text, index) => (
            <li key={text} onClick={() => state.isPicking && state.start({ line: index + 1 })}>
              {text}{' '}
              {threads
                .filter(({ place }) => place.line === index + 1)
                .map((thread) => (
                  <CommentPin key={thread.id} thread={thread} state={state} />
                ))}
            </li>
          ))}
        </ol>
      </CommentArea>
    </div>
  );
}
```

- プラスを押すと `onNew` が呼ばれます。ファイルの中で選ばれている部分を渡して `state.start(place)` を呼ぶか、`state.pick(true)` を呼んで場所を選んでもらいます。`state.isPicking` のあいだは、次にファイルの中で押された所がその場所です。
- `whole` は、場所を指せない人のためのものです。ページや選んでいるセルなど、指さなくても決まる場所を渡します。
- 一覧でコメントが選ばれると `onShow` が呼ばれます。その場所までスクロールしてください。
- `state.draft` はコメントを書いている場所です。ファイルの中に印を付けるのに使います。
- `CommentOffer` は、選んだばかりの文字の横に置くボタンです。
- `CommentArea` は、`display: flex` と高さのある要素の中いっぱいに広がります。幅が 600 ピクセルより狭いと、一覧はファイルの下に移ります。

新しいファイルでも文章を探し直せるようにするには、`quoteAt` の結果を保存し、`findQuote` で探します。見つからないスレッドは `isLost` で伝えます。

```ts file=src/places.ts
import { findQuote, quoteAt } from '@soroe/ui/react';

const old = 'Orders grew by 12% in June.';
const place = { quote: quoteAt(old, 15, 18) };

const newer = 'A short summary. Orders grew by 12% in June.';
export const found = place.quote && findQuote(newer, place.quote); // [32, 35]
```

## 言葉と読み上げ {#words-and-screen-readers}

一覧の言葉は英語です。ほかの部品と同じく、`UiProvider` に `words={{ ja }}` を渡すと日本語になります（[言語](../languages.md)）。`PdfViewer` でも同じで、ビューアーに `locale` を渡しただけでは変わりません。

印は 1 つずつボタンになっていて、誰が何を書いたかを読み上げます（「Ada のコメント: これで合っていますか？」）。押すと一覧がそのコメントの所で開き、キーボードの操作は一覧に移ります。追加、解決、削除をしたことも読み上げます。

## CommentArea の props {#props-of-commentarea}

<!-- props: CommentArea -->

## CommentPin の props {#props-of-commentpin}

<!-- props: CommentPin -->

## CommentToggle の props {#props-of-commenttoggle}

<!-- props: CommentToggle -->

## CommentOffer の props {#props-of-commentoffer}

<!-- props: CommentOffer -->

<!-- translated from: 610b44117cf7 -->
