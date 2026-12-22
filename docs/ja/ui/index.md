# Soroe UI

_0.0.3 より後に追加（[新着情報](../whats-new.md)）。_

Soroe UI は、web アプリでよく使う 72 個の部品です。フォーム、メニュー、ダイアログ、表、カレンダーなどがそろっています。
Soroe 自身の画面もこれで作っています。**React**・**Preact**・**hono/jsx** で動き、依存パッケージはありません。
スタイルは部品と一緒に入るので、CSS の読み込みも、バンドラーの設定も要りません。

カタログの Soroe が無くても Soroe UI は使えます。その逆もできます。

```tsx file=src/Invite.tsx live
import { Badge, Button, Card, FormField, Heading, Stack, TextField } from '@soroe/ui/react';
import { useState } from 'react';

export default function Invite() {
  const [members, setMembers] = useState(['Aoi']);
  const [error, setError] = useState('');

  function invite(form: FormData) {
    const name = String(form.get('name')).trim();
    setError(name === '' ? 'Write a name.' : '');
    if (name !== '') setMembers((all) => [...all, name]);
  }

  return (
    <Card>
      <Stack>
        <Heading level={2}>Members</Heading>
        <Stack row gap="s">
          {members.map((name) => (
            <Badge key={name}>{name}</Badge>
          ))}
        </Stack>
        <form action={invite} noValidate>
          <Stack>
            <FormField label="Name" required="Required" error={error}>
              {(control) => <TextField {...control} name="name" />}
            </FormField>
            <Stack row>
              <Button type="submit" tone="primary">
                Invite
              </Button>
            </Stack>
          </Stack>
        </form>
      </Stack>
    </Card>
  );
}
```

サイトでは、このガイドの見本がページの中で動きます。動いているのは、下に書いてあるコードそのもので、`en-US` の `UiProvider` の中に置いています。キーボードでの操作や
ダークテーマも試してみてください。

## 特長 {#what-you-get}

- **はじめからアクセシブル。** 名前、ロール、フォーカス、キー操作は ARIA のパターンのとおりです。目標は WCAG 2.2 の AA です。何を
  確かめてあり、何がまだなのかは[アクセシビリティ](./accessibility.md)にあります
- **使う人の言語で。** 日付、数字、書く向きは国に合わせて変わります。部品の言葉は、英語・日本語・簡体字中国語があり、ほかの言語も渡せます。
  [言語と国](./languages.md)を見てください
- **見た目もアプリのもの。** `UiProvider` に自分の色、角丸、書体を渡せて、ライトとダークがあります。部品ごとに `size` と `accent` も変えられます。[テーマ](./theming.md)を見てください。
  アプリの CSS は、部品の CSS にいつも勝ちます
- **ブラウザーの機能を使う。** ダイアログ、ポップオーバー、開閉はブラウザーのものです。ページの JavaScript が読み込まれる前から動くものもあります

## ほかの選択肢のほうがよいとき {#when-something-else-is-a-better-fit}

- グラフ、文章のエディター、予定表が要る。Soroe UI には無く、入れる予定もありません
- 見た目を全部自分で作るために、スタイルの無い部品がほしい。Soroe UI には決まった見た目があります
- 2025 年より前のブラウザーに対応する。[ブラウザー](./install.md#browsers)を見てください
- 変わらない API が今すぐ要る。1.0 までは、名前や props がバージョンの間で変わることがあります

## 次に読むもの {#next}

1. アプリに[インストール](./install.md)する
2. [部品の一覧](./components/index.md)を眺める
3. [フォーム](./forms.md)を作る

[Soroe UI のカタログ](https://aozame-io.github.io/soroe/demo/ui/)では、すべての部品をすべての状態で見られます。

<!-- translated from: c35d11de6ba2 -->
