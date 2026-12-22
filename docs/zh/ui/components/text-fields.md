# 文本和数字（Text and numbers）

_在 0.0.3 之后添加（[新内容](../../whats-new.md)）。_

这些组件都接受 `<input>` 或 `<textarea>` 的属性，并放在 [`FormField`](../forms.md) 中，由它提供标签。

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

- `TextField`：单行文本。把 `type` 设为 `email`、`url` 或 `tel`，手机会显示合适的键盘
- `TextArea`：多行文本。加上 `code` 会使用等宽字体
- `NumberField`：数量。不要用于电话号码、邮政编码这类由数字组成的名称，它们应使用带有 `inputMode="numeric"` 的 `TextField`
- `SearchField`：按 Escape 清空
- `PasswordField`：有一个按钮可以显示输入的内容。请设置 `autoComplete`，让密码管理器知道该做什么
- `CodeField`：来自邮件或短信的数字验证码。只有一个输入框，所以可以粘贴和自动填充

凡是浏览器可能知道答案的地方，都请设置 `autoComplete`，如 `name`、`email`、`street-address`。这样可以减少输入，WCAG 也有此要求。

<!-- props: TextField TextArea NumberField SearchField PasswordField CodeField -->

## 文件 {#files}

`FileField` 是浏览器自带的文件输入框。`DropZone` 是可以放入文件的较大区域，其中也有浏览器的按钮，供不使用拖放的人使用。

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

浏览器根据文件名判断类型，所以请在服务器上检查内容。

<!-- props: DropZone FileField -->

<!-- translated from: 5f3a9809bf33 -->
