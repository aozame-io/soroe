# 設定画面

_0.0.5 より後に追加（[新着情報](../../whats-new.md)）_

アカウントとチームの設定画面です。9 ページあり、部品だけで組んであります。
[カタログ](https://aozame-io.github.io/soroe/demo/ui/?path=/story/examples-account-settings--profile)で開けます。使うときは
[`packages/ui-catalog/stories/settings/`](https://github.com/aozame-io/soroe/tree/main/packages/ui-catalog/stories/settings)
のファイルをコピーします。見本はどこにも何も送りません。`shared.ts` の `later` の所に、アプリのリクエストを書きます。

## ページ {#the-pages}

| ページ               | 載っているもの                                                   | 保存のしかた                                               |
| -------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------- |
| プロフィール         | 画像、名前、自己紹介、ウェブサイト                               | ボタンでまとめて保存。画像だけは切り抜きのダイアログで保存 |
| アカウント           | メールアドレス、パスワード、アカウントの削除                     | それぞれのフォームかダイアログ                             |
| 見た目               | テーマ、言語、文字の大きさ                                       | すぐ反映                                                   |
| 通知                 | 全部を止めるスイッチ、話題ごとのメールとプッシュ、メールのまとめ | すぐ反映                                                   |
| セキュリティ         | 2 段階認証と予備のコード、パスキー、ログイン中の端末             | 手順ごとに尋ねるか確かめる                                 |
| プライバシーとデータ | プロフィールを見られる人、利用状況のデータ、データの書き出し     | すぐ反映。書き出しはメールで届く                           |
| メンバー             | 役割、メンバーを外す、招待                                       | すぐ反映。元に戻せる                                       |
| プランと支払い       | プラン、支払い方法、請求書                                       | 先に確かめるボタンで変える                                 |
| 連携と API キー      | 連携しているアプリ、API キー                                     | それぞれのダイアログ                                       |

幅の広い窓では、ページの一覧が横に並びます。一覧の上の検索はページにある設定の名前でもページを探せます。760px 以下では横の一覧がなくなり、
画面はページの一覧から始まります。ページには 1 つずつ入り、戻るリンクが付きます。

## 設定ごとの行 {#a-row-for-each-setting}

`SettingRow` は設定 1 つ分の行です。題名、何が変わるかの説明、行の終わりの操作でできています。続けて並べた行の間には線が入るので、
`Card` にそのまま入れます。幅が足りない所では、操作がひとりでに文の下へ回ります。

```tsx file=src/Notifications.tsx live
import { Button, Card, Select, SettingRow, Switch } from '@soroe/ui/react';

export default function Notifications() {
  return (
    <Card>
      <SettingRow title="Weekly summary" description="One email on Monday morning.">
        {(control) => <Switch {...control} defaultChecked />}
      </SettingRow>
      <SettingRow title="First day of the week">
        {(control) => (
          <Select {...control} defaultValue="Monday">
            <option>Monday</option>
            <option>Sunday</option>
          </Select>
        )}
      </SettingRow>
      <SettingRow title="Password" description="Changed 3 months ago.">
        <Button>Change…</Button>
      </SettingRow>
    </Card>
  );
}
```

- ラベルの要る操作は関数で描きます。題名がそのラベルになるので、題名を押してもスイッチが切り替わります。説明も一緒に読み上げられます
- `Button` は自分の名前を持っているので、そのまま渡します
- メールとプッシュのように 1 行に操作が 2 つあるときは、それぞれにラベルを付け、行の名前を付けたグループに入れます

<!-- props: SettingRow -->

## すぐ反映するか、ボタンで保存するか {#at-once-or-with-a-button}

設定はすぐ反映するか、ボタンで保存するかのどちらかです。1 つのページにはどちらか一方だけを置き、どちらなのかをページに書きます。

- **すぐ反映**: `Switch`、`Select`、`SegmentedControl`。ボタンも帯もありません。サーバーが断ったときは操作を元の状態に戻し、
  トーストで伝えます。サーバーに無い状態を見せたままにしてはいけません
- **ボタンで保存**: 入力欄と、まとめて扱うもの。ボタンを押すまで何も送りません
- **専用のフォーム**: パスワード、メールアドレス、プラン。それぞれに専用のボタンがあり、ほかのものと一緒には保存しません

## 保存していない変更 {#unsaved-changes}

`UnsavedBar` は、ページの何かを変えると出ます。ページをスクロールしても窓の下に残ります。フォームの中に置くと、帯のボタンがそのフォームを送ります。

```tsx file=src/TeamName.tsx live=220
import { BusyArea, Card, FormField, Stack, TextField, UnsavedBar } from '@soroe/ui/react';
import { useState } from 'react';

export default function TeamName() {
  const [saved, setSaved] = useState('Our team');
  const [name, setName] = useState(saved);
  const [busy, setBusy] = useState(false);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setBusy(true);
        // Your request goes here
        setTimeout(() => {
          setSaved(name);
          setBusy(false);
        }, 800);
      }}
    >
      <Stack>
        <BusyArea busy={busy}>
          <Card>
            <FormField label="Name of the team">
              {(control) => (
                <TextField
                  {...control}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              )}
            </FormField>
          </Card>
        </BusyArea>
        <UnsavedBar open={name !== saved} busy={busy} onReset={() => setName(saved)} />
      </Stack>
    </form>
  );
}
```

- 保存している間は `busy` を付けます。ボタンは待っている表示になり、もう一度押しても何も起きません。入力欄は同じ `busy` を渡した
  `BusyArea` の中に置きます。送る内容と欄の表示が同じになり、フォーカスも元の欄に残ります
- 保存できなかったときは `error` を渡します。帯が理由を伝え、入力した内容は残ります
- フォーカスが帯の中にあるときに帯が消えると、フォーカスは元の入力欄に戻ります
- 保存していない変更があるままページを離れようとすると、先に尋ねます。アプリの中のリンクには `ConfirmDialog` を、タブを閉じるときには
  ブラウザーの確認（`beforeunload`）を使います。見本は `settingsApp.tsx` でどちらも行っています

<!-- props: UnsavedBar -->

## 1 回だけ見せるもの {#things-that-are-shown-once}

API キーと 2 段階認証の予備のコードは作った直後に 1 回だけ見せます。

- ダイアログの最初に、`Notice` でそのことを伝えます
- 値は `CodeBlock` に入れ、`CopyButton` を付けます。1 回押せばコピーできます
- ダイアログはチェック（`I have copied the key`）を入れるまで閉じません。Escape でも閉じません
- そのあとの一覧にはキーの先頭、作った日、最後に使った日だけが出ます

## 元に戻せないもの {#things-that-cannot-be-undone}

- パスキーを外す、ほかの端末をログアウトする、キーを削除する: `ConfirmDialog` で確かめます。ボタンには押すと起きることを書きます
- アカウントの削除: メールアドレスを入力しないと進めません。いつまで取り消せるかも文に書きます
- 役割の変更: 尋ねません。代わりに、トーストに元に戻すボタンが付きます

## 状態 {#the-states}

| 状態                     | 見本が見せるもの                                                     |
| ------------------------ | -------------------------------------------------------------------- |
| 読み込み中               | ページの場所に `Skeleton`。スクリーンリーダーには `Loading` と伝える |
| ページが届かなかった     | `onRetry` を付けた `LoadError`                                       |
| 保存中                   | 帯のボタンが待っている表示になり、入力欄は止まる                     |
| 保存した                 | 帯が消え、トーストが `Saved.` と伝える                               |
| 保存できなかった         | 帯が理由を伝える。すぐ反映する設定は元に戻り、トーストが伝える       |
| 保存せずに離れようとした | ダイアログが尋ねる。フォーカスは、ページに残るボタンにある           |

どの状態も[見本 / アカウントの設定](https://aozame-io.github.io/soroe/demo/ui/?path=/story/examples-account-settings--saving)の下に
1 つずつストーリーがあります。

## 見本が作っていないもの {#what-the-sample-leaves-to-you}

- リクエストと、サーバーが何を許すか。見本の `later` の所がすべてそうです
- 画像の保存先。`AvatarUpload` の `onSave` が、切り抜いて小さくした画像を `Blob` で渡します
- 2 段階認証の QR コード。[`QrCode`](../components/codes.md) に渡すアドレスはサーバーで作り、横にキーを文字でも出します
- 支払い。カードの番号は支払いサービスのページで入力し、自分のフォームには入力させません

<!-- translated from: 38a4348f84ea -->
