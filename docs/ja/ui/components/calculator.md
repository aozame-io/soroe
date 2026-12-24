# 電卓 {#calculator}

`Calculator` は机の上の電卓と同じ使い方の電卓です。四則演算、パーセント、正負の入れ替えができます。税込みの値段のような数を、その数を入れる入力欄の横で計算するための部品です。

```tsx file=src/Sums.tsx live=380
import { Calculator } from '@soroe/ui/react';

export default function Sums() {
  return <Calculator onResult={(value, text) => console.log(value, text)} />;
}
```

- 計算は次のキーを押したときに左から順にします。`2 + 3 × 4 =` は机の上の電卓と同じ 20 で、数式として計算した 14 にはなりません
- `=` をもう 1 回押すと最後の計算を繰り返します。`2 + 3 = =` は 8 です
- 足し算と引き算のあとの `%` は左にある数に対する割合になります。`200 + 10 % =` は 220 です。それ以外の所では 100 分の 1 になります
- 0 で割ったときと、小数点の前が 12 桁を超えたときは、数の代わりにメッセージが出ます。ここから先に進めるのは `C` だけです
- `onResult` は `=` のたびに呼ばれ、結果を数値と文字列で受け取ります。文字列には表示している桁がすべて入り、どの言語でも小数点は `.` です

## 小数は正確に計算する {#tenths-are-exact}

コンピューターは小数を 2 分の 1、4 分の 1、8 分の 1 の足し合わせで持つので、JavaScript の `0.1 + 0.2` は `0.30000000000000004` になります。電卓は人と同じように 10 進の桁で計算するので `0.3` になります。足し算、引き算、掛け算では桁が失われません。

割り算は表示するより多くの桁を持ちます。持つのは 30 桁で、そのうち 12 桁を表示し、最後の桁は四捨五入します。そのため `1 ÷ 3 × 3 =` は `0.999999999999` ではなく 1 になります。

文字列を式として評価することはありません。`eval` は使わず、式を打ち込む欄もありません。キーを押すたびに状態が変わり、計算は桁数に上限のない整数でします。

## キーボード {#the-keyboard}

キーが効くのはフォーカスが電卓の中（表示かキーのどれか）にある間です。マウスや指でキーを押してもフォーカスは表示に残るので、そのままキーボードで続けられます。1 文字消すキーは、押したままにすると続けて消します。

| キー                     | すること                                                                     |
| ------------------------ | ---------------------------------------------------------------------------- |
| `0` から `9`、`.` か `,` | 数を打つ                                                                     |
| `+` `-` `*`（か `x`）`/` | 四則演算                                                                     |
| `Enter` か `=`           | 結果を出す                                                                   |
| `%`                      | パーセント                                                                   |
| `F9`                     | 正負を入れ替える                                                             |
| `Backspace`              | 最後の 1 桁を消す                                                            |
| `Escape`、`Delete`、`c`  | 消す。消すものがないときの `Escape` は、ポップオーバーなど外側のものを閉じる |

読み上げソフトには、表示は書き込めない入力欄として、その数と一緒に伝わります。結果とメッセージは出たときに読み上げます。記号のキーには「割る」「正負を入れ替える」「1 文字消す」のような名前が付いています。

## 入力欄の横に置く {#beside-a-field}

`onUse` を渡すと、数をアプリに渡すボタンが電卓に付きます。次の例では、電卓は入力欄にある値段を入れて開き、結果を入力欄に戻します。

```tsx file=src/Price.tsx live=120
import { Calculator, FormField, NumberField, Popover, Stack } from '@soroe/ui/react';
import { useState } from 'react';

export default function Price() {
  const [price, setPrice] = useState('1200');
  return (
    <FormField label="Price">
      {(control) => (
        <Stack row gap="s">
          <NumberField
            {...control}
            value={price}
            onInput={(e) => setPrice(e.currentTarget.value)}
          />
          <Popover label="Calculator" title="Calculator">
            <Calculator
              key={price}
              defaultValue={price}
              onUse={(_value, text) => {
                setPrice(text);
                document.querySelector<HTMLElement>(':popover-open')?.hidePopover();
              }}
            />
          </Popover>
        </Stack>
      )}
    </FormField>
  );
}
```

- `defaultValue` を読むのは最初の 1 回です。`key` を付けてあるので、入力欄が変わると電卓は新しい値段で最初からになります
- `=` を待っている計算は数を渡す前に済ませます。表示にメッセージが出ている間は、ボタンを押せません
- お金には数値ではなく文字列を使います。文字列の `0.1` は正確に 10 分の 1 です

## 言語 {#a-language}

表示は数をアプリの言語の書き方で書きます。小数点、桁区切り、マイナスの記号、数字が言語に合わせて変わります。小数点のキーにも同じ記号が出ます。別の言語にするには `locale` を渡します。

```tsx file=src/German.tsx
import { Calculator } from '@soroe/ui/react';

export default function German() {
  return <Calculator locale="de-DE" defaultValue="1234567.5" />;
}
```

表示は `1.234.567,5` になります。`onResult` と `onUse` が受け取るのは、このときも `"1234567.5"` です。

## しないこと {#what-it-does-not-do}

かっこ、計算の優先順位、メモリーのキー、ルートやべき乗、計算の履歴、数の貼り付けはありません。1 つの数は 12 桁までです。

<!-- props: Calculator -->

<!-- translated from: 371e80f8f293 -->
