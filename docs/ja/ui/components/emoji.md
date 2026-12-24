# 絵文字ピッカー

`EmojiPicker` は選べる絵文字をすべて見せます。名前での検索、Unicode の種類分け、最近使ったもの、肌の色があります。`EmojiButton` は、押すとすぐ横にピッカーを開くボタンです。チャットの入力欄やエディターのバーに置くほか、メッセージの下に置いてリアクションにも使えます。

```tsx file=src/Reaction.tsx live=460
import { EmojiPicker } from '@soroe/ui/react';
import { useState } from 'react';

export default function Reaction() {
  const [chosen, setChosen] = useState('');
  return (
    <>
      <p>Chosen: {chosen === '' ? 'nothing yet' : chosen}</p>
      <EmojiPicker onSelect={(emoji, { name }) => setChosen(`${emoji} ${name}`)} />
    </>
  );
}
```

`onSelect` には、入力するとおりの絵文字が渡されます。あわせて、ピッカーの言語での名前と、肌の色を付けていない絵文字（`plain`）も渡されます。リアクションは `plain` で数えます。

ピッカーの幅は置いた場所に合わせて変わり、1 行に並ぶ絵文字は 9 個までです。高さは `style` か `className` で変えます。

<!-- props: EmojiPicker -->

## 端末が描くもの {#what-the-device-draws}

絵文字は文字で、端末が描きます。Soroe UI は画像もフォントも配りません。2021 年のスマートフォンには 2025 年の絵文字の絵がなく、空の四角が出ます。そこでピッカーは開いたときに各年の絵文字を 1 つずつ端末で試し、端末が描かない年の絵文字と旗を外します。調べられない所ではすべてを見せます。

## 読み込むもの {#what-is-loaded}

名前と検索語は、1 言語につき圧縮して約 30 KB です。部品には含まれません。ピッカーが初めて表示されるときに読み込むので、ピッカーを描かないアプリが読み込むことはありません。届くまでピッカーは読み込み中と表示します。届かなければその旨を表示し、やり直すボタンを出します。

## 検索 {#search}

名前と検索語は英語、日本語、中国語の 3 つです。ピッカーの `locale`、[`UiProvider`](../languages.md)、ページの言語の順で決まります。ほかの言語では英語になります。日本語と中国語では、英語の語でも絵文字が見つかります。

- 大文字と小文字、全角と半角、ひらがなとカタカナは区別しない
- その名前の絵文字が最初に並び、次に名前がその語で始まるもの、その次にその検索語を持つものが並ぶ
- 語がいくつかあるときは、すべての語に合うものだけが残る
- 欄に貼り付けた絵文字は、その絵文字が見つかる

## 肌の色 {#skin-tones}

検索欄の横の手を押すと、6 つの肌の色が開きます。選んだ色は肌の色を付けられるすべての絵文字に付き、`onSelect` にもその色の絵文字が渡されます。利用者が選んだ色は `tone` と `onToneChange` で保ちます。最初の色だけを決めるなら `defaultTone` を使います。

## 最近使ったもの {#recently-used}

ピッカー自身は何も保存しません。選ぶたびに `onRecentChange` に一覧が渡されるので、アプリがふだん保存する場所に保存し、`recent` で渡します（次に開くときの `defaultRecent` でもかまいません）。

```tsx file=src/Remembered.tsx
import { EmojiPicker } from '@soroe/ui/react';
import { useState } from 'react';

const KEY = 'recent-emoji';

export default function Remembered({ onSelect }: { onSelect: (emoji: string) => void }) {
  const [recent, setRecent] = useState<string[]>(() =>
    JSON.parse(localStorage.getItem(KEY) ?? '[]'),
  );
  return (
    <EmojiPicker
      recent={recent}
      onRecentChange={(next) => {
        setRecent(next);
        localStorage.setItem(KEY, JSON.stringify(next));
      }}
      onSelect={onSelect}
    />
  );
}
```

新しい絵文字は先頭に入り、16 個を超えると古いものから外れます。すでに一覧にある絵文字は場所を変えないので、ポインターの下で絵文字が動きません。

## キーボード {#keyboard}

- 検索欄では下矢印キーで絵文字へ移り、Enter で最初に見つかった絵文字を選ぶ。日本語や中国語の変換を確定する Enter では選ばない
- 絵文字の中では矢印キーで格子のように動く。Home と End は行の端へ移り、最初の行の上矢印キーは検索欄へ戻る
- Tab キーが止まる絵文字は 1 つだけで、最後に離れた絵文字に止まる

絵文字は 1 つずつが名前の付いたボタンで、種類ごとに見出しがあります。検索すると、見つかった数が読み上げられます。

## 開くボタン {#button}

`EmojiButton` は、押すとポップアップにピッカーを描き、検索欄にフォーカスを置きます。絵文字を選ぶと閉じ、Escape やほかの場所を押しても閉じます。`keepOpen` を付けると、選んだあとも開いたままになり、続けて選べます。`label` はボタンの名前です。何のためのボタンかを書きます。

絵文字を文章に入れるには `insertAtCaret` を使います。入力欄のカーソルがあった場所に絵文字を打ち込みます。入力欄には打ち込んだものとして伝わるので、`onChange` が呼ばれ、「元に戻す」で取り消せます。`<input>`、`<textarea>`、`contenteditable` の要素で使えます。

```tsx file=src/Comment.tsx live=140
import { EmojiButton, insertAtCaret, Stack, TextArea } from '@soroe/ui/react';
import { useRef } from 'react';

export default function Comment() {
  const ref = useRef<HTMLTextAreaElement>(null);
  return (
    <Stack row gap="s">
      <TextArea ref={ref} aria-label="Comment" defaultValue="Thank you" />
      <EmojiButton
        onSelect={(emoji) => {
          if (ref.current !== null) insertAtCaret(ref.current, emoji);
        }}
      />
    </Stack>
  );
}
```

[チャット](./chat.md)ではボタンを `ChatInput` の `tools` に入れます。リアクションでは `ChatMessage` の `actions` に、数を出すアプリのボタンと並べて入れ、`plain` で数えます。

```tsx file=src/AddReaction.tsx
import { EmojiButton } from '@soroe/ui/react';

export function AddReaction({ onReact }: { onReact: (emoji: string) => void }) {
  return (
    <EmojiButton label="Add a reaction" size="s" onSelect={(_, { plain }) => onReact(plain)} />
  );
}
```

<!-- props: EmojiButton -->

## データの出どころ {#data}

絵文字の一覧、並び順、種類分けは Unicode の `emoji-test.txt`（Emoji 17.0）のものです。名前と検索語は CLDR 49 の注釈です。どちらも Unicode Consortium が Unicode License v3 で公開していて、ライセンスの文はパッケージに入っています（`emoji/LICENSE-UNICODE.txt`）。2 人の肌の色の組み合わせだけが違う絵文字は入れていません。

まだないものは次の 3 つです。この 3 言語のほかの言語の名前、繁体字中国語の名前（`zh-Hant` のロケールには簡体字の名前が出ます）、アプリ独自の絵文字です。

<!-- translated from: c15b88581fe4 -->
