# 文本和数字（Text and numbers）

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

- `TextField`：单行文本。把 `type` 设为 `email`、`url` 或 `tel`，手机会显示合适的键盘
- `TextArea`：多行文本。加上 `code` 会使用等宽字体
- `NumberField`：数量。不要用于电话号码、邮政编码这类由数字组成的名称，它们应使用带有 `inputMode="numeric"` 的 `TextField`
- `SearchField`：按 Escape 清空
- `PasswordField`：有一个按钮可以显示输入的内容。请设置 `autoComplete`，让密码管理器知道该做什么
- `CodeField`：来自邮件或短信的数字验证码。只有一个输入框，所以可以粘贴和自动填充
- `PasswordStrength`：输入时显示新密码的强度，放在 `PasswordField` 下方。参见
  [新密码](../screens/sign-in.md#a-new-password)

凡是浏览器可能知道答案的地方，都请设置 `autoComplete`，如 `name`、`email`、`street-address`。这样可以减少输入，WCAG 也有此要求。

<!-- props: TextField TextArea NumberField SearchField PasswordField CodeField -->

## 输入框里的图标或单位 {#an-icon-or-a-unit-in-the-field}

`TextField` 的 `before` 和 `after` 可以在输入框里放图标、单位或几个字符。点击它们也会让输入框获得焦点。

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

屏幕阅读器不会把它们和输入框的名称一起读出，所以标签里也要写上单位。`after` 里还可以放一个小按钮，点击时只有按钮起作用。

## 就地修改的文字 {#text-that-is-changed-where-it-stands}

`InlineEdit` 显示会变成输入框的文字，例如页面的标题或行里的名称。点击或按 Enter 开始编辑。按 Enter 或焦点离开输入框时保存，按 Escape 恢复原来的文字。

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

`onSave` 会收到新的文字，没有改动时不会调用。它需要浏览器里的 JavaScript，所以在仅由 hono 在服务器上渲染的页面里，请使用表单中的 `TextField`。

<!-- props: InlineEdit -->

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

<!-- translated from: 077b18275655 -->
