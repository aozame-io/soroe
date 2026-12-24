# カードとチケット

手に取れるようなカードです。クレジットカード、会員証、チケットがあります。ドラッグすると指に付いて回り、はじくと裏返ります。本物のカードのように、上を光が動きます。

```tsx file=src/Pass.tsx live=330
import { MemberCard } from '@soroe/ui/react';

export default function Pass() {
  return (
    <MemberCard
      organization="Harbor Climbing"
      holder="Mika Sato"
      number="2048-1177"
      rank="Gold"
      details={[{ label: 'Since', value: '2021' }]}
      finish="holo"
      color="#0b4a4f"
    >
      Show it at the door, together with your ID.
    </MemberCard>
  );
}
```

- 離すと、表か裏のどちらかが正面を向いて止まります。はじくか、押すと裏返ります
- マウスを重ねると少し傾きます。指を上下に動かしたときは、いつもどおりページがスクロールします
- 下のボタンでも裏返せます。キーボードや読み上げソフトを使う人、ドラッグできない人のためのボタンです。`withoutButton` を付けると消えるので、代わりの方法を用意してください
- 読み上げソフトは見えている面だけを読みます
- 端末で動きを減らす設定にしている人には、揺れを見せず、すぐに反対の面を見せます

## 見た目 {#what-it-looks-like}

見た目を決める props はどのカードも同じです。

- `color`: カードの色。文字は自動で黒か白になる。濃い色か薄い色を選ぶ。中間の色では小さい文字が読みにくい
- `image`: 表の全体に敷く画像。チケットでは上部に載る
- `finish`: 素材。`gloss` はプラスチック、`matte` は紙、`metal` は金属のように光り、`holo` では虹色が動く
- `appears`: 初めて画面に入ったときに、回りながら現れる。追加した直後の 1 枚に向く。一覧で使うとうるさくなる
- `still`: 見せるだけにする。カードの一覧に使う

カードの幅は置いた場所に合わせて変わり、22rem で止まります。形は銀行のカードと同じ比率で、中身が入りきらないと縦に伸びます。

## 支払いカード {#payment-card}

`PaymentCard` は、保存してあるカードや入力中のカードを見せます。`side` を渡すと、アプリから裏返せます。次の例では、セキュリティコードを入力している間だけ裏を見せます。

```tsx file=src/Pay.tsx live=460
import { FormField, PaymentCard, TextField } from '@soroe/ui/react';
import { useState } from 'react';

export default function Pay() {
  const [number, setNumber] = useState('');
  const [code, setCode] = useState('');
  const [side, setSide] = useState<'front' | 'back'>('front');
  return (
    <form>
      <PaymentCard
        issuer="Northlight Bank"
        number={number}
        code={code}
        side={side}
        onSideChange={setSide}
      />
      <FormField label="Card number">
        {(control) => (
          <TextField
            {...control}
            inputMode="numeric"
            value={number}
            onFocus={() => setSide('front')}
            onChange={(e) => setNumber(e.currentTarget.value)}
          />
        )}
      </FormField>
      <FormField label="Security code">
        {(control) => (
          <TextField
            {...control}
            inputMode="numeric"
            value={code}
            onFocus={() => setSide('back')}
            onChange={(e) => setCode(e.currentTarget.value)}
          />
        )}
      </FormField>
    </form>
  );
}
```

- 見せるだけの部品です。番号の保存も送信もせず、番号が正しいかも調べません
- 保存してあるカードには `last4` を渡します。番号の全体は決済会社に預けてください。セキュリティコードは保存してはいけません
- 実際の決済では、決済会社の入力欄がフレームで埋め込まれ、ページから中身を読めないことがよくあります。その場合は入力に合わせて表示できないので、登録が済んでから `last4` で見せます
- `logo` は初めは空です。Visa や Mastercard などのマークは各社のもので、使い方の決まりがあります

<!-- props: PaymentCard -->

## 会員証 {#member-card}

`MemberCard` は会員証、学生証、社員証に使います。読み取り機にかざすものは `code` に渡すと裏に載ります。[`QrCode` か `Barcode`](./codes.md)、または自分で用意した画像を渡してください。ダークテーマでも白地に置かれ、光は重なりません。

<!-- props: MemberCard -->

## チケット {#ticket}

`Ticket` の下には半券があります。`used` を付けると半券が切り離され、チケットにスタンプが付きます。

```tsx file=src/Concert.tsx live=300
import { Button, Ticket } from '@soroe/ui/react';
import { useState } from 'react';

export default function Concert() {
  const [used, setUsed] = useState(false);
  return (
    <div>
      <Ticket
        kind="Admit one"
        title="Northern Lights Live"
        details={[
          { label: 'Doors', value: '18:30' },
          { label: 'Seat', value: 'A 12' },
        ]}
        stub="NL-0731-A12"
        color="#f6efe2"
        used={used}
      />
      <Button onClick={() => setUsed(!used)}>{used ? 'New ticket' : 'Let in'}</Button>
    </div>
  );
}
```

`used` で変わるのは見た目だけです。そのチケットでまだ入場できるかは、コードを読み取ったときにサーバーで判断してください。

<!-- props: Ticket -->

## 自分のカードを作る {#your-own-card}

`TiltCard` は何も載っていないカードです。表にも、裏の `back` にも、好きなものを載せられます。裏が無ければ、傾いて戻るだけで裏返りません。

```tsx file=src/Library.tsx live=300
import { TiltCard } from '@soroe/ui/react';

export default function Library() {
  return (
    <TiltCard label="Library card" color="#12355b" back="Return it at any desk.">
      <strong>City Library</strong>
      <span>Borrow up to ten books</span>
    </TiltCard>
  );
}
```

カードに載せたリンクやボタンは、いつもどおり使えます。押してもカードは裏返りません。

<!-- props: TiltCard -->

<!-- translated from: 8379b82eaad8 -->
