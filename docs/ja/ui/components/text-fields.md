# 文字と数（Text and numbers）

_0.0.3 より後に追加（[新着情報](../../whats-new.md)）。_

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
        {(control) => (
          <NumberField
            {...control}
            name="guests"
            min={1}
            max={8}
            defaultValue={2}
            decreaseLabel="Decrease"
            increaseLabel="Increase"
          />
        )}
      </FormField>
      <FormField label="Search the orders">
        {(control) => <SearchField {...control} name="search" clearLabel="Clear" />}
      </FormField>
      <FormField label="Password">
        {(control) => (
          <PasswordField
            {...control}
            name="password"
            autoComplete="current-password"
            showLabel="Show password"
          />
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
- `TextArea`: 何行もの文字。`code` を付けると等幅になります
- `NumberField`: 量。電話番号や郵便番号のように、数字でできた名前には使いません。そちらは `inputMode="numeric"` を付けた
  `TextField` です
- `SearchField`: Escape で空になります
- `PasswordField`: ボタンで、打った文字が見えます。パスワードマネージャーが働けるように、`autoComplete` を付けてください
- `CodeField`: メールやメッセージで届いた数字。欄は 1 つなので、貼り付けも自動入力もできます

ブラウザーが答えを知っていそうな欄には、`autoComplete` を付けてください（`name`、`email`、`street-address` など）。打つ手間が減りますし、WCAG でも求められています。

<!-- props: TextField TextArea NumberField SearchField PasswordField CodeField -->

## ファイル {#files}

`FileField` はブラウザーのファイルの欄です。`DropZone` はファイルを落とせる広い場所で、ドラッグしない人のために、中にブラウザーのボタンが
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

<!-- translated from: 5f3a9809bf33 -->
