# 表单

_在 0.0.3 之后添加（[新内容](../whats-new.md)）。_

`FormField` 为控件提供标签、提示和错误信息，并把它们关联起来，让屏幕阅读器也能识别。它会向你的函数传入一个对象，请把它展开到控件上。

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

- `label` 必须始终存在。占位文字不能代替它，因为用户一输入它就消失了
- `required` 是显示出来的文字，用应用的语言书写。它也会把控件标记为必填
- `hint` 在出错之前说明该怎么填写
- `error` 说明哪里不对、该怎么办。显示期间，控件会被标记为无效

<!-- props: FormField -->

## 检查并发送 {#check-and-send}

请在发送表单时检查，而不是每次按键时。在每个字段旁说明问题，并把焦点移到第一个需要修改的字段：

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

- `noValidate` 关闭浏览器的气泡提示，只显示你自己的文字
- `Button` 默认是 `type="button"`。发送表单的按钮需要写 `type="submit"`
- 在服务器上也要检查。打开页面的任何人都可以改动它

## 值 {#values}

控件分为两类：

- **与 HTML 相同**：`TextField`、`TextArea`、`Select`、`Switch`、`NumberField`、`SearchField`、`PasswordField`、`CodeField` 和 `FileField` 接受对应元素的属性。可以不管它们，用 `FormData` 读取，也可以用 `value` 和事件自己保存值
- **传入值**：其他组件，如 `Choice`、`Slider`、`ComboBox` 和 `DatePicker`，接受 `value`（或 `checked`），并用新的值而不是事件来调用 `onChange`

监听文本框时，React 中可以用 `onChange` 或 `onInput`，Preact 和 hono/jsx 中请用 `onInput`。

要用 `FormData` 读取，请给控件加上 `name`。`ComboBox`、`MultiSelect`、`ListBox`、`ColorPicker` 和 `DateRangePicker` 没有 `name`，请为它们添加一个隐藏字段：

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

## 一个问题，多个控件 {#several-controls-one-question}

`FormField` 只用于一个控件。对于单选按钮、复选框或一段范围的两端，整组的名称和每一项的名称同样重要。这就是 `Fieldset` 的作用：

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

## 与表单库一起使用 {#with-a-form-library}

只要能提供值、错误和通知变化的方法，任何库都可以使用。把错误传给 `FormField`，把值和处理函数传给控件。组件不会保存表单库必须知道的状态。

<!-- translated from: 3133493b3278 -->
