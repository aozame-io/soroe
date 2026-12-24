# ダイス

`Dice` はダイスをトレイに投げます。ダイスは転がって、出た目を上にして止まり、合計が出ます。ゲーム、順番決め、テーブルトーク RPG に使えます。

```tsx file=src/TwoDice.tsx live=330
import { Dice } from '@soroe/ui/react';

export default function TwoDice() {
  return <Dice dice="2d6" onRoll={({ total }) => console.log(total)} />;
}
```

- ボタンで振ります。トレイを押しても振れ、マウスや指ではじくと、その向きにダイスが転がります
- `onRoll` はダイスが止まったときに呼ばれ、1 個ずつの目と合計を受け取ります
- 転がっているあいだに押しても、何も起きません
- 端末の設定で動きを減らしている人には、転がらずにすぐ結果が出ます
- 読み上げソフトではボタンで振れ、ダイスが止まると式と合計が読まれます
- `accent` はダイスとボタンの色です

## ダイスの種類 {#which-dice}

`dice` は、ゲームで使う書き方で書きます。個数、`d`、面の数の順です。

| `dice`       | 振るもの                           |
| ------------ | ---------------------------------- |
| `d20`        | 20 面を 1 個                       |
| `2d6 + 3`    | 6 面を 2 個振り、3 を足す          |
| `1d8 + 2d4`  | 種類の違うダイスを一緒に振る       |
| `d100`、`d%` | 10 面を 2 個。十の位と一の位になる |

面の数は 4、6、8、10、12、20、100 で、一度に 20 個まで振れます。`00` と `0` が出ると 100 です。4 面のダイスは、上の頂点にある数字が出た目です。

`dice` を読み取れないときは、トレイの代わりにそのことを伝える文が出ます。使う人に入力してもらう欄では、先に `parseDice(text)` で確かめてください。読み取れない文字には `undefined` を返します。

## トレイを出さずに振る {#without-the-tray}

`rollDice` は数だけを返します。サーバーでも動き、読み取れない文字を渡すとエラーを投げます。

```ts nocheck
import { rollDice } from '@soroe/ui/react';

const { dice, modifier, total } = rollDice('2d6 + 3');
// dice: [{ sides: 6, value: 4 }, { sides: 6, value: 1 }], modifier: 3, total: 8
```

どの面も同じ確率で出ます。数は `Math.random` ではなく `crypto.getRandomValues` で決めます。出る目はダイスが動く前に決まっていて、投げ方では変わりません。

## 全員に同じダイスを見せる {#the-same-dice-for-everyone}

ブラウザーで振った結果は、使う人が書き換えられます。それでは困るときや、何人かで同じダイスを見るときは、サーバーで `rollDice` を呼び、結果を `roll` に渡します。このときボタンは出ないので、いつ振るかはアプリが決めます。

```tsx file=src/SharedDice.tsx live=370
import { Button, Dice, rollDice, type DiceRoll } from '@soroe/ui/react';
import { useState } from 'react';

// In your app: a request to your server, which calls rollDice
const askServer = async (): Promise<DiceRoll> => rollDice('1d20 + 2');

export default function SharedDice() {
  const [roll, setRoll] = useState<DiceRoll | null>(null);
  return (
    <div>
      <Dice dice="1d20 + 2" roll={roll} />
      <Button onClick={async () => setRoll(await askServer())}>Roll for everyone</Button>
    </div>
  );
}
```

- まだ振っていないときは `null` を渡します
- 新しいオブジェクトを渡すと、前と同じ数でも新しく振ったことになります。そのため結果は state に入れ、JSX の中にオブジェクトを直接書かないでください。直接書くと、描画のたびに新しいオブジェクトになります
- 最初から渡した結果は、転がらずにトレイに置かれています

## できないこと {#what-it-does-not-do}

音は鳴りません。一部のダイスを残すことや、1 個だけ振り直すこともできません。2 個のうち大きいほうを使うといった、ゲームごとのルールも入っていません。`onRoll` で 1 個ずつの目を受け取れるので、アプリで計算できます。

<!-- props: Dice -->

<!-- translated from: 5c6f15bb98a4 -->
