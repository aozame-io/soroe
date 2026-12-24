# 登录（Sign in） {#sign-in}

登录前后需要的页面，共 44 个，包含各种状态，可以复制到应用中再修改。它们只用 Soroe UI 的组件组成，没有写任何 CSS，
也不会真的登录：与服务器或登录服务通信的是你的应用，再把得到的回答传给页面。

可以在[目录](https://aozame-io.github.io/soroe/demo/ui/?path=/docs/examples-sign-in-sign-in--docs)的“示例 / 登录”中查看。
代码在 [`packages/ui-catalog/stories/auth/`](https://github.com/aozame-io/soroe/tree/main/packages/ui-catalog/stories/auth)。

| 分组            | 页面                                                                                   | 文件                           |
| --------------- | -------------------------------------------------------------------------------------- | ------------------------------ |
| 登录            | 登录、带其他服务和通行密钥、输入错误、登录失败、发送中、次数限制                       | `signIn.tsx`、`providers.tsx`  |
| 注册            | 注册、等待邮件确认、邮件验证码、通过邀请加入、初次设置                                 | `signUp.tsx`、`firstSetup.tsx` |
| 两步验证        | 身份验证器应用的验证码、短信或邮件验证码、通行密钥或安全密钥、备用验证码、选择其他方式 | `twoSteps.tsx`、`resend.tsx`   |
| 公司登录（SSO） | 先询问公司邮箱、必须通过公司登录、正在前往、未能登录就返回                             | `sso.tsx`                      |
| 重置密码        | 申请、邮件已发送、新密码、完成、链接已失效                                             | `reset.tsx`、`strength.ts`     |
| 账号选择与会话  | 选择账号、移除账号、登录状态下切换、选择团队、重新登录、已退出登录、被暂停的账号       | `accounts.tsx`、`sessions.tsx` |

每个页面都是一个组件：通过 props（`busy`、`error`、`mistakes`）接收发生了什么，通过 `onSubmit` 告知用户做了什么。
`frame.tsx` 是所有页面共用的外框，`flow.tsx` 用虚构的服务器把其中几个页面连在一起。

开启两步验证、在登录状态下修改密码、设备列表，都属于设置页面。
像“你没有权限”这样的终点，请使用错误页面。

## 表单 {#the-form}

页面是带有 `width="s"` 和 `center` 的 `AppLayout`，表单是一个 `Card`。放在 `Stack` 中，按钮会和输入框一样宽。

```tsx file=src/SignIn.tsx live=460
import {
  Button,
  Card,
  FormField,
  Heading,
  Link,
  Notice,
  PasswordField,
  Separator,
  Stack,
  TextField,
} from '@soroe/ui/react';
import { useState, type FormEvent } from 'react';

export default function SignIn() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    // Your server answers here. This one always says no.
    setTimeout(() => {
      setBusy(false);
      setError('The email or the password is not right.');
    }, 600);
  }

  return (
    <Stack style={{ maxWidth: 360 }}>
      <Heading level={2}>Sign in</Heading>
      <Card>
        <form noValidate onSubmit={send}>
          <Stack>
            {error && (
              <Notice tone="danger" alert>
                {error}
              </Notice>
            )}
            <FormField label="Email">
              {(control) => (
                <TextField
                  {...control}
                  name="email"
                  type="email"
                  autoComplete="username"
                  readOnly={busy}
                />
              )}
            </FormField>
            <FormField label="Password">
              {(control) => (
                <PasswordField
                  {...control}
                  name="password"
                  autoComplete="current-password"
                  readOnly={busy}
                />
              )}
            </FormField>
            <Button type="submit" tone="primary" busy={busy}>
              Sign in
            </Button>
            <Separator>or</Separator>
            <Button disabled={busy}>Sign in with a passkey</Button>
            <Link href="#forgot">Forgot your password?</Link>
          </Stack>
        </form>
      </Card>
    </Stack>
  );
}
```

- 给每个输入框设置 `autoComplete`，并且绝不阻止粘贴。这样密码管理器可以填写表单，不需要记住什么，也不需要照着输入
  （[WCAG 3.3.8](https://www.w3.org/TR/WCAG22/#accessible-authentication-minimum)）
- 发送期间，输入框为 `readOnly`，按钮为 `busy`：输入的内容仍然可读，焦点留在原处，再按一次也不会有任何动作
- 服务器拒绝的内容，用输入框上方带 `alert` 的 `Notice` 显示。单个输入框的错误写在它的 `FormField` 的 `error` 中，
  焦点移到第一个有错误的输入框
- `noValidate` 会关闭浏览器自带的气泡提示，这样提示由应用给出，并在修改期间一直保留

| 输入框                 | `autoComplete`     | 组件            |
| ---------------------- | ------------------ | --------------- |
| 登录时的地址           | `username`         | `TextField`     |
| 登录时的密码           | `current-password` | `PasswordField` |
| 注册时的地址           | `email`            | `TextField`     |
| 新密码                 | `new-password`     | `PasswordField` |
| 来自应用或消息的验证码 | `one-time-code`    | `CodeField`     |
| 备用验证码             | `off`              | `TextField`     |

像重置之后那样只询问新密码的页面，也请把地址放进表单：设为只读，并加上 `autoComplete="username"`。
这样密码管理器会把密码保存到正确的账号下。

## 页面上的文字 {#what-the-screens-say}

页面不能让陌生人知道谁有账号。

- 登录：地址错误和密码错误用同一句话。“邮箱地址或密码不正确。”
- 重置密码：对任何地址都显示同一句话。“如果有账号使用此地址，我们已向其发送链接。”
- 注册：已有账号的地址和其他地址一样进入“请查看邮件”。由邮件说明已有账号
- 被暂停的账号：只在密码正确之后才说明
- 次数限制：说明要等多久，并提供不用等待的重置密码

设备上的账号列表中，地址的大部分被隐藏（`a•••@example.com`）。在电脑通常是共用的地方，不要保留这样的列表。

## 第二步 {#the-second-step}

`CodeField` 是一个带有 `autoComplete="one-time-code"` 的输入框。手机会给出短信中的验证码，密码管理器会填入自己的验证码，
六位数字也可以一次粘贴。六个各填一位的输入框，这些都无法可靠地做到。

```tsx file=src/Code.tsx live=300
import { Button, Card, Choice, CodeField, FormField, Link, Stack } from '@soroe/ui/react';

export default function Code() {
  return (
    <Stack style={{ maxWidth: 360 }}>
      <Card>
        <form onSubmit={(event) => event.preventDefault()}>
          <Stack>
            <FormField label="Verification code" hint="Sent to •••• 5678">
              {(control) => <CodeField {...control} name="code" />}
            </FormField>
            <Choice type="checkbox" name="trust" value="yes">
              Do not ask again on this device for 30 days
            </Choice>
            <Button type="submit" tone="primary">
              Verify
            </Button>
          </Stack>
        </form>
      </Card>
      <Link href="#other-ways">Use another way</Link>
    </Stack>
  );
}
```

- 第二步的每个页面都通向该账号拥有的其他方式，再往后是找回账号的入口
- “在此设备上不再要求”一开始是关闭的
- 重新发送验证码的按钮，在每次发送之后的一段时间内不可用（`resend.tsx`）。服务器也要遵守同样的等待时间
- 使用通行密钥或安全密钥时，浏览器会显示自己的窗口：页面上有一个发起请求的按钮，并说明失败时该怎么做

## 新密码 {#a-new-password}

只询问一次：`PasswordField` 中的按钮可以显示输入的内容，再加一个重复输入的输入框只会增加负担。
规则要在出错之前说明，并且只规定长度。`PasswordStrength` 在输入时用四段和文字显示密码的强度；文字变化时屏幕阅读器会读出。

```tsx file=src/NewPassword.tsx live
import { FormField, PasswordField, PasswordStrength } from '@soroe/ui/react';
import { useState } from 'react';

const TEXTS = [
  '',
  'Too easy to guess. Use 12 or more characters.',
  'Weak. Make it longer.',
  'Good. A few more characters make it strong.',
  'Strong.',
] as const;

// Only the length: an app takes a library that knows common passwords.
function scoreOf(password: string): 0 | 1 | 2 | 3 | 4 {
  if (password === '') return 0;
  if (password.length >= 16) return 4;
  if (password.length >= 12) return 3;
  return password.length >= 8 ? 2 : 1;
}

export default function NewPassword() {
  const [password, setPassword] = useState('');
  const score = scoreOf(password);
  return (
    <FormField
      label="New password"
      hint={
        <>
          At least 8 characters.
          <PasswordStrength score={score} text={TEXTS[score]} />
        </>
      }
    >
      {(control) => (
        <PasswordField
          {...control}
          name="password"
          autoComplete="new-password"
          onChange={(event) => setPassword(event.currentTarget.value)}
        />
      )}
    </FormField>
  );
}
```

`PasswordStrength` 只负责显示分数。分数由你的应用计算：可以用 zxcvbn-ts 这样的库，并在服务器上再次确认，
服务器还可以拒绝已在泄露事件中出现过的密码。

<!-- props: PasswordStrength -->

## 其他服务 {#other-services}

其他服务的按钮是普通的 `Button`，图标和文字由应用传入。Soroe UI 不附带任何标志：
这些服务的标志在颜色、大小和旁边的文字上各有规定。请从该服务获取图标，并遵守它的规定。

通过公司自己的页面登录时，先询问公司邮箱。公司不允许其他方式时，不显示密码框；公司的页面没有让用户登录就把用户送回来时，
说明该问谁，并为那个人保留该页面的回答。

<!-- translated from: 289064e99e6d -->
