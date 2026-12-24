# 文字と数（Text and numbers）

どの部品も `<input>` か `<textarea>` の属性を受け取ります。[`FormField`](../forms.md) の中に入れて、ラベルを付けます。

```tsx file=src/Fields.tsx live
import {
  CodeField,
  FormField,
  NumberField,
  PasswordField,
  SearchField,
  Stack,
  TextArea,
  TextField,
} from '@soroe/ui/react';

export default function Fields() {
  return (
    <Stack>
      <FormField label="Name">
        {(control) => <TextField {...control} name="name" autoComplete="name" />}
      </FormField>
      <FormField label="Message" hint="A few lines are enough.">
        {(control) => <TextArea {...control} name="message" rows={4} />}
      </FormField>
      <FormField label="Guests">
        {(control) => <NumberField {...control} name="guests" min={1} max={8} defaultValue={2} />}
      </FormField>
      <FormField label="Search the orders">
        {(control) => <SearchField {...control} name="search" />}
      </FormField>
      <FormField label="Password">
        {(control) => (
          <PasswordField {...control} name="password" autoComplete="current-password" />
        )}
      </FormField>
      <FormField label="Code from the email">
        {(control) => <CodeField {...control} name="code" />}
      </FormField>
    </Stack>
  );
}
```

- `TextField`: 1 行の文字。`type` を `email`、`url`、`tel` にすると、スマートフォンで合ったキーボードが出ます
- `TextArea`: 複数行の文字。`code` を付けると等幅になります
- `NumberField`: 数量。電話番号や郵便番号のように、数字で書いても数量ではないものには使いません。`inputMode="numeric"` を付けた
  `TextField` を使ってください
