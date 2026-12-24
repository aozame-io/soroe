# 画面の上のガイド

`Guide` は、操作の手順を実際の画面の上で案内します。カードが場所を 1 つずつ指し、使う人がそこを押すか入力するまで待つこともできます。`GuideTips` は、欄やボタンを 1 つずつ説明します。

どちらも、説明する場所を CSS のセレクターで探します。そのため、説明される側の画面は変えなくて済みます。

```tsx file=src/FirstExpense.tsx live=320
import {
  Button,
  Dialog,
  DialogActions,
  FormField,
  Guide,
  Stack,
  TextField,
  type GuideStep,
} from '@soroe/ui/react';
import { useState } from 'react';

const STEPS: GuideStep[] = [
  { title: 'Your first expense', text: 'It takes a minute. You do it yourself.' },
  { target: '#new-expense', title: 'Start here', text: 'Press this button.', action: 'press' },
  { target: '#amount', title: 'How much was it?', text: 'With tax.', action: 'fill' },
  { target: '#send', title: 'Send it', text: 'Your manager gets it.', action: 'press' },
];

export default function FirstExpense() {
  const [open, setOpen] = useState(false);
  return (
    <Stack row>
      <Button id="new-expense" opens="expense">
        New expense
      </Button>
      <Button onClick={() => setOpen(true)}>Show me how</Button>
      <Dialog id="expense" title="New expense">
        <form method="dialog">
          <FormField id="amount" label="Amount">
            {(control) => <TextField {...control} inputMode="numeric" />}
          </FormField>
          <DialogActions>
            <Button id="send" type="submit" tone="primary">
              Send
            </Button>
          </DialogActions>
        </form>
      </Dialog>
      <Guide steps={STEPS} open={open} onEnd={() => setOpen(false)} />
    </Stack>
  );
}
```

- 使う人を閉じ込めません。ガイドが開いている間も、暗くなった所を含めてページはそのまま使えます。Escape か × のボタンで終わり、フォーカスは元の場所に戻ります
- カードは説明する場所の横に出て、空きがある限り、その場所を隠しません。出してほしい側は `side` で指定します
- 手順が始まると、フォーカスがカードに移り、読み上げソフトが内容を読みます。Tab で説明している場所へ進み、Shift+Tab でカードに戻ります。開いているメニューの中を説明するときは、フォーカスを項目に残します
- ガイドがあっても、使いにくい画面が使いやすくなるわけではありません。全員にガイドが要るなら、画面のほうを直してください

<!-- props: Guide -->

## 次の手順に進むきっかけ {#what-takes-the-person-on}

手順ごとに、`action` で決めます。

- 省く: 使う人が読んで「次へ」を押す
- `press`: 使う人がその場所を自分で押すと、次に進む。「次へ」は出ない
- `fill`: 使う人が入力する。足りないものや、ブラウザーが見つけた誤りは、「次へ」を押したときに出る。`target` には、欄そのものも、いくつかの欄を囲む要素も指定できる

`target` の無い手順は、ウィンドウの中央に出ます。最初のあいさつや、終わりの一言に使います。

説明する場所は、あとから現れても構いません。前の手順で開いたダイアログの中などです。ガイドは現れるまで待ちます。2 秒たっても無ければ、画面に見つからないことをカードに出し、先へ進めるようにします。

## 複数のページにまたがるとき {#over-several-pages}

ページを読み込み直さずに切り替えるアプリでは、すべてのページの外側に `Guide` を置けば、そのまま続きます。ブラウザーがページを読み込み直すアプリでは、いまの手順をアプリが覚えます。

```tsx file=src/PageGuide.tsx
import { Guide, type GuideStep } from '@soroe/ui/react';
import { useEffect, useState } from 'react';

const KEY = 'guide-step';

export default function PageGuide({ steps }: { steps: GuideStep[] }) {
  const [step, setStep] = useState<number>();
  useEffect(() => {
    const kept = sessionStorage.getItem(KEY);
    if (kept !== null) setStep(Number(kept));
  }, []);
  const keep = (next: number) => {
    sessionStorage.setItem(KEY, String(next));
    setStep(next);
  };
  const end = () => {
    sessionStorage.removeItem(KEY);
    setStep(undefined);
  };
  return (
    <>
      <button type="button" onClick={() => keep(0)}>
        Show me how
      </button>
      <Guide steps={steps} open={step !== undefined} step={step} onStep={keep} onEnd={end} />
    </>
  );
}
```

リンクが押されたことは、ページを離れる前に `onStep` に伝わります。

## ガイドをコードの外に置く {#keep-guides-out-of-the-code}

セレクターと文字だけの手順は、JSON で書けます。ファイルやサーバーから読み込めば、コードを書かない人も直せます。

```json
[
  {
    "target": "#new-expense",
    "title": "Start here",
    "text": "Press this button.",
    "action": "press"
  },
  { "title": "That was all" }
]
```

画面が変わると、ガイドは古くなります。備えは 3 つあります。

- クラスやページの中の位置ではなく、ガイドのために付けた `id` か `data-` 属性を指す
- `onMissing` の内容をログに送る。指す場所が見つからなかった手順の番号が渡る
- `onEnd` を記録する。最後まで進んだか（`done`）、途中でやめたか（`closed`）と、そのときの手順が渡る

正しくないセレクターを渡すと、見つからない場所として扱います。ページは止まりません。

## 欄を 1 つずつ説明する {#explain-single-fields}

`GuideTips` は、ポインターかフォーカスが当たっている間だけ、短い説明を出します。ページに 1 つ置けば足ります。

```tsx file=src/CostCenter.tsx live=140
import { FormField, GuideTips, TextField } from '@soroe/ui/react';

const TIPS = [{ target: '#cost-center', text: 'Four digits. It is on the back of your badge.' }];

export default function CostCenter() {
  return (
    <>
      <FormField id="cost-center" label="Cost center">
        {(control) => <TextField {...control} inputMode="numeric" />}
      </FormField>
      <GuideTips tips={TIPS} />
    </>
  );
}
```

- 読み上げソフトは、説明を欄の名前と一緒に読みます。Escape で消えます
- タッチ画面では、欄の説明は入力を始めたときに出ます。ボタンの説明は出ないことがあるので、全員に必要なことは書かないでください
- `Guide` が開いている間は出ません
- 欄を自分で書くなら、いつも見えている [`FormField`](../forms.md) の `hint` のほうが向いています

<!-- props: GuideTips -->

<!-- translated from: 4da8a4af2748 -->
