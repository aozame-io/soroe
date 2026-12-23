# 画面内キーボード（On-screen keyboard）

`Keyboard` は画面に出るキーボードです。店頭の端末、暗証番号、キーボードのないタッチ画面、ゲームで使います。

```tsx file=src/NameEntry.tsx live=300
import { Keyboard, TextField, latinKeys } from '@soroe/ui/react';

export default function NameEntry() {
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <TextField id="name" aria-label="Name" />
      <Keyboard layout={latinKeys} for="name" />
    </div>
  );
}
```

- `for` には入力先の欄の id を渡します。欄は `<input>` か `<textarea>` です
- `layout` にはキーの配列を渡します。4 つの配列が付いていて、[自分の配列](#a-layout-of-your-own)も書けます
- スマホやタブレットでは端末のキーボードも出ようとします。`for` で指した欄には、`Keyboard` が画面にある間、端末のキーボードが出ません
  （`inputmode="none"`）。`deviceKeyboard` を付けると両方が出ます

## 入力のしかた {#how-it-types}

- 打った文字はカーソルの位置に入り、選んだ範囲があればそこを置き換えます
- 消すキーは選んだ範囲か、カーソルの前の 1 文字を消します。押し続けると続けて消します
- フォーカスは欄に残ります。カーソルが見えたままになり、次に押したキーも同じ所に入ります
- アプリには手で打ったときと同じように伝わります。キーを押すたびに `onInput`（React では `onChange`）が呼ばれます。`maxLength`
  も守られ、それを超えるキーでは何も入りません
- 確定のキーは `<textarea>` では改行を入れます。`<input>` では `onEnter` を呼び、`onEnter` がなければ欄のフォームを送ります

`for` を渡さないときは、フォーカスのある欄か、最後にフォーカスのあった欄に入力します。端末のキーボードを出したくない欄には、
自分で `inputMode="none"` を付けてください。

リッチテキストのエディターのような `contenteditable` の要素には入力できません。

## 付いている配列 {#the-keys-that-come-along}

| 配列          | キー                                      |
| ------------- | ----------------------------------------- |
| `numberKeys`  | 数字。暗証番号など                        |
| `decimalKeys` | 数字と小数点。金額など                    |
| `latinKeys`   | QWERTY の順の英字、大文字、数字と記号の面 |
| `kanaKeys`    | 五十音の順のひらがな                      |

`decimalKeys` は文字の欄（`<input type="text" inputMode="decimal">`）で使ってください。`<input type="number">` に `Keyboard` から打てるのは
整数だけで、小数点は入りません。小数点で終わる数をブラウザーが保持しないためです。

`latinKeys` のシフトのキーは大文字を 1 文字だけ打たせ、そのあと小文字に戻ります。

### ひらがな {#hiragana}

```tsx file=src/Furigana.tsx
import { Keyboard, TextField, kanaKeys } from '@soroe/ui/react';

export default function Furigana() {
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <TextField id="furigana" aria-label="Name in hiragana" lang="ja" />
      <Keyboard layout={kanaKeys} for="furigana" />
    </div>
  );
}
```

濁点などは別のキーで、文字のあとに押します。か のあとに ゛ を押すと が になります。゜ は ぱ にし、小 は小さい文字（っ、ゃ）に
します。もう一度押すと元の文字に戻ります。

`Keyboard` はひらがなをそのまま入力します。漢字には変換しません。変換には辞書が要り、辞書は Soroe UI のほかの部分よりずっと
重くなるためです。漢字が要る欄では、端末のキーボードを出してください。

## 暗証番号 {#a-pin}

```tsx file=src/Pin.tsx
import { Keyboard, PasswordField, numberKeys } from '@soroe/ui/react';

export default function Pin() {
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <PasswordField id="pin" aria-label="PIN" maxLength={4} autoComplete="off" />
      <Keyboard layout={numberKeys} for="pin" shuffle />
    </div>
  );
}
```

`shuffle` を付けると、キーボードが出るたびに数字の場所が変わります。指の動きや画面に残った跡から暗証番号を読み取られない
ようにするためです。並びはブラウザーで決めるので、サーバーが書いたページではキーが少し遅れて出ます。

どのキーも自分の数字を名乗るので、読み上げソフトでも、画面に並んだ順にキーを探せます。ただし、いつもの並びより時間が
かかります。利用者が選べる場面では、`shuffle` のないキーボードも用意してください。

## 自分の配列 {#a-layout-of-your-own}

配列はデータです。面があり、面は行の並び、行はキーの並びです。キーは 1 文字か、オブジェクトで書きます。

```tsx file=src/HexKeys.tsx
import { Keyboard, TextField, type KeyboardLayout } from '@soroe/ui/react';

const hexKeys: KeyboardLayout = {
  planes: {
    hex: [
      ['7', '8', '9', 'A'],
      ['4', '5', '6', 'B'],
      ['1', '2', '3', 'C'],
      ['0', 'F', 'E', 'D'],
      [
        { act: 'backspace', span: 2 },
        { act: 'enter', label: 'OK', span: 2 },
      ],
    ],
  },
};

export default function HexKeys() {
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <TextField id="color" aria-label="Color code" maxLength={6} />
      <Keyboard layout={hexKeys} for="color" />
    </div>
  );
}
```

キーに書けるものは次のとおりです。

| 項目      | 働き                                                                                       |
| --------- | ------------------------------------------------------------------------------------------ |
| `type`    | 入力する文字。`'a'` は `{ type: 'a' }` の短い書き方                                        |
| `act`     | `'backspace'` は消す。`'enter'` は入力を終える                                             |
| `change`  | カーソルの前の文字を変える。例: `{ か: 'が', が: 'か' }`                                   |
| `to`      | 別の面を出す。`once` を付けると、1 文字打ったあとに前の面へ戻る                            |
| `shift`   | `to` と一緒に使う。大文字のキーとして描かれ、その名前で読み上げられる                      |
| `pressed` | オンになっているキーに付ける                                                               |
| `label`   | キーの上に出すもの。入力する文字と違うときに書く                                           |
| `name`    | 読み上げソフトが読む名前。ラベルが記号やアイコンのときに書く。ラベルの言葉は名前にも入れる |
| `span`    | 何列ぶんの幅か。`1.5` も書ける                                                             |
| `tone`    | `'strong'` は何かをするキー、`'accent'` は入力を終えるキー                                 |

`''` か、`span` だけのオブジェクトを書くと、そこは空きになります。いちばん広い行より列の少ない行は中央に寄ります。配列の
`lang` にはキーの言語を書きます。

## 入力欄なしで使う {#without-a-field}

`onKey` はすべてのキーで呼ばれ、入力欄がなくても呼ばれます。ゲームのボタンや、アプリが自分で処理するキーに使えます。

```tsx file=src/Moves.tsx
import { Keyboard, type KeyboardLayout } from '@soroe/ui/react';
import { useState } from 'react';

const moveKeys: KeyboardLayout = {
  planes: {
    moves: [
      ['', { type: 'up', label: '↑', name: 'Up' }, ''],
      [
        { type: 'left', label: '←', name: 'Left' },
        { type: 'down', label: '↓', name: 'Down' },
        { type: 'right', label: '→', name: 'Right' },
      ],
    ],
  },
};

export default function Moves() {
  const [last, setLast] = useState('');
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <p aria-live="polite">{last}</p>
      <Keyboard layout={moveKeys} label="Moves" onKey={(key) => setLast(key.type ?? '')} />
    </div>
  );
}
```

## 本物のキーボードで使う {#with-a-real-keyboard}

Tab を押すと、フォーカスはキーボードの中の 1 つのキーに入ります。そこから矢印キーでキーからキーへ動けます。ゲームパッドやリモコンと
同じ動きです。Enter か Space でキーを押します。キーはどの言語でも左から右へ並びます。

<!-- props: Keyboard -->

## ほかの形 {#other-shapes}

- 増やすボタンと減らすボタンの付いた数: [`NumberField`](./text-fields.md)
- 文章の中で見せるショートカットのキー: [`Kbd`](./data.md)

<!-- translated from: ea3303dfb3f3 -->