- `SearchField`: Escape で空になります
- `PasswordField`: ボタンを押すと、打った文字が見えます。パスワードマネージャーが働けるように、`autoComplete` を付けてください
- `CodeField`: メールやメッセージで届いた数字。欄は 1 つなので、貼り付けも自動入力もできます
- `PasswordStrength`: 入力している間の、新しいパスワードの強さ。`PasswordField` の下に出します。
  [新しいパスワード](../screens/sign-in.md#a-new-password)を見てください

ブラウザーが答えを知っていそうな欄には、`autoComplete` を付けてください（`name`、`email`、`street-address` など）。打つ手間が減りますし、WCAG でも求められています。

<!-- props: TextField TextArea NumberField SearchField PasswordField CodeField -->

## 欄の中のアイコンや単位 {#an-icon-or-a-unit-in-the-field}

`TextField` の `before` と `after` で、欄の中にアイコンや単位や数文字を置けます。そこを押しても欄にフォーカスが移ります。

```tsx file=src/Parcel.tsx live
import { MailIcon } from '@soroe/icons/react';
import { FormField, Stack, TextField } from '@soroe/ui/react';

export default function Parcel() {
  return (
    <Stack>
      <FormField label="Mail address">
        {(control) => <TextField {...control} name="mail" type="email" before={<MailIcon />} />}
      </FormField>
      <FormField label="Weight (kg)">
        {(control) => <TextField {...control} name="weight" inputMode="decimal" after="kg" />}
      </FormField>
      <FormField label="Site">
        {(control) => <TextField {...control} name="site" before="https://" />}
      </FormField>
    </Stack>
  );
}
```

読み上げソフトはこれらを欄の名前と一緒に読みません。単位はラベルにも書いてください。`after` には小さなボタンも置けます。ボタンを押したときはボタンだけが働きます。

## その場で書き換える文字 {#text-that-is-changed-where-it-stands}

`InlineEdit` は入力欄に変わる文字です。ページの題や、行の中の名前に使います。押すか Enter を押すと始まります。Enter を押すか欄からフォーカスが出ると保存され、Escape を押すと元の文字に戻ります。

```tsx file=src/Heading.tsx live
import { Heading, InlineEdit } from '@soroe/ui/react';
import { useState } from 'react';

export default function PageTitle() {
  const [title, setTitle] = useState('Quarterly report');
  return (
    <Heading level={2}>
      <InlineEdit label="Title" value={title} onSave={setTitle} placeholder="Add a title" />
    </Heading>
  );
}
```

`onSave` には新しい文字が渡されます。何も変わっていないときは呼ばれません。ブラウザーで JavaScript が動いている必要があります。hono がサーバーだけで描くページでは、フォームの中の `TextField` を使ってください。

文字をサーバーへ送っている間は `busy` を渡します。新しい文字がすぐに出て、返事が届くまで変えられません。`error` を渡すと `value` の表示に戻り、横に
その文が出ます。もう一度押すと、保存できなかった文字が欄に入った状態で始まります。

<!-- props: InlineEdit -->

## ファイル {#files}

`FileField` はブラウザーのファイルの欄です。`DropZone` はファイルをドロップできる広い場所です。ドラッグしない人のために、中にブラウザーのボタンも
あります。

```tsx file=src/Pictures.tsx live
import { DropZone, Notice, Stack } from '@soroe/ui/react';
import { useState } from 'react';

export default function Pictures() {
  const [files, setFiles] = useState<File[]>([]);
  const [refused, setRefused] = useState<File[]>([]);
  return (
    <Stack>
      <DropZone
        title="Drop pictures here, or choose them"
        hint="PNG or JPEG"
        accept="image/png,image/jpeg"
        multiple
        onFiles={(added) => {
          setFiles((all) => [...all, ...added]);
          setRefused([]);
        }}
        onRefuse={setRefused}
      />
      {refused.length > 0 ? (
        <Notice tone="warning">
          Not a PNG or JPEG: {refused.map(({ name }) => name).join(', ')}
        </Notice>
      ) : null}
      {files.length > 0 ? <span>{files.map(({ name }) => name).join(', ')}</span> : null}
    </Stack>
  );
}
```

ブラウザーはファイルの名前で種類を決めるので、中身はサーバーで確かめてください。

<!-- props: DropZone FileField -->

### 送っている途中のファイル {#files-on-their-way}

`UploadList` は選ばれたファイルの一覧です。それぞれがどこまで届いたか、どれが失敗したかを見せます。止める、やり直す、
一覧から外すためのボタンも出ます。ファイルを送るのはアプリのコードで、様子は `busy`、`progress`、`done`、`error` で部品に伝えます。

```tsx file=src/Attachments.tsx live=330
import { DropZone, Stack, UploadList, type Upload } from '@soroe/ui/react';
import { useState } from 'react';

export default function Attachments() {
  const [items, setItems] = useState<Upload[]>([
    { id: 'plan', name: 'plan.pdf', detail: '2.4 MB', busy: true, progress: 0.4 },
    { id: 'photo', name: 'photo.png', error: 'The connection was lost.' },
    { id: 'budget', name: 'budget.xlsx', detail: '48 KB', done: true },
  ]);
  const remove = (gone: Upload) => setItems((all) => all.filter(({ id }) => id !== gone.id));
  const send = (again: Upload) =>
    setItems((all) =>
      all.map((item) =>
        item.id === again.id ? { id: item.id, name: item.name, busy: true } : item,
      ),
    );
  return (
    <Stack gap="l">
      <DropZone
        title="Drop files here, or choose them"
        multiple
        onFiles={(files) =>
          setItems((all) => [
            ...all,
            ...files.map(({ name }) => ({ id: crypto.randomUUID(), name, busy: true })),
          ])
        }
      />
      <UploadList
        label="Attachments"
        items={items}
        onCancel={remove}
        onRemove={remove}
        onRetry={send}
      />
    </Stack>
  );
}
```

- `progress` は 0 から 1 までの数です。大きさが分からないときに省くと、輪が回ります
- `done` を渡すと、届いたファイルにチェックが付きます。選んだだけでまだ送っていないファイルには渡しません
- 届いたファイルと失敗したファイルは、読み上げソフトに 1 回だけ伝わります
- ほかのファイルを送っている途中でも、ファイルを足せます。足されると困るときは `DropZone` に `busy` を渡します。フォーカスを保ったまま、受け取りを止めます

<!-- props: UploadList Upload -->

<!-- translated from: 0d1476bc33c2 -->
