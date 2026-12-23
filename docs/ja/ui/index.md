---
layout: home
title: React、Preact、hono/jsx の UI 部品
hero:
  name: Soroe UI
  text: React、Preact、<wbr>hono/jsx の UI 部品
  tagline: web アプリでよく使う 80 個を超える部品が、はじめからアクセシブルです。依存パッケージも、CSS の読み込みも、バンドラーの設定も要りません。
  actions:
    - theme: brand
      text: インストール
      link: /ja/ui/install
    - theme: alt
      text: 部品を見る
      link: /ja/ui/components/
    - theme: alt
      text: カタログを開く
      link: /demo/ui/
      target: _self
---

## 試してみる {#try-it}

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

サイトでは、このガイドの見本がページの中で動きます。動いているのは見本の下にあるコードそのもので、`en-US` の `UiProvider` の中に置いています。キーボードでの操作や
ダークテーマも試してみてください。

## 特長 {#what-you-get}

- **はじめからアクセシブル。** 名前、ロール、フォーカス、キー操作は ARIA のパターンのとおりです。目標は WCAG 2.2 の AA です。何を
  確かめてあり、何がまだなのかは[アクセシビリティ](./accessibility.md)にあります
- **使う人の言語で。** 日付、数字、書く向きは国に合わせて変わります。部品の言葉は、英語・日本語・簡体字中国語があり、ほかの言語も渡せます。
  [言語と国](./languages.md)を見てください
- **見た目はアプリに合わせて。** `UiProvider` に自分の色、角丸、書体を渡せて、ライトとダークがあります。部品ごとに `size` と `accent` も変えられます。[テーマ](./theming.md)を見てください。
  アプリの CSS は、いつも部品の CSS より優先されます
- **ブラウザーの機能を使う。** ダイアログ、ポップオーバー、開閉にはブラウザーの機能を使っています。ページの JavaScript が読み込まれる前から動くものもあります

Soroe 自身の画面もこれで作っています。Soroe UI はカタログの Soroe が無くても使えますし、Soroe も Soroe UI 無しで使えます。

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

<!-- translated from: 4f41636b00ab -->
