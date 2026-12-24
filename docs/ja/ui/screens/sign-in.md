# ログイン（Sign in） {#sign-in}

ログインの前後で要る画面を、コピーして直せる形で 44 画面そろえました。どの状態の画面もあります。Soroe UI の部品だけで組んであり、
CSS は書いていません。実際のログインの処理はしません。サーバーやログインのサービスと話すのはアプリで、その答えを画面に渡します。

画面は[カタログ](https://aozame-io.github.io/soroe/demo/ui/?path=/docs/examples-sign-in-sign-in--docs)の「見本 / ログイン」で見られます。
コードは [`packages/ui-catalog/stories/auth/`](https://github.com/aozame-io/soroe/tree/main/packages/ui-catalog/stories/auth) にあります。

| まとまり                     | 画面                                                                                                                         | ファイル                       |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| ログイン                     | ログイン、外部サービスとパスキーつき、入力の間違い、失敗、送信中、回数の制限                                                 | `signIn.tsx`、`providers.tsx`  |
| 新規登録                     | 登録、メールの確認待ち、メールの確認コード、招待から参加、最初の設定                                                         | `signUp.tsx`、`firstSetup.tsx` |
| 2 段階認証                   | 認証アプリのコード、SMS やメールのコード、パスキーやセキュリティキー、予備のコード、別の方法を選ぶ                           | `twoSteps.tsx`、`resend.tsx`   |
| 会社のログイン（SSO）        | 会社のメールアドレスを先に聞く、会社のログインが必須、移動中、ログインできずに戻ってきた                                     | `sso.tsx`                      |
| パスワードの再設定           | 頼む、メールを送った、新しいパスワード、終わった、リンクがもう使えない                                                       | `reset.tsx`、`strength.ts`     |
| アカウントの選択とセッション | アカウントを選ぶ、外す、ログインしたまま切り替える、チームを選ぶ、もう一度ログインする、ログアウトした、止められたアカウント | `accounts.tsx`、`sessions.tsx` |

どの画面も 1 つの部品です。起きたことを props（`busy`、`error`、`mistakes`）で受け取り、利用者がしたことを `onSubmit` で伝えます。
`frame.tsx` は全部の画面が使うページの枠で、`flow.tsx` は作りもののサーバーでいくつかの画面をつなげています。

2 段階認証を有効にする画面、ログインしたままパスワードを変える画面、端末の一覧は設定の画面です。
「権限がありません」のような行き止まりには、エラー画面を使ってください。

## フォーム {#the-form}

ページは `width="s"` と `center` を付けた `AppLayout` で、フォームは `Card` です。`Stack` に入れると、ボタンが欄と同じ幅になります。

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

- それぞれの欄に `autoComplete` を付け、貼り付けは決して止めません。そうすればパスワード管理ソフトがフォームを埋めるので、
  覚えることも写して打つことも要りません（[WCAG 3.3.8](https://www.w3.org/TR/WCAG22/#accessible-authentication-minimum)）
- 送信中は欄を `readOnly` に、ボタンを `busy` にします。入力したものは読めるまま残り、フォーカスは動かず、もう一度押しても何も起きません
- サーバーが断ったことは、欄の上に `alert` を付けた `Notice` で出します。1 つの欄の間違いはその `FormField` の `error` に書き、
  間違いのある最初の欄にフォーカスを移します
- `noValidate` でブラウザーの吹き出しを止めます。メッセージはアプリのものになり、直している間も残ります

| 欄                         | `autoComplete`     | 部品            |
| -------------------------- | ------------------ | --------------- |
| ログインのときのアドレス   | `username`         | `TextField`     |
| ログインのときのパスワード | `current-password` | `PasswordField` |
| 登録のときのアドレス       | `email`            | `TextField`     |
| 新しいパスワード           | `new-password`     | `PasswordField` |
| アプリやメッセージのコード | `one-time-code`    | `CodeField`     |
| 予備のコード               | `off`              | `TextField`     |

再設定のあとのように新しいパスワードだけを聞く画面では、アドレスもフォームに入れてください。読み取り専用にして
`autoComplete="username"` を付けます。パスワード管理ソフトが正しいアカウントにパスワードを保存します。

## 画面に出す文 {#what-the-screens-say}

誰がアカウントを持っているかを、画面が知らない人に教えてはいけません。

- ログイン: アドレスが違うときもパスワードが違うときも同じ 1 文にする。「メールアドレスかパスワードが違います。」
- パスワードの再設定: どのアドレスにも同じ文を出す。「このアドレスを使うアカウントがあれば、そこにリンクを送りました。」
- 登録: すでにアカウントがあるアドレスも、ほかと同じように「メールを確かめてください」へ進める。アカウントがあることはメールが伝える
- 止められたアカウント: パスワードが合ったあとでだけ伝える
- 回数の制限: どれだけ待つかを伝え、待たずに済むパスワードの再設定を示す

端末にあるアカウントの一覧ではアドレスの大部分を隠します（`a•••@example.com`）。パソコンを共有するのがふつうの場所では、
一覧を残さないでください。

## 2 つ目の確認 {#the-second-step}

`CodeField` は `autoComplete="one-time-code"` の付いた 1 つの欄です。スマートフォンはメッセージのコードを出し、パスワード管理ソフトは
自分のコードを入れ、6 桁をまとめて貼り付けられます。1 桁ずつの欄を 6 つ並べると、どれも確実にはできません。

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

- 2 つ目の確認のどの画面からも、そのアカウントが持つ別の方法へ進めます。その先に、アカウントを取り戻す道があります
- 「この端末では求めない」は外した状態から始めます
- コードをもう一度送るボタンは送るたびにしばらく押せなくなります（`resend.tsx`）。サーバーも同じ時間だけ待たせてください
- パスキーとセキュリティキーでは、ブラウザーが自分のウィンドウを出します。画面にはそれを頼むボタンが 1 つあり、
  うまくいかなかったときにすることを伝えます

## 新しいパスワード {#a-new-password}

聞くのは 1 回だけにします。`PasswordField` のボタンで入力したものを見られるので、もう一度打たせる欄は手間を増やすだけです。
決まりは間違える前に伝え、長さだけにします。`PasswordStrength` は、入力している間のパスワードの強さを 4 つの段と言葉で見せ、
言葉が変わると読み上げソフトが読みます。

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

`PasswordStrength` は点数を見せるだけです。点数はアプリが出します。zxcvbn-ts のようなライブラリを使い、サーバーでも確かめてください。
サーバーなら、流出したものとして知られているパスワードも断れます。

<!-- props: PasswordStrength -->

## 外部サービス {#other-services}

外部サービスのボタンはふつうの `Button` で、絵と文はアプリが渡します。Soroe UI にロゴは 1 つも入っていません。
こうしたサービスのマークには色、大きさ、横に書く言葉についてそれぞれの決まりがあります。絵はそのサービスから入手し、決まりに従ってください。

会社のログインページを通るログインでは、会社のメールアドレスを先に聞きます。会社がほかの方法を認めていないときは、
パスワードの欄を出しません。会社のページがログインさせずに利用者を戻したときは、誰に聞けばよいかを伝え、
会社のページの答えをその人のために残します。

<!-- translated from: 289064e99e6d -->
