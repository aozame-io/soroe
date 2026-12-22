# フォーム

_0.0.3 より後に追加（[新着情報](../whats-new.md)）。_

`FormField` は、入力欄にラベル、説明、エラーを付けて、読み上げソフトにも分かるように結び付けます。子の関数にオブジェクトを
渡すので、それを入力欄に展開します。

```tsx file=src/Email.tsx live
import { FormField, TextField } from '@soroe/ui/react';

export default function Email() {
  return (
    <FormField label="Email" required="Required" hint="We only write about your order.">
      {(control) => <TextField {...control} type="email" name="email" autoComplete="email" />}
    </FormField>
  );
}
```

- `label` は必ず付けます。プレースホルダーは代わりになりません。打ち始めると消えるからです
- `required` には、画面に出す言葉をアプリの言語で書きます。入力欄にも必須の印が付きます
- `hint` には、間違える前に読んでほしい書き方を書きます
- `error` には、何が違うのか、どうすればよいのかを書きます。出ている間は、入力欄にも誤りの印が付きます

<!-- props: FormField -->

## 確かめて送る {#check-and-send}

確かめるのは、キーを打つたびではなく、送るときです。欄ごとに何が違うかを書き、直してほしい最初の欄にフォーカスを移します。

```tsx file=src/SignUp.tsx live
import {
  Button,
  Choice,
  Fieldset,
  FormField,
  Notice,
  PasswordField,
  Stack,
  TextField,
} from '@soroe/ui/react';
import { useRef, useState } from 'react';

type Errors = { email?: string; password?: string; terms?: string };

function check(form: FormData): Errors {
  const errors: Errors = {};
  if (!String(form.get('email')).includes('@')) errors.email = 'Write an address with an @.';
  if (String(form.get('password')).length < 8) errors.password = 'Use 8 characters or more.';
  if (form.get('terms') === null) errors.terms = 'Accept the terms to go on.';
  return errors;
}

export default function SignUp() {
  const form = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [accepted, setAccepted] = useState(false);
  const [done, setDone] = useState(false);

  function send() {
    if (form.current === null) return;
    const found = check(new FormData(form.current));
    setErrors(found);
    const [first] = Object.keys(found);
    setDone(first === undefined);
    if (first !== undefined) {
      form.current.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus();
    }
  }

  return (
    <form
      ref={form}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
    >
      <Stack>
        <FormField label="Email" required="Required" error={errors.email}>
          {(control) => <TextField {...control} type="email" name="email" autoComplete="email" />}
        </FormField>
        <FormField
          label="Password"
          required="Required"
          hint="8 characters or more"
          error={errors.password}
        >
          {(control) => (
            <PasswordField
              {...control}
              name="password"
              autoComplete="new-password"
              showLabel="Show password"
            />
          )}
        </FormField>
        <Fieldset legend="Terms" error={errors.terms}>
          <Choice type="checkbox" name="terms" checked={accepted} onChange={setAccepted}>
            I accept the terms
          </Choice>
        </Fieldset>
        <Stack row>
          <Button type="submit" tone="primary">
            Create account
          </Button>
        </Stack>
        {done ? <Notice tone="success">Your account is ready.</Notice> : null}
      </Stack>
    </form>
  );
}
```

- `noValidate` はブラウザーの吹き出しを止めます。自分の言葉だけが出ます
- `Button` は、何も書かなければ `type="button"` です。フォームを送るボタンには `type="submit"` を付けてください
- サーバーでも確かめてください。ページは、開いた人が書き換えられます

## 値の受け取り方 {#values}

部品は 2 種類に分かれます。

- **HTML と同じもの**: `TextField`、`TextArea`、`Select`、`Switch`、`NumberField`、`SearchField`、`PasswordField`、`CodeField`、`FileField` は、元の要素の属性を
  受け取ります。そのまま置いて `FormData` で読むか、`value` とイベントで自分で値を持ちます
- **値を渡すもの**: `Choice`、`Slider`、`ComboBox`、`DatePicker` など、ほかの部品は `value`（か `checked`）を受け取ります。`onChange` には、イベントではなく
  新しい値が来ます

文字の欄の入力は、React なら `onChange` でも `onInput` でも受け取れます。Preact と hono/jsx では `onInput` を使ってください。

`FormData` で読むには、部品に `name` を付けます。`ComboBox`、`MultiSelect`、`ListBox`、`ColorPicker`、`DateRangePicker` には `name` がないので、隠しの欄を
足します。

```tsx file=src/CountryField.tsx
import { ComboBox, FormField, type ListItem } from '@soroe/ui/react';
import { useState } from 'react';

export function CountryField({ countries }: { countries: ListItem[] }) {
  const [country, setCountry] = useState<ListItem>();
  return (
    <>
      <FormField label="Country">
        {(control) => (
          <ComboBox
            {...control}
            items={countries}
            value={country}
            onChange={setCountry}
            openLabel="Show the list"
            countText={(count) => (count === 0 ? 'No results' : `${count} results`)}
          />
        )}
      </FormField>
      <input type="hidden" name="country" value={country?.id ?? ''} />
    </>
  );
}
```

## 1 つの質問に、いくつもの欄 {#several-controls-one-question}

`FormField` は欄 1 つのためのものです。ラジオボタン、チェックボックス、期間の始まりと終わりでは、それぞれの名前と同じくらい、
まとまりの名前が大事です。そのために `Fieldset` があります。

```tsx file=src/Delivery.tsx live
import { Choice, Choices, Fieldset } from '@soroe/ui/react';
import { useState } from 'react';

const WAYS = [
  { id: 'post', title: 'By post, 2 to 3 days' },
  { id: 'shop', title: 'Pick up in the shop' },
];

export default function Delivery() {
  const [way, setWay] = useState('post');
  return (
    <Fieldset legend="Delivery" hint="You can change this until we send it.">
      <Choices>
        {WAYS.map(({ id, title }) => (
          <Choice
            key={id}
            type="radio"
            name="way"
            value={id}
            checked={way === id}
            onChange={() => setWay(id)}
          >
            {title}
          </Choice>
        ))}
      </Choices>
    </Fieldset>
  );
}
```

<!-- props: Fieldset -->

## フォームのライブラリと使う {#with-a-form-library}

値、エラー、変わったことの知らせ方が分かるライブラリなら、どれとも組み合わせられます。エラーを `FormField` に、値とハンドラーを入力欄に
渡してください。部品は、ライブラリが知らないと困るような状態を持ちません。

<!-- translated from: 3133493b3278 -->
